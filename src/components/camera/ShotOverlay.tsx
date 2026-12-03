/**
 * Kameradaten über einem Foto, sichtbar beim Darüberfahren (nur mit Maus):
 * Autofokus-Ecken stellen scharf (weiß → grün), dazu Dateiname, Kamera,
 * Datum und Belichtung – wie auf dem Kameradisplay.
 *
 * Das Elternelement braucht position: relative (oder absolute).
 */
import type { Photo } from '@/content/photos';
import { cameraName, exposureParts, fileName, formatShotDate } from '@/lib/camera';
import styles from './ShotOverlay.module.css';

export default function ShotOverlay({ photo, compact = false }: { photo: Photo; compact?: boolean }) {
  const exposure = exposureParts(photo);
  const camera = cameraName(photo.exif?.camera);
  const date = formatShotDate(photo.exif?.date);
  return (
    <span className={`${styles.overlay} ${compact ? styles.compact : ''}`} aria-hidden="true">
      <span className={`af-corners ${styles.af}`} />
      <span className={`hud ${styles.readout}`}>
        <span className={styles.row}>
          <span>{fileName(photo)}</span>
          {!compact && <span>{[camera, date].filter(Boolean).join(' · ')}</span>}
        </span>
        <span className={styles.row}>
          {exposure.length
            ? exposure.slice(0, compact ? 3 : 4).map((x) => <span key={x}>{x}</span>)
            : <span>{compact ? '' : 'Keine Kameradaten'}</span>}
        </span>
      </span>
    </span>
  );
}
