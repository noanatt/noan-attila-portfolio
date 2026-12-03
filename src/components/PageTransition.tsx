'use client';
/**
 * Seitenübergang als KAMERAVERSCHLUSS: Beim Klick auf einen internen Link
 * fahren die Lamellen eines Schlitzverschlusses von oben über den Bildschirm
 * und schließen ihn. Im Dunkeln steht kurz der Name des Ziels, dahinter lädt
 * die neue Seite. Dann laufen die Lamellen nach unten weiter und geben sie frei –
 * dieselbe Richtung wie im echten Verschluss.
 *
 * Ohne Übergang: Zurück/Vorwärts im Browser, Sprünge innerhalb einer Seite,
 * neue Tabs (Strg/Cmd-Klick), externe Links und „Bewegung reduzieren“.
 */
import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useRef } from 'react';
import { series } from '@/content/photos';
import { gsap, prefersReducedMotion } from '@/lib/gsap';
import styles from './PageTransition.module.css';

const BASE = process.env.NEXT_PUBLIC_BASE_PATH ?? '';
/* Stellschrauben */
const BLADES = 6;     // Lamellen des Verschlusses
const CLOSE = 0.2;    // Sekunden: Lamellen fahren zu
const OPEN = 0.3;     // Sekunden: Lamellen geben die neue Seite frei (läuft schnell an, setzt weich auf)
const WAIT = 0.15;    // Sekunden: erst wenn das Laden länger dauert, erscheint der Name des Ziels

const norm = (p: string) => p.replace(/\/+$/, '') || '/';

/** Name des Ziels (und eine kleine Zeile darüber) anhand des Pfads */
function targetLook(path: string): { label: string; kicker: string } {
  const p = norm(path.slice(BASE.length) || '/');
  const m = p.match(/^\/serien\/([^/]+)/);
  if (m) {
    const s = series.find((x) => x.slug === m[1]);
    return { label: s?.title ?? '', kicker: s ? `Serie · ${s.photos.length} Fotos` : 'Serie' };
  }
  const pages: Record<string, string> = {
    '/about': 'About', '/farben': 'Farben', '/impressum': 'Impressum', '/datenschutz': 'Datenschutz',
  };
  if (pages[p]) return { label: pages[p], kicker: 'Seite' };
  return { label: 'noan attila', kicker: 'Fotografie' };
}

export default function PageTransition() {
  const router = useRouter();
  const pathname = usePathname();
  const layer = useRef<HTMLDivElement>(null);
  const label = useRef<HTMLSpanElement>(null);
  const kicker = useRef<HTMLSpanElement>(null);
  const busy = useRef(false);
  const arrived = useRef<((path: string) => void) | null>(null);

  // Meldet, wenn die neue Seite gerendert ist
  useEffect(() => {
    arrived.current?.(pathname);
  }, [pathname]);

  useEffect(() => {
    const onClick = async (e: MouseEvent) => {
      if (busy.current || e.defaultPrevented || e.button !== 0) return;
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const a = (e.target as Element | null)?.closest?.('a');
      if (!a || !a.href || a.target === '_blank' || a.hasAttribute('download')) return;
      const url = new URL(a.href, location.href);
      if (url.origin !== location.origin) return;
      if (norm(url.pathname) === norm(location.pathname)) return; // nur Sprung auf derselben Seite
      if (prefersReducedMotion()) return;
      const el = layer.current;
      const text = label.current;
      const small = kicker.current;
      if (!el || !text || !small) return;
      const blades = el.querySelectorAll<HTMLElement>('[data-blade]');

      e.preventDefault();
      e.stopPropagation();
      busy.current = true;

      const route = url.pathname.slice(BASE.length) + url.search + url.hash;
      router.prefetch(url.pathname.slice(BASE.length));
      const look = targetLook(url.pathname);
      text.textContent = look.label;
      small.textContent = look.kicker;
      gsap.killTweensOf([el, text, small, ...blades]);
      gsap.set(el, { display: 'block' });
      // Lamellen liegen zusammengeschoben über dem oberen Rand
      gsap.set(blades, { yPercent: (i) => -(i + 1) * 100 });
      gsap.set(text, { yPercent: 110 });
      gsap.set(small, { opacity: 0 });

      // 1) Verschluss schließt: Lamellen schnappen von oben zu
      gsap.to(blades, { yPercent: 0, duration: CLOSE, ease: 'power3.in' });

      // 2) Neue Seite laden, während der Verschluss zu ist
      const target = norm(url.pathname.slice(BASE.length) || '/');
      const loaded = new Promise<void>((resolve) => {
        const timer = setTimeout(resolve, 5000); // Sicherheitsnetz
        arrived.current = (path) => {
          if (norm(path) === target) { clearTimeout(timer); resolve(); }
        };
      });
      await new Promise((r2) => setTimeout(r2, CLOSE * 1000));
      router.push(route);
      // Lädt die Seite nicht sofort, steht solange der Name des Ziels im Dunkeln
      const slow = await Promise.race([
        loaded.then(() => false),
        new Promise<boolean>((r2) => setTimeout(() => r2(true), WAIT * 1000)),
      ]);
      if (slow) {
        gsap.to(text, { yPercent: 0, duration: 0.3, ease: 'power3.out' });
        gsap.to(small, { opacity: 1, duration: 0.2, delay: 0.05 });
        await loaded;
      }
      arrived.current = null;
      await new Promise((r2) => requestAnimationFrame(r2));

      // 3) Verschluss öffnet: Lamellen laufen nach unten weiter und schieben sich zusammen
      gsap.timeline({
        onComplete: () => {
          gsap.set(el, { display: 'none' });
          busy.current = false;
        },
      })
        .to([text, small], { yPercent: -60, opacity: 0, duration: 0.15, ease: 'power2.in' }, 0)
        .to(blades, { yPercent: (i) => (BLADES - i) * 100, duration: OPEN, ease: 'expo.out' }, 0);
    };

    document.addEventListener('click', onClick, true);
    return () => document.removeEventListener('click', onClick, true);
  }, [router]);

  return (
    <div ref={layer} className={styles.layer} aria-hidden="true">
      {Array.from({ length: BLADES }, (_, i) => (
        <span
          key={i}
          data-blade
          className={styles.blade}
          style={{ top: `${(i * 100) / BLADES}%`, height: `calc(${100 / BLADES}% + 2px)`, zIndex: BLADES - i }}
        />
      ))}
      <div className={styles.center}>
        <span ref={kicker} className={styles.kicker} />
        <span className={styles.mask}>
          <span ref={label} className={styles.label} />
        </span>
      </div>
    </div>
  );
}
