import type { ReactNode } from "react";
import type { NativeRouteProps } from "./registry";
import { uiStringsFor } from "../../lib/ui-strings";
import { Faq, Section } from "../Layout";
import { SiteFooter, SiteHeader, SkipLink } from "../site/SiteChrome";
import { md, sectionBody } from "../site/Prose";

/** Small fact tables that sit beside the two prose sections, so no half of the screen is empty. */
const ASIDES: Record<string, ReactNode> = {
  "what-the-calculator-stores": (
    <table className="site-table">
      <caption>What the calculator keeps</caption>
      <tbody>
        <tr><th scope="row">Numbers you type</th><td>Used in your browser, then gone</td></tr>
        <tr><th scope="row">Video files</th><td>Never uploaded</td></tr>
        <tr><th scope="row">Cookies set by the calculator</th><td>0</td></tr>
      </tbody>
    </table>
  ),
  "your-choices": (
    <table className="site-table">
      <caption>What each choice changes</caption>
      <tbody>
        <tr><th scope="row">Block analytics</th><td>You leave the recordings; the calculator is unchanged</td></tr>
        <tr><th scope="row">Block all cookies</th><td>Everything on the site still works</td></tr>
        <tr><th scope="row">Delete cookies</th><td>Nothing to delete from the calculator itself</td></tr>
      </tbody>
    </table>
  ),
};

/** Cookie policy: the table of what is set comes first; the policy follows it. */
export default function CookiesPage({ route, content, config }: NativeRouteProps) {
  const t = uiStringsFor(config.language || "en");
  const sections = content.sections;
  const tableSection = sections.find((s) => s.table?.rows?.length);
  const rest = sections.filter((s) => s !== tableSection);
  const table = tableSection?.table;
  return (
    <>
      <SkipLink t={t} />
      <SiteHeader config={config} current={route.path} t={t} />
      <main id="main" className="inner-page document-page document-cookies">
        <Section id="cookies" title={content.h1} lead={content.heroText} level={1}>
          <nav className="document-index" aria-label={t.onThisPage}>
            <p>{t.onThisPage}</p>
            <ol>{sections.map((s) => <li key={s.id}><a href={`#${s.id}`}>{s.title}</a></li>)}</ol>
          </nav>
        </Section>
        {table && tableSection ? (
          <Section id={tableSection.id} title={tableSection.title} lead={tableSection.body} band>
            <div className="ss-scroll">
              <table className="site-table">
                {table.caption ? <caption>{table.caption}</caption> : null}
                <thead><tr>{table.columns.map((c) => <th key={c} scope="col">{c}</th>)}</tr></thead>
                <tbody>{table.rows.map((row, i) => <tr key={i}>{row.cells.map((cell, j) => <td key={j} data-label={table.columns[j]}>{md(cell)}</td>)}</tr>)}</tbody>
              </table>
            </div>
          </Section>
        ) : null}
        {rest.map((section) => {
          const { body, items } = sectionBody(section);
          const aside = ASIDES[section.id];
          return (
            <Section key={section.id} id={section.id} title={section.title} aside={aside}>
              {body}
              {items.length ? <ul className="document-list">{items.map((item, i) => <li key={i}><strong>{item.title}</strong> {item.body}</li>)}</ul> : null}
            </Section>
          );
        })}
        {content.faq?.length ? <Section id="faq" title={t.faqTitle}><Faq items={content.faq.map((f) => ({ question: f.question, answer: f.answer }))} /></Section> : null}
        <Section id="closing" title={t.backToToolTitle} lead={t.backToToolBody} band className="ss-closing">
          <div className="ss-closing-action"><a className="ss-primary site-button" href="/#calculator">{t.closingAction}</a></div>
        </Section>
      </main>
      <SiteFooter config={config} t={t} />
    </>
  );
}
