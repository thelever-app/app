import type { OwnPage } from '../site-texts.ts';

const UPDATED = '24. Dezember 2026';
const COOKIES_UPDATED = '24. Dezember 2026';
const PRIVACY_UPDATED = '31. Dezember 2026';

/** The terms of use of the app, version 5, which the first access asks to accept. */
export const terms: OwnPage = {
  title: 'Nutzungsbedingungen',
  description:
    'Die Bedingungen, um TheLever zu spielen: wer spielen darf, wie es funktioniert und welche Regeln gelten.',
  updated: UPDATED,
  sections: [
    {
      heading: 'Wer den Dienst anbietet',
      paragraphs: [
        'TheLever ist ein Dienst von {owner}. Die vollständigen Angaben stehen im Impressum. Für alles schreib an privacidad@thelever.app: Wir antworten auf Spanisch und Englisch.',
      ],
    },
    {
      heading: 'Was TheLever ist',
      paragraphs: [
        'TheLever ist ein kostenloses Spiel, um in der Gruppe moralische Dilemmas im Browser zu spielen. Es wird mit Werbung bezahlt. Mit diesen Bedingungen schließt du eine Vereinbarung mit uns; wie wir deine Daten verarbeiten, erklärt die Datenschutzerklärung der App.',
      ],
    },
    {
      heading: 'Wer spielen darf',
      paragraphs: [
        'Du musst mindestens 16 Jahre alt sein, wenn du im Europäischen Wirtschaftsraum bist, und 18, wenn du woanders bist. Ein falsches Alter anzugeben verstößt gegen diese Bedingungen.',
        'TheLever ist in einigen Ländern nicht verfügbar: in den Ländern, gegen die Sanktionen der Europäischen Union für das ganze Land gelten, in Russland, China, Brasilien und vorerst im Vereinigten Königreich.',
        'Du kannst ohne Konto spielen, mit einer anonymen Kennung deines Geräts, oder ein Konto mit deiner E-Mail erstellen, in dem du dich auf jedem Gerät mit einem Link anmeldest, den wir dir schicken. Du bist für das verantwortlich, was über dein Gerät und über dein Konto geschieht, teile diesen Link also nicht. Wer sich in einem Konto anmeldet, spielt mit dem Alter, das darin angegeben wurde, lass also niemanden in dein Konto, der dieses Alter nicht hat.',
      ],
    },
    {
      heading: 'Wie das Spiel funktioniert',
      paragraphs: [
        'In jedem Raum beantwortet die Gruppe dieselben Dilemmas gleichzeitig und erfährt das Ergebnis jedes einzelnen. In einem namentlichen Raum sehen alle, was jede Person gewählt hat; in einem anonymen Raum nur, wie viele jede Option gewählt haben. Was du in einem Spiel antwortest, wird innerhalb von 24 Stunden nach dem Schließen des Raums gelöscht, außer dem, was dein Verlauf speichert.',
        'Dilemmas können harte Themen behandeln. Dilemmas ab 18 werden nur in Räumen mit Dilemmas ab 18 gespielt, die nur Personen ab 18 betreten können. Heikle Dilemmas, deren ehrliche Antwort dich vor jemandem im Raum bloßstellen kann, werden nur in anonymen Räumen gespielt und nur, wenn die Person, die den Raum leitet, sie einschaltet.',
        'Mit einem Konto kannst du deine eigenen Dilemmas schreiben. Beim Erstellen sind sie privat: Nur du setzt sie in die Runden deiner Räume, und die Spielenden dieser Räume lesen sie, wenn sie sie spielen. Bevor ein Dilemma gespeichert wird, und jedes Mal, wenn du es änderst, prüft ein automatischer Filter, ob es die Regeln einhält, und die App ordnet es ein (Kategorie, Tags, ob es ab 18 ist und ob es heikel ist) und übersetzt es in alle Sprachen der App. Wenn der Filter Zweifel hat, entscheidet eine Person aus unserem Team, bevor es gespielt werden kann. Wenn du unter 18 bist, kannst du kein Dilemma ab 18 speichern.',
        'Wenn du 18 oder älter bist, kannst du ein Dilemma von dir im Katalog veröffentlichen. Beim Veröffentlichen prüft der Filter es noch einmal in allen Sprachen, und eine Person aus unserem Team prüft es, wenn der Filter Zweifel hat oder wenn es die Lücke „jemand aus der Gruppe“ verwendet. Einmal veröffentlicht, können es Menschen aus aller Welt spielen, ohne dass der Katalog sagt, wer es geschrieben hat: Zuerst erscheint es in einigen Spielen, und ab 50 Personen, die es gespielt haben, kommt es in den Katalog, sobald es genug gefallen hat. Du kannst es jederzeit wieder privat machen oder löschen. Wenn du seinen Text änderst, durchläuft die neue Version dasselbe noch einmal.',
      ],
    },
    {
      heading: 'Regeln',
      paragraphs: [
        'Wenn du TheLever nutzt, verpflichtest du dich, keine Spitznamen mit rechtswidrigen, hasserfüllten oder belästigenden Inhalten zu verwenden, die jemanden demütigen oder Daten anderer Personen enthalten; nicht zu versuchen, herauszufinden, was jede Person in einem anonymen Raum gewählt hat; und keine automatisierten Programme zu nutzen, den Dienst nicht zu überlasten, die Alters- oder Länderbeschränkungen nicht zu umgehen und nicht auf Daten oder Teile des Systems zuzugreifen, die nicht für dich bestimmt sind.',
        'In den Dilemmas, die du schreibst, verpflichtest du dich außerdem, keine beleidigenden, hasserfüllten oder belästigenden Inhalte aufzunehmen; keine Inhalte, die auch für Erwachsene verboten sind, wie sexuelle Inhalte mit Minderjährigen, Aufstachelung zu Gewalt oder Terrorismus und alle anderen rechtswidrigen Inhalte; keine sexuellen, demütigenden oder gewalttätigen Inhalte, die sich gegen jemanden aus der Gruppe richten, auch nicht über die Lücke „jemand aus der Gruppe“; und keine Namen oder Details, die echte Personen identifizieren.',
      ],
    },
    {
      heading: 'Moderation und Meldungen',
      paragraphs: [
        'Alle Spielenden können ein Dilemma oder einen Spitznamen aus dem Spiel heraus melden, und unser Team prüft es. Wenn du gegen diese Bedingungen verstößt, können wir deinen Spitznamen durch einen allgemeinen ersetzen, ein Dilemma von dir entfernen, dich daran hindern, weitere Dilemmas zu erstellen, oder dir den Zugang sperren, und wir nennen dir den Grund, die Tatsachen, die angewandte Regel und wie du widersprechen kannst. Wenn wir dich daran hindern, Dilemmas zu erstellen, kannst du weiterspielen, und deine öffentlichen Dilemmas bleiben.',
        'Der automatische Filter lehnt ein Dilemma, das gegen die Regeln verstößt, beim Speichern ab und nennt dir in diesem Moment die Regel und die Tatsachen: Das Dilemma wird nicht gespeichert, und du kannst es ändern. Wenn der Filter Zweifel hat, bleibt das Dilemma in Prüfung, bis eine Person aus unserem Team entscheidet, und wir schicken dir eine E-Mail mit der Entscheidung. Ein Dilemma, das der Filter oder das Team beim Veröffentlichen nicht freigibt, bleibt privat. Wenn du mit einer Entscheidung des Filters oder des Teams nicht einverstanden bist, schreib an privacidad@thelever.app, und ein Mensch prüft sie.',
        'Alle, ob sie spielen oder nicht, können rechtswidrige Inhalte melden, indem sie an privacidad@thelever.app schreiben; das ist auch die Kontaktstelle für Behörden.',
      ],
    },
    {
      heading: 'Werbung',
      paragraphs: [
        'TheLever zeigt Werbung, aber nicht, während du abstimmst, und die Werbung bekommt nichts von dem, was du wählst. Sie wird nur für Personen ab 18 personalisiert, die das im Cookie-Manager akzeptieren und deren Browser das Signal Global Privacy Control nicht sendet. Wir haften nicht für den Inhalt der Werbung oder der Websites, zu denen sie führt, aber du kannst uns jede unangemessene Werbung melden.',
      ],
    },
    {
      heading: 'Was uns gehört',
      paragraphs: [
        'Der Name und die Marke TheLever, ihr Design und die Dilemmas, die unser Team schreibt, gehören uns, sofern keine andere Lizenz angegeben ist. Der Code der App ist offen, unter der Lizenz AGPL-3.0, auf github.com/thelever-app. Die Avatare werden mit DiceBear erstellt.',
        'Die Dilemmas, die du schreibst, gehören dir. Solange wir sie gespeichert haben, erlaubst du uns unentgeltlich, sie zu speichern, zu prüfen, einzuordnen, zu übersetzen und den Spielenden der Räume zu zeigen, in die du sie setzt, nur um dir den Dienst zu erbringen. Wenn du ein Dilemma löschst, löschen wir es; wenn jemand es gemeldet hatte, entfernen wir es und bewahren seinen Text ohne jede Verbindung zu dir so lange auf, wie wir die Meldungen aufbewahren.',
        'Wenn du ein Dilemma im Katalog veröffentlichst, gehört es weiter dir, aber du gibst uns außerdem unentgeltlich und weltweit zwei nicht ausschließliche Erlaubnisse für jede Version, die du veröffentlichst, und ihre Übersetzungen. Die erste: sie im Spiel zu verwenden und allen Spielenden zu zeigen, solange sie öffentlich ist. Die zweite: sie zusammen mit offenen Ergebnissen unter der Lizenz Creative Commons Namensnennung 4.0 International (CC BY 4.0) zu veröffentlichen, die allen erlaubt, sie zu kopieren und zu bearbeiten, wenn sie TheLever nennen, ohne deinen Namen. Bisher haben wir keine so veröffentlicht; wenn wir eine von dir veröffentlichen wollen, sagen wir dir vorher Bescheid. Ab diesem Moment kann diese Version nicht mehr zurückgezogen werden, auch wenn du das Dilemma oder dein Konto löschst.',
        'Wenn du ein öffentliches Dilemma löschst, entfernen wir es aus dem Spiel und bewahren seinen Text ohne jede Verbindung zu dir auf. Wenn du deine Daten oder dein Konto löschst, während es noch veröffentlicht ist, bleibt es im Spiel, ebenfalls ohne diese Verbindung.',
      ],
    },
    {
      heading: 'Verfügbarkeit und Haftung',
      paragraphs: [
        'TheLever ist kostenlos und wird so angeboten, wie es ist. Wir bemühen uns, dass es gut funktioniert, aber es kann Fehler oder Unterbrechungen haben, und wir können den Dienst ändern, pausieren oder einstellen; eine Einstellung kündigen wir mit angemessener Frist an.',
        'Wir haften nicht für Schäden, die nicht auf Vorsatz oder grober Fahrlässigkeit beruhen, soweit das Gesetz es erlaubt. Nichts davon schränkt deine Rechte aus dem Verbraucherrecht ein. Du bist für die Spitznamen, die du verwendest, und die Dilemmas, die du schreibst, verantwortlich.',
      ],
    },
    {
      heading: 'Mit dem Spielen aufhören',
      paragraphs: [
        'Du kannst TheLever jederzeit nicht mehr nutzen und deine Daten unter Einstellungen → Datenschutz und Daten → „Meine Daten löschen“ entfernen; wenn du ein Konto hast, wird auch das Konto gelöscht. Wenn du schwer oder wiederholt gegen diese Bedingungen verstößt, können wir dir den Zugang sperren, mit der Begründung, die der Abschnitt zur Moderation vorsieht.',
      ],
    },
    {
      heading: 'Änderungen dieser Bedingungen',
      paragraphs: [
        'Wenn wir sie wesentlich ändern, sagen wir es dir in der App, und du musst sie erneut akzeptieren, bevor du weiterspielst. Wenn du sie nicht akzeptierst, kannst du uns bitten, deine Daten zu löschen.',
      ],
    },
    {
      heading: 'Anwendbares Recht',
      paragraphs: [
        'Diese Bedingungen unterliegen spanischem Recht. Als Verbraucherin oder Verbraucher kannst du vor den Gerichten deines Wohnorts klagen und behältst den Schutz des Verbraucherrechts deines Landes. Version 5.',
      ],
    },
  ],
};

