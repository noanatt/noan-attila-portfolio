# noan attila – Portfolio

Foto-Portfolio mit Next.js (React), GSAP-Scrollanimationen, weichem Scrollen (Lenis)
und einer 3D-Szene (Three.js / React Three Fiber). Die Seite wird als rein statische
Website exportiert und läuft bei Cloudflare (Workers mit Static Assets).
Der Code liegt auf GitHub.

**Live:** https://noanattila.com

## Lokal starten

Voraussetzung: [Node.js](https://nodejs.org) (Version 22.19 oder neuer).

```bash
npm install      # einmalig
npm run dev      # Entwicklungsserver → http://localhost:3000
```

Fertige Seite bauen (landet im Ordner `out/`):

```bash
npm run build
```

Fertige Seite so ansehen, wie Cloudflare sie ausliefert (mit Weiterleitungen,
404-Seite und Cache-Headern):

```bash
npm run preview:cloudflare   # → http://localhost:8787
```

## Fotos hinzufügen oder ändern

1. Trage deine Foto-Ordner in `photos.sources.json` ein. Jede Serie bekommt einen
   `slug` (für die Adresse, z. B. `/serien/new-york`), einen Titel und einen oder mehrere Ordner.
   Diese Datei bleibt nur auf deinem Computer (sie steht in `.gitignore`).
2. Führe den Import aus:

   ```bash
   npm run photos
   ```

   Das Skript
   - erzeugt Web-Versionen (480, 900 und 2200 px) in `public/photos/`,
   - **hellt zu dunkle Fotos automatisch auf** (Schatten und Mitteltöne werden
     angehoben, Schwarz bleibt Schwarz; Stärke über `BRIGHTEN` im Skript, einzelne
     Fotos ausnehmen mit `"noBrighten": ["p1046479"]` bei der Serie in `photos.sources.json`),
   - berechnet pro Foto eine **Farbpalette** (5 Farben + Schlüsselfarbe),
   - entfernt EXIF-Daten wie GPS-Standorte,
   - schreibt die Bildliste `src/content/photos.generated.json`.

   Neue Fotos werden ergänzt, bereits verarbeitete übersprungen.
   Mit `npm run photos -- --force` wird alles neu erzeugt.

### Kameradaten für den Sucher

Der Einstieg der Startseite ist ein Kamerasucher: Besucher stellen scharf, lösen aus
und sehen dabei die echten Werte, mit denen du das Foto gemacht hast (Kamera,
Belichtungszeit, Blende, ISO, Brennweite, Aufnahmezeit). Diese Daten liest

```bash
npm run exif
```

aus deinen Originalen (Ordner aus `photos.sources.json`, benötigt `exiftool`,
macOS: `brew install exiftool`) und schreibt sie nach `src/content/photos.exif.json`.
GPS-Daten werden nicht übernommen. Im Sucher erscheinen nur Fotos mit Kameradaten.

Die Fotos landen automatisch in den Serienseiten, im Farbspektrum, auf der Seite
`/farben` und in den **Farbkapiteln** der Startseite.

### Farbkapitel

Die Kapitel (Schatten, Blaue Stunde, Signalrot, Natriumlicht) stehen in
`src/content/site.ts` unter `chapters`: Name, Text und Farbtonbereich in Grad
auf dem Farbkreis. Jedes Foto landet im Kapitel, dessen Bereich seine
Schlüsselfarbe trifft. Mit `highlights: ['p1045650', …]` legst du fest, welche
Fotos ein Kapitel auf der Startseite zeigt (sonst automatisch die farbkräftigsten).

### Auswahl in `src/content/photos.ts`

Unter `featured`: Fotos in der 3D-Szene (Standard: 36 über das ganze Spektrum
verteilt), Foto hinter dem Zitat, Titelbilder der Serien, Vorschaubild für Social Media.
Die ID ist der Dateiname in Kleinbuchstaben ohne Endung (`P1045650.jpg` → `p1045650`).

## Texte ändern

Alle Texte (Einleitung, Zitat, Serienbeschreibungen, About, E-Mail, Instagram)
stehen in `src/content/site.ts`. Impressum und Datenschutz liegen in
`src/app/impressum/page.tsx` und `src/app/datenschutz/page.tsx`.

**Wichtig:** Im Impressum stehen noch Platzhalter für deine Anschrift.

## Aufbau

| Bereich | Datei |
| --- | --- |
| Reihenfolge der Abschnitte auf der Startseite | `src/app/page.tsx` |
| 3D-Szene des alten Einstiegs (Spirale, Farbwand) | `src/components/home/HeroScene.tsx` |
| Sucher (Einstieg: Fokus, Auslöser, Kamerarolle) | `src/components/home/Viewfinder.tsx` |
| Objektiv-Shader (Bokeh, Fokus-Peaking, Korn) | `src/lib/viewfinder-gl.ts` |
| Alter Einstieg mit Namen (derzeit nicht eingebunden) | `src/components/home/Hero.tsx` |
| Intro als manueller Fokus (Scrollen stellt scharf, MF-Skala) | `src/components/home/Statement.tsx` |
| Farbspektrum aller Fotos mit Farbton-Achse und Kamera-Anzeige | `src/components/home/Spectrum.tsx` |
| Farbkapitel (Kapitel-Anzeige, Weißabgleich, Kameradaten beim Darüberfahren) | `src/components/home/ColorChapter.tsx` |
| Serien als Wiedergabe-Ordner (Schnelldurchlauf beim Darüberfahren) | `src/components/home/SeriesCovers.tsx` |
| Zitat hinter einer sich öffnenden Blende (F16 → F1.4) | `src/components/home/QuoteReveal.tsx` |
| Hintergrundfarbe, die beim Scrollen wechselt | `src/components/Ambient.tsx` |
| Serienseiten (Sortierung nach Farbe) | `src/app/serien/[slug]/page.tsx`, `src/components/SeriesGallery.tsx` |
| Seite „Farben“ | `src/app/farben/page.tsx` |
| Lightbox als Wiedergabe-Modus (Kameradaten, Histogramm, Taste I) | `src/components/Lightbox.tsx`, `src/components/Histogram.tsx` |
| Weißabgleich-Anzeige der Farbkapitel (Kelvin pro Kapitel in `site.ts`) | `src/components/home/WhiteBalance.tsx`, `src/lib/kelvin.ts` |
| Kameradaten + Autofokus beim Darüberfahren (Serienseiten) | `src/components/PhotoGrid.tsx`, `src/components/camera/ShotOverlay.tsx` |
| Seitenübergang als Kameraverschluss (Lamellen) | `src/components/PageTransition.tsx` |
| Datenporträt auf der About-Seite (Texte in `site.ts` → `aboutData`) | `src/components/about/CameraData.tsx`, `src/lib/camera-stats.ts` |
| Kopfzeile (blendet beim Runterscrollen aus) und Menü fürs Handy | `src/components/Header.tsx` |
| Bildbeschreibungen (Alt-Texte) aller Fotos | `src/content/photos.alt.json` (einzelne überschreiben: `src/content/site.ts` → `photoAlt`) |
| Kamera-Bausteine: Abschnitts-Anzeige (`01 Intro ──`) und Autofokus-Overlay | `src/components/camera/SectionHud.tsx`, `src/components/camera/ShotOverlay.tsx` |
| Abschnittsnamen der Startseite | `src/content/site.ts` → `sections` |
| Kontakt mit den Aufnahmen der Besucher (Abzüge) | `src/components/home/Contact.tsx`, `src/lib/camera-roll.ts` |
| Farbberechnung (Hintergrundtöne) | `src/lib/color.ts` |
| Farben, Schrift, Abstände, Formen | `src/app/globals.css` (Variablen ganz oben) |

Wer im Betriebssystem „Bewegung reduzieren“ eingestellt hat, bekommt eine ruhige
Version ohne Kamerafahrt, Parallax und weiches Scrollen.

## Veröffentlichen

Die Seite liegt unter **https://noanattila.com** (www.noanattila.com leitet automatisch dorthin weiter).

**So läuft der Deploy:** Jeder Push auf `main` startet einen Build bei Cloudflare
(Workers Builds). Cloudflare baut die Seite mit `npm run build` und veröffentlicht den
Ordner `out/` mit `npx wrangler deploy`. Den Fortschritt siehst du im
Cloudflare-Dashboard beim Worker `noan-attila-portfolio` unter *Deployments*.

- Einstellungen für Cloudflare: `wrangler.jsonc`. Es gibt kein Worker-Skript,
  die Seite ist rein statisch.
- Cache-Header: `public/_headers`. HSTS ist direkt in Cloudflare eingestellt.
- Node-Version für den Build: `.node-version`.
- Domain und DNS werden direkt in Cloudflare verwaltet, nicht im Projekt.
- Basis-URL für Metadaten, Sitemap und robots.txt: `url` in `src/content/site.ts`.

### Rückweg über GitHub Pages

Der Workflow `.github/workflows/deploy.yml` startet nicht mehr automatisch. Im Notfall
lässt er sich unter *Actions → Deploy → Run workflow* von Hand starten und veröffentlicht
die Seite auf GitHub Pages. Nach dem Domainwechsel muss dafür auch die Domain in Cloudflare
wieder auf GitHub Pages zeigen. Die Datenschutzerklärung nennt Cloudflare als Hoster: Soll
die Seite länger über GitHub Pages laufen, muss dieser Text angepasst werden.

### Neue Fotos online stellen

1. Fotos in einen Ordner legen, der in `photos.sources.json` eingetragen ist
   (oder dort eine neue Serie ergänzen).
2. `npm run photos` ausführen. Web-Versionen und Farbdaten werden erzeugt.
3. Optional: in `src/content/site.ts` Kapitel-Highlights oder Serientexte anpassen,
   in `src/content/photos.ts` die Titelbilder (`featured`).
4. Lokal prüfen mit `npm run dev` (http://localhost:3000).
5. Veröffentlichen:

   ```bash
   git add .
   git commit -m "Neue Fotos"
   git push
   ```

   Cloudflare baut und veröffentlicht die Seite danach automatisch.
