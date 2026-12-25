import type { NativeRouteProps } from "./registry";
import { uiStringsFor } from "../../lib/ui-strings";
import { Faq, Section } from "../Layout";
import { SiteFooter, SiteHeader, SkipLink } from "../site/SiteChrome";
import { sectionBody } from "../site/Prose";

/**
 * Privacy and Terms read as one document: the h1, a line that says when it was
 * last changed, an index of its sections, then each section at its own anchor.
 * The summary sits first as a band; the rest is a reading column.
 */
export function DocumentPage({ route, content, config, kind }: NativeRouteProps & { kind: "privacy" | "terms" }) {
  const t = uiStringsFor(config.language || "en");
  const sections = content.sections;
  const [first, ...rest] = sections;
  const closeId = kind === "privacy" ? "contact" : "calculator";
  const closeHref = kind === "privacy" ? "/contact/" : "/#calculator";
  return (
    <>
      <SkipLink t={t} />
      <SiteHeader config={config} current={route.path} t={t} />
      <main id={`main document-${kind}`} className={`inner-page document-page`}>
        <Section id={kind} title={content.h1} lead={content.heroText} level={1}>
          {route.lastModified ? (
            <p className="ss-updated">
              Last updated{" "}
              <time dateTime={route.lastModified}>
                {new Date(`${route.lastModified}T00:00:00Z`).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" })}
              </time>
            </p>
          ) : null}
          {first ? (
            <Section id={first.id} title={first.title} band className="document-summary">
              {sectionBody(first).body}
              {sectionBody(first).items.length ? <ul className="document-list">{sectionBody(first).items.map((item, i) => <li key={i}><strong>{item.title}</strong> {item.body}</li>)}</ul> : null}
            </Section>
          ) : null}
        </Section>
        <nav className="document-index" aria-label={t.onThisPage}>
          <p>{t.onThisPage}</p>
          <ol>{sections.map((s) => <li key={s.id}><a href={`#${s.id}`}>{s.title}</a></li>)}</ol>
        </nav>
        {rest.map((section) => {
          const { body, items } = sectionBody(section);
          return (
            <Section key={section.id} id={section.id} title={section.title}>
              {body}
              {items.length ? <ul className="document-list">{items.map((item, i) => <li key={i}><strong>{item.title}</strong> {item.body}</li>)}</ul> : null}
            </Section>
          );
        })}
        {content.faq?.length ? <Section id="faq" title={t.faqTitle}><Faq items={content.faq.map((f) => ({ question: f.question, answer: f.answer }))} /></Section> : null}
        <Section id="closing" title={t.backToToolTitle} lead={t.backToToolBody} band className="ss-closing">
          <div className="ss-closing-action"><a className="ss-primary site-button" href={closeHref}>{t.closingAction}</a></div>
        </Section>
      </main>
      <SiteFooter config={config} t={t} />
    </>
  );
}

export default function PrivacyPage(props: NativeRouteProps) {
  return <DocumentPage {...props} kind="privacy" />;
}
