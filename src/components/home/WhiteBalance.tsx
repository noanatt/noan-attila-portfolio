'use client';
/**
 * WEISSABGLEICH-ANZEIGE neben den Farbkapiteln.
 *
 * Unten links am Rand, wie im Kameramenü: Voreinstellung, Kelvin-Wert und
 * eine Skala von warm (Kunstlicht) nach kalt (blaue Stunde). Beim Scrollen
 * dreht die Anzeige zum Wert des Kapitels in der Bildschirmmitte, die Zahl
 * zählt mit. Werte stehen in src/content/site.ts → chapters (kelvin, wb).
 */
import { useRef } from 'react';
import { gsap, ScrollTrigger, useGSAP, prefersReducedMotion } from '@/lib/gsap';
import { KELVIN_GRADIENT, kelvinPosition, kelvinToCss } from '@/lib/kelvin';
import styles from './WhiteBalance.module.css';

/** Beschriftete Punkte der Skala (Mired-Skala: warm ist breiter als kalt) */
const TICKS = [2000, 3200, 5500, 10000];

export default function WhiteBalance() {
  const root = useRef<HTMLDivElement>(null);
  const value = useRef<HTMLSpanElement>(null);
  const preset = useRef<HTMLSpanElement>(null);
  const needle = useRef<HTMLSpanElement>(null);
  const dot = useRef<HTMLSpanElement>(null);

  useGSAP(() => {
    const chapters = gsap.utils.toArray<HTMLElement>('[data-kelvin]');
    if (!chapters.length) return;
    const reduced = prefersReducedMotion();
    const state = { k: Number(chapters[0].dataset.kelvin) };

    const render = () => {
      const k = Math.round(state.k / 100) * 100;
      if (value.current) value.current.textContent = `${k}K`;
      if (needle.current) needle.current.style.left = `${kelvinPosition(state.k) * 100}%`;
      if (dot.current) dot.current.style.background = kelvinToCss(state.k);
    };
    render();

    const go = (el: HTMLElement) => {
      if (preset.current) preset.current.textContent = el.dataset.wb ?? '';
      gsap.to(state, {
        k: Number(el.dataset.kelvin),
        duration: reduced ? 0 : 1.3,
        ease: 'power3.inOut',
        overwrite: true,
        onUpdate: render,
      });
    };

    chapters.forEach((el) =>
      ScrollTrigger.create({
        trigger: el,
        start: 'top 55%',
        end: 'bottom 55%',
        onToggle: (self) => self.isActive && go(el),
      }),
    );

    // Sichtbar nur, solange die Kapitel auf dem Bildschirm sind
    ScrollTrigger.create({
      trigger: chapters[0],
      endTrigger: chapters[chapters.length - 1],
      start: 'top 70%',
      end: 'bottom 40%',
      toggleClass: { targets: root.current!, className: styles.visible },
    });
  });

  return (
    <div ref={root} className={styles.wb} aria-hidden="true">
      <div className={styles.row}>
        <span className={styles.tag}>WB</span>
        <span ref={dot} className={styles.dot} />
        <span ref={preset} className={styles.preset} />
        <span ref={value} className={styles.value} />
      </div>
      <span className={styles.scale} style={{ background: KELVIN_GRADIENT }}>
        <span ref={needle} className={styles.needle} />
      </span>
      <div className={styles.ticks}>
        {TICKS.map((k) => (
          <span key={k} style={{ left: `${kelvinPosition(k) * 100}%` }}>{k >= 10000 ? `${k / 1000}K` : k}</span>
        ))}
      </div>
    </div>
  );
}
