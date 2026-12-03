/**
 * Farbtemperatur (Kelvin) → Farbe, für den Weißabgleich der Farbkapitel.
 * Näherung nach Tanner Helland (gut zwischen 1000 und 40000 K).
 */
export function kelvinToRgb(kelvin: number): [number, number, number] {
  const t = kelvin / 100;
  let r: number, g: number, b: number;
  if (t <= 66) {
    r = 255;
    g = 99.4708025861 * Math.log(t) - 161.1195681661;
    b = t <= 19 ? 0 : 138.5177312231 * Math.log(t - 10) - 305.0447927307;
  } else {
    r = 329.698727446 * Math.pow(t - 60, -0.1332047592);
    g = 288.1221695283 * Math.pow(t - 60, -0.0755148492);
    b = 255;
  }
  const c = (v: number) => Math.round(Math.min(255, Math.max(0, v)));
  return [c(r), c(g), c(b)];
}

export const kelvinToCss = (k: number) => `rgb(${kelvinToRgb(k).join(', ')})`;

/**
 * Farbstich, den ein Foto in diesem Licht ohne Weißabgleich hätte –
 * bewusst übertrieben (weiter weg von neutralen 6500 K), damit er sichtbar ist.
 */
export const castColor = (k: number) => kelvinToCss(Math.min(20000, Math.max(1200, 6500 + (k - 6500) * 1.8)));

/** Bereich der Weißabgleich-Skala */
export const K_MIN = 2000;
export const K_MAX = 10000;

/** Position auf der Skala 0..1 – in Mired gleichmäßig, so wie das Auge es wahrnimmt */
export function kelvinPosition(k: number): number {
  const m = (x: number) => 1e6 / x;
  return (m(K_MIN) - m(k)) / (m(K_MIN) - m(K_MAX));
}

/** Farbverlauf der Skala von warm nach kalt */
export const KELVIN_GRADIENT = (() => {
  const stops: string[] = [];
  for (let i = 0; i <= 10; i++) {
    const pos = i / 10;
    // Position → Kelvin (Umkehrung von kelvinPosition)
    const mired = 1e6 / K_MIN - pos * (1e6 / K_MIN - 1e6 / K_MAX);
    stops.push(`${kelvinToCss(1e6 / mired)} ${pos * 100}%`);
  }
  return `linear-gradient(to right, ${stops.join(', ')})`;
})();
