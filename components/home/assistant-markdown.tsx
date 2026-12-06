"use client";

import { useMemo } from "react";
import type { ReactNode } from "react";
import { parseBlocks, type InlineNode } from "./assistant-markdown-parse";
import styles from "./assistant-markdown.module.css";

/**
 * Renders a reply as formatted blocks.
 *
 * The reply is model output written into the page, so it is never inserted as
 * HTML. Everything becomes React elements, which means there is no
 * `dangerouslySetInnerHTML` anywhere in the path: a reply that contains markup
 * is shown as text rather than executed. Links are limited to http, https and
 * site-relative paths, so a reply cannot smuggle in a `javascript:` or
 * `data:` link either.
 *
 * Supported: paragraphs, bullet and numbered lists, `**bold**`, `*italic*`,
 * `` `code` ``, `[text](url)`, headings, and bare site paths or web addresses
 * that are turned into links on the fly.
 */

/** Turns one parsed inline run into React elements. */
function renderNode(node: InlineNode, key: string): ReactNode {
  if (typeof node === "string") return node;

  if (node.kind === "bold") return <strong className={styles.strong} key={key}>{node.text}</strong>;
  if (node.kind === "italic") return <em className={styles.italic} key={key}>{node.text}</em>;
  if (node.kind === "code") return <code className={styles.code} key={key}>{node.text}</code>;
  if (node.kind === "plain") return <span key={key}>{node.text}</span>;

  /* External links open in a new tab and never carry the opener. */
  return (
    <a
      className={styles.link}
      key={key}
      href={node.href}
      {...(node.external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
    >
      {node.text}
    </a>
  );
}

export function AssistantMarkdown({ content, trailing }: { content: string; trailing?: ReactNode }) {
  /* The reply is re-parsed on every streamed token, so the parse is memoised
     against the text rather than run again for each frame. */
  const blocks = useMemo(() => parseBlocks(content), [content]);

  if (!blocks.length) {
    /* Nothing has arrived yet, or the reply ended on a stray line break. The
       caret still needs somewhere to sit. */
    if (trailing === undefined) return null;
    return <div className={styles.root}><p className={styles.paragraph}>{trailing}</p></div>;
  }

  return (
    <div className={styles.root}>
      {blocks.map((block, index) => {
        const isLast = index === blocks.length - 1;
        /* The live caret belongs at the very end of the reply: inside the last
           paragraph, or inside the last bullet when the reply ends on a list. */
        const tail = isLast ? trailing : undefined;

        if (block.kind === "h") {
          return (
            <p className={styles.heading} key={index}>
              {block.inline.map((node, nodeIndex) => renderNode(node, `h${index}-${nodeIndex}`))}
              {tail}
            </p>
          );
        }
        if (block.kind === "ul" || block.kind === "ol") {
          const List = block.kind === "ol" ? "ol" : "ul";
          return (
            <List className={styles.list} key={index}>
              {block.items.map((item, itemIndex) => {
                const last = itemIndex === block.items.length - 1;
                return (
                  <li className={styles.item} key={itemIndex}>
                    {item.map((node, nodeIndex) => renderNode(node, `i${index}-${itemIndex}-${nodeIndex}`))}
                    {last && tail}
                  </li>
                );
              })}
            </List>
          );
        }
        return (
          <p className={styles.paragraph} key={index}>
            {block.inline.map((node, nodeIndex) => renderNode(node, `p${index}-${nodeIndex}`))}
            {tail}
          </p>
        );
      })}
    </div>
  );
}

export default AssistantMarkdown;
