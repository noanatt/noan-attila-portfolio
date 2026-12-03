'use client';
/**
 * SPEKTRUM: alle Fotos als schmale Streifen, nach Farbton sortiert – wie ein
 * Farb-Histogramm der ganzen Arbeit. Darunter eine Farbton-Skala.
 * Mit der Maus (oder Tastatur) öffnet sich ein Streifen wie unter einer Lupe,
 * die Anzeige darunter zeigt Datei, Serie, Belichtung und Palette des Fotos.
 * Klick öffnet die Wiedergabe (Lightbox).
 */
import Link from 'next/link';
import { useEffect, useMemo, useRef, useState } from 'react';
import { altText, getSeries, photoSrc, spectrum } from '@/content/photos';
import { site } from '@/content/site';
import { exposureParts, fileName } from '@/lib/camera';
import { isNeutral } from '@/lib/color';
import { gsap, useGSAP, prefersReducedMotion } from '@/lib/gsap';
import SectionHud from '../camera/SectionHud';
import { useLightbox } from '../Lightbox';
import styles from './Spectrum.module.css';

/** Beschriftung der Farbton-Skala (Startwinkel wie in spectrumSort: 165°) */
const HUES: [number, string][] = [
  [165, 'Cyan'], [200, 'Blau'], [260, 'Violett'], [330, 'Rot'], [20, 'Orange'], [48, 'Gelb'], [75, 'Grün'],
];
const rot = (h: number) => (h - 165 + 360) % 360;

export default function Spectrum() {
  const ref = useRef<HTMLElement>(null);
  const [visible, setVisible] = useState(false);
  const [active, setActive] = useState<number | null>(null);
  const { open } = useLightbox();
  const photos = spectrum;
  const current = active !== null ? photos[active] : null;

  // Farbton-Bereiche: Beschriftung am Anfang jedes Bereichs mit genug Fotos
  const axis = useMemo(() => {
    const n = photos.length;
    const out: { at: number; label: string }[] = [];
    const neutral = photos.filter((p) => isNeutral(p.key)).length;
    if (neutral >= 4) out.push({ at: 0, label: 'Neutral' });
    HUES.forEach(([h, label], k) => {
      const next = HUES[k + 1]?.[0] ?? 165;
      const end = rot(next) || 360;
      const idx = photos
        .map((p, i) => ({ p, i }))
        .filter(({ p, i }) => i >= neutral && rot(p.key.h) >= rot(h) && rot(p.key.h) < end)
        .map(({ i }) => i);
      if (idx.length >= 5) out.push({ at: idx[0] / n, label });
    });
    return out;
  }, [photos]);

  // Bilder erst laden, wenn der Abschnitt in die Nähe kommt
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { setVisible(true); io.disconnect(); } }, { rootMargin: '600px' });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  useGSAP(() => {
    if (prefersReducedMotion()) return;
    gsap.from('[data-sliver]', {
      scaleY: 0,
      transformOrigin: '50% 100%',
      duration: 1.2,
      ease: 'expo.out',
      stagger: { each: 0.006, from: 'start' },
      scrollTrigger: { trigger: '[data-strip]', start: 'top 80%', once: true },
    });
  }, { scope: ref });

  return (
    <section ref={ref} className={styles.section} data-ambient="#000000" aria-labelledby="spectrum-title">
      <SectionHud
        index="02"
        label={site.sections.spectrum}
        meta={`${photos.length} Bilder · nach Farbton`}
        className={styles.sectionHud}
      />
      <div className={styles.head}>
        <h2 id="spectrum-title" className={styles.title}>{site.spectrumTitle}</h2>
        <Link href="/farben/" className={`hud ${styles.more}`}>▶ Alle {photos.length} Fotos nach Farbe</Link>
      </div>

      <div className={styles.strip} data-strip onMouseLeave={() => setActive(null)}>
        {photos.map((p, i) => (
          <button
            key={p.id}
            type="button"
            data-sliver
            className={styles.sliver}
            style={{ ['--c' as string]: p.key.hex }}
            onMouseEnter={() => setActive(i)}
            onFocus={() => setActive(i)}
            onClick={() => open(photos, i)}
            aria-label={`${altText(p)}. Foto ${i + 1} von ${photos.length} öffnen`}
          >
            {visible && <img src={photoSrc(p, 'xs')} alt="" loading="lazy" decoding="async" />}
          </button>
        ))}
      </div>

      <div className={`hud ${styles.axis}`} aria-hidden="true">
        {axis.map((a) => (
          <span key={a.label} style={{ left: `${a.at * 100}%` }}>{a.label}</span>
        ))}
      </div>

      <div className={`hud ${styles.readout}`} aria-live="polite">
        {current ? (
          <>
            <span className="hud-box">▶</span>
            <span className={styles.file}>{fileName(current)}</span>
            <span>{getSeries(current.series)?.title}</span>
            {exposureParts(current).length > 0 && <span className={styles.exposure}>{exposureParts(current).join('  ')}</span>}
            <ul className={styles.palette} aria-hidden="true">
              {current.palette.map((c) => <li key={c} style={{ background: c }} />)}
            </ul>
          </>
        ) : (
          <span className={styles.hint}>Über das Spektrum fahren · Klick öffnet die Wiedergabe</span>
        )}
      </div>
    </section>
  );
}
