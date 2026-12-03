'use client';
/**
 * SERIEN als Ordner auf der Speicherkarte (wie im Wiedergabemenü der Kamera):
 * Ordnername, Bildzähler, Autofokus-Ecken. Mit der Maus darüber spielt die
 * Serie im Schnelldurchlauf ab – wie beim Durchblättern am Kameradisplay.
 */
import Link from 'next/link';
import { useRef } from 'react';
import { featured, photoSrc, pick, series, spectrumSort, spread, type Series } from '@/content/photos';
import { site } from '@/content/site';
import { formatRange, mainCamera } from '@/lib/camera';
import { gsap, useGSAP, prefersReducedMotion } from '@/lib/gsap';
import Photo from '../Photo';
import SectionHud from '../camera/SectionHud';
import styles from './SeriesCovers.module.css';

const REEL = 28;       // so viele Fotos laufen im Schnelldurchlauf
const FRAME_MS = 110;  // Anzeigedauer pro Foto

const pad = (n: number) => String(n).padStart(3, '0');
const folder = (s: Series, i: number) => `${101 + i}_${s.slug.replace(/-/g, '').toUpperCase().slice(0, 8)}`;

function Card({ s, i }: { s: Series; i: number }) {
  const cover = pick([featured.covers[s.slug]])[0] ?? s.photos[0];
  const coverIndex = Math.max(0, s.photos.indexOf(cover));
  const reel = spread(s.photos, REEL);
  const swatches = spread(spectrumSort(s.photos), 7).map((p) => p.key.hex);
  const meta = [`${s.photos.length} Fotos`, mainCamera(s.photos), formatRange(s.photos.map((p) => p.exif?.date))].filter(Boolean);

  const img = useRef<HTMLImageElement>(null);
  const count = useRef<HTMLSpanElement>(null);
  const timer = useRef<number | null>(null);
  const loaded = useRef(false);

  const stop = () => {
    if (timer.current) window.clearInterval(timer.current);
    timer.current = null;
    if (img.current) img.current.style.opacity = '0';
    if (count.current) count.current.textContent = `${pad(coverIndex + 1)}/${pad(s.photos.length)}`;
  };
  const play = (e: React.PointerEvent) => {
    if (e.pointerType !== 'mouse' || prefersReducedMotion()) return;
    if (!loaded.current) {
      reel.forEach((p) => { const x = new Image(); x.src = photoSrc(p, 'sm'); });
      loaded.current = true;
    }
    let k = 0;
    stop();
    timer.current = window.setInterval(() => {
      const p = reel[k % reel.length];
      if (img.current) { img.current.src = photoSrc(p, 'sm'); img.current.style.opacity = '1'; }
      if (count.current) count.current.textContent = `${pad(s.photos.indexOf(p) + 1)}/${pad(s.photos.length)}`;
      k++;
    }, FRAME_MS);
  };

  return (
    <Link
      href={`/serien/${s.slug}/`}
      className={styles.card}
      data-offset={i % 2 ? '' : undefined}
      onPointerEnter={play}
      onPointerLeave={stop}
      onBlur={stop}
    >
      <div className={styles.frame}>
        <Photo photo={cover} aspect={4 / 5} imgClassName={styles.img} className={styles.photo} />
        <img ref={img} className={styles.reel} alt="" aria-hidden="true" />
        <span className={`af-corners ${styles.af}`} aria-hidden="true" />
        <span className={`hud ${styles.top}`} aria-hidden="true">
          <span><span className={styles.play}>▶</span> {folder(s, i)}</span>
          <span ref={count}>{pad(coverIndex + 1)}/{pad(s.photos.length)}</span>
        </span>
      </div>
      <div className={styles.info}>
        <h3 className={styles.title}>{s.title}</h3>
        <ul className="swatches" aria-hidden="true">
          {swatches.map((c, k) => <li key={k} style={{ ['--c' as string]: c }} />)}
        </ul>
      </div>
      <p className={`hud ${styles.meta}`}>{meta.join(' · ')}</p>
    </Link>
  );
}

export default function SeriesCovers() {
  const ref = useRef<HTMLElement>(null);

  useGSAP(() => {
    if (prefersReducedMotion()) return;
    gsap.fromTo('[data-offset]', { y: 80 }, {
      y: -80,
      ease: 'none',
      scrollTrigger: { trigger: ref.current, start: 'top bottom', end: 'bottom top', scrub: true },
    });
    gsap.from('[data-series-frame]', {
      clipPath: 'inset(0% 0% 100% 0%)',
      duration: 1.2,
      ease: 'expo.out',
      stagger: 0.12,
      clearProps: 'clipPath', // sonst würde die Parallax-Verschiebung abgeschnitten
      scrollTrigger: { trigger: ref.current, start: 'top 70%', once: true },
    });
  }, { scope: ref });

  return (
    <section ref={ref} className={styles.section} data-ambient="#000000" aria-labelledby="serien-title">
      <SectionHud index="04" label={site.sections.series} meta={site.sections.seriesMeta} className={styles.sectionHud} />
      <h2 id="serien-title" className="sr-only">Serien</h2>
      <div className={styles.grid}>
        {series.map((s, i) => (
          <div key={s.slug} data-series-frame>
            <Card s={s} i={i} />
          </div>
        ))}
      </div>
    </section>
  );
}
