import { useState, useEffect, useCallback, useRef } from 'react';
import Head from 'next/head';
import Image from 'next/image';
import { motion } from 'framer-motion';
import HeadshotImg from '../images/jordan-headshot.jpg';
import GradImg from '../images/jordan-grad.jpg';
import FleaMarketImg from '../images/jordan-fleamarket.jpg';
import UmgInternImg from '../images/umgintern.jpg';
import AccessibilityImg from '../images/accessibility-checker.png';
import YoungMeImg from '../images/young-me-laptop.jpg';
import MexicoGameImg from '../images/mexico-game-2-web.jpg';
import BrotherhoodImg from '../images/brotherhood-web.jpg';
import DrWeddingImg from '../images/dr-wedding-scooter-web.jpg';
import TokyoShoppingImg from '../images/tokyo-shopping-web.jpg';
import WahlidsCartImg from '../images/wahlids-cart-web.jpg';
import HsfPanelImg from '../images/hsf-panel-web.jpg';
import EsriUcImg from '../images/esri-uc-2026-web.jpg';
import DropTheMapImg from '../images/drop-the-map.png';
import MixdroLogoImg from '../images/mixdro-logo.png';
import PhotoStack from '../components/PhotoStack';
import styles from './home.module.css';

/* ── About photo album (add more any time, up to ~10 works well) ── */
const albumPhotos = [
  {
    src: YoungMeImg,
    alt: 'Young Jordan Bautista-Lazo on a laptop',
    caption: 'First laptop. Still can’t sit up straight while coding.',
  },
  {
    src: UmgInternImg,
    alt: 'Award plaque for Summer 2022 Universal Music Group internship',
    caption: 'Summer 2022: Global Technology Intern, Universal Music Group.',
  },
  {
    src: HsfPanelImg,
    alt: 'Speaking on a Hispanic Scholarship Fund panel',
    caption:
      'Panelist, Hispanic Scholarship Fund, talking through how to actually use your college years.',
  },
  {
    src: EsriUcImg,
    alt: 'At the Esri User Conference in San Diego, 2026',
    caption: 'Esri User Conference, San Diego 2026.',
  },
  {
    src: MexicoGameImg,
    alt: 'Celebrating at a Mexico national team World Cup match',
    caption: '2026 World Cup: Mexico vs. South Korea.',
  },
  {
    src: GradImg,
    alt: 'Jordan Bautista-Lazo at Lehigh University graduation',
    caption: 'Lehigh University, B.S. Computer Science.',
  },
  {
    src: DrWeddingImg,
    alt: 'Riding a scooter in a suit at a wedding in the Dominican Republic',
    caption: 'A friend’s wedding in the Dominican Republic, suit on, rented scooter.',
  },
  {
    src: TokyoShoppingImg,
    alt: 'Shopping trip in Tokyo with bags from local stores',
    caption: 'Shopping spree in Tokyo. Thrifting doesn’t take a vacation.',
  },
  {
    src: BrotherhoodImg,
    alt: 'Fraternity formal at Lehigh University',
    caption: 'Fraternity formal, with the brothers.',
  },
  {
    src: WahlidsCartImg,
    alt: "At Wahlid's Afghan grill food cart",
    caption: 'Supporting the halal cart hustle. IYKYK.',
  },
];

/* ── Animation variants ── */
const fadeUp = {
  hidden: { opacity: 0, y: 32 },
  show: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.7, ease: [0.22, 1, 0.36, 1] },
  },
};

const stagger = {
  hidden: {},
  show: { transition: { staggerChildren: 0.1 } },
};

/* ── Sections config (drives the bottom nav) ── */
const sections = [
  { id: 'home', label: 'Home' },
  { id: 'about', label: 'About' },
  { id: 'projects', label: 'Work' },
  { id: 'contact', label: 'Contact' },
];

