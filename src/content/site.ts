/**
 * TEXTE DER WEBSITE
 * ------------------------------------------------------------------
 * Alle Texte, die du ändern willst, stehen hier an einem Ort.
 */
export const site = {
  name: 'noan attila',
  url: process.env.NEXT_PUBLIC_SITE_URL ?? 'https://noanattila.com/',
  email: 'noanatt05@gmail.com',
  instagram: 'https://www.instagram.com/noan.attila/',

  description:
    'Fotografie von noan attila. Nächte in New York, ein Roadtrip quer durch die USA und Fußball am Wochenende.',

  /** Großer Text im Hero (3D-Szene) */
  heroKicker: 'Fotografie',
  heroHint: 'Scrollen',
  /** Bildunterschrift, wenn die Fotos am Ende des Heros zur Farbwand werden */
  heroWallCaption: 'sortiert nach Farbe.',

  /**
   * SUCHER (Einstieg der Startseite): Besucher schauen durch deine Kamera.
   * {n} wird durch die Zahl der noch nicht gesehenen Fotos ersetzt.
   */
  viewfinder: {
    kicker: 'Fotografie · Hard, Vorarlberg',
    hint: 'Klick, um auszulösen.',
    hintTouch: 'Tippen, um auszulösen.',
    hintFree: 'Zielen, kurz still halten, klicken.',
    hintFreeTouch: 'Tippen, wo es scharf sein soll.',
    hintMore: 'Noch {n} Bilder. Scroll weiter.',
    rollEmpty: 'Kamerarolle leer',
    shutterLabel: 'Auslösen',
  },

  /** Text, der sich beim Scrollen Wort für Wort aufhellt */
  statement:
    'Hi, ich bin noan attila. Ich erzähle Geschichten durch meine Bilder und halte Momente fest, die länger als eine Sekunde bleiben sollen.',

  /** Kopfzeilen der Abschnitte auf der Startseite (im Stil der Kamera-Anzeigen) */
  sections: {
    intro: 'Intro',
    introMeta: 'MF · Scrollen stellt scharf',
    spectrum: 'Spektrum',
    chapters: 'Kapitel',
    series: 'Serien',
    seriesMeta: 'Wiedergabe · Ordner',
    quote: 'Blende',
    contact: 'Kontakt',
  },

  /** Überschrift über dem Farbspektrum aller Fotos */
  spectrumTitle: 'Alle Fotos, nach Farbe sortiert.',

  /**
   * FARBKAPITEL auf der Startseite (in dieser Reihenfolge).
   *
   * hues = Farbtonbereiche auf dem Farbkreis in Grad (0 = Rot, 30 = Orange,
   * 60 = Gelb, 120 = Grün, 210 = Blau, 300 = Magenta). Ein Kapitel ohne `hues`
   * sammelt alle fast farblosen und sehr dunklen Fotos.
   *
   * highlights = die 8 Fotos auf der Startseite, in dieser Reihenfolge:
   *   1 groß (hoch)  2 quadratisch  3 quer  4 hoch
   *   5 klein (hoch)  6 quer  7 quadratisch  8 hoch
   * Fotos in `highlights` gehören immer zu diesem Kapitel, auch wenn ihre
   * Farbe eigentlich woanders hinpassen würde.
   *
   * kelvin + wb = Weißabgleich des Kapitels: Farbtemperatur des Lichts und der
   * Name der Kameravoreinstellung. Erscheint als Anzeige am Rand beim Scrollen.
   */
  chapters: [
    {
      slug: 'schatten',
      title: 'Schatten',
      kelvin: 7000,
      wb: 'Schatten',
      text: 'Wenig Farbe, viel Licht und Dunkel. Silhouetten, Linien und die Stunden, in denen die Stadt leiser wird.',
      highlights: [
        'p1046384', 'p1046508', 'p1045727', 'p1046263',
        '_a670363', 'p1046493', 'p1046479', '_a670195',
      ],
    },
    {
      slug: 'blaue-stunde',
      title: 'Blaue Stunde',
      kelvin: 9500,
      wb: 'Farbtemp.',
      text: 'Kurz nach Sonnenuntergang, wenn der Himmel noch leuchtet und die Fenster schon an sind.',
      hues: [[165, 270]],
      highlights: [
        '_a670156', 'p1045834', 'p1046564', '_a670198',
        '_a670138', '_a670186', 'p1046020', '_a670162',
      ],
    },
    {
      slug: 'rasengruen',
      title: 'Rasengrün',
      kelvin: 5500,
      wb: 'Tageslicht',
      text: 'Fußballplätze im Herbst, Laub und Sumpfwasser. Grün in allen Tönen, dazwischen ein Spiel.',
      hues: [[62, 165]],
      highlights: [
        '_a671060', '_a671096', '_a670627', '_a670677',
        '_a671065', '_a671228', '_a671243', '_a670928',
      ],
    },
    {
      slug: 'signalrot',
      title: 'Signalrot',
      kelvin: 4000,
      wb: 'Leuchtstoff',
      text: 'Ampeln, Neon und Leuchtreklame. Rot, das sich aus der Nacht schneidet.',
      hues: [[270, 360], [0, 18]],
      highlights: [
        '_a670322', 'p1045880', 'p1046457', '_a670283',
        '_a670285', '_a670317', 'p1045985', '_a670229',
      ],
    },
    {
      slug: 'natriumlicht',
      title: 'Natriumlicht',
      kelvin: 2200,
      wb: 'Kunstlicht',
      text: 'Straßenlaternen, Abendsonne, Wüstenstaub. Warmes Licht, in dem alles weicher wird.',
      hues: [[18, 62]],
      highlights: [
        '_a670215', 'p1045650', 'p1046029', '_a670260',
        '_a670247', 'p1045769', '_a670478', '_a670151',
      ],
    },
  ] as {
    slug: string; title: string; text: string; kelvin: number; wb: string;
    hues?: [number, number][]; highlights?: string[];
  }[],

  /** Zitat über dem Vollbild-Foto */
  quote: 'Das beste Bild ist das, das man noch nicht gemacht hat.',

  /** Kurze Texte zu den Serien (Schlüssel = Ordnername aus photos.sources.json) */
  seriesIntro: {
    'new-york':
      'Licht, das nicht schläft. Straßenschluchten, Spiegelungen und die Stunden, in denen die Stadt leiser wird.',
    'usa-roadtrip':
      'Tausende Kilometer Asphalt. Weite, Wüste und die kleinen Orte dazwischen.',
    'hard-juniors':
      'Fußball am Wochenende. Zwei Spiele der Hard Juniors, gegen Lochau und gegen Schwarzach.',
  } as Record<string, string>,

  /** Kontaktbereich am Ende der Startseite */
  contactTitle: 'Für Aufträge, Kooperationen und Projekte.',

  /** Kontaktbereich, wenn Besucher oben im Sucher ausgelöst haben. {n} = Anzahl */
  contactRoll: {
    kicker: 'Kamerarolle',
    one: 'Du hast ein Bild gemacht.',
    many: 'Du hast {n} Bilder gemacht.',
    invite: 'Lass uns zusammen echte machen. Für Aufträge, Kooperationen und Projekte.',
    empty: '↑ Ganz oben kannst du durch meine Kamera schauen und selbst auslösen.',
  },

  /**
   * Bildbeschreibungen (Alternativtext) für Screenreader und Google stehen in
   * src/content/photos.alt.json. Hier kannst du einzelne überschreiben, z. B.
   *   p1045985: 'Kreuzung vor dem Madison Square Garden im Schnee',
   */
  photoAlt: {} as Record<string, string>,

  /** About-Seite: jeder Eintrag ist ein Absatz */
  about: [
    'Ich bin noan attila, Fotograf. Mit meiner Kamera suche ich nach Augenblicken, die sich zwischen dem Offensichtlichen und dem Übersehenen verbergen: Licht, Bewegung, Stille und Blicke, die länger als einen Herzschlag bleiben.',
    'Fotografie ist für mich keine laute Inszenierung, sondern eine Art, näher hinzusehen. Ich arbeite reduziert, aufmerksam und mit Gespür für Momente, die nicht wiederholbar sind.',
  ],

  /**
   * DATENPORTRÄT auf der About-Seite: berechnet aus den Kameradaten aller Fotos.
   * {n} = Zahl der Fotos mit Kameradaten. Die Sätze unter `notes` sind
   * persönliche Kommentare zu jeder Skala – gern umschreiben.
   */
  aboutData: {
    kicker: 'Datenporträt · {n} Aufnahmen mit Kameradaten',
    title: 'Was meine Kamera über mich weiß.',
    intro:
      'Jedes Foto speichert, wie es entstanden ist. Hier liegen alle übereinander: Jeder Punkt ist ein Foto, in seiner eigenen Farbe.',
    stats: { photos: 'Fotos', series: 'Serien', cameras: 'Kameras', days: 'Aufnahmetage' },
    gear: 'Ausrüstung',
    shots: 'Aufnahmen',
    labels: { focal: 'Brennweite (mm)', aperture: 'Blende', shutter: 'Verschlusszeit', iso: 'ISO' },
    notes: {
      focal: 'Lieber nah ran als alles drauf: meistens ganz rangezoomt. Auf Kleinbild umgerechnet.',
      aperture: 'Fast immer offene Blende. Das Motiv scharf, der Rest darf verschwimmen.',
      shutter: 'Meist schnell genug, dass nichts verwischt. Nachts auch mal 1/10 s.',
      iso: 'Zwei Welten: ISO 100 im Tageslicht, ISO 3200 in der New Yorker Nacht.',
    },
    mode: 'am häufigsten',
    colors: 'Alle {n} Fotos, nach Farbe sortiert',
  },
};
