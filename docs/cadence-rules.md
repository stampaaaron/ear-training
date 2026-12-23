# Kadenz-Regeln

Regeln für das Erzeugen von Jazz-Kadenzen und für die Lücken-Übung dazu.

Status: Die erste Version ist umgesetzt.

## Umfang der ersten Version

- Nur Dur.
- Keine Trugschlüsse, keine offenen Enden.
- Ein Akkord pro Takt, 8 oder 12 Takte.

## Vokabular und Sets

| Gruppe | Funktionen |
|---|---|
| Tonika | `I6`, `Ij7` |
| Diatonisch | `IIm7`, `IIIm7`, `IVj7`, `V7`, `VIm7`, `VIIm7b5` |
| Zwischendominanten | `V7/II`, `V7/III`, `V7/IV`, `V7/V`, `V7/VI` |
| Substitutdominanten | `subV7/I` bis `subV7/VI` |

**Dominanten** sind `V7`, alle `V7/x` und alle `subV7/x`.
**Tonika** (`I`) steht unten für `I6` oder `Ij7`.

Ein **Set** legt fest, welche Funktionen vorkommen. Man kann es selbst
zusammenstellen, jede Funktion einzeln. Kadenz-Sets funktionieren wie die
Sets der anderen Modi. Pro Set werden ausserdem die Länge (8 oder 12 Takte,
Standard 8) und das Tempo (40 bis 200 BPM, Standard 100, ein Takt zu vier
Schlägen) eingestellt. Vorgegeben sind:

| Standard-Set | Inhalt |
|---|---|
| Grundkadenzen | `I`, `IIm7`, `IVj7`, `V7`, `VIm7` |
| Diatonisch | Tonika, Diatonisch |
| Mit Zwischendominanten | Diatonisch, Zwischendominanten |
| Mit Substitutdominanten | alles |

Ein Set ist gültig, wenn sich damit eine Kadenz der gewählten Länge bilden
lässt, die alle Invarianten erfüllt. Dafür braucht es mindestens `I`, `V7`
oder `subV7/I` und eine weitere Funktion. Eine Funktion, die im Set nirgends
weitergeführt werden kann (z. B. `V7/III` ohne passendes Ziel), kommt nie vor.
Beim Zusammenstellen wird darauf hingewiesen.

## Dominanten

Jede Dominante wird auf eine von zwei Arten weitergeführt:

- **Auflösung:** auf ihre diatonische Zielstufe.
- **Kette:** auf eine Zwischen- oder Substitutdominante, deren Grundton eine
  Quinte oder einen Halbton tiefer liegt.

| Dominante | Auflösung | Kette |
|---|---|---|
| `V7` | `I` | `V7/IV`, `subV7/IV` |
| `V7/II` | `IIm7` | `V7/V`, `subV7/V` |
| `V7/III` | `IIIm7` | `V7/VI`, `subV7/VI` |
| `V7/IV` | `IVj7` | `subV7/III`, `V7/III` |
| `V7/V` | `V7` | `subV7/I` |
| `V7/VI` | `VIm7` | `V7/II`, `subV7/II` |
| `subV7/I` | `I` | `V7/IV`, `subV7/IV` |
| `subV7/II` | `IIm7` | `V7/V`, `subV7/V` |
| `subV7/III` | `IIIm7` | `V7/VI`, `subV7/VI` |
| `subV7/IV` | `IVj7` | `subV7/III`, `V7/III` |
| `subV7/V` | `V7` | `subV7/I` |
| `subV7/VI` | `VIm7` | `V7/II`, `subV7/II` |

## Invarianten

Diese Regeln gelten für jede erzeugte Kadenz und werden automatisch getestet.

1. **Anfang auf der Tonika.** Der erste Akkord ist `I`.
2. **Schluss mit Dominante.** Der letzte Akkord ist `I`, davor steht `V7` oder
   `subV7/I`.
3. **Jede Dominante wird weitergeführt.** Auf eine Dominante folgt ihre
   Auflösung oder ihre Kette (Tabelle oben).
4. **Keine direkte Wiederholung.** Zwei benachbarte Akkorde haben nie
   dieselbe Stufe (auch nicht `I6` und `Ij7`).
5. **Nur das gewählte Set.** Es kommen nur Funktionen aus dem Set vor.

## Übergänge

Erzeugt wird **rückwärts**: vom Schlussakkord aus wird jeweils der Vorgänger
gewählt. Gewichtet wird nach der **Art der Beziehung** zwischen Vorgänger und
Nachfolger.

| Beziehung | Paare (Vorgänger → Nachfolger) | Gewicht |
|---|---|---|
| II–V | `IIm7`→`V7`, `IIIm7`→`V7/II`, `VIm7`→`V7/V`, `VIIm7b5`→`V7/VI` | 40 |
| II–subV | `IIm7`→`subV7/I`, `IIIm7`→`subV7/II`, `VIm7`→`subV7/V`, `VIIm7b5`→`subV7/VI` | 40 |
| Auflösung Dominante | `V7` und `V7/x` → Zielstufe | 35 |
| Diatonische Quintfolge | `I`→`IVj7`→`VIIm7b5`→`IIIm7`→`VIm7`→`IIm7` | 25 |
| Auflösung Substitutdominante | `subV7/x` → Zielstufe | 15 |
| Dominantkette | Dominante → Kette | 15 |
| Von der Tonika weg | `I` → jeder Akkord | 15 |
| IV–V | `IVj7`→`V7` | 30 |
| Diatonische Schrittfolge | zwischen `IIm7` und `IIIm7`, zwischen `IIIm7` und `IVj7` (je beide Richtungen) | 10 |
| Farbwechsel | `IVj7`→`subV7/III` | 10 |
| Frei | jeder diatonische Vorgänger ausser `V7`, der in keiner anderen Beziehung zum Nachfolger steht | 5 |

