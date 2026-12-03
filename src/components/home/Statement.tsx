'use client';
/**
 * INTRO als manueller Fokus: Der Satz liegt zuerst unscharf im Sucher.
 * Beim Scrollen dreht man am Fokusring – die Schärfeebene wandert Wort für
 * Wort durch den Text, die Entfernungsskala darunter läuft von ∞ nach nah.
 * Sitzt der Fokus, rasten die Ecken grün ein (wie oben im Sucher).
 */
import { useRef } from 'react';
import { site } from '@/content/site';
import { gsap, useGSAP, prefersReducedMotion } from '@/lib/gsap';
import SectionHud from '../camera/SectionHud';
import styles from './Statement.module.css';

/** Entfernungen auf dem Objektiv (m) – Position nach 1/Entfernung wie auf echten Skalen */
const NEAR = 0.7;
const MARKS = [Infinity, 10, 5, 3, 2, 1.5, 1, 0.7];
/** Zwischenwerte, die auf schmalen Bildschirmen wegfallen */
const MINOR = new Set([10, 1.5]);
const pos = (d: number) => (d === Infinity ? 0 : 1 / d / (1 / NEAR));
const label = (d: number) => (d === Infinity ? '∞' : String(d).replace('.', ','));

export default function Statement() {
  const ref = useRef<HTMLElement>(null);
  const needle = useRef<HTMLSpanElement>(null);
  const dist = useRef<HTMLSpanElement>(null);
  const frame = useRef<HTMLDivElement>(null);

  useGSAP(() => {
    const locked = (on: boolean) => frame.current?.toggleAttribute('data-locked', on);
    if (prefersReducedMotion()) { locked(true); return; }
    const set = (p: number) => {
      // Fokus endet etwas vor dem Nahpunkt (auf ~1,2 m)
      const inv = p * (1 / 1.2);
      if (needle.current) needle.current.style.left = `${(inv / (1 / NEAR)) * 100}%`;
      if (dist.current) dist.current.textContent = inv < 0.02 ? '∞' : `${(1 / inv).toFixed(1).replace('.', ',')} m`;
    };
    set(0);
    gsap.timeline({
      scrollTrigger: {
        trigger: ref.current,
        start: 'top 70%',
        end: 'bottom 65%',
        scrub: true,
        onUpdate: (st) => { set(st.progress); locked(st.progress > 0.97); },
      },
    }).fromTo('[data-word]',
      { opacity: 0.2, filter: 'blur(14px)' },
      { opacity: 1, filter: 'blur(0px)', ease: 'none', stagger: 0.12, duration: 0.6 });
  }, { scope: ref });

  return (
    <section ref={ref} className={styles.statement} data-ambient="#000000">
      <SectionHud index="01" label={site.sections.intro} meta={site.sections.introMeta} />
      <div ref={frame} className={styles.frame}>
        <span className={`af-corners ${styles.af}`} aria-hidden="true" />
        <p className={styles.text}>
          {site.statement.split(' ').map((w, i) => (
            <span key={i} data-word>{w} </span>
          ))}
        </p>
      </div>
      <div className={`hud ${styles.focus}`} aria-hidden="true">
        <span className="hud-box">MF</span>
        <span className={styles.scale}>
          {MARKS.map((d, i) => (
            <span
              key={d}
              className={`${styles.mark} ${i === 0 ? styles.first : ''} ${i === MARKS.length - 1 ? styles.last : ''} ${MINOR.has(d) ? styles.minor : ''}`}
              style={{ left: `${pos(d) * 100}%` }}
            >
              {label(d)}
            </span>
          ))}
          <span ref={needle} className={styles.needle} />
        </span>
        <span ref={dist} className={styles.dist}>∞</span>
      </div>
    </section>
  );
}
