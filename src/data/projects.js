import mixdro from '../images/mixdro-logo.png';

export const experience = [
  {
    company: 'Arellano Associates',
    dates: '2024–present',
    role: 'Technology Solutions Analyst',
    prior: 'Technology Coordinator, 2024–26',
    highlights: [
      'Built Arellano Insight so residents can comment on a map in their own language. It replaced a paid platform and became a service the firm sells.',
      'Led our AI rollout, trained every employee one-on-one, and built automations for the team.',
    ],
  },
  {
    company: 'Pepperdine University',
    dates: '2023–24',
    role: 'Technology Trainer, IT Training',
    highlights: [
      'Designed and taught an eight-session generative AI course for 200+ faculty and staff. Led 70% of the team’s training sessions.',
    ],
  },
  {
    company: 'Universal Music Group',
    dates: 'Summer 2022',
    role: 'Software Engineer Intern',
    highlights: [
      'Rebuilt three artist sites in WordPress without access to the Drupal source code. Shipped in three weeks, two weeks early.',
    ],
  },
];

export const projects = [
  {
    title: 'Drop The Map',
    description: 'Map a spreadsheet, draw distance rings and export just the features you need.',
    short: 'Turn a CSV into an interactive map.',
    tools: 'Next.js, MapLibre, PostgreSQL',
    demo: 'https://drop-the-map-demo.electbuckle8.chatgpt.site/',
    href: 'https://dropthemap.com/',
    image: '/projects/drop-the-map.svg',
  },
  {
    title: 'coplanla',
    description: 'Turns LA County project notices into a map of public meetings and comment deadlines.',
    short: 'Find LA County projects, meetings and comment deadlines.',
    tools: 'Python, Mapbox, GitHub Actions',
    href: 'https://thejordanbautista.github.io/civicLA/',
    image: '/projects/coplanla.svg',
  },
  {
    title: 'MixDro',
    description: 'An iOS app where artists share the songs behind their sound and fans listen along.',
    short: 'Hear the music that inspires artists.',
    tools: 'SwiftUI, Spotify',
    status: 'Waitlist',
    href: 'https://mixdro.com/',
    image: '/projects/mixdro.svg',
    logo: mixdro,
  },
  {
    title: 'More Than Jordans',
    description: 'A mobile inventory and sales prototype for my vintage booth at LA flea markets.',
    short: 'Track stock and sales at my vintage booth.',
    tools: 'React Native, Express',
    status: 'Prototype',
    image: '/projects/market.svg',
  },
  {
    title: 'Accessibility Checker',
    description: 'Caught an unlabeled field on this site. Now runs 12 checks before every deploy.',
    short: 'Checks this site for missing labels and more.',
    tools: 'Node.js, parse5',
    status: 'In development',
    href: 'https://github.com/thejordanbautista/portfolio/tree/main/tools/accessibility-checker',
    image: '/projects/checker.svg',
  },
];
