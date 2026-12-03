'use client';
/**
 * Kopfzeile: bleibt oben fixiert. Durch mix-blend-mode: difference
 * ist sie auf hellen und dunklen Bereichen automatisch lesbar.
 * Beim Runterscrollen gleitet sie weg, beim Hochscrollen kommt sie zurück.
 *
 * Auf dem Handy: Knopf „Menü“ öffnet eine Vollbild-Navigation mit allen
 * Serien (inkl. Farbpalette), Farben, About und Kontakt.
 */
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { site } from '@/content/site';
import { series, spectrumSort, spread } from '@/content/photos';
import { gsap, prefersReducedMotion } from '@/lib/gsap';
import { useLenis } from './SmoothScroll';
import styles from './Header.module.css';

export default function Header() {
  const pathname = usePathname();
  const isActive = (href: string) => pathname?.replace(/\/$/, '') === href.replace(/\/$/, '');
  const [hidden, setHidden] = useState(false);
  const [menu, setMenu] = useState(false);
  const lenis = useLenis();
  const panel = useRef<HTMLDivElement>(null);
  const toggle = useRef<HTMLButtonElement>(null);

  // Wegblenden beim Runterscrollen
  useEffect(() => {
    let last = window.scrollY;
    const onScroll = () => {
      const y = window.scrollY;
      if (Math.abs(y - last) < 6) return;
      setHidden(y > last && y > 160);
      last = y;
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  // Seitenwechsel: Menü zu, Kopfzeile wieder zeigen
  useEffect(() => {
    setMenu(false);
    setHidden(false);
  }, [pathname]);

  // Menü öffnen/schließen: Verschluss von oben, Links steigen auf
  useEffect(() => {
    const el = panel.current;
    if (!el) return;
    const reduced = prefersReducedMotion();
    if (menu) {
      lenis?.stop();
      gsap.set(el, { display: 'flex' });
      gsap.fromTo(el, { clipPath: 'inset(0% 0% 100% 0%)' }, { clipPath: 'inset(0% 0% 0% 0%)', duration: reduced ? 0 : 0.55, ease: 'power3.inOut' });
      gsap.fromTo(el.querySelectorAll('[data-menu-item]'),
        { yPercent: 100, opacity: 0 },
        { yPercent: 0, opacity: 1, duration: reduced ? 0 : 0.7, ease: 'expo.out', stagger: 0.05, delay: reduced ? 0 : 0.2 });
      el.querySelector<HTMLElement>('a')?.focus({ preventScroll: true });
      const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setMenu(false); };
      window.addEventListener('keydown', onKey);
      return () => window.removeEventListener('keydown', onKey);
    }
    lenis?.start();
    if (getComputedStyle(el).display === 'none') return;
    gsap.to(el, {
      clipPath: 'inset(0% 0% 100% 0%)',
      duration: reduced ? 0 : 0.45,
      ease: 'power3.inOut',
      onComplete: () => { gsap.set(el, { display: 'none' }); },
    });
    toggle.current?.focus({ preventScroll: true });
  }, [menu, lenis]);

  return (
    <>
      <header className={`${styles.header} ${hidden && !menu ? styles.hidden : ''}`}>
        <Link href="/" className={styles.logo} aria-current={isActive('/') ? 'page' : undefined}>
          {site.name}
        </Link>
        <nav className={styles.nav} aria-label="Hauptnavigation">
          {series.map((s) => (
            <Link
              key={s.slug}
              href={`/serien/${s.slug}/`}
              className={styles.series}
              aria-current={isActive(`/serien/${s.slug}`) ? 'page' : undefined}
            >
              {s.title}
            </Link>
          ))}
          <Link href="/farben/" className={styles.desktop} aria-current={isActive('/farben') ? 'page' : undefined}>Farben</Link>
          <Link href="/about/" className={styles.desktop} aria-current={isActive('/about') ? 'page' : undefined}>About</Link>
          <a href={`mailto:${site.email}`} className={styles.desktop}>Kontakt</a>
          <button
            ref={toggle}
            type="button"
            className={styles.toggle}
            aria-expanded={menu}
            aria-controls="menu"
            onClick={() => setMenu((m) => !m)}
          >
            {menu ? 'Schließen' : 'Menü'}
          </button>
        </nav>
      </header>

      <div ref={panel} id="menu" className={styles.menu} role="dialog" aria-modal="true" aria-label="Menü">
        <nav className={styles.menuNav} aria-label="Menü">
          <span className={styles.menuLabel} data-menu-item>Serien</span>
          {series.map((s) => (
            <Link key={s.slug} href={`/serien/${s.slug}/`} className={styles.menuLink} onClick={() => setMenu(false)}
              aria-current={isActive(`/serien/${s.slug}`) ? 'page' : undefined}>
              <span data-menu-item className={styles.menuRow}>
                <span>{s.title}</span>
                <span className={styles.menuCount}>{s.photos.length}</span>
              </span>
              <ul className={`swatches ${styles.menuSwatches}`} aria-hidden="true" data-menu-item>
                {spread(spectrumSort(s.photos), 7).map((p, i) => <li key={i} style={{ ['--c' as string]: p.key.hex }} />)}
              </ul>
            </Link>
          ))}
          <span className={styles.menuLabel} data-menu-item>Mehr</span>
          <Link href="/farben/" className={styles.menuLink} onClick={() => setMenu(false)} aria-current={isActive('/farben') ? 'page' : undefined}>
            <span data-menu-item className={styles.menuRow}>Farben</span>
          </Link>
          <Link href="/about/" className={styles.menuLink} onClick={() => setMenu(false)} aria-current={isActive('/about') ? 'page' : undefined}>
            <span data-menu-item className={styles.menuRow}>About</span>
          </Link>
        </nav>
        <div className={styles.menuFoot} data-menu-item>
          <a href={`mailto:${site.email}`}>{site.email}</a>
          <a href={site.instagram} target="_blank" rel="noopener noreferrer">Instagram</a>
        </div>
      </div>
    </>
  );
}
