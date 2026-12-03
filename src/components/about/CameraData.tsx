'use client';
/**
 * DATENPORTRÄT (About-Seite): Was die Kameradaten aller Fotos über den
 * Fotografen verraten. Zahlen zählen hoch, Balken wachsen, und auf vier
 * Skalen (Brennweite, Blende, Zeit, ISO) stapelt sich jedes Foto als Punkt
 * in seiner eigenen Farbe – wie ein Histogramm aus echten Bildern.
 *
 * Daten: src/lib/camera-stats.ts · Texte: src/content/site.ts → aboutData
 */
import { useRef } from 'react';
import { site } from '@/content/site';
import { cameraStats as stats } from '@/lib/camera-stats';
import { gsap, useGSAP, prefersReducedMotion } from '@/lib/gsap';
import styles from './CameraData.module.css';

const t = site.aboutData;
const pct = (x: number) => `${Math.round(x * 100)} %`;
/** Gleiche Punktgröße auf allen Skalen */
const ROWS = Math.max(...stats.scales.map((s) => s.rows));

export default function CameraData() {
  const ref = useRef<HTMLElement>(null);

  useGSAP(() => {
    if (prefersReducedMotion()) return;
    const st = (trigger: Element, start = 'top 82%') => ({ trigger, start, once: true });

    // Zahlen zählen hoch
    gsap.utils.toArray<HTMLElement>('[data-count]').forEach((el) => {
      const end = Number(el.dataset.count);
      const o = { v: 0 };
      el.textContent = '0';
      gsap.to(o, {
        v: end,
        duration: 1.6,
        ease: 'power3.out',
        onUpdate: () => { el.textContent = String(Math.round(o.v)); },
        scrollTrigger: st(el, 'top 90%'),
      });
    });

    // Balken der Ausrüstung
    gsap.utils.toArray<HTMLElement>('[data-bar]').forEach((el) => {
      gsap.from(el, { scaleX: 0, duration: 1.4, ease: 'expo.out', scrollTrigger: st(el) });
    });

    // Punkte stapeln sich von unten
    gsap.utils.toArray<SVGSVGElement>('[data-dots]').forEach((svg) => {
      gsap.from(svg.querySelectorAll('circle'), {
        scale: 0,
        transformOrigin: '50% 50%',
        duration: 0.5,
        ease: 'back.out(2.4)',
        stagger: { each: 0.006 },
        scrollTrigger: st(svg),
      });
    });

    // Farbstreifen läuft von links ein
    const strip = ref.current?.querySelector('[data-strip]');
    if (strip) {
      gsap.from(strip, { clipPath: 'inset(0 100% 0 0)', duration: 1.8, ease: 'power3.inOut', scrollTrigger: st(strip) });
    }

    // Blöcke steigen auf
    gsap.utils.toArray<HTMLElement>('[data-rise]').forEach((el) => {
      gsap.from(el, { y: 40, opacity: 0, duration: 1.1, ease: 'power3.out', scrollTrigger: st(el, 'top 88%') });
    });
  }, { scope: ref });

  return (
    <section ref={ref} className={styles.data} aria-labelledby="datenportraet">
      <header className={styles.head} data-rise>
        <p className={styles.kicker}>{t.kicker.replace('{n}', String(stats.withExif))}</p>
        <h2 id="datenportraet" className={styles.title}>{t.title}</h2>
        <p className={styles.intro}>{t.intro}</p>
      </header>

      <dl className={styles.stats}>
        {([
          [stats.photos, t.stats.photos],
          [stats.series, t.stats.series],
          [stats.cameras, t.stats.cameras],
          [stats.days, t.stats.days],
        ] as const).map(([n, label]) => (
          <div key={label} className={styles.stat}>
            <dt className={styles.mono}>{label}</dt>
            <dd className={styles.number} data-count={n}>{n}</dd>
          </div>
        ))}
      </dl>

      <div className={styles.block} data-rise>
        <h3 className={styles.label}>{t.gear}</h3>
        <ul className={styles.gear}>
          {stats.gear.map((g, i) => (
            <li key={g.camera + g.lens} className={styles.gearItem}>
              <span className={styles.mono}>{String(i + 1).padStart(2, '0')}</span>
              <span className={styles.camera}>{g.camera}</span>
              <span className={styles.lens}>{g.lens}</span>
              <span className={styles.track}>
                <span className={styles.bar} data-bar style={{ width: `${g.share * 100}%` }} />
              </span>
              <span className={styles.mono}>
                {g.count} {t.shots} · {pct(g.share)} · {g.series.join(', ')}
              </span>
            </li>
          ))}
        </ul>
      </div>

      {stats.scales.map((s) => (
        <div key={s.key} className={`${styles.block} ${styles.scale}`}>
          <div className={styles.scaleInfo} data-rise>
            <h3 className={styles.label}>{t.labels[s.key]}</h3>
            <p className={styles.mode}>{s.mode}</p>
            <p className={styles.mono}>{t.mode} · {pct(s.share)}</p>
            <p className={styles.note}>{t.notes[s.key]}</p>
          </div>
          <figure className={styles.chart}>
            <svg
              data-dots
              viewBox={`0 0 ${s.cols} ${ROWS}`}
              className={styles.dots}
              style={{ aspectRatio: `${s.cols} / ${ROWS}` }}
              role="img"
              aria-label={`${t.labels[s.key]}: von ${s.range[0]} bis ${s.range[1]}, am häufigsten ${s.mode} (${pct(s.share)})`}
            >
              {[...s.dots].sort((a, b) => a.row - b.row).map((d) => (
                <circle key={d.id} cx={d.col + 0.5} cy={ROWS - d.row - 0.5} r={0.4} fill={d.color} />
              ))}
            </svg>
            <div className={styles.axis} aria-hidden="true">
              {s.ticks.map((tk) => (
                <span key={tk.label} style={{ left: `${tk.pos * 100}%` }}>{tk.label}</span>
              ))}
            </div>
          </figure>
        </div>
      ))}

      <div className={styles.block} data-rise>
        <h3 className={styles.label}>{t.colors.replace('{n}', String(stats.photos))}</h3>
        <div className={styles.strip} data-strip aria-hidden="true">
          {stats.colors.map((c, i) => <span key={i} style={{ background: c }} />)}
        </div>
      </div>
    </section>
  );
}
