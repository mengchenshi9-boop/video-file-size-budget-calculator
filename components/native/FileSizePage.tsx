import type { NativeRouteProps } from "./registry";
import { uiStringsFor } from "../../lib/ui-strings";
import { Faq, HeroTool, Section, ToolFrame, Points, inline } from "../Layout";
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
  // The page ends back at its own tool: the action returns to the calculator on this page.
  const closingAction = <a className="ss-primary site-button" href="#tool">{t.fileSizeClosingAction}</a>;
  // Order the page as its visitors ask: the content sections and the next-step
  // pointer first, the questions after them, and the closing return to the tool last.
  const questions = rest.find((s) => s.id === "faq");
  const body = rest.filter((s) => s !== questions);

  return (
    <div className="site-page">
      <SkipLink t={t} />
      <SiteHeader config={config} current={route.path} t={t} />
      <main id="main" className="inner-page">
        <HeroTool id="calculator" title={content.h1}>
          <p>{inline(content.heroText ?? "")}</p>
          <ToolFrame id="tool" label={t.fileSizeToolLabel}>
            <FileSizeTool t={t} language={config.language || "en"} />
          </ToolFrame>
        </HeroTool>
        {body.map((section) => {
          const [lead, ...details] = (section.body ?? "").split("\n\n");
          if (section.id === "faq") {
            return (
              <Section key={section.id} id={section.id} title={section.title} lead={lead}>
                {details.map((text) => <p key={text}>{inline(text)}</p>)}
                <Faq items={(content.faq ?? []).map((f) => ({ question: f.question, answer: f.answer }))} />
              </Section>
            );
          }
          if (section.table) {
            const { rows, columns, caption } = section.table;
            return (
              <Section key={section.id} id={section.id} title={section.title} lead={lead}>
                {details.map((text) => <p key={text}>{inline(text)}</p>)}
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
              <Section key={section.id} id={section.id} title={section.title} lead={lead}>
                {details.map((text) => <p key={text}>{inline(text)}</p>)}
                <Points items={section.items.map((item) => ({ title: item.title, text: item.body }))} />
              </Section>
            );
          }
          return <Section key={section.id} id={section.id} title={section.title} lead={lead}>
            {details.map((text) => <p key={text}>{inline(text)}</p>)}
            {section.id === "worked-example" ? (
              <figure className="ss-figure">
                <img src="/images/example-cap-bars.png" width={1200} height={420} alt="Bar chart of the worked example's parts in megabytes: video 600.0 MB, audio 9.6 MB, spare share 18.3 MB, total 627.9 MB." loading="lazy" />
                <figcaption>The export in parts: the video stream carries almost the whole total; audio and the spare share add the remaining 27.9&nbsp;MB.</figcaption>
              </figure>
            ) : null}
          </Section>;
        })}
        {cta ? <Section id="next-tool" title={t.fileSizeNext}><p><a className="ss-primary site-button" href={cta.href}>{cta.label}</a></p></Section> : null}
        {questions ? [questions].map((section) => (
          <Section key={section.id} id={section.id} title={section.title} lead={section.body}>
            <Faq items={(content.faq ?? []).map((f) => ({ question: f.question, answer: f.answer }))} />
          </Section>
        )) : null}
        <Section id={closing.id} title={closing.title} lead={closing.body}>
          <p>{closingAction}</p>
        </Section>
      </main>
      <SiteFooter config={config} t={t} />
    </div>
  );
}
