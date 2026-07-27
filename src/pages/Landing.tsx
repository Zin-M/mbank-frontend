import { Link, useNavigate } from '@tanstack/react-router';
import { MarketingNav } from '../components/marketing/MarketingNav';
import '../styles/landing.css';

/**
 * Public marketing page, implementing `MBank Landing.dc.html`:
 * sticky nav → hero with a floating phone mock → partner strip → features →
 * security → CTA → footer.
 */

const features = [
  {
    icon: '⚡',
    bg: '#eef0fb',
    title: 'Instant transfers',
    desc: 'Send money to anyone in seconds — free, 24/7, even on weekends and holidays.',
  },
  {
    icon: '📊',
    bg: '#e7f6ea',
    title: 'Spending insights',
    desc: 'Automatic categories and monthly usage charts show exactly where your money goes.',
  },
  {
    icon: '💳',
    bg: '#fdeef0',
    title: 'Smart cards',
    desc: 'Freeze, unfreeze, and set limits on your virtual and physical cards instantly.',
  },
  {
    icon: '🎯',
    bg: '#fff4e6',
    title: 'Savings goals',
    desc: 'Set a target, automate deposits, and watch your savings grow on autopilot.',
  },
  {
    icon: '🌍',
    bg: '#eafaf7',
    title: 'Multi-currency',
    desc: 'Hold and exchange multiple currencies at real market rates with no hidden markup.',
  },
  {
    icon: '💬',
    bg: '#f2f0fb',
    title: 'Human support',
    desc: 'Chat with a real person in under two minutes, any hour of the day.',
  },
];

const security = [
  {
    icon: '🛡',
    title: 'Step-up verification',
    desc: 'High-value transactions trigger a second layer of confirmation automatically.',
  },
  {
    icon: '👁',
    title: 'Real-time monitoring',
    desc: 'We watch for unusual activity around the clock and alert you the moment it happens.',
  },
  {
    icon: '🔐',
    title: '256-bit encryption',
    desc: 'Your data is encrypted end-to-end, on your device and on our servers.',
  },
  {
    icon: '🏛',
    title: 'Regulated & insured',
    desc: 'Licensed by the central bank with deposits protected up to statutory limits.',
  },
];

const stats = [
  { value: '2.4M+', label: 'Active customers' },
  { value: '4.9★', label: 'App Store rating' },
  { value: '$0', label: 'Monthly fees' },
];

const partners = ['Yangon Co.', 'Delta Pay', 'Ayeyar', 'NovaTech', 'Sule Group'];

// `href` marks a link with a real destination; the rest render as plain
// labels rather than controls that go nowhere.
type FooterLink = { label: string; href?: string };

const footerCols: { head: string; links: FooterLink[] }[] = [
  {
    head: 'Product',
    links: [
      { label: 'Features', href: '#features' },
      { label: 'Security', href: '#security' },
      { label: 'Pricing' },
      { label: 'Mobile app' },
    ],
  },
  { head: 'Company', links: [{ label: 'About' }, { label: 'Careers' }, { label: 'Press' }, { label: 'Blog' }] },
  {
    head: 'Support',
    links: [{ label: 'Help center' }, { label: 'Contact' }, { label: 'Status' }, { label: 'Community' }],
  },
];

const Logo: React.FC<{ className?: string }> = ({ className }) => (
  <div className={className ?? 'lp-logo'}>M</div>
);