/* ── Content ── */
/* Public-safe wording: no pricing, internal counts, or proposal details. */
const experience = [
  {
    company: 'Arellano Associates',
    role: 'Technology Solutions Analyst',
    dates: 'Sept 2026 – Present',
    prior: 'Technology Coordinator, Sept 2024 – Sept 2026',
    highlights: [
      'Built Arellano Insight, an in-house public engagement platform that replaced a third-party vendor and became a new service offering. Project sites give the public a map with defined project areas, custom engagement modes, geocoded comments, and built-in translation.',
      'Led the firm-wide rollout of a new AI platform, onboarding every employee in 1-on-1 sessions, then built custom skills and scheduled automations on top of it.',
      'Rebuilt the firm’s project history database, consolidating decades of past projects from separate spreadsheets into one searchable source.',
    ],
    tags: ['TypeScript', 'Mapbox', 'Supabase', 'AI automation'],
  },
  {
    company: 'Pepperdine University',
    role: 'Technology Trainer, IT Training',
    dates: 'Sept 2023 – Sept 2024',
    highlights: [
      'Designed and taught an 8-session generative AI course for 200+ staff and faculty, leading the university’s AI literacy push.',
      'Led 70% of the IT training team’s staff sessions in one year, covering generative AI, internal software, and technology change.',
    ],
    tags: ['Generative AI', 'Training'],
  },
  {
    company: 'Universal Music Group',
    role: 'Software Engineer Intern',
    dates: 'Summer 2022',
    highlights: [
      'Migrated 3 artist sites from Drupal to WordPress without access to the original source code, rebuilding all styling from scratch.',
      'Shipped in 3 weeks against a 5-week plan after passing accessibility, mobile, and SEO review.',
    ],
    tags: ['WordPress', 'HTML/CSS', 'JavaScript'],
  },
];

const projects = [
  {
    badge: 'Open Source',
    title: 'coplanla',
    description:
      "A free public directory of LA County public projects: what's planned, where, and the next public meeting or comment deadline. A daily job pulls from official notices, keeps history when meetings move, and flags anything new for review. Every fact links to its source.",
    shortDescription: 'LA County public projects, mapped daily.',
    tech: ['Python', 'Mapbox', 'GitHub Actions'],
    demo: 'https://thejordanbautista.github.io/civicLA/',
    accent: 'Civic Tech',
    image: null,
    imageAlt: 'coplanla home page with search, upcoming meetings, and project map',
    linkLabel: 'Visit Site',
  },
  {
    badge: 'Personal Project',
    title: 'Drop The Map',
    description:
      'An AI map builder: describe the map you want in plain English and it generates an interactive, publishable map. The AI edits a validated map spec instead of writing raw code, so every change is explainable and reversible.',
    shortDescription: 'Plain-English prompts into interactive maps.',
    tech: ['Next.js', 'Mapbox', 'AI/LLM'],
    demo: null,
    accent: 'AI Mapping Software',
    image: DropTheMapImg,
    imageAlt: 'Abstract AI prompt screen generating a map',
    linkLabel: 'Coming Soon',
  },
  {
    badge: 'Personal Project',
    title: 'MixDro',
    description:
      "A music social platform where artists and fans share the music that actually inspires them, not the algorithm's picks. Built an MVP with SwiftUI/MVVM for iOS, Spotify-connected playback, real-time comments, and a FastAPI backend, plus creator tooling including a rapid Instagram graphic generator.",
    shortDescription: 'Share music that actually inspires you.',
    tech: ['SwiftUI', 'FastAPI', 'Spotify API'],
    demo: 'https://mixdro.com/',
    accent: 'Music',
    image: MixdroLogoImg,
    imageAlt: 'MixDro logo',
    pixel: true,
    linkLabel: 'Join Waitlist',
  },
  {
    badge: 'Side Project',
    title: 'More Than Jordans: Inventory System',
    description:
      'A POS and inventory management system built for my own vintage resell business, tracking stock, pricing, and event prep across LA flea markets.',
    shortDescription: 'POS and inventory system for resellers.',
    tech: ['React Native', 'Node/Express', 'MongoDB'],
    demo: 'https://github.com/thejordanbautista/inventory-management',
    accent: 'Vintage Resell',
    image: FleaMarketImg,
    imageAlt: 'Running More Than Jordans at LA flea markets',
    linkLabel: 'View Code',
  },
  {
    badge: 'Side Project',
    title: 'Accessibility Checker',
    description:
      'An accessibility checker with CLI integration, currently in development.',
    shortDescription: 'Accessibility checks from the command line.',
    tech: ['CLI'],
    demo: null,
    accent: 'Developer Tools',
    image: AccessibilityImg,
    imageAlt: 'Abstract terminal showing passed accessibility checks',
    linkLabel: 'In Progress',
  },
];

