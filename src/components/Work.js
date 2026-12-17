import Image from 'next/image';
import { experience, projects } from '../data/projects';
import styles from './Work.module.css';

function Project({ project }) {
  const { href, title, image, logo, description, short, tools, status } = project;
  const Tag = href ? 'a' : 'div';

  return (
    <li>
      <Tag href={href} className={styles.project}>
        <div className={styles.thumbnail}>
          <Image src={image} alt="" fill loading="eager" />
          {logo && <Image className={styles.logo} src={logo} alt="" loading="eager" />}
        </div>
        <div className={styles.summary}>
          <h4>{title}{href?.startsWith('https://') && <span aria-hidden="true">&nbsp;↗</span>}</h4>
          <p className={styles.description}>{description}</p>
          <p className={styles.short}>{short}</p>
          <div className={styles.meta}>
            <span className={styles.tools}>{tools}</span>
            {status && <span>{status}</span>}
          </div>
        </div>
      </Tag>
    </li>
  );
}

export default function Work({ showProjects }) {
  return (
    <section id="work" aria-labelledby="work-title" className={styles.work}>
      <span id="projects" className={styles.target} />
      <div className={styles.heading}>
        <h2 id="work-title">Work</h2>
        <nav aria-label="Work view" className={styles.toggle}>
          <a href="#work" aria-current={!showProjects ? 'location' : undefined}>Experience</a>
          <a href="#projects" aria-current={showProjects ? 'location' : undefined}>Projects</a>
        </nav>
      </div>
      <div className={styles.columns}>
        <div className={styles.experience}>
          <h3>Experience</h3>
          <ol>
            {experience.map(job => (
              <li className={styles.job} key={job.company}>
                <div className={styles.company}>
                  <h4>{job.company}</h4>
                  <span>{job.dates}</span>
                </div>
                <p className={styles.role}>{job.role}</p>
                {job.prior && <p className={styles.prior}>Previously {job.prior}</p>}
                {job.highlights.map(line => <p className={styles.highlight} key={line}>{line}</p>)}
              </li>
            ))}
          </ol>
        </div>
        <div className={styles.projects}>
          <h3>Projects</h3>
          <ul>{projects.map(project => <Project key={project.title} project={project} />)}</ul>
        </div>
      </div>
    </section>
  );
}
