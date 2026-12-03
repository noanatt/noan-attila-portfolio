'use client';
/**
 * SUCHER – der Einstieg der Startseite.
 *
 * Besucher schauen durch noans Kamera:
 * 1. Die Kamera schaltet sich ein, der Autofokus sucht und stellt auf den Namen scharf.
 * 2. Klick (oder Tippen) löst aus: Verschluss, Dunkelphase, das Foto landet in der Kamerarolle.
 * 3. Danach folgt der Fokuspunkt der Maus. Bleibt sie stehen, stellt der Autofokus scharf
 *    (rotes Fokus-Peaking, grüner Rahmen, Piepton). Jedes Auslösen zeigt das nächste Foto –
 *    mit den echten Kameradaten, mit denen noan es aufgenommen hat.
 * 4. Beim Scrollen nimmt man die Kamera vom Auge: das Bild wird kleiner, die Anzeigen verschwinden.
 *
 * Texte: src/content/site.ts → viewfinder. Fotoauswahl: src/content/photos.ts → featured.viewfinder
 */
import { useCallback, useEffect, useRef, useState } from 'react';
import { allPhotos, featured, getSeries, photoSrc, shuffleViewfinder, type Photo } from '@/content/photos';
import { site } from '@/content/site';
import { gsap, ScrollTrigger, useGSAP, prefersReducedMotion } from '@/lib/gsap';
import { LensRenderer, type LensState } from '@/lib/viewfinder-gl';
import { cameraName, formatShotDate } from '@/lib/camera';
import { addShot, useCameraRoll } from '@/lib/camera-roll';
import { useLightbox } from '../Lightbox';
import styles from './Viewfinder.module.css';

type Mode = 'boot' | 'subject' | 'free';
type AF = 'idle' | 'hunting' | 'locked';

/** Bild laden und dekodieren (fertig für die GPU) */
/** Startbild des letzten Besuchs – damit es beim nächsten Mal ein anderes ist */
const LAST_KEY = 'sucher-start';

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.decoding = 'async';
    // Handler vor src setzen, sonst verpasst man ein schnelles load/error.
    // decode() ist nur ein Bonus: Safari lehnt es manchmal ab, obwohl das Bild geladen ist.
    img.onload = () => img.decode().catch(() => {}).then(() => resolve(img));
    img.onerror = () => reject(new Error(`Bild nicht geladen: ${src}`));
    img.src = src;
  });
}

/* ------------------------------------------------------------------
   TON: Verschluss als Aufnahme, Fokus-Piepton synthetisch
   ------------------------------------------------------------------ */
class CameraSound {
  private ctx: AudioContext | null = null;
  private shutterBuf: AudioBuffer | null = null;
  private lastBeep = 0;
  enabled = true;

  async unlock() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') await this.ctx.resume().catch(() => {});
      return;
    }
    const Ctx = window.AudioContext ?? (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!Ctx) return;
    this.ctx = new Ctx();
    try {
      const res = await fetch(`${process.env.NEXT_PUBLIC_BASE_PATH ?? ''}/sounds/shutter.mp3`);
      this.shutterBuf = await this.ctx.decodeAudioData(await res.arrayBuffer());
    } catch {
      /* ohne Ton weiter */
    }
  }

  shutter() {
    if (!this.enabled || !this.ctx || !this.shutterBuf) return;
    const src = this.ctx.createBufferSource();
    src.buffer = this.shutterBuf;
    src.playbackRate.value = 0.97 + Math.random() * 0.06;
    const g = this.ctx.createGain();
    g.gain.value = 0.9;
    src.connect(g).connect(this.ctx.destination);
    src.start();
  }

  /** Zwei kurze Pieptöne – Fokus sitzt */
  beep() {
    if (!this.enabled || !this.ctx) return;
    const now = this.ctx.currentTime;
    if (now - this.lastBeep < 1.2) return;
    this.lastBeep = now;
    for (const t of [0, 0.085]) {
      const o = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      o.type = 'sine';
      o.frequency.value = 2900;
      g.gain.setValueAtTime(0, now + t);
      g.gain.linearRampToValueAtTime(0.045, now + t + 0.004);
      g.gain.setValueAtTime(0.045, now + t + 0.045);
      g.gain.linearRampToValueAtTime(0, now + t + 0.055);
      o.connect(g).connect(this.ctx.destination);
      o.start(now + t);
      o.stop(now + t + 0.06);
    }
  }
}

