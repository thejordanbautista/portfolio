import Image from 'next/image';
import { albumPhotos } from '../data/photos';
import styles from './PhotoStory.module.css';

export default function PhotoStory() {
  return (
    <section id="about" aria-label="About me in photos" className={styles.story}>
      {albumPhotos.map(({ src, alt, label, caption, wide, focus }, index) => (
        <figure key={src.src} className={styles.frame}>
          <div className={wide ? `${styles.print} ${styles.wide}` : styles.print}>
            <Image src={src} alt={alt} loading="lazy" style={{ objectPosition: focus }} />
          </div>
          <figcaption>
            <span className={styles.label}>
              <span>{String(index + 1).padStart(2, '0')} / {albumPhotos.length}</span>
              {label}
            </span>
            <p>{caption}</p>
            {index === 0 && <span className={styles.scroll} aria-hidden="true">Scroll ↓</span>}
          </figcaption>
        </figure>
      ))}
    </section>
  );
}
