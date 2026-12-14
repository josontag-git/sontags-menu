# We're Hungry!

Progressive Web App zur gemeinsamen Essensplanung für die Familie. Rezepte-Pool anlegen, per Drag & Drop auf die Wochentage verteilen, Wochenplan speichern – synchronisiert live über Firebase (Cloud Firestore).

> Arbeitest du (Mensch oder KI-Assistent) neu an diesem Projekt? [CONTEXT.md](CONTEXT.md) fasst Architektur-Entscheidungen und wichtige Gotchas aus der bisherigen Entwicklung zusammen.

## Nutzung auf dem iPhone

1. Seite in Safari öffnen (GitHub-Pages-URL, siehe unten).
2. Teilen-Button → "Zum Home-Bildschirm".
3. App vom Home-Bildschirm starten wie eine normale App.

## Funktionen

- **Rezepte-Pool**: Rezepte mit Titel, Quelle-URL (beliebige Website oder Cookidoo-Link), Bild-URL, Labels und Notiz anlegen, bearbeiten, löschen.
- **Eigene Rezepte**: Beim Anlegen eines Rezepts schaltet der Regler "Eigenes Rezept" die Quelle-URL-Abfrage aus und blendet stattdessen Felder für Zutaten und Zubereitung ein. Solche Rezepte zeigen in der Pool-/Wochenübersicht statt eines externen Links ein "📖 Eigenes Rezept"-Feld – ein Klick darauf öffnet eine Detailansicht mit Zutaten, Zubereitung, Bild und Notiz direkt in der App.
- **Bildvorschläge**: "Automatisch versuchen" holt das Vorschaubild (`og:image`) der Quell-Website (über einen öffentlichen CORS-Proxy, nur bei Rezepten mit Quelle-URL). Die Bild-URL lässt sich jederzeit auch manuell eintragen – z. B. per Rechtsklick auf ein Bild → "Bildadresse kopieren".
- **Labels & Filter**: Im Rezeptformular lassen sich beliebige, mit Komma getrennte Labels eintragen (z. B. "vegetarisch, schnell, kinderfreundlich"). Sie erscheinen als Filter-Chips über dem Rezepte-Pool und im Wochenplan – ein Klick blendet alle Rezepte ohne dieses Label aus.
- **Wochenplan**: Rezepte aus dem Pool per Drag & Drop am Griff-Symbol (⠿, Maus oder Touch) auf einen Wochentag ziehen, zwischen Tagen verschieben oder per ✕ wieder entfernen. Über die Pfeile lässt sich zwischen den Kalenderwochen navigieren.
- **Speichern**: Änderungen werden laufend automatisch synchronisiert und erscheinen sofort auf den Geräten der anderen Familienmitglieder. Ohne Internet merkt sich die App die Änderungen und lädt sie später hoch; "Woche speichern" stößt zusätzlich eine sofortige Synchronisierung aller noch offenen Änderungen an.
- **„Neue Version laden“ (unter ⚙ Einstellungen)**: Stößt einen Update-Check des Service Workers an und lädt die Seite danach neu – damit ist sichergestellt, dass immer die zuletzt veröffentlichte Version der App läuft, auch wenn vorher eine ältere Version im Cache lag. Die App-Shell (HTML/CSS/JS) wird generell per "Network-first" geladen, ein normales Neuladen der Seite reicht bei bestehender Internetverbindung also bereits aus, um aktuell zu bleiben.
- **Vorschläge**: Der Reiter "Vorschläge" holt per Google Gemini neue Rezeptideen von Cookidoo und anderen Rezeptseiten, passend zu den Rezepten, die schon im Pool sind. Optional lässt sich ein Wunsch angeben (z. B. "etwas mit Kürbis"). Jeder Vorschlag lässt sich ansehen oder mit einem Tipp in den Rezepte-Pool übernehmen. Einrichtung siehe unten.
- **Tutorial („How to use this app“)**: Eine klickbare Tour hebt nacheinander alle Bereiche hervor (Spotlight mit Erklärung, Weiter/Zurück/Überspringen, auch per Pfeiltasten/Esc). Sie startet einmal automatisch nach der ersten Anmeldung auf einem Gerät (gemerkt in `localStorage.tutorialSeen`) und lässt sich jederzeit unter ⚙ Einstellungen → „❓ How to use this app“ erneut aufrufen.
- **Versionsanzeige**: Im Footer steht die aktuelle Release-Version sowie Datum/Uhrzeit der Veröffentlichung.

## Firebase einrichten (einmalig)

Rezepte und Wochenplan liegen in **Cloud Firestore**, die Vorschläge laufen über **Firebase AI Logic** (Gemini). Alles passt in den kostenlosen Spark-Tarif – es wird keine Kreditkarte benötigt.

