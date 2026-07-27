import { Link, useNavigate } from '@tanstack/react-router';

/**
 * Sticky top bar shared by the public marketing pages (landing, legal).
 *
 * On the landing page itself the section links are in-page anchors; elsewhere
 * they route back to `/` with the matching hash.
 */
export const MarketingNav: React.FC<{ onLanding?: boolean }> = ({ onLanding }) => {
  const navigate = useNavigate();

  const sectionLink = (hash: string, label: string) =>
    onLanding ? (
      <a href={`#${hash}`} className="lp-nav-link">
        {label}
      </a>
    ) : (
      <Link to="/" hash={hash} className="lp-nav-link">
        {label}
      </Link>
    );

  const wordmark = (
    <>
      <div className="lp-logo">M</div>
      <span>MBank</span>
    </>
  );

  return (
    <nav className="lp-nav">
      {onLanding ? (
        <a href="#top" className="lp-wordmark">
          {wordmark}
        </a>
      ) : (
        <Link to="/" className="lp-wordmark">
          {wordmark}
        </Link>
      )}

      <div className="lp-nav-links">
        {sectionLink('features', 'Features')}
        {sectionLink('security', 'Security')}
      </div>

      <div className="lp-nav-actions">
        <button type="button" className="lp-link-btn" onClick={() => navigate({ to: '/login' })}>
          Log in
        </button>
        <button
          type="button"
          className="lp-btn lp-btn--primary"
          onClick={() => navigate({ to: '/login', search: { tab: 'register' } })}
        >
          Open account
        </button>
      </div>
    </nav>
  );
};
