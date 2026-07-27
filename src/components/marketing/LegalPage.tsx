import { Link } from '@tanstack/react-router';
import { MarketingNav } from './MarketingNav';
import '../../styles/landing.css';

/**
 * Shared layout for the legal pages (`MBank Terms.dc.html`,
 * `MBank Privacy.dc.html`) — the two designs are identical apart from their
 * content: marketing nav, legal header, sticky table of contents beside a
 * numbered article, contact callout, and the slim legal footer.
 */

export interface LegalSection {
  id: string;
  title: string;
  paras: string[];
  bullets?: string[];
}

interface LegalPageProps {
  title: string;
  /** e.g. "Last updated: July 1, 2026 · Effective immediately" */
  updated: string;
  intro: React.ReactNode;
  sections: LegalSection[];
  callout: { title: string; lead: React.ReactNode; email: string };
  /** Which footer link renders as the current page. */
  current: 'terms' | 'privacy';
}

const sectionNumber = (index: number): string => String(index + 1).padStart(2, '0');

export const LegalPage: React.FC<LegalPageProps> = ({
  title,
  updated,
  intro,
  sections,
  callout,
  current,
}) => (
  <div className="mb-landing">
    <MarketingNav />

    <header className="lp-legal-head">
      <div className="lp-container">
        <div className="lp-eyebrow">Legal</div>
        <h1>{title}</h1>
        <p className="lp-legal-meta">{updated}</p>
      </div>
    </header>

    <div className="lp-legal-body">
      <aside className="lp-toc">
        <div className="lp-toc-head">On this page</div>
        <nav className="lp-toc-links">
          {sections.map((section) => (
            <a key={section.id} href={`#${section.id}`} className="lp-toc-link">
              {section.title}
            </a>
          ))}
        </nav>
      </aside>

      <article className="lp-article">
        <p className="lp-article-intro">{intro}</p>

        {sections.map((section, index) => (
          <section key={section.id} id={section.id} className="lp-legal-section">
            <h2>
              <span className="lp-legal-num">{sectionNumber(index)}</span>
              {section.title}
            </h2>
            {section.paras.map((para) => (
              <p key={para}>{para}</p>
            ))}
            {section.bullets && (
              <div className="lp-bullets">
                {section.bullets.map((bullet) => (
                  <div key={bullet} className="lp-bullet">
                    <span>{bullet}</span>
                  </div>
                ))}
              </div>
            )}
          </section>
        ))}

        <div className="lp-callout">
          <div className="lp-callout-title">{callout.title}</div>
          <p>
            {callout.lead} <a href={`mailto:${callout.email}`}>{callout.email}</a> or through
            in-app support, available 24/7.
          </p>
        </div>
      </article>
    </div>

    <footer className="lp-footer lp-footer--slim">
      <div className="lp-footer-slim-row">
        <Link to="/" className="lp-wordmark" style={{ marginRight: 0 }}>
          <div className="lp-logo" style={{ width: 30, height: 30, borderRadius: 8 }}>
            M
          </div>
          <span style={{ fontSize: 16, color: '#fff' }}>MBank</span>
        </Link>
        <span className="lp-footer-legal">
          {current === 'terms' ? (
            <span className="is-current">Terms</span>
          ) : (
            <Link to="/terms">Terms</Link>
          )}
          <span>·</span>
          {current === 'privacy' ? (
            <span className="is-current">Privacy</span>
          ) : (
            <Link to="/privacy">Privacy</Link>
          )}
          <span>·</span>
          {/* Cookies gets a link once that page exists. */}
          <span>Cookies</span>
        </span>
      </div>
    </footer>
  </div>
);
