import { LegalPage } from '../components/marketing/LegalPage';
import type { LegalSection } from '../components/marketing/LegalPage';

/** Terms of Service, implementing `MBank Terms.dc.html`. */

const sections: LegalSection[] = [
  {
    id: 'accept',
    title: 'Acceptance of terms',
    paras: [
      'By creating an MBank account or using any part of our services, you confirm that you have read, understood, and agree to be bound by these terms and our Privacy Policy. If you do not agree, you may not use MBank.',
    ],
  },
  {
    id: 'eligibility',
    title: 'Eligibility',
    paras: ['To open an account, you must:'],
    bullets: [
      'Be at least 16 years of age.',
      'Provide accurate, complete identity and contact information.',
      'Reside in a country where MBank operates.',
      'Not be barred from using financial services under applicable law.',
    ],
  },
  {
    id: 'account',
    title: 'Your account',
    paras: [
      'You are responsible for keeping your login credentials, PIN, and device secure. You agree to notify us immediately of any unauthorized access. You must not share your account or use it for any unlawful purpose.',
    ],
  },
  {
    id: 'services',
    title: 'Use of services',
    paras: [
      'MBank provides digital banking services including transfers, deposits, cards, and spending insights. We may add, modify, or discontinue features at any time. You agree to use the services only as intended and in compliance with all applicable laws.',
    ],
  },
  {
    id: 'fees',
    title: 'Fees and charges',
    paras: [
      'The Basic plan is free. Paid plans and certain services may carry fees, which are always disclosed clearly before you confirm. We will give you advance notice of any changes to our fee schedule.',
    ],
  },
  {
    id: 'prohibited',
    title: 'Prohibited conduct',
    paras: ['You agree not to:'],
    bullets: [
      'Use MBank for fraud, money laundering, or any illegal activity.',
      'Attempt to gain unauthorized access to our systems.',
      'Interfere with or disrupt the security or operation of the services.',
      'Misrepresent your identity or provide false information.',
    ],
  },
  {
    id: 'liability',
    title: 'Limitation of liability',
    paras: [
      'MBank provides its services with reasonable care and skill. To the fullest extent permitted by law, we are not liable for indirect or consequential losses, or for losses arising from your failure to keep your account secure.',
    ],
  },
  {
    id: 'termination',
    title: 'Termination',
    paras: [
      'You may close your account at any time. We may suspend or terminate your account if you breach these terms, if required by law, or to protect you and other customers from harm. We will give notice where we are able to.',
    ],
  },
  {
    id: 'changes',
    title: 'Changes to these terms',
    paras: [
      'We may update these terms as our services evolve or regulations change. When we make material changes, we will notify you in the app and update the date at the top of this page before they take effect. Continued use means you accept the updated terms.',
    ],
  },
];

export const Terms: React.FC = () => (
  <LegalPage
    current="terms"
    title="Terms of Service"
    updated="Last updated: July 1, 2026 · Effective immediately"
    intro="Welcome to MBank. These Terms of Service govern your access to and use of the MBank app, website, and services. By opening an account or using MBank, you agree to these terms — please read them carefully."
    sections={sections}
    callout={{
      title: 'Questions about these terms?',
      lead: 'Contact our legal team at',
      email: 'legal@mbank.com',
    }}
  />
);
