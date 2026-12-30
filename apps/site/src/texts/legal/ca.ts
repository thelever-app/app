import type { OwnPage } from '../site-texts.ts';

const UPDATED = '24 de desembre de 2026';
const COOKIES_UPDATED = '24 de desembre de 2026';
const PRIVACY_UPDATED = '30 de desembre de 2026';

/** The terms of use of the app, version 5, which the first access asks to accept. */
export const terms: OwnPage = {
  title: 'Condicions d’ús',
  description:
    'Les condicions per jugar a TheLever: qui pot jugar, com funciona i quines normes hi ha.',
  updated: UPDATED,
  sections: [
    {
      heading: 'Qui presta el servei',
      paragraphs: [
        'TheLever és un servei de {owner}. Les seves dades completes són a l’avís legal. Per a qualsevol cosa, escriu a privacidad@thelever.app: responem en castellà i en anglès.',
      ],
    },
    {
      heading: 'Què és TheLever',
      paragraphs: [
        'TheLever és un joc gratuït per jugar en grup a dilemes morals des del navegador. Es paga amb anuncis. En acceptar aquestes condicions acceptes un acord amb nosaltres; com tractem les teves dades ho explica la política de privadesa de l’app.',
      ],
    },
    {
      heading: 'Qui pot jugar',
      paragraphs: [
        'Has de tenir com a mínim 16 anys si ets a l’Espai Econòmic Europeu i 18 si ets en un altre lloc. Declarar una edat falsa incompleix aquestes condicions.',
        'TheLever no està disponible en alguns països: els subjectes a sancions de la Unió Europea que arriben a tot el país, Rússia, la Xina, el Brasil i, de moment, el Regne Unit.',
        'Pots jugar sense compte, amb un identificador anònim del teu dispositiu, o crear un compte amb el teu correu, al qual entres des de qualsevol dispositiu amb un enllaç que t’enviem. Ets responsable del que es faci des del teu dispositiu i des del teu compte, així que no comparteixis aquest enllaç. Qui entra en un compte juga amb l’edat que s’hi va declarar, així que no deixis entrar al teu ningú que no tingui aquesta edat.',
      ],
    },
    {
      heading: 'Com funciona el joc',
      paragraphs: [
        'A cada sala, el grup respon els mateixos dilemes alhora i descobreix el resultat de cadascun. En una sala nominal, tothom veu què ha votat cadascú; en una sala anònima, només quants han triat cada opció. El que respons en una partida s’esborra abans de 24 hores des que es tanca la sala, excepte el que guarda el teu historial.',
        'Els dilemes poden tractar temes durs. Els dilemes +18 només es juguen en sales amb dilemes +18, on només poden entrar majors de 18 anys. Els dilemes compromesos, la resposta sincera dels quals et pot deixar en evidència davant d’algú de la sala, només es juguen en sales anònimes i si qui l’organitza els activa.',
        'Amb compte, pots escriure els teus propis dilemes. En crear-los són privats: només tu els poses a les rondes de les teves sales, i els jugadors d’aquestes sales els llegeixen en jugar-los. Abans de desar cada dilema, i cada vegada que el canvies, un filtre automàtic comprova que compleix les normes, i l’app el classifica (categoria, etiquetes, si és +18 i si és compromès) i el tradueix a tots els idiomes de l’app. Si el filtre té dubtes, una persona del nostre equip decideix abans que es pugui jugar. Si tens menys de 18 anys, no pots desar un dilema +18.',
        'Si tens 18 anys o més, pots publicar un dilema teu al catàleg. En publicar-lo, el filtre el comprova una altra vegada en tots els idiomes, i el revisa una persona del nostre equip si el filtre té dubtes o si fa servir el buit d’«algú del grup». Un cop publicat, hi pot jugar gent de tot el món, sense que el catàleg digui qui el va escriure: primer surt en algunes partides i, a partir de 50 persones que hi han jugat, entra al catàleg quan ha agradat prou. Pots tornar a fer-lo privat o esborrar-lo quan vulguis. Si en canvies el text, la versió nova torna a passar pel mateix.',
      ],
    },
    {
      heading: 'Normes',
      paragraphs: [
        'En fer servir TheLever et comprometes a no fer servir sobrenoms amb contingut il·legal, d’odi, d’assetjament o que humiliïn ningú, ni amb dades d’altres persones; a no intentar esbrinar què ha votat cadascú en una sala anònima; i a no fer servir programes automàtics, saturar el servei, saltar-te les restriccions d’edat o de país, ni accedir a dades o parts del sistema que no són per a tu.',
        'En els dilemes que escriguis, a més, et comprometes a no incloure contingut ofensiu, d’odi o d’assetjament; contingut prohibit també per a adults, com el sexual amb menors, la incitació a la violència o al terrorisme i qualsevol altre contingut il·legal; contingut sexual, humiliant o violent dirigit a algú del grup, tampoc a través del buit d’«algú del grup»; ni noms o detalls que identifiquin persones reals.',
      ],
    },
    {
      heading: 'Moderació i denúncies',
      paragraphs: [
        'Qualsevol jugador pot denunciar un dilema o un sobrenom des de la partida, i el nostre equip ho revisa. Si incompleixes aquestes condicions, podem substituir el teu sobrenom per un de genèric, retirar un dilema teu, impedir-te crear més dilemes o impedir-te l’accés, i et direm el motiu, els fets, la norma aplicada i com reclamar. Si t’impedim crear dilemes, pots continuar jugant i els teus dilemes públics es queden.',
        'El filtre automàtic rebutja en desar-lo un dilema que incompleix les normes, i et diu en aquell moment la norma i els fets: el dilema no es desa, i el pots canviar. Si el filtre té dubtes, el dilema queda en revisió fins que decideix una persona del nostre equip, i t’enviem un correu amb la decisió. Un dilema que el filtre o l’equip no aproven en publicar-lo continua sent privat. Si no estàs d’acord amb una decisió del filtre o de l’equip, escriu-nos a privacidad@thelever.app i la revisarà una persona.',
        'Qualsevol persona, jugui o no, pot denunciar contingut il·legal escrivint a privacidad@thelever.app, que també és el punt de contacte per a les autoritats.',
      ],
    },
    {
      heading: 'Anuncis',
      paragraphs: [
        'TheLever mostra anuncis, però no mentre votes, i els anuncis no reben res del que votes. Només es personalitzen per a majors de 18 anys que ho accepten al gestor de galetes i el navegador dels quals no envia el senyal Global Privacy Control. No responem del contingut dels anuncis ni de les webs on porten, però ens pots avisar de qualsevol anunci inadequat.',
      ],
    },
    {
      heading: 'El que és nostre',
      paragraphs: [
        'El nom i la marca TheLever, el seu disseny i els dilemes que escriu el nostre equip són nostres, llevat que s’indiqui una altra llicència. El codi de l’app és obert, amb llicència AGPL-3.0, a github.com/thelever-app. Els avatars es generen amb DiceBear.',
        'Els dilemes que escrius són teus. Mentre els tinguem guardats, ens permets, sense pagament, guardar-los, revisar-los, classificar-los, traduir-los i mostrar-los als jugadors de les sales on els posis, només per prestar-te el servei. Si esborres un dilema, l’esborrem; si algú l’havia denunciat, el retirem i en conservem el text, sense cap vincle amb tu, el temps que guardem les denúncies.',
        'Si publiques un dilema al catàleg, continua sent teu, però ens dones a més, sense pagament i per a tot el món, dos permisos no exclusius sobre cada versió que publiquis i les seves traduccions. El primer és fer-la servir al joc i mostrar-la a qualsevol jugador mentre sigui pública. El segon és publicar-la, juntament amb resultats oberts, amb la llicència Creative Commons Reconeixement 4.0 Internacional (CC BY 4.0), que permet a qualsevol copiar-la i adaptar-la citant TheLever, sense el teu nom. Fins ara no n’hem publicat cap així; si n’hem de publicar una de teva, t’avisarem abans. Des d’aquell moment, aquella versió ja no es pot retirar, encara que esborris el dilema o el compte.',
        'Si esborres un dilema públic, el retirem del joc i en conservem el text, sense cap vincle amb tu. Si esborres les teves dades o el compte mentre encara està publicat, es queda al joc, també sense aquest vincle.',
      ],
    },
    {
      heading: 'Disponibilitat i responsabilitat',
      paragraphs: [
        'TheLever és gratuït i s’ofereix tal com és. Intentem que funcioni bé, però pot tenir errors o interrupcions, i podem canviar, aturar o tancar el servei, avisant-te amb una antelació raonable si és un tancament.',
        'No responem dels danys que no es deguin al nostre dol o culpa greu, en la mesura que la llei ho permeti. Res d’això limita els drets que et reconeix la llei de consumidors. Ets responsable dels sobrenoms que facis servir i dels dilemes que escriguis.',
      ],
    },
    {
      heading: 'Deixar de jugar',
      paragraphs: [
        'Pots deixar de fer servir TheLever quan vulguis i esborrar les teves dades a Configuració → Privadesa i dades → Esborrar les meves dades; si tens compte, també s’esborra el compte. Si incompleixes aquestes condicions de manera greu o repetida, podem impedir-te l’accés, amb la motivació de l’apartat de moderació.',
      ],
    },
    {
      heading: 'Canvis en aquestes condicions',
      paragraphs: [
        'Si les canviem de manera important, t’ho direm a l’app i les hauràs d’acceptar de nou abans de continuar jugant. Si no les acceptes, pots demanar-nos que esborrem les teves dades.',
      ],
    },
    {
      heading: 'Llei aplicable',
      paragraphs: [
        'Aquestes condicions es regeixen per la llei espanyola. Si ets consumidor, pots reclamar davant dels tribunals del teu domicili i conserves la protecció de les normes de consum del teu país. Versió 5.',
      ],
    },
  ],
};

