import type { NativeRouteProps } from "./registry";
import { uiStringsFor } from "../../lib/ui-strings";
import { Faq, Section } from "../Layout";
import { SiteFooter, SiteHeader, SkipLink } from "../site/SiteChrome";
import { ContactForm } from "../site/ContactForm";
import { md, sectionBody } from "../site/Prose";

const LAST_UPDATED = "Last updated";

/** Contact: the form is the page's object, set left with the reason to write beside it. */
export default function ContactPage({ route, content, config }: NativeRouteProps) {
  const t = uiStringsFor(config.language || "en");
  const sections = content.sections;
  const lead = sections.find((s) => s.items?.length) ?? sections[0];
  const rest = sections.filter((s) => s !== lead);
  return (
    <>
      <SkipLink t={t} />
      <SiteHeader config={config} current={route.path} t={t} />
      <main id="main" className="inner-page contact-page">
        <Section id="contact" title={content.h1} lead={content.heroText} level={1} className="contact-hero">
          <div className="contact-grid">
            <ContactForm t={t} />
            {lead ? (
              <div className="contact-aside">
                <h2 id={`${lead.id}-title`}>{lead.title}</h2>
                <ul className="contact-reasons">{(lead.items ?? []).map((item, i) => <li key={i}><strong>{md(item.title)}</strong> {md(item.body)}</li>)}</ul>
                {lead.body ? <p>{md(lead.body)}</p> : null}
              </div>
            ) : null}
          </div>
          {route.lastModified ? (
            <p className="ss-updated">
              {LAST_UPDATED}{" "}
              <time dateTime={route.lastModified}>
                {new Date(`${route.lastModified}T00:00:00Z`).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" })}
              </time>
            </p>
          ) : null}
        </Section>
        {rest.map((section) => {
          const { body, items } = sectionBody(section);
          if (section.id === "faq") return null;
          if (section.id === "closing") {
            return (
              <Section key={section.id} id={section.id} title={section.title} lead={body} className="ss-closing">
                <a className="ss-primary site-button" href="/#calculator">{t.closingAction}</a>
              </Section>
            );
          }
          return (
            <Section key={section.id} id={section.id} title={section.title} lead={body}>
              {items.length ? <ul className="contact-list">{items.map((item, i) => <li key={i}><strong>{item.title}</strong> {item.body}</li>)}</ul> : null}
            </Section>
          );
        })}
        {content.faq?.length ? (
          <Section id="faq" title={t.faqTitle}><Faq items={content.faq.map((f) => ({ question: f.question, answer: f.answer }))} /></Section>
        ) : null}
      </main>
      <SiteFooter config={config} t={t} />
    </>
  );
}
