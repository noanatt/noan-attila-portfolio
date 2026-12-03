/**
 * KAMERADATEN (EXIF) FÜR DEN SUCHER
 * ------------------------------------------------------------------
 * Liest Belichtungszeit, Blende, ISO, Brennweite, Kamera und Aufnahmezeit
 * aus deinen Original-Fotos und schreibt sie nach `src/content/photos.exif.json`.
 * Der Sucher auf der Startseite zeigt diese echten Werte an.
 *
 * GPS-Daten werden NICHT übernommen.
 *
 * Voraussetzung: exiftool (macOS: `brew install exiftool`)
 *
 *   npm run exif                       → liest die Ordner aus photos.sources.json
 *   npm run exif -- --json daten.json  → nutzt eine fertige `exiftool -json -n`-Ausgabe
 *
 * Fotos ohne gefundenes Original behalten ihre bisherigen Werte.
 */
import fs from 'node:fs/promises';
import path from 'node:path';
import { execFileSync } from 'node:child_process';

const ROOT = path.resolve(import.meta.dirname, '..');
const MANIFEST = path.join(ROOT, 'src', 'content', 'photos.generated.json');
const OUT = path.join(ROOT, 'src', 'content', 'photos.exif.json');
const TAGS = ['ExposureTime', 'FNumber', 'ISO', 'FocalLength', 'FocalLengthIn35mmFormat', 'DateTimeOriginal', 'Model', 'LensModel'];

const manifest = JSON.parse(await fs.readFile(MANIFEST, 'utf8'));
const ids = new Set(manifest.series.flatMap((s) => s.photos.map((p) => p.id)));

let rows;
const jsonArg = process.argv.indexOf('--json');
if (jsonArg > -1) {
  rows = JSON.parse(await fs.readFile(process.argv[jsonArg + 1], 'utf8'));
} else {
  const config = JSON.parse(await fs.readFile(path.join(ROOT, 'photos.sources.json'), 'utf8'));
  const folders = config.series.flatMap((s) => s.folders ?? (s.folder ? [s.folder] : []));
  const args = ['-json', '-n', '-r', '-ext', 'jpg', '-ext', 'jpeg', ...TAGS.map((t) => `-${t}`), ...folders];
  rows = JSON.parse(execFileSync('exiftool', args, { maxBuffer: 64 * 1024 * 1024, encoding: 'utf8' }));
}

/** 0.1 → "1/10", 0.4 → "1/2.5", 2 → '2"' – so wie Kameras es anzeigen */
function shutter(t) {
  if (!t) return null;
  if (t >= 1) return `${Math.round(t * 10) / 10}"`;
  const d = 1 / t;
  return `1/${d >= 10 ? Math.round(d) : Math.round(d * 10) / 10}`;
}

let previous = {};
try { previous = JSON.parse(await fs.readFile(OUT, 'utf8')); } catch {}

const out = { ...previous };
for (const r of rows) {
  const id = path.basename(r.SourceFile, path.extname(r.SourceFile)).toLowerCase();
  if (!ids.has(id) || !r.ExposureTime) continue;
  const date = typeof r.DateTimeOriginal === 'string'
    ? r.DateTimeOriginal.replace(/^(\d{4}):(\d{2}):(\d{2}) /, '$1-$2-$3T')
    : null;
  out[id] = {
    camera: r.Model ?? null,
    lens: r.LensModel ?? null,
    shutter: shutter(r.ExposureTime),
    aperture: r.FNumber ? Math.round(r.FNumber * 10) / 10 : null,
    iso: r.ISO ?? null,
    focal: Math.round(r.FocalLengthIn35mmFormat || r.FocalLength) || null,
    date,
  };
}

const sorted = Object.fromEntries(Object.entries(out).sort(([a], [b]) => a.localeCompare(b)));
await fs.writeFile(OUT, JSON.stringify(sorted, null, 1) + '\n');
console.log(`Kameradaten für ${Object.keys(sorted).length} von ${ids.size} Fotos → ${path.relative(ROOT, OUT)}`);
