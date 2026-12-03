'use client';
/**
 * Kontakt am Ende der Startseite.
 *
 * Wer oben im Sucher ausgelöst hat, findet hier seine Aufnahmen wieder:
 * als Abzüge, die sich beim Hereinscrollen „entwickeln“ (von hell und blass
 * zum fertigen Bild). Darunter die Einladung, zusammen echte Fotos zu machen.
 * Ohne Aufnahmen gibt es einen Hinweis auf den Sucher.
 *
 * Texte: src/content/site.ts → contactTitle, contactRoll
 */
import { useRef } from 'react';
import { site } from '@/content/site';
import { altText } from '@/content/photos';
import SectionHud from '../camera/SectionHud';
import { exposureParts } from '@/lib/camera';
import { useCameraRoll } from '@/lib/camera-roll';
import { gsap, useGSAP, prefersReducedMotion } from '@/lib/gsap';
import { useLightbox } from '../Lightbox';
import Photo from '../Photo';
import styles from './Contact.module.css';

/** Leichte, feste Schräglage pro Abzug – wie auf einen Tisch gelegt */
const TILT = [-3.2, 2.1, -1.4, 3, -2.3, 1.2];
const MAX_PRINTS = 6;

export default function Contact() {
  const ref = useRef<HTMLElement>(null);
  const shots = useCameraRoll();
  const { open } = useLightbox();
  const prints = shots.slice(-MAX_PRINTS);
  const offset = shots.length - prints.length;
  const r = site.contactRoll;

  useGSAP(() => {
    if (!prints.length || prefersReducedMotion()) return;
    // Entwickeln: aus fast weißem, kontrastarmem Papier wird das Bild
    gsap.fromTo('[data-develop] img',
      { filter: 'brightness(2.4) contrast(0.35) saturate(0) sepia(0.35)' },
      {
        filter: 'brightness(1) contrast(1) saturate(1) sepia(0)',
        duration: 2.6,
        ease: 'power2.inOut',
        stagger: 0.35,
        scrollTrigger: { trigger: '[data-prints]', start: 'top 80%', once: true },
      });
    // Abzüge fallen auf den Tisch (Schräglage bleibt in CSS, damit Hover funktioniert)
    gsap.from('[data-develop]', {
      y: 60,
      opacity: 0,
      duration: 1.1,
      ease: 'expo.out',
      stagger: 0.08,
      clearProps: 'transform,opacity',
      scrollTrigger: { trigger: '[data-prints]', start: 'top 85%', once: true },
    });
  }, { scope: ref, dependencies: [prints.length], revertOnUpdate: true });

  const headline = shots.length === 1 ? r.one : r.many.replace('{n}', String(shots.length));

  return (
    <section ref={ref} className={styles.contact} id="kontakt" data-ambient="#000000">
      <SectionHud
        index="06"
        label={site.sections.contact}
        meta={prints.length > 0 ? `${r.kicker} · ${shots.length} ${shots.length === 1 ? 'Aufnahme' : 'Aufnahmen'}` : 'Bereit'}
        className={styles.sectionHud}
      />
      {prints.length > 0 ? (
        <>
          <div className={styles.prints} data-prints>
            {prints.map((p, i) => {
              const n = offset + i;
              return (
                <button
                  key={`${p.id}-${n}`}
                  type="button"
                  className={styles.print}
                  style={{ ['--tilt' as string]: `${TILT[i % TILT.length]}deg` }}
                  onClick={() => open(shots, n)}
                  aria-label={`Deine Aufnahme ${n + 1} ansehen: ${altText(p)}`}
                  data-print
                >
                  <span className={styles.paper} data-develop>
                    <Photo photo={p} size="sm" aspect={4 / 5} className={styles.photo} />
                    <span className={styles.label}>
                      <span>{String(n + 1).padStart(2, '0')}</span>
                      <span>{exposureParts(p).slice(0, 2).join(' · ')}</span>
                    </span>
                  </span>
                </button>
              );
            })}
          </div>
          <p className={styles.lead}>
            <span className={styles.big}>{headline}</span> {r.invite}
          </p>
        </>
      ) : (
        <>
          <p className={styles.lead}>{site.contactTitle}</p>
        </>
      )}

      <a href={`mailto:${site.email}`} className={styles.mail}>{site.email}</a>
      <div className={styles.links}>
        <a href={site.instagram} target="_blank" rel="noopener noreferrer" className="link">
          Instagram
        </a>
        {prints.length === 0 && (
          <a
            href="#top"
            className={styles.tip}
            onClick={(e) => { e.preventDefault(); window.scrollTo({ top: 0, behavior: 'smooth' }); }}
          >
            {r.empty}
          </a>
        )}
      </div>
    </section>
  );
}
