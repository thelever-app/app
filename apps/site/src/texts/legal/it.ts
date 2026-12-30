import type { OwnPage } from '../site-texts.ts';

const UPDATED = '24 dicembre 2026';
const COOKIES_UPDATED = '24 dicembre 2026';
const PRIVACY_UPDATED = '30 dicembre 2026';

/** The terms of use of the app, version 5, which the first access asks to accept. */
export const terms: OwnPage = {
  title: 'Condizioni d’uso',
  description:
    'Le condizioni per giocare a TheLever: chi può giocare, come funziona e quali sono le regole.',
  updated: UPDATED,
  sections: [
    {
      heading: 'Chi fornisce il servizio',
      paragraphs: [
        'TheLever è un servizio di {owner}. I dati completi sono nelle note legali. Per qualsiasi cosa, scrivi a privacidad@thelever.app: rispondiamo in spagnolo e in inglese.',
      ],
    },
    {
      heading: 'Che cos’è TheLever',
      paragraphs: [
        'TheLever è un gioco gratuito per giocare in gruppo a dilemmi morali dal browser. Si paga con la pubblicità. Accettando queste condizioni accetti un accordo con noi; come trattiamo i tuoi dati lo spiega l’informativa sulla privacy dell’app.',
      ],
    },
    {
      heading: 'Chi può giocare',
      paragraphs: [
        'Devi avere almeno 16 anni se sei nello Spazio economico europeo e 18 se sei altrove. Dichiarare un’età falsa viola queste condizioni.',
        'TheLever non è disponibile in alcuni paesi: quelli soggetti a sanzioni dell’Unione europea che riguardano tutto il paese, la Russia, la Cina, il Brasile e, per ora, il Regno Unito.',
        'Puoi giocare senza account, con un identificativo anonimo del tuo dispositivo, o creare un account con la tua email, a cui accedi da qualsiasi dispositivo con un link che ti inviamo. Sei responsabile di ciò che si fa dal tuo dispositivo e dal tuo account, quindi non condividere quel link. Chi accede a un account gioca con l’età dichiarata in esso, quindi non lasciare accedere al tuo nessuno che non abbia quell’età.',
      ],
    },
    {
      heading: 'Come funziona il gioco',
      paragraphs: [
        'In ogni stanza, il gruppo risponde agli stessi dilemmi nello stesso momento e scopre il risultato di ciascuno. In una stanza nominale tutti vedono cosa ha votato ciascuno; in una stanza anonima solo quanti hanno scelto ogni opzione. Ciò che rispondi in una partita si cancella entro 24 ore dalla chiusura della stanza, salvo ciò che conserva la tua cronologia.',
        'I dilemmi possono trattare temi duri. I dilemmi +18 si giocano solo nelle stanze con dilemmi +18, dove possono entrare solo i maggiori di 18 anni. I dilemmi compromettenti, la cui risposta sincera può metterti in imbarazzo davanti a qualcuno della stanza, si giocano solo nelle stanze anonime e solo se chi organizza la stanza li attiva.',
        'Con un account, puoi scrivere i tuoi dilemmi. Quando li crei sono privati: solo tu li metti nei turni delle tue stanze, e i giocatori di quelle stanze li leggono quando li giocano. Prima di salvare ogni dilemma, e ogni volta che lo modifichi, un filtro automatico controlla che rispetti le regole, e l’app lo classifica (categoria, tag, se è +18 e se è compromettente) e lo traduce in tutte le lingue dell’app. Se il filtro ha dubbi, decide una persona del nostro team prima che si possa giocare. Se hai meno di 18 anni, non puoi salvare un dilemma +18.',
        'Se hai 18 anni o più, puoi pubblicare un tuo dilemma nel catalogo. Quando lo pubblichi, il filtro lo controlla di nuovo in tutte le lingue, e lo esamina una persona del nostro team se il filtro ha dubbi o se usa lo spazio «qualcuno del gruppo». Una volta pubblicato, possono giocarlo persone di tutto il mondo, senza che il catalogo dica chi l’ha scritto: prima esce in alcune partite e, a partire da 50 persone che l’hanno giocato, entra nel catalogo quando è piaciuto abbastanza. Puoi renderlo di nuovo privato o cancellarlo quando vuoi. Se ne modifichi il testo, la nuova versione rifà lo stesso percorso.',
      ],
    },
    {
      heading: 'Regole',
      paragraphs: [
        'Usando TheLever ti impegni a non usare soprannomi con contenuti illegali, d’odio, molesti, che umilino qualcuno o con dati di altre persone; a non cercare di scoprire cosa ha votato ciascuno in una stanza anonima; e a non usare programmi automatici, sovraccaricare il servizio, aggirare le restrizioni di età o di paese, né accedere a dati o parti del sistema che non sono per te.',
        'Nei dilemmi che scrivi, inoltre, ti impegni a non inserire contenuti offensivi, d’odio o molesti; contenuti vietati anche per gli adulti, come quelli sessuali con minori, l’incitamento alla violenza o al terrorismo e qualsiasi altro contenuto illegale; contenuti sessuali, umilianti o violenti rivolti a qualcuno del gruppo, nemmeno attraverso lo spazio «qualcuno del gruppo»; né nomi o dettagli che identifichino persone reali.',
      ],
    },
    {
      heading: 'Moderazione e segnalazioni',
      paragraphs: [
        'Qualsiasi giocatore può segnalare un dilemma o un soprannome dalla partita, e il nostro team lo esamina. Se violi queste condizioni, possiamo sostituire il tuo soprannome con uno generico, ritirare un tuo dilemma, impedirti di creare altri dilemmi o impedirti l’accesso, e ti diremo il motivo, i fatti, la regola applicata e come fare ricorso. Se ti impediamo di creare dilemmi, puoi continuare a giocare e i tuoi dilemmi pubblici restano.',
        'Il filtro automatico rifiuta al momento del salvataggio un dilemma che viola le regole, e ti dice in quel momento la regola e i fatti: il dilemma non viene salvato, e puoi modificarlo. Se il filtro ha dubbi, il dilemma resta in revisione finché non decide una persona del nostro team, e ti mandiamo un’email con la decisione. Un dilemma che il filtro o il team non approvano quando lo pubblichi resta privato. Se non sei d’accordo con una decisione del filtro o del team, scrivici a privacidad@thelever.app e la esaminerà una persona.',
        'Chiunque, che giochi o no, può segnalare contenuti illegali scrivendo a privacidad@thelever.app, che è anche il punto di contatto per le autorità.',
      ],
    },
    {
      heading: 'Pubblicità',
      paragraphs: [
        'TheLever mostra pubblicità, ma non mentre voti, e la pubblicità non riceve nulla di ciò che voti. Viene personalizzata solo per i maggiori di 18 anni che lo accettano nel gestore dei cookie e il cui browser non invia il segnale Global Privacy Control. Non rispondiamo del contenuto della pubblicità né dei siti a cui porta, ma puoi segnalarci qualsiasi pubblicità inappropriata.',
      ],
    },
    {
      heading: 'Ciò che è nostro',
      paragraphs: [
        'Il nome e il marchio TheLever, il suo design e i dilemmi scritti dal nostro team sono nostri, salvo diversa licenza indicata. Il codice dell’app è aperto, con licenza AGPL-3.0, su github.com/thelever-app. Gli avatar sono creati con DiceBear.',
        'I dilemmi che scrivi sono tuoi. Finché li conserviamo, ci permetti, gratuitamente, di conservarli, esaminarli, classificarli, tradurli e mostrarli ai giocatori delle stanze in cui li metti, solo per fornirti il servizio. Se cancelli un dilemma, lo cancelliamo; se qualcuno lo aveva segnalato, lo ritiriamo e ne conserviamo il testo, senza alcun legame con te, per il tempo in cui conserviamo le segnalazioni.',
        'Se pubblichi un dilemma nel catalogo, resta tuo, ma ci dai inoltre, gratuitamente e per tutto il mondo, due permessi non esclusivi su ogni versione che pubblichi e sulle sue traduzioni. Il primo è usarla nel gioco e mostrarla a qualsiasi giocatore finché è pubblica. Il secondo è pubblicarla, insieme a risultati aperti, con la licenza Creative Commons Attribuzione 4.0 Internazionale (CC BY 4.0), che permette a chiunque di copiarla e adattarla citando TheLever, senza il tuo nome. Finora non ne abbiamo pubblicata nessuna così; se stiamo per pubblicarne una tua, ti avviseremo prima. Da quel momento quella versione non si può più ritirare, anche se cancelli il dilemma o il tuo account.',
        'Se cancelli un dilemma pubblico, lo ritiriamo dal gioco e ne conserviamo il testo, senza alcun legame con te. Se cancelli i tuoi dati o il tuo account mentre è ancora pubblicato, resta nel gioco, anch’esso senza quel legame.',
      ],
    },
    {
      heading: 'Disponibilità e responsabilità',
      paragraphs: [
        'TheLever è gratuito e viene offerto così com’è. Cerchiamo di farlo funzionare bene, ma può avere errori o interruzioni, e possiamo modificare, sospendere o chiudere il servizio, avvisandoti con un preavviso ragionevole in caso di chiusura.',
        'Non rispondiamo dei danni che non dipendano da nostro dolo o colpa grave, nei limiti consentiti dalla legge. Nulla di ciò limita i diritti che ti riconosce il diritto dei consumatori. Sei responsabile dei soprannomi che usi e dei dilemmi che scrivi.',
      ],
    },
    {
      heading: 'Smettere di giocare',
      paragraphs: [
        'Puoi smettere di usare TheLever quando vuoi e cancellare i tuoi dati in Impostazioni → Privacy e dati → Elimina i miei dati; se hai un account, si cancella anche l’account. Se violi queste condizioni in modo grave o ripetuto, possiamo impedirti l’accesso, con la motivazione prevista nella parte sulla moderazione.',
      ],
    },
    {
      heading: 'Modifiche a queste condizioni',
      paragraphs: [
        'Se le modifichiamo in modo importante, te lo diremo nell’app e dovrai accettarle di nuovo prima di continuare a giocare. Se non le accetti, puoi chiederci di cancellare i tuoi dati.',
      ],
    },
    {
      heading: 'Legge applicabile',
      paragraphs: [
        'Queste condizioni sono regolate dalla legge spagnola. Se sei un consumatore, puoi agire davanti ai tribunali del tuo domicilio e conservi la tutela delle norme sui consumatori del tuo paese. Versione 5.',
      ],
    },
  ],
};