1. **Projekt anlegen:** [console.firebase.google.com](https://console.firebase.google.com) öffnen, mit dem Google-Konto anmelden → **Projekt erstellen** (bzw. „Neues Firebase-Projekt erstellen“) → Name z. B. `we-re-hungry` → Google Analytics **deaktivieren** (wird nicht gebraucht) → **Projekt erstellen**.
2. **Web-App registrieren:** In der Projektübersicht auf das Web-Symbol **`</>`** klicken → App-Spitzname `We're Hungry` → „Firebase Hosting einrichten“ **nicht** anhaken → **App registrieren**. Es erscheint ein Codeblock mit `const firebaseConfig = { apiKey: …, authDomain: …, projectId: …, … }`. Diesen Block kopieren – er kommt in [`firebase-config.js`](firebase-config.js) als `window.FIREBASE_CONFIG = { … };`. (Später wiederzufinden unter Zahnrad → **Projekteinstellungen** → „Meine Apps“.) Diese Werte sind kein Geheimnis.
3. **Google-Anmeldung einschalten:** Links im Menü **Build → Authentication** → **Jetzt starten** → Reiter **Anmeldemethode** → **Google** → **Aktivieren**, eine Support-E-Mail auswählen → **Speichern**. Danach Reiter **Einstellungen** → **Autorisierte Domains** → **Domain hinzufügen** → `josontag-git.github.io` → Hinzufügen. Ohne diesen Eintrag lehnt Google die Anmeldung aus der App ab.
4. **Datenbank anlegen:** **Build → Firestore Database** → **Datenbank erstellen** → Edition „Standard“ → Speicherort **`eur3 (europe-west)`** (oder `europe-west3 (Frankfurt)`) → **Im Produktionsmodus starten** → **Erstellen**. Danach oben den Reiter **Regeln** öffnen, den vorhandenen Text komplett durch den Inhalt von [`firestore.rules`](firestore.rules) ersetzen → **Veröffentlichen**.
4a. **Familie freischalten:** In **Firestore Database** → Reiter **Daten** → **Sammlung starten** → Sammlungs-ID `config` → Weiter → Dokument-ID `access` → Feld `emails`, Typ **array** → für jedes Familienmitglied einen Eintrag (Typ string) mit der Google-E-Mail-Adresse, **alles kleingeschrieben** → Speichern. Nur diese Konten können Rezepte und Wochenplan sehen und ändern. Neue Personen später einfach dort ergänzen; die App zeigt Nicht-Freigeschalteten die Adresse an, die eingetragen werden muss.
5. **Gemini freischalten:** Links im Menü **AI → AI Logic** (ggf. unter „Alle Produkte“) → **Jetzt starten** → **Gemini Developer API** auswählen (kostenlos, kein Tarifwechsel nötig) → **API aktivieren** → Weiter. Einen Schlüssel muss man nicht kopieren – Firebase verwaltet ihn selbst, er landet nie in der App oder im Repo.
5a. **Missbrauchsschutz (App Check):** AI Logic erzwingt App Check. Dafür gibt es in Google Cloud unter **Sicherheit → Fraud Defense** einen reCAPTCHA-Schlüssel „We're Hungry Web“ (nur für `josontag-git.github.io`), der in der Firebase-Konsole unter **App Check → Apps** für die Web-App eingetragen ist. Der öffentliche Websiteschlüssel steht in [`firebase-config.js`](firebase-config.js) (`FIREBASE_APPCHECK_SITE_KEY`). Die ersten 10.000 Prüfungen pro Monat sind kostenlos.
6. **Optional, empfohlen:** In der [Google Cloud Console → APIs & Dienste → Anmeldedaten](https://console.cloud.google.com/apis/credentials) (oben das Firebase-Projekt auswählen) den Schlüssel „Browser key (auto created by Firebase)“ öffnen → Anwendungseinschränkungen **Websites** → `https://josontag-git.github.io/*` hinzufügen → Speichern. Dann kann niemand außerhalb der App das kostenlose Gemini-Kontingent verbrauchen.

### Umzug aus dem alten Google Sheet

Die Daten werden **automatisch** übernommen: Das erste Gerät, das die neue Version mit eingetragener Firebase-Konfiguration öffnet, liest einmalig alle Rezepte und Wochenpläne aus dem bisherigen Apps-Script (`LEGACY_SHEET_URL` in [`app.js`](app.js)) und schreibt sie nach Firestore. Ist das Sheet nicht erreichbar, wird stattdessen die lokale Kopie auf dem Gerät übernommen. Ein Marker-Dokument `meta/migration` verhindert, dass das ein zweites Mal passiert. Das Google Sheet und das Apps Script werden danach nicht mehr verwendet und können gelöscht werden, sobald in der Firebase-Konsole unter Firestore die Sammlung `recipes` gefüllt ist.

### Benutzer verwalten (Admin-Bereich)

Admins sehen unter ⚙ Einstellungen den Button **👥 Benutzer verwalten**. Dort lassen sich:
- neue Personen per Google-Adresse **freischalten und einladen** (Einladungstext per E-Mail, Teilen oder Kopieren),
- Personen **entfernen** (sie verlieren sofort den Zugriff),
- weitere **Admins** ernennen,
- **Anfragen freigeben oder ablehnen**: Wer sich mit einem noch nicht freigeschalteten Google-Konto anmeldet, landet automatisch unter „Wartet auf Freigabe“ (Sammlung `accessRequests`). Ein roter Punkt am ⚙ zeigt neue Anfragen. Nach „Freigeben“ geht es bei der Person ohne Neuladen weiter.

Gespeichert wird das im Firestore-Dokument `config/access` (`emails` = alle Freigeschalteten, `admins` = wer verwalten darf). Den ersten Admin trägt man einmalig in der Firebase-Konsole ein (Feld `admins`, Typ array). Die Regeln verhindern, dass sich ein Admin selbst aussperrt.

### Zugriff und Sicherheit

Die Firebase-Konfiguration ist öffentlich im Repo sichtbar, das ist bei Firebase-Web-Apps normal. Geschützt sind die Daten durch die Google-Anmeldung und die Firestore-Regeln: Lesen und Schreiben ist nur für Google-Konten erlaubt, deren E-Mail-Adresse in `config/access` steht. Die Freigabeliste können nur Admins ändern. Ohne Anmeldung und Freischaltung zeigt die App nur den Anmeldebildschirm, keine Inhalte. Abmelden geht unter ⚙ Einstellungen.

## Vorschläge mit Gemini

Die Vorschläge nutzen Firebase AI Logic (Schritt 5 oben) mit Google-Suche. Standardmäßig wird `gemini-3.8-flash` verwendet (Fallback auf `gemini-3.6-flash` und `gemini-3.5-flash-lite`); auf einem Gerät lässt sich ein anderes Modell per `localStorage.setItem("geminiModel", "…")` erzwingen. Vorschaubilder der vorgeschlagenen Rezepte werden im Hintergrund über den `og:image`-Fallback geholt. Findet Gemini keine exakte Rezept-URL, zeigt die App einen Such-Link (Cookidoo bzw. Google).

**Gemini-Guthaben:** Weil das Firebase-Projekt ein Rechnungskonto hat (Blaze), rechnet Google die Gemini Developer API im Prepay-Modell ab: Ohne Guthaben antwortet Gemini mit „prepayment credits are depleted“ und die App meldet „Gemini-Guthaben aufgebraucht“. Aufladen in [Google AI Studio → Billing](https://aistudio.google.com/billing) → **Buy credits** (ab 5 $); dort lässt sich auch eine automatische Aufladung mit Monatslimit einstellen.

**Gemini-Guthaben:** Weil das Firebase-Projekt ein Rechnungskonto hat (Blaze), rechnet Google die Gemini Developer API im Prepay-Modell ab: Ohne Guthaben antwortet Gemini mit „prepayment credits are depleted“ und die App meldet „Gemini-Guthaben aufgebraucht“. Aufladen in [Google AI Studio → Billing](https://aistudio.google.com/billing) → **Buy credits** (ab 5 $); dort lässt sich auch eine automatische Aufladung mit Monatslimit einstellen.

## Design

In den Einstellungen unter "Design" lässt sich zwischen Hell, Dunkel, System (folgt der Geräte-Einstellung), Knallbunt (verspielte Regenbogenfarben je Wochentag/Rezept) und Neon (dunkler Hintergrund mit Glow-Akzenten) wählen.

## Hosting (GitHub Pages)

Dieses Repo ist für GitHub Pages vorbereitet – kein Server nötig, alles läuft statisch im Browser.

1. Neues (leeres) GitHub-Repository anlegen und dieses Projekt dorthin pushen.
2. Im Repo unter **Settings → Pages**: Branch `main`, Ordner `/ (root)` auswählen.
3. Nach kurzer Zeit ist die App unter `https://<benutzername>.github.io/<repo-name>/` erreichbar.

## Neues Release veröffentlichen (für Entwickler)

Bei jeder inhaltlichen Änderung an `app.js`, `index.html` oder `style.css`:

1. `APP_VERSION` und `APP_RELEASED_AT` in [`app.js`](app.js) auf die neue Version/den aktuellen Zeitpunkt setzen (erscheint im Footer).
2. `CACHE_NAME` in [`sw.js`](sw.js) hochzählen.
3. Committen und pushen.

Nutzer:innen bekommen die neue Version automatisch beim nächsten Öffnen (Network-first) oder sofort über ⚙ Einstellungen → „Neue Version laden“.

## App-Icon

Das Icon (`icons/`) zeigt den Schriftzug "We're Hungry!" und wurde aus der bereitgestellten Grafik in den benötigten PWA-Größen (192px, 512px, Apple-Touch-Icon 180px) erzeugt.
