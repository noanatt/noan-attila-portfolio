/**
 * Kamera-Hilfen, die Sucher, Wiedergabe (Lightbox) und Kontaktbogen teilen.
 */
import type { Photo } from '@/content/photos';

const CAMERA_NAMES: Record<string, string> = {
  'DC-G9': 'LUMIX G9',
  'ILCE-6700': 'α6700',
};

/** "DC-G9" → "LUMIX G9" */
export function cameraName(model: string | null | undefined): string | null {
  if (!model) return null;
  return CAMERA_NAMES[model] ?? model;
}

const MONTHS = ['Jan.', 'Feb.', 'März', 'Apr.', 'Mai', 'Juni', 'Juli', 'Aug.', 'Sep.', 'Okt.', 'Nov.', 'Dez.'];

/**
 * "2026-02-01T23:18:16" → "1. Feb. 2026" (mit time = true: "1. Feb. 2026, 23:18").
 * Standardmäßig ohne Uhrzeit: die Kamerauhr lief auf Reisen in österreichischer Zeit,
 * die Uhrzeit wäre vor Ort also falsch.
 */
export function formatShotDate(iso: string | null | undefined, time = false): string | null {
  if (!iso) return null;
  const m = iso.match(/^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})/);
  if (!m) return null;
  const date = `${Number(m[3])}. ${MONTHS[Number(m[2]) - 1]} ${m[1]}`;
  return time ? `${date}, ${m[4]}:${m[5]}` : date;
}

/** Dateiname wie auf der Speicherkarte: "p1045985" → "P1045985.JPG" */
export function fileName(photo: Photo): string {
  return `${photo.id.toUpperCase()}.JPG`;
}

/** Belichtungswerte als kurze Liste, z. B. ["1/250", "F5", "ISO 3200", "50mm"] */
export function exposureParts(photo: Photo): string[] {
  const e = photo.exif;
  if (!e) return [];
  return [
    e.shutter ?? '—',
    e.aperture ? `F${e.aperture}` : 'F—',
    `ISO ${e.iso ?? '—'}`,
    e.focal ? `${e.focal}mm` : '—',
  ];
}

/** "2026-01-31T…" → "Jan. 2026" */
export function formatMonth(iso: string | null | undefined): string | null {
  const m = iso?.match(/^(\d{4})-(\d{2})/);
  return m ? `${MONTHS[Number(m[2]) - 1]} ${m[1]}` : null;
}

/** Zeitraum einer Serie, z. B. "Jan. – Feb. 2026" oder "Aug. 2026" */
export function formatRange(dates: (string | null | undefined)[]): string | null {
  const list = dates.filter((d): d is string => Boolean(d)).sort();
  if (!list.length) return null;
  const a = formatMonth(list[0])!;
  const b = formatMonth(list[list.length - 1])!;
  if (a === b) return a;
  const [ma, ya] = [a.slice(0, a.lastIndexOf(' ')), a.slice(a.lastIndexOf(' ') + 1)];
  return ya === b.slice(b.lastIndexOf(' ') + 1) ? `${ma} – ${b}` : `${a} – ${b}`;
}

/** Häufigste Kamera einer Liste von Fotos (Anzeigename) */
export function mainCamera(photos: Photo[]): string | null {
  const counts = new Map<string, number>();
  for (const p of photos) if (p.exif?.camera) counts.set(p.exif.camera, (counts.get(p.exif.camera) ?? 0) + 1);
  const top = [...counts.entries()].sort((x, y) => y[1] - x[1])[0];
  return top ? cameraName(top[0]) : null;
}