/* ── Page ── */
export default function Home() {
  const [active, setActive] = useState(0);

  const goTo = useCallback((index) => {
    setActive(Math.max(0, Math.min(sections.length - 1, index)));
  }, []);

  // Lock page scroll. Sections are full-screen panels, not a scrolling flow.
  // Restored on unmount so /dev pages scroll normally.
  useEffect(() => {
    const html = document.documentElement;
    const prevHtmlOverflow = html.style.overflow;
    const prevBodyOverflow = document.body.style.overflow;
    html.style.overflow = 'hidden';
    document.body.style.overflow = 'hidden';
    return () => {
      html.style.overflow = prevHtmlOverflow;
      document.body.style.overflow = prevBodyOverflow;
    };
  }, []);

  // Arrow-key navigation between sections (desktop convenience).
  useEffect(() => {
    function handleKeyDown(e) {
      if (e.key === 'ArrowDown' || e.key === 'ArrowRight') {
        e.preventDefault();
        goTo(active + 1);
      } else if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') {
        e.preventDefault();
        goTo(active - 1);
      }
    }
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [active, goTo]);

  const slideClass = (index, extra) =>
    `${styles.slide} ${active === index ? styles.slideActive : ''} ${extra || ''}`;

  // Horizontal swipe between sections (mobile). Only fires on a
  // predominantly horizontal drag, so vertical scrolling inside an
  // overflowing panel is never hijacked.
  const touchStart = useRef({ x: 0, y: 0 });

  function handleTouchStart(e) {
    const t = e.touches[0];
    touchStart.current = { x: t.clientX, y: t.clientY };
  }

  function handleTouchEnd(e) {
    const t = e.changedTouches[0];
    const dx = t.clientX - touchStart.current.x;
    const dy = t.clientY - touchStart.current.y;
    const THRESHOLD = 50;
    if (Math.abs(dx) > Math.abs(dy) && Math.abs(dx) > THRESHOLD) {
      if (dx < 0) goTo(active + 1);
      else goTo(active - 1);
    }
  }

  return (
    <>
      <Head>
        <title>Jordan Bautista-Lazo | Technology Solutions Analyst, Software & GIS</title>
        <meta
          name="description"
          content="Personal site of Jordan Bautista-Lazo, a technology solutions analyst building software, GIS, and AI tools in Los Angeles."
        />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <link rel="canonical" href="https://jordanbautistalazo.com/" />
        <meta property="og:type" content="website" />
        <meta property="og:url" content="https://jordanbautistalazo.com/" />
        <meta property="og:title" content="Jordan Bautista-Lazo | Technology Solutions Analyst, Software & GIS" />
        <meta
          property="og:description"
          content="Software, GIS, and AI tools built for real teams. Based in Los Angeles."
        />
        <meta name="twitter:card" content="summary" />
      </Head>

      <div className={styles.grain} aria-hidden="true" />

      <main
        className={styles.main}
        onTouchStart={handleTouchStart}
        onTouchEnd={handleTouchEnd}
      >

        {/* ══════════════ HOME ══════════════ */}
        <section className={slideClass(0, styles.slideCentered)} aria-hidden={active !== 0}>
          <motion.div
            className={styles.heroGrid}
            variants={stagger}
            initial="hidden"
            animate={active === 0 ? 'show' : 'hidden'}
          >
            <div className={styles.heroText}>
              <motion.div variants={fadeUp} className={styles.statusRow}>
                <span className={styles.statusDot} />
                <span className={styles.statusText}>Based in Los Angeles</span>
              </motion.div>

              <motion.h1 variants={fadeUp} className={styles.heroTitle}>
                Hi, I'm <span className={styles.heroAccent}>Jordan.</span>
              </motion.h1>

              <motion.p variants={fadeUp} className={styles.heroRole}>
                Technology Solutions Analyst at Arellano Associates
              </motion.p>

              <motion.p variants={fadeUp} className={styles.heroBio}>
                I turn technical problems into working systems: GIS
                platforms, web apps, and the automation behind them. My
                background spans engineering, civic infrastructure, and
                business, so I can scope what a client needs and build it
                myself. Next up: Forward Deployed and Solutions Engineering.
              </motion.p>

              <motion.div variants={fadeUp} className={styles.heroCta}>
                <button type="button" onClick={() => goTo(3)} className={styles.btnPrimary}>
                  Get in Touch
                  <span className={styles.btnArrow}>→</span>
                </button>
                <button type="button" onClick={() => goTo(2)} className={styles.btnSecondary}>
                  See Projects
                </button>
              </motion.div>
            </div>

            <motion.div variants={fadeUp} className={styles.heroPhoto}>
              <Image
                src={HeadshotImg}
                alt="Jordan Bautista-Lazo"
                fill
                priority
                sizes="(max-width: 820px) 320px, 38vw"
                className={styles.heroPhotoImg}
              />
            </motion.div>
          </motion.div>
        </section>

        {/* ══════════════ ABOUT ══════════════ */}
        <section className={slideClass(1, styles.slideCentered)} aria-hidden={active !== 1}>
          <motion.div
            className={styles.sectionInner}
            variants={stagger}
            initial="hidden"
            animate={active === 1 ? 'show' : 'hidden'}
          >
            <motion.p variants={fadeUp} className={`${styles.sectionLabel} ${styles.sectionLabelCentered}`}>
              About
            </motion.p>
            <motion.h2 variants={fadeUp} className={`${styles.sectionTitle} ${styles.sectionTitleCentered}`}>
              Off the clock.
            </motion.h2>

            <motion.div variants={fadeUp}>
              <PhotoStack photos={albumPhotos} />
            </motion.div>
          </motion.div>
        </section>

        {/* ══════════════ PROJECTS ══════════════ */}
        <section className={slideClass(2, styles.slideScrollable)} aria-hidden={active !== 2}>
          <motion.div
            className={styles.sectionInner}
            variants={stagger}
            initial="hidden"
            animate={active === 2 ? 'show' : 'hidden'}
          >
            <motion.p variants={fadeUp} className={styles.sectionLabel}>
              Work
            </motion.p>
            <motion.h2 variants={fadeUp} className={styles.sectionTitle}>
              Experience
            </motion.h2>

            <motion.ol variants={stagger} className={styles.expList}>
              {experience.map((job) => (
                <motion.li key={job.company} variants={fadeUp} className={styles.expItem}>
                  <div className={styles.expHead}>
                    <h3 className={styles.expCompany}>{job.company}</h3>
                    <p className={styles.expRole}>{job.role}</p>
                    <p className={styles.expDates}>{job.dates}</p>
                    {job.prior && <p className={styles.expPrior}>Previously {job.prior}</p>}
                  </div>
                  <div className={styles.expBody}>
                    <ul className={styles.expHighlights}>
                      {job.highlights.map((h) => (
                        <li key={h}>{h}</li>
                      ))}
                    </ul>
                    <div className={styles.techList}>
                      {job.tags.map((t) => (
                        <span key={t} className={styles.techTag}>{t}</span>
                      ))}
                    </div>
                  </div>
                </motion.li>
              ))}
            </motion.ol>

            <motion.h2 variants={fadeUp} className={`${styles.sectionTitle} ${styles.subTitle}`}>
              Projects
            </motion.h2>

            <motion.div variants={stagger} className={styles.projectGrid}>
              {projects.map((p, i) => {
                const isExternal = p.demo && p.demo.startsWith('http');
                const CardTag = p.demo ? motion.a : motion.div;
                const linkProps = p.demo
                  ? { href: p.demo, ...(isExternal ? { target: '_blank', rel: 'noopener noreferrer' } : {}) }
                  : {};
                return (
                  <CardTag
                    key={i}
                    variants={fadeUp}
                    className={styles.projectCard}
                    {...linkProps}
                  >
                    {p.image && (
                      <div
                        className={`${styles.projectImageSlot} ${p.pixel ? styles.projectImagePixel : ''}`}
                      >
                        <Image
                          src={p.image}
                          alt={p.imageAlt}
                          className={p.pixel ? styles.pixelArt : styles.projectImageEl}
                          width={p.pixel ? 220 : undefined}
                          height={p.pixel ? 220 : undefined}
                          sizes="(max-width: 760px) 90vw, 360px"
                        />
                      </div>
                    )}
                    <div className={styles.projectBody}>
                      <div className={styles.projectMeta}>
                        <span className={styles.badge}>{p.badge}</span>
                        <span className={styles.accentBadge}>{p.accent}</span>
                      </div>
                      <h3 className={styles.cardTitle}>{p.title}</h3>
                      <p className={styles.cardDesc}>{p.description}</p>
                      <p className={styles.cardDescShort}>{p.shortDescription}</p>
                      <div className={styles.cardBottom}>
                        <div className={styles.techList}>
                          {p.tech.map((t) => (
                            <span key={t} className={styles.techTag}>{t}</span>
                          ))}
                        </div>
                        {p.linkLabel && (
                          <span className={styles.cardLink}>
                            {p.linkLabel} <span className={styles.cardArrow}>→</span>
                          </span>
                        )}
                      </div>
                    </div>
                  </CardTag>
                );
              })}
            </motion.div>
          </motion.div>
        </section>

        {/* ══════════════ CONTACT ══════════════ */}
        <section className={slideClass(3, styles.slideCentered)} aria-hidden={active !== 3}>
          <motion.div
            className={styles.sectionInner}
            variants={stagger}
            initial="hidden"
            animate={active === 3 ? 'show' : 'hidden'}
          >
            <motion.p variants={fadeUp} className={styles.sectionLabel}>
              Contact
            </motion.p>
            <motion.h2 variants={fadeUp} className={styles.sectionTitleLg}>
              Email is <span className={styles.heroAccent}>fastest.</span>
            </motion.h2>
            <motion.p variants={fadeUp} className={styles.contactSub}>
              I'm looking for Solutions and Forward Deployed Engineering roles, especially
              work where GIS or AI meets real users.
            </motion.p>

            <motion.div variants={fadeUp} className={styles.contactCtaRow}>
              <a
                href="mailto:jordanbautistalazo@gmail.com"
                className={styles.btnPrimary}
              >
                Email Me
                <span className={styles.btnArrow}>→</span>
              </a>
              <div className={styles.contactLinks}>
                <a
                  href="https://linkedin.com/in/jordan-bautista-lazo/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className={styles.contactLink}
                >
                  LinkedIn
                </a>
                <a
                  href="https://github.com/thejordanbautista"
                  target="_blank"
                  rel="noopener noreferrer"
                  className={styles.contactLink}
                >
                  GitHub
                </a>
                <a
                  href="https://drive.google.com/file/d/1ngMmuh321s3J14ZSPBOYzY3QjlQC_y7y/view?usp=sharing"
                  target="_blank"
                  rel="noopener noreferrer"
                  className={styles.contactLink}
                >
                  Resume
                </a>
              </div>
            </motion.div>
          </motion.div>
        </section>

      </main>

      {/* ══════════════ BOTTOM SECTION NAV ══════════════ */}
      <nav className={styles.sectionNav} aria-label="Section navigation">
        {sections.map((s, i) => (
          <button
            key={s.id}
            type="button"
            className={`${styles.navDot} ${active === i ? styles.navDotActive : ''}`}
            onClick={() => goTo(i)}
            aria-current={active === i ? 'true' : undefined}
          >
            {s.label}
          </button>
        ))}
        <a
          href="https://drive.google.com/file/d/1ngMmuh321s3J14ZSPBOYzY3QjlQC_y7y/view?usp=sharing"
          target="_blank"
          rel="noopener noreferrer"
          className={`${styles.navDot} ${styles.navResume}`}
        >
          Résumé ↗
        </a>
      </nav>
    </>
  );
}