/** The privacy policy of the app, which the game consent links to. */
export const appPrivacy: OwnPage = {
  title: 'Privadesa de l’app',
  description:
    'Quines dades tracta l’app de TheLever per jugar, amb quina base, quant de temps i quins són els teus drets.',
  updated: PRIVACY_UPDATED,
  sections: [
    {
      heading: 'Qui és el responsable',
      paragraphs: [
        'TheLever és un projecte de {owner}. Per a qualsevol cosa sobre les teves dades, escriu a privacidad@thelever.app. Responem en castellà i en anglès.',
      ],
    },
    {
      heading: 'L’essencial',
      paragraphs: [
        'Jugar exigeix el teu consentiment explícit, perquè el que votes en dilemes morals pot revelar les teves conviccions i, en alguns dilemes, alguna cosa de la teva vida privada. El que respons en una partida s’esborra abans de 24 hores des que es tanca la sala, excepte el que guarda el teu historial, i, en una partida enviada al grup, entre 24 i 25 hores després que es tanqui. Les teves partides i els teus vots a soles només es fan servir en investigació, i les teves dades només es llicencien, si dones per a cada cosa un consentiment explícit a part, que és opcional i es demana a partir dels 18 anys. Si no el dones, el que votes només serveix per jugar. Els anuncis no reben el que votes. El vot del dilema del dia s’esborra 24 hores després que aquell dia acabi a tot el món, i el que responeu en una lliga, entre 24 i 25 hores després que es tanqui cada dia. Pots jugar sense compte o crear-ne un amb el teu correu: amb compte, el teu historial de partides també es guarda en ell fins que esborris les teves dades o retiris el consentiment del joc. Els teus punts de la classificació mundial del dilema del dia es guarden fins a 8 setmanes després que acabi cada setmana.',
      ],
    },
    {
      heading: 'Quines dades tractem, per a què i amb quina base',
      paragraphs: [
        '- Per jugar, amb el teu consentiment explícit (art. 6.1.a i 9.2.a RGPD): el teu sobrenom i el teu avatar; els teus vots, les teves prediccions del vot dels altres o del repartiment del grup, les teves reaccions i els teus punts; si un dilema tractava sobre tu; i l’ordre en què vas veure les opcions. En una partida enviada al grup, a més, el seu nom si qui l’envia n’hi posa un, els sobrenoms dels seus membres, que escriu qui l’envia o, si surt d’una sala, són els que hi tenien, quin d’ells vas triar al teu dispositiu, el seu termini, si vas acabar de respondre-la i si vas dir que no hi jugues o qui l’envia va deixar d’esperar-te.',
        '- Per jugar el dilema del dia, amb el mateix consentiment: el teu vot, el dia i el seu ambient i, si el votes sol, la teva predicció del percentatge del món que votarà cada opció. Un mateix vot val per al resultat del món i per a totes les teves lligues. En una lliga, a més, el seu nom, quins dilemes del dia juga (el Clàssic, el Picant o tots dos) i la zona horària del dispositiu de qui la va crear, que en marca la mitjanit; els sobrenoms i avatars dels membres, quan hi va entrar cadascú, l’últim dia que va respondre i si descansa; qui la gestiona i qui n’ha tret; el que respon cada membre a cada dilema del dia, també el que prediu després de qui hi entra més tard; qui no va respondre cada dia; i els punts de cada dia, amb el que compten els títols de la setmana: si cada membre va votar amb la minoria o amb la majoria i si va encertar o no cada predicció, sense el vot.',
        '- Per a la classificació mundial del dilema del dia, amb el mateix consentiment: la teva predicció del repartiment del món també quan la fas després de respondre en una lliga, i si ja has vist el resultat mundial d’aquell dia, perquè després ja no la pots fer des d’una lliga; els punts de la teva predicció de cada dia, que es fixen quan aquell dia acaba a tot el món, i la seva suma de cada setmana; i, si els tries, el sobrenom i l’avatar amb què hi surts.',
        '- Per votar sol un dilema de la web, amb el mateix consentiment: el teu vot suma al resultat mundial sense que guardem què vas votar, excepte en les dades d’investigació si dones el consentiment d’investigació.',
        '- Per no repetir-te dilemes, amb el mateix consentiment: el teu dispositiu guarda la llista de dilemes que has jugat, sense els teus vots, i l’envia en entrar en una sala, que només la fa servir per preparar les partides i l’esborra amb la sala, o en enviar una partida al grup, que només la fa servir per triar-ne els dilemes i no la guarda. També l’envia quan cerques al catàleg amb el filtre «Només els que no has jugat»: només la fem servir per deixar aquests dilemes fora dels resultats i no la guardem.',
        '- Per valorar quins dilemes agraden i perquè ningú no compti dues vegades al resultat mundial, per interès legítim (art. 6.1.f): els teus «Bon dilema», amb la versió del dilema que et va agradar, que es guarden a part de la sala, i la marca que ja vas votar sol un dilema, sense el teu vot. No diuen què vas triar ni revelen les teves conviccions, així que no depenen del consentiment del joc i es queden si el retires. T’hi pots oposar escrivint-nos amb el teu codi per a peticions, i els esborrem. Aquesta marca també es guarda quan votes el dilema del dia, sol o en una lliga, amb aquestes mateixes regles.',
        '- Per guardar el teu historial de partides, amb el mateix consentiment: en acabar cada partida en una sala, la data, la variant, la classificació amb el sobrenom, l’avatar i el lloc de cada jugador, els teus vots i, en una sala nominal, quants han triat cada opció, sense el que ha votat cadascun dels altres. Es guarda al teu dispositiu i, si tens compte, també al teu compte, que el conserva encara que s’esborri la sala. En una sala nominal, aquest repartiment queda també a l’historial dels altres jugadors i, en un grup petit o si tots vau votar el mateix, deixa veure què va votar cadascú, com ho vau veure tots a la partida.',
        '- Per a la investigació sobre com es decideix en grup davant de dilemes morals, només si tens 18 anys o més i dones un consentiment explícit a part, que és opcional (art. 6.1.a i 9.2.a RGPD): de les teves partides en sales, també a les anònimes, en partides enviades al grup i en lligues, els teus vots o per què no vas votar, les teves prediccions, les teves reaccions, el que trigues a respondre i els teus «Bon dilema» de la revelació, amb les dades de la partida, com ara quants jugàveu, i de cada dilema. També hi entren l’ordre en què vas veure les opcions, l’idioma, el que prediuen de tu i com reaccionen al teu vot els qui han donat aquest consentiment, i si un dilema portava el teu nom. De les partides enviades i de les lligues no hi entren reaccions, temps de resposta ni «Bon dilema». Del que votes a soles, al dilema del dia, al catàleg, al web o des d’un enllaç, hi entren el dilema, el teu vot, l’idioma i des d’on vas votar i, al dilema del dia, la teva predicció del repartiment del món. Cada partida hi entra quan les seves dades s’esborren del joc, unes 24 hores després de tancar-se, i només si en aquell moment tens donat aquest consentiment i tenies 18 anys o més en jugar-la; per això també hi entra una partida que es va tancar en les 23 hores anteriors a donar-lo. Un vot a soles hi entra en el moment de votar, i només si ja tens donat aquest consentiment i tens 18 anys o més. Aquestes dades d’investigació es guarden a part de les del joc, amb un identificador a l’atzar que només nosaltres podem relacionar amb tu. No porten el teu sobrenom, el teu avatar, el teu correu, l’identificador del teu dispositiu ni el del teu compte, la teva IP ni la teva regió, i de quan vas jugar o votar només en queden la data i la franja del dia. Són dades amb pseudònim, no anònimes. D’un dilema privat només hi entra l’identificador, sense el text. De qui no ha donat aquest consentiment no hi entra res, tampoc el que els altres van predir d’aquella persona o com hi van reaccionar. També comptem quantes vegades es dona, no es dona o es retira cada consentiment, amb el moment i l’idioma i sense res que t’identifiqui; si t’oposes a l’anàlisi d’ús, no et comptem.',
        '- Per llicenciar les teves dades d’investigació a empreses que paguen per fer-les servir per entrenar i avaluar models d’intel·ligència artificial, només si a més dones un altre consentiment explícit, també opcional (art. 6.1.a i 9.2.a RGPD): aquestes mateixes dades, amb un pseudònim diferent per a cada empresa. Aquest consentiment només existeix mentre dones el d’investigació, i no s’ofereix si el teu navegador envia el senyal Global Privacy Control.',
        '- Per reconèixer-te, per les condicions d’ús (art. 6.1.b): un identificador anònim del teu dispositiu i quan vas obrir l’app per última vegada.',
        '- Si crees un compte, per donar-te el compte, per les condicions d’ús (art. 6.1.b): el teu correu, que guarda Firebase Authentication (Google), i quins identificadors anònims dels teus dispositius s’hi han ajuntat. Fem servir el teu correu per enviar-te l’enllaç per entrar, des de noreply@thelever.app per mitjà d’Hostinger; per avisar-te sobre les teves dades; per comprovar que ets tu si ens demanes alguna cosa sobre elles; i per explicar-te què decidim sobre els teus informes o el teu contingut. Quan entres al teu compte des d’un dispositiu, el que tenia aquest dispositiu passa al compte, esborrem el seu identificador anònim de Firebase Authentication i el compte guarda que era teu.',
        '- Per al recordatori diari: cada vegada que votes el dilema del dia, la zona horària i l’idioma del teu dispositiu i que ja t’hem ofert el recordatori, per oferir-te’l una sola vegada i avisar-te a la teva hora i en el teu idioma, per interès legítim (art. 6.1.f), al qual et pots oposar escrivint-nos amb el teu codi per a peticions; i, si l’actives, perquè ens ho demanes (art. 6.1.b), l’adreça d’avisos que ens dona el teu navegador amb les seves claus, l’últim dia que et vam avisar i quants avisos seguits no has obert. Cada avís passa xifrat pel servei d’avisos del teu navegador (de Google, Apple o Mozilla, segons quin facis servir), que no pot llegir el que diu. El desactives quan vulguis a Configuració, i es desactiva sol després de 7 avisos seguits sense obrir o si el teu navegador deixa d’acceptar-los.',
        '- Si escrius dilemes, per guardar-los i deixar-te jugar-los, per les condicions d’ús (art. 6.1.b): el text i les opcions de cada dilema i de cada versió que deses, la seva classificació, les seves traduccions, que el vas escriure tu i quan, què va dir el filtre automàtic i, si va tenir dubtes, la decisió del nostre equip amb els seus motius. De les partides en què es juga cada dilema guardem quants han triat cada opció i quines reaccions ha tingut, sense qui ha votat ni qui ha reaccionat, per mostrar-te les seves estadístiques. Un dilema pot parlar d’altres persones: les normes demanen que no les identifiqui, i el filtre ho comprova.',
        '- Si publiques un dilema al catàleg, per oferir-lo als jugadors, per les condicions d’ús (art. 6.1.b): en quin punt està (en revisió, en exploració, al catàleg o retirat) i el que van decidir el filtre i el nostre equip. Per saber si agrada, comptem quantes persones hi han jugat i quantes li han donat «Bon dilema». Si t’impedim crear dilemes, guardem també aquesta decisió amb els seus motius.',
        '- Per enviar-te novetats o publicitat per correu, només amb el teu consentiment (art. 6.1.a RGPD i art. 21 LSSI), que et demanaríem a part i podries retirar quan volguessis. Avui no n’enviem cap.',
        '- Per protegir el servei d’abusos i de programes automàtics, per interès legítim (art. 6.1.f): cada vegada que entres, Firebase App Check comprova amb reCAPTCHA Enterprise de Google que la petició ve de l’app de veritat; per fer-ho, Google analitza dades tècniques del teu navegador i de com fas servir la pàgina, i hi guarda un testimoni i una galeta, com explica la política de galetes de l’app.',
        '- Per complir la llei sobre l’edat (art. 6.1.c): el teu any de naixement i, si fas 18 anys aquest any o més endavant, el mes; i la teva regió (Espai Econòmic Europeu, resta del món o país on TheLever no està disponible), que deduïm de la teva adreça IP amb una base de dades al nostre propi servidor, IP Geolocation by DB-IP (db-ip.com, llicència CC BY 4.0). TheLever no guarda la teva IP; el nostre proveïdor d’accés, Firebase Authentication (Google), la registra unes setmanes per seguretat.',
        '- Per poder demostrar què vas acceptar (art. 6.1.c i 7.1): quina versió de les condicions i del consentiment vas acceptar i quan, i quan el vas retirar.',
        '- Per mesurar l’ús i millorar el joc, per interès legítim (art. 6.1.f): quan vas obrir l’app per primera vegada i des de quin enllaç hi vas arribar (per exemple, el d’un cartell o la invitació a una sala); quan crees una sala o entres a la d’un altre; quan comença i acaba una partida i amb quants jugadors; quan t’oferim instal·lar l’app en acabar una partida en una sala i si la instal·les des d’aquesta oferta; quan tries compartir TheLever amb un altre grup en acabar una partida en una sala i si el missatge va sortir pel menú de compartir del dispositiu, es va copiar o no va arribar a sortir, però no a qui l’envies; quan votes sol el dilema del dia i en quin ambient; quan obres el catàleg i quan votes sol un dilema del catàleg, de la web o d’un enllaç que et comparteixen; quan envies una partida al grup, amb el seu termini, si és una altra al mateix grup i si surt d’una sala, tries el teu sobrenom en una, acabes de respondre-la, comparteixes l’enllaç d’una que surt d’una sala o recordes al grup que falta votar o que ja hi ha el resultat, i quan es tanca, per què, quant va trigar i amb quants membres, sense l’enllaç de la partida; i quant trigueu tu i el grup a respondre cada dilema, que s’esborra amb la partida. Sense els teus vots, les teves prediccions ni les teves reaccions, i sense galetes: ho registra el nostre servidor. La primera visita es registra abans que t’hi hagis pogut oposar. T’hi pots oposar a Configuració → Privadesa i dades → Els teus permisos: deixem de registrar-ho i esborrem els esdeveniments que teníem; els temps de les partides que encara es conserven s’esborren amb elles. A més, quan obres l’app per primera vegada sumem u al recompte de primeres entrades del teu país, el que deduïm de la teva adreça IP per a l’edat. Aquest recompte no porta el teu identificador ni la teva IP i no l’unim a tu, així que oposar-t’hi o esborrar les teves dades no el canvia.',
        '- Amb la mateixa base i la mateixa manera d’oposar-t’hi, a les lligues: quan en crees una, amb els dilemes del dia que juga; quan hi entres o hi tornes, i quan en surts o et treuen; quan respons un dels seus dilemes del dia, amb quants membres el juguen; i quan avises la lliga de qui falta. Sense l’enllaç de la lliga, ni els teus vots ni les teves prediccions.',
        '- Per als anuncis, amb el teu consentiment (art. 6.1.a RGPD i art. 22.2 LSSI): les galetes i identificadors de la xarxa publicitària, segons el que triïs al gestor de galetes de Google. El que l’app guarda al teu dispositiu, i com canviar-ho, és a la política de galetes de l’app (thelever.app/ca/galetes-de-l-app).',
        '- Per moderar (obligació legal del Reglament de Serveis Digitals i interès legítim en un servei segur, art. 6.1.c i 6.1.f): el dilema o el sobrenom que denuncies, el motiu i el teu comentari, sense dir a ningú del grup que l’has denunciat; si denuncien el teu sobrenom, el sobrenom i la nostra decisió; si denuncies contingut il·legal des de la web, el que ens expliques i, si ens els dones, el teu nom i el teu correu per respondre’t; i els avisos de cada decisió.',
        '- Per atendre les teves peticions (art. 6.1.c): el teu correu, el que ens demanis i el codi per a peticions que et donem quan obres l’app per primera vegada, que veus a Configuració → Privadesa i dades → Les teves dades.',
        '- Perquè un esborrament no es desfaci si restaurem una còpia de seguretat (art. 6.1.c i 17): el teu identificador anònim, el motiu de l’esborrament i quan el vas demanar i quan va acabar.',
        '- Per conèixer la teva opinió sobre TheLever i millorar-lo, per interès legítim (art. 6.1.f): la puntuació, el que milloraries i el comentari que ens dones a «Dona’ns la teva opinió», des d’on ens la vas donar (en acabar una partida, al resultat del dilema del dia o a Configuració), l’idioma, l’ambient de la partida o del dilema del dia i la versió de l’app, vinculats al teu identificador. Donar-la és voluntari, i al comentari no cal que escriguis dades teves ni d’altres persones. Quan te la demanem queda registrat amb les dades d’ús, amb la mateixa base i la mateixa manera d’oposar-t’hi. Pots oposar-te que guardem la teva opinió escrivint-nos amb el teu codi per a peticions, i l’esborrem.',
        '- Si ens dones suport amb una donació a Ko-fi (Ko-fi Labs Limited, Regne Unit): Ko-fi ens dona el teu nom o el teu usuari, el teu correu, l’import i el missatge que escriguis. Els fem servir per gestionar i agrair la teva donació, per interès legítim (art. 6.1.f), i per complir les nostres obligacions fiscals (art. 6.1.c). No els vinculem al teu identificador ni a res del que fas a l’app. Ko-fi i qui processa el pagament (PayPal o Stripe) tracten les teves dades pel seu compte, segons les seves pròpies polítiques.',
      ],
    },
    {
      heading: 'Què veu el teu grup',
      paragraphs: [
        'En una sala nominal, el teu grup veu a la revelació què has votat, quants han encertat el teu vot i les teves reaccions, i al final el teu lloc i els títols de la partida, que surten dels vots, les prediccions i les reaccions. En una sala anònima, ningú no veu el teu vot ni la teva predicció: només quants han triat cada opció i, si han votat menys de 3 persones, ni això. Quan votes sol, ningú no veu el teu vot: només el recompte mundial, sense noms, a partir de 20 respostes. Al dilema del dia, el recompte es mostra des de 5 respostes i es publica cada hora, només quan hi ha almenys 5 respostes noves, perquè ningú no pugui deduir un vot comparant dues publicacions.',
        'Una partida enviada al grup només s’obre amb el seu enllaç, que porta un codi llarg impossible d’endevinar, i sense compte: qualsevol que tingui l’enllaç la pot obrir, veure els sobrenoms i els avatars dels seus membres, qui ha acabat i qui no hi juga, i triar un sobrenom que ningú no hagi triat encara, també després que es tanqui. En tancar-se, qui hagi triat un sobrenom veu el resultat: en una partida nominal, què ha votat cadascú; en una d’anònima, només quants han triat cada opció. Per això, comparteix-lo només amb el teu grup. La previsualització de l’enllaç en un xat només mostra el seu nom si en té, el sobrenom de qui l’envia, l’ambient, quants dilemes té, si és només per a majors de 18 anys i, mentre és oberta, quan es tanca. Qui l’envia escriu els sobrenoms dels altres: si apareixes en una partida enviada que no has obert, només tenim aquest sobrenom i l’avatar que li va tocar, i s’esborren amb ella. En canvi, en acabar una partida en una sala, qualsevol jugador en pot enviar una altra al grup amb «Seguir demà». Els seus membres són els qui són en aquella sala i els qui hi han jugat i ja se n’han anat, amb el sobrenom i l’avatar que tenien. Fins que algú tria cada sobrenom, desem a més de quin jugador és, perquè trobi la partida al seu inici i hi entri sense triar-lo.',
        'Una lliga també només s’obre amb el seu enllaç, impossible d’endevinar. Abans d’entrar, qui el té en veu el nom, quins dilemes del dia juga, el sobrenom de qui la gestiona i els sobrenoms i avatars dels membres, tret que la lliga jugui el Picant i hagi declarat menys de 18 anys. A dins, els membres veuen cada dia qui ha respost, però no què, i qui descansa. En respondre un dilema del dia, cada membre en veu la revelació tal com va: què han votat els membres que ha predit i que ja han respost, què s’han predit entre ells, qui ha encertat qui i els punts provisionals; el vot de qui hi entra més tard només el veu després de predir-lo. A la mitjanit de la lliga, tots els membres veuen la revelació completa amb els punts definitius. La classificació de la setmana es veu en tot moment. En tancar-se la setmana, tots els membres veuen a més els títols de la setmana: quina parella s’ha endevinat millor el vot, qui ha votat més vegades amb la minoria o amb la majoria i a qui li han encertat més o menys el vot, amb quantes vegades de quantes i sense cap vot. El resultat del món no és a la lliga: es veu a part, al dilema del dia. El teu vot del dilema del dia és el mateix a totes les teves lligues, encara que el donessis sol. Qui gestiona la lliga veu també qui n’ha tret; qui és tret deixa de jugar i no pot tornar per l’enllaç, però el seu sobrenom es guarda per si el tornen a ficar.',
        'A la classificació mundial del dilema del dia, qualsevol jugador veu, de cada setmana, quants jugadors tenen punts i els 20 primers, amb els seus punts i el sobrenom i l’avatar que han triat, o «Anònim» si no n’han triat cap. Tu hi veus a més el teu lloc i els teus punts. Els punts només diuen com s’ha acostat cada predicció al repartiment del món, no què ha votat ningú.',
        'Si poses un dilema teu en una ronda, ningú de la sala no sap qui l’hi ha posat fins a la revelació. En una sala nominal, la revelació diu que és teu; en una d’anònima, no ho diu. Només tu pots compartir la targeta d’un dilema teu. De cada dilema teu veus quantes partides i respostes porta i les seves reaccions més usades, i el repartiment de vots només a partir de 20 respostes i no quan gairebé tothom ha triat el mateix, perquè ningú no pugui deduir què ha votat cadascú. Aquest repartiment només canvia cada 20 respostes noves. Si publiques un dilema, qualsevol jugador el pot llegir i jugar, i el catàleg no diu qui el va escriure.',
        'Qualsevol jugador pot compartir fora de la sala una targeta amb el resultat: la personal no mostra els sobrenoms dels altres llevat que qui la comparteix ho triï, i la del grup només mostra el repartiment, sense noms. La targeta del dilema del dia mostra el resultat del món i només diu què has votat si ho tries, i la del Mentalista de la setmana mostra el nom de la lliga i els sobrenoms i punts de la seva classificació, sense vots.',
        'El teu historial només el veus tu. Guarda els sobrenoms i els llocs dels altres jugadors de cada partida, tal com els vau veure tots en acabar-la.',
        'Ningú del teu grup no veu si has donat el consentiment d’investigació o el de la llicència de les teves dades.',
      ],
    },
    {
      heading: 'Menors',
      paragraphs: [
        'Per jugar cal tenir com a mínim 16 anys a l’Espai Econòmic Europeu i 18 a la resta del món. Els jugadors de 16 i 17 anys només juguen dilemes aptes per a la seva edat, no entren en sales amb dilemes +18 i els seus anuncis mai es personalitzen. Si l’edat que declares no arriba a la mínima, només guardem el teu any de naixement, el mes si el vas donar, la teva regió, quan vas obrir l’app per última vegada, el teu codi per a peticions i el registre de la teva primera visita, perquè no puguis jugar en aquest dispositiu, i, si vas crear un compte, el seu correu, i ho esborrem després de 24 mesos sense obrir l’app. Si sabem per una altra via que algú no té l’edat mínima, esborrem les seves dades. Tampoc veuen el dilema del dia Picant ni poden crear lligues Picants ni entrar-hi, ni desar dilemes +18, ni publicar dilemes al catàleg. Els de 16 i 17 anys surten a la classificació mundial del Clàssic, amb el sobrenom i l’avatar que triïn o com a «Anònim», i no veuen la del Picant. El consentiment d’investigació i el de la llicència de les teves dades només es demanen a partir dels 18 anys, i d’una partida que vas jugar amb menys de 18 no entra res a la investigació.',
      ],
    },
    {
      heading: 'Decisions automàtiques',
      paragraphs: [
        'L’app no et deixa jugar si l’edat que declares no arriba a la mínima de la teva regió o si ets en un país on no està disponible. Si creus que és un error, escriu-nos i ho revisarà una persona.',
        'El filtre automàtic revisa cada dilema que escrius abans de desar-lo, i una altra vegada si el publiques, i el pot rebutjar si incompleix les normes de les condicions d’ús. Et diu en aquell moment la norma i els fets, i si té dubtes decideix una persona del nostre equip. La decisió només afecta aquest dilema. Si no hi estàs d’acord, escriu-nos i la revisarà una persona. Que un dilema publicat entri al catàleg ho decideix un càlcul automàtic, amb quantes persones hi han jugat i quantes li han donat «Bon dilema».',
        'No prenem cap altra decisió automàtica sobre tu.',
      ],
    },
    {
      heading: 'Amb qui compartim les teves dades',
      paragraphs: [
        'Les teves dades les tracten per compte nostre, amb contracte i només per prestar el servei, Google Cloud i Firebase (Google), que allotgen l’app, la seva base de dades i l’accés; Hostinger, que allotja el nostre correu i envia els nostres correus, també l’enllaç per entrar al teu compte; i Anthropic, que revisa, classifica i tradueix els dilemes que escrius i tradueix a la teva llengua l’explicació d’una decisió de moderació. Anthropic només rep el text i les opcions del dilema, sense qui el va escriure, i no els fa servir per entrenar els seus models. El gestor de galetes és de Google, i la xarxa publicitària i els seus socis tracten les seves galetes com a responsables pel seu compte, només si ho acceptes. També podem haver de donar dades a les autoritats quan la llei ens hi obligui.',
        'Només si has donat el consentiment d’investigació, lliurem les teves dades d’investigació, amb pseudònim, a investigadors, amb un acord que els prohibeix intentar identificar ningú. En obert només es publiquen totals en què ningú és recognoscible. Només si a més has donat el de la llicència de les teves dades, les llicenciem a empreses que paguen per fer-les servir per entrenar i avaluar models d’intel·ligència artificial. Abans que una empresa les rebi et diem quina és i per a què les vol, i no les rep sense que ho confirmis. Per contracte no poden intentar identificar-te, creuar les teves dades amb d’altres, fer-les servir per a publicitat, vigilància o persuasió política, ni revendre-les. Sense aquests consentiments no venem les teves dades ni les lliurem a ningú per investigar.',
        'Si TheLever canvia de titular, per exemple en passar a una societat, les teves dades passaran al nou titular per continuar prestant-te el mateix servei, amb les mateixes finalitats i garanties (art. 21 de la LOPDGDD). T’avisarem a l’app abans del canvi i podràs demanar que les esborrem abans.',
      ],
    },
    {
      heading: 'Transferències fora de l’Espai Econòmic Europeu',
      paragraphs: [
        'Google i Anthropic poden tractar dades als Estats Units: Google, emparat en el Marc de Privadesa de Dades UE-EUA i en les clàusules contractuals tipus de la Comissió Europea; Anthropic, en aquestes mateixes clàusules, que formen part del seu contracte. Hostinger guarda el nostre correu a la Unió Europea. Els serveis d’avisos dels navegadors poden ser fora de la Unió Europea, i només reben l’adreça d’avisos del teu navegador i l’avís xifrat. Els investigadors i les empreses que reben dades d’investigació fora de l’Espai Econòmic Europeu les reben en un país amb decisió d’adequació de la Comissió Europea o amb les seves clàusules contractuals tipus.',
      ],
    },
    {
      heading: 'Quant de temps guardem les teves dades',
      paragraphs: [
        '- El que respons en una partida: menys de 24 hores des que es tanca la sala, excepte el que guarda el teu historial. D’un dilema escrit per un jugador només queda quants han triat cada opció i les seves reaccions, sense noms, per a les seves estadístiques.',
        '- Una partida enviada al grup, amb els sobrenoms dels seus membres i el que responeu: entre 24 i 25 hores després que es tanqui, quan acaben tots, quan s’acaba el seu termini, que és com a màxim d’una setmana, o quan qui l’envia la tanca abans. Mentre ningú més no hagi respost, qui l’envia la pot eliminar, i s’esborra a l’instant.',
        '- El teu vot del dilema del dia: fins a 24 hores després que aquell dia acabi a tot el món; després només queda al recompte del món, sense noms, amb la marca que ja l’has votat.',
        '- El que responeu en una lliga i qui no va respondre: entre 24 i 25 hores després que es tanqui cada dia, a la seva mitjanit. Els punts de cada dia i el que compten els títols de la setmana, fins que es tanca la setmana següent. La lliga, amb el seu nom i els sobrenoms i avatars dels membres, fins que passen 30 dies sense que ningú respongui. Si surts d’una lliga, el teu sobrenom i la teva resposta d’aquell dia s’esborren a l’instant, i si eres l’única persona que hi quedava, s’esborra la lliga sencera.',
        '- Els teus punts de la classificació mundial: fins a 8 setmanes després que la seva setmana acabi a tot el món. El sobrenom i l’avatar amb què hi surts: fins que els canviïs, els retirem per moderació, esborris les teves dades, retiris el consentiment del joc o passis 24 mesos sense obrir l’app.',
        '- El recordatori diari: fins que esborris les teves dades o passis 24 mesos sense obrir l’app. L’adreça d’avisos del teu navegador, fins que el desactivis o es desactivi sol.',
        '- Els teus «Bon dilema» i la marca que has votat sol: fins que demanis esborrar les teves dades, t’hi oposis o passis 24 mesos sense obrir l’app.',
        '- La teva edat, la teva regió, el teu codi per a peticions i el que has acceptat: mentre facis servir l’app i, si esborres les teves dades, un registre mínim del que vas acceptar durant 3 anys.',
        '- El teu compte, amb el seu correu i els identificadors que s’hi van ajuntar: fins que esborris les teves dades o passis 24 mesos sense obrir l’app.',
        '- El teu historial: al teu dispositiu, fins que esborris les teves dades o les del navegador, o tanquis la sessió del teu compte; al teu compte, fins que esborris les teves dades, retiris el consentiment del joc o passis 24 mesos sense obrir l’app.',
        '- El teu sobrenom i el teu lloc a l’historial dels altres: fins que esborris les teves dades o retiris el consentiment del joc; després hi apareixes com a «Jugador».',
        '- Els teus dilemes, amb les seves versions, les seves traduccions i les seves estadístiques: fins que els esborris, esborris les teves dades o passis 24 mesos sense obrir l’app. Si algú n’havia denunciat un, en esborrar-lo el retirem i en conservem el text, sense cap vincle amb tu, amb la denúncia. Si n’esborres un de públic, el retirem del joc i en conservem el text; si encara està publicat quan esborres les teves dades o passen aquests 24 mesos, es queda al joc. En tots dos casos, sense cap vincle amb tu. Si t’impedim crear dilemes, guardem la decisió fins que l’aixequem, esborris les teves dades o passin aquests 24 mesos.',
        '- Les teves dades d’investigació: fins que retiris el consentiment d’investigació o esborris les teves dades, i com a màxim 5 anys des que hi entra cada partida o cada vot a soles. Quan el retires o les esborres, s’esborren en un mes com a màxim. Si passes 24 mesos sense obrir l’app, esborrem el que uneix amb tu l’identificador a l’atzar d’aquestes dades, que queden sense cap vincle amb tu. Els totals ja publicats es queden. Què vas respondre als dos consentiments i quan es guarda com la resta del que vas acceptar.',
        '- Les dades d’ús amb el teu identificador: 13 mesos; després, només totals que no t’identifiquen.',
        '- La teva opinió: 13 mesos des que ens la dones, tret que abans esborris les teves dades o t’hi oposis.',
        '- El recompte de primeres entrades per país: 24 mesos.',
        '- Les denúncies, les decisions de moderació i els seus avisos, les teves peticions amb les nostres respostes i el registre dels teus esborraments: 3 anys. Si esborres les teves dades, les denúncies que vas fer queden sense cap vincle amb tu.',
        '- Les teves eleccions de galetes: el que fixi el gestor de galetes de Google, com a màxim 13 mesos.',
        '- Les dades d’una donació: el temps que exigeix la llei fiscal, en general 4 anys.',
        '- El que esborrem continua uns dies a les còpies de seguretat: 7 dies a les nostres i fins a 180 a les de Firebase. Mentrestant no es fa servir per a res.',
      ],
    },
    {
      heading: 'Els teus drets',
      paragraphs: [
        'Pots demanar accés a les teves dades, rectificar-les, esborrar-les, limitar-ne l’ús, endur-te-les i oposar-te al seu tractament. A Configuració → Privadesa i dades pots, tu mateix:',
        '- A «Els teus permisos», retirar el consentiment del joc quan vulguis, sense que afecti el que ja s’ha tractat: no podràs crear sales ni entrar-hi fins que el tornis a donar, i esborrem el que vas respondre a les partides que encara no s’han esborrat i l’historial del teu compte; els teus «Bon dilema» i les marques dels teus vots sol es queden. També oposar-te a l’anàlisi d’ús.',
        '- A «Esborrar les meves dades», esborrar-les: el teu dispositiu queda com nou al moment i esborrem tot el que està vinculat al teu identificador i, si tens compte, el compte amb el seu correu i el que hi està vinculat, en poques hores, i com a màxim en un mes, excepte el registre mínim del que vas acceptar i el del teu esborrament.',
        'A Configuració → Quant a → Investigació pots retirar quan vulguis el consentiment d’investigació o només el de la llicència de les teves dades, sense que afecti el que ja s’ha tractat, i jugues igual. Si retires el d’investigació, es retira també la llicència, les teves dades d’investigació s’esborren en un mes com a màxim i avisem els qui ja les han rebut perquè les esborrin; els totals ja publicats no es poden retirar. Si retires només la llicència, les teves dades surten de les llicències futures i avisem els qui ja les han rebut perquè les esborrin; un model ja entrenat amb elles no es pot «desentrenar». Si tornes a donar el consentiment d’investigació, les teves partides i els teus vots a soles hi entren amb un altre identificador.',
        'Si retires el consentiment del joc o esborres les teves dades, a les sales que encara es conserven el teu sobrenom passa a ser «Jugador», i a les partides enviades al grup esborrem el que vas respondre i el teu sobrenom passa a ser «Jugador» i queda lliure. A les teves lligues esborrem el teu sobrenom, el que vas respondre, el que els altres van predir de tu, els teus punts i el que compten de tu els títols de la setmana, i si en gestionaves una, passa a qui hi és des de fa més temps. El teu vot del dilema del dia també s’esborra, i continua comptant al recompte del món sense nom. A l’historial dels altres, el teu sobrenom passa a ser «Jugador». També surts de la classificació mundial: esborrem els teus punts, el teu sobrenom i el teu avatar. En esborrar les teves dades es retiren també el consentiment d’investigació i el de la llicència, amb els mateixos efectes que quan els retires tu.',
        'Per a tota la resta, com demanar una còpia de les teves dades o corregir la teva edat, escriu a privacidad@thelever.app amb el codi que veus a Configuració → Privadesa i dades → Les teves dades: és el que ens permet saber que la petició és teva. Si només ens vas denunciar alguna cosa des de la web, escriu-nos des del correu que ens vas donar. Responem en un mes com a màxim. La còpia inclou els teus punts de cada dia i de cada setmana a la classificació mundial i el sobrenom i l’avatar amb què hi surts. També inclou les opinions que ens vas donar. I inclou què vas respondre al consentiment d’investigació i al de la llicència de les teves dades, i les teves dades d’investigació.',
        'Si creus que no hem tractat bé les teves dades, pots reclamar davant de l’Agència Espanyola de Protecció de Dades (aepd.es) o de l’autoritat del teu país.',
      ],
    },
    {
      heading: 'Si ets fora de la Unió Europea',
      paragraphs: [
        'De moment TheLever no està disponible al Regne Unit. Als Estats Units, no compartim les teves dades personals per a publicitat ni les llicenciem sense el teu consentiment, i si el teu navegador envia el senyal Global Privacy Control, no personalitzem els teus anuncis ni t’oferim la llicència de les teves dades.',
      ],
    },
    {
      heading: 'Seguretat i canvis',
      paragraphs: [
        'Xifrem les dades en trànsit i en repòs, hi donem l’accés mínim, no guardem la teva IP a les nostres bases de dades i esborrem les partides soles. Si hi hagués una bretxa que t’afectés, t’avisaríem i avisaríem l’AEPD quan la llei ho demanés.',
        'Si canviem aquesta política de manera important, t’ho direm a l’app abans que t’afecti, i si el canvi requereix el teu consentiment, te’l tornarem a demanar.',
      ],
    },
  ],
};

