# Projektkontext für KI-Assistenten / neue Entwickler-Sessions

Dieses Dokument fasst zusammen, was beim Aufbau von "We're Hungry!" entschieden und gelernt wurde – gedacht als Einstieg für eine neue Claude-Code-Session (auch auf einem anderen Account/Rechner), die hier weiterarbeiten soll. Für Nutzungs- und Einrichtungs-Infos siehe [README.md](README.md).

## Was die App ist

Statische PWA (kein Build-Schritt, reines HTML/CSS/vanilla JS) zur gemeinsamen Essensplanung einer Familie:
- Rezepte-Pool mit Titel, Quelle-URL oder "eigenes Rezept" (Zutaten/Zubereitung direkt in der App), Bild, Labels, Notiz.
- Wochenplan: Rezepte per Pointer-Events-Drag&Drop (funktioniert auf Touch UND Maus) auf Wochentage ziehen.
- Sync über **Cloud Firestore** (seit v2.0.0, vorher Google Sheet + Apps Script). Firebase JS SDK wird per dynamischem `import()` vom gstatic-CDN geladen (`FIREBASE_SDK` in `app.js`), Projekt-Konfiguration in `firebase-config.js`, Zugriffsregeln in `firestore.rules` (manuell in der Konsole veröffentlichen). Google-Anmeldung (Popup, Fallback Redirect) mit Freigabeliste `config/access.emails` (Admins in `config/access.admins`, Verwaltung in der App unter ⚙ → Benutzer verwalten; Profile unter `users/{uid}`, Freigabe-Anfragen unbekannter Konten unter `accessRequests/{uid}`; ohne Freischaltung zeigt die App seit v2.3.0 nur den Anmeldebildschirm, `body.locked`) in Firestore, Live-Updates per `onSnapshot`, Offline-Cache per `persistentLocalCache`. `localStorage` bleibt die lokale Kopie, aus der gerendert wird.
- Hosting: GitHub Pages, Repo `josontag-git/sontags-menu` (Name historisch, App heißt jetzt "We're Hungry!" – Repo-Rename bewusst nicht gemacht, siehe unten).

## Dateien im Überblick

- `index.html`, `style.css`, `app.js` – die ganze App, keine Frameworks, kein Bundler.
- `sw.js` – Service Worker. App-Shell-Dateien (`index.html`, `app.js`, `style.css`, `manifest.json`) laufen **Network-first**, Icons **Cache-first**. `CACHE_NAME` bei jedem Release hochzählen.
- `firebase-config.js` – Firebase-Web-Konfiguration (öffentlich, kein Geheimnis). `null` = App speichert nur lokal.
- `firestore.rules` – Firestore-Sicherheitsregeln; Änderungen müssen in der Firebase-Konsole (Firestore → Regeln) veröffentlicht werden.
- `icons/` – App-Icon in mehreren Größen, generiert aus einer 1024×1024-Vorlage per `sips`.
- `.claude/launch.json` – lokaler Dev-Server (`npx serve`) für die Vorschau.

## Wichtige Design-Entscheidungen & Gotchas

1. **Google Sheet ist abgelöst.** Das alte Apps Script (`LEGACY_SHEET_URL`) wird nur noch einmalig von `migrateFromSheetIfNeeded()` gelesen; Marker `meta/migration` in Firestore verhindert Wiederholung. Code.gs ist aus dem Repo entfernt (siehe Git-Historie).

2. **Snapshots aus dem leeren Offline-Cache ignorieren.** Die `onSnapshot`-Listener übernehmen Daten erst, nachdem einmal der Server geantwortet hat – sonst würde ein frischer, leerer Cache die lokale Kopie löschen. Felder immer als String speichern (`cleanForFirestore`), die Regeln prüfen die Typen.

3. **Der öffentliche CORS-Proxy `api.allorigins.win`** (Fallback für Bild-Vorschau ohne Google-Suche) ist unzuverlässig – schlägt gelegentlich mit CORS-Fehlern fehl. Das ist ein bekanntes Proxy-Problem, kein Bug in unserem Code. Die Google Custom Search API (wenn eingerichtet) ist deutlich zuverlässiger und wurde per `curl` gegen die echte GitHub-Pages-Domain auf CORS-Kompatibilität getestet – funktioniert.

4. **Service-Worker-Caching war mehrfach Ursache für "alte Version bleibt hängen".** Deshalb: App-Shell läuft Network-first (siehe `sw.js`), und „Neue Version laden“ in den Einstellungen (⚙) ruft zusätzlich `registration.update()` auf und lädt danach per `location.reload()` neu – garantiert immer den aktuellsten Stand.

5. **Firebase-Konfiguration ist absichtlich im öffentlichen Repo sichtbar.** Bewusste Risikoabwägung (siehe README) – Schutz über Google-Anmeldung plus E-Mail-Freigabeliste in den Regeln.

6. **Repo-Name vs. App-Name:** Die GitHub-Pages-URL lautet weiterhin `.../sontags-menu/`, obwohl die App "We're Hungry!" heißt – ein Rename würde alle bereits auf Home-Bildschirmen gespeicherten Verknüpfungen der Familie brechen. Bewusst so gelassen, bis der Nutzer explizit einen Wechsel wünscht.

7. **Gemini-Vorschläge laufen über Firebase AI Logic** (`firebase-ai.js`, `GoogleAIBackend`, Tool `googleSearch`). Kein eigener API-Key: AI Logic verwaltet ihn im Firebase-Projekt. Kein JSON-Schema-Modus, weil der sich nicht bei allen Modellen mit Search-Grounding kombinieren lässt – das JSON wird aus dem Text geparst. Vorschaubilder kommen best effort über den allorigins-Proxy.

## Versionierung / Release-Prozess

Bei jeder inhaltlichen Änderung an `app.js`, `index.html` oder `style.css`:
1. `APP_VERSION` und `APP_RELEASED_AT` in `app.js` aktualisieren (erscheint im Footer).
2. `CACHE_NAME` in `sw.js` hochzählen.
3. Committen, pushen – GitHub Pages deployt automatisch (ca. 20–60 Sekunden).

## Bekannter offener Punkt

- Die frühere optionale Google-Bildersuche (Custom Search API) wurde in v2.2.0 entfernt (nie eingerichtet); Bildvorschläge nur noch über den `og:image`-Fallback.

## Testing-Hinweis

Es gibt keine automatisierten Tests. Lokal lässt sich die Firebase-Anbindung mit dem Firebase-Emulator testen (`firebase emulators:start --project demo-hungry` mit Firestore auf 8080 und Auth auf 9099, `firestore.rules` einbinden). Google-Anmeldung im Emulator per `signInWithCredential(GoogleAuthProvider.credential(JSON.stringify({sub, email, email_verified: true})))`, Freigabeliste per REST mit `Authorization: Bearer owner` anlegen. Mit `window.FIREBASE_EMULATOR = true` und einer Dummy-Konfiguration (`projectId: "demo-hungry"`) in `firebase-config.js` verbindet sich die App mit dem Emulator statt mit dem echten Projekt. Nie Testdaten in das echte Familienprojekt schreiben.
