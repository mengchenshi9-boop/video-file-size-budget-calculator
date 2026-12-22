import type { ReactNode } from "react";
import type { PageSection } from "../../lib/content";

/** Approved copy with its inline links and bold kept: [words](href), **words**. */
export function md(text: string): ReactNode[] {
  const out: ReactNode[] = [];
  const re = /\[([^\]]+)\]\(([^)\s]+)\)|\*\*([^*]+)\*\*/g;
  let last = 0;
  let m: RegExpExecArray | null;
  let i = 0;
  while ((m = re.exec(text))) {
    if (m.index > last) out.push(text.slice(last, m.index));
    if (m[1]) out.push(<a key={i++} href={m[2]}>{m[1]}</a>);
    else out.push(<strong key={i++}>{m[3]}</strong>);
    last = m.index + m[0].length;
  }
  if (last < text.length) out.push(text.slice(last));
  return out;
}

/** Paragraphs of a body, split on blank lines. */
export function paragraphs(body: string): string[] {
  return body.split(/\n\s*\n/).map((p) => p.trim()).filter(Boolean);
}

export type CopySection = PageSection;

/** A section's body and list, shared by the pages that read it as prose. */
export function sectionBody(section: CopySection): { body: ReactNode; items: { title: ReactNode; body: ReactNode }[] } {
  return {
    body: <>{paragraphs(section.body).map((p, i) => <p key={i}>{md(p)}</p>)}</>,
    items: (section.items ?? []).map((item) => ({ title: md(item.title), body: md(item.body) })),
  };
}