/** The cookies policy of the app: what it keeps on the device, which its privacy policy links to. */
export const appCookies: OwnPage = {
  title: 'Galetes de l’app',
  description:
    'Què guarda l’app de TheLever al teu dispositiu, per a què i com canviar el que acceptes.',
  updated: COOKIES_UPDATED,
  sections: [
    {
      heading: 'Què són',
      paragraphs: [
        'Les galetes són petits fitxers que una web o una app guarda al teu navegador i torna a llegir després. Aquesta política anomena també «galetes» les tecnologies semblants, com l’emmagatzematge local del navegador, que és el que fa servir gairebé sempre l’app.',
      ],
    },
    {
      heading: 'El que guarda sense demanar-te permís',
      paragraphs: [
        'Només l’imprescindible perquè el joc funcioni o per recordar el que tries, que la llei no sotmet a consentiment (art. 22.2 de la LSSI espanyola). Gairebé tot és de TheLever. El que és de Firebase i de reCAPTCHA Enterprise, de Google, ens dona l’accés i protegeix el servei de programes automàtics, i el que respons al gestor de galetes ho guarda el gestor de Google.',
      ],
      table: {
        headers: ['Nom', 'De qui', 'Per a què', 'Durada'],
        rows: [
          [
            'firebaseLocalStorageDb',
            'Firebase Authentication (Google)',
            'La teva sessió: l’identificador anònim del teu dispositiu o, si has entrat al teu compte, el compte amb el seu correu',
            'Fins que esborris les teves dades o les del navegador',
          ],
          [
            'firebase-app-check-database',
            'Firebase App Check (Google)',
            'La prova que les peticions vénen de l’app de veritat, i no d’un programa automàtic',
            'Unes hores; després se’n demana una altra',
          ],
          [
            'firebase-heartbeat-database',
            'Firebase (Google)',
            'Quins dies es va fer servir l’SDK de Firebase i la seva versió, que Google rep per mantenir el seu servei',
            'Fins que esborris les dades del navegador',
          ],
          [
            '_GRECAPTCHA (a google.com)',
            'reCAPTCHA Enterprise (Google)',
            'Avaluar el risc que qui fa servir l’app sigui un programa automàtic',
            '6 mesos',
          ],
          ['thelever.language', 'TheLever', 'La llengua que vas triar', 'Igual'],
          ['thelever.muted', 'TheLever', 'Si vas treure el so', 'Igual'],
          [
            'thelever.cookieConsentAnswered',
            'TheLever',
            'Que ja vas respondre al gestor de galetes',
            'Igual',
          ],
          [
            'thelever.personalisedAds',
            'TheLever',
            'Si els anuncis es poden personalitzar, segons el que vas acceptar',
            'Igual',
          ],
          [
            'thelever.lastNickname',
            'TheLever',
            'L’últim sobrenom amb què vas jugar, per proposar-te’l',
            'Igual',
          ],
          [
            'thelever.playedDilemmas',
            'TheLever',
            'Els dilemes que has jugat, sense els teus vots, per no repetir-te’ls i deixar-los fora del catàleg quan ho demanes',
            'Fins que esborris les teves dades o les del navegador, o tanquis la sessió del teu compte',
          ],
          [
            'thelever.history',
            'TheLever',
            'El teu historial de partides, per ensenyar-te’l',
            'Fins que esborris les teves dades o les del navegador, o tanquis la sessió del teu compte',
          ],
          [
            'thelever.sentGameSeen.…',
            'TheLever',
            'Quins resultats de partides enviades al grup ja has vist, per no avisar-te’n una altra vegada',
            'Fins que esborris les teves dades o les del navegador',
          ],
          [
            'thelever.sentGameRemoved.…',
            'TheLever',
            'Les partides enviades al grup que has tret de l’inici, per no ensenyar-te-les allà',
            'Fins que esborris les teves dades o les del navegador',
          ],
          [
            'thelever.signInEmail',
            'TheLever',
            'El correu al qual vas demanar l’enllaç per entrar, per entrar quan l’obris',
            'Fins que obris l’enllaç',
          ],
          [
            'thelever.signInReturn',
            'TheLever',
            'On eres quan vas demanar l’enllaç, per tornar-hi quan l’obris',
            'Fins que esborris les teves dades o les del navegador',
          ],
          [
            'thelever.pendingMerge i thelever.pendingSignOut',
            'TheLever',
            'El permís d’un sol ús per passar al teu compte el que tenia el teu dispositiu, o el que vas acceptar en tancar la sessió, si no es va poder en aquell moment',
            'Fins que es fa servir, la propera vegada que obres l’app',
          ],
          [
            'thelever.worldVote.…',
            'TheLever',
            'El que vas votar i predir sol, per ensenyar-te el resultat mundial',
            'Fins que esborris les teves dades o les del navegador',
          ],
          [
            'thelever.installOfferClosedAt i thelever.lastFinishedGameAt',
            'TheLever',
            'Quan vas tancar l’oferta d’instal·lar l’app i quan vas acabar la teva última partida, per no repetir-te-la abans d’hora',
            'Igual',
          ],
          [
            'sw.js i la subscripció als avisos',
            'TheLever',
            'El programa que mostra els avisos del recordatori diari i l’adreça d’avisos del teu navegador, només si l’actives',
            'Fins que esborris les dades del navegador',
          ],
          [
            'thelever.supportCardClosed',
            'TheLever',
            'Que vas tancar la targeta per donar suport a TheLever',
            'Igual',
          ],
          [
            'thelever.feedbackRequest',
            'TheLever',
            'Quina partida o dilema del dia vas acabar primer i si ja et vam demanar la teva opinió, per demanar-te-la a partir del segon i no tornar-te-la a demanar',
            'Igual',
          ],
          [
            'thelever.accessCode',
            'TheLever',
            'El codi d’accés, mentre l’app no és oberta a tothom',
            'Fins que esborris les dades del navegador',
          ],
          [
            'thelever.toldAnonymous',
            'TheLever',
            'Que ja et vam avisar que la sala és anònima',
            'Fins que tanquis la pestanya',
          ],
          [
            'thelever.historyPaths',
            'TheLever',
            'Per on has passat a la pestanya, perquè tornar enrere et porti al lloc correcte',
            'Igual',
          ],
          [
            'thelever.playApp',
            'TheLever',
            'Que la pestanya la va obrir l’app de Google Play',
            'Igual',
          ],
          [
            'frimousse/data/…',
            'TheLever',
            'Els emojis del selector de reaccions, en la teva llengua, per no baixar-los cada vegada que l’obres',
            'Fins que esborris les teves dades o les del navegador',
          ],
          [
            'frimousse/metadata/…',
            'TheLever',
            'Quins emojis sap mostrar el teu navegador',
            'Fins que tanquis la pestanya',
          ],
          ['FCCDCF', 'Gestor de galetes de Google', 'Guardar el que respons al gestor', '13 mesos'],
        ],
      },
    },
    {
      heading: 'El que necessita el teu consentiment',
      paragraphs: [
        'Tota la resta, i només si ho acceptes al gestor de galetes de Google, que t’ho pregunta la primera vegada que entres:',
        '- Les estadístiques del mateix gestor (FCNEC, de Google, 365 dies).',
        '- Els anuncis. Avui l’app no en mostra cap. Quan en mostri, Google AdSense i els seus socis faran servir galetes per mostrar-los i mesurar-los i, si tens 18 anys o més i ho acceptes, per personalitzar-los; si el teu navegador envia el senyal Global Privacy Control, no es personalitzen. No es trien a partir del que votes, i abans que arribin aquesta política hi afegirà les seves galetes.',
        'No fem servir galetes d’analítica: el que mesurem de l’ús ho registra el nostre servidor, com explica la política de privadesa de l’app. L’SDK de Firebase sí que guarda quins dies es va fer servir i la seva versió, com diu la taula, sense res del que fas al joc.',
      ],
    },
    {
      heading: 'Com canviar el que acceptes',
      paragraphs: [
        'A Configuració → Privadesa i dades → Galetes i anuncis tornes a obrir el gestor de galetes de Google i canvies el que vas acceptar tan fàcilment com la primera vegada.',
        'La resta l’esborres amb Configuració → Privadesa i dades → Esborrar les meves dades, que deixa el teu dispositiu com nou: si jugues sense compte, l’app et tractarà com un dispositiu nou. El que guarden Firebase App Check, l’SDK de Firebase, reCAPTCHA i el gestor de galetes, i el codi d’accés, es queda fins que caduqui o fins que esborris les dades del navegador des de la seva configuració.',
      ],
    },
    {
      heading: 'Tercers i transferències',
      paragraphs: [
        'Firebase i reCAPTCHA Enterprise, de Google, tracten per compte nostre la teva sessió i la comprovació que fas servir l’app de veritat. Google i els socis publicitaris que acceptis fan servir les seves galetes com a responsables pel seu compte; el gestor de galetes segueix el Marc de Transparència i Consentiment d’IAB Europe i et mostra qui són i per a què fa servir cadascun les teves dades.',
        'Google pot tractar dades fora de l’Espai Econòmic Europeu, emparat en el Marc de Privadesa de Dades UE-EUA i en les clàusules contractuals tipus de la Comissió Europea.',
      ],
    },
    {
      heading: 'Més informació',
      paragraphs: [
        'Com tractem les teves dades és a la política de privadesa de l’app. Per a qualsevol dubte, escriu a privacidad@thelever.app.',
      ],
    },
  ],
};
