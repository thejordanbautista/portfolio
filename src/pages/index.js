import { useEffect, useState } from 'react';
import Head from 'next/head';
import Image from 'next/image';
import headshot from '../images/jordan-headshot.jpg';
import PhotoStory from '../components/PhotoStory';
import Work from '../components/Work';
import styles from './home.module.css';

const url = 'https://jordanbautistalazo.com/';
const title = 'Jordan Bautista-Lazo — Software, maps, and public engagement';
const description = 'Technology Solutions Analyst at Arellano Associates in Los Angeles. I build mapping tools, web apps, and automations with the people who use them.';
const email = 'jordanbautistalazo@gmail.com';
const resume = 'https://drive.google.com/file/d/1ngMmuh321s3J14ZSPBOYzY3QjlQC_y7y/view?usp=sharing';

function Portrait() {
  return (
    <div className={styles.portrait}>
      <svg className={styles.contours} viewBox="-260 -210 520 420" fill="none" aria-hidden="true">
        <defs>
          <path id="contour" d="M-165 20C-205-53-121-79-80-101S-46-181 7-159 54-86 122-74 240-17 170 34 142 145 67 120 30 95-47 122-109 70-165 20Z" />
        </defs>
        {Array.from({ length: 17 }, (_, i) => (
          <use key={i} href="#contour" transform={`rotate(${i * -1.4}) scale(${0.85 + i * .063})`} />
        ))}
      </svg>
      <Image src={headshot} alt="Jordan Bautista-Lazo by the ocean" loading="eager" fetchPriority="high" />
    </div>
  );
}

const sections = ['Home', 'About', 'Work', 'Contact'];

export default function Home() {
  // The URL drives the CSS views. Mirror it for assistive technology.
  const [view, setView] = useState('home');
  useEffect(() => {
    function syncView() {
      setView(window.location.hash.slice(1) || 'home');
    }
    syncView();
    window.addEventListener('hashchange', syncView);
    return () => window.removeEventListener('hashchange', syncView);
  }, []);
  const active = view === 'projects' ? 'work' : view;

  return (
    <>
      <Head>
        <title>{title}</title>
        <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover" />
        <meta name="description" content={description} />
        <link rel="canonical" href={url} />
        <meta property="og:type" content="website" />
        <meta property="og:url" content={url} />
        <meta property="og:title" content={title} />
        <meta property="og:description" content={description} />
        <meta property="og:image" content={new URL(headshot.src, url).href} />
        <meta property="og:image:alt" content="Jordan Bautista-Lazo" />
        <meta name="twitter:card" content="summary" />
      </Head>

      <div className={styles.page}>
        <main className={styles.main} tabIndex={0} aria-label="Portfolio">
          <section id="home" className={styles.intro} aria-label="Introduction">
            <div className={styles.location}>
              <svg width="16" height="16" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
                <circle cx="10" cy="10" r="6" />
                <path d="M10 0v6m0 8v6M0 10h6m8 0h6" />
              </svg>
              Los Angeles, CA
            </div>
            <h1>Jordan <em>Bautista-Lazo<span>.</span></em></h1>
            <div className={styles.bio}>
              <p className={styles.role}>Technology Solutions Analyst at Arellano Associates</p>
              <p>I build maps and web apps with public engagement teams so residents can see what’s planned for their neighborhood and have a say in it.</p>
              <a className={styles.jump} href="#projects">See projects <span aria-hidden="true">→</span></a>
            </div>
            <Portrait />
          </section>

          <Work showProjects={view === 'projects'} />

          <PhotoStory />

          <footer id="contact" className={styles.contact}>
            <h2>Keep in <em>touch<span>.</span></em></h2>
            <a className={styles.email} href={`mailto:${email}`}>{email}</a>
            <div className={styles.links}>
              <a href="https://www.linkedin.com/in/jordan-bautista-lazo/">LinkedIn <span aria-hidden="true">↗</span></a>
              <a href="https://github.com/thejordanbautista">GitHub <span aria-hidden="true">↗</span></a>
            </div>
          </footer>
        </main>

        <nav className={styles.nav} aria-label="Main">
          {sections.map(label => {
            const id = label.toLowerCase();
            return (
              <a key={id} href={`#${id}`} aria-current={active === id ? 'page' : undefined}>
                {label}
              </a>
            );
          })}
          <a href={resume} target="_blank" rel="noopener noreferrer">
            Resume <span aria-hidden="true">↗</span>
          </a>
        </nav>
      </div>
    </>
  );
}
