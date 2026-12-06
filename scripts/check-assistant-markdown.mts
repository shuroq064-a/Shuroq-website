/**
 * A check for the assistant's reply parser.
 *
 * The parser decides what a model reply turns into on the page: paragraphs,
 * lists, emphasis, code spans and links. It is checked here on its own, with
 * the cases the model actually produces, including the half-written fragments
 * that arrive mid-stream.
 *
 * Run with: node --experimental-strip-types scripts/check-assistant-markdown.mts
 */

import { parseBlocks, type InlineNode } from "../components/home/assistant-markdown-parse.ts";

type Expected =
  | { kind: "p" | "h"; text: string }
  | { kind: "p" | "h"; parts: string[] }
  | { kind: "ul" | "ol"; items: string[] };

const cases: Array<{ name: string; input: string; expect: Expected[] }> = [
  {
    name: "a plain paragraph",
    input: "Shuroq builds cloud-native products for teams that need to ship.",
    expect: [{ kind: "p", text: "Shuroq builds cloud-native products for teams that need to ship." }],
  },
  {
    name: "a bold label",
    input: "**What to ask:** we help with platforms.",
    expect: [{ kind: "p", parts: ["bold:What to ask:", " we help with platforms."] }],
  },
  {
    name: "a bullet list",
    input: "- first item\n- second item",
    expect: [{ kind: "ul", items: ["first item", "second item"] }],
  },
  {
    name: "a numbered list",
    input: "1. alpha\n2. beta",
    expect: [{ kind: "ol", items: ["alpha", "beta"] }],
  },
  {
    name: "a paragraph, a list and a paragraph",
    input: "Intro line.\n\n- one\n- two\n\nOutro line.",
    expect: [
      { kind: "p", text: "Intro line." },
      { kind: "ul", items: ["one", "two"] },
      { kind: "p", text: "Outro line." },
    ],
  },
  {
    name: "a site path becomes a link",
    input: "See /sre-consultancy/ for more.",
    expect: [{ kind: "p", parts: ["See ", "link:/sre-consultancy/:/sre-consultancy/", " for more."] }],
  },
  {
    name: "a full stop after a path stays outside the link",
    input: "Reach us at /contact/.",
    expect: [{ kind: "p", parts: ["Reach us at ", "link:/contact/:/contact/", "."] }],
  },
  {
    name: "a slash inside a word stays plain text",
    input: "CI/CD pipelines are our bread and butter.",
    expect: [{ kind: "p", text: "CI/CD pipelines are our bread and butter." }],
  },
  {
    name: "an explicit link is kept",
    input: "Read [the docs](/about/) now.",
    expect: [{ kind: "p", parts: ["Read ", "link:/about/:the docs", " now."] }],
  },
  {
    name: "a javascript link is not turned into a link",
    input: "[click](javascript:alert(1))",
    expect: [{ kind: "p", parts: ["plain:click"] }],
  },  {
    name: "a half written bold marker shows as emphasis",
    input: "**What to as",
    expect: [{ kind: "p", parts: ["bold:What to as"] }],
  },
  {
    name: "a data link is not turned into a link",
    input: "[open](data:text/html;base64,PHNjcmlwdD4=)",
    expect: [{ kind: "p", parts: ["plain:open"] }],
  },
  {
    name: "a protocol relative link is not turned into a link",
    input: "[open](//evil.example.com)",
    expect: [{ kind: "p", parts: ["plain:open"] }],
  },
  {
    name: "a backslash link is not turned into a link",
    input: "[open](/\\evil.example.com)",
    expect: [{ kind: "p", parts: ["plain:open"] }],
  },
  {
    name: "a half written link shows as its label",
    input: "[the doc",
    expect: [{ kind: "p", parts: ["plain:the doc"] }],
  },
  {
    name: "a code span",
    input: "Run `kubectl get pods` first.",
    expect: [{ kind: "p", parts: ["Run ", "code:kubectl get pods", " first."] }],
  },
  {
    name: "an external address is marked as external",
    input: "See https://example.com/docs for the detail.",
    expect: [{ kind: "p", parts: ["See ", "link:https://example.com/docs:https://example.com/docs", " for the detail."] }],
  },
  {
    name: "a heading",
    input: "## Services\n\nBody line.",
    expect: [
      { kind: "h", text: "Services" },
      { kind: "p", text: "Body line." },
    ],
  },
  {
    name: "an indented line continues the bullet above it",
    input: "- first item\n  continued\n- second item",
    expect: [{ kind: "ul", items: ["first item continued", "second item"] }],
  },
  {
    name: "a format tag that survived the server is dropped",
    input: "[[FORMAT:bullets]]\n- first item\n- second item",
    expect: [{ kind: "ul", items: ["first item", "second item"] }],
  },
  {
    name: "a format tag on a paragraph is dropped",
    input: "[[FORMAT:highlight]]\n**Key term** in a sentence.",
    expect: [{ kind: "p", parts: ["bold:Key term", " in a sentence."] }],
  },
];

/** Renders one inline run as a comparable string. */
function flat(nodes: InlineNode[]): string[] {
  return nodes.map((node) =>
    typeof node === "string"
      ? node
      : node.kind === "link"
        ? `link:${node.href}:${node.text}`
        : `${node.kind}:${node.text}`,
  );
}

let failures = 0;

for (const test of cases) {
  const blocks = parseBlocks(test.input);
  const actual = blocks.map((block) => {
    if (block.kind === "ul" || block.kind === "ol") {
      return { kind: block.kind, items: block.items.map((item) => flat(item).join("")) };
    }
    return { kind: block.kind, parts: flat(block.inline) };
  });

  const expected = test.expect.map((entry) => {
    if ("parts" in entry) return { kind: entry.kind, parts: entry.parts };
    if ("items" in entry) return { kind: entry.kind, items: entry.items };
    return { kind: entry.kind, parts: [entry.text] };
  });

  const a = JSON.stringify(actual);
  const b = JSON.stringify(expected);
  if (a === b) {
    console.log(`ok   ${test.name}`);
  } else {
    failures += 1;
    console.log(`FAIL ${test.name}`);
    console.log(`  expected ${b}`);
    console.log(`  actual   ${a}`);
  }
}

console.log(failures ? `\n${failures} failing case(s).` : "\nAll cases pass.");
process.exit(failures ? 1 : 0);
