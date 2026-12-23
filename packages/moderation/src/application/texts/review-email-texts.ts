import type { Email } from '../ports/mailer.port.ts';
import type { Decision } from '../../domain/vos/decision.vo.ts';
import type { Language } from '../../domain/vos/language.vo.ts';
import type { ReviewPurpose } from '../../domain/vos/review-purpose.vo.ts';
import { CONTACT_EMAIL } from './email-texts.ts';

/** What the person decided on, as its creator reads it: changes read the same private or public. */
type ReviewedThing = 'private' | 'publication' | 'changes' | 'translation';

const THING_OF: Readonly<Record<ReviewPurpose, ReviewedThing>> = {
  private: 'private',
  'private-changes': 'changes',
  publication: 'publication',
  'public-changes': 'changes',
  translation: 'translation',
};

/** What changes with what the person decided on. */
interface PurposeTexts {
  readonly reviewed: (date: string) => string;
  readonly approved: string;
  readonly rejected: string;
  readonly why: string;
}

interface ReviewEmailTexts {
  readonly locale: string;
  readonly hello: string;
  readonly subject: string;
  readonly decision: string;
  readonly purposes: Readonly<Record<ReviewedThing, PurposeTexts>>;
  readonly reason: string;
  readonly ruleLabel: string;
  readonly rule: (rule: string) => string;
  readonly who: string;
  readonly person: string;
  /** That the team also blocked them. */
  readonly blocked: string;
  readonly appeal: (email: string) => string;
}