/** The privacy policy of the app, which the game consent links to. */
export const appPrivacy: OwnPage = {
  title: 'Privacy dell’app',
  description:
    'Quali dati tratta l’app di TheLever per giocare, su quale base, per quanto tempo e quali sono i tuoi diritti.',
  updated: PRIVACY_UPDATED,
  sections: [
    {
      heading: 'Chi è il titolare',
      paragraphs: [
        'TheLever è un progetto di {owner}. Per qualsiasi cosa sui tuoi dati, scrivi a privacidad@thelever.app. Rispondiamo in spagnolo e in inglese.',
      ],
    },
    {
      heading: 'L’essenziale',
      paragraphs: [
        'Per giocare serve il tuo consenso esplicito, perché ciò che voti nei dilemmi morali può rivelare le tue convinzioni e, in alcuni dilemmi, qualcosa della tua vita privata. Ciò che rispondi in una partita si cancella entro 24 ore dalla chiusura della stanza, salvo ciò che conserva la tua cronologia, e, in una partita inviata al gruppo, tra 24 e 25 ore dopo la sua chiusura. Le tue partite e i tuoi voti individuali si usano nella ricerca, e i tuoi dati si concedono in licenza, solo se dai per ciascuna cosa un consenso esplicito a parte, che è facoltativo e si chiede a partire dai 18 anni. Se non lo dai, ciò che voti si usa solo per giocare. La pubblicità non riceve ciò che voti. Il tuo voto al dilemma del giorno si cancella 24 ore dopo che quel giorno finisce in tutto il mondo, e ciò che rispondete in una lega tra 24 e 25 ore dopo la chiusura di ogni giorno. Puoi giocare senza account o crearne uno con la tua email: con un account, la tua cronologia delle partite si conserva anche lì finché non cancelli i tuoi dati o revochi il consenso del gioco. I tuoi punti della classifica mondiale del dilemma del giorno si conservano fino a 8 settimane dopo la fine di ogni settimana.',
      ],
    },
    {
      heading: 'Quali dati trattiamo, perché e su quale base',
      paragraphs: [
        '- Per giocare, con il tuo consenso esplicito (art. 6.1.a e 9.2.a GDPR): il tuo soprannome e il tuo avatar; i tuoi voti, le tue previsioni del voto degli altri o della ripartizione del gruppo, le tue reazioni e i tuoi punti; se un dilemma parlava di te; e l’ordine in cui hai visto le opzioni. In una partita inviata al gruppo, inoltre, il suo nome se chi la invia gliene dà uno, i soprannomi dei suoi membri, che scrive chi la invia o che, se viene da una stanza, sono quelli che avevano lì, quale di essi hai scelto sul tuo dispositivo, il suo termine, se hai finito di risponderle e se hai detto che non giochi o chi la invia ha smesso di aspettarti.',
        '- Per giocare il dilemma del giorno, con lo stesso consenso: il tuo voto, il giorno e la sua atmosfera e, se lo voti da solo, la tua previsione della percentuale del mondo che voterà ogni opzione. Uno stesso voto vale per il risultato del mondo e per tutte le tue leghe. In una lega, inoltre, il suo nome, quali dilemmi del giorno gioca (il Classico, il Piccante o entrambi) e il fuso orario del dispositivo di chi l’ha creata, che ne fissa la mezzanotte; i nickname e gli avatar dei membri, quando è entrato ciascuno, l’ultimo giorno in cui ha risposto e se è in pausa; chi la gestisce e chi ha tolto; ciò che risponde ogni membro a ogni dilemma del giorno, anche ciò che prevede dopo su chi entra più tardi; chi non ha risposto ogni giorno; e i punti di ogni giorno, con ciò che contano i titoli della settimana: se ogni membro ha votato con la minoranza o con la maggioranza e se ha indovinato o no ogni previsione, senza il voto.',
        '- Per la classifica mondiale del dilemma del giorno, con lo stesso consenso: la tua previsione della ripartizione del mondo anche quando la fai dopo aver risposto in una lega, e se hai già visto il risultato mondiale di quel giorno, perché dopo non puoi più farla da una lega; i punti della tua previsione di ogni giorno, fissati quando quel giorno finisce in tutto il mondo, e la loro somma di ogni settimana; e, se li scegli, il soprannome e l’avatar con cui ci compari.',
        '- Per votare da solo un dilemma del sito, con lo stesso consenso: il tuo voto si somma al risultato mondiale senza che conserviamo cosa hai votato, salvo nei dati di ricerca se dai il consenso di ricerca.',
        '- Per non ripeterti i dilemmi, con lo stesso consenso: il tuo dispositivo conserva l’elenco dei dilemmi che hai giocato, senza i tuoi voti, e lo invia quando entri in una stanza, che lo usa solo per preparare le partite e lo cancella con la stanza, o quando invii una partita al gruppo, che lo usa solo per sceglierne i dilemmi e non lo conserva. Lo invia anche quando cerchi nel catalogo con il filtro «Solo quelli che non hai giocato»: lo usiamo solo per lasciare quei dilemmi fuori dai risultati e non lo conserviamo.',
        '- Per valutare quali dilemmi piacciono e perché nessuno conti due volte nel risultato mondiale, in base al legittimo interesse (art. 6.1.f): i tuoi «Bel dilemma», con la versione del dilemma che ti è piaciuta, conservati a parte dalla stanza, e il segno che hai già votato da solo un dilemma, senza il tuo voto. Non dicono cosa hai scelto né rivelano le tue convinzioni, quindi non dipendono dal consenso del gioco e restano se lo revochi. Puoi opporti scrivendoci con il tuo codice per le richieste, e li cancelliamo. Quel segno si conserva anche quando voti il dilemma del giorno, da solo o in una lega, con queste stesse regole.',
        '- Per conservare la tua cronologia delle partite, con lo stesso consenso: alla fine di ogni partita in una stanza, la data, la variante, la classifica con il soprannome, l’avatar e la posizione di ogni giocatore, i tuoi voti e, in una stanza nominale, quanti hanno scelto ogni opzione, senza ciò che ha votato ciascuno degli altri. Si conserva sul tuo dispositivo e, se hai un account, anche nel tuo account, che la conserva anche se la stanza viene cancellata. In una stanza nominale, quella ripartizione resta anche nella cronologia degli altri giocatori e, in un gruppo piccolo o se avete votato tutti la stessa cosa, lascia vedere cosa ha votato ciascuno, come l’avete visto tutti nella partita.',
        '- Per la ricerca su come si decide in gruppo davanti ai dilemmi morali, solo se hai 18 anni o più e dai un consenso esplicito a parte, che è facoltativo (art. 6.1.a e 9.2.a GDPR): delle tue partite nelle stanze, anche in quelle anonime, nelle partite inviate al gruppo e nelle leghe, i tuoi voti o perché non hai votato, le tue previsioni, le tue reazioni, quanto ci metti a rispondere e i tuoi «Bel dilemma» del risultato, con i dati della partita, come quanti eravate, e di ogni dilemma. Entrano anche l’ordine in cui hai visto le opzioni, la lingua, ciò che prevede di te e come reagisce al tuo voto chi ha dato questo consenso, e se un dilemma conteneva il tuo nome. Delle partite inviate e delle leghe non entrano reazioni, tempi di risposta né «Bel dilemma». Di ciò che voti da solo, nel dilemma del giorno, nel catalogo, sul sito o da un link, entrano il dilemma, il tuo voto, la lingua e da dove hai votato e, nel dilemma del giorno, la tua previsione della ripartizione del mondo. Ogni partita entra quando i suoi dati si cancellano dal gioco, circa 24 ore dopo la chiusura, e solo se in quel momento hai dato questo consenso e avevi 18 anni o più quando l’hai giocata; per questo entra anche una partita chiusa nelle 23 ore prima di darlo. Un voto individuale entra nel momento in cui voti, e solo se hai già dato questo consenso e hai 18 anni o più. Questi dati di ricerca si conservano a parte da quelli del gioco, con un identificativo casuale che solo noi possiamo collegare a te. Non portano il tuo soprannome, il tuo avatar, la tua email, l’identificativo del tuo dispositivo né quello del tuo account, il tuo IP né la tua regione, e di quando hai giocato o votato restano solo la data e la fascia della giornata. Sono dati pseudonimizzati, non anonimi. Di un dilemma privato entra solo l’identificativo, senza il testo. Di chi non ha dato questo consenso non entra nulla, nemmeno ciò che gli altri hanno previsto su quella persona o le loro reazioni verso di lei. Contiamo anche quante volte ogni consenso viene dato, non dato o revocato, con il momento e la lingua e senza nulla che ti identifichi; se ti opponi all’analisi d’uso, non ti contiamo.',
        '- Per concedere in licenza i tuoi dati di ricerca ad aziende che pagano per usarli per addestrare e valutare modelli di intelligenza artificiale, solo se dai in più un altro consenso esplicito, anch’esso facoltativo (art. 6.1.a e 9.2.a GDPR): quegli stessi dati, con uno pseudonimo diverso per ogni azienda. Questo consenso esiste solo finché dai quello di ricerca, e non viene offerto se il tuo browser invia il segnale Global Privacy Control.',
        '- Per riconoscerti, in base alle condizioni d’uso (art. 6.1.b): un identificativo anonimo del tuo dispositivo e quando hai aperto l’app l’ultima volta.',
        '- Se crei un account, per fornirti l’account, in base alle condizioni d’uso (art. 6.1.b): la tua email, che conserva Firebase Authentication (Google), e quali identificativi anonimi dei tuoi dispositivi sono stati riuniti in esso. Usiamo la tua email per inviarti il link per accedere, da noreply@thelever.app tramite Hostinger; per avvisarti sui tuoi dati; per verificare che sei tu se ci chiedi qualcosa su di essi; e per comunicarti cosa decidiamo sulle tue segnalazioni o sui tuoi contenuti. Quando accedi al tuo account da un dispositivo, ciò che quel dispositivo aveva passa all’account, cancelliamo il suo identificativo anonimo da Firebase Authentication e l’account conserva che era tuo.',
        '- Per il promemoria quotidiano: ogni volta che voti il dilemma del giorno, il fuso orario e la lingua del tuo dispositivo e il fatto che ti abbiamo già offerto il promemoria, per offrirtelo una sola volta e avvisarti alla tua ora e nella tua lingua, sulla base del legittimo interesse (art. 6.1.f), al quale puoi opporti scrivendoci con il tuo codice per le richieste; e, se lo attivi, perché ce lo chiedi (art. 6.1.b), l’indirizzo per le notifiche che ci dà il tuo browser con le sue chiavi, l’ultimo giorno in cui ti abbiamo avvisato e quante notifiche di fila non hai aperto. Ogni notifica passa cifrata dal servizio di notifiche del tuo browser (di Google, Apple o Mozilla, secondo quello che usi), che non può leggere cosa dice. Lo disattivi quando vuoi in Impostazioni, e si disattiva da solo dopo 7 notifiche di fila non aperte o se il tuo browser smette di accettarle.',
        '- Se scrivi dilemmi, per conservarli e permetterti di giocarli, in base alle condizioni d’uso (art. 6.1.b): il testo e le opzioni di ogni dilemma e di ogni versione che salvi, la sua classificazione, le sue traduzioni, il fatto che l’hai scritto tu e quando, cosa ha detto il filtro automatico e, se ha avuto dubbi, la decisione del nostro team con i suoi motivi. Delle partite in cui si gioca ogni dilemma conserviamo quanti hanno scelto ogni opzione e quali reazioni ha avuto, senza chi ha votato né chi ha reagito, per mostrarti le sue statistiche. Un dilemma può parlare di altre persone: le regole chiedono che non le identifichi, e il filtro lo controlla.',
        '- Se pubblichi un dilemma nel catalogo, per proporlo ai giocatori, in base alle condizioni d’uso (art. 6.1.b): a che punto è (in revisione, in esplorazione, nel catalogo o ritirato) e cosa hanno deciso il filtro e il nostro team. Per sapere se piace, contiamo quante persone l’hanno giocato e quante gli hanno dato «Bel dilemma». Se ti impediamo di creare dilemmi, conserviamo anche quella decisione con i suoi motivi.',
        '- Per inviarti novità o pubblicità via email, solo con il tuo consenso (art. 6.1.a GDPR e art. 21 LSSI), che ti chiederemmo a parte e che potresti revocare quando vuoi. Oggi non ne inviamo nessuna.',
        '- Per proteggere il servizio da abusi e programmi automatici, in base al legittimo interesse (art. 6.1.f): ogni volta che entri, Firebase App Check verifica con reCAPTCHA Enterprise di Google che la richiesta venga dall’app vera; per farlo Google analizza dati tecnici del tuo browser e di come usi la pagina, e vi conserva un token e un cookie, come spiega la politica sui cookie dell’app.',
        '- Per rispettare la legge sull’età (art. 6.1.c): il tuo anno di nascita e, se compi 18 anni quest’anno o più avanti, il mese; e la tua regione (Spazio economico europeo, resto del mondo o paese in cui TheLever non è disponibile), che deduciamo dal tuo indirizzo IP con un database sul nostro server, IP Geolocation by DB-IP (db-ip.com, licenza CC BY 4.0). TheLever non conserva il tuo IP; il nostro fornitore di accesso, Firebase Authentication (Google), lo registra per alcune settimane per sicurezza.',
        '- Per poter dimostrare ciò che hai accettato (art. 6.1.c e 7.1): quale versione delle condizioni e del consenso hai accettato e quando, e quando l’hai revocato.',
        '- Per misurare l’uso e migliorare il gioco, in base al legittimo interesse (art. 6.1.f): quando hai aperto l’app per la prima volta e da quale link sei arrivato (per esempio, quello di un manifesto o l’invito a una stanza); quando crei una stanza o entri in quella di un altro; quando una partita inizia e finisce e con quanti giocatori; quando ti proponiamo di installare l’app alla fine di una partita in una stanza e se la installi da lì; quando scegli di condividere TheLever con un altro gruppo alla fine di una partita in una stanza e se il messaggio è uscito dal menu di condivisione del dispositivo, è stato copiato o non è partito, ma non a chi lo invii; quando voti da solo il dilemma del giorno e in quale atmosfera; quando apri il catalogo e quando voti da solo un dilemma del catalogo, del sito o di un link che ti condividono; quando invii una partita al gruppo, con il suo termine, se è un’altra allo stesso gruppo e se viene da una stanza, scegli il tuo soprannome in una di esse, finisci di risponderle, condividi il link di una che viene da una stanza o ricordi al gruppo che mancano voti o che il risultato è pronto, e quando si chiude, perché, quanto è durata e con quanti membri, senza il link della partita; e quanto impiegate tu e il gruppo a rispondere a ogni dilemma, che si cancella con la partita. Senza i tuoi voti, le tue previsioni o le tue reazioni, e senza cookie: lo registra il nostro server. La prima visita si registra prima che tu abbia potuto opporti. Puoi opporti in Impostazioni → Privacy e dati → I tuoi permessi: smettiamo di registrarlo e cancelliamo gli eventi che avevamo; i tempi delle partite ancora conservate si cancellano con esse. Inoltre, quando apri l’app per la prima volta aggiungiamo uno al conteggio dei primi accessi dal tuo paese, quello che deduciamo dal tuo indirizzo IP per l’età. Questo conteggio non contiene il tuo identificativo né il tuo IP e non lo colleghiamo a te, quindi opporti o cancellare i tuoi dati non lo cambia.',
        '- Con la stessa base e lo stesso modo di opporti, nelle leghe: quando ne crei una, con i dilemmi del giorno che gioca; quando entri in una o vi rientri, e quando esci o ti tolgono; quando rispondi a uno dei suoi dilemmi del giorno, con quanti membri lo giocano; e quando avvisi la lega di chi manca. Senza il link della lega, né i tuoi voti né le tue previsioni.',
        '- Per la pubblicità, con il tuo consenso (art. 6.1.a GDPR e art. 22.2 LSSI): i cookie e gli identificativi della rete pubblicitaria, secondo ciò che scegli nel gestore dei cookie di Google. Ciò che l’app conserva sul tuo dispositivo, e come cambiarlo, è nella politica sui cookie dell’app (thelever.app/it/cookie-dell-app).',
        '- Per moderare (obbligo legale del regolamento sui servizi digitali e interesse legittimo a un servizio sicuro, art. 6.1.c e 6.1.f): il dilemma o il soprannome che segnali, il motivo e il tuo commento, senza dire a nessuno del gruppo che l’hai segnalato; se viene segnalato il tuo soprannome, il soprannome e la nostra decisione; se segnali contenuti illegali dal sito, ciò che ci racconti e, se ce li dai, il tuo nome e la tua email per risponderti; e gli avvisi di ogni decisione.',
        '- Per gestire le tue richieste (art. 6.1.c): la tua email, ciò che ci chiedi e il codice per le richieste che ti diamo quando apri l’app per la prima volta, che vedi in Impostazioni → Privacy e dati → I tuoi dati.',
        '- Perché una cancellazione non venga annullata se ripristiniamo un backup (art. 6.1.c e 17): il tuo identificativo anonimo, il motivo della cancellazione e quando l’hai chiesta e quando è terminata.',
        '- Per conoscere la tua opinione su TheLever e migliorarlo, in base al legittimo interesse (art. 6.1.f): il voto, cosa miglioreresti e il commento che ci dai in «Dacci la tua opinione», da dove ce l’hai data (alla fine di una partita, nel risultato del dilemma del giorno o nelle Impostazioni), la lingua, l’atmosfera della partita o del dilemma del giorno e la versione dell’app, collegati al tuo identificativo. Darla è facoltativo, e il tuo commento non ha bisogno di dati personali tuoi né di altre persone. Quando te la chiediamo viene registrato con i dati d’uso, con la stessa base e lo stesso modo di opporti. Puoi opporti a che conserviamo la tua opinione scrivendoci con il tuo codice per le richieste, e la cancelliamo.',
        '- Se ci sostieni con una donazione su Ko-fi (Ko-fi Labs Limited, Regno Unito): Ko-fi ci dà il tuo nome o nome utente, la tua email, l’importo e il messaggio che scrivi. Li usiamo per gestire la tua donazione e ringraziarti, in base al legittimo interesse (art. 6.1.f), e per rispettare i nostri obblighi fiscali (art. 6.1.c). Non li colleghiamo al tuo identificativo né a niente di ciò che fai nell’app. Ko-fi e chi elabora il pagamento (PayPal o Stripe) trattano i tuoi dati per conto proprio, secondo le loro politiche.',
      ],
    },
    {
      heading: 'Cosa vede il tuo gruppo',
      paragraphs: [
        'In una stanza nominale, il tuo gruppo vede nel risultato cosa hai votato, quanti hanno indovinato il tuo voto e le tue reazioni, e alla fine la tua posizione e i titoli della partita, che derivano dai voti, dalle previsioni e dalle reazioni. In una stanza anonima nessuno vede il tuo voto né la tua previsione: solo quanti hanno scelto ogni opzione e, se hanno votato meno di 3 persone, nemmeno quello. Quando voti da solo, nessuno vede il tuo voto: solo il conteggio mondiale, senza nomi, da 20 risposte. Nel dilemma del giorno, il conteggio compare da 5 risposte e si pubblica ogni ora, solo quando ci sono almeno 5 risposte nuove, perché nessuno possa dedurre un voto confrontando due pubblicazioni.',
        'Una partita inviata al gruppo si apre solo con il suo link, che contiene un codice lungo impossibile da indovinare, e senza account: chiunque abbia il link può aprirla, vedere i soprannomi e gli avatar dei suoi membri, chi ha finito e chi non gioca, e scegliere un soprannome che nessuno ha ancora scelto, anche dopo la sua chiusura. Alla chiusura, chi ha scelto un soprannome vede il risultato: in una partita nominale, cosa ha votato ciascuno; in una anonima, solo quanti hanno scelto ogni opzione. Per questo, condividilo solo con il tuo gruppo. L’anteprima del link in una chat mostra solo il suo nome se ne ha uno, il soprannome di chi la invia, l’atmosfera, quanti dilemmi ha, se è solo per maggiori di 18 anni e, finché è aperta, quando si chiude. Chi la invia scrive i soprannomi degli altri: se compari in una partita inviata che non hai aperto, abbiamo solo quel soprannome e l’avatar che gli è toccato, e si cancellano con essa. Invece, alla fine di una partita in una stanza, qualsiasi giocatore può inviarne un’altra al gruppo con «Continuare domani». I suoi membri sono le persone che sono in quella stanza e quelle che ci hanno giocato e se ne sono già andate, con il soprannome e l’avatar che avevano. Finché qualcuno non sceglie ciascun soprannome, conserviamo anche a quale giocatore appartiene, perché trovi la partita nella sua home e vi entri senza sceglierlo.',
        'Anche una lega si apre solo con il suo link, impossibile da indovinare. Prima di entrare, chi lo ha vede il suo nome, quali dilemmi del giorno gioca, il nickname di chi la gestisce e i nickname e gli avatar dei membri, salvo che la lega giochi il Piccante e abbia dichiarato meno di 18 anni. Dentro, i membri vedono ogni giorno chi ha risposto, ma non cosa, e chi è in pausa. Quando un membro risponde a un dilemma del giorno, ne vede la rivelazione così com’è in quel momento: cosa hanno votato i membri che ha previsto e che hanno già risposto, cosa hanno previsto gli uni degli altri, chi ha indovinato chi e i punti provvisori; il voto di chi entra più tardi lo vede solo dopo averlo previsto. Alla mezzanotte della lega, tutti i membri vedono la rivelazione completa con i punti definitivi. La classifica della settimana si vede in qualsiasi momento. Alla chiusura della settimana, tutti i membri vedono anche i titoli della settimana: quale coppia si è indovinata meglio il voto a vicenda, chi ha votato più spesso con la minoranza o con la maggioranza e a chi hanno indovinato di più o di meno il voto, con quante volte su quante e senza nessun voto. Il risultato del mondo non è nella lega: si vede a parte, nel dilemma del giorno. Il tuo voto al dilemma del giorno è lo stesso in tutte le tue leghe, anche se lo hai dato da solo. Chi gestisce la lega vede anche chi ha tolto; chi viene tolto smette di giocare e non può tornare dal link, ma il suo nickname si conserva nel caso venga fatto rientrare.',
        'Nella classifica mondiale del dilemma del giorno, qualsiasi giocatore vede, per ogni settimana, quanti giocatori hanno punti e i primi 20, con i loro punti e il soprannome e l’avatar che hanno scelto, o «Anonimo» se non ne hanno scelto nessuno. Tu vedi inoltre la tua posizione e i tuoi punti. I punti dicono solo quanto ogni previsione si è avvicinata alla ripartizione del mondo, non cosa ha votato qualcuno.',
        'Se metti un tuo dilemma in un turno, nessuno della stanza sa chi l’ha messo fino al risultato. In una stanza nominale, il risultato dice che è tuo; in una anonima, non lo dice. Solo tu puoi condividere la carta di un tuo dilemma. Di ogni tuo dilemma vedi quante partite e risposte ha e le sue reazioni più usate, e la ripartizione dei voti solo da 20 risposte e non quando quasi tutti hanno scelto la stessa cosa, perché nessuno possa dedurre cosa ha votato ciascuno. Quella ripartizione cambia solo ogni 20 nuove risposte. Se pubblichi un dilemma, qualsiasi giocatore può leggerlo e giocarlo, e il catalogo non dice chi l’ha scritto.',
        'Qualsiasi giocatore può condividere fuori dalla stanza una carta con il risultato: quella personale non mostra i soprannomi degli altri salvo che chi la condivide lo scelga, e quella del gruppo mostra solo la ripartizione, senza nomi. La carta del dilemma del giorno mostra il risultato del mondo e dice cosa hai votato solo se lo scegli, e quella del Mentalista della settimana mostra il nome della lega e i nickname e i punti della sua classifica, senza voti.',
        'La tua cronologia la vedi solo tu. Conserva i soprannomi e le posizioni degli altri giocatori di ogni partita, così come li avete visti tutti alla fine.',
        'Nessuno del tuo gruppo vede se hai dato il consenso di ricerca o quello della licenza dei tuoi dati.',
      ],
    },
    {
      heading: 'Minori',
      paragraphs: [
        'Per giocare bisogna avere almeno 16 anni nello Spazio economico europeo e 18 nel resto del mondo. I giocatori di 16 e 17 anni giocano solo dilemmi adatti alla loro età, non entrano nelle stanze con dilemmi +18 e la loro pubblicità non è mai personalizzata. Se l’età che dichiari non raggiunge quella minima, conserviamo solo il tuo anno di nascita, il mese se l’hai indicato, la tua regione, quando hai aperto l’app l’ultima volta, il tuo codice per le richieste e la traccia della tua prima visita, perché tu non possa giocare su quel dispositivo, e, se hai creato un account, la sua email, e li cancelliamo dopo 24 mesi senza aprire l’app. Se veniamo a sapere in un altro modo che qualcuno non ha l’età minima, cancelliamo i suoi dati. Non vedono nemmeno il dilemma del giorno Piccante e non possono creare leghe Piccanti, né entrarvi, né salvare dilemmi +18, né pubblicare dilemmi nel catalogo. I giocatori di 16 e 17 anni compaiono nella classifica mondiale del Classico, con il soprannome e l’avatar che scelgono o come «Anonimo», e non vedono quella del Piccante. Il consenso di ricerca e quello della licenza dei tuoi dati si chiedono solo a partire dai 18 anni, e di una partita che hai giocato con meno di 18 anni non entra nulla nella ricerca.',
      ],
    },
    {
      heading: 'Decisioni automatizzate',
      paragraphs: [
        'L’app non ti lascia giocare se l’età che dichiari non raggiunge la minima della tua regione o se sei in un paese in cui non è disponibile. Se pensi che sia un errore, scrivici e lo esaminerà una persona.',
        'Il filtro automatico esamina ogni dilemma che scrivi prima di salvarlo, e di nuovo se lo pubblichi, e può rifiutarlo se viola le regole delle condizioni d’uso. Ti dice in quel momento la regola e i fatti, e se ha dubbi decide una persona del nostro team. La decisione riguarda solo quel dilemma. Se non sei d’accordo, scrivici e la esaminerà una persona. Che un dilemma pubblicato entri nel catalogo lo decide un calcolo automatico, in base a quante persone l’hanno giocato e quante gli hanno dato «Bel dilemma».',
        'Non prendiamo nessun’altra decisione automatizzata su di te.',
      ],
    },
    {
      heading: 'Con chi condividiamo i tuoi dati',
      paragraphs: [
        'I tuoi dati li trattano per nostro conto, con contratto e solo per fornire il servizio, Google Cloud e Firebase (Google), che ospitano l’app, il suo database e l’accesso; Hostinger, che ospita la nostra posta e invia le nostre email, anche il link per accedere al tuo account; e Anthropic, che esamina, classifica e traduce i dilemmi che scrivi e traduce nella tua lingua la spiegazione di una decisione di moderazione. Anthropic riceve solo il testo e le opzioni del dilemma, senza chi l’ha scritto, e non li usa per addestrare i suoi modelli. Il gestore dei cookie è di Google, e la rete pubblicitaria e i suoi partner trattano i loro cookie come titolari autonomi, solo se lo accetti. Possiamo anche dover fornire dati alle autorità quando la legge lo impone.',
        'Solo se hai dato il consenso di ricerca, consegniamo i tuoi dati di ricerca, con pseudonimo, a ricercatori, con un accordo che vieta loro di provare a identificare qualcuno. In aperto si pubblicano solo totali in cui nessuno è riconoscibile. Solo se hai dato anche quello della licenza dei tuoi dati, li concediamo in licenza ad aziende che pagano per usarli per addestrare e valutare modelli di intelligenza artificiale. Prima che un’azienda li riceva ti diciamo qual è e a cosa le servono, e non li riceve senza la tua conferma. Per contratto non possono provare a identificarti, incrociare i tuoi dati con altri, usarli per pubblicità, sorveglianza o persuasione politica, né rivenderli. Senza questi consensi non vendiamo i tuoi dati né li consegniamo a nessuno per la ricerca.',
        'Se TheLever cambia titolare, per esempio diventando una società, i tuoi dati passeranno al nuovo titolare per continuare a fornirti lo stesso servizio, con le stesse finalità e garanzie (art. 21 della LOPDGDD). Te lo diremo nell’app prima del cambio e potrai chiederci di cancellarli prima.',
      ],
    },
    {
      heading: 'Trasferimenti fuori dallo Spazio economico europeo',
      paragraphs: [
        'Google e Anthropic possono trattare dati negli Stati Uniti: Google sulla base del quadro UE-USA per la protezione dei dati e delle clausole contrattuali tipo della Commissione europea; Anthropic sulla base di queste stesse clausole, che fanno parte del suo contratto. Hostinger conserva la nostra posta nell’Unione europea. I servizi di notifiche dei browser possono trovarsi fuori dall’Unione europea, e ricevono solo l’indirizzo per le notifiche del tuo browser e la notifica cifrata. I ricercatori e le aziende che ricevono dati di ricerca fuori dallo Spazio economico europeo li ricevono in un paese con una decisione di adeguatezza della Commissione europea o con le sue clausole contrattuali tipo.',
      ],
    },
    {
      heading: 'Per quanto tempo conserviamo i tuoi dati',
      paragraphs: [
        '- Ciò che rispondi in una partita: meno di 24 ore dalla chiusura della stanza, salvo ciò che conserva la tua cronologia. Di un dilemma scritto da un giocatore restano solo quanti hanno scelto ogni opzione e le sue reazioni, senza nomi, per le sue statistiche.',
        '- Una partita inviata al gruppo, con i soprannomi dei suoi membri e ciò che rispondete: tra 24 e 25 ore dopo la sua chiusura, quando finiscono tutti, quando scade il suo termine, che è al massimo di una settimana, o quando chi la invia la chiude prima. Finché nessun altro ha risposto, chi la invia può eliminarla, e si cancella subito.',
        '- Il tuo voto al dilemma del giorno: fino a 24 ore dopo che quel giorno finisce in tutto il mondo; poi resta solo nel conteggio del mondo, senza nomi, insieme al segno che lo hai già votato.',
        '- Ciò che rispondete in una lega e chi non ha risposto: tra 24 e 25 ore dopo la chiusura di ogni giorno, alla sua mezzanotte. I punti di ogni giorno e ciò che contano i titoli della settimana, finché non si chiude la settimana successiva. La lega, con il suo nome e i nickname e gli avatar dei membri, finché non passano 30 giorni senza che nessuno risponda. Se esci da una lega, il tuo nickname e la tua risposta di quel giorno si cancellano subito, e se eri l’unica persona rimasta, si cancella tutta la lega.',
        '- I tuoi punti della classifica mondiale: fino a 8 settimane dopo la fine della loro settimana in tutto il mondo. Il soprannome e l’avatar con cui ci compari: finché non li cambi, li ritiriamo per moderazione, cancelli i tuoi dati, ritiri il consenso al gioco o passano 24 mesi senza che tu apra l’app.',
        '- Il promemoria quotidiano: finché non cancelli i tuoi dati o passi 24 mesi senza aprire l’app. L’indirizzo per le notifiche del tuo browser, finché non lo disattivi o si disattiva da solo.',
        '- I tuoi «Bel dilemma» e il segno che hai votato da solo: finché non chiedi di cancellare i tuoi dati, ti opponi o passi 24 mesi senza aprire l’app.',
        '- La tua età, la tua regione, il tuo codice per le richieste e ciò che hai accettato: finché usi l’app e, se cancelli i tuoi dati, una traccia minima di ciò che hai accettato per 3 anni.',
        '- Il tuo account, con la sua email e gli identificativi riuniti in esso: finché non cancelli i tuoi dati o passi 24 mesi senza aprire l’app.',
        '- La tua cronologia: sul tuo dispositivo, finché non cancelli i tuoi dati o quelli del browser, o esci dal tuo account; nel tuo account, finché non cancelli i tuoi dati, revochi il consenso del gioco o passi 24 mesi senza aprire l’app.',
        '- Il tuo soprannome e la tua posizione nella cronologia degli altri: finché non cancelli i tuoi dati o revochi il consenso del gioco; poi compari come «Giocatore».',
        '- I tuoi dilemmi, con le loro versioni, le loro traduzioni e le loro statistiche: finché non li cancelli, non cancelli i tuoi dati o passi 24 mesi senza aprire l’app. Se qualcuno ne aveva segnalato uno, quando lo cancelli lo ritiriamo e ne conserviamo il testo, senza alcun legame con te, insieme alla segnalazione. Se ne cancelli uno pubblico, lo ritiriamo dal gioco e ne conserviamo il testo; se è ancora pubblicato quando cancelli i tuoi dati o passano quei 24 mesi, resta nel gioco. In entrambi i casi, senza alcun legame con te. Se ti impediamo di creare dilemmi, conserviamo la decisione finché non la revochiamo, non cancelli i tuoi dati o non passano quei 24 mesi.',
        '- I tuoi dati di ricerca: finché non revochi il consenso di ricerca o cancelli i tuoi dati, e al massimo 5 anni da quando entra ogni partita o ogni voto individuale. Quando lo revochi o li cancelli, si cancellano al massimo entro un mese. Se passi 24 mesi senza aprire l’app, cancelliamo ciò che collega a te l’identificativo casuale di quei dati, che restano senza alcun legame con te. I totali già pubblicati restano. Che cosa hai risposto ai due consensi e quando si conserva come il resto di ciò che hai accettato.',
        '- I dati d’uso con il tuo identificativo: 13 mesi; poi, solo totali che non ti identificano.',
        '- La tua opinione: 13 mesi da quando ce la dai, salvo che prima elimini i tuoi dati o ti opponga.',
        '- Il conteggio dei primi accessi per paese: 24 mesi.',
        '- Le segnalazioni, le notifiche di contenuti illegali, le decisioni di moderazione e i loro avvisi, le tue richieste con le nostre risposte e il registro delle tue cancellazioni: 3 anni. Se cancelli i tuoi dati, le segnalazioni e le notifiche che hai fatto restano senza alcun legame con te.',
        '- Le tue scelte sui cookie: ciò che stabilisce il gestore dei cookie di Google, al massimo 13 mesi.',
        '- I dati di una donazione: per il tempo richiesto dalla legge fiscale, in genere 4 anni.',
        '- Ciò che cancelliamo resta alcuni giorni nei backup: 7 giorni nei nostri e fino a 180 in quelli di Firebase. Nel frattempo non viene usato per nulla.',
      ],
    },
    {
      heading: 'I tuoi diritti',
      paragraphs: [
        'Puoi chiedere l’accesso ai tuoi dati, rettificarli, cancellarli, limitarne l’uso, portarli con te e opporti al loro trattamento. In Impostazioni → Privacy e dati puoi, da solo:',
        '- In «I tuoi permessi», revocare il consenso del gioco quando vuoi, senza effetto su ciò che è già stato trattato: non potrai creare stanze né entrarci finché non lo darai di nuovo, e cancelliamo ciò che hai risposto nelle partite non ancora cancellate e la cronologia del tuo account; i tuoi «Bel dilemma» e i segni dei tuoi voti da solo restano. Puoi anche opporti all’analisi d’uso.',
        '- In «Elimina i miei dati», cancellarli: il tuo dispositivo torna come nuovo subito e cancelliamo tutto ciò che è legato al tuo identificativo e, se hai un account, l’account con la sua email e ciò che è legato a esso, in poche ore, e al massimo entro un mese, tranne la traccia minima di ciò che hai accettato e quella della tua cancellazione.',
        'In Impostazioni → Informazioni → Ricerca puoi revocare quando vuoi il consenso di ricerca o solo quello della licenza dei tuoi dati, senza effetto su ciò che è già stato trattato, e giochi uguale. Se revochi quello di ricerca, si revoca anche la licenza, i tuoi dati di ricerca si cancellano al massimo entro un mese e avvisiamo chi li ha già ricevuti perché li cancelli; i totali già pubblicati non si possono ritirare. Se revochi solo la licenza, i tuoi dati escono dalle licenze future e avvisiamo chi li ha già ricevuti perché li cancelli; un modello già addestrato con essi non si può «disaddestrare». Se dai di nuovo il consenso di ricerca, le tue partite e i tuoi voti individuali entrano con un altro identificativo.',
        'Se revochi il consenso del gioco o cancelli i tuoi dati, nelle stanze ancora conservate il tuo soprannome diventa «Giocatore», e nelle partite inviate al gruppo cancelliamo ciò che hai risposto e il tuo soprannome diventa «Giocatore» e torna libero. Nelle tue leghe cancelliamo il tuo nickname, ciò che hai risposto, ciò che gli altri hanno previsto di te, i tuoi punti e ciò che contano di te i titoli della settimana, e se ne gestivi una, passa a chi ne fa parte da più tempo. Anche il tuo voto al dilemma del giorno si cancella, e continua a contare nel conteggio del mondo senza nome. Nella cronologia degli altri, il tuo soprannome diventa «Giocatore». Esci anche dalla classifica mondiale: cancelliamo i tuoi punti, il tuo soprannome e il tuo avatar. Cancellando i tuoi dati si revocano anche il consenso di ricerca e quello della licenza, con gli stessi effetti di quando li revochi tu.',
        'Per tutto il resto, come chiedere una copia dei tuoi dati o correggere la tua età, scrivi a privacidad@thelever.app con il codice che vedi in Impostazioni → Privacy e dati → I tuoi dati: è ciò che ci permette di sapere che la richiesta è tua. Se ci hai solo segnalato qualcosa dal sito, scrivici dall’email che ci hai dato. Rispondiamo entro un mese al massimo. La copia include i tuoi punti di ogni giorno e di ogni settimana nella classifica mondiale e il soprannome e l’avatar con cui ci compari. Include anche le opinioni che ci hai dato. E include che cosa hai risposto al consenso di ricerca e a quello della licenza dei tuoi dati, e i tuoi dati di ricerca.',
        'Se pensi che non abbiamo trattato bene i tuoi dati, puoi presentare reclamo all’Agenzia spagnola per la protezione dei dati (aepd.es) o all’autorità del tuo paese.',
      ],
    },
    {
      heading: 'Se sei fuori dall’Unione europea',
      paragraphs: [
        'Per ora TheLever non è disponibile nel Regno Unito. Negli Stati Uniti non condividiamo i tuoi dati personali per la pubblicità né li concediamo in licenza senza il tuo consenso, e se il tuo browser invia il segnale Global Privacy Control, non personalizziamo la tua pubblicità né ti offriamo la licenza dei tuoi dati.',
      ],
    },
    {
      heading: 'Sicurezza e modifiche',
      paragraphs: [
        'Cifriamo i dati in transito e a riposo, ne limitiamo l’accesso al minimo, non conserviamo il tuo IP nei nostri database e cancelliamo le partite da sole. In caso di violazione che ti riguardi, avviseremmo te e l’AEPD quando la legge lo richiede.',
        'Se modifichiamo questa informativa in modo importante, te lo diremo nell’app prima che ti riguardi, e se la modifica richiede il tuo consenso, te lo chiederemo di nuovo.',
      ],
    },
  ],
};