export default function Viewfinder() {
  const section = useRef<HTMLElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const canvasHost = useRef<HTMLDivElement>(null);
  const frame = useRef<HTMLDivElement>(null);
  const title = useRef<HTMLHeadingElement>(null);
  const flash = useRef<HTMLDivElement>(null);
  const rollRef = useRef<HTMLDivElement>(null);
  const reviewRef = useRef<HTMLImageElement>(null);

  const { open } = useLightbox();
  const sound = useRef<CameraSound | null>(null);
  const renderer = useRef<LensRenderer | null>(null);

  // Server und erster Render: feste Reihenfolge (sonst passt das HTML nicht zusammen).
  // Beim Start wird gemischt – solange der Sucher bootet, ist die Anzeige noch ausgeblendet.
  const [sequence, setSequence] = useState<Photo[]>(featured.viewfinder);
  const [index, setIndex] = useState(0);
  const [mode, setMode] = useState<Mode>('boot');
  const [af, setAf] = useState<AF>('idle');
  const shots = useCameraRoll();
  const [soundOn, setSoundOn] = useState(true);
  const [touch, setTouch] = useState(false);
  const [glFailed, setGlFailed] = useState(false);
  const [busy, setBusy] = useState(false);

  const photo = sequence[index % sequence.length];
  const exif = photo.exif;

  // Linsenzustand: wird per GSAP animiert und jedes Bild an den Shader gegeben
  const lens = useRef<LensState>({
    focusX: 0.5, focusY: 0.5, defocus: 1, dof: 0, peaking: 0, exposure: 0, driftX: 0, driftY: 0,
  });
  const target = useRef({ x: 0.5, y: 0.5 });
  const pointer = useRef({ x: 0.5, y: 0.5, lastMove: 0, moving: false });
  const modeRef = useRef<Mode>('boot');
  const afRef = useRef<AF>('idle');
  const busyRef = useRef(false);
  const images = useRef(new Map<string, Promise<HTMLImageElement>>());
  const bootTl = useRef<gsap.core.Timeline | null>(null);
  const indexRef = useRef(0);

  indexRef.current = index;
  modeRef.current = mode;
  afRef.current = af;
  busyRef.current = busy;

  const getImage = useCallback((p: Photo) => {
    const src = photoSrc(p, 'lg');
    let pr = images.current.get(src);
    if (!pr) {
      // Volle Auflösung, notfalls die kleine Vorschau – der Sucher darf nie hängen bleiben
      pr = loadImage(src).catch(() => loadImage(photoSrc(p, 'xs')));
      images.current.set(src, pr);
      pr.catch(() => images.current.delete(src));
    }
    return pr;
  }, []);

  /* ---------------- Fokus-Logik ---------------- */
  const lockTween = useRef<gsap.core.Timeline | null>(null);

  const hunt = useCallback(() => {
    lockTween.current?.kill();
    setAf('hunting');
    gsap.to(lens.current, { defocus: 0.22, peaking: 0.9, dof: 0.35, duration: 0.25, ease: 'power2.out', overwrite: 'auto' });
  }, []);

  const lock = useCallback((quick = false) => {
    lockTween.current?.kill();
    const l = lens.current;
    const tl = gsap.timeline();
    if (!quick) {
      // kurzes Pumpen wie ein echter Kontrast-Autofokus
      tl.to(l, { defocus: 0.38, duration: 0.12, ease: 'sine.inOut' })
        .to(l, { defocus: 0.08, duration: 0.14, ease: 'sine.inOut' })
        .to(l, { defocus: 0.16, duration: 0.08, ease: 'sine.inOut' });
    }
    tl.to(l, { defocus: 0, dof: 0.42, peaking: 1, duration: quick ? 0.12 : 0.1, ease: 'power3.out' })
      .add(() => {
        setAf('locked');
        sound.current?.beep();
      })
      .to(l, { peaking: 0, duration: 0.9, delay: 0.35, ease: 'power2.out' });
    lockTween.current = tl;
    return tl;
  }, []);

  /* ---------------- Einschalten ---------------- */
  useEffect(() => {
    sound.current = new CameraSound();
    setTouch(window.matchMedia('(hover: none)').matches);

    // Eigene Leinwand pro Einbau: ein verlorener WebGL-Kontext wird nie wiederverwendet
    const c = document.createElement('canvas');
    c.className = styles.canvas;
    c.setAttribute('aria-hidden', 'true');
    canvasHost.current!.appendChild(c);
    const r = LensRenderer.create(c, { mobile: window.innerWidth < 760 });
    setGlFailed(!r);
    renderer.current = r;

    const reduced = prefersReducedMotion();
    let raf = 0;
    let visible = true;
    const t0 = performance.now();

    const io = new IntersectionObserver(([e]) => (visible = e.isIntersecting));
    io.observe(section.current!);

    const loop = (now: number) => {
      raf = requestAnimationFrame(loop);
      if (!visible || document.hidden) return;
      const t = (now - t0) / 1000;
      const l = lens.current;

      // Fokuspunkt folgt weich dem Ziel
      if (modeRef.current === 'free') {
        target.current.x += (pointer.current.x - target.current.x) * 0.16;
        target.current.y += (pointer.current.y - target.current.y) * 0.16;
      }
      l.focusX = target.current.x;
      l.focusY = target.current.y;

      // Aus der Hand: leichtes Atmen der Kamera
      if (!reduced) {
        l.driftX = Math.sin(t * 0.43) * 0.0045 + Math.sin(t * 1.7) * 0.0012;
        l.driftY = Math.cos(t * 0.37) * 0.0038 + Math.sin(t * 1.3) * 0.001;
      }

      // Rahmen positionieren
      const st = stage.current;
      if (frame.current && st) {
        frame.current.style.transform = `translate3d(${l.focusX * st.clientWidth}px, ${l.focusY * st.clientHeight}px, 0) translate(-50%, -50%)`;
      }

      // Maus steht still → scharfstellen
      if (modeRef.current === 'free' && !busyRef.current) {
        const still = now - pointer.current.lastMove > 260;
        if (still && afRef.current === 'hunting') {
          afRef.current = 'locked';
          lock();
        }
      }

      renderer.current?.render(l, t);
    };
    raf = requestAnimationFrame(loop);

    // Bootsequenz
    let last: string | null = null;
    try { last = localStorage.getItem(LAST_KEY); } catch {}
    const order = shuffleViewfinder(last);
    setSequence(order);
    const first = order[0];
    try { localStorage.setItem(LAST_KEY, first.id); } catch {}
    let cancelled = false;
    // Erst eine kleine Vorschau (startet sofort, ist ohnehin unscharf), dann die volle Auflösung
    // Auch wenn die Vorschau nicht lädt: Boot läuft trotzdem, das große Bild kommt nach
    loadImage(photoSrc(first, 'xs')).catch(() => null).then((img) => {
      if (cancelled) return;
      if (img) renderer.current?.setImage(img);
      getImage(first)
        .then((full) => {
          if (!cancelled && indexRef.current === 0) renderer.current?.setImage(full);
        })
        .catch(() => {})
        .then(() => order.slice(1, 3).forEach((p) => getImage(p).catch(() => {})));

      const l = lens.current;
      const el = title.current!;
      const tl = gsap.timeline({ delay: 0.15 });
      bootTl.current = tl;
      if (reduced) {
        gsap.set(l, { exposure: 1, defocus: 0.6, dof: 0 });
        gsap.set(el, { filter: 'blur(0px)', opacity: 1 });
        setMode('subject');
        setAf('locked');
        return;
      }
      tl.to(l, { exposure: 1, duration: 0.9, ease: 'power2.out' })
        .fromTo(el, { opacity: 0, filter: 'blur(28px)' }, { opacity: 1, duration: 0.6 }, 0.2)
        .from('[data-hud]', { opacity: 0, y: (i) => (i % 2 ? 6 : -6), duration: 0.5, stagger: 0.06, ease: 'power2.out' }, 0.35)
        .add(() => setAf('hunting'), 0.7)
        // Autofokus sucht: Name pumpt zwischen unscharf und fast scharf
        .to(el, { filter: 'blur(6px)', duration: 0.35, ease: 'sine.inOut' }, 0.75)
        .to(el, { filter: 'blur(16px)', duration: 0.25, ease: 'sine.inOut' })
        .to(el, { filter: 'blur(2px)', duration: 0.22, ease: 'sine.inOut' })
        .to(el, { filter: 'blur(5px)', duration: 0.12, ease: 'sine.inOut' })
        .to(el, { filter: 'blur(0px)', duration: 0.1, ease: 'power3.out' })
        // Hintergrund bleibt weich: Name vorne scharf, Lichter dahinter als Bokeh
        .to(l, { defocus: 0.85, duration: 1.2, ease: 'power2.out' }, 0.75)
        .add(() => {
          setAf('locked');
          setMode('subject');
        });
    });

    return () => {
      cancelled = true;
      cancelAnimationFrame(raf);
      io.disconnect();
      renderer.current?.dispose();
      renderer.current = null;
      c.remove();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Nächste Fotos vorladen
  useEffect(() => {
    getImage(sequence[(index + 1) % sequence.length]).catch(() => {});
    getImage(sequence[(index + 2) % sequence.length]).catch(() => {});
  }, [index, getImage, sequence]);

  /* ---------------- Auslösen ---------------- */
  const shoot = useCallback(async (x?: number, y?: number) => {
    if (busyRef.current) return;
    if (modeRef.current === 'boot') {
      // Wer schon während des Einschaltens klickt, überspringt es
      if (bootTl.current) {
        bootTl.current.progress(1);
        modeRef.current = 'subject';
        afRef.current = 'locked';
      } else return;
    }
    setBusy(true);
    busyRef.current = true;
    await sound.current?.unlock();

    const reduced = prefersReducedMotion();
    const l = lens.current;
    const current = sequence[index % sequence.length];
    const next = sequence[(index + 1) % sequence.length];
    const wasSubject = modeRef.current === 'subject';

    // Antippen: erst dorthin fokussieren
    if (x !== undefined && y !== undefined && (touch || wasSubject)) {
      pointer.current.x = x;
      pointer.current.y = y;
      if (touch || reduced) target.current = { x, y };
    }
    if (afRef.current !== 'locked' || touch) {
      if (!reduced) await lock(true);
    }

    sound.current?.shutter();

    // Foto für die Rückschau (scharf, wie aufgenommen)
    const review = reviewRef.current!;
    review.src = photoSrc(current, 'sm');

    const tl = gsap.timeline();
    if (reduced) {
      tl.set(l, { exposure: 1 });
    } else {
      // Verschluss: kurz schwarz, dann ein heller Blitz
      tl.to(l, { exposure: 0, duration: 0.04, ease: 'none' })
        .set(flash.current, { opacity: 0.55 }, '+=0.07')
        .to(flash.current, { opacity: 0, duration: 0.5, ease: 'power2.out' });
    }

    // Rückschau-Bild fliegt in die Kamerarolle
    const slot = rollRef.current?.getBoundingClientRect();
    const st = stage.current!.getBoundingClientRect();
    gsap.set(review, { opacity: 1, x: 0, y: 0, width: st.width, height: st.height, borderRadius: 0 });
    if (slot && !reduced) {
      tl.to(review, {
        x: slot.left - st.left,
        y: slot.top - st.top,
        width: slot.height * 1.4,
        height: slot.height,
        borderRadius: 3,
        duration: 0.85,
        ease: 'expo.inOut',
      }, 0.12);
    }
    tl.to(review, { opacity: 0, duration: 0.2 }, reduced ? 0.4 : 0.9);

    // Name weg, freie Kamera an
    if (wasSubject) {
      tl.to(title.current, { opacity: 0, filter: 'blur(24px)', scale: 1.04, duration: 0.6, ease: 'power2.in' }, 0);
    }

    // Hinter der Dunkelphase: nächstes Foto einlegen, Autofokus sucht neu
    tl.add(async () => {
      // Lädt das nächste Foto nicht, bleibt das aktuelle stehen – Kamera bleibt bedienbar
      const img = await getImage(next).catch(() => null);
      if (img) renderer.current?.setImage(img);
      setIndex((i) => i + 1);
      addShot(current);
      gsap.set(l, { defocus: reduced ? 0 : 0.9, dof: 0, peaking: 0 });
      gsap.to(l, { exposure: 1, duration: reduced ? 0 : 0.35, ease: 'power2.out' });
      if (wasSubject) setMode('free');
      setAf('hunting');
      afRef.current = 'hunting';
      pointer.current.lastMove = performance.now();
      if (!reduced) {
        gsap.to(l, { defocus: 0.25, peaking: 0.8, duration: 0.3, ease: 'power2.out' });
      } else {
        lock(true);
      }
      setBusy(false);
      busyRef.current = false;
    }, reduced ? 0 : 0.16);
  }, [getImage, index, lock, sequence, touch]);

  /* ---------------- Maus & Touch ---------------- */
  const onPointerMove = (e: React.PointerEvent) => {
    if (e.pointerType !== 'mouse') return;
    const r = stage.current!.getBoundingClientRect();
    pointer.current.x = Math.min(1, Math.max(0, (e.clientX - r.left) / r.width));
    pointer.current.y = Math.min(1, Math.max(0, (e.clientY - r.top) / r.height));
    pointer.current.lastMove = performance.now();
    if (modeRef.current === 'free' && afRef.current !== 'hunting' && !busyRef.current) {
      afRef.current = 'hunting';
      hunt();
    }
  };

  const onClick = (e: React.MouseEvent) => {
    if ((e.target as HTMLElement).closest('button, a')) return;
    const r = stage.current!.getBoundingClientRect();
    shoot((e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height);
  };

  /* ---------------- Kamera vom Auge nehmen (Scroll) ---------------- */
  useGSAP(() => {
    if (prefersReducedMotion()) return;
    gsap.timeline({
      scrollTrigger: { trigger: section.current, start: 'top top', end: 'bottom bottom', scrub: true },
    })
      .to(stage.current, { scale: 0.84, borderRadius: 18, ease: 'none' }, 0)
      .to('[data-hud]', { opacity: 0, ease: 'none', duration: 0.5 }, 0)
      .to(frame.current, { opacity: 0, ease: 'none', duration: 0.4 }, 0);
    ScrollTrigger.refresh();
  }, { scope: section });

  const toggleSound = async () => {
    const s = sound.current!;
    s.enabled = !s.enabled;
    setSoundOn(s.enabled);
    if (s.enabled) {
      await s.unlock();
      s.beep();
    }
  };

  /* ---------------- Anzeigen ---------------- */
  const remaining = allPhotos.length - shots.length;
  const camera = cameraName(exif?.camera);
  const dateLabel = formatShotDate(exif?.date);
  const seriesTitle = getSeries(photo.series)?.title ?? photo.series;
  // Belichtungsskala: aus der gemessenen Helligkeit des Fotos (−2 … +2)
  const ev = Math.max(-2, Math.min(2, (photo.lightness - 30) / 12));

  const v = site.viewfinder;
  let hint = '';
  if (mode === 'subject') hint = touch ? v.hintTouch : v.hint;
  else if (mode === 'free') hint = shots.length >= 3 ? v.hintMore.replace('{n}', String(remaining)) : touch ? v.hintFreeTouch : v.hintFree;

  return (
    <section
      ref={section}
      className={styles.section}
      aria-label="Einstieg: Sucher"
      data-ambient="#000000"
    >
      <div className={styles.sticky}>
        <div
          ref={stage}
          className={`${styles.stage} ${glFailed ? styles.noGl : ''}`}
          onPointerMove={onPointerMove}
          onClick={onClick}
          data-af={af}
          data-mode={mode}
        >
          <div ref={canvasHost} className={styles.canvasHost} />
          {glFailed && (
            // eslint-disable-next-line @next/next/no-img-element
            <img className={styles.fallback} src={photoSrc(photo, 'lg')} alt="" />
          )}

          {/* Raster (Drittel-Regel) */}
          <div className={styles.grid} aria-hidden="true" data-hud />

          {/* Fokusrahmen */}
          <div ref={frame} className={styles.frame} aria-hidden="true">
            <span /><span /><span /><span />
          </div>

          {/* Name als erstes Motiv */}
          <h1 ref={title} className={styles.title}>
            <span>{site.name}</span>
          </h1>

          {/* Obere Anzeigen */}
          <div className={styles.top}>
            <div className={styles.hudGroup} data-hud>
              <span className={styles.badge}>M</span>
              <span>RAW</span>
              {camera && <span>{camera}</span>}
            </div>
            <div className={styles.hudGroup} data-hud>
              <button
                type="button"
                className={styles.soundBtn}
                onClick={toggleSound}
                aria-pressed={soundOn}
              >
                {soundOn ? 'Ton an' : 'Ton aus'}
              </button>
              <span className={styles.battery} aria-hidden="true"><i /><i /><i /></span>
              <span className={styles.count} aria-label={`${remaining} Bilder übrig`}>{remaining}</span>
            </div>
          </div>

          {/* Hinweis */}
          <p className={styles.hint} data-hud aria-live="polite">{hint}</p>

          {/* Untere Anzeigen */}
          <div className={styles.bottom}>
            <div className={styles.meta} data-hud>
              <p className={styles.caption}>
                {mode === 'free' || shots.length > 0 ? (
                  <>
                    <b>{seriesTitle}</b>
                    {dateLabel && <> · {dateLabel}</>}
                  </>
                ) : (
                  <>{site.viewfinder.kicker}</>
                )}
              </p>
              <div className={styles.exposure}>
                <span>{exif?.shutter ?? '—'}</span>
                <span>{exif?.aperture ? `F${exif.aperture}` : 'F—'}</span>
                <span>ISO {exif?.iso ?? '—'}</span>
                <span>{exif?.focal ? `${exif.focal}mm` : '—'}</span>
                <span className={styles.meter} aria-hidden="true">
                  <span className={styles.scale}>−2 · · 1 · · 0 · · 1 · · +2</span>
                  <span className={styles.needle} style={{ left: `${((ev + 2) / 4) * 100}%` }} />
                </span>
              </div>
            </div>

            <div ref={rollRef} className={styles.roll} data-hud>
              {shots.slice(-4).map((p, i, arr) => (
                <button
                  key={`${p.id}-${shots.length - arr.length + i}`}
                  type="button"
                  className={styles.thumb}
                  style={{ backgroundImage: `url(${photoSrc(p, 'xs')})`, backgroundColor: p.color }}
                  onClick={() => open(shots, shots.length - arr.length + i)}
                  aria-label={`Aufnahme ${shots.length - arr.length + i + 1} ansehen`}
                />
              ))}
              <span className={styles.rollLabel}>
                {shots.length === 0 ? v.rollEmpty : `${shots.length} ${shots.length === 1 ? 'Aufnahme' : 'Aufnahmen'}`}
              </span>
            </div>
          </div>

          {/* Rückschau-Bild und Blitz */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img ref={reviewRef} className={styles.review} alt="" aria-hidden="true" />
          <div ref={flash} className={styles.flash} aria-hidden="true" />

          {/* Tastatur: Auslöser */}
          <button type="button" className={styles.shutterKey} onClick={(e) => { e.stopPropagation(); shoot(); }}>
            {v.shutterLabel}
          </button>
        </div>
      </div>
    </section>
  );
}
