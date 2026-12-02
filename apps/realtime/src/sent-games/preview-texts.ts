import type { AmbienceOrCustom } from '@thelever-app/game';

/** What the preview of the link to a sent game says, in each language of the app. */
interface PreviewTexts {
  readonly title: (sender: string) => string;
  /** When it closes, from how the device of the sender said it: «mañana a las 16:00». */
  readonly closes: (when: string) => string;
  readonly description: (ambience: string, dilemmas: number, adultsOnly: boolean) => string;
  readonly ambiences: Readonly<Record<AmbienceOrCustom, string>>;
  /** The preview of a link that leads to no game: it may be gone already. */
  readonly gone: string;
}

const TEXTS: Readonly<Record<string, PreviewTexts>> = {
  es: {
    title: (sender) => `Partida de ${sender}`,
    closes: (when) => `cierra ${when}`,
    description: (ambience, dilemmas, adultsOnly) =>
      `${ambience} · ${dilemmas} dilemas${adultsOnly ? ' · Solo +18' : ''}. Se vota por separado.`,
    ambiences: {
      classic: 'Clásica',
      spicy: 'Picante',
      'no-filter': 'Sin filtro',
      custom: 'Personalizada',
    },
    gone: 'Dilemas morales para jugar con tu grupo.',
  },
  ca: {
    title: (sender) => `Partida de ${sender}`,
    closes: (when) => `tanca ${when}`,
    description: (ambience, dilemmas, adultsOnly) =>
      `${ambience} · ${dilemmas} dilemes${adultsOnly ? ' · Només +18' : ''}. Es vota per separat.`,
    ambiences: {
      classic: 'Clàssica',
      spicy: 'Picant',
      'no-filter': 'Sense filtre',
      custom: 'Personalitzada',
    },
    gone: 'Dilemes morals per jugar amb el teu grup.',
  },
  en: {
    title: (sender) => `${sender}'s game`,
    closes: (when) => `closes ${when}`,
    description: (ambience, dilemmas, adultsOnly) =>
      `${ambience} · ${dilemmas} dilemmas${adultsOnly ? ' · 18+ only' : ''}. Everyone votes separately.`,
    ambiences: { classic: 'Classic', spicy: 'Spicy', 'no-filter': 'No filter', custom: 'Custom' },
    gone: 'Moral dilemmas to play with your group.',
  },
  fr: {
    title: (sender) => `Partie de ${sender}`,
    closes: (when) => `se termine ${when}`,
    description: (ambience, dilemmas, adultsOnly) =>
      `${ambience} · ${dilemmas} dilemmes${adultsOnly ? ' · +18 uniquement' : ''}. Chacun vote de son côté.`,
    ambiences: {
      classic: 'Classique',
      spicy: 'Épicée',
      'no-filter': 'Sans filtre',
      custom: 'Personnalisée',
    },
    gone: 'Des dilemmes moraux à jouer avec ton groupe.',
  },
  de: {
    title: (sender) => `Spiel von ${sender}`,
    closes: (when) => `endet ${when}`,
    description: (ambience, dilemmas, adultsOnly) =>
      `${ambience} · ${dilemmas} Dilemmata${adultsOnly ? ' · Nur ab 18' : ''}. Jede Person stimmt für sich ab.`,
    ambiences: {
      classic: 'Klassisch',
      spicy: 'Pikant',
      'no-filter': 'Ohne Filter',
      custom: 'Eigene',
    },
    gone: 'Moralische Dilemmata für deine Gruppe.',
  },
  it: {
    title: (sender) => `Partita di ${sender}`,
    closes: (when) => `si chiude ${when}`,
    description: (ambience, dilemmas, adultsOnly) =>
      `${ambience} · ${dilemmas} dilemmi${adultsOnly ? ' · Solo +18' : ''}. Si vota separatamente.`,
    ambiences: {
      classic: 'Classica',
      spicy: 'Piccante',
      'no-filter': 'Senza filtri',
      custom: 'Personalizzata',
    },
    gone: 'Dilemmi morali da giocare con il tuo gruppo.',
  },
  pt: {
    title: (sender) => `Partida de ${sender}`,
    closes: (when) => `fecha ${when}`,
    description: (ambience, dilemmas, adultsOnly) =>
      `${ambience} · ${dilemmas} dilemas${adultsOnly ? ' · Só +18' : ''}. Vota-se em separado.`,
    ambiences: {
      classic: 'Clássica',
      spicy: 'Picante',
      'no-filter': 'Sem filtro',
      custom: 'Personalizada',
    },
    gone: 'Dilemas morais para jogar com o teu grupo.',
  },
};

/** The texts of the preview in the language given, or in Spanish, the one of the app by default. */
export function previewTextsIn(language: string): PreviewTexts {
  return TEXTS[language] ?? TEXTS['es']!;
}
