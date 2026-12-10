# MoodleTool Chrome Extension

Chrome Extension die automatisch die aktuelle Moodle-Quiz-Frage ausliest und über die Gemini API beantwortet.

## Voraussetzungen

- [Node.js](https://nodejs.org) (für den Build)
- Google Chrome
- Gemini API-Key ([kostenlos auf aistudio.google.com/apikey](https://aistudio.google.com/apikey))

## Installation

1. **Repository klonen**
   ```bash
   git clone https://github.com/Caychu/moodleTool.git
   cd moodleTool
   ```

2. **Abhängigkeiten installieren & bauen**
   ```bash
   npm install
   npm run build
   ```

3. **Extension in Chrome laden**
   - Chrome öffnen und `chrome://extensions/` aufrufen
   - **Entwicklermodus** oben rechts aktivieren
   - **"Entpackte Erweiterung laden"** klicken
   - Den Projektordner `moodleTool/` auswählen

## Benutzung

1. Eine Moodle-Quiz-Seite im Browser öffnen
2. Das **MoodleTool-Icon** in der Chrome-Toolbar anklicken
3. Beim ersten Start den **Gemini API-Key** eingeben (wird gespeichert)
4. Auf **"Laden"** klicken um verfügbare Modelle abzurufen und eines auswählen
5. Auf **"Frage auslesen & an Gemini senden"** klicken
6. Die Antwort erscheint im Textfeld — sie bleibt erhalten bis der Button erneut gedrückt wird

## Hinweise

- Die Extension liest den gesamten Fragetext inklusive Antwortoptionen aus (CSS-Selektor `.que .formulation`)
- API-Key und zuletzt gewähltes Modell werden in `chrome.storage.sync` gespeichert
- Die letzte Antwort wird in `chrome.storage.local` gespeichert und bleibt nach dem Schließen des Popups erhalten
- Modelle die kein Text ausgeben (z. B. TTS- oder Embedding-Modelle) werden aus der Liste gefiltert
