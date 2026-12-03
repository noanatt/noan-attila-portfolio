'use client';
/**
 * RGB-Histogramm wie auf dem Kameradisplay: berechnet aus dem echten Foto
 * (kleine Version, im Browser), die drei Kanäle überlagert – wo sie sich
 * decken, wird es weiß.
 */
import { useEffect, useRef } from 'react';
import { photoSrc, type Photo } from '@/content/photos';

const BINS = 64;
type Hist = { r: Float32Array; g: Float32Array; b: Float32Array };
const cache = new Map<string, Promise<Hist>>();

function compute(photo: Photo): Promise<Hist> {
  const hit = cache.get(photo.id);
  if (hit) return hit;
  const job = new Promise<Hist>((resolve, reject) => {
    const img = new Image();
    img.decoding = 'async';
    img.onload = () => {
      const w = 160;
      const h = Math.max(1, Math.round((img.height / img.width) * w));
      const c = document.createElement('canvas');
      c.width = w;
      c.height = h;
      const ctx = c.getContext('2d', { willReadFrequently: true });
      if (!ctx) return reject(new Error('2d'));
      ctx.drawImage(img, 0, 0, w, h);
      const { data } = ctx.getImageData(0, 0, w, h);
      const r = new Float32Array(BINS), g = new Float32Array(BINS), b = new Float32Array(BINS);
      for (let i = 0; i < data.length; i += 4) {
        r[data[i] >> 2]++;
        g[data[i + 1] >> 2]++;
        b[data[i + 2] >> 2]++;
      }
      // Wurzel-Skalierung: wie bei Kameras bleiben auch kleine Werte sichtbar
      let max = 0;
      for (const ch of [r, g, b]) for (let i = 0; i < BINS; i++) { ch[i] = Math.sqrt(ch[i]); max = Math.max(max, ch[i]); }
      for (const ch of [r, g, b]) for (let i = 0; i < BINS; i++) ch[i] /= max || 1;
      resolve({ r, g, b });
    };
    img.onerror = reject;
    img.src = photoSrc(photo, 'xs');
  });
  cache.set(photo.id, job);
  return job;
}

export default function Histogram({ photo, className = '' }: { photo: Photo; className?: string }) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    let cancelled = false;
    compute(photo).then((hist) => {
      const c = ref.current;
      if (cancelled || !c) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const W = c.clientWidth, H = c.clientHeight;
      c.width = Math.round(W * dpr);
      c.height = Math.round(H * dpr);
      const ctx = c.getContext('2d')!;
      ctx.scale(dpr, dpr);
      ctx.clearRect(0, 0, W, H);
      ctx.globalCompositeOperation = 'lighter';
      const channels: [Float32Array, string][] = [
        [hist.r, 'rgba(255, 60, 60, 0.85)'],
        [hist.g, 'rgba(60, 255, 90, 0.85)'],
        [hist.b, 'rgba(70, 120, 255, 0.9)'],
      ];
      for (const [ch, color] of channels) {
        ctx.beginPath();
        ctx.moveTo(0, H);
        for (let i = 0; i < BINS; i++) ctx.lineTo((i / (BINS - 1)) * W, H - ch[i] * (H - 2));
        ctx.lineTo(W, H);
        ctx.closePath();
        ctx.fillStyle = color;
        ctx.fill();
      }
    }).catch(() => {});
    return () => { cancelled = true; };
  }, [photo]);

  return <canvas ref={ref} className={className} aria-hidden="true" />;
}
