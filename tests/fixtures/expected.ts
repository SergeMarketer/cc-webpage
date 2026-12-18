/**
 * Independently approved copy and href expectations. Written from the brief, not imported from src/,
 * so changing the app's copy or config cannot silently rewrite both sides of an assertion.
 */
export const FIXTURE = {
  email: 'fixture.person@fixture-mail.test',
  mailto: 'mailto:fixture.person@fixture-mail.test',
  booking: 'https://book.fixture-cal.test/consult?src=fixture&slot=a%20b#pick',
  linkedin: 'https://www.linkedin.com/in/fixture-person',
  site: 'https://fixture-site.test',
};

export const LAUNCH_REHEARSAL = {
  email: 'rehearsal@rehearsal-mail.test',
  booking: 'https://cal.rehearsal.test/intro?ref=launch#times',
  linkedin: 'https://www.linkedin.com/in/rehearsal-person/',
  origin: 'https://www.rehearsal.test',
  canonical: 'https://www.rehearsal.test/',
};

export const BOOK = 'Book an initial consultation';

export const SECTION_IDS = ['top', 'site-header', 'hero', 'services', 'pricing', 'work', 'about', 'video', 'footer'];

export const COPY = {
  h1: 'What’s your team tired of doing by hand?',
  heroIntro:
    'Hi, I’m Serge. I help small and midsize companies with $1 million or more in revenue automate the work that slows them down.',
  heroStart: 'Let’s start with the one step that holds everything else up.',
  heroEmail: (e: string) => `Prefer email? Write to ${e} to set up a time.`,
  heroAlt:
    'Diagram of requests flowing into an automation step that sends each one on to Done or to Manual review',
  proofMediaAlt:
    'Grid of product videos being tagged by AI, ending on three figures: 60,000 product videos, 13 tags per video, 15 days processing time',
  motionPause: 'Pause animation',
  motionPlay: 'Play animation',
  motionReplay: 'Replay animation',
  servicesH2: 'What I can build for you',
  services: [
    ['Workflow automation', 'Show me a task you keep repeating. Whether it’s answering billing questions or tagging product videos, I’ll start with the part that takes the most work.'],
    ['Custom AI agents', 'If the next step changes with each request, I can add a custom AI agent that reads what comes in and decides where it goes.'],
    ['Ongoing support', 'After the build, I can keep your automations and AI agents running and improve them as your needs change. Retainer pricing is quoted on request.'],
  ],
  auditLink: 'See how the $500 audit works',
  pricingH2: 'Let’s look at one task together',
  audit: ['$500 audit', 'Bring one task that slows your team down. In this working session, we’ll walk through it together and look at what to automate. The fee is a flat $500.'],
  diagnostic: ['$2,500 diagnostic', 'The next step is a $2,500 diagnostic. Book it within 30 days of the audit and I’ll credit the full $500 toward it.'],
  pricingEmail: (e: string) => `Or email me at ${e} to arrange a time.`,
  workH2: 'What I’ve worked on',
  cases: [
    ['Billing and support at a language school', [
      'I automated ~15–20 daily billing and support inquiries. That saved the team 10+ hours/week of manual replies.',
      'The system has been running for 18+ months. I’ve been on retainer for 12+ months.',
    ]],
    ['Tagging product videos', [
      'I used AI to tag 60,000 user-generated product videos. Each got 13 structured tags. The system processed the full backlog unattended in 15 days and picks up new uploads automatically.',
    ]],
  ] as Array<[string, string[]]>,
  badges: ['Upwork Top Rated Plus', '100% Job Success Score'],
  aboutH2: 'Hi, I’m Serge.',
  about: [
    'I ran a home goods business on Amazon for 3 years. I did it all, even the ads.',
    'When we talk, I’ll ask you to walk me through a task the way your team actually does it. That’s how we’ll spot the first thing worth fixing.',
  ],
  aboutAlt: 'Serge speaking into a microphone on stage',
  linkedinCta: 'Find me on LinkedIn',
  videoH2: 'Which step would you fix first?',
  videoBody: 'Think about the last time work got stuck. What was your team waiting for? That’s a good place to start our conversation.',
  videoEmail: (e: string) => `Or email me at ${e} to set up a time.`,
  videoEmpty: 'Video coming soon',
  videoPlay: 'Play video',
  videoPlayer: 'Video by Serge',
  videoTranscript: 'Read the transcript',
  videoError: 'This video isn’t available right now. You can still book a time or email me.',
  title: 'Workflow Automation and Custom AI Agents | Serge',
  description:
    'I help small and midsize companies automate the work that slows them down. Start with one task. Book an initial consultation or ask about the $500 audit.',
  ogAlt: 'Serge, workflow automation and custom AI agents',
};

/** Static servers started by playwright.config.ts. */
export const BASE = {
  empty: 'http://127.0.0.1:4321',
  video: 'http://127.0.0.1:4322',
  launch: 'http://127.0.0.1:4323',
};
