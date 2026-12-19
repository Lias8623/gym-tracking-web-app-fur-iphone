# Kalorien + Gym Widget – Einrichtung

Das Widget läuft mit der kostenlosen App **Scriptable**. Es liest zwei kleine Dateien aus
**iCloud Drive › Scriptable**:

| Datei           | Wer schreibt sie?                                   | Inhalt                     |
|-----------------|-----------------------------------------------------|----------------------------|
| `kalorien.json` | Kurzbefehl **„Kalorien fürs Widget“** (aus Health)  | Nahrungsenergie von heute  |
| `gym.json`      | Kurzbefehl **„IronRank Sync“** (aufgerufen von der Gym-App) | deine Trainingstage |

Warum so umständlich? Scriptable darf Apple Health nicht lesen, und kein Widget kommt an den
Safari-Speicher der Gym-App heran. Die beiden Kurzbefehle reichen die Daten deshalb über diese
zwei Dateien weiter.

> Die Namen der Aktionen können je nach iOS-Version leicht anders heißen. In Klammern steht
> jeweils der englische Name, falls dein iPhone auf Englisch eingestellt ist.

---

## 1. Scriptable installieren und das Skript anlegen

1. **Scriptable** aus dem App Store installieren und einmal öffnen. Dabei legt die App den
   Ordner *iCloud Drive › Scriptable* an.
2. In Scriptable oben rechts auf **+** tippen.
3. Den kompletten Inhalt von `widget/Kalorien-Gym-Widget.js` hineinkopieren.
4. Oben auf den Titel tippen und das Skript **Kalorien Gym** nennen.
5. Unten auf ▶︎ tippen. Es erscheint eine Vorschau. Am Anfang steht dort „Kurzbefehl einrichten“
   und „Widget-Sync in der App aktivieren“. Das ist richtig so, die Dateien gibt es ja noch nicht.

**Anpassen** (ganz oben im Skript):
- `KCAL_GOAL = 2200`: dein Kalorienziel
- `PLAN_DAYS = [0, 3, 5, 6]`: Mo, Do, Sa, So (0 = Montag … 6 = Sonntag)
- `YAZIO_URL` und `GYM_URL`: was ein Tipp öffnet (siehe Abschnitt 6)

---

## 2. Kurzbefehl „Kalorien fürs Widget“

Kurzbefehle-App → **+** (neuer Kurzbefehl) → Name: **Kalorien fürs Widget**.
Füge diese Aktionen in dieser Reihenfolge hinzu:

1. **Health-Messwerte suchen** (*Find Health Samples*)
   - *Typ*: **Nahrungsenergie** (*Dietary Energy*)
   - Filter: **Startdatum** · **ist heute**
2. **Statistik berechnen** (*Calculate Statistics*)
   - **Summe** von *Health-Messwerte*
3. **Zahl runden** (*Round Number*)
   - Eingabe: *Statistik*, auf **Einer** runden
4. **Text** (*Text*), genau so eingeben:
   ```
   {"kcal":"[Gerundete Zahl]","date":"[Aktuelles Datum]"}
   ```
   - `[Gerundete Zahl]` ist die blaue Variable aus Schritt 3. Tippe dafür in die Lücke und
     wähle sie über der Tastatur aus.
   - `[Aktuelles Datum]` ist die Variable *Aktuelles Datum*. Tippe danach darauf und stelle ein:
     *Datumsformat* → **Eigene** → `yyyy-MM-dd`, *Zeitformat* → **Ohne**.
5. **Namen festlegen** (*Set Name*)
   - Eingabe: *Text* → Name: `kalorien.json`
6. **Datei sichern** (*Save File*)
   - **„Fragen, wo gesichert werden soll“ ausschalten**
   - Ziel: **iCloud Drive › Scriptable**
   - **„Überschreiben, wenn Datei existiert“ einschalten**

**Einmal von Hand starten** (▶︎). Beim ersten Mal fragt iOS, ob der Kurzbefehl auf Health
zugreifen darf → **Erlauben**. Danach liegt `kalorien.json` im Scriptable-Ordner.

Steht in Health heute noch nichts, ist die Zahl leer. Das Widget zeigt dann „2200 kcal frei“.

---

## 3. Automation: Kalorien automatisch aktualisieren

Kurzbefehle-App → unten **Automation** → **+** (bzw. *Neue Automation*).

**Automation A – nach dem Eintragen in Yazio (die wichtigste):**
1. Auslöser **App** wählen → **Yazio** auswählen → **Wird geschlossen** (*Is Closed*) anhaken
   (*Wird geöffnet* aus).
2. **Sofort ausführen** wählen (nicht „Vor Ausführen bestätigen“), **Mitteilung** aus.
3. **Weiter** → Kurzbefehl **Kalorien fürs Widget** auswählen.

Immer wenn du Yazio schließt bzw. zu einer anderen App wechselst, werden die Kalorien gespeichert.

