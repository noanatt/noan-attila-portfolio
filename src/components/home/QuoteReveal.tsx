'use client';
/**
 * BLENDE: Beim Scrollen öffnet sich ein Foto wie die Irisblende eines
 * Objektivs – ein kleines Sechseck aus Lamellen dreht sich auf, bis das
 * Bild den ganzen Bildschirm füllt. Die Anzeige zählt die Blendenstufen
 * von F16 bis F1.4 mit. Danach erscheint das Zitat.
 */
import { useRef } from 'react';
import { altText, featured, toneFor } from '@/content/photos';
import { site } from '@/content/site';
import { gsap, SplitText, useGSAP, prefersReducedMotion } from '@/lib/gsap';
import Photo from '../Photo';
import SectionHud from '../camera/SectionHud';
import styles from './QuoteReveal.module.css';

const STOPS = [16, 11, 8, 5.6, 4, 2.8, 2, 1.4];

export default function QuoteReveal() {
  const ref = useRef<HTMLElement>(null);
  const fstop = useRef<HTMLSpanElement>(null);
  const photo = featured.reveal;

  useGSAP(() => {
    const show = (p: number) => {
      const i = Math.min(STOPS.length - 1, Math.floor(p * STOPS.length));
      if (fstop.current) fstop.current.textContent = `F${STOPS[i]}`;
    };
    if (prefersReducedMotion()) { show(1); return; }
    const tl = gsap.timeline({
      scrollTrigger: { trigger: ref.current, start: 'top top', end: 'bottom bottom', scrub: true },
    });
    const iris = { p: 0 };
    tl.fromTo('[data-frame]',
      { '--r': '5vmax', '--a': '0deg' },
      { '--r': '92vmax', '--a': '75deg', ease: 'power1.in', duration: 1 })
      .to(iris, { p: 1, duration: 0.9, ease: 'none', onUpdate: () => show(iris.p) }, 0)
      .fromTo('[data-zoom]', { scale: 1.35 }, { scale: 1, ease: 'none', duration: 1 }, 0)
      .fromTo('[data-shade]', { opacity: 0 }, { opacity: 1, duration: 0.3 }, 0.75)
      .fromTo('[data-quote]', { opacity: 0 }, { opacity: 1, duration: 0.05 }, 0.8);
    // Zitat Wort für Wort aus einer Maske (GSAP SplitText), an den Scroll gekoppelt
    const split = SplitText.create('[data-quote] p', { type: 'words', mask: 'words', wordsClass: 'split-word' });
    tl.from(split.words, { yPercent: 110, rotate: 8, transformOrigin: '0% 100%', stagger: 0.025, duration: 0.15, ease: 'power3.out' }, 0.8);
  }, { scope: ref });

  if (!photo) return null;

  return (
    <section ref={ref} className={styles.section} aria-label="Zitat" data-ambient={toneFor(photo)}>
      <div className={styles.sticky}>
        <div className={styles.frame} data-frame>
          <div className={styles.zoom} data-zoom>
            <Photo photo={photo} size="lg" fill alt={altText(photo)} />
          </div>
        </div>
        <div className={styles.shade} data-shade aria-hidden="true" />
        <SectionHud
          index="05"
          label={site.sections.quote}
          meta={<span ref={fstop} className={styles.fstop}>F16</span>}
          className={styles.hud}
        />
        <blockquote className={styles.quote} data-quote>
          <p>&bdquo;{site.quote}&ldquo;</p>
          <footer className="hud">— {site.name}</footer>
        </blockquote>
      </div>
    </section>
  );
}
