// All participant-facing German texts.
// Study texts (consent, introduction, NASA-TLX, debriefing, questionnaire
// wording) are supplied by Thomas and must not be invented. Placeholders are
// marked TODO(Thomas). Texts quoted from SPEC.md are used as written there.
// No text may hint at which minimap position is expected to perform better.

import { STUDY_DISCORD, COUNTDOWN_S } from './config.js';

// "im Bild unten {rechts|links}" in the block hints (Thomas, 17.11.).
const POSITION_SIDES = Object.freeze({ R: 'rechts', L: 'links' });

const STUDY_TITLE = 'EIS-Studie';

// Date until which participants are asked not to talk about the study goal (end screen).
const SECRECY_UNTIL = '26.01.2027';

export const TEXTS = Object.freeze({
  pageTitle: 'Studie',
  next: 'Weiter',

  // Riot Games notice (policy "Legal Jibber Jabber"), shown in the footer of every
  // page (SPEC §2, 22.11.). No Riot logos or other Riot marks anywhere in the app.
  // English original word for word, the German version is shown below it.
  riotNotice: `${STUDY_TITLE} was created under Riot Games' "Legal Jibber Jabber" policy using assets owned by Riot Games. Riot Games does not endorse or sponsor this project.`,
  riotNoticeDe: `${STUDY_TITLE} wurde im Rahmen von Riot Games' "Legal Jibber Jabber"-Richtlinie mit Assets von Riot Games erstellt. Riot Games unterstützt oder sponsert dieses Projekt nicht.`,

  // --- Start-up and error messages (operational, not study content) ---
  errorTitle: 'Die Studie kann nicht gestartet werden',
  errorStoppedTitle: 'Die Studie wurde beendet',
  errorIdMissing: 'In der Adresse fehlt die Teilnehmer-ID (Beispiel: …/index.html#id=17).',
  errorIdInvalid: 'Die Teilnehmer-ID in der Adresse ist ungültig. Erlaubt sind 1 bis 99 und 900 bis 999.',
  errorBrowser: 'Bitte Chrome oder Edge benutzen.',
  // Requirements text from Thomas (17.11.): touch warning and too-small error.
  screenRequirements: 'Für diese Studie brauchen Sie einen Computer mit Tastatur und einem Bildschirm ab 1280 x 720 Pixeln. Bitte benutzen Sie Chrome oder Edge.',
  measuredSize: (w, h) => `Gemessen: ${w} x ${h} Pixel.`,
  errorClipsLoad: 'Die Clip-Tabelle (clips/clips.csv) konnte nicht geladen werden.',
  errorClipsInvalid: 'Die Clip-Tabelle (clips/clips.csv) ist fehlerhaft:',
  errorLoadFailed: 'Ein Clip konnte nicht geladen werden.',
  errorClipFailed: 'Ein Clip konnte nicht abgespielt werden.',
  // Thomas, 17.11. The button it names is downloadFilesFirst on error screens.
  errorContact: (email, discord) => `Es ist ein Fehler aufgetreten. Ihre bisherigen Antworten sind gespeichert. Sichern Sie sie über „Datei herunterladen“ oder „Ergebnis kopieren“ und schicken Sie sie per Discord an ${discord} oder per E-Mail an ${email}, mit Ihrer Teilnehmer-ID und einer kurzen Beschreibung des Problems.`,
  // The file:// message lives in the inline script of index.html (modules
  // cannot load under file://, so this file is not available there).

  // --- 1. Consent ---
  // Template of the course (participant-id: true). Consent by an unchecked
  // checkbox in the app; "Weiter" only after ticking it (decision 17.11.).
  consentTitle: 'Einverständniserklärung',
  // Word for word from Thomas (template of the course). "##"/"###" lines are
  // headings, "- " and "1. " lines are list items (src/ui/markup.js).
  // Changing this text means bumping CONSENT_VERSION in src/config.js.
  // v3 (23.11.): vision aid, colour vision, handedness, voluntary, explicitly covered
  // (list item in "Erhobene Daten", the paragraph below it, the end of consentCheckbox).
  // Wording compared with the Aufklärungsbogen (Thomas, 23.11.).
  consentText:`## Aufklärungsbogen

Wir möchten Sie bitten, die nachfolgenden Erläuterungen zum Inhalt der Studie zu lesen und unten Ihr Einverständnis zu erklären, sofern Sie damit einverstanden sind.

### Gegenstand der Studie

Wir untersuchen, wie gut Spielende Informationen auf der Minimap von League of Legends wahrnehmen, während sie nebenbei eine zweite Aufgabe lösen. Sie sehen dazu kurze Spielszenen und lösen zwei Aufgaben: Sie reagieren darauf, dass ein gegnerisches Champion-Icon (roter Ring) im Sichtkreis eines Ihrer Wards auf der Minimap erscheint, und zählen einen Teil der Spielfiguren im Bild. Die Studie ist Teil der Lehrveranstaltung „Evaluation Interaktiver Systeme“ an der Technischen Hochschule Mittelhessen.

### Ablauf der Studie

1. Kurzer Fragebogen zu Ihrer Person (Altersgruppe, Geschlecht, Spielerfahrung, Rang, Rolle, gewohnte Minimap-Position, Angaben zu Ihrem Monitor, Sicht, Farbsehschwäche, Händigkeit)
2. Einführung in die Aufgabe und zu Beginn zwei Übungsclips
3. Zwei Abschnitte mit je sechs Clips (Bedingungen A und B, in wechselnder Reihenfolge); vor jedem Clip läuft ein kurzer Countdown, in dem das erste Bild des Clips zu sehen ist
4. Nach jedem Abschnitt ein kurzer Fragebogen (NASA-TLX)
5. Abschließende Fragen zu Ihren Eindrücken

### Dauer und Aufwandsentschädigung

Die Teilnahme an der Studie wird voraussichtlich 20 Minuten in Anspruch nehmen. Eine Aufwandsentschädigung erhalten die Teilnehmenden nicht. Die Teilnahme ist nur ab 18 Jahren möglich.

### Möglicher Nutzen der Studie

Die Ergebnisse helfen zu verstehen, wie die Anordnung von Oberflächenelementen die Wahrnehmung von Informationen in Echtzeitspielen beeinflusst.

### Mit der Teilnahme verbundene Erfahrungen/Risiken

Die Teilnehmenden werden keinem Risiko ausgesetzt, das über die Risiken des alltäglichen Lebens hinausgeht.

## Erklärung zum Datenschutz

Die Datenverarbeitung dieser Studie geschieht nach den Bestimmungen der Datenschutz-Grundverordnung (DSGVO) sowie des Hessischen Datenschutz- und Informationsfreiheitsgesetzes (HDSIG). Die Daten werden ausschließlich für die im Aufklärungsbogen beschriebenen Zwecke verwendet.

### Erhobene Daten

Im Rahmen dieser Studie werden folgende Daten erhoben:

- Zeitstempel, Tastendrücke und Reaktionszeiten
- Antworten in Fragebögen (NASA-TLX), gezählte Minions je Clip und die Antworten auf die Abschlussfragen
- Technische Angaben: Browserkennung, Bildschirmgröße, geschätzte Bildwiederholrate

Als personenbezogene Daten werden erhoben:

- Altersgruppe
- Geschlecht
- Rang und Hauptrolle in League of Legends, Spielerfahrung in Jahren, gewohnte Minimap-Position
- Angaben zu Ihrem Monitor (Größe, Bildwiederholrate, Sitzabstand)
- Angaben zu Sicht, Farbsehschwäche und Händigkeit

Die Angaben zu Sicht, Farbsehschwäche und Händigkeit sind freiwillig: Bei jeder dieser Fragen können Sie jederzeit „keine Angabe“ wählen. Ihre Einwilligung umfasst ausdrücklich auch diese Angaben.

Es werden keine Video- oder Tonaufnahmen gemacht.

### Technische Verarbeitung und Übermittlung

Die Studie wird über GitHub Pages bereitgestellt (GitHub Inc., USA). Beim Aufruf der Seite verarbeitet GitHub technisch bedingt Ihre IP-Adresse, wie bei jeder Webseite (siehe Datenschutzerklärung von GitHub). Ihre Antworten werden während der Teilnahme zur Absturzsicherung nur im Speicher Ihres Browsers zwischengespeichert und nicht an einen Server gesendet. Diese Kopie bleibt bestehen, bis Sie am Ende der Studie „lokale Kopie löschen“ wählen oder die Daten Ihres Browsers löschen. Am Ende der Studie wird auf Ihrem Gerät eine Datei erzeugt. Diese senden Sie selbst als Discord-Direktnachricht an die Studienleitung (Discord Inc., USA, siehe Datenschutzerklärung von Discord) oder, wenn Sie das bevorzugen, per E-Mail. Dabei sieht die Studienleitung Ihr Discord-Konto bzw. Ihre Absenderadresse. Mit dem Absenden übermitteln Sie Ihre Daten.

### Vertraulichkeit

Alle im Rahmen dieser Studie erhobenen Daten werden vertraulich behandelt. Ihre Daten werden nicht unter Ihrem Namen, sondern unter einer Teilnehmer-ID (z.B. 17) gespeichert (Pseudonymisierung). Die Zuordnung von Teilnehmer-ID zu Person steht nur in einer Liste der Studienleitung und ergibt sich aus dem Discord-Konto bzw. der E-Mail-Adresse, von der Sie Ihre Datei senden. Veröffentlicht werden, z.B. im Studienbericht, nur anonymisierte und zusammengefasste Ergebnisse, die keinen Rückschluss auf Ihre Person zulassen.

### Aufbewahrung

Die Daten werden ausschließlich lokal auf dem Rechner der Studienleitung gespeichert, nicht in einer Cloud. Die Rohdaten werden spätestens am 31.03.2027 gelöscht. Die Studienleitung sichert die Dateien lokal und entfernt die Unterhaltung bzw. die E-Mails danach aus ihrem Konto. Sie löschen Ihre gesendete Nachricht selbst, weil in Discord-Direktnachrichten jede Person nur ihre eigenen Nachrichten löschen kann. Discord entfernt gelöschte Inhalte nach eigenen Angaben aus seinen Systemen, Sicherungskopien können dort noch einige Wochen bestehen bleiben. Die Liste mit der Zuordnung von Teilnehmer-IDs zu Personen wird getrennt von den anderen Versuchsmaterialien aufbewahrt und am 31.03.2027 vernichtet. Damit ist die Zuordnung nicht mehr möglich.

### Freiwilligkeit & Rechte der Teilnehmenden

Ihre Teilnahme an dieser Untersuchung ist freiwillig und hat keinen Einfluss auf Noten oder Studienleistungen. Es steht Ihnen zu jedem Zeitpunkt dieser Studie frei, Ihre Teilnahme ohne Angabe von Gründen abzubrechen, ohne dass Ihnen daraus Nachteile entstehen. Wenn Sie nicht teilnehmen möchten, schließen Sie einfach diese Seite.

Sie können Ihre Einwilligung jederzeit mit Wirkung für die Zukunft widerrufen (Art. 7 Abs. 3 DSGVO). Sie haben das Recht auf Auskunft über die Sie betreffenden personenbezogenen Daten (Art. 15) sowie auf deren Berichtigung (Art. 16), Löschung (Art. 17), Einschränkung der Verarbeitung (Art. 18) und Datenübertragbarkeit (Art. 20). Bis zum 31.03.2027 können wir Ihre Daten anhand der Teilnehmer-ID löschen, danach ist eine Zuordnung nicht mehr möglich. Schreiben Sie dazu mit Ihrer Teilnehmer-ID per Discord oder E-Mail an die Studienleitung.

### Rechtsgrundlage, Verantwortliche und Beschwerderecht

- Rechtsgrundlage: Ihre Einwilligung (Art. 6 Abs. 1 lit. a DSGVO)
- Für die freiwilligen Angaben zu Sicht und Farbsehschwäche, die als Gesundheitsdaten gelten können: ausdrückliche Einwilligung (Art. 9 Abs. 2 lit. a DSGVO)
- Verantwortliche Stelle: Technische Hochschule Mittelhessen, Wiesenstraße 14, 35390 Gießen
- Datenschutzbeauftragte*r: datenschutz@thm.de
- Beschwerderecht: Der Hessische Beauftragte für Datenschutz und Informationsfreiheit (HBDI), datenschutz.hessen.de

## Kontakt

Bei Fragen, Anregungen oder Beschwerden können Sie sich schriftlich an die Studienleitung wenden.

Thomas Petritchenko, Fachbereich MNI, E-Mail: thomas.petritchenko@mni.thm.de, Discord: ${STUDY_DISCORD}

Betreuung: Prof. Dr. Martin Weigel, Fachbereich MNI`,
  // Flow shown on the start page, outside the scroll window (Thomas, 1.12.). The first two
  // lines used to be the first two paragraphs of the introduction.
  consentFlow: Object.freeze([
    'Dauer etwa 20 Minuten. Teilnahme ab 18 Jahren. Sie brauchen eine Tastatur, der Ton wird nicht benötigt.',
    'Sie sehen kurze Spielszenen aus League of Legends. In der Mitte kämpfen zwei Champions, unten im Bild sehen Sie die Minimap.',
    'Insgesamt schauen Sie 12 kurze Clips, davor zwei Übungsclips. Viel zu lesen gibt es nicht.',
    'Pro Clip drücken Sie die Leertaste, wenn ein gegnerisches Icon auf der Minimap erscheint, und zählen nebenbei Minions.',
    'Nach jedem der zwei Abschnitte beantworten Sie kurz einige Fragen.',
  ]),
  // Phrases shown in bold in the lines above (layout only, 8.12.).
  consentFlowEmphasis: Object.freeze(['etwa 20 Minuten', '12 kurze Clips', 'Leertaste', 'gegnerisches Icon', 'zählen nebenbei Minions']),
  consentScrollLabel: 'Aufklärungstext (scrollbar)',
  // Word for word from Thomas (1.12.).
  consentCheckbox: 'Ich habe die Erläuterungen zur Studie gelesen, bin mindestens 18 Jahre alt und bin damit einverstanden, an der genannten Studie teilzunehmen. Ich erkläre mich einverstanden, dass die im Rahmen der Studie erhobenen Daten wie beschrieben pseudonymisiert gespeichert, zu wissenschaftlichen Zwecken ausgewertet und in anonymisierter Form veröffentlicht werden. Dies umfasst ausdrücklich auch meine freiwilligen Angaben zu Sicht, Farbsehschwäche und Händigkeit sowie die beschriebene technische Verarbeitung (IP-Adresse bei GitHub Pages, Zwischenspeicher im Browser, Übermittlung per Discord oder E-Mail).',
  participantId: (id) => `Teilnehmer-ID: ${id}`,
  consentNoParticipation: 'Wenn Sie nicht teilnehmen möchten, schließen Sie einfach diese Seite.',

  // --- 2. Demographics (field keys are the CSV keys) ---
  demographicsTitle: 'Angaben zur Person',
  demographics: Object.freeze([
    // Proposal by Thomas, may change. Participation only from 18, so no lower group.
    { key: 'altersgruppe', label: 'Zu welcher Altersgruppe gehören Sie?', type: 'select', options: ['18–24', '25–29', '30 oder älter', 'keine Angabe'] },
    { key: 'geschlecht', label: 'Wie beschreiben Sie Ihr Geschlecht?', type: 'select', options: ['weiblich', 'männlich', 'divers', 'keine Angabe'] },
    // Eisen/Bronze and Master or higher merged on purpose so groups stay large enough with about 24 people.
    {
      key: 'rang',
      label: 'Wie lautet Ihr aktueller oder zuletzt erreichter Rang in Solo/Duo?',
      type: 'select',
      options: ['ungewertet', 'Eisen/Bronze', 'Silber', 'Gold', 'Platin', 'Smaragd', 'Diamant', 'Master oder höher', 'keine Angabe'],
    },
    { key: 'lol_erfahrung_jahre', label: 'Seit wie vielen Jahren spielen Sie League of Legends?', type: 'select', options: ['<1', '1 bis unter 3', '3 bis unter 5', '5 bis unter 8', '8 oder mehr'] },
    {
      key: 'hauptrolle',
      label: 'Welche Rolle spielen Sie am häufigsten?',
      type: 'select',
      options: ['Top', 'Jungle', 'Mid', 'Bot', 'Support', 'keine feste Rolle', 'keine Angabe'],
    },
    {
      key: 'gewohnte_position',
      label: 'Wo befindet sich die Minimap in Ihrem eigenen Spiel?',
      type: 'select',
      options: ['unten rechts (Standard)', 'unten links', 'eine andere Position', 'wechselnd (je nach Spiel oder Modus)', 'weiß ich nicht', 'keine Angabe'],
    },
    // number_or_unknown: a number, or the box "weiß ich nicht" (stored as that text).
    {
      key: 'diagonale_zoll', label: 'Wie groß ist die Bildschirmdiagonale in Zoll?', type: 'number_or_unknown', min: 10, max: 100, step: 0.1,
    },
    {
      key: 'hz_angegeben', label: 'Welche Bildwiederholrate ist in Ihren Anzeigeeinstellungen eingestellt (in Hz)?', type: 'number_or_unknown', min: 24, max: 600, step: 1,
    },
    {
      key: 'sitzabstand',
      label: 'Wie weit sitzen Sie etwa vom Bildschirm entfernt?',
      type: 'select',
      // Boundaries without overlap (23.11.): "50 bis unter 70 cm" like "1 bis unter 3" Jahre.
      options: ['unter 50 cm', '50 bis unter 70 cm', '70 bis unter 90 cm', '90 cm oder mehr'],
    },
    // Added 23.11. (consent v3), vision question reworded 1.12.: vision and handedness. The red ring and the red/blue
    // minions make colour vision relevant. All three are voluntary ("keine Angabe").
    {
      key: 'sicht_eingeschraenkt',
      label: 'Ist Ihre Sicht für diese Studie eingeschränkt? Wenn Sie eine Brille oder Kontaktlinsen benötigen, tragen Sie diese bitte jetzt.',
      type: 'select',
      options: ['nein (ich sehe normal)', 'ja (meine Sicht ist eingeschränkt)', 'keine Angabe'],
    },
    {
      key: 'farbsehen',
      label: 'Haben Sie eine bekannte Farbsehschwäche?',
      type: 'select',
      options: ['nein', 'ja', 'weiß nicht', 'keine Angabe'],
    },
    {
      key: 'haendigkeit',
      label: 'Welche Hand nutzen Sie überwiegend zum Schreiben?',
      type: 'select',
      options: ['rechts', 'links', 'beide', 'keine Angabe'],
    },
  ]),
  unknownAnswer: 'weiß ich nicht',

  // --- 3. Introduction ---
  introTitle: 'Einführung',
  // Word for word from Thomas (17.11.), one entry per line.
  // Order on the screen (src/ui/screens.js): task 1, picture with its text and tpImportant,
  // task 2, counting rule, then the rest. The first two paragraphs of 17.11. moved to
  // consentFlow (1.12.).
  intro: Object.freeze([
    'Ihre Aufgaben:',
    '1. Drücken Sie die Leertaste, sobald ein gegnerisches Champion-Icon (roter Ring) im Sichtkreis eines Ihrer Wards auf der Minimap erscheint. Drücken Sie nur einmal pro Clip.',
    '2. Zählen Sie währenddessen die gefallenen Minions der Farbe, die vor dem Clip genannt wird. Nach dem Clip geben Sie die Zahl ein.',
    'Nicht in jedem Clip erscheint ein solches Icon. Bitte drücken Sie die Leertaste nur, wenn Sie wirklich eines sehen. Beide Aufgaben sind wichtig. Bitte nicht raten.',
    'Es gibt zwei Abschnitte mit je sechs Clips. Zu Beginn folgen zwei Übungsclips, die nicht gewertet werden: Im ersten achten Sie vor allem auf das Icon, im zweiten vor allem auf das Zählen. Nach jedem Abschnitt beantworten Sie kurz einige Fragen zu Ihrem Erleben.',
    `Vor jedem Clip läuft ein ${COUNTDOWN_S}-Sekunden-Countdown, dabei sehen Sie das erste Bild des Clips. Nutzen Sie die Zeit, um sich zu orientieren. Die zu zählende Farbe steht während des Clips klein oben links.`,
    'Die Studie läuft im Vollbild. Bitte schließen Sie andere Programme und Benachrichtigungen die den Ablauf stören könnten. Sie können jederzeit abbrechen, indem Sie das Fenster schließen.',
  ]),

  // Counting rule, two paragraphs (Thomas, 1.12.), directly after task 2.
  countingRule: Object.freeze([
    'So zählen Sie: Gezählt wird jeder Minion der genannten Farbe, der im Clip stirbt und sich auflöst, egal ob durch einen Champion, andere Minions oder einen Turm.',
    'Minions, die am Ende noch leben, zählen nicht.',
  ]),
  // Line directly under the example picture (Thomas, 1.12.).
  tpImportant: 'Wichtig: Nur ein Icon, das neu im Sichtkreis eines Wards auftaucht, zählt. Die Kämpfer in der Bildmitte und ihre Kreise auf der Minimap zählen nicht.',
  tpExampleText: 'So sieht ein gegnerisches Champion-Icon (roter Ring) auf der Minimap aus, sobald es im Sichtkreis eines der Wards erscheint. Drücken Sie dann die Leertaste.',
  tpExampleAlt: 'Ausschnitt der Minimap mit einem gegnerischen Champion-Icon (roter Ring) im Sichtkreis einer Ward',
  tpExampleMissing: 'Bild fehlt: assets/icon-beispiel.png',

  // --- Fullscreen and loading (operational) ---
  fullscreenText: 'Die Studie läuft im Vollbild. Bitte bis zum Ende im Vollbild bleiben.',
  fullscreenButton: 'Vollbild starten',
  fullscreenFailed: 'Das Vollbild konnte nicht gestartet werden. Bitte erneut versuchen.',
  loading: 'Die Clips werden geladen …',

  // --- 4./6. Block hints (Thomas, 17.11.) ---
  positionSide: (position) => POSITION_SIDES[position] ?? position,
  blockHintFirst: (side) => `Abschnitt 1 von 2. In diesem Abschnitt befindet sich die Minimap im Bild unten ${side}. Es beginnt mit den zwei Übungsclips. Weiter mit der Eingabetaste.`,
  blockHintSwitch: (side) => `Abschnitt 2 von 2. Die Position der Minimap hat sich geändert. Sie befindet sich jetzt im Bild unten ${side}. Weiter mit der Eingabetaste.`,
  // Countdown overlay (SPEC §2): the number, and the task under it.
  // The colour word is tinted in the label (8.12.).
  countdownColor: (farbe) => (farbe === 'blau' ? 'BLAUE' : 'ROTE'),
  countdownTask: (farbe) => `Zählen Sie: ${TEXTS.countdownColor(farbe)} Minions`,
  // Focus hint before each practice clip (22.11.): clip 1 = icon, clip 2 = counting.
  practiceHint: (nr) => (nr === 1
    ? 'Übungsclip 1: Achten Sie besonders darauf, ein Champion-Icon im Sichtkreis eines Wards zu entdecken. Versuchen Sie dabei, die geforderten Minions zu zählen.'
    : 'Übungsclip 2: Achten Sie besonders auf das Zählen. Drücken Sie trotzdem die Leertaste, wenn Sie ein Icon auf der Karte erkennen.'),
  practiceLabel: 'Übungsclip (wird nicht gewertet)',

  // --- Feedback after each practice clip only (Thomas, 17.11.; two practice
  // clips per block and an optional repeat since 22.11.) ---
  practiceFeedback: (farbe, n, detected) => `Richtige Anzahl der ${farbe === 'blau' ? 'blauen' : 'roten'} Minions: ${n}. Icon erkannt: ${detected ? 'ja' : 'nein'}.`,
  practiceFeedbackNext: 'Der eigentliche Abschnitt beginnt jetzt. Weiter mit der Eingabetaste.',
  practiceFeedbackNextPractice: 'Als Nächstes folgt der zweite Übungsclip. Weiter mit der Eingabetaste.',
  practiceRepeatHint: (n) => `Sie können diesen Übungsclip noch ${n === 1 ? 'einmal' : 'zweimal'} wiederholen.`,
  practiceRetryButton: 'Übungsclip wiederholen',

  // --- Per clip (wording of the announcement from SPEC §2) ---
  announceBefore: 'Zählen Sie die gefallenen',
  announceColor: (farbe) => (farbe === 'blau' ? 'blauen' : 'roten'),
  announceAfter: 'Minions',
  // Small second line on every colour announcement, practice clips included (Thomas, 1.12.).
  announceTpHint: 'Leertaste: gegnerisches Icon (roter Ring) im Sichtkreis eines Wards',
  announceStart: 'Start: Eingabetaste oder Knopf',
  startButton: 'Start',
  // Thomas, 17.11.
  minionQuestion: (farbe) => `Wie viele ${farbe === 'blau' ? 'blaue' : 'rote'} Minions sind in diesem Clip gefallen?`,
  minionInvalid: 'Bitte eine ganze Zahl von 0 bis 20 eingeben.',

  // --- 5./7. Raw NASA-TLX ---
  // Wording word for word from docs/nasa-rtlx.txt (SPEC §6). Anchors per scale:
  // "leistung" is reversed (perfekt left, Misserfolg right), so a high value
  // means high workload on every scale and nothing is recoded.
  tlxTitle: (block) => `Fragen zu Abschnitt ${block}`,
  // Scale texts, anchors, note and source: word for word from docs/nasa-rtlx.txt
  // (checked by test/texts.test.js). Do not edit here, edit the docs file.
  tlx: Object.freeze({
    // Adapted intro sentence from Thomas (17.11.), see docs/nasa-rtlx.txt.
    instruction: 'Bitte bewerten Sie den soeben abgeschlossenen Abschnitt mit den sechs Clips. Ziehen Sie den Regler bei jeder der sechs Dimensionen auf den Wert, der Ihre Erfahrung am besten beschreibt (0 bis 100 in 5er-Schritten). Bei „Leistung“ ist die Richtung umgekehrt.',
    source: 'Sandra G. Hart, Lowell E. Staveland. Development of NASA-TLX (Task Load Index). Advances in Psychology 52, 1988. Sandra G. Hart. NASA-Task Load Index (NASA-TLX); 20 Years Later. Proc. HFES 2006. Deutsche Formulierungen in Anlehnung an die Übersetzung der Interaction Design Group.',
    incomplete: 'Bitte jede Skala einstellen.',
    scales: Object.freeze([
      {
        key: 'geistig',
        label: 'Geistige Anforderungen',
        description: 'Wie viel geistige Anstrengung war bei der Informationsaufnahme und -verarbeitung erforderlich (z.B. Denken, Entscheiden, Rechnen, Erinnern, Hinsehen, Suchen)? War die Aufgabe leicht oder anspruchsvoll, einfach oder komplex?',
        low: 'sehr gering',
        high: 'sehr hoch',
      },
      {
        key: 'koerperlich',
        label: 'Körperliche Anforderungen',
        description: 'Wie viel körperliche Aktivität war erforderlich (z.B. Ziehen, Drücken, Drehen, Steuern, Aktivieren)? War die Aufgabe leicht oder schwer, erholsam oder mühselig?',
        low: 'sehr gering',
        high: 'sehr hoch',
      },
      {
        key: 'zeitlich',
        label: 'Zeitliche Anforderungen',
        description: 'Wie viel Zeitdruck empfanden Sie hinsichtlich der Häufigkeit oder des Takts, mit dem Aufgaben oder Aufgabenelemente auftraten? War die Abfolge langsam und geruhsam oder schnell und hektisch?',
        low: 'sehr gering',
        high: 'sehr hoch',
      },
      {
        key: 'leistung',
        label: 'Leistung',
        description: 'Wie erfolgreich haben Sie Ihrer Meinung nach die vom Versuchsleiter (oder Ihnen selbst) gesetzten Ziele erreicht? Wie zufrieden waren Sie mit Ihrer Leistung bei der Verfolgung dieser Ziele?',
        note: 'Achtung, umgekehrte Polung: Links bedeutet perfekte Leistung, rechts einen Misserfolg.',
        low: 'perfekt',
        high: 'Misserfolg',
      },
      {
        key: 'anstrengung',
        label: 'Anstrengung',
        description: 'Wie hart mussten Sie arbeiten, um Ihren Grad an Aufgabenerfüllung zu erreichen?',
        low: 'sehr gering',
        high: 'sehr hoch',
      },
      {
        key: 'frustration',
        label: 'Frustration',
        description: 'Wie unsicher, entmutigt, irritiert, gestresst und verärgert (versus sicher, bestätigt, zufrieden, entspannt und zufrieden mit sich selbst) fühlten Sie sich während der Aufgabe?',
        low: 'sehr gering',
        high: 'sehr hoch',
      },
    ]),
  }),

  // --- 8. Closing questions (23.11.) ---
  // Order: open question first, preference second, each on its own screen. The
  // preference question names the minimap position, the open question must not be
  // primed by it (SPEC §2).
  // Open question: optional free text.
  openQuestion: 'Ist Ihnen beim Bearbeiten der Aufgaben oder an der Studie etwas aufgefallen, das Sie uns mitteilen möchten? Bitte nennen Sie keine Namen oder andere persönlichen Angaben.',
  // Preference question: required, one choice. Display order: the first two options
  // (R, L) in a per-ID order (src/logic/preference.js, logged as praef_reihenfolge),
  // "kein Unterschied" always last. The array below is the canonical order. The CSV
  // column praef_position stores `value`: R / L like the position column, or "gleich".
  preferenceQuestion: 'Auf welcher Seite fiel es Ihnen leichter, das gegnerische Champion-Icon (roter Ring) auf der Minimap zu bemerken?',
  preferenceOptions: Object.freeze([
    Object.freeze({ value: 'R', label: 'Minimap unten rechts' }),
    Object.freeze({ value: 'L', label: 'Minimap unten links' }),
    Object.freeze({ value: 'gleich', label: 'kein Unterschied' }),
  ]),
  preferenceMissing: 'Bitte eine Antwort auswählen.',

  // --- 9. End: thanks, debriefing, sending the files, withdrawal (draft 23.11., Thomas reads it) ---
  // The study goal may be named now. Sections in screen order: debrief, send (then the
  // file buttons), withdrawal, contact.
  doneText: (id, email, discord) => ({
    debrief: [
      'Vielen Dank für Ihre Teilnahme.',
      'Untersucht wurde, ob die Position der Minimap (unten rechts oder unten links) beeinflusst, wie schnell ein auftauchender Gegner bemerkt wird, und wie anstrengend die Aufgaben empfunden wurden.',
      `Bitte erzählen Sie anderen Interessierten bis zum ${SECRECY_UNTIL} nicht, worum es in der Studie ging, damit deren Ergebnisse nicht beeinflusst werden.`,
    ],
    send: [
      `Es wurde eine Datei heruntergeladen: P${id}_ergebnis.txt. Sie enthält Ihre Teilnehmer-ID und Ihre Angaben. Bitte senden Sie diese Datei als Discord-Direktnachricht an ${discord} oder per E-Mail an ${email} (Betreff: ${STUDY_TITLE} P${id}). Mit dem Absenden übermitteln Sie Ihre Daten an die Studienleitung. Löschen Sie Ihre gesendete Nachricht bitte erst, nachdem die Studienleitung den Empfang bestätigt hat.`,
      'Hat der Download nicht geklappt, drücken Sie „Datei erneut herunterladen“ oder „Ergebnis kopieren“ und fügen Sie den Text in die Nachricht oder E-Mail ein.',
    ],
    withdrawal: [
      `Sie können Ihre Teilnahme jederzeit widerrufen und die Löschung Ihrer Daten verlangen. Nennen Sie dazu Ihre Teilnehmer-ID: ${id}.`,
      'Auf Wunsch können Sie die von Ihnen gesendete Discord-Nachricht selbst löschen, denn in Discord-Direktnachrichten kann jede Person nur ihre eigenen Nachrichten löschen.',
    ],
    // Same constants as in the consent and sending text.
    contact: `Bei Rückfragen erreichen Sie die Studienleitung per Discord (${discord}) oder per E-Mail (${email}).`,
  }),
  emailSubject: (id) => `${STUDY_TITLE} P${id}`,
  // E-mail link (SPEC §7): no data in the mail text, only the hint to attach the file.
  prepareEmail: 'E-Mail vorbereiten',
  emailBody: (id) => `Bitte hängen Sie die heruntergeladene Datei P${id}_ergebnis.txt an diese E-Mail an.`,
  deleteLocal: 'Ich habe die Nachricht abgeschickt, lokale Kopie löschen',
  deletedLocal: 'Die lokale Kopie wurde gelöscht.',
  deleteLocalFailed: 'Die lokale Kopie konnte nicht gelöscht werden.',

  // --- Result files (operational) ---
  downloadFiles: 'Datei erneut herunterladen',
  downloadFilesFirst: 'Datei herunterladen', // error screens: nothing downloaded yet
  copyResult: 'Ergebnis kopieren',
  copied: 'In die Zwischenablage kopiert.',
  copyFailed: 'Kopieren war nicht möglich. Bitte die Datei herunterladen.',
  // Warning for an aborted session and its button, confirmed by Thomas (8.12.).
  restartWarning: 'Für diese Teilnehmer-ID gibt es eine abgebrochene Sitzung. Bitte melden Sie sich bei der Studienleitung, bevor Sie neu starten.',
  restartButton: 'Trotzdem neu starten',
  recoveryNotice: 'In diesem Browser liegen Daten einer abgebrochenen Sitzung mit dieser ID.',
  recoveryButton: (startIso) => `Daten vom ${startIso.slice(0, 16).replace('T', ' ')} herunterladen`,
});
