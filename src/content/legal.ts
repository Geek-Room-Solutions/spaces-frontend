export type LegalSection = { title: string; body: string[]; list?: string[] };

export type LegalDoc = { title: string; updated: string; intro: string; sections: LegalSection[] };

export const privacyPolicy: LegalDoc = {
  title: "Privacy Policy",
  updated: "2026-10-17",
  intro:
    "This policy explains what information Geek Room collects when you use Geek Space, its program platform, how we use it and the choices you have. By using the platform you agree to this policy.",
  sections: [
    {
      title: "Information we collect",
      body: ["We collect only what we need to run programs and the community:"],
      list: [
        "Account details you give us, such as your name, email address, college or company, and profile links.",
        "Program data such as registrations, team membership and project submissions.",
        "Messages you send us through the contact form or by email.",
        "Basic technical data such as browser type, pages visited and approximate location derived from your IP address, used to keep the platform secure and reliable.",
      ],
    },
    {
      title: "How we use your information",
      body: ["We use your information to:"],
      list: [
        "Register you for programs and communicate schedules, results and announcements.",
        "Share your registration and submission with the organisers, judges and sponsors of the specific program you join.",
        "Respond to your queries and partnership requests.",
        "Improve the platform and prevent abuse, fraud and spam.",
      ],
    },
    {
      title: "Sharing",
      body: [
        "We never sell your personal data. When a program is run with a partner, the partner receives the registration and submission data for that program only, and is bound to use it for that program, including hiring challenges where you explicitly opt in.",
        "We use trusted service providers (for example hosting and email delivery) that process data on our behalf under appropriate safeguards.",
      ],
    },
    {
      title: "Cookies",
      body: [
        "We use essential cookies to keep you signed in and to remember your preferences. We do not use third-party advertising cookies.",
      ],
    },
    {
      title: "Retention and security",
      body: [
        "We keep personal data only as long as needed for the purposes above or as required by law, and we protect it with industry-standard security measures. No method of transmission over the internet is completely secure, but we work to protect your information.",
      ],
    },
    {
      title: "Your rights",
      body: [
        "You can ask us to access, correct, export or delete your personal data at any time by emailing team@geekroom.co.in. We will respond within a reasonable time, in line with the Digital Personal Data Protection Act, 2023 and other applicable laws.",
      ],
    },
    {
      title: "Changes",
      body: [
        "We may update this policy from time to time. We will post the new version on this page and update the date above.",
      ],
    },
    {
      title: "Contact",
      body: ["Questions about this policy? Write to team@geekroom.co.in."],
    },
  ],
};

export const termsAndConditions: LegalDoc = {
  title: "Terms & Conditions",
  updated: "2026-10-17",
  intro:
    "These terms govern your use of Geek Space, the Geek Room program platform, including browsing, creating an account and taking part in programs. By using the platform you agree to them.",
  sections: [
    {
      title: "Eligibility and accounts",
      body: [
        "You must provide accurate information when you create an account or register for a program, and keep your login secure. You are responsible for activity on your account.",
      ],
    },
    {
      title: "Programs",
      body: [
        "Each program has its own rules, eligibility, schedule and judging criteria, published on its program page. Those rules form part of these terms for that program. Organisers may disqualify participants who break the rules or the spirit of the program.",
      ],
    },
    {
      title: "Code of conduct",
      body: ["Geek Room is a safe space to learn. You agree not to:"],
      list: [
        "Harass, discriminate against or intimidate other participants, mentors or staff.",
        "Submit plagiarised work or work you do not have the right to use.",
        "Build or share malicious software, or attempt to disrupt the platform.",
        "Use the platform for spam, fraud or any unlawful purpose.",
      ],
    },
    {
      title: "Your content and intellectual property",
      body: [
        "You keep ownership of the projects you build. By submitting a project you allow Geek Room and the program's partners to display it, with credit, for judging and for showcasing the program. Specific programs may set different terms, which will be stated on the program page.",
      ],
    },
    {
      title: "Prizes",
      body: [
        "Prizes are awarded as described on each program page and may be subject to verification, applicable taxes and the sponsor's own terms. Organisers' decisions on results are final.",
      ],
    },
    {
      title: "Disclaimers and liability",
      body: [
        'The platform is provided on an "as is" basis. To the extent permitted by law, Geek Room is not liable for indirect or consequential losses arising from your use of the platform or participation in programs.',
      ],
    },
    {
      title: "Changes and termination",
      body: [
        "We may update these terms or suspend accounts that violate them. Continued use of the platform after changes means you accept the updated terms.",
      ],
    },
    {
      title: "Governing law",
      body: [
        "These terms are governed by the laws of India, with courts in New Delhi having jurisdiction.",
      ],
    },
    {
      title: "Contact",
      body: ["Questions about these terms? Write to team@geekroom.co.in."],
    },
  ],
};