**Automation B – zusätzlich zu festen Uhrzeiten (optional):**
1. Auslöser **Tageszeit** → z. B. **12:00**, **Täglich**.
2. **Sofort ausführen** → Kurzbefehl **Kalorien fürs Widget**.
3. Für weitere Zeiten wiederholen (z. B. 15:00, 18:00, 21:00).
   Kurzbefehle kann leider nicht „stündlich“, daher mehrere Uhrzeiten.

Hinweise:
- Wenn das iPhone **gesperrt** ist, gibt iOS die Health-Daten nicht heraus. Eine Automation
  zur vollen Stunde kann dann scheitern. Automation A läuft immer bei entsperrtem iPhone.
- Um Mitternacht musst du nichts tun: Das Widget erkennt am Datum in der Datei, dass ein neuer
  Tag begonnen hat, und fängt bei 0 an.

---

## 4. Kurzbefehl „IronRank Sync“ (Gym-Besuche)

Kurzbefehle-App → **+** → Name **genau**: **IronRank Sync**
(Groß-/Kleinschreibung und Leerzeichen müssen stimmen, sonst findet die App ihn nicht.)

1. Oben auf das **ⓘ** bzw. die Kurzbefehl-Details tippen → bei *Eingabe empfangen* **Text**
   erlauben. Fehlt die Eingabe: **Stoppen und antworten**.
2. **Namen festlegen** (*Set Name*)
   - Eingabe: **Kurzbefehleingabe** (*Shortcut Input*) → Name: `gym.json`
3. **Datei sichern** (*Save File*)
   - **„Fragen, wo gesichert werden soll“ ausschalten**
   - Ziel: **iCloud Drive › Scriptable**
   - **„Überschreiben, wenn Datei existiert“ einschalten**

---

## 5. Gym-App: Sync einschalten

1. Die Gym-App öffnen → oben rechts **Einstellungen** (Regler-Symbol).
2. Unter **Homescreen-Widget** den Schalter **„Nach dem Training senden“** einschalten.
3. Einmal auf **„Jetzt ans Widget senden“** tippen. Die Kurzbefehle-App öffnet sich kurz und
   speichert `gym.json`. Zurück kommst du über den kleinen Link oben links bzw. per Wischen.

Ab jetzt passiert das automatisch, sobald du nach „Training beenden“ die Zusammenfassung schließt.
Wenn du ein Training im Verlauf löschst, tippe danach noch einmal auf „Jetzt ans Widget senden“.

---

## 6. Widget auf den Homescreen

1. Auf dem Homescreen lange auf eine freie Stelle drücken, bis die Apps wackeln.
2. Oben links **+** (bzw. **Bearbeiten → Widget hinzufügen**) → nach **Scriptable** suchen.
3. Die **mittlere** Größe wählen (nach rechts wischen) → **Widget hinzufügen**.
4. Das neue (noch leere) Widget antippen, während die Apps wackeln, oder lange drücken →
   **Widget bearbeiten**:
   - *Script*: **Kalorien Gym**
   - *When Interacting*: so lassen. Das Skript gibt selbst vor, was ein Tipp öffnet, und
     das hat Vorrang vor dieser Einstellung.
5. Fertig. iOS aktualisiert Widgets selbst, meist etwa alle 15–30 Minuten.

**Was ein Tipp öffnet**
- **Linke Hälfte / Rand → Yazio** über `yazio://`. Diese Adresse ist nicht offiziell
  dokumentiert. Öffnet sie Yazio nicht, lege einen Kurzbefehl **„Yazio öffnen“** mit der Aktion
  **App öffnen → Yazio** an und trage im Skript ein:
  `const YAZIO_URL = "shortcuts://run-shortcut?name=Yazio%20%C3%B6ffnen";`
- **Rechte Hälfte → Gym-App**: Diese Adresse öffnet die Gym-App in **Safari**, nicht die
  Version auf dem Homescreen. Eine Homescreen-Web-App lässt sich von iOS aus nicht per Link
  starten. Deine Trainingsdaten siehst du nur in der Homescreen-Version, weil Safari und
  Homescreen-App getrennte Speicher haben. Ändere `GYM_URL`, falls die App woanders liegt.

---

## Fehlersuche

| Widget zeigt …                          | Lösung                                                                 |
|-----------------------------------------|------------------------------------------------------------------------|
| „Kurzbefehl einrichten“                 | `kalorien.json` fehlt: Kurzbefehl aus Abschnitt 2 einmal von Hand starten. |
| „Widget-Sync in der App aktivieren“     | `gym.json` fehlt: Abschnitt 5, „Jetzt ans Widget senden“.              |
| Kalorien bleiben auf altem Stand        | Automation A prüfen (Sofort ausführen?). Kurzbefehl von Hand starten.  |
| „Kurzbefehl nicht gefunden“ in der App  | Name muss exakt **IronRank Sync** heißen.                              |
| Datei heißt `kalorien.json.txt`         | Kein Problem, das Widget sucht auch nach diesem Namen.                 |
