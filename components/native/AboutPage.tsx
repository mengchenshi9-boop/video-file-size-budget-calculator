import type { NativeRouteProps } from "./registry";
import { uiStringsFor } from "../../lib/ui-strings";
import { Faq, Section } from "../Layout";
import { SiteFooter, SiteHeader, SkipLink } from "../site/SiteChrome";
import { md, sectionBody } from "../site/Prose";

/** About: the h1, an index of its sections, each section at its anchor, then the way back to the tools. */
export default function AboutPage({ route, content, config }: NativeRouteProps) {
  const t = uiStringsFor(config.language || "en");
  const sections = content.sections;
  const ctas = content.ctas ?? [];
  return (
    <>
      <SkipLink t={t} />
      <SiteHeader config={config} current={route.path} t={t} />
      <main id="main" className="inner-page document-page document-about">
        <Section id="about" title={content.h1} lead={content.heroText} level={1}>
          {ctas.length ? (
            <div className="ss-closing-action">{ctas.map((c) => <a key={c.href} className={`site-button${c.primary ? " ss-primary" : ""}`} href={c.href}>{c.label}</a>)}</div>
          ) : null}
          <nav className="document-index" aria-label={t.onThisPage}>
            <p>{t.onThisPage}</p>
            <ol>{sections.map((s) => <li key={s.id}><a href={`#${s.id}`}>{s.title}</a></li>)}</ol>
          </nav>
        </Section>
        {sections.map((section) => {
          const { body, items } = sectionBody(section);
          return (
            <Section key={section.id} id={section.id} title={section.title}>
              {body}
              {items.length ? <ul className="document-list">{items.map((item, i) => <li key={i}><strong>{item.title}</strong> {item.body}</li>)}</ul> : null}
            </Section>
          );
        })}
        {content.faq?.length ? <Section id="faq" title={t.faqTitle}><Faq items={content.faq.map((f) => ({ question: f.question, answer: f.answer }))} /></Section> : null}
        <Section id="closing" title={t.backToToolTitle} lead={t.aboutBackBody} band className="ss-closing">
          <div className="ss-closing-action"><a className="ss-primary site-button" href="/video-file-size-calculator/">{t.fileSizeClosingAction}</a></div>
        </Section>
      </main>
      <SiteFooter config={config} t={t} />
    </>
  );
}