/** The privacy policy of the app, which the game consent links to. */
export const appPrivacy: OwnPage = {
  title: 'Datenschutz der App',
  description:
    'Welche Daten die App von TheLever zum Spielen verarbeitet, auf welcher Grundlage, wie lange und welche Rechte du hast.',
  updated: PRIVACY_UPDATED,
  sections: [
    {
      heading: 'Wer verantwortlich ist',
      paragraphs: [
        'TheLever ist ein Projekt von {owner}. Für alles rund um deine Daten schreib an privacidad@thelever.app. Wir antworten auf Spanisch und Englisch.',
      ],
    },
    {
      heading: 'Das Wichtigste',
      paragraphs: [
        'Zum Spielen brauchen wir deine ausdrückliche Einwilligung, weil das, was du bei moralischen Dilemmas wählst, deine Überzeugungen und bei manchen Dilemmas etwas aus deinem Privatleben verraten kann. Was du in einem Spiel antwortest, wird innerhalb von 24 Stunden nach dem Schließen des Raums gelöscht, außer dem, was dein Verlauf speichert, und in einem an die Gruppe gesendeten Spiel innerhalb von 24 Stunden, nachdem es geschlossen wurde. Deine Spiele und deine allein abgegebenen Stimmen werden nur für die Forschung verwendet und deine Daten nur lizenziert, wenn du für beides jeweils eine eigene ausdrückliche Einwilligung gibst, die freiwillig ist und erst ab 18 Jahren erfragt wird. Gibst du sie nicht, dient das, was du wählst, nur dem Spielen. Die Werbung bekommt nicht, was du wählst. Deine Stimme zum Dilemma des Tages wird 24 Stunden nach dem Ende dieses Tages überall auf der Welt gelöscht, und was ihr in einer Liga antwortet, innerhalb von 24 Stunden nach dem Abschluss jedes Tages. Du kannst ohne Konto spielen oder eines mit deiner E-Mail erstellen: Mit Konto wird der Verlauf deiner Spiele auch darin gespeichert, bis du deine Daten löschst oder die Einwilligung zum Spiel widerrufst. Deine Punkte in der Weltrangliste des Dilemmas des Tages bleiben bis 8 Wochen nach dem Ende jeder Woche gespeichert.',
      ],
    },
    {
      heading: 'Welche Daten wir verarbeiten, wofür und auf welcher Grundlage',
      paragraphs: [
        '- Zum Spielen, mit deiner ausdrücklichen Einwilligung (Art. 6 Abs. 1 lit. a und Art. 9 Abs. 2 lit. a DSGVO): dein Spitzname und dein Avatar; deine Stimmen, deine Vorhersagen der Stimmen der anderen oder der Verteilung der Gruppe, deine Reaktionen und deine Punkte; ob ein Dilemma von dir handelte; und die Reihenfolge, in der du die Optionen gesehen hast. In einem an die Gruppe gesendeten Spiel außerdem sein Name, falls die Person, die es sendet, ihm einen gibt, die Spitznamen seiner Mitglieder, die die Person eingibt, die es sendet, oder die, wenn es aus einem Raum kommt, die sind, die sie dort hatten, welchen davon du auf deinem Gerät gewählt hast, seine Frist, ob du es zu Ende beantwortet hast und ob du gesagt hast, dass du nicht mitspielst, oder die Person, die es sendet, nicht mehr auf dich wartet.',
        '- Um das Dilemma des Tages zu spielen, mit derselben Einwilligung: deine Stimme, der Tag und seine Stimmung und, wenn du allein abstimmst, deine Vorhersage, welcher Anteil der Welt für jede Option stimmt. Eine Stimme gilt für das Ergebnis der Welt und für alle deine Ligen. In einer Liga außerdem ihr Name, welche Dilemmas des Tages sie spielt (Klassisch, Pikant oder beide) und die Zeitzone des Geräts der Person, die sie erstellt hat, die ihre Mitternacht festlegt; die Spitznamen und Avatare ihrer Mitglieder, wann jedes beigetreten ist, an welchem Tag es zuletzt geantwortet hat und ob es pausiert; wer sie verwaltet und wen diese Person herausgenommen hat; was jedes Mitglied in jedem Dilemma des Tages antwortet, auch was es später über Personen vorhersagt, die danach beitreten; wer an jedem Tag nicht geantwortet hat; und die Punkte jedes Tages, mit dem, was die Titel der Woche zählen: ob jedes Mitglied mit der Minderheit oder mit der Mehrheit gestimmt hat und ob jede Vorhersage richtig war oder nicht, ohne die Stimme.',
        '- Für die Weltrangliste des Dilemmas des Tages, mit derselben Einwilligung: deine Vorhersage der Weltverteilung auch dann, wenn du sie nach deiner Antwort in einer Liga abgibst, und ob du das Weltergebnis dieses Tages schon gesehen hast, weil du sie danach nicht mehr aus einer Liga abgeben kannst; die Punkte deiner Vorhersage für jeden Tag, die feststehen, wenn dieser Tag überall auf der Welt geendet hat, und ihre Summe für jede Woche; und, wenn du sie wählst, der Spitzname und der Avatar, mit denen du darin erscheinst.',
        '- Um ein Dilemma der Website allein abzustimmen, mit derselben Einwilligung: Deine Stimme zählt zum weltweiten Ergebnis, ohne dass wir speichern, was du gewählt hast, außer in den Forschungsdaten, wenn du die Einwilligung zur Forschung gibst.',
        '- Damit sich Dilemmas nicht wiederholen, mit derselben Einwilligung: Dein Gerät speichert die Liste der Dilemmas, die du gespielt hast, ohne deine Stimmen, und schickt sie, wenn du einen Raum betrittst; der Raum nutzt sie nur, um die Spiele zusammenzustellen, und löscht sie mit sich. Ebenso schickt dein Gerät sie, wenn du ein Spiel an die Gruppe sendest; das Spiel nutzt sie nur, um seine Dilemmas auszuwählen, und speichert sie nicht. Dein Gerät schickt sie auch, wenn du den Katalog mit dem Filter „Nur die, die du noch nicht gespielt hast“ durchsuchst; wir nutzen sie nur, um diese Dilemmas in den Ergebnissen auszublenden, und speichern sie nicht.',
        '- Um zu bewerten, welche Dilemmas gefallen, und damit niemand im weltweiten Ergebnis doppelt zählt, aufgrund berechtigten Interesses (Art. 6 Abs. 1 lit. f): deine „Gutes Dilemma“, mit der Version des Dilemmas, die dir gefallen hat, die getrennt vom Raum gespeichert werden, und der Vermerk, dass du ein Dilemma schon allein abgestimmt hast, ohne deine Stimme. Sie sagen nicht, was du gewählt hast, und verraten nicht deine Überzeugungen, hängen deshalb nicht von der Einwilligung zum Spiel ab und bleiben, wenn du sie widerrufst. Du kannst widersprechen, indem du uns mit deinem Code für Anfragen schreibst, und wir löschen sie. Diese Markierung wird auch gespeichert, wenn du über das Dilemma des Tages abstimmst, allein oder in einer Liga, nach denselben Regeln.',
        '- Um den Verlauf deiner Spiele zu speichern, mit derselben Einwilligung: am Ende jedes Spiels in einem Raum das Datum, die Variante, die Wertung mit dem Spitznamen, dem Avatar und dem Platz jeder spielenden Person, deine Stimmen und, in einem namentlichen Raum, wie viele jede Option gewählt haben, ohne das, was jede der anderen Personen gewählt hat. Er wird auf deinem Gerät gespeichert und, wenn du ein Konto hast, auch in deinem Konto, das ihn behält, auch wenn der Raum gelöscht wird. In einem namentlichen Raum bleibt diese Verteilung auch im Verlauf der anderen Spielenden, und in einer kleinen Gruppe oder wenn ihr alle gleich abgestimmt habt, lässt sie erkennen, was jede Person gewählt hat, so wie ihr es alle im Spiel gesehen habt.',
        '- Für die Forschung dazu, wie Menschen in der Gruppe bei moralischen Dilemmas entscheiden, nur wenn du 18 oder älter bist und eine eigene ausdrückliche Einwilligung gibst, die freiwillig ist (Art. 6 Abs. 1 lit. a und Art. 9 Abs. 2 lit. a DSGVO): aus deinen Spielen in Räumen, auch in anonymen, in an die Gruppe gesendeten Spielen und in Ligen deine Stimmen oder warum du nicht abgestimmt hast, deine Vorhersagen, deine Reaktionen, wie lange du zum Antworten brauchst und deine „Gutes Dilemma“ aus der Auflösung, mit den Daten des Spiels, etwa wie viele ihr wart, und jedes Dilemmas. Auch die Reihenfolge, in der du die Optionen gesehen hast, die Sprache, was andere, die diese Einwilligung gegeben haben, über dich vorhersagen und wie sie auf deine Stimme reagieren, und ob ein Dilemma deinen Namen enthielt, fließen ein. Aus gesendeten Spielen und Ligen fließen keine Reaktionen, Antwortzeiten oder „Gutes Dilemma“ ein. Von dem, was du allein abstimmst, beim Dilemma des Tages, im Katalog, auf der Website oder über einen Link, fließen das Dilemma, deine Stimme, die Sprache und wo du abgestimmt hast ein und beim Dilemma des Tages deine Vorhersage der Weltverteilung. Jedes Spiel fließt ein, wenn seine Daten aus dem Spiel gelöscht werden, etwa 24 Stunden nach seinem Ende, und nur wenn du diese Einwilligung dann gegeben hast und beim Spielen 18 oder älter warst; deshalb fließt auch ein Spiel ein, das in den 23 Stunden vor deiner Einwilligung geendet hat. Eine allein abgegebene Stimme fließt im Moment des Abstimmens ein, und nur wenn du diese Einwilligung schon gegeben hast und 18 oder älter bist. Diese Forschungsdaten werden getrennt von den Daten des Spiels gespeichert, mit einer zufälligen Kennung, die nur wir mit dir verbinden können. Sie enthalten weder deinen Spitznamen noch deinen Avatar, deine E-Mail, die Kennung deines Geräts oder deines Kontos, deine IP-Adresse oder deine Region, und davon, wann du gespielt oder abgestimmt hast, bleiben nur das Datum und die Tageszeit. Es sind pseudonymisierte Daten, keine anonymen. Von einem privaten Dilemma fließt nur seine Kennung ein, nicht der Text. Von jemandem, der diese Einwilligung nicht gegeben hat, fließt nichts ein, auch nicht, was die anderen über diese Person vorhergesagt oder wie sie auf sie reagiert haben. Wir zählen außerdem, wie oft jede Einwilligung gegeben, nicht gegeben oder widerrufen wird, mit dem Zeitpunkt und der Sprache und ohne etwas, das dich identifiziert; wenn du der Nutzungsanalyse widersprichst, zählen wir dich nicht.',
        '- Um deine Forschungsdaten an Unternehmen zu lizenzieren, die dafür zahlen, mit ihnen Modelle künstlicher Intelligenz zu trainieren und zu bewerten, nur wenn du zusätzlich eine weitere ausdrückliche Einwilligung gibst, die ebenfalls freiwillig ist (Art. 6 Abs. 1 lit. a und Art. 9 Abs. 2 lit. a DSGVO): dieselben Daten, mit einem anderen Pseudonym für jedes Unternehmen. Diese Einwilligung besteht nur, solange du die zur Forschung gibst, und sie wird nicht angeboten, wenn dein Browser das Signal Global Privacy Control sendet.',
        '- Um dich wiederzuerkennen, aufgrund der Nutzungsbedingungen (Art. 6 Abs. 1 lit. b): eine anonyme Kennung deines Geräts und wann du die App zuletzt geöffnet hast.',
        '- Wenn du ein Konto erstellst, um dir das Konto bereitzustellen, aufgrund der Nutzungsbedingungen (Art. 6 Abs. 1 lit. b): deine E-Mail, die Firebase Authentication (Google) speichert, und welche anonymen Kennungen deiner Geräte darin zusammengeführt wurden. Wir nutzen deine E-Mail, um dir den Link zum Anmelden zu schicken, von noreply@thelever.app über Hostinger; um dich über deine Daten zu informieren; um zu prüfen, dass du es bist, wenn du uns etwas zu ihnen fragst; und um dir mitzuteilen, was wir zu deinen Meldungen oder deinen Inhalten entscheiden. Wenn du dich auf einem Gerät in deinem Konto anmeldest, geht das, was dieses Gerät hatte, in das Konto über, wir löschen seine anonyme Kennung aus Firebase Authentication, und das Konto speichert, dass sie dir gehörte.',
        '- Für die tägliche Erinnerung: jedes Mal, wenn du über das Dilemma des Tages abstimmst, die Zeitzone und die Sprache deines Geräts und dass wir dir die Erinnerung schon angeboten haben, um sie dir nur einmal anzubieten und dich zu deiner Uhrzeit und in deiner Sprache zu erinnern, auf Grundlage des berechtigten Interesses (Art. 6.1.f), dem du widersprechen kannst, indem du uns mit deinem Code für Anfragen schreibst; und, wenn du sie einschaltest, weil du uns darum bittest (Art. 6.1.b), die Mitteilungsadresse, die dein Browser uns gibt, mit ihren Schlüsseln, den letzten Tag, an dem wir dich erinnert haben, und wie viele Mitteilungen hintereinander du nicht geöffnet hast. Jede Mitteilung geht verschlüsselt über den Mitteilungsdienst deines Browsers (von Google, Apple oder Mozilla, je nachdem, welchen du nutzt), der nicht lesen kann, was sie sagt. Du schaltest sie in den Einstellungen aus, wann du willst, und sie schaltet sich von selbst aus nach 7 Mitteilungen hintereinander, die du nicht geöffnet hast, oder wenn dein Browser sie nicht mehr annimmt.',
        '- Wenn du Dilemmas schreibst, um sie zu speichern und damit du sie spielen kannst, aufgrund der Nutzungsbedingungen (Art. 6 Abs. 1 lit. b): den Text und die Optionen jedes Dilemmas und jeder Version, die du speicherst, seine Einordnung, seine Übersetzungen, dass du es geschrieben hast und wann, was der automatische Filter gesagt hat und, wenn er Zweifel hatte, die Entscheidung unseres Teams mit ihren Gründen. Aus den Spielen, in denen jedes Dilemma gespielt wird, speichern wir, wie viele jede Option gewählt haben und welche Reaktionen es bekam, ohne Angabe, wer abgestimmt oder wer reagiert hat, um dir seine Statistiken zu zeigen. Ein Dilemma kann von anderen Personen handeln: Die Regeln verlangen, dass es sie nicht identifiziert, und der Filter prüft das.',
        '- Wenn du ein Dilemma im Katalog veröffentlichst, um es den Spielenden anzubieten, aufgrund der Nutzungsbedingungen (Art. 6 Abs. 1 lit. b): wo es steht (in Prüfung, in Erkundung, im Katalog oder entfernt) und was der Filter und unser Team entschieden haben. Um zu wissen, ob es gefällt, zählen wir, wie viele Personen es gespielt haben und wie viele ihm „Gutes Dilemma“ gegeben haben. Wenn wir dich daran hindern, Dilemmas zu erstellen, speichern wir auch diese Entscheidung mit ihren Gründen.',
        '- Um dir Neuigkeiten oder Werbung per E-Mail zu schicken, nur mit deiner Einwilligung (Art. 6 Abs. 1 lit. a DSGVO und Art. 21 LSSI), um die wir dich gesondert bitten würden und die du jederzeit widerrufen könntest. Heute schicken wir keine.',
        '- Um den Dienst vor Missbrauch und automatischen Programmen zu schützen, aufgrund berechtigten Interesses (Art. 6 Abs. 1 lit. f): Jedes Mal, wenn du hereinkommst, prüft Firebase App Check mit reCAPTCHA Enterprise von Google, dass die Anfrage von der echten App kommt; dafür analysiert Google technische Daten deines Browsers und deiner Nutzung der Seite und speichert darin ein Token und ein Cookie, wie die Cookie-Richtlinie der App erklärt.',
        '- Um das Gesetz zum Alter einzuhalten (Art. 6 Abs. 1 lit. c): dein Geburtsjahr und, wenn du dieses Jahr oder später 18 wirst, der Monat; und deine Region (Europäischer Wirtschaftsraum, übrige Welt oder ein Land, in dem TheLever nicht verfügbar ist), die wir mit einer Datenbank auf unserem eigenen Server aus deiner IP-Adresse ableiten, IP Geolocation by DB-IP (db-ip.com, Lizenz CC BY 4.0). TheLever speichert deine IP nicht; unser Anmeldedienst, Firebase Authentication (Google), protokolliert sie einige Wochen lang zur Sicherheit.',
        '- Um nachweisen zu können, was du akzeptiert hast (Art. 6 Abs. 1 lit. c und Art. 7 Abs. 1): welche Version der Bedingungen und der Einwilligung du wann akzeptiert hast und wann du sie widerrufen hast.',
        '- Um die Nutzung zu messen und das Spiel zu verbessern, aufgrund berechtigten Interesses (Art. 6 Abs. 1 lit. f): wann du die App zum ersten Mal geöffnet hast und über welchen Link du gekommen bist (zum Beispiel den eines Plakats oder die Einladung in einen Raum); wann du einen Raum erstellst oder den Raum von jemand anderem betrittst; wann ein Spiel beginnt und endet und mit wie vielen Spielenden; wann wir dir am Ende eines Spiels in einem Raum anbieten, die App zu installieren, und ob du sie von dort aus installierst; wann du am Ende eines Spiels in einem Raum TheLever mit einer anderen Gruppe teilen willst und ob die Nachricht über das Teilen-Menü deines Geräts weitergegeben, kopiert oder nicht verschickt wurde, aber nicht, an wen du sie sendest; wann du allein über das Dilemma des Tages abstimmst und in welcher Stimmung; wann du den Katalog öffnest und wann du allein über ein Dilemma des Katalogs, der Website oder eines mit dir geteilten Links abstimmst; wann du ein Spiel an die Gruppe sendest, mit seiner Frist, ob es ein weiteres an dieselbe Gruppe ist und ob es aus einem Raum kommt, in einem solchen Spiel deinen Spitznamen wählst, es zu Ende beantwortest, den Link eines Spiels teilst, das aus einem Raum kommt, oder die Gruppe daran erinnerst, dass noch Stimmen fehlen oder dass das Ergebnis da ist, und wann es geschlossen wird, warum, wie lange es gedauert hat und mit wie vielen Mitgliedern, ohne den Link des Spiels; und wie lange du und die Gruppe für jedes Dilemma zum Antworten braucht, was mit dem Spiel gelöscht wird. Ohne deine Stimmen, deine Vorhersagen oder deine Reaktionen, und ohne Cookies: Unser Server zeichnet es auf. Der erste Besuch wird aufgezeichnet, bevor du widersprechen konntest. Du kannst unter Einstellungen → Datenschutz und Daten → Deine Berechtigungen widersprechen: Dann zeichnen wir es nicht mehr auf und löschen die Ereignisse, die wir hatten; die Zeiten der noch gespeicherten Spiele werden mit ihnen gelöscht. Außerdem erhöhen wir beim ersten Öffnen der App die Zahl der ersten Aufrufe aus deinem Land um eins; das Land leiten wir für das Alter aus deiner IP-Adresse ab. Diese Zahl enthält weder deine Kennung noch deine IP, und wir verbinden sie nicht mit dir. Ein Widerspruch oder das Löschen deiner Daten ändert sie daher nicht.',
        '- Auf derselben Grundlage und mit derselben Möglichkeit zu widersprechen, in den Ligen: wann du eine erstellst, mit den Dilemmas des Tages, die sie spielt; wann du einer beitrittst oder zurückgeholt wirst und wann du sie verlässt oder herausgenommen wirst; wann du eines ihrer Dilemmas des Tages beantwortest, mit wie vielen Mitgliedern es spielen; und wann du die Liga erinnerst, wer fehlt. Ohne den Link der Liga, deine Stimmen oder deine Vorhersagen.',
        '- Für die Werbung, mit deiner Einwilligung (Art. 6 Abs. 1 lit. a DSGVO und Art. 22.2 LSSI): die Cookies und Kennungen des Werbenetzwerks, je nachdem, was du im Cookie-Manager von Google wählst. Was die App auf deinem Gerät speichert und wie du das änderst, steht in der Cookie-Richtlinie der App (thelever.app/de/cookies-der-app).',
        '- Zur Moderation (rechtliche Pflicht aus dem Gesetz über digitale Dienste und berechtigtes Interesse an einem sicheren Dienst, Art. 6 Abs. 1 lit. c und f): das Dilemma oder der Spitzname, den du meldest, der Grund und dein Kommentar, ohne dass jemand in der Gruppe erfährt, dass du es gemeldet hast; wenn dein Spitzname gemeldet wird, der Spitzname und unsere Entscheidung; wenn du über die Website rechtswidrige Inhalte meldest, was du uns schreibst und, wenn du sie uns gibst, dein Name und deine E-Mail, damit wir dir antworten können; und die Mitteilungen zu jeder Entscheidung.',
        '- Um deine Anfragen zu bearbeiten (Art. 6 Abs. 1 lit. c): deine E-Mail, dein Anliegen und der Code für Anfragen, den wir dir beim ersten Öffnen der App geben und den du unter Einstellungen → Datenschutz und Daten → Deine Daten siehst.',
        '- Damit eine Löschung nicht rückgängig gemacht wird, wenn wir eine Sicherung wiederherstellen (Art. 6 Abs. 1 lit. c und Art. 17): deine anonyme Kennung, der Grund der Löschung und wann du sie beantragt hast und wann sie abgeschlossen war.',
        '- Um zu erfahren, was du von TheLever hältst, und es zu verbessern, aufgrund berechtigten Interesses (Art. 6 Abs. 1 lit. f): die Bewertung, was du verbessern würdest, und den Kommentar, die du uns unter „Sag uns deine Meinung“ gibst, wo du sie uns gegeben hast (am Ende eines Spiels, beim Ergebnis des Dilemmas des Tages oder in den Einstellungen), die Sprache, die Stimmung des Spiels oder des Dilemmas des Tages und die Version der App, verknüpft mit deiner Kennung. Sie zu geben ist freiwillig, und dein Kommentar braucht keine personenbezogenen Daten über dich oder andere. Wann wir dich danach fragen, wird mit den Nutzungsdaten aufgezeichnet, auf derselben Grundlage und mit derselben Möglichkeit zu widersprechen. Du kannst widersprechen, dass wir deine Meinung speichern, indem du uns mit deinem Code für Anfragen schreibst, und wir löschen sie.',
        '- Wenn du uns mit einer Spende auf Ko-fi unterstützt (Ko-fi Labs Limited, Vereinigtes Königreich): Ko-fi gibt uns deinen Namen oder Nutzernamen, deine E-Mail, den Betrag und die Nachricht, die du schreibst. Wir nutzen sie, um deine Spende abzuwickeln und dir zu danken, aufgrund berechtigten Interesses (Art. 6 Abs. 1 lit. f), und um unsere steuerlichen Pflichten zu erfüllen (Art. 6 Abs. 1 lit. c). Wir verbinden sie nicht mit deiner Kennung oder mit irgendetwas, das du in der App tust. Ko-fi und wer die Zahlung abwickelt (PayPal oder Stripe) verarbeiten deine Daten in eigener Verantwortung, nach ihren eigenen Richtlinien.',
      ],
    },
    {
      heading: 'Was deine Gruppe sieht',
      paragraphs: [
        'In einem namentlichen Raum sieht deine Gruppe bei der Auflösung, was du gewählt hast, wie viele deine Stimme erraten haben und deine Reaktionen, und am Ende deinen Platz und die Titel des Spiels, die aus den Stimmen, Vorhersagen und Reaktionen entstehen. In einem anonymen Raum sieht niemand deine Stimme oder deine Vorhersage: nur, wie viele jede Option gewählt haben, und wenn weniger als 3 Personen abgestimmt haben, nicht einmal das. Wenn du allein abstimmst, sieht niemand deine Stimme: nur die weltweite Zählung, ohne Namen, ab 20 Antworten. Beim Dilemma des Tages erscheint die Zählung ab 5 Antworten und wird jede Stunde veröffentlicht, nur wenn es mindestens 5 neue Antworten gibt, damit niemand durch den Vergleich zweier Veröffentlichungen eine Stimme erraten kann.',
        'Ein an die Gruppe gesendetes Spiel lässt sich nur über seinen Link öffnen, der einen langen Code enthält, der unmöglich zu erraten ist, und ohne Konto: Alle, die den Link haben, können es öffnen, die Spitznamen und Avatare seiner Mitglieder sehen, wer fertig ist und wer nicht mitspielt, und einen Spitznamen wählen, den noch niemand gewählt hat, auch nachdem es geschlossen wurde. Wenn es geschlossen wird, sieht jede Person, die einen Spitznamen gewählt hat, das Ergebnis: in einem namentlichen Spiel, was jede Person gewählt hat; in einem anonymen nur, wie viele jede Option gewählt haben. Teile den Link deshalb nur mit deiner Gruppe. Die Linkvorschau in einem Chat zeigt nur seinen Namen, falls es einen hat, den Spitznamen der Person, die es sendet, die Stimmung, wie viele Dilemmas es hat, ob es nur für Personen ab 18 ist und, solange es offen ist, wann es geschlossen wird. Die Person, die es sendet, schreibt die Spitznamen der anderen: Wenn du in einem gesendeten Spiel vorkommst, das du nicht geöffnet hast, haben wir nur diesen Spitznamen und den Avatar, den er bekommen hat, und beide werden mit dem Spiel gelöscht. Anders ist es am Ende eines Spiels in einem Raum: Dort können alle Spielenden mit „Morgen weiter“ ein weiteres an die Gruppe senden. Seine Mitglieder sind alle, die in diesem Raum sind, und alle, die dort gespielt haben und schon gegangen sind, mit dem Spitznamen und dem Avatar, die sie hatten. Bis jemand den jeweiligen Spitznamen wählt, speichern wir außerdem, wem er gehört, damit diese Person das Spiel auf ihrer Startseite findet und ohne Auswahl hineinkommt.',
        'Auch eine Liga öffnet sich nur mit ihrem Link, der nicht zu erraten ist. Vor dem Beitritt sieht, wer ihn hat, ihren Namen, welche Dilemmas des Tages sie spielt, den Spitznamen der Person, die sie verwaltet, und die Spitznamen und Avatare ihrer Mitglieder, außer die Liga spielt Pikant und die Person hat angegeben, unter 18 zu sein. Drinnen sehen die Mitglieder jeden Tag, wer geantwortet hat, aber nicht was, und wer pausiert. Wer ein Dilemma des Tages beantwortet hat, sieht seine Auflösung beim aktuellen Stand: wie die Mitglieder abgestimmt haben, die die Person vorhergesagt hat und die schon geantwortet haben, was diese übereinander vorhergesagt haben, wer wen erraten hat und die vorläufigen Punkte; die Stimme von jemandem, der später beitritt, sieht sie erst, nachdem sie sie vorhergesagt hat. Um Mitternacht der Liga sehen alle Mitglieder die vollständige Auflösung mit den endgültigen Punkten. Die Wochenwertung ist jederzeit zu sehen. Wenn die Woche abgeschlossen ist, sehen alle Mitglieder außerdem die Titel der Woche: welches Paar gegenseitig die Stimmen am besten erraten hat, wer am häufigsten mit der Minderheit oder mit der Mehrheit gestimmt hat und wessen Stimmen am häufigsten oder am seltensten erraten wurden, mit der Angabe, wie oft von wie vielen Malen, und ohne irgendeine Stimme. Das Ergebnis der Welt steht nicht in der Liga: Es ist getrennt zu sehen, beim Dilemma des Tages. Deine Stimme zum Dilemma des Tages ist in allen deinen Ligen dieselbe, auch wenn du sie allein abgegeben hast. Wer die Liga verwaltet, sieht außerdem, wen sie herausgenommen hat; wer herausgenommen wird, spielt nicht mehr und kann nicht über den Link zurück, aber der Spitzname bleibt gespeichert, falls die Person zurückgeholt wird.',
        'In der Weltrangliste des Dilemmas des Tages sieht jeder Spieler für jede Woche, wie viele Spieler Punkte haben, und die ersten 20 mit ihren Punkten und dem Spitznamen und Avatar, die sie gewählt haben, oder „Anonym“, wenn sie keine gewählt haben. Du siehst außerdem deinen Platz und deine Punkte. Die Punkte sagen nur, wie nah jede Vorhersage der Weltverteilung kam, nicht, wie jemand abgestimmt hat.',
        'Wenn du ein Dilemma von dir in eine Runde setzt, weiß bis zur Auflösung niemand im Raum, wer es hineingesetzt hat. In einem namentlichen Raum sagt die Auflösung, dass es von dir ist; in einem anonymen sagt sie es nicht. Nur du kannst die Karte eines Dilemmas von dir teilen. Bei jedem Dilemma von dir siehst du, wie viele Spiele und Antworten es hat und seine meistgenutzten Reaktionen, und die Verteilung der Stimmen erst ab 20 Antworten und nicht, wenn fast alle dasselbe gewählt haben, damit niemand ableiten kann, was jede Person gewählt hat. Diese Verteilung ändert sich nur alle 20 neuen Antworten. Wenn du ein Dilemma veröffentlichst, können alle Spielenden es lesen und spielen, und der Katalog sagt nicht, wer es geschrieben hat.',
        'Alle Spielenden können außerhalb des Raums eine Karte mit dem Ergebnis teilen: Die persönliche zeigt die Spitznamen der anderen nur, wenn die teilende Person das auswählt, und die der Gruppe zeigt nur die Verteilung, ohne Namen. Die Karte des Dilemmas des Tages zeigt das Ergebnis der Welt und sagt nur, wie du abgestimmt hast, wenn du es wählst, und die Karte des Mentalisten der Woche zeigt den Namen der Liga und die Spitznamen und Punkte ihrer Wertung, ohne Stimmen.',
        'Deinen Verlauf siehst nur du. Er speichert die Spitznamen und Plätze der anderen Spielenden jedes Spiels, so wie ihr sie alle am Ende gesehen habt.',
        'Niemand in deiner Gruppe sieht, ob du die Einwilligung zur Forschung oder die zur Lizenz für deine Daten gegeben hast.',
      ],
    },
    {
      heading: 'Minderjährige',
      paragraphs: [
        'Zum Spielen musst du im Europäischen Wirtschaftsraum mindestens 16 und in der übrigen Welt 18 Jahre alt sein. Spielende mit 16 und 17 Jahren spielen nur Dilemmas, die zu ihrem Alter passen, betreten keine Räume mit Dilemmas ab 18, und ihre Werbung wird nie personalisiert. Wenn das Alter, das du angibst, unter dem Mindestalter liegt, speichern wir nur dein Geburtsjahr, den Monat, falls du ihn angegeben hast, deine Region, wann du die App zuletzt geöffnet hast, deinen Code für Anfragen und den Eintrag deines ersten Besuchs, damit du auf diesem Gerät nicht spielen kannst, und, wenn du ein Konto erstellt hast, seine E-Mail, und löschen das nach 24 Monaten, in denen du die App nicht öffnest. Wenn wir auf anderem Weg erfahren, dass jemand das Mindestalter nicht erreicht, löschen wir seine Daten. Sie sehen auch nicht das pikante Dilemma des Tages und können keine pikanten Ligen erstellen oder ihnen beitreten und auch keine Dilemmas ab 18 speichern oder Dilemmas im Katalog veröffentlichen. Spieler mit 16 und 17 Jahren erscheinen in der Weltrangliste des Klassischen, mit dem Spitznamen und Avatar, die sie wählen, oder als „Anonym“, und sehen die des Pikanten nicht. Die Einwilligung zur Forschung und die zur Lizenz für deine Daten werden erst ab 18 Jahren erfragt, und aus einem Spiel, das du mit unter 18 gespielt hast, fließt nichts in die Forschung ein.',
      ],
    },
    {
      heading: 'Automatisierte Entscheidungen',
      paragraphs: [
        'Die App lässt dich nicht spielen, wenn das Alter, das du angibst, das Mindestalter deiner Region nicht erreicht oder wenn du in einem Land bist, in dem sie nicht verfügbar ist. Wenn du glaubst, dass das ein Fehler ist, schreib uns, und ein Mensch prüft es.',
        'Der automatische Filter prüft jedes Dilemma, das du schreibst, bevor es gespeichert wird, und noch einmal, wenn du es veröffentlichst, und kann es ablehnen, wenn es gegen die Regeln der Nutzungsbedingungen verstößt. Er nennt dir in diesem Moment die Regel und die Tatsachen, und wenn er Zweifel hat, entscheidet eine Person aus unserem Team. Die Entscheidung betrifft nur dieses Dilemma. Wenn du nicht einverstanden bist, schreib uns, und ein Mensch prüft sie. Ob ein veröffentlichtes Dilemma in den Katalog kommt, entscheidet eine automatische Berechnung danach, wie viele Personen es gespielt und wie viele ihm „Gutes Dilemma“ gegeben haben.',
        'Wir treffen keine andere automatisierte Entscheidung über dich.',
      ],
    },
    {
      heading: 'Mit wem wir deine Daten teilen',
      paragraphs: [
        'Deine Daten werden in unserem Auftrag, mit Vertrag und nur zur Erbringung des Dienstes verarbeitet, von Google Cloud und Firebase (Google), die die App, ihre Datenbank und die Anmeldung hosten; von Hostinger, das unsere E-Mails hostet und versendet, auch den Link zum Anmelden in deinem Konto; und von Anthropic, das die Dilemmas, die du schreibst, prüft, einordnet und übersetzt und die Begründung einer Moderationsentscheidung in deine Sprache übersetzt. Anthropic erhält nur den Text und die Optionen des Dilemmas, ohne Angabe, wer es geschrieben hat, und nutzt sie nicht, um seine Modelle zu trainieren. Der Cookie-Manager ist der von Google, und das Werbenetzwerk und seine Partner verarbeiten ihre Cookies als eigene Verantwortliche, nur wenn du zustimmst. Außerdem müssen wir Daten an Behörden geben, wenn das Gesetz es verlangt.',
        'Nur wenn du die Einwilligung zur Forschung gegeben hast, übergeben wir deine Forschungsdaten unter Pseudonym an Forschende, mit einer Vereinbarung, die ihnen verbietet, jemanden identifizieren zu wollen. Offen veröffentlicht werden nur Gesamtzahlen, in denen niemand erkennbar ist. Nur wenn du zusätzlich die zur Lizenz für deine Daten gegeben hast, lizenzieren wir sie an Unternehmen, die dafür zahlen, mit ihnen Modelle künstlicher Intelligenz zu trainieren und zu bewerten. Bevor ein Unternehmen sie erhält, sagen wir dir, welches es ist und wofür es sie will, und es erhält sie nicht ohne deine Bestätigung. Per Vertrag dürfen sie nicht versuchen, dich zu identifizieren, deine Daten mit anderen zusammenzuführen, sie für Werbung, Überwachung oder politische Beeinflussung zu nutzen oder sie weiterzuverkaufen. Ohne diese Einwilligungen verkaufen wir deine Daten nicht und übergeben sie niemandem für die Forschung.',
        'Wenn TheLever den Inhaber wechselt, zum Beispiel wenn es eine Gesellschaft wird, gehen deine Daten an den neuen Inhaber über, damit er dir weiter denselben Dienst bietet, mit denselben Zwecken und Garantien (Art. 21 LOPDGDD). Wir sagen es dir vorher in der App, und du kannst uns bitten, sie vorher zu löschen.',
      ],
    },
    {
      heading: 'Übermittlungen außerhalb des Europäischen Wirtschaftsraums',
      paragraphs: [
        'Google und Anthropic können Daten in den Vereinigten Staaten verarbeiten: Google auf Grundlage des Datenschutzrahmens EU-USA und der Standardvertragsklauseln der Europäischen Kommission; Anthropic auf Grundlage derselben Klauseln, die Teil seines Vertrags sind. Hostinger speichert unsere E-Mails in der Europäischen Union. Die Mitteilungsdienste der Browser können außerhalb der Europäischen Union sein und erhalten nur die Mitteilungsadresse deines Browsers und die verschlüsselte Mitteilung. Forschende und Unternehmen, die Forschungsdaten außerhalb des Europäischen Wirtschaftsraums erhalten, erhalten sie in einem Land mit Angemessenheitsbeschluss der Europäischen Kommission oder mit deren Standardvertragsklauseln.',
      ],
    },
    {
      heading: 'Wie lange wir deine Daten speichern',
      paragraphs: [
        '- Was du in einem Spiel antwortest: weniger als 24 Stunden nach dem Schließen des Raums, außer dem, was dein Verlauf speichert. Von einem Dilemma, das ein Spieler geschrieben hat, bleibt nur, wie viele jede Option gewählt haben, und seine Reaktionen, ohne Namen, für seine Statistiken.',
        '- Ein an die Gruppe gesendetes Spiel, mit den Spitznamen seiner Mitglieder und dem, was ihr antwortet: weniger als 24 Stunden, nachdem es geschlossen wird, wenn alle fertig sind, wenn seine Frist abläuft, die höchstens eine Woche beträgt, oder wenn die Person, die es sendet, es früher schließt. Solange sonst niemand geantwortet hat, kann die Person, die es sendet, es löschen, und es wird sofort gelöscht.',
        '- Deine Stimme zum Dilemma des Tages: bis 24 Stunden nach dem Ende dieses Tages überall auf der Welt; danach bleibt sie nur in der Zählung der Welt, ohne Namen, zusammen mit der Markierung, dass du schon abgestimmt hast.',
        '- Was ihr in einer Liga antwortet und wer nicht geantwortet hat: weniger als 24 Stunden nach dem Abschluss jedes Tages, um ihre Mitternacht. Die Punkte jedes Tages und was die Titel der Woche zählen, bis die folgende Woche abgeschlossen ist. Die Liga, mit ihrem Namen und den Spitznamen und Avataren ihrer Mitglieder, bis 30 Tage vergehen, ohne dass jemand antwortet. Wenn du eine Liga verlässt, werden dein Spitzname und deine Antwort dieses Tages sofort gelöscht, und wenn du die einzige verbliebene Person warst, wird die ganze Liga gelöscht.',
        '- Deine Punkte in der Weltrangliste: bis 8 Wochen, nachdem ihre Woche überall auf der Welt geendet hat. Der Spitzname und der Avatar, mit denen du darin erscheinst: bis du sie änderst, wir sie durch die Moderation entfernen, du deine Daten löschst, du die Einwilligung zum Spiel widerrufst oder du die App 24 Monate lang nicht öffnest.',
        '- Die tägliche Erinnerung: bis du deine Daten löschst oder 24 Monate lang die App nicht öffnest. Die Mitteilungsadresse deines Browsers, bis du die Erinnerung ausschaltest oder sie sich von selbst ausschaltet.',
        '- Deine „Gutes Dilemma“ und der Vermerk, dass du allein abgestimmt hast: bis du die Löschung deiner Daten verlangst, widersprichst oder 24 Monate die App nicht öffnest.',
        '- Dein Alter, deine Region, dein Code für Anfragen und was du akzeptiert hast: solange du die App nutzt, und wenn du deine Daten löschst, ein minimaler Nachweis dessen, was du akzeptiert hast, für 3 Jahre.',
        '- Dein Konto, mit seiner E-Mail und den Kennungen, die darin zusammengeführt wurden: bis du deine Daten löschst oder 24 Monate die App nicht öffnest.',
        '- Dein Verlauf: auf deinem Gerät, bis du deine Daten oder die des Browsers löschst oder dich von deinem Konto abmeldest; in deinem Konto, bis du deine Daten löschst, die Einwilligung zum Spiel widerrufst oder 24 Monate die App nicht öffnest.',
        '- Dein Spitzname und dein Platz im Verlauf der anderen: bis du deine Daten löschst oder die Einwilligung zum Spiel widerrufst; danach erscheinst du als „Spieler“.',
        '- Deine Dilemmas, mit ihren Versionen, ihren Übersetzungen und ihren Statistiken: bis du sie löschst, deine Daten löschst oder 24 Monate die App nicht öffnest. Wenn jemand eines gemeldet hatte, entfernen wir es beim Löschen und bewahren seinen Text ohne jede Verbindung zu dir zusammen mit der Meldung auf. Wenn du ein öffentliches löschst, entfernen wir es aus dem Spiel und bewahren seinen Text auf; wenn es noch veröffentlicht ist, wenn du deine Daten löschst oder diese 24 Monate vergehen, bleibt es im Spiel. In beiden Fällen ohne jede Verbindung zu dir. Wenn wir dich daran hindern, Dilemmas zu erstellen, bewahren wir die Entscheidung auf, bis wir sie aufheben, du deine Daten löschst oder diese 24 Monate vergehen.',
        '- Deine Forschungsdaten: bis du die Einwilligung zur Forschung widerrufst oder deine Daten löschst, und höchstens 5 Jahre, nachdem das jeweilige Spiel oder die jeweilige allein abgegebene Stimme eingeflossen ist. Wenn du sie widerrufst oder deine Daten löschst, werden sie spätestens innerhalb eines Monats gelöscht. Wenn du 24 Monate die App nicht öffnest, löschen wir, was die zufällige Kennung dieser Daten mit dir verbindet, und sie bleiben ohne jede Verbindung zu dir. Bereits veröffentlichte Gesamtzahlen bleiben. Was du auf die beiden Einwilligungen geantwortet hast und wann, wird wie alles andere gespeichert, was du akzeptiert hast.',
        '- Nutzungsdaten mit deiner Kennung: 13 Monate; danach nur Summen, die dich nicht identifizieren.',
        '- Deine Meinung: 13 Monate ab dem Zeitpunkt, an dem du sie uns gibst, es sei denn, du löschst vorher deine Daten oder widersprichst.',
        '- Die Zahl der ersten Aufrufe der App nach Land: 24 Monate.',
        '- Meldungen, Hinweise auf rechtswidrige Inhalte, Moderationsentscheidungen und ihre Mitteilungen, deine Anfragen mit unseren Antworten und das Register deiner Löschungen: 3 Jahre. Wenn du deine Daten löschst, haben die Meldungen und Hinweise, die du gemacht hast, keinerlei Verbindung mehr zu dir.',
        '- Deine Cookie-Auswahl: was der Cookie-Manager von Google festlegt, höchstens 13 Monate.',
        '- Die Daten einer Spende: so lange, wie das Steuerrecht es verlangt, in der Regel 4 Jahre.',
        '- Was wir löschen, bleibt einige Tage in den Sicherungen: 7 Tage in unseren und bis zu 180 in denen von Firebase. In der Zwischenzeit wird es für nichts genutzt.',
      ],
    },
    {
      heading: 'Deine Rechte',
      paragraphs: [
        'Du kannst Auskunft über deine Daten verlangen, sie berichtigen, löschen, ihre Nutzung einschränken, sie mitnehmen und ihrer Verarbeitung widersprechen. Unter Einstellungen → Datenschutz und Daten kannst du selbst:',
        '- Unter „Deine Berechtigungen“ die Einwilligung zum Spiel jederzeit widerrufen, ohne dass das die bisherige Verarbeitung berührt: Du kannst dann keine Räume erstellen oder betreten, bis du sie erneut gibst, und wir löschen, was du in den noch nicht gelöschten Spielen geantwortet hast, und den Verlauf in deinem Konto; deine „Gutes Dilemma“ und die Vermerke deiner Einzelabstimmungen bleiben. Außerdem der Nutzungsanalyse widersprechen.',
        '- Unter „Meine Daten löschen“ deine Daten löschen: Dein Gerät ist sofort wie neu, und wir löschen alles, was mit deiner Kennung verbunden ist, und, wenn du ein Konto hast, das Konto mit seiner E-Mail und allem, was damit verbunden ist, innerhalb weniger Stunden und spätestens innerhalb eines Monats, außer dem minimalen Nachweis dessen, was du akzeptiert hast, und dem deiner Löschung.',
        'Unter Einstellungen → Datenschutz und Daten → Forschung kannst du die Einwilligung zur Forschung oder nur die zur Lizenz für deine Daten jederzeit widerrufen, ohne dass das die bisherige Verarbeitung berührt, und du spielst genauso weiter. Widerrufst du die zur Forschung, wird auch die Lizenz widerrufen, deine Forschungsdaten werden spätestens innerhalb eines Monats gelöscht, und wir sagen denen, die sie schon erhalten haben, dass sie sie löschen sollen; bereits veröffentlichte Gesamtzahlen lassen sich nicht zurückziehen. Widerrufst du nur die Lizenz, fallen deine Daten aus künftigen Lizenzen heraus, und wir sagen denen, die sie schon erhalten haben, dass sie sie löschen sollen; ein bereits damit trainiertes Modell lässt sich nicht „enttrainieren“. Gibst du die Einwilligung zur Forschung erneut, fließen deine Spiele und deine allein abgegebenen Stimmen mit einer anderen Kennung ein.',
        'Wenn du die Einwilligung zum Spiel widerrufst oder deine Daten löschst, wird dein Spitzname in den Räumen, die noch gespeichert sind, zu „Spieler“, und in an die Gruppe gesendeten Spielen löschen wir, was du geantwortet hast, und dein Spitzname wird zu „Spieler“ und ist wieder frei. In deinen Ligen löschen wir deinen Spitznamen, deine Antworten, was die anderen über dich vorhergesagt haben, deine Punkte und was die Titel der Woche über dich zählen, und wenn du eine verwaltet hast, geht sie an die Person, die am längsten dabei ist. Deine Stimme zum Dilemma des Tages wird ebenfalls gelöscht und zählt ohne Namen weiter in der Zählung der Welt. Im Verlauf der anderen wird dein Spitzname zu „Spieler“. Außerdem verlässt du die Weltrangliste: Wir löschen deine Punkte, deinen Spitznamen und deinen Avatar. Wenn du deine Daten löschst, werden außerdem die Einwilligung zur Forschung und die zur Lizenz widerrufen, mit denselben Folgen, wie wenn du sie selbst widerrufst.',
        'Für alles andere, etwa eine Kopie deiner Daten oder die Berichtigung deines Alters, schreib an privacidad@thelever.app mit dem Code, den du unter Einstellungen → Datenschutz und Daten → Deine Daten siehst: Nur so wissen wir, dass die Anfrage von dir stammt. Wenn du uns nur über die Website etwas gemeldet hast, schreib uns von der E-Mail-Adresse, die du uns gegeben hast. Wir antworten innerhalb von höchstens einem Monat. Die Kopie enthält deine Punkte für jeden Tag und jede Woche in der Weltrangliste und den Spitznamen und Avatar, mit denen du darin erscheinst. Sie enthält auch die Meinungen, die du uns gegeben hast. Und sie enthält, was du auf die Einwilligung zur Forschung und auf die zur Lizenz für deine Daten geantwortet hast, sowie deine Forschungsdaten.',
        'Wenn du meinst, dass wir deine Daten nicht richtig behandelt haben, kannst du dich bei der spanischen Datenschutzbehörde (aepd.es) oder bei der Behörde deines Landes beschweren.',
      ],
    },
    {
      heading: 'Wenn du außerhalb der Europäischen Union bist',
      paragraphs: [
        'Vorerst ist TheLever im Vereinigten Königreich nicht verfügbar. In den Vereinigten Staaten teilen wir deine personenbezogenen Daten ohne deine Einwilligung nicht für Werbung und lizenzieren sie nicht, und wenn dein Browser das Signal Global Privacy Control sendet, personalisieren wir deine Werbung nicht und bieten dir die Lizenz für deine Daten nicht an.',
      ],
    },
    {
      heading: 'Sicherheit und Änderungen',
      paragraphs: [
        'Wir verschlüsseln die Daten bei der Übertragung und im Ruhezustand, gewähren nur den nötigsten Zugriff, speichern deine IP nicht in unseren Datenbanken und löschen Spiele automatisch. Bei einer Datenpanne, die dich betrifft, informieren wir dich und die AEPD, wenn das Gesetz es verlangt.',
        'Wenn wir diese Erklärung wesentlich ändern, sagen wir es dir in der App, bevor es dich betrifft, und wenn die Änderung deine Einwilligung braucht, bitten wir dich erneut darum.',
      ],
    },
  ],
};