### Auswahl

1. Unter den Beziehungen, die beim jeweiligen Nachfolger möglich sind, wird
   eine nach Gewicht gewählt.
2. Innerhalb der Beziehung wird gleichverteilt ein Akkord gewählt.

Passt ein Paar zu mehreren Beziehungen, zählt nur die mit dem höchsten
Gewicht. Akkorde, die eine Invariante verletzen oder nicht im Set sind, fallen
vorher weg. Bleibt kein Vorgänger übrig, geht der Generator einen Schritt
zurück und wählt neu.

## Fokus-Akkorde

Ein Set dreht sich um die Akkorde seiner höchsten Gruppe: die
Substitutdominanten, sonst die Zwischendominanten. Ein rein diatonisches Set hat
keinen Fokus. Das gilt automatisch auch für eigene Sets.

- Jede Kadenz enthält mindestens einen Fokus-Akkord. Die Dominante direkt vor
  der Schluss-Tonika zählt dabei nicht, sonst läge die gesuchte Stelle oft am
  selben Ort.
- Mindestens einer davon ist eine Lücke.
- Die Gewichte bleiben unverändert: Kadenzen ohne Fokus-Akkord werden verworfen
  und neu erzeugt.
- Akkorde, die in keiner Kadenz vorkommen können, zählen nicht zum Fokus.

## Lücken-Übung

- Die Kadenz wird abgespielt. Ein Teil der Akkorde ist sichtbar, der Rest
  sind Lücken.
- Der erste und der letzte Akkord sind (vorerst) immer sichtbar.
- Einstellbar ist, welcher Anteil der **übrigen** Akkorde vorausgefüllt ist,
  von 0 % (alles frei) bis höchstens 70 %. Die Obergrenze ist ein erster Wert
  und darf sich ändern.
- Die Anzahl vorausgefüllter Akkorde wird abgerundet:

  | Takte | Lücken bei 0 % | Lücken bei 70 % |
  |---|---|---|
  | 8 | 6 | 2 |
  | 12 | 10 | 3 |

- Welche Positionen vorausgefüllt sind, ist zufällig.
- Der Anteil ist pro Set einstellbar, Standard 50 %.
- Die Lücken können in beliebiger Reihenfolge gefüllt und geändert werden.
  Geprüft wird erst auf Knopfdruck, wenn alle gefüllt sind.
- Richtige Antworten sind danach fix, falsche können korrigiert und erneut
  geprüft werden. Die Lösung wird nur auf Wunsch gezeigt, Takt für Takt mit
  "Reveal bar".
- Ein einzelner Takt kann aufgedeckt werden. "Reveal bar" erscheint erst, wenn
  man eine Lücke selbst antippt, und verschwindet, sobald ein anderes Feld
  gewählt wird oder die Auswahl weiterspringt. Er ist danach fix, der Rest
  bleibt lösbar. Er wird orange. War schon die richtige Antwort eingesetzt, wird
  er stattdessen grün mit orangem Rahmen und Augen-Symbol und zählt in der Auswertung als
  richtig, mit dem Hinweis, dass er aufgedeckt wurde.
- Sobald die Kadenz einmal bis zum letzten Takt gehört wurde, ist jeder Takt anwählbar, auch
  vorgegebene und gelöste, und der Replay-Knopf richtet sich danach. Er spielt
  drei Takte (den davor, den gewählten, den danach), damit die Bewegung hörbar
  bleibt, beim letzten Takt die letzten drei und beim ersten alles von vorne.
  Einzelne Takte lassen sich nicht abspielen. Antworten gehen immer in die
  aktive Lücke.
- Auf der Quizseite lässt sich zwischen Stufen (`IIm7`) und Akkordsymbolen in
  der Tonart der Kadenz (`Dm7`) umschalten. Die Wahl bleibt gespeichert.

## Wiedergabe

- Der Bass spielt den Grundton.
- Darüber liegen drei Stimmen: Terz, Quinte und Septime. Bei `I6` steht die
  Sexte statt der Septime, so bleibt der Unterschied zu `Ij7` hörbar.
- **Stimmführung:** Von den Lagen eines Akkords wird die gewählt, bei der sich
  die drei Oberstimmen gegenüber dem vorherigen Akkord insgesamt am wenigsten
  bewegen.
- Die Oberstimmen bleiben in einem festen Tonbereich (G3 bis E5), damit sie
  nicht wegwandern.
- **Lautstärke:** Die Oberstimmen sind gleich laut (0,8). Die Basslautstärke
  ist pro Set einstellbar (Standard 60 %).

## Später

- Moll, Trugschlüsse, Formen und harmonischer Rhythmus.
- Absteigende diatonische Schlüsse (z. B. `IIIm7`–`IIm7`–`I`).
- `#IVm7b5` als II vor `V7/III` und `Vm7` als II vor `V7/IV`.
- Tensions und alternative Voicings in der Kadenz.
- Anfang und Schluss als Lücken.
- Blues-Wendung `V7`→`IVj7`→`I`, eventuell mit Dreiklängen.
