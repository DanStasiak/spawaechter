<p align="center"><img src="https://raw.githubusercontent.com/DanStasiak/spawaechter/main/custom_components/spawaechter/brand/logo%402x.png" width="420" alt="Spawächter"></p>

<p align="center"><b>Der Wächter für deinen Whirlpool in Home Assistant.</b><br>Er warnt dich, bevor der Whirlpool einfriert, und weiß, was er kostet.</p>

[English](README.md)

<p align="center"><img src="https://raw.githubusercontent.com/DanStasiak/spawaechter/main/docs/page-de.webp" width="820" alt="Die Seite von Spawächter"></p>

## Was er macht
- **Frostwächter.** Hat der Whirlpool Strom? Lief die Pumpe heute? Ist das Wasser warm genug? Meldet er eine Störung? Stimmt etwas nicht, siehst du es sofort, und bei Frost zählt es mehr.
- **Was er kostet.** Heute, 7 Tage, 30 Tage, und jeder Tag und Monat als Balken. Mit einem Sensor für den Netzbezug zeigt er auch, wie viel deine Sonne oder Batterie deckt.
- **Nachrichten.** Aufs Handy, per WhatsApp oder E-Mail: einmal für jede Sache, täglich eine Erinnerung, solange sie offen ist, und eine, wenn wieder alles gut ist.
- **Ruhe oder Baden mit einem Tipp.** Stellt Temperatur und Heizmodus ein und sagt dir, wann das Wasser warm ist.
- **Pflege.** Denkt an den Filter und den Wasserwechsel.
- **Jeder Lauf im Protokoll.** Wann Pumpe und Heizung liefen, wie lange, wie warm das Wasser wurde und was es gekostet hat.
- **Frag die KI, warum (freiwillig).** Mit einem [AI Task](https://www.home-assistant.io/integrations/ai_task/) in Home Assistant erklärt ein Knopf, was die Kosten treibt, und nennt die eine Änderung, die am meisten spart. Sie wird nur gefragt, wenn du tippst, und die letzte Antwort bleibt stehen.
- **Eine Karte für deine Dashboards** mit allem auf einem Panel.
- Deutsch und Englisch, hell und dunkel, Handy und Computer. Keine Cloud, kein Konto, außer du fragst deine eigene KI.

Er passt nur auf und warnt. Er schaltet nie etwas von selbst, nur wenn du tippst.

## Was du brauchst
Ein Leistungsmesser für den Whirlpool genügt: jede Steckdose, jedes Relais und jeder Zähler in Home Assistant, der Watt zeigt. Ist auch der Whirlpool selbst in Home Assistant, zum Beispiel über Balboa, Gecko oder SmartTub, bekommst du dazu Wassertemperatur, Ziel und Störungen.

## Installieren
[![Open in Home Assistant](https://my.home-assistant.io/badges/hacs_repository.svg)](https://my.home-assistant.io/redirect/hacs_repository/?owner=DanStasiak&repository=spawaechter&category=integration)

1. Tippe auf den Knopf oben, oder füge `https://github.com/DanStasiak/spawaechter` im Marketplace als eigenes Repository hinzu. Installiere **Spawächter** und starte Home Assistant neu.
2. Einstellungen, Geräte & Dienste, Integration hinzufügen, **Spawächter**.
3. Öffne Spawächter in der Seitenleiste und tippe auf **Whirlpool hinzufügen**. Die Kosten der letzten 60 Tage erscheinen sofort, wenn Home Assistant sie hat.

## Eine Nachricht bekommen
[![Import blueprint](https://my.home-assistant.io/badges/blueprint_import.svg)](https://my.home-assistant.io/redirect/blueprint_import/?blueprint_url=https%3A%2F%2Fgithub.com%2FDanStasiak%2Fspawaechter%2Fblob%2Fmain%2Fblueprints%2Fautomation%2Fspawaechter%2Fattention.yaml)

Öffne oben auf der Seite **Nachrichten**, wähle, wer sie bekommt, schick einen Test und speichere. Der Blueprint ist für alles darüber hinaus, zum Beispiel ein Licht, das rot wird.

## Die Karte
```yaml
type: custom:spawaechter-card
# tub: Whirlpool      # nur bei mehreren Whirlpools nötig
# title: Whirlpool
# compact: true       # eine Zeile, mehr nur wenn etwas nicht stimmt
# costs: false        # Kosten ausblenden
# ai: false           # KI ausblenden
# controls: false     # Zieltemperatur, Heizmodus und Schalter ausblenden
# readings: false     # weitere Sensoren ausblenden
# language: de
```

<p align="center"><img src="https://raw.githubusercontent.com/DanStasiak/spawaechter/main/docs/cards-de.webp" width="820" alt="Die Karte in Ruhe, beim Heizen und bei einer Störung"></p>

## Wie er urteilt
| Warnung | Wann |
|---|---|
| Kein Strom | der Zähler zeigt 15 Minuten lang weniger als deine Grenze |
| Zähler stumm | 15 Minuten kein Messwert, oder mehr als eine Stunde derselbe alte Wert, obwohl der Zähler sonst oft meldet |
| Pumpe lief nicht | länger als deine Grenze, zu Beginn 26 Stunden; Läufe unter 10 Minuten zählen nicht |
| Wasser zu kalt | 10 Minuten unter deiner Grenze; bleibt, bis wärmeres Wasser gemessen wird |
| Störung | eine neue Meldung des Whirlpools, bis du sie löschst |
| Nicht erreichbar | 6 Stunden keine Verbindung zum Whirlpool |

**Eigener Strom:** Der Whirlpool zählt als das Gerät, das zuletzt eingeschaltet wurde. Nur was dein Haus in diesem Moment nicht aus dem Netz bezieht, zählt als eigener Strom.

## Gut zu wissen
- Ist Home Assistant oder dein Internet aus, kann dich niemand warnen. Lass den Frostschutz des Whirlpools selbst eingeschaltet.
- Wenn du die KI fragst, gehen Einstellungen, Kosten und Läufe des Whirlpools und die Außentemperaturen an die KI, die du gewählt hast, und dieser Dienst kann dafür Geld verlangen. Sie rät nur und kann sich irren.
- Er beurteilt nicht die Wasserqualität. Für Chlor und pH-Wert gilt das Etikett deines Mittels.
- Viele Whirlpools messen das Wasser nur, während die Pumpe läuft. Dann siehst du den letzten Wert und wie alt er ist.

## Die Familie
<p align="center"><img src="https://raw.githubusercontent.com/DanStasiak/spawaechter/main/docs/family.webp" width="820" alt="Die Wächter nebeneinander"></p>

[Blattwächter](https://github.com/DanStasiak/blattwaechter), [Wasserwächter](https://github.com/DanStasiak/wasserwaechter), [Luftwächter](https://github.com/DanStasiak/luftwaechter-ha) und [Stromwächter](https://github.com/DanStasiak/stromwaechter) passen auf Pflanzen, Wasser, Luft und Strom auf. Jeder arbeitet allein. Zusammen teilen sie eine Leiste, ein Aussehen und eine Sprache. Wie sie miteinander reden: [FAMILY.md](https://github.com/DanStasiak/wasserwaechter/blob/main/docs/FAMILY.md).

## Unterstützen
Spawächter ist kostenlos. Wenn er eines Tages deinen Whirlpool rettet: [spendier mir einen Kaffee](https://buymeacoffee.com/dstasiak) oder [nimm PayPal](https://paypal.biz/DanStasiak). Mehr von mir: [stasiak.net](https://www.stasiak.net).

MIT-Lizenz. Schriften: Figtree und Gabarito, SIL Open Font License.
