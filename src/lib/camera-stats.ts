/**
 * Statistik über alle Fotos mit Kameradaten – für das Datenporträt auf der About-Seite.
 * Wird beim Build berechnet; ändern sich die Fotos (npm run photos / npm run exif),
 * passt sich alles von selbst an.
 */
import { allPhotos, series, spectrum, type Photo } from '@/content/photos';
import { cameraName } from './camera';
import { hsl, isNeutral } from './color';

type Exif = NonNullable<Photo['exif']>;
export type ScaleKey = 'focal' | 'aperture' | 'shutter' | 'iso';

export type Dot = { id: string; color: string; col: number; row: number };
export type Scale = {
  key: ScaleKey;
  /** Spalten (Bins) und Punkte pro Spalte nebeneinander */
  cols: number;
  rows: number;
  dots: Dot[];
  ticks: { pos: number; label: string }[];
  /** Häufigster Wert, formatiert, und sein Anteil (0–1) */
  mode: string;
  share: number;
  /** Kleinster und größter Wert, formatiert */
  range: [string, string];
};

/** Verschlusszeit "1/500" → 0.002 s, '2"' → 2 */
export function shutterSeconds(s: string | null): number | null {
  if (!s) return null;
  const frac = s.match(/^1\/(\d+(?:\.\d+)?)$/);
  if (frac) return 1 / Number(frac[1]);
  const sec = parseFloat(s);
  return Number.isFinite(sec) ? sec : null;
}

const shutterLabel = (sec: number) => (sec >= 1 ? `${sec}"` : `1/${Math.round(1 / sec)}`);

type Def = {
  value: (e: Exif) => number | null;
  format: (v: number) => string;
  /** Skala: Grenzen und beschriftete Werte */
  min: number;
  max: number;
  ticks: number[];
};

const DEFS: Record<ScaleKey, Def> = {
  focal: {
    value: (e) => e.focal,
    format: (v) => `${v} mm`,
    min: 16, max: 135, ticks: [25, 35, 50, 85, 105],
  },
  aperture: {
    value: (e) => e.aperture,
    format: (v) => `F${v}`,
    min: 1.4, max: 22, ticks: [1.4, 2, 2.8, 4, 5.6, 8, 11, 16, 22],
  },
  shutter: {
    value: (e) => shutterSeconds(e.shutter),
    format: shutterLabel,
    min: 1 / 8000, max: 1 / 8, ticks: [1 / 8000, 1 / 2000, 1 / 500, 1 / 125, 1 / 30, 1 / 8],
  },
  iso: {
    value: (e) => e.iso,
    format: (v) => `ISO ${v}`,
    min: 50, max: 6400, ticks: [50, 100, 200, 400, 800, 1600, 3200, 6400],
  },
};

/** Alle Skalen sind logarithmisch – so wie Blenden- und Zeitstufen an der Kamera */
const logPos = (v: number, min: number, max: number) =>
  Math.min(1, Math.max(0, Math.log(v / min) / Math.log(max / min)));

/** Punktfarbe: die prägnante Farbe des Fotos, auf hellem Papier gut sichtbar */
function dotColor(p: Photo): string {
  const c = p.key;
  if (isNeutral(c)) return hsl({ h: c.h, s: 6, l: 24 + (p.lightness / 100) * 30 });
  return hsl({ h: c.h, s: Math.max(40, Math.min(c.s, 72)), l: 46 });
}

const withExif = spectrum.filter((p): p is Photo & { exif: Exif } => Boolean(p.exif));

function mode(values: number[]): [number, number] {
  const counts = new Map<number, number>();
  values.forEach((v) => counts.set(v, (counts.get(v) ?? 0) + 1));
  return [...counts.entries()].sort((a, b) => b[1] - a[1])[0] ?? [0, 0];
}

const BINS = 26;
const STACK = 3; // Punkte nebeneinander pro Spalte

function buildScale(key: ScaleKey): Scale {
  const d = DEFS[key];
  const bins: Photo[][] = Array.from({ length: BINS }, () => []);
  const values: number[] = [];
  for (const p of withExif) {
    const v = d.value(p.exif);
    if (v == null) continue;
    values.push(v);
    bins[Math.min(BINS - 1, Math.floor(logPos(v, d.min, d.max) * BINS))].push(p);
  }
  const dots: Dot[] = [];
  let rows = 0;
  bins.forEach((list, b) => {
    list.forEach((p, j) => {
      const row = Math.floor(j / STACK);
      rows = Math.max(rows, row + 1);
      dots.push({ id: p.id, color: dotColor(p), col: b * STACK + (j % STACK), row });
    });
  });
  const [m, count] = mode(values);
  return {
    key,
    cols: BINS * STACK,
    rows,
    dots,
    // Tick sitzt in der Mitte seines Bins, damit er über seinen Punkten steht
    ticks: d.ticks.map((t) => ({
      pos: (Math.min(BINS - 1, Math.floor(logPos(t, d.min, d.max) * BINS)) + 0.5) / BINS,
      label: d.format(t).replace(/^ISO /, '').replace(/ mm$/, ''),
    })),
    mode: d.format(m),
    share: values.length ? count / values.length : 0,
    range: [d.format(Math.min(...values)), d.format(Math.max(...values))],
  };
}

export type Gear = { camera: string; lens: string; count: number; share: number; series: string[] };

function buildGear(): Gear[] {
  const map = new Map<string, Gear>();
  for (const p of withExif) {
    const camera = cameraName(p.exif.camera) ?? 'Unbekannt';
    const lens = (p.exif.lens ?? '').replace(/\s+B\d+$/, '').replace(/(\d)-(\d)/, '$1–$2');
    const k = `${camera}|${lens}`;
    const g = map.get(k) ?? { camera, lens, count: 0, share: 0, series: [] };
    g.count++;
    const title = series.find((s) => s.slug === p.series)?.title;
    if (title && !g.series.includes(title)) g.series.push(title);
    map.set(k, g);
  }
  const list = [...map.values()].sort((a, b) => b.count - a.count);
  list.forEach((g) => (g.share = g.count / withExif.length));
  return list;
}

export const cameraStats = {
  photos: allPhotos.length,
  withExif: withExif.length,
  series: series.length,
  cameras: new Set(withExif.map((p) => p.exif.camera)).size,
  days: new Set(withExif.map((p) => p.exif.date?.slice(0, 10)).filter(Boolean)).size,
  gear: buildGear(),
  scales: (['focal', 'aperture', 'shutter', 'iso'] as ScaleKey[]).map(buildScale),
  /** Alle Fotos als Farbstreifen, nach Farbton sortiert */
  colors: spectrum.map((p) => p.key.hex),
};