/** The cookies policy of the app: what it keeps on the device, which its privacy policy links to. */
export const appCookies: OwnPage = {
  title: 'Cookies der App',
  description:
    'Was die App von TheLever auf deinem Gerät speichert, wofür und wie du änderst, was du akzeptierst.',
  updated: COOKIES_UPDATED,
  sections: [
    {
      heading: 'Was sie sind',
      paragraphs: [
        'Cookies sind kleine Dateien, die eine Website oder eine App in deinem Browser speichert und später wieder liest. Diese Richtlinie nennt auch ähnliche Techniken „Cookies“, etwa den lokalen Speicher des Browsers, den die App fast immer nutzt.',
      ],
    },
    {
      heading: 'Was sie speichert, ohne dich zu fragen',
      paragraphs: [
        'Nur das, was für das Spiel unerlässlich ist oder um sich zu merken, was du wählst, und das das Gesetz nicht von einer Einwilligung abhängig macht (Art. 22.2 des spanischen LSSI). Fast alles gehört TheLever. Was Firebase und reCAPTCHA Enterprise von Google gehört, stellt uns die Anmeldung bereit und schützt den Dienst vor automatischen Programmen, und was du im Cookie-Manager antwortest, speichert der Manager von Google.',
      ],
      table: {
        headers: ['Name', 'Von wem', 'Wofür', 'Dauer'],
        rows: [
          [
            'firebaseLocalStorageDb',
            'Firebase Authentication (Google)',
            'Deine Sitzung: die anonyme Kennung deines Geräts oder, wenn du dich in deinem Konto angemeldet hast, das Konto mit seiner E-Mail',
            'Bis du deine Daten oder die des Browsers löschst',
          ],
          [
            'firebase-app-check-database',
            'Firebase App Check (Google)',
            'Der Nachweis, dass Anfragen von der echten App kommen und nicht von einem automatischen Programm',
            'Einige Stunden; danach wird ein neuer angefordert',
          ],
          [
            'firebase-heartbeat-database',
            'Firebase (Google)',
            'An welchen Tagen das Firebase-SDK genutzt wurde und seine Version, die Google erhält, um seinen Dienst zu pflegen',
            'Bis du die Daten des Browsers löschst',
          ],
          [
            '_GRECAPTCHA (auf google.com)',
            'reCAPTCHA Enterprise (Google)',
            'Das Risiko bewerten, dass hinter der Nutzung der App ein automatisches Programm steckt',
            '6 Monate',
          ],
          ['thelever.language', 'TheLever', 'Die Sprache, die du gewählt hast', 'Ebenso'],
          ['thelever.muted', 'TheLever', 'Ob du den Ton ausgeschaltet hast', 'Ebenso'],
          [
            'thelever.cookieConsentAnswered',
            'TheLever',
            'Dass du dem Cookie-Manager schon geantwortet hast',
            'Ebenso',
          ],
          [
            'thelever.personalisedAds',
            'TheLever',
            'Ob Werbung personalisiert werden darf, je nachdem, was du akzeptiert hast',
            'Ebenso',
          ],
          [
            'thelever.lastNickname',
            'TheLever',
            'Der letzte Spitzname, mit dem du gespielt hast, um ihn dir vorzuschlagen',
            'Ebenso',
          ],
          [
            'thelever.playedDilemmas',
            'TheLever',
            'Die Dilemmas, die du gespielt hast, ohne deine Stimmen, damit sie sich nicht wiederholen und auf Wunsch im Katalog ausgeblendet werden',
            'Bis du deine Daten oder die des Browsers löschst oder dich von deinem Konto abmeldest',
          ],
          [
            'thelever.history',
            'TheLever',
            'Der Verlauf deiner Spiele, um ihn dir zu zeigen',
            'Bis du deine Daten oder die des Browsers löschst oder dich von deinem Konto abmeldest',
          ],
          [
            'thelever.sentGameSeen.…',
            'TheLever',
            'Welche Ergebnisse von an die Gruppe gesendeten Spielen du schon gesehen hast, damit wir dich nicht erneut benachrichtigen',
            'Bis du deine Daten oder die des Browsers löschst',
          ],
          [
            'thelever.sentGameRemoved.…',
            'TheLever',
            'Die an die Gruppe gesendeten Spiele, die du von der Startseite entfernt hast, damit wir sie dir dort nicht zeigen',
            'Bis du deine Daten oder die des Browsers löschst',
          ],
          [
            'thelever.signInEmail',
            'TheLever',
            'Die E-Mail, für die du den Link zum Anmelden angefordert hast, um dich beim Öffnen anzumelden',
            'Bis du den Link öffnest',
          ],
          [
            'thelever.signInReturn',
            'TheLever',
            'Wo du warst, als du den Link angefordert hast, um beim Öffnen dorthin zurückzukehren',
            'Bis du deine Daten oder die des Browsers löschst',
          ],
          [
            'thelever.pendingMerge und thelever.pendingSignOut',
            'TheLever',
            'Die einmalige Erlaubnis, das, was dein Gerät hatte, in dein Konto zu übertragen, oder das, was du beim Abmelden akzeptiert hast, falls es im Moment nicht möglich war',
            'Bis sie genutzt wird, beim nächsten Öffnen der App',
          ],
          [
            'thelever.worldVote.…',
            'TheLever',
            'Was du allein abgestimmt und vorhergesagt hast, um dir das weltweite Ergebnis zu zeigen',
            'Bis du deine Daten oder die des Browsers löschst',
          ],
          [
            'thelever.installOfferClosedAt und thelever.lastFinishedGameAt',
            'TheLever',
            'Wann du das Angebot, die App zu installieren, geschlossen und wann du dein letztes Spiel beendet hast, damit es nicht zu früh wiederkommt',
            'Ebenso',
          ],
          [
            'sw.js und das Abo der Mitteilungen',
            'TheLever',
            'Das Programm, das die Mitteilungen der täglichen Erinnerung anzeigt, und die Mitteilungsadresse deines Browsers, nur wenn du sie einschaltest',
            'Bis du die Browserdaten löschst',
          ],
          [
            'thelever.supportCardClosed',
            'TheLever',
            'Dass du die Karte zur Unterstützung von TheLever geschlossen hast',
            'Ebenso',
          ],
          [
            'thelever.feedbackRequest',
            'TheLever',
            'Welches Spiel oder Dilemma des Tages du zuerst beendet hast und ob wir dich schon nach deiner Meinung gefragt haben, um ab dem zweiten danach zu fragen und nicht noch einmal',
            'Ebenso',
          ],
          [
            'thelever.accessCode',
            'TheLever',
            'Der Zugangscode, solange die App nicht für alle offen ist',
            'Bis du die Daten des Browsers löschst',
          ],
          [
            'thelever.toldAnonymous',
            'TheLever',
            'Dass wir dir schon gesagt haben, dass der Raum anonym ist',
            'Bis du den Tab schließt',
          ],
          [
            'thelever.historyPaths',
            'TheLever',
            'Wo du im Tab schon warst, damit dich der Schritt zurück an die richtige Stelle bringt',
            'Ebenso',
          ],
          [
            'thelever.playApp',
            'TheLever',
            'Dass der Tab von der App aus Google Play geöffnet wurde',
            'Ebenso',
          ],
          [
            'frimousse/data/…',
            'TheLever',
            'Die Emojis der Reaktionsauswahl in deiner Sprache, damit sie nicht bei jedem Öffnen neu geladen werden',
            'Bis du deine Daten oder die des Browsers löschst',
          ],
          [
            'frimousse/metadata/…',
            'TheLever',
            'Welche Emojis dein Browser anzeigen kann',
            'Bis du den Tab schließt',
          ],
          [
            'FCCDCF',
            'Cookie-Manager von Google',
            'Speichern, was du im Manager antwortest',
            '13 Monate',
          ],
        ],
      },
    },
    {
      heading: 'Was deine Einwilligung braucht',
      paragraphs: [
        'Alles andere, und nur wenn du es im Cookie-Manager von Google akzeptierst, der dich beim ersten Besuch fragt:',
        '- Die Statistiken des Managers selbst (FCNEC, von Google, 365 Tage).',
        '- Die Werbung. Heute zeigt die App keine. Wenn sie welche zeigt, nutzen Google AdSense und seine Partner Cookies, um sie anzuzeigen und zu messen und, wenn du 18 Jahre oder älter bist und zustimmst, um sie zu personalisieren; wenn dein Browser das Signal Global Privacy Control sendet, wird sie nicht personalisiert. Sie wird nicht anhand deiner Stimmen ausgewählt, und bevor sie kommt, ergänzt diese Richtlinie ihre Cookies.',
        'Wir nutzen keine Analyse-Cookies: Was wir von der Nutzung messen, zeichnet unser Server auf, wie die Datenschutzerklärung der App erklärt. Das Firebase-SDK speichert allerdings, an welchen Tagen es genutzt wurde, und seine Version, wie die Tabelle sagt, ohne etwas von dem, was du im Spiel tust.',
      ],
    },
    {
      heading: 'Wie du änderst, was du akzeptierst',
      paragraphs: [
        'Unter Einstellungen → Datenschutz und Daten → Cookies und Werbung öffnest du den Cookie-Manager von Google erneut und änderst, was du akzeptiert hast, so leicht wie beim ersten Mal.',
        'Alles andere löschst du mit Einstellungen → Datenschutz und Daten → Meine Daten löschen, das dein Gerät wie neu macht: Wenn du ohne Konto spielst, behandelt dich die App wie ein neues Gerät. Was Firebase App Check, das Firebase-SDK, reCAPTCHA und der Cookie-Manager speichern, sowie der Zugangscode, bleibt, bis es abläuft oder bis du die Daten des Browsers in seinen Einstellungen löschst.',
      ],
    },
    {
      heading: 'Dritte und Übermittlungen',
      paragraphs: [
        'Firebase und reCAPTCHA Enterprise von Google verarbeiten in unserem Auftrag deine Sitzung und die Prüfung, dass du die echte App nutzt. Google und die Werbepartner, die du akzeptierst, nutzen ihre Cookies als eigene Verantwortliche; der Cookie-Manager folgt dem Transparency and Consent Framework von IAB Europe und zeigt dir, wer sie sind und wofür jeder deine Daten nutzt.',
        'Google kann Daten außerhalb des Europäischen Wirtschaftsraums verarbeiten, auf Grundlage des Datenschutzrahmens EU-USA und der Standardvertragsklauseln der Europäischen Kommission.',
      ],
    },
    {
      heading: 'Mehr Informationen',
      paragraphs: [
        'Wie wir deine Daten verarbeiten, steht in der Datenschutzerklärung der App. Bei Fragen schreib an privacidad@thelever.app.',
      ],
    },
  ],
};
