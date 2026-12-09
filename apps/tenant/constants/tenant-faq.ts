export type TenantFaqItem = {
  question: string;
  answer: string;
};

export type TenantFaqSection = {
  id: string;
  title: string;
  icon: 'account' | 'applying' | 'leaseFaq';
  items: TenantFaqItem[];
};

/** Same questions as the CROSSUB phone app. */
export const TENANT_FAQ_SECTIONS: TenantFaqSection[] = [
  {
    id: 'account',
    title: 'Account and sign-in',
    icon: 'account',
    items: [
      {
        question: 'How do I sign in for the first time?',
        answer:
          'Your property manager emails tenant login details after the lease is set up. Use that email and password on the sign-in screen.',
      },
      {
        question: 'What if I forget my password?',
        answer:
          'Use Forgot password? on the sign-in screen. Enter the email on your tenancy and the reset link is sent to that address.',
      },
      {
        question: 'Can I browse without an account?',
        answer:
          'Yes. Browse listings and start an application without signing in. Sign in to track an application or manage a tenancy.',
      },
    ],
  },
  {
    id: 'leasing',
    title: 'Applying and move-in',
    icon: 'applying',
    items: [
      {
        question: 'How do I apply?',
        answer: 'Open a listing and complete the application, including the documents your agent asks for.',
      },
      {
        question: 'What is the onboarding checklist?',
        answer: 'After approval you pay the deposit and bond, sign the lease, collect keys, and confirm the ingoing report.',
      },
    ],
  },
  {
    id: 'lease',
    title: 'Lease, rent, and repairs',
    icon: 'leaseFaq',
    items: [
      {
        question: 'Where is my lease?',
        answer:
          'Property and tenancy details show the address, rent, and dates. Documents lists the agreement once it is on the tenancy.',
      },
      {
        question: 'How do I report a repair?',
        answer: 'Home has Report issue. Describe the problem and add at least one photo or video.',
      },
    ],
  },
];
