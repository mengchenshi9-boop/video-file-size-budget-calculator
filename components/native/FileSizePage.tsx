import type { NativeRouteProps } from "./registry";
import { uiStringsFor } from "../../lib/ui-strings";
import { Closing, Faq, HeroTool, Section, ToolFrame, Points } from "../Layout";
import { SiteFooter, SiteHeader, SkipLink } from "../site/SiteChrome";
import { FileSizeTool } from "./FileSizeTool";

/** Video File Size Calculator: the same chrome and sections as the home and cookie pages. */
export default function FileSizePage({ route, content, config }: NativeRouteProps) {
  const t = uiStringsFor(config.language || "en");
  const sections = content.sections;
  const about = sections.find((s) => s.id === "calculator");
  const closing = sections[sections.length - 1];
  const rest = sections.filter((s) => s !== about && s !== closing);
  const cta = content.ctas?.[0];
  const closingAction = <a className="ss-primary site-button" href="#calculator">{t.fileSizeClosingAction}</a>;
  return (
    <div className="site-page">
      <SkipLink t={t} />
      <SiteHeader config={config} current={route.path} t={t} />
      <main id="main">
        <HeroTool id="calculator" title={content.h1} intro={[content.heroText, about?.body].filter(Boolean).join("\n\n")}>
          <ToolFrame id="tool" label={t.fileSizeToolLabel}>
            <FileSizeTool t={t} language={config.language || "en"} />
          </ToolFrame>
        </HeroTool>
        {rest.map((section) => {
          if (section.id === "faq") {
            return (
              <Section key={section.id} id={section.id} title={section.title} lead={section.body}>
                <Faq items={(content.faq ?? []).map((f) => ({ question: f.question, answer: f.answer }))} />
              </Section>
            );
          }
          if (section.table) {
            const { rows, columns, caption } = section.table;
            return (
              <Section key={section.id} id={section.id} title={section.title} lead={section.body}>
                <div className="ss-scroll">
                  <table className="site-table" aria-label={caption}>
                    <thead><tr>{columns.map((c) => <th key={c} scope="col">{c}</th>)}</tr></thead>
                    <tbody>{rows.map((row, i) => <tr key={i}>{row.cells.map((cell, j) => <td key={j} data-label={columns[j]}>{cell}</td>)}</tr>)}</tbody>
                  </table>
                </div>
              </Section>
            );
          }
          if (section.items?.length) {
            return (
              <Section key={section.id} id={section.id} title={section.title} lead={section.body}>
                <Points items={section.items.map((item) => ({ title: item.title, text: item.body }))} />
              </Section>
            );
          }
          return <Section key={section.id} id={section.id} title={section.title} lead={section.body} />;
        })}
        <Closing id={closing.id} title={closing.title} line={closing.body} action={closingAction} />
        {cta ? <Section id="next-tool" title={t.fileSizeNext}><p><a className="ss-primary site-button" href={cta.href}>{cta.label}</a></p></Section> : null}
      </main>
      <SiteFooter config={config} t={t} />
    </div>
  );
}
