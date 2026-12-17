import market from '../images/jordan-fleamarket.jpg';
import dropTheMap from '../images/drop-the-map.png';
import mixdro from '../images/mixdro-logo.png';
import terminal from '../images/accessibility-checker.png';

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
    title: 'coplanla',
    description: 'Maps LA County projects from public notices, with meeting dates and comment deadlines.',
    short: 'LA County projects and public meetings, mapped daily.',
    tools: 'Python, Mapbox, GitHub Actions',
    href: 'https://thejordanbautista.github.io/civicLA/',
    image: '/coplanla.svg',
  },
  {
    title: 'Drop The Map',
    description: 'Turns prompts into interactive maps. Each AI edit is validated and reversible.',
    short: 'Build maps with AI edits you can undo.',
    tools: 'Next.js, Mapbox',
    status: 'In development',
    image: dropTheMap,
  },
  {
    title: 'MixDro',
    description: 'An iOS app for sharing musical influences with Spotify playback and live comments.',
    short: 'Share songs on iOS with Spotify playback.',
    tools: 'SwiftUI, FastAPI, Spotify',
    href: 'https://mixdro.com/',
    image: mixdro,
    logo: true,
  },
  {
    title: 'More Than Jordans',
    description: 'Mobile checkout and inventory tracking for my vintage booth at LA flea markets.',
    short: 'Checkout and inventory for my vintage booth.',
    tools: 'React Native, Express, MongoDB',
    href: 'https://github.com/thejordanbautista/inventory-management',
    image: market,
  },
  {
    title: 'Accessibility Checker',
    description: 'Checks web accessibility from the command line during development.',
    short: 'Test accessibility from the terminal.',
    tools: 'CLI',
    status: 'In development',
    image: terminal,
  },
];