// The email to the creator of a dilemma once a person of the curation team decides on it, in the
// language the dilemma was written in: a private one the automatic filter found doubtful, one to
// publish in the catalog, changes in either, or one of its automatic translations.
const TEXTS: Readonly<Record<Language, ReviewEmailTexts>> = {
  es: {
    locale: 'es-ES',
    hello: 'Hola:',
    subject: 'Hemos revisado tu dilema',
    decision: 'Decisión',
    purposes: {
      private: {
        reviewed: (date) =>
          `Una persona del equipo ha revisado el dilema privado que guardaste el ${date}.`,
        approved: 'lo hemos aprobado. Ya puedes ponerlo en una ronda.',
        rejected: 'lo hemos rechazado. En tus dilemas verás el motivo.',
        why: 'Te escribimos porque el filtro automático no pudo aprobar tu dilema y lo revisó una persona del equipo.',
      },
      publication: {
        reviewed: (date) =>
          `Una persona del equipo ha revisado el dilema que enviaste al catálogo el ${date}.`,
        approved:
          'lo hemos publicado. Empieza a salir en algunas partidas y, si gusta, entrará en el catálogo.',
        rejected: 'no lo hemos publicado. En tus dilemas verás el motivo.',
        why: 'Te escribimos porque enviaste un dilema al catálogo y lo revisó una persona del equipo.',
      },
      changes: {
        reviewed: (date) =>
          `Una persona del equipo ha revisado los cambios que guardaste en tu dilema el ${date}.`,
        approved: 'los hemos aprobado. Tu dilema ya los tiene.',
        rejected: 'los hemos rechazado. Tu dilema sigue como estaba.',
        why: 'Te escribimos porque guardaste cambios en tu dilema y los revisó una persona del equipo.',
      },
      translation: {
        reviewed: (date) =>
          `Una persona del equipo ha revisado una traducción automática del dilema que enviaste al catálogo el ${date}.`,
        approved: 'hemos publicado la traducción.',
        rejected:
          'no publicamos esa traducción. El dilema sigue publicado, y en ese idioma se lee tu texto original.',
        why: 'Te escribimos porque el filtro automático no pudo aprobar una traducción de tu dilema y la revisó una persona del equipo.',
      },
    },
    reason: 'Motivo',
    ruleLabel: 'Regla',
    rule: (rule) => `apartado ${rule} de las condiciones de uso.`,
    who: 'Quién lo decidió',
    person: 'una persona del equipo.',
    blocked:
      'Además, ya no puedes crear, editar ni publicar dilemas. Puedes seguir jugando, y tus dilemas públicos siguen en el catálogo.',
    appeal: (email) =>
      `Si no estás de acuerdo, responde a este email o escribe a ${email} y lo revisaremos de nuevo.`,
  },
  en: {
    locale: 'en-GB',
    hello: 'Hello,',
    subject: 'We have reviewed your dilemma',
    decision: 'Decision',
    purposes: {
      private: {
        reviewed: (date) =>
          `A person on the team has reviewed the private dilemma you saved on ${date}.`,
        approved: 'we have approved it. You can now put it in a round.',
        rejected: 'we have rejected it. You will find the reason in your dilemmas.',
        why: 'We are writing because the automatic filter could not approve your dilemma and a person on the team reviewed it.',
      },
      publication: {
        reviewed: (date) =>
          `A person on the team has reviewed the dilemma you sent to the catalogue on ${date}.`,
        approved:
          'we have published it. It is starting to appear in some games and, if people like it, it will enter the catalogue.',
        rejected: 'we have not published it. You will find the reason in your dilemmas.',
        why: 'We are writing because you sent a dilemma to the catalogue and a person on the team reviewed it.',
      },
      changes: {
        reviewed: (date) =>
          `A person on the team has reviewed the changes you saved to your dilemma on ${date}.`,
        approved: 'we have approved them. Your dilemma now has them.',
        rejected: 'we have rejected them. Your dilemma stays as it was.',
        why: 'We are writing because you saved changes to your dilemma and a person on the team reviewed them.',
      },
      translation: {
        reviewed: (date) =>
          `A person on the team has reviewed an automatic translation of the dilemma you sent to the catalogue on ${date}.`,
        approved: 'we have published the translation.',
        rejected:
          'we are not publishing that translation. The dilemma is still published, and in that language people read your original text.',
        why: 'We are writing because the automatic filter could not approve a translation of your dilemma and a person on the team reviewed it.',
      },
    },
    reason: 'Reason',
    ruleLabel: 'Rule',
    rule: (rule) => `section ${rule} of the terms of use.`,
    who: 'Who decided',
    person: 'a person on the team.',
    blocked:
      'You can also no longer create, edit or publish dilemmas. You can keep playing, and your public dilemmas stay in the catalogue.',
    appeal: (email) =>
      `If you disagree, reply to this email or write to ${email} and we will review it again.`,
  },
  fr: {
    locale: 'fr-FR',
    hello: 'Bonjour,',
    subject: 'Nous avons examiné ton dilemme',
    decision: 'Décision',
    purposes: {
      private: {
        reviewed: (date) =>
          `Une personne de l’équipe a examiné le dilemme privé que tu as enregistré le ${date}.`,
        approved: 'nous l’avons approuvé. Tu peux maintenant le mettre dans une manche.',
        rejected: 'nous l’avons refusé. Tu trouveras le motif dans tes dilemmes.',
        why: 'Nous t’écrivons parce que le filtre automatique n’a pas pu approuver ton dilemme et qu’une personne de l’équipe l’a examiné.',
      },
      publication: {
        reviewed: (date) =>
          `Une personne de l’équipe a examiné le dilemme que tu as envoyé au catalogue le ${date}.`,
        approved:
          'nous l’avons publié. Il commence à apparaître dans certaines parties et, s’il plaît, il entrera dans le catalogue.',
        rejected: 'nous ne l’avons pas publié. Tu trouveras le motif dans tes dilemmes.',
        why: 'Nous t’écrivons parce que tu as envoyé un dilemme au catalogue et qu’une personne de l’équipe l’a examiné.',
      },
      changes: {
        reviewed: (date) =>
          `Une personne de l’équipe a examiné les modifications que tu as enregistrées dans ton dilemme le ${date}.`,
        approved: 'nous les avons approuvées. Elles sont maintenant dans ton dilemme.',
        rejected: 'nous les avons refusées. Ton dilemme reste comme il était.',
        why: 'Nous t’écrivons parce que tu as enregistré des modifications dans ton dilemme et qu’une personne de l’équipe les a examinées.',
      },
      translation: {
        reviewed: (date) =>
          `Une personne de l’équipe a examiné une traduction automatique du dilemme que tu as envoyé au catalogue le ${date}.`,
        approved: 'nous avons publié la traduction.',
        rejected:
          'nous ne publions pas cette traduction. Le dilemme reste publié et, dans cette langue, on lit ton texte original.',
        why: 'Nous t’écrivons parce que le filtre automatique n’a pas pu approuver une traduction de ton dilemme et qu’une personne de l’équipe l’a examinée.',
      },
    },
    reason: 'Motif',
    ruleLabel: 'Règle',
    rule: (rule) => `section ${rule} des conditions d’utilisation.`,
    who: 'Qui a décidé',
    person: 'une personne de l’équipe.',
    blocked:
      'De plus, tu ne peux plus créer, modifier ni publier de dilemmes. Tu peux continuer à jouer, et tes dilemmes publics restent dans le catalogue.',
    appeal: (email) =>
      `Si tu n’es pas d’accord, réponds à cet e-mail ou écris à ${email} et nous l’examinerons à nouveau.`,
  },
  de: {
    locale: 'de-DE',
    hello: 'Hallo,',
    subject: 'Wir haben dein Dilemma geprüft',
    decision: 'Entscheidung',
    purposes: {
      private: {
        reviewed: (date) =>
          `Eine Person aus dem Team hat das private Dilemma geprüft, das du am ${date} gespeichert hast.`,
        approved: 'Wir haben es freigegeben. Du kannst es jetzt in eine Runde legen.',
        rejected: 'Wir haben es abgelehnt. Den Grund findest du bei deinen Dilemmas.',
        why: 'Wir schreiben dir, weil der automatische Filter dein Dilemma nicht freigeben konnte und eine Person aus dem Team es geprüft hat.',
      },
      publication: {
        reviewed: (date) =>
          `Eine Person aus dem Team hat das Dilemma geprüft, das du am ${date} an den Katalog geschickt hast.`,
        approved:
          'Wir haben es veröffentlicht. Es erscheint jetzt in einigen Partien und kommt in den Katalog, wenn es gefällt.',
        rejected: 'Wir haben es nicht veröffentlicht. Den Grund findest du bei deinen Dilemmas.',
        why: 'Wir schreiben dir, weil du ein Dilemma an den Katalog geschickt hast und eine Person aus dem Team es geprüft hat.',
      },
      changes: {
        reviewed: (date) =>
          `Eine Person aus dem Team hat die Änderungen geprüft, die du am ${date} an deinem Dilemma gespeichert hast.`,
        approved: 'Wir haben sie freigegeben. Dein Dilemma enthält sie jetzt.',
        rejected: 'Wir haben sie abgelehnt. Dein Dilemma bleibt, wie es war.',
        why: 'Wir schreiben dir, weil du Änderungen an deinem Dilemma gespeichert hast und eine Person aus dem Team sie geprüft hat.',
      },
      translation: {
        reviewed: (date) =>
          `Eine Person aus dem Team hat eine automatische Übersetzung des Dilemmas geprüft, das du am ${date} an den Katalog geschickt hast.`,
        approved: 'Wir haben die Übersetzung veröffentlicht.',
        rejected:
          'Wir veröffentlichen diese Übersetzung nicht. Das Dilemma bleibt veröffentlicht, und in dieser Sprache wird dein Originaltext gelesen.',
        why: 'Wir schreiben dir, weil der automatische Filter eine Übersetzung deines Dilemmas nicht freigeben konnte und eine Person aus dem Team sie geprüft hat.',
      },
    },
    reason: 'Grund',
    ruleLabel: 'Regel',
    rule: (rule) => `Abschnitt ${rule} der Nutzungsbedingungen.`,
    who: 'Wer entschieden hat',
    person: 'eine Person aus dem Team.',
    blocked:
      'Außerdem kannst du keine Dilemmas mehr erstellen, bearbeiten oder veröffentlichen. Du kannst weiterspielen, und deine öffentlichen Dilemmas bleiben im Katalog.',
    appeal: (email) =>
      `Wenn du nicht einverstanden bist, antworte auf diese E-Mail oder schreib an ${email}, dann prüfen wir es erneut.`,
  },
  it: {
    locale: 'it-IT',
    hello: 'Ciao,',
    subject: 'Abbiamo esaminato il tuo dilemma',
    decision: 'Decisione',
    purposes: {
      private: {
        reviewed: (date) =>
          `Una persona del team ha esaminato il dilemma privato che hai salvato il ${date}.`,
        approved: 'l’abbiamo approvato. Ora puoi metterlo in un round.',
        rejected: 'l’abbiamo rifiutato. Troverai il motivo tra i tuoi dilemmi.',
        why: 'Ti scriviamo perché il filtro automatico non ha potuto approvare il tuo dilemma e una persona del team l’ha esaminato.',
      },
      publication: {
        reviewed: (date) =>
          `Una persona del team ha esaminato il dilemma che hai inviato al catalogo il ${date}.`,
        approved:
          'l’abbiamo pubblicato. Comincia a uscire in alcune partite e, se piace, entrerà nel catalogo.',
        rejected: 'non l’abbiamo pubblicato. Troverai il motivo tra i tuoi dilemmi.',
        why: 'Ti scriviamo perché hai inviato un dilemma al catalogo e una persona del team l’ha esaminato.',
      },
      changes: {
        reviewed: (date) =>
          `Una persona del team ha esaminato le modifiche che hai salvato nel tuo dilemma il ${date}.`,
        approved: 'le abbiamo approvate. Ora fanno parte del tuo dilemma.',
        rejected: 'le abbiamo rifiutate. Il tuo dilemma resta com’era.',
        why: 'Ti scriviamo perché hai salvato delle modifiche nel tuo dilemma e una persona del team le ha esaminate.',
      },
      translation: {
        reviewed: (date) =>
          `Una persona del team ha esaminato una traduzione automatica del dilemma che hai inviato al catalogo il ${date}.`,
        approved: 'abbiamo pubblicato la traduzione.',
        rejected:
          'non pubblichiamo quella traduzione. Il dilemma resta pubblicato e in quella lingua si legge il tuo testo originale.',
        why: 'Ti scriviamo perché il filtro automatico non ha potuto approvare una traduzione del tuo dilemma e una persona del team l’ha esaminata.',
      },
    },
    reason: 'Motivo',
    ruleLabel: 'Regola',
    rule: (rule) => `sezione ${rule} delle condizioni d’uso.`,
    who: 'Chi ha deciso',
    person: 'una persona del team.',
    blocked:
      'Inoltre, non puoi più creare, modificare né pubblicare dilemmi. Puoi continuare a giocare e i tuoi dilemmi pubblici restano nel catalogo.',
    appeal: (email) =>
      `Se non sei d’accordo, rispondi a questa email o scrivi a ${email} e lo esamineremo di nuovo.`,
  },
  pt: {
    locale: 'pt-PT',
    hello: 'Olá,',
    subject: 'Revimos o teu dilema',
    decision: 'Decisão',
    purposes: {
      private: {
        reviewed: (date) => `Uma pessoa da equipa reviu o dilema privado que guardaste a ${date}.`,
        approved: 'aprovámo-lo. Já o podes pôr numa ronda.',
        rejected: 'rejeitámo-lo. Vais encontrar o motivo nos teus dilemas.',
        why: 'Escrevemos-te porque o filtro automático não conseguiu aprovar o teu dilema e uma pessoa da equipa reviu-o.',
      },
      publication: {
        reviewed: (date) =>
          `Uma pessoa da equipa reviu o dilema que enviaste para o catálogo a ${date}.`,
        approved:
          'publicámo-lo. Começa a sair em algumas partidas e, se agradar, entrará no catálogo.',
        rejected: 'não o publicámos. Vais encontrar o motivo nos teus dilemas.',
        why: 'Escrevemos-te porque enviaste um dilema para o catálogo e uma pessoa da equipa reviu-o.',
      },
      changes: {
        reviewed: (date) =>
          `Uma pessoa da equipa reviu as alterações que guardaste no teu dilema a ${date}.`,
        approved: 'aprovámo-las. O teu dilema já as tem.',
        rejected: 'rejeitámo-las. O teu dilema continua como estava.',
        why: 'Escrevemos-te porque guardaste alterações no teu dilema e uma pessoa da equipa reviu-as.',
      },
      translation: {
        reviewed: (date) =>
          `Uma pessoa da equipa reviu uma tradução automática do dilema que enviaste para o catálogo a ${date}.`,
        approved: 'publicámos a tradução.',
        rejected:
          'não publicamos essa tradução. O dilema continua publicado e, nesse idioma, lê-se o teu texto original.',
        why: 'Escrevemos-te porque o filtro automático não conseguiu aprovar uma tradução do teu dilema e uma pessoa da equipa reviu-a.',
      },
    },
    reason: 'Motivo',
    ruleLabel: 'Regra',
    rule: (rule) => `secção ${rule} das condições de utilização.`,
    who: 'Quem decidiu',
    person: 'uma pessoa da equipa.',
    blocked:
      'Além disso, já não podes criar, editar nem publicar dilemas. Podes continuar a jogar, e os teus dilemas públicos continuam no catálogo.',
    appeal: (email) =>
      `Se não concordares, responde a este email ou escreve para ${email} e voltaremos a revê-lo.`,
  },
  ca: {
    locale: 'ca-ES',
    hello: 'Hola,',
    subject: 'Hem revisat el teu dilema',
    decision: 'Decisió',
    purposes: {
      private: {
        reviewed: (date) =>
          `Una persona de l’equip ha revisat el dilema privat que vas desar el ${date}.`,
        approved: 'l’hem aprovat. Ja el pots posar en una ronda.',
        rejected: 'l’hem rebutjat. Trobaràs el motiu als teus dilemes.',
        why: 'T’escrivim perquè el filtre automàtic no va poder aprovar el teu dilema i el va revisar una persona de l’equip.',
      },
      publication: {
        reviewed: (date) =>
          `Una persona de l’equip ha revisat el dilema que vas enviar al catàleg el ${date}.`,
        approved:
          'l’hem publicat. Comença a sortir en algunes partides i, si agrada, entrarà al catàleg.',
        rejected: 'no l’hem publicat. Trobaràs el motiu als teus dilemes.',
        why: 'T’escrivim perquè vas enviar un dilema al catàleg i el va revisar una persona de l’equip.',
      },
      changes: {
        reviewed: (date) =>
          `Una persona de l’equip ha revisat els canvis que vas desar al teu dilema el ${date}.`,
        approved: 'els hem aprovat. El teu dilema ja els té.',
        rejected: 'els hem rebutjat. El teu dilema continua com estava.',
        why: 'T’escrivim perquè vas desar canvis al teu dilema i els va revisar una persona de l’equip.',
      },
      translation: {
        reviewed: (date) =>
          `Una persona de l’equip ha revisat una traducció automàtica del dilema que vas enviar al catàleg el ${date}.`,
        approved: 'hem publicat la traducció.',
        rejected:
          'no publiquem aquesta traducció. El dilema continua publicat i, en aquest idioma, es llegeix el teu text original.',
        why: 'T’escrivim perquè el filtre automàtic no va poder aprovar una traducció del teu dilema i la va revisar una persona de l’equip.',
      },
    },
    reason: 'Motiu',
    ruleLabel: 'Regla',
    rule: (rule) => `apartat ${rule} de les condicions d’ús.`,
    who: 'Qui ho va decidir',
    person: 'una persona de l’equip.',
    blocked:
      'A més, ja no pots crear, editar ni publicar dilemes. Pots continuar jugant, i els teus dilemes públics continuen al catàleg.',
    appeal: (email) =>
      `Si no hi estàs d’acord, respon aquest correu o escriu a ${email} i ho revisarem de nou.`,
  },
};

