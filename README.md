# Geburtstags-Quizshow – Version 2

Responsive Quizshow im Stil einer klassischen TV-Quizsendung. Die spielende Person benötigt keine Installation.

## Neu in Version 2
- Individuelles Farbschema: Primär-, Sekundär-, Akzent- und Textfarbe.
- Logo-Upload im Adminbereich.
- Pro Frage ist maximal ein Joker nutzbar. Nach dem Einsatz eines Jokers werden alle drei Joker für diese Frage deaktiviert; bei der nächsten Frage sind sie wieder verfügbar.
- Telefonjoker: Auswahl aus drei individuell benennbaren Personen mit je eigenem Bild.
- Telefonjoker-Antworten werden für jede Frage und jede der drei Personen separat festgelegt.
- Publikumsjoker-Verteilung wird pro Frage und Antwortoption eingestellt. Die Summe muss exakt 100 % betragen; sonst wird Speichern/Export verhindert.
- Publikumsjoker zeigt die Abstimmung als horizontales Balkendiagramm.
- Antworten pro Frage: 2 bis 4.
- Unbegrenzte Neustarts.

## Lokal testen
Alle Dateien im selben Ordner behalten und `index.html` öffnen. Adminbereich: `admin.html`. Für Bilddateien werden Daten-URLs gespeichert; sie sind damit in JSON-Exporten enthalten. Sehr große Bilder können die Konfigurationsdatei entsprechend vergrößern. Für Webnutzung am besten JPG/PNG/WebP und möglichst komprimierte Bilder verwenden.

## Farben und Logo
Im Adminbereich können Farben über die Farbauswahl festgelegt werden. Wenn du konkrete Hex-Codes hast, kannst du sie mir nennen und ich trage sie direkt ein. Das Logo kann als PNG, JPG oder WebP hochgeladen werden.

## Online-Speicherung / Veröffentlichung
Die vorhandene Supabase-Integration bleibt erhalten. Supabase-URL und `anon`/publishable Key in `config.js` eintragen und `supabase.sql` im Supabase SQL Editor ausführen. Niemals einen `service_role`-Key in einer Browser-App verwenden. Danach den gesamten Ordner auf Netlify oder GitHub Pages veröffentlichen.

**Sicherheitshinweis:** Adminbereich und öffentliche Datenbankregeln sind weiterhin ungeschützt, wie ursprünglich gewählt. Wer den Admin-Link kennt, kann die Konfiguration verändern. Gutscheincodes in der Browser-Konfiguration sind nicht geheim.


## Mehrere Fragen pro Preisstufe (Version 5)
Im Adminbereich können Preisstufen separat angelegt werden. Jede Frage wird einer Preisstufe zugeordnet. Während eines Spiels wird pro Preisstufe genau eine Frage zufällig aus den zugeordneten Fragen gewählt. Dadurch bleibt die Anzahl der Spielrunden gleich der Anzahl der Preisstufen.
Die drei Joker werden im Bereich „Joker“ aktiviert/deaktiviert. Pro Frage kann weiterhin nur ein Joker verwendet werden. Speichere Änderungen im Adminbereich über „Lokal speichern“; für andere Geräte muss die Konfiguration zusätzlich online gespeichert werden.


## Lokale Speicherung (Version 9)
Die vollständige Quizkonfiguration inklusive eingebetteter Bilder wird lokal in IndexedDB gespeichert. IndexedDB bietet deutlich mehr Speicherplatz als localStorage und verhindert damit die typische 5-MB-Quota-Grenze beim Speichern von Telefonjoker-Fotos. Bestehende Konfigurationen aus localStorage werden beim ersten Laden automatisch übernommen.


## Joker-Regel (Version 10)
Jeder Joker (50:50, Publikum, Telefon) kann pro vollständigem Spieldurchgang höchstens einmal eingesetzt werden. Zusätzlich bleibt die Regel bestehen, dass pro Frage maximal ein Joker verwendet werden kann. Beim Neustart nach Gewinn oder Verlust werden alle drei Joker wieder freigegeben.
