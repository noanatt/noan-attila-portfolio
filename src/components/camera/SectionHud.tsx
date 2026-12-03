/**
 * Kopfzeile eines Abschnitts im Stil der Kamera-Anzeigen:
 *   [02] SPEKTRUM ───────────────── 203 BILDER
 */
import styles from './SectionHud.module.css';

type Props = { index: string; label: string; meta?: React.ReactNode; className?: string };

export default function SectionHud({ index, label, meta, className = '' }: Props) {
  return (
    <div className={`hud ${styles.hud} ${className}`}>
      <span className="hud-box">{index}</span>
      <span>{label}</span>
      <span className={styles.rule} aria-hidden="true" />
      {meta && <span className={styles.meta}>{meta}</span>}
    </div>
  );
}
