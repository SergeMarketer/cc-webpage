/** Approved page copy, verbatim from the brief. Contact values are interpolated at render time. */
export const COPY = {
  meta: {
    title: 'Workflow Automation and Custom AI Agents | Serge',
    description:
      'I help small and midsize companies automate the work that slows them down. Start with one task. Book an initial consultation or ask about the $500 audit.',
    ogImageAlt: 'Serge, workflow automation and custom AI agents',
  },
  brand: 'Serge AI',
  skip: 'Skip to content',
  nav: [
    { label: 'Services', href: '#services' },
    { label: 'Pricing', href: '#pricing' },
    { label: 'My work', href: '#work' },
    { label: 'About me', href: '#about' },
  ],
  book: 'Book an initial consultation',
  hero: {
    h1: 'What’s your team tired of doing by hand?',
    intro:
      'Hi, I’m Serge. I help small and midsize companies with $1 million or more in revenue automate the work that slows them down.',
    start: 'Let’s start with the one step that holds everything else up.',
    emailBefore: 'Prefer email? Write to ',
    emailAfter: ' to set up a time.',
    imageAlt:
      'Diagram of requests flowing into an automation step that sends each one on to Done or to Manual review',
  },
  motion: { pause: 'Pause animation', play: 'Play animation', replay: 'Replay animation' },
  services: {
    h2: 'What I can build for you',
    cards: [
      {
        h3: 'Workflow automation',
        body: 'Show me a task you keep repeating. Whether it’s answering billing questions or tagging product videos, I’ll start with the part that takes the most work.',
      },
      {
        h3: 'Custom AI agents',
        body: 'If the next step changes with each request, I can add a custom AI agent that reads what comes in and decides where it goes.',
      },
      {
        h3: 'Ongoing support',
        body: 'After the build, I can keep your automations and AI agents running and improve them as your needs change. Retainer pricing is quoted on request.',
      },
    ],
    link: 'See how the $500 audit works',
  },
  pricing: {
    h2: 'Let’s look at one task together',
    audit: {
      h3: '$500 audit',
      body: 'Bring one task that slows your team down. In this working session, we’ll walk through it together and look at what to automate. The fee is a flat $500.',
    },
    diagnostic: {
      h3: '$2,500 diagnostic',
      body: 'The next step is a $2,500 diagnostic. Book it within 30 days of the audit and I’ll credit the full $500 toward it.',
    },
    emailBefore: 'Or email me at ',
    emailAfter: ' to arrange a time.',
  },
  work: {
    h2: 'What I’ve worked on',
    cards: [
      {
        id: 'language-school',
        h3: 'Billing and support at a language school',
        paragraphs: [
          'I automated ~15–20 daily billing and support inquiries. That saved the team 10+ hours/week of manual replies.',
          'The system has been running for 18+ months. I’ve been on retainer for 12+ months.',
        ],
      },
      {
        id: 'product-videos',
        h3: 'Tagging product videos',
        mediaAlt:
          'Grid of product videos being tagged by AI, ending on three figures: 60,000 product videos, 13 tags per video, 15 days processing time',
        paragraphs: [
          'I used AI to tag 60,000 user-generated product videos. Each got 13 structured tags. The system processed the full backlog unattended in 15 days and picks up new uploads automatically.',
        ],
      },
    ],
    badges: ['Upwork Top Rated Plus', '100% Job Success Score'],
  },
  about: {
    h2: 'Hi, I’m Serge.',
    paragraphs: [
      'I ran a home goods business on Amazon for 3 years. I did it all, even the ads.',
      'When we talk, I’ll ask you to walk me through a task the way your team actually does it. That’s how we’ll spot the first thing worth fixing.',
    ],
    linkedin: 'Find me on LinkedIn',
    imageAlt: 'Serge speaking into a microphone on stage',
  },
  video: {
    h2: 'Which step would you fix first?',
    body: 'Think about the last time work got stuck. What was your team waiting for? That’s a good place to start our conversation.',
    emailBefore: 'Or email me at ',
    emailAfter: ' to set up a time.',
    empty: 'Video coming soon',
    play: 'Play video',
    playerName: 'Video by Serge',
    transcript: 'Read the transcript',
    error: 'This video isn’t available right now. You can still book a time or email me.',
  },
  footer: { linkedin: 'LinkedIn', top: 'Back to top' },
} as const;