export const Landing: React.FC = () => {
  const navigate = useNavigate();

  const goToRegister = () => navigate({ to: '/login', search: { tab: 'register' } });

  return (
    <div className="mb-landing">
      <MarketingNav onLanding />

      {/* HERO */}
      <header className="lp-hero" id="top">
        <div className="lp-orb lp-orb--right" />
        <div className="lp-orb lp-orb--left" />

        <div className="lp-container lp-hero-grid">
          <div>
            <div className="lp-badge">
              <i />
              Now live in Myanmar
            </div>
            <h1 className="lp-h1">Banking that moves at the speed of you.</h1>
            <p className="lp-lead">
              Send money, track spending, and manage every account from one beautifully simple
              app. No branches, no queues, no surprises.
            </p>
            <div className="lp-hero-actions">
              <button type="button" className="lp-btn lp-btn--hero" onClick={goToRegister}>
                Open a free account
              </button>
              <a href="#features" className="lp-btn lp-btn--outline">
                See how it works →
              </a>
            </div>
            <div className="lp-stats">
              {stats.map((stat) => (
                <div key={stat.label}>
                  <div className="lp-stat-value">{stat.value}</div>
                  <div className="lp-stat-label">{stat.label}</div>
                </div>
              ))}
            </div>
          </div>

          {/* PHONE MOCK */}
          <div className="lp-phone-wrap">
            <div className="lp-phone" aria-hidden="true">
              <div className="lp-phone-screen">
                <div className="lp-phone-head">
                  <div style={{ fontSize: 12.5, opacity: 0.85 }}>Total balance</div>
                  <div
                    style={{
                      fontFamily: "'Sora', sans-serif",
                      fontSize: 28,
                      fontWeight: 800,
                      marginTop: 4,
                    }}
                  >
                    $12,480.55
                  </div>
                </div>

                <div style={{ padding: 16 }}>
                  <div style={{ display: 'flex', gap: 10, marginTop: -30 }}>
                    {[
                      { glyph: '↑', label: 'Send' },
                      { glyph: '↓', label: 'Deposit' },
                      { glyph: '≡', label: 'More' },
                    ].map((tile) => (
                      <div key={tile.label} className="lp-phone-tile">
                        <div style={{ fontSize: 19 }}>{tile.glyph}</div>
                        <div style={{ fontSize: 11, fontWeight: 600, marginTop: 3 }}>
                          {tile.label}
                        </div>
                      </div>
                    ))}
                  </div>

                  <div className="lp-phone-card" style={{ padding: 14 }}>
                    <div style={{ fontSize: 12.5, fontWeight: 700, marginBottom: 12 }}>
                      This month
                    </div>
                    <div style={{ display: 'flex', alignItems: 'flex-end', gap: 9, height: 74 }}>
                      {[
                        { height: '46%', fill: '#dfe3f6' },
                        { height: '70%', fill: '#c3caf0' },
                        { height: '38%', fill: '#dfe3f6' },
                        { height: '88%', fill: 'linear-gradient(180deg,#8a6fd4,#764ba2)' },
                        { height: '60%', fill: '#c3caf0' },
                      ].map((bar, index) => (
                        <div
                          key={index}
                          style={{
                            flex: 1,
                            height: bar.height,
                            borderRadius: '4px 4px 0 0',
                            background: bar.fill,
                          }}
                        />
                      ))}
                    </div>
                  </div>

                  <div className="lp-phone-card" style={{ padding: '6px 14px' }}>
                    {[
                      {
                        icon: '☕',
                        iconBg: '#eef0fb',
                        name: 'Coffee House',
                        when: 'Today',
                        amount: '-$4.20',
                        color: '#cf1322',
                      },
                      {
                        icon: '💰',
                        iconBg: '#e7f6ea',
                        name: 'Salary',
                        when: 'Jul 1',
                        amount: '+$4,250',
                        color: '#3f8600',
                      },
                    ].map((row, index) => (
                      <div
                        key={row.name}
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: 11,
                          padding: '11px 0',
                          borderBottom: index === 0 ? '1px solid #f1f2f7' : undefined,
                        }}
                      >
                        <div
                          style={{
                            width: 34,
                            height: 34,
                            borderRadius: 10,
                            background: row.iconBg,
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            fontSize: 15,
                          }}
                        >
                          {row.icon}
                        </div>
                        <div style={{ flex: 1 }}>
                          <div style={{ fontSize: 12.5, fontWeight: 600 }}>{row.name}</div>
                          <div style={{ fontSize: 11, color: '#9a9aae' }}>{row.when}</div>
                        </div>
                        <div style={{ fontSize: 12.5, fontWeight: 700, color: row.color }}>
                          {row.amount}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </header>

      {/* PARTNER STRIP */}
      <section className="lp-strip">
        <div className="lp-container">
          <div className="lp-strip-label">Trusted by teams and partners across the region</div>
          <div className="lp-strip-logos">
            {partners.map((partner) => (
              <span key={partner}>{partner}</span>
            ))}
          </div>
        </div>
      </section>

      {/* FEATURES */}
      <section id="features" className="lp-section lp-section--alt">
        <div className="lp-container">
          <div className="lp-section-head">
            <div className="lp-eyebrow">Everything in one app</div>
            <h2 className="lp-h2">Made for the way you actually bank</h2>
            <p>Powerful tools that stay out of your way — until you need them.</p>
          </div>
          <div className="lp-features">
            {features.map((feature) => (
              <div key={feature.title} className="lp-card">
                <div className="lp-card-icon" style={{ background: feature.bg }}>
                  {feature.icon}
                </div>
                <div className="lp-card-title">{feature.title}</div>
                <div className="lp-card-desc">{feature.desc}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* SECURITY */}
      <section id="security" className="lp-section">
        <div className="lp-container lp-security">
          <div className="lp-security-panel">
            <div
              className="lp-blob"
              style={{
                bottom: -80,
                right: -60,
                width: 280,
                height: 280,
                background: 'rgba(255,255,255,0.09)',
              }}
            />
            <div style={{ fontSize: 60, marginBottom: 20, position: 'relative' }}>🔒</div>
            <h3 style={{ position: 'relative' }}>Bank-grade security, built in from day one</h3>
            <p style={{ fontSize: 16, lineHeight: 1.65, opacity: 0.9, position: 'relative' }}>
              Every transaction is protected with step-up verification, real-time fraud
              monitoring, and 256-bit encryption.
            </p>
          </div>

          <div className="lp-security-list">
            {security.map((item) => (
              <div key={item.title} className="lp-security-item">
                <div className="lp-security-icon">{item.icon}</div>
                <div>
                  <div
                    style={{
                      fontFamily: "'Sora', sans-serif",
                      fontSize: 17,
                      fontWeight: 700,
                      marginBottom: 5,
                    }}
                  >
                    {item.title}
                  </div>
                  <div style={{ fontSize: 14.5, lineHeight: 1.6, color: '#5a5a72' }}>
                    {item.desc}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="lp-cta-wrap">
        <div className="lp-container lp-cta">
          <div
            className="lp-blob"
            style={{
              top: -90,
              left: -60,
              width: 320,
              height: 320,
              background: 'rgba(255,255,255,0.08)',
            }}
          />
          <div
            className="lp-blob"
            style={{
              bottom: -120,
              right: -40,
              width: 360,
              height: 360,
              background: 'rgba(255,255,255,0.07)',
            }}
          />
          <h2>Ready in under 5 minutes</h2>
          <p>
            Open your MBank account today — no paperwork, no minimum balance, no monthly fees.
          </p>
          <button
            type="button"
            className="lp-btn lp-btn--light"
            style={{ position: 'relative' }}
            onClick={goToRegister}
          >
            Open a free account
          </button>
        </div>
      </section>

      {/* FOOTER */}
      <footer className="lp-footer">
        <div className="lp-container lp-footer-grid">
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 11, marginBottom: 16 }}>
              <Logo />
              <span
                style={{
                  fontFamily: "'Sora', sans-serif",
                  fontSize: 18,
                  fontWeight: 800,
                  color: '#fff',
                }}
              >
                MBank
              </span>
            </div>
            <p className="lp-footer-blurb">
              Modern banking for everyone. Licensed and regulated in Myanmar.
            </p>
          </div>

          {footerCols.map((col) => (
            <div key={col.head}>
              <div className="lp-footer-head">{col.head}</div>
              <div className="lp-footer-links">
                {col.links.map((link) =>
                  link.href ? (
                    <a key={link.label} href={link.href} className="lp-footer-link">
                      {link.label}
                    </a>
                  ) : (
                    <span key={link.label} className="lp-footer-link">
                      {link.label}
                    </span>
                  ),
                )}
              </div>
            </div>
          ))}
        </div>

        <div className="lp-footer-bottom">
          <span>© {new Date().getFullYear()} MBank. All rights reserved.</span>
          <span style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            <button type="button" onClick={() => navigate({ to: '/manager/login' })}>
              Manager login
            </button>
            <span>·</span>
            <Link to="/terms">Terms</Link>
            <span>·</span>
            <Link to="/privacy">Privacy</Link>
            <span>·</span>
            <span>Cookies</span>
          </span>
        </div>
      </footer>
    </div>
  );
};
