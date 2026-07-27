import { LegalPage } from '../components/marketing/LegalPage';
import type { LegalSection } from '../components/marketing/LegalPage';

/** Privacy Policy, implementing `MBank Privacy.dc.html`. */

const sections: LegalSection[] = [
  {
    id: 'collect',
    title: 'Information we collect',
    paras: [
      'We collect only what we need to run your account safely and comply with financial regulations. This falls into a few clear categories:',
    ],
    bullets: [
      'Identity data — your name, date of birth, government ID, and photo, used to verify who you are.',
      'Contact data — phone number, email, and address so we can reach you and secure your account.',
      'Financial data — transactions, balances, and card activity generated as you use MBank.',
      'Device data — device model, operating system, and app version to keep the service secure and reliable.',
    ],
  },
  {
    id: 'use',
    title: 'How we use your information',
    paras: [
      'Your information is used strictly to provide and improve your banking experience, and to meet our legal obligations.',
    ],
    bullets: [
      'Operating your account and processing transactions.',
      'Detecting and preventing fraud through real-time monitoring.',
      'Meeting anti-money-laundering and regulatory requirements.',
      'Sending service notices and, only with your consent, product updates.',
    ],
  },
  {
    id: 'sharing',
    title: 'How we share information',
    paras: [
      'We do not sell your personal data to anyone. We share it only in limited, necessary circumstances: with regulators and law enforcement where legally required, with trusted service providers who process data on our behalf under strict contracts, and with payment networks to complete the transactions you request.',
    ],
  },
  {
    id: 'security',
    title: 'How we protect your data',
    paras: [
      'Every piece of data is encrypted with 256-bit encryption, both on your device and on our servers. Access is tightly controlled, high-value actions require step-up verification, and our systems are monitored around the clock for unusual activity.',
    ],
  },
  {
    id: 'rights',
    title: 'Your rights and choices',
    paras: ['You are in control of your data. At any time you can:'],
    bullets: [
      'Access a copy of the personal data we hold about you.',
      'Correct information that is inaccurate or out of date.',
      'Request deletion of your data, subject to legal retention rules.',
      'Opt out of marketing communications with a single tap.',
    ],
  },
  {
    id: 'retention',
    title: 'Data retention',
    paras: [
      'We keep your information for as long as your account is active and for a period afterward as required by financial regulations — typically up to seven years for transaction records. After that, data is securely deleted or anonymized.',
    ],
  },
  {
    id: 'cookies',
    title: 'Cookies and tracking',
    paras: [
      'Our app and website use essential cookies to keep you logged in and secure. Optional analytics cookies help us improve the product, and you can manage these preferences at any time in your settings.',
    ],
  },
  {
    id: 'changes',
    title: 'Changes to this policy',
    paras: [
      'We may update this policy as our services evolve or regulations change. When we make material changes, we will notify you in the app and update the date at the top of this page before the changes take effect.',
    ],
  },
];

export const Privacy: React.FC = () => (
  <LegalPage
    current="privacy"
    title="Privacy Policy"
    updated="Last updated: July 1, 2026 · Effective immediately"
    intro="At MBank, your privacy is not a feature — it is the foundation. This policy explains what information we collect, how we use it, and the choices you have. We never sell your personal data. Ever."
    sections={sections}
    callout={{
      title: 'Questions about your privacy?',
      lead: 'Contact our Data Protection Officer at',
      email: 'privacy@mbank.com',
    }}
  />
);
