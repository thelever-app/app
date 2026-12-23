import type { LanguageDto } from '@thelever-app/protocol';

/** The words of the email with the link to sign in, in one language; `{email}` is the address. */
export interface SignInLinkTexts {
  readonly subject: string;
  readonly greeting: string;
  /** What the button does, in the version in HTML. */
  readonly intro: string;
  /** What the link does, in the version in plain text, which has no button. */
  readonly introText: string;
  readonly button: string;
  readonly expiry: string;
  readonly fallback: string;
  readonly ignore: string;
  /** What the email is used for, as the form that asks for it says. */
  readonly use: string;
}

/** The language of the email when the app asked in one it does not have: the one of the app. */
const DEFAULT_LANGUAGE: LanguageDto = 'es';

/** The texts of the email in each language of the app. */
const SIGN_IN_LINK_TEXTS: Readonly<Record<LanguageDto, SignInLinkTexts>> = {
  es: {
    subject: 'Tu enlace para entrar en TheLever',
    greeting: 'Hola:',
    intro: 'Toca el botón para entrar en TheLever con {email}. No hace falta contraseña.',
    introText: 'Abre este enlace para entrar en TheLever con {email}. No hace falta contraseña.',
    button: 'Entrar en TheLever',
    expiry:
      'El enlace solo vale un rato y una sola vez. Ábrelo en el mismo dispositivo en el que lo pediste.',
    fallback: 'Si el botón no funciona, copia este enlace en el navegador.',
    ignore: 'Si no lo has pedido tú, ignora este email. Nadie podrá entrar sin abrir este enlace.',
    use: 'Usamos tu email para que entres, para avisarte sobre tus datos, para comprobar que eres tú si nos pides algo sobre ellos y para contarte qué decidimos sobre tus reportes o tu contenido. Para novedades o publicidad, solo si nos das permiso.',
  },
  en: {
    subject: 'Your link to sign in to TheLever',
    greeting: 'Hi,',
    intro: 'Tap the button to sign in to TheLever with {email}. No password needed.',
    introText: 'Open this link to sign in to TheLever with {email}. No password needed.',
    button: 'Sign in to TheLever',
    expiry:
      'The link only lasts a while and works only once. Open it on the same device you asked for it on.',
    fallback: "If the button doesn't work, copy this link into your browser.",
    ignore:
      "If you didn't ask for it, ignore this email. Nobody can sign in without opening this link.",
    use: "We use your email to sign you in, to tell you about your data, to check it's you if you ask us something about it and to tell you what we decide about your reports or your content. For news or advertising, only if you give us permission.",
  },
  ca: {
    subject: 'El teu enllaç per entrar a TheLever',
    greeting: 'Hola,',
    intro: 'Toca el botó per entrar a TheLever amb {email}. No cal contrasenya.',
    introText: 'Obre aquest enllaç per entrar a TheLever amb {email}. No cal contrasenya.',
    button: 'Entrar a TheLever',
    expiry:
      "L'enllaç només val una estona i una sola vegada. Obre'l al mateix dispositiu on el vas demanar.",
    fallback: 'Si el botó no funciona, copia aquest enllaç al navegador.',
    ignore:
      "Si no l'has demanat tu, ignora aquest correu. Ningú no podrà entrar sense obrir aquest enllaç.",
    use: 'Fem servir el teu correu perquè entris, per avisar-te sobre les teves dades, per comprovar que ets tu si ens demanes alguna cosa sobre elles i per explicar-te què decidim sobre els teus informes o el teu contingut. Per a novetats o publicitat, només si ens en dones permís.',
  },
  de: {
    subject: 'Dein Link zur Anmeldung bei TheLever',
    greeting: 'Hallo,',
    intro:
      'Tippe auf den Button, um dich mit {email} bei TheLever anzumelden. Ein Passwort brauchst du nicht.',
    introText:
      'Öffne diesen Link, um dich mit {email} bei TheLever anzumelden. Ein Passwort brauchst du nicht.',
    button: 'Bei TheLever anmelden',
    expiry:
      'Der Link gilt nur eine Weile und nur einmal. Öffne ihn auf demselben Gerät, auf dem du ihn angefordert hast.',
    fallback: 'Wenn der Button nicht funktioniert, kopiere diesen Link in deinen Browser.',
    ignore:
      'Wenn du ihn nicht angefordert hast, ignoriere diese E-Mail. Ohne diesen Link kann sich niemand anmelden.',
    use: 'Wir nutzen deine E-Mail-Adresse, damit du dich anmelden kannst, um dich über deine Daten zu informieren, um zu prüfen, dass du es bist, wenn du uns etwas dazu fragst, und um dir mitzuteilen, was wir zu deinen Meldungen oder deinen Inhalten entscheiden. Für Neuigkeiten oder Werbung nur, wenn du es uns erlaubst.',
  },
  fr: {
    subject: 'Ton lien pour te connecter à TheLever',
    greeting: 'Bonjour,',
    intro:
      'Touche le bouton pour te connecter à TheLever avec {email}. Pas besoin de mot de passe.',
    introText:
      'Ouvre ce lien pour te connecter à TheLever avec {email}. Pas besoin de mot de passe.',
    button: 'Se connecter à TheLever',
    expiry:
      "Le lien n'est valable que peu de temps, et une seule fois. Ouvre-le sur le même appareil que celui où tu l'as demandé.",
    fallback: 'Si le bouton ne marche pas, copie ce lien dans ton navigateur.',
    ignore:
      "Si tu ne l'as pas demandé, ignore cet e-mail. Personne ne peut se connecter sans ouvrir ce lien.",
    use: "Nous utilisons ton e-mail pour te connecter, pour te prévenir au sujet de tes données, pour vérifier que c'est bien toi si tu nous demandes quelque chose à leur sujet et pour te dire ce que nous décidons sur tes signalements ou ton contenu. Pour des nouveautés ou de la publicité, seulement si tu nous le permets.",
  },
  it: {
    subject: 'Il tuo link per accedere a TheLever',
    greeting: 'Ciao,',
    intro: 'Tocca il pulsante per accedere a TheLever con {email}. Non serve la password.',
    introText: 'Apri questo link per accedere a TheLever con {email}. Non serve la password.',
    button: 'Accedi a TheLever',
    expiry:
      'Il link è valido solo per poco tempo e una sola volta. Aprilo sullo stesso dispositivo da cui l’hai chiesto.',
    fallback: 'Se il pulsante non funziona, copia questo link nel browser.',
    ignore:
      'Se non l’hai chiesto tu, ignora questa email. Nessuno può accedere senza aprire questo link.',
    use: 'Usiamo la tua email per farti accedere, per avvisarti sui tuoi dati, per verificare che sei tu se ci chiedi qualcosa su di essi e per dirti cosa decidiamo sulle tue segnalazioni o sui tuoi contenuti. Per novità o pubblicità, solo se ci dai il permesso.',
  },
  pt: {
    subject: 'A tua ligação para entrar no TheLever',
    greeting: 'Olá,',
    intro: 'Toca no botão para entrares no TheLever com {email}. Não precisas de palavra-passe.',
    introText:
      'Abre esta ligação para entrares no TheLever com {email}. Não precisas de palavra-passe.',
    button: 'Entrar no TheLever',
    expiry:
      'A ligação só vale durante algum tempo e uma única vez. Abre-a no mesmo dispositivo onde a pediste.',
    fallback: 'Se o botão não funcionar, copia esta ligação para o navegador.',
    ignore:
      'Se não foste tu a pedi-la, ignora este email. Ninguém pode entrar sem abrir esta ligação.',
    use: 'Usamos o teu email para entrares, para te avisarmos sobre os teus dados, para confirmarmos que és tu se nos pedires algo sobre eles e para te contarmos o que decidimos sobre as tuas denúncias ou o teu conteúdo. Para novidades ou publicidade, só se nos deres autorização.',
  },
};

/** The language the email is written in: the one of the app, or the default if it has no texts. */
export function signInLinkLanguage(language: string): LanguageDto {
  return Object.hasOwn(SIGN_IN_LINK_TEXTS, language) ? (language as LanguageDto) : DEFAULT_LANGUAGE;
}

/** The texts of the email in that language of the app. */
export function signInLinkTexts(language: LanguageDto): SignInLinkTexts {
  return SIGN_IN_LINK_TEXTS[language];
}
