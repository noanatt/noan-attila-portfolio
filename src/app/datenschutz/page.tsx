import type { Metadata } from 'next';
import { site } from '@/content/site';
import styles from '@/components/TextPage.module.css';

export const metadata: Metadata = { title: 'Datenschutz', robots: { index: false }, alternates: { canonical: '/datenschutz/' } };

export default function Datenschutz() {
  return (
    <article className={styles.page} data-ambient="#e9e7e2" data-ambient-fg="#0d0d0d">
      <h1 className={styles.title}>Datenschutz</h1>
      <div className={styles.body}>
        <h2>Verantwortlicher</h2>
        <p>
          {site.name}<br />
          E-Mail: <a href={`mailto:${site.email}`}>{site.email}</a>
        </p>

        <h2>Erhebung personenbezogener Daten</h2>
        <p>
          Diese Website setzt selbst keine Cookies und verwendet keine Analyse- oder Trackingtools.
          Nur bei einer Sicherheitsprüfung durch Cloudflare kann ein technisch notwendiges Cookie
          gesetzt werden.
          Schriften und Bilder werden direkt von dieser Website geladen, nicht von Drittanbietern.
        </p>

        <h2>Hosting und Server-Logfiles</h2>
        <p>
          Diese Website wird bei Cloudflare (Cloudflare, Inc., USA) gehostet und über dessen
          Netzwerk ausgeliefert. Beim Aufruf verarbeitet Cloudflare technische Zugriffsdaten, zum
          Beispiel IP-Adresse, Browsertyp sowie Datum und Uhrzeit des Zugriffs. Das dient der
          sicheren und schnellen Bereitstellung der Website und dem Schutz vor Angriffen
          (Art. 6 Abs. 1 lit. f DSGVO). Dabei können Daten in die USA übertragen werden. Weitere
          Informationen:{' '}
          <a href="https://www.cloudflare.com/privacypolicy/" target="_blank" rel="noopener noreferrer">
            Datenschutzerklärung von Cloudflare
          </a>.
        </p>

        <h2>Kontakt per E-Mail</h2>
        <p>
          Wenn du mir eine E-Mail schreibst, verarbeite ich deine Angaben nur, um deine Anfrage
          zu beantworten.
        </p>

        <h2>Externe Links</h2>
        <p>
          Diese Website enthält Links zu externen Angeboten wie Instagram. Für deren Inhalte und
          Datenverarbeitung sind die jeweiligen Anbieter verantwortlich.
        </p>

        <h2>Deine Rechte</h2>
        <p>
          Du hast das Recht auf Auskunft, Berichtigung, Löschung und Einschränkung der
          Verarbeitung deiner personenbezogenen Daten. Schreib dazu einfach eine E-Mail an{' '}
          <a href={`mailto:${site.email}`}>{site.email}</a>.
        </p>

        <p>Stand: Dezember 2026</p>
      </div>
    </article>
  );
}