/** The cookies policy of the app: what it keeps on the device, which its privacy policy links to. */
export const appCookies: OwnPage = {
  title: 'Cookie dell’app',
  description:
    'Cosa conserva l’app di TheLever sul tuo dispositivo, perché e come cambiare ciò che accetti.',
  updated: COOKIES_UPDATED,
  sections: [
    {
      heading: 'Cosa sono',
      paragraphs: [
        'I cookie sono piccoli file che un sito o un’app conserva nel tuo browser e rilegge dopo. Questa politica chiama «cookie» anche le tecnologie simili, come l’archiviazione locale del browser, che è ciò che l’app usa quasi sempre.',
      ],
    },
    {
      heading: 'Cosa conserva senza chiederti il permesso',
      paragraphs: [
        'Solo l’indispensabile perché il gioco funzioni o per ricordare ciò che scegli, che la legge non sottopone a consenso (art. 22.2 della LSSI spagnola). Quasi tutto è di TheLever. Ciò che è di Firebase e di reCAPTCHA Enterprise, di Google, ci fornisce l’accesso e protegge il servizio dai programmi automatici, e ciò che rispondi nel gestore dei cookie lo conserva il gestore di Google.',
      ],
      table: {
        headers: ['Nome', 'Di chi', 'A cosa serve', 'Durata'],
        rows: [
          [
            'firebaseLocalStorageDb',
            'Firebase Authentication (Google)',
            'La tua sessione: l’identificativo anonimo del tuo dispositivo o, se hai effettuato l’accesso al tuo account, l’account con la sua email',
            'Finché non cancelli i tuoi dati o quelli del browser',
          ],
          [
            'firebase-app-check-database',
            'Firebase App Check (Google)',
            'La prova che le richieste vengono dall’app vera e non da un programma automatico',
            'Qualche ora; poi se ne chiede un’altra',
          ],
          [
            'firebase-heartbeat-database',
            'Firebase (Google)',
            'In quali giorni si è usato l’SDK di Firebase e la sua versione, che Google riceve per mantenere il suo servizio',
            'Finché non cancelli i dati del browser',
          ],
          [
            '_GRECAPTCHA (su google.com)',
            'reCAPTCHA Enterprise (Google)',
            'Valutare il rischio che chi usa l’app sia un programma automatico',
            '6 mesi',
          ],
          ['thelever.language', 'TheLever', 'La lingua che hai scelto', 'Idem'],
          ['thelever.muted', 'TheLever', 'Se hai tolto il suono', 'Idem'],
          [
            'thelever.cookieConsentAnswered',
            'TheLever',
            'Che hai già risposto al gestore dei cookie',
            'Idem',
          ],
          [
            'thelever.personalisedAds',
            'TheLever',
            'Se la pubblicità può essere personalizzata, secondo ciò che hai accettato',
            'Idem',
          ],
          [
            'thelever.lastNickname',
            'TheLever',
            'L’ultimo soprannome con cui hai giocato, per proportelo',
            'Idem',
          ],
          [
            'thelever.playedDilemmas',
            'TheLever',
            'I dilemmi che hai giocato, senza i tuoi voti, per non ripeterteli e per lasciarli fuori dal catalogo quando lo chiedi',
            'Finché non cancelli i tuoi dati o quelli del browser, o esci dal tuo account',
          ],
          [
            'thelever.history',
            'TheLever',
            'La tua cronologia delle partite, per mostrartela',
            'Finché non cancelli i tuoi dati o quelli del browser, o esci dal tuo account',
          ],
          [
            'thelever.sentGameSeen.…',
            'TheLever',
            'Quali risultati delle partite inviate al gruppo hai già visto, per non avvisarti di nuovo',
            'Finché non cancelli i tuoi dati o quelli del browser',
          ],
          [
            'thelever.sentGameRemoved.…',
            'TheLever',
            'Le partite inviate al gruppo che hai tolto dalla home, per non mostrartele lì',
            'Finché non cancelli i tuoi dati o quelli del browser',
          ],
          [
            'thelever.signInEmail',
            'TheLever',
            'L’email a cui hai chiesto il link per accedere, per accedere quando lo apri',
            'Finché non apri il link',
          ],
          [
            'thelever.signInReturn',
            'TheLever',
            'Dove eri quando hai chiesto il link, per tornarci quando lo apri',
            'Finché non cancelli i tuoi dati o quelli del browser',
          ],
          [
            'thelever.pendingMerge e thelever.pendingSignOut',
            'TheLever',
            'Il permesso monouso per passare al tuo account ciò che aveva il tuo dispositivo, o ciò che hai accettato quando sei uscito dall’account, se non è stato possibile sul momento',
            'Finché non viene usato, la prossima volta che apri l’app',
          ],
          [
            'thelever.worldVote.…',
            'TheLever',
            'Ciò che hai votato e previsto da solo, per mostrarti il risultato mondiale',
            'Finché non cancelli i tuoi dati o quelli del browser',
          ],
          [
            'thelever.installOfferClosedAt e thelever.lastFinishedGameAt',
            'TheLever',
            'Quando hai chiuso l’offerta di installare l’app e quando hai finito la tua ultima partita, per non riproportela troppo presto',
            'Idem',
          ],
          [
            'sw.js e l’iscrizione alle notifiche',
            'TheLever',
            'Il programma che mostra le notifiche del promemoria quotidiano e l’indirizzo per le notifiche del tuo browser, solo se lo attivi',
            'Finché non cancelli i dati del browser',
          ],
          [
            'thelever.supportCardClosed',
            'TheLever',
            'Che hai chiuso la scheda per sostenere TheLever',
            'Idem',
          ],
          [
            'thelever.feedbackRequest',
            'TheLever',
            'Quale partita o dilemma del giorno hai finito per primo e se ti abbiamo già chiesto la tua opinione, per chiedertela dal secondo in poi e non chiedertela di nuovo',
            'Idem',
          ],
          [
            'thelever.accessCode',
            'TheLever',
            'Il codice di accesso, finché l’app non è aperta a tutti',
            'Finché non cancelli i dati del browser',
          ],
          [
            'thelever.toldAnonymous',
            'TheLever',
            'Che ti abbiamo già avvisato che la stanza è anonima',
            'Finché non chiudi la scheda',
          ],
          [
            'thelever.historyPaths',
            'TheLever',
            'Dove sei passato nella scheda, perché tornare indietro ti porti nel posto giusto',
            'Idem',
          ],
          [
            'thelever.playApp',
            'TheLever',
            'Che la scheda è stata aperta dall’app di Google Play',
            'Idem',
          ],
          [
            'frimousse/data/…',
            'TheLever',
            'Le emoji del selettore di reazioni, nella tua lingua, per non scaricarle ogni volta che lo apri',
            'Finché non cancelli i tuoi dati o quelli del browser',
          ],
          [
            'frimousse/metadata/…',
            'TheLever',
            'Quali emoji sa mostrare il tuo browser',
            'Finché non chiudi la scheda',
          ],
          [
            'FCCDCF',
            'Gestore dei cookie di Google',
            'Conservare ciò che rispondi nel gestore',
            '13 mesi',
          ],
        ],
      },
    },
    {
      heading: 'Cosa richiede il tuo consenso',
      paragraphs: [
        'Tutto il resto, e solo se lo accetti nel gestore dei cookie di Google, che te lo chiede la prima volta che entri:',
        '- Le statistiche del gestore stesso (FCNEC, di Google, 365 giorni).',
        '- La pubblicità. Oggi l’app non ne mostra. Quando la mostrerà, Google AdSense e i suoi partner useranno cookie per mostrarla e misurarla e, se hai 18 anni o più e lo accetti, per personalizzarla; se il tuo browser invia il segnale Global Privacy Control, non viene personalizzata. Non viene scelta in base a ciò che voti, e prima che arrivi questa politica aggiungerà i suoi cookie.',
        'Non usiamo cookie di analisi: ciò che misuriamo dell’uso lo registra il nostro server, come spiega la politica sulla privacy dell’app. L’SDK di Firebase conserva invece in quali giorni è stato usato e la sua versione, come dice la tabella, senza nulla di ciò che fai nel gioco.',
      ],
    },
    {
      heading: 'Come cambiare ciò che accetti',
      paragraphs: [
        'In Impostazioni → Privacy e dati → Cookie e annunci riapri il gestore dei cookie di Google e cambi ciò che hai accettato con la stessa facilità della prima volta.',
        'Il resto lo cancelli con Impostazioni → Privacy e dati → Elimina i miei dati, che lascia il tuo dispositivo come nuovo: se giochi senza account, l’app ti tratterà come un dispositivo nuovo. Ciò che conservano Firebase App Check, l’SDK di Firebase, reCAPTCHA e il gestore dei cookie, e il codice di accesso, resta finché non scade o finché non cancelli i dati del browser dalle sue impostazioni.',
      ],
    },
    {
      heading: 'Terzi e trasferimenti',
      paragraphs: [
        'Firebase e reCAPTCHA Enterprise, di Google, trattano per nostro conto la tua sessione e la verifica che usi l’app vera. Google e i partner pubblicitari che accetti usano i loro cookie come titolari autonomi; il gestore dei cookie segue il quadro di trasparenza e consenso di IAB Europe e ti mostra chi sono e per cosa ciascuno usa i tuoi dati.',
        'Google può trattare dati fuori dallo Spazio economico europeo, sulla base del quadro UE-USA per la protezione dei dati e delle clausole contrattuali tipo della Commissione europea.',
      ],
    },
    {
      heading: 'Più informazioni',
      paragraphs: [
        'Come trattiamo i tuoi dati è nella politica sulla privacy dell’app. Per qualsiasi dubbio, scrivi a privacidad@thelever.app.',
      ],
    },
  ],
};
