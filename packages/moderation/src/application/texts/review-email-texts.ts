import type { Email } from '../ports/mailer.port.ts';
import type { Decision } from '../../domain/vos/decision.vo.ts';
import type { Language } from '../../domain/vos/language.vo.ts';
import { CONTACT_EMAIL } from './email-texts.ts';

interface ReviewEmailTexts {
  readonly locale: string;
  readonly hello: string;
  readonly subject: string;
  readonly reviewed: (date: string) => string;
  readonly decision: string;
  readonly approved: string;
  readonly rejected: string;
  readonly reason: string;
  readonly ruleLabel: string;
  readonly rule: (rule: string) => string;
  readonly who: string;
  readonly person: string;
  readonly appeal: (email: string) => string;
  readonly why: string;
}

// The email to the creator of a private dilemma the automatic filter found doubtful, once a person
// of the curation team decides on it, in the language the dilemma was written in.
const TEXTS: Readonly<Record<Language, ReviewEmailTexts>> = {
  es: {
    locale: 'es-ES',
    hello: 'Hola:',
    subject: 'Hemos revisado tu dilema',
    reviewed: (date) =>
      `Una persona del equipo ha revisado el dilema privado que guardaste el ${date}.`,
    decision: 'Decisión',
    approved: 'lo hemos aprobado. Ya puedes ponerlo en una ronda.',
    rejected: 'lo hemos rechazado. En tus dilemas verás el motivo.',
    reason: 'Motivo',
    ruleLabel: 'Regla',
    rule: (rule) => `apartado ${rule} de las condiciones de uso.`,
    who: 'Quién lo decidió',
    person: 'una persona del equipo.',
    appeal: (email) =>
      `Si no estás de acuerdo, responde a este email o escribe a ${email} y lo revisaremos de nuevo.`,
    why: 'Te escribimos porque el filtro automático no pudo aprobar tu dilema y lo revisó una persona del equipo.',
  },
  en: {
    locale: 'en-GB',
    hello: 'Hello,',
    subject: 'We have reviewed your dilemma',
    reviewed: (date) =>
      `A person on the team has reviewed the private dilemma you saved on ${date}.`,
    decision: 'Decision',
    approved: 'we have approved it. You can now put it in a round.',
    rejected: 'we have rejected it. You will find the reason in your dilemmas.',
    reason: 'Reason',
    ruleLabel: 'Rule',
    rule: (rule) => `section ${rule} of the terms of use.`,
    who: 'Who decided',
    person: 'a person on the team.',
    appeal: (email) =>
      `If you disagree, reply to this email or write to ${email} and we will review it again.`,
    why: 'We are writing because the automatic filter could not approve your dilemma and a person on the team reviewed it.',
  },
  fr: {
    locale: 'fr-FR',
    hello: 'Bonjour,',
    subject: 'Nous avons examiné ton dilemme',
    reviewed: (date) =>
      `Une personne de l’équipe a examiné le dilemme privé que tu as enregistré le ${date}.`,
    decision: 'Décision',
    approved: 'nous l’avons approuvé. Tu peux maintenant le mettre dans une manche.',
    rejected: 'nous l’avons refusé. Tu trouveras le motif dans tes dilemmes.',
    reason: 'Motif',
    ruleLabel: 'Règle',
    rule: (rule) => `section ${rule} des conditions d’utilisation.`,
    who: 'Qui a décidé',
    person: 'une personne de l’équipe.',
    appeal: (email) =>
      `Si tu n’es pas d’accord, réponds à cet e-mail ou écris à ${email} et nous l’examinerons à nouveau.`,
    why: 'Nous t’écrivons parce que le filtre automatique n’a pas pu approuver ton dilemme et qu’une personne de l’équipe l’a examiné.',
  },
  de: {
    locale: 'de-DE',
    hello: 'Hallo,',
    subject: 'Wir haben dein Dilemma geprüft',
    reviewed: (date) =>
      `Eine Person aus dem Team hat das private Dilemma geprüft, das du am ${date} gespeichert hast.`,
    decision: 'Entscheidung',
    approved: 'Wir haben es freigegeben. Du kannst es jetzt in eine Runde legen.',
    rejected: 'Wir haben es abgelehnt. Den Grund findest du bei deinen Dilemmas.',
    reason: 'Grund',
    ruleLabel: 'Regel',
    rule: (rule) => `Abschnitt ${rule} der Nutzungsbedingungen.`,
    who: 'Wer entschieden hat',
    person: 'eine Person aus dem Team.',
    appeal: (email) =>
      `Wenn du nicht einverstanden bist, antworte auf diese E-Mail oder schreib an ${email}, dann prüfen wir es erneut.`,
    why: 'Wir schreiben dir, weil der automatische Filter dein Dilemma nicht freigeben konnte und eine Person aus dem Team es geprüft hat.',
  },
  it: {
    locale: 'it-IT',
    hello: 'Ciao,',
    subject: 'Abbiamo esaminato il tuo dilemma',
    reviewed: (date) =>
      `Una persona del team ha esaminato il dilemma privato che hai salvato il ${date}.`,
    decision: 'Decisione',
    approved: 'l’abbiamo approvato. Ora puoi metterlo in un round.',
    rejected: 'l’abbiamo rifiutato. Troverai il motivo tra i tuoi dilemmi.',
    reason: 'Motivo',
    ruleLabel: 'Regola',
    rule: (rule) => `sezione ${rule} delle condizioni d’uso.`,
    who: 'Chi ha deciso',
    person: 'una persona del team.',
    appeal: (email) =>
      `Se non sei d’accordo, rispondi a questa email o scrivi a ${email} e lo esamineremo di nuovo.`,
    why: 'Ti scriviamo perché il filtro automatico non ha potuto approvare il tuo dilemma e una persona del team l’ha esaminato.',
  },
  pt: {
    locale: 'pt-PT',
    hello: 'Olá,',
    subject: 'Revimos o teu dilema',
    reviewed: (date) => `Uma pessoa da equipa reviu o dilema privado que guardaste a ${date}.`,
    decision: 'Decisão',
    approved: 'aprovámo-lo. Já o podes pôr numa ronda.',
    rejected: 'rejeitámo-lo. Vais encontrar o motivo nos teus dilemas.',
    reason: 'Motivo',
    ruleLabel: 'Regra',
    rule: (rule) => `secção ${rule} das condições de utilização.`,
    who: 'Quem decidiu',
    person: 'uma pessoa da equipa.',
    appeal: (email) =>
      `Se não concordares, responde a este email ou escreve para ${email} e voltaremos a revê-lo.`,
    why: 'Escrevemos-te porque o filtro automático não conseguiu aprovar o teu dilema e uma pessoa da equipa reviu-o.',
  },
  ca: {
    locale: 'ca-ES',
    hello: 'Hola,',
    subject: 'Hem revisat el teu dilema',
    reviewed: (date) =>
      `Una persona de l’equip ha revisat el dilema privat que vas desar el ${date}.`,
    decision: 'Decisió',
    approved: 'l’hem aprovat. Ja el pots posar en una ronda.',
    rejected: 'l’hem rebutjat. Trobaràs el motiu als teus dilemes.',
    reason: 'Motiu',
    ruleLabel: 'Regla',
    rule: (rule) => `apartat ${rule} de les condicions d’ús.`,
    who: 'Qui ho va decidir',
    person: 'una persona de l’equip.',
    appeal: (email) =>
      `Si no hi estàs d’acord, respon aquest correu o escriu a ${email} i ho revisarem de nou.`,
    why: 'T’escrivim perquè el filtre automàtic no va poder aprovar el teu dilema i el va revisar una persona de l’equip.',
  },
};

/** The decision of the team on a doubtful private dilemma, to the email of its creator. */
export function reviewDecisionEmail(
  to: string,
  language: Language,
  flaggedAt: Date,
  decision: Decision,
): Email {
  const texts = TEXTS[language];
  const date = new Intl.DateTimeFormat(texts.locale, {
    dateStyle: 'long',
    timeZone: 'Europe/Madrid',
  }).format(flaggedAt);
  const lines =
    decision.outcome === 'kept'
      ? [`${texts.decision}: ${texts.approved}`, `${texts.who}: ${texts.person}`]
      : [
          `${texts.decision}: ${texts.rejected}`,
          `${texts.reason}: ${decision.translatedFacts[language]}`,
          `${texts.ruleLabel}: ${texts.rule(decision.rule)}`,
          `${texts.who}: ${texts.person}`,
        ];
  return {
    to,
    subject: texts.subject,
    text: [
      texts.hello,
      texts.reviewed(date),
      lines.join('\n'),
      ...(decision.outcome === 'kept' ? [] : [texts.appeal(CONTACT_EMAIL)]),
      texts.why,
    ].join('\n\n'),
  };
}
