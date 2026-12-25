import type { ReactNode } from "react";
import type { NativeRouteProps } from "./registry";
import { uiStringsFor } from "../../lib/ui-strings";
import { Faq, Section } from "../Layout";
import { SiteFooter, SiteHeader, SkipLink } from "../site/SiteChrome";
import { md } from "../site/Prose";

/** Body copy that keeps its own step and bullet lines as lists. */
function prose(body: string): ReactNode[] {
  const out: ReactNode[] = [];
  let ordered: string[] = [];
  let bullets: string[] = [];
  const flush = () => {
    if (ordered.length) out.push(<ol key={`o${out.length}`}>{ordered.map((li, i) => <li key={i}>{md(li)}</li>)}</ol>);
    if (bullets.length) out.push(<ul key={`u${out.length}`}>{bullets.map((li, i) => <li key={i}>{md(li)}</li>)}</ul>);
    ordered = [];
    bullets = [];
  };
  for (const para of body.split(/\n\s*\n/)) {
    for (const line of para.split("\n")) {
      const text = line.trim();
      if (!text) continue;
      const num = text.match(/^(\d+)[.)]\s+(.*)$/);
      if (num) { bullets.length && flush(); ordered.push(num[2]); continue; }
      if (/^[-*]\s+/.test(text)) { ordered.length && flush(); bullets.push(text.replace(/^[-*]\s+/, "")); continue; }
      flush();
      out.push(<p key={`p${out.length}`}>{md(text)}</p>);
    }
  }
  flush();
  return out;
}

/** Bitrate-formula guide: the same chrome, type and section rhythm as the other document pages. */
export default function BitrateFormulaPage({ route, content, config }: NativeRouteProps) {
  const t = uiStringsFor(config.language || "en");
  const sections = content.sections;
  const cta = content.ctas?.[0];
  return (
    <>
      <SkipLink t={t} />
      <SiteHeader config={config} current={route.path} t={t} />
      <main id="main" className="inner-page document-page document-guide">
        <Section id="guide" title={content.h1} lead={content.heroText} level={1}>
          {cta ? (
            <div className="ss-closing-action">
              <a className={cta.primary === false ? "site-button" : "ss-primary site-button"} href={cta.href}>{cta.label}</a>
            </div>
          ) : null}
          <nav className="document-index" aria-label={t.onThisPage}>
            <p>{t.onThisPage}</p>
            <ol>{sections.map((s) => <li key={s.id}><a href={`#${s.id}`}>{s.title}</a></li>)}</ol>
          </nav>
        </Section>
        {sections.map((section) => {
          const { body, items } = { body: prose(section.body), items: section.items ?? [] };
          return (
            <Section key={section.id} id={section.id} title={section.title}>
              {body}
              {items.length ? <ul className="document-list">{items.map((item, i) => <li key={i}><strong>{md(item.title)}</strong> {md(item.body)}</li>)}</ul> : null}
            </Section>
          );
        })}
        {content.faq?.length ? <Section id="faq" title={t.faqTitle}><Faq items={content.faq.map((f) => ({ question: f.question, answer: f.answer }))} /></Section> : null}
        {cta ? (
          <Section id="closing" title={t.backToToolTitle} band className="ss-closing">
            <div className="ss-closing-action"><a className="ss-primary site-button" href={cta.href}>{cta.label}</a></div>
          </Section>
        ) : null}
      </main>
      <SiteFooter config={config} t={t} />
    </>
  );
}