/** The decision of the team on a dilemma of a player, to the email of its creator. */
export function reviewDecisionEmail({
  to,
  language,
  purpose,
  flaggedAt,
  decision,
  blocked,
}: {
  readonly to: string;
  readonly language: Language;
  readonly purpose: ReviewPurpose;
  readonly flaggedAt: Date;
  readonly decision: Decision;
  /** Whether the team blocked them with it. */
  readonly blocked: boolean;
}): Email {
  const texts = TEXTS[language];
  const about = texts.purposes[THING_OF[purpose]];
  const date = new Intl.DateTimeFormat(texts.locale, {
    dateStyle: 'long',
    timeZone: 'Europe/Madrid',
  }).format(flaggedAt);
  const lines =
    decision.outcome === 'kept'
      ? [`${texts.decision}: ${about.approved}`, `${texts.who}: ${texts.person}`]
      : [
          `${texts.decision}: ${about.rejected}`,
          `${texts.reason}: ${decision.translatedFacts[language]}`,
          `${texts.ruleLabel}: ${texts.rule(decision.rule)}`,
          `${texts.who}: ${texts.person}`,
        ];
  return {
    to,
    subject: texts.subject,
    text: [
      texts.hello,
      about.reviewed(date),
      lines.join('\n'),
      ...(blocked ? [texts.blocked] : []),
      ...(decision.outcome === 'kept' ? [] : [texts.appeal(CONTACT_EMAIL)]),
      about.why,
    ].join('\n\n'),
  };
}
