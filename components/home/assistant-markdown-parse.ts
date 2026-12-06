/**
 * The parsing half of the assistant's reply renderer.
 *
 * This module holds no React and no JSX, so the rules can be exercised on
 * their own: a reply is model output written into the page, and the parse
 * decides what becomes a paragraph, a list, an emphasis run or a link.
 *
 * Nothing here produces HTML. The result is a tree of plain data that the
 * renderer turns into React elements, which is why there is no
 * `dangerouslySetInnerHTML` anywhere in the path.
 */

/** Only these are allowed as a link target. */
export function isSafeHref(raw: string): boolean {
  const href = raw.trim();
  if (!href) return false;
  /* Control characters and whitespace can hide a scheme from the eye while
     the browser still reads it. */
  if (/[\s\u0000-\u001F\u007F]/.test(href)) return false;
  if (href.startsWith("//")) return false; // protocol-relative
  /* "/\evil.com" is read as protocol-relative by some browsers. */
  if (href.startsWith("/\\")) return false;
  if (href.startsWith("/")) return true; // site-relative
  return /^https?:\/\//i.test(href);
}

export function isExternal(href: string): boolean {
  return /^https?:\/\//i.test(href.trim());
}

const BOLD = /^\*\*([^*]+)\*\*/;
const ITALIC = /^\*([^*\n]+)\*/;
const CODE = /^`([^`\n]+)`/;
const LINK_START = /^\[([^\]\n]*)\]\(/;
const LINK_LABEL = /^\[([^\]\n]*)$/;
const BARE_URL = /^https?:\/\/[^\s<>()]+/i;
const BARE_PATH = /^\/(?!\/)[A-Za-z0-9][A-Za-z0-9\-._~%]*(?:\/[A-Za-z0-9\-._~%]*)*/;
const TRAILING_PUNCTUATION = /[.,;:!?]+$/;

/** One inline run of a block. Text runs are plain strings; the rest carry
 *  the markup they represent. */
export type InlineNode =
  | string
  | { kind: "bold"; text: string }
  | { kind: "italic"; text: string }
  | { kind: "code"; text: string }
  | { kind: "link"; text: string; href: string; external: boolean }
  | { kind: "plain"; text: string };

/**
 * Reads a `[label](target)` link from the start of the text.
 *
 * The target is read with balanced parentheses, so a link such as
 * `[click](javascript:alert(1))` is read whole and then refused by the
 * href check rather than being cut in half.
 */
function readLink(text: string): { label: string; href: string; length: number } | null {
  const start = LINK_START.exec(text);
  if (!start) return null;

  const label = start[1];
  const body = text.slice(start[0].length);

  let depth = 0;
  for (let index = 0; index < body.length; index += 1) {
    const character = body[index];
    if (character === "(") depth += 1;
    else if (character === ")") {
      if (depth === 0) {
        return { label, href: body.slice(0, index), length: start[0].length + index + 1 };
      }
      depth -= 1;
    }
    if (/\s/.test(character) && depth === 0) return null;
  }

  return null;
}

/**
 * Splits one block into its inline runs: emphasis, code, links and bare
 * paths that are turned into links on the fly.
 */
export function renderInline(text: string): InlineNode[] {
  const nodes: InlineNode[] = [];
  let buffer = "";
  let rest = text;

  const flush = () => {
    if (buffer) {
      nodes.push(buffer);
      buffer = "";
    }
  };

  while (rest.length > 0) {
    const bold = BOLD.exec(rest);
    const italic = !bold ? ITALIC.exec(rest) : null;
    const code = CODE.exec(rest);
    const parsedLink = bold || italic || code ? null : readLink(rest);
    const bare = !bold && !italic && !code && !parsedLink ? BARE_URL.exec(rest) : null;
    const path = !bold && !italic && !code && !parsedLink && !bare ? BARE_PATH.exec(rest) : null;

    if (bold) {
      flush();
      nodes.push({ kind: "bold", text: bold[1] });
      rest = rest.slice(bold[0].length);
      continue;
    }
    if (code) {
      flush();
      nodes.push({ kind: "code", text: code[1] });
      rest = rest.slice(code[0].length);
      continue;
    }
    if (parsedLink) {
      flush();
      const label = parsedLink.label || parsedLink.href;
      nodes.push(
        isSafeHref(parsedLink.href)
          ? { kind: "link", text: label, href: parsedLink.href.trim(), external: isExternal(parsedLink.href) }
          : { kind: "plain", text: label },
      );
      rest = rest.slice(parsedLink.length);
      continue;
    }
    if (italic) {
      flush();
      nodes.push({ kind: "italic", text: italic[1] });
      rest = rest.slice(italic[0].length);
      continue;
    }

    /* While the reply is still streaming, a marker can be half written:
       "**Somer" has no closing marker yet. The run is shown as emphasis
       with the marker hidden, and it settles into place when the rest of
       the token arrives. The same goes for a link and a code span. */
    if (rest.startsWith("**") && !rest.includes("**", 2)) {
      flush();
      nodes.push({ kind: "bold", text: rest.slice(2) });
      break;
    }
    if (rest.startsWith("*") && !rest.includes("*", 1)) {
      flush();
      nodes.push({ kind: "italic", text: rest.slice(1) });
      break;
    }
    if (rest.startsWith("[") && !rest.includes(")", 1)) {
      flush();
      const label = LINK_LABEL.exec(rest);
      nodes.push({ kind: "plain", text: label ? label[1] : rest });
      break;
    }
    if (rest.startsWith("`") && !rest.includes("`", 1)) {
      flush();
      nodes.push({ kind: "code", text: rest.slice(1) });
      break;
    }

    if (bare || path) {
      const matched = (bare ?? path)![0];
      /* A path only starts a link at a word boundary, so "and/or" stays
         plain text. */
      const previous = buffer.slice(-1);
      const boundary = bare ? true : !previous || !/[A-Za-z0-9/]/.test(previous);
      const punctuation = matched.match(TRAILING_PUNCTUATION);
      const url = punctuation ? matched.slice(0, -punctuation[0].length) : matched;
      if (boundary && url) {
        flush();
        nodes.push({ kind: "link", text: url, href: url, external: isExternal(url) });
        rest = (punctuation ? punctuation[0] : "") + rest.slice(matched.length);
        continue;
      }
    }

    buffer += rest[0];
    rest = rest.slice(1);
  }

  flush();
  return nodes;
}

export type Block =
  | { kind: "p"; inline: InlineNode[] }
  | { kind: "h"; level: number; inline: InlineNode[] }
  | { kind: "ul"; items: InlineNode[][] }
  | { kind: "ol"; items: InlineNode[][] };

function startsBlock(line: string): boolean {
  return (
    /^\s*[-*•]\s+/.test(line) ||
    /^\s*\d+[.)]\s+/.test(line) ||
    /^#{1,4}\s+/.test(line)
  );
}

/**
 * The format tag the assistant opens its reply with.
 *
 * The server reads this line and takes it out before the reply reaches the
 * page. If one ever survives, it is dropped here rather than shown.
 */
const FORMAT_TAG = /^\s*\[\[FORMAT:(bullets|numbered|paragraph|highlight)\]\]\s*/i;

/**
 * Splits a reply into its blocks: paragraphs, headings, bullet lists and
 * numbered lists.
 */
export function parseBlocks(source: string): Block[] {
  const lines = source.replace(FORMAT_TAG, "").replace(/\r\n?/g, "\n").split("\n");
  const blocks: Block[] = [];
  let index = 0;

  while (index < lines.length) {
    const line = lines[index];
    if (!line.trim()) {
      index += 1;
      continue;
    }

    const heading = /^#{1,4}\s+(.*)$/.exec(line);
    if (heading) {
      blocks.push({
        kind: "h",
        level: heading[0].trim().split(/\s+/)[0].length,
        inline: renderInline(heading[1]),
      });
      index += 1;
      continue;
    }

    const ordered = /^\s*\d+[.)]\s+(.*)$/.exec(line);
    const bullet = !ordered && /^\s*[-*•]\s+(.*)$/.exec(line);
    if (ordered || bullet) {
      const kind = ordered ? "ol" : "ul";
      const items: InlineNode[][] = [];
      while (index < lines.length) {
        const current = lines[index];
        const item = kind === "ol"
          ? /^\s*\d+[.)]\s+(.*)$/.exec(current)
          : /^\s*[-*•]\s+(.*)$/.exec(current);
        if (item) {
          items.push(renderInline(item[1]));
          index += 1;
          continue;
        }
        /* An indented line continues the item above it. */
        if (items.length && /^\s{2,}\S/.test(current)) {
          const last = items.length - 1;
          items[last] = [...items[last], " ", ...renderInline(current.trim())];
          index += 1;
          continue;
        }
        break;
      }
      blocks.push({ kind, items });
      continue;
    }

    const paragraph: string[] = [];
    while (index < lines.length && lines[index].trim() && !startsBlock(lines[index])) {
      paragraph.push(lines[index].trim());
      index += 1;
    }
    if (paragraph.length) blocks.push({ kind: "p", inline: renderInline(paragraph.join(" ")) });
  }

  return blocks;
}
