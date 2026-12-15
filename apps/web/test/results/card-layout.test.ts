import type { AvatarDto, DailyDilemmaDto } from '@thelever-app/protocol';
import type { TFunction } from 'i18next';
import { describe, expect, it } from 'vitest';
import { dailyCardOf } from '../../src/daily/daily-card.ts';
import { createI18n } from '../../src/i18n/i18n.ts';
import type { CardContent } from '../../src/results/card-content.ts';
import {
  LEFT,
  RIGHT,
  SAFE_BOTTOM,
  SAFE_TOP,
  layoutCard,
  linesOf,
  type CardLayout,
  type Measure,
  type Paint,
} from '../../src/results/card-layout.ts';

/** Wider than Barlow and Barlow Condensed really are, so the cases are worse than the real ones. */
const measure: Measure = (text, font) =>
  [...text].length * font.size * ((font.family === 'display' ? 0.46 : 0.56) + font.spacing);

const AVATAR: AvatarDto = { face: 'face-01', hair: 'hair-01', color: 'turquoise' };

interface Words {
  readonly question: string;
  readonly options: readonly [string, string, string, string];
  readonly league: string;
}

/** The longest question of the catalog is about 60 words: each sentence, three times. */
const WORDS: Readonly<Record<string, Words>> = {
  es: {
    question:
      'Un tren sin frenos va directo hacia cinco trabajadores que reparan la vía y no lo oyen; puedes desviarlo hacia otra vía donde trabaja tu mejor amigo de la infancia.',
    options: [
      'Accionar la palanca y desviar el tren hacia la vía de mi amigo de la infancia',
      'No tocar nada y dejar que el tren siga su camino hacia los cinco trabajadores',
      'Gritar con todas mis fuerzas para avisarles aunque seguramente no me oigan',
      'Bloquear la palanca a medio camino para intentar descarrilar el tren entero',
    ],
    league: 'Los insomnes del tercero izquierda de Lavapiés',
  },
  en: {
    question:
      'A runaway train is heading straight for five workers repairing the track who cannot hear it; you can switch it onto another track where your oldest childhood friend works alone.',
    options: [
      'Pull the lever and send the train onto the track where my childhood friend works',
      'Touch nothing and let the train carry on towards the five workers on the track',
      'Shout as loud as I possibly can to warn them even though they probably will not hear',
      'Jam the lever halfway across to try to derail the whole train before it gets there',
    ],
    league: 'The insomniacs of the third floor on the left',
  },
  ca: {
    question:
      "Un tren sense frens va directe cap a cinc treballadors que reparen la via i no el senten; pots desviar-lo cap a una altra via on treballa el teu millor amic d'infància.",
    options: [
      "Accionar la palanca i desviar el tren cap a la via del meu amic d'infància",
      'No tocar res i deixar que el tren segueixi el seu camí cap als cinc treballadors',
      'Cridar amb totes les meves forces per avisar-los encara que segurament no em sentin',
      'Bloquejar la palanca a mig camí per intentar fer descarrilar el tren sencer',
    ],
    league: "Els insomnes del tercer esquerra de l'Eixample",
  },
  de: {
    question:
      'Ein führerloser Güterzug rast auf fünf Gleisbauarbeiter zu, die ihn nicht hören; du kannst die Weichenstellanlage umlegen, dann trifft er deinen ältesten Kindheitsfreund, der allein arbeitet.',
    options: [
      'Den Weichenhebel umlegen und den Güterzug auf das Gleis meines Kindheitsfreundes lenken',
      'Nichts anfassen und den Güterzug weiter auf die fünf Gleisbauarbeiter zufahren lassen',
      'So laut wie möglich schreien, um sie zu warnen, auch wenn sie mich wahrscheinlich nicht hören',
      'Den Weichenhebel auf halbem Weg blockieren, um den ganzen Güterzug entgleisen zu lassen',
    ],
    league: 'Die Schlaflosen aus dem dritten Stock links',
  },
  fr: {
    question:
      "Un train sans freins fonce droit sur cinq ouvriers qui réparent la voie et ne l'entendent pas ; tu peux l'aiguiller vers une autre voie où travaille ton plus vieil ami d'enfance.",
    options: [
      "Actionner le levier et envoyer le train sur la voie de mon ami d'enfance",
      'Ne toucher à rien et laisser le train continuer vers les cinq ouvriers sur la voie',
      "Crier de toutes mes forces pour les prévenir même s'ils ne m'entendront sûrement pas",
      'Bloquer le levier à mi-course pour essayer de faire dérailler tout le train',
    ],
    league: 'Les insomniaques du troisième étage gauche',
  },
  it: {
    question:
      "Un treno senza freni corre dritto verso cinque operai che riparano i binari e non lo sentono; puoi deviarlo su un altro binario dove lavora il tuo più vecchio amico d'infanzia.",
    options: [
      "Azionare la leva e deviare il treno sul binario del mio amico d'infanzia",
      'Non toccare niente e lasciare che il treno prosegua verso i cinque operai sui binari',
      'Urlare con tutte le mie forze per avvisarli anche se probabilmente non mi sentiranno',
      'Bloccare la leva a metà corsa per provare a far deragliare il treno intero',
    ],
    league: 'Gli insonni del terzo piano a sinistra',
  },
  pt: {
    question:
      'Um comboio sem travões segue direito a cinco trabalhadores que reparam a linha e não o ouvem; podes desviá-lo para outra linha onde trabalha o teu amigo de infância mais antigo.',
    options: [
      'Puxar a alavanca e desviar o comboio para a linha do meu amigo de infância',
      'Não tocar em nada e deixar o comboio seguir na direção dos cinco trabalhadores',
      'Gritar com todas as minhas forças para os avisar mesmo que provavelmente não me ouçam',
      'Bloquear a alavanca a meio caminho para tentar descarrilar o comboio inteiro',
    ],
    league: 'Os insones do terceiro andar à esquerda',
  },
};

const LANGUAGES = Object.keys(WORDS);
/** The longest nicknames: 20 letters, some without a space to break at. */
const NAMES = [
  'Maximiliano Fernández',
  'Wenceslao_Villanueva',
  'Bartholomäus Schmidt',
  'Anastasia Rodríguez',
  'Constantinopolitano',
  'Guillermina Echevarr',
  'Marie-Christine Bon',
  'Leopoldo Domínguez1',
].map((name) => name.slice(0, 20));
const TITLES = [
  'almas-gemelas',
  'verso-suelto',
  'la-voz-del-grupo',
  'iman-de-reacciones',
  'enigma',
  'libro-abierto',
  'el-mentalista',
  'ojo-de-halcon',
  'el-rayo',
] as const;

const SHARES = [31, 27, 23, 19];
const COLORS = ['--color-option-1', '--color-option-2', '--color-option-3', '--color-option-4'];

function longQuestion(words: Words): string {
  return [words.question, words.question, words.question].join(' ');
}

function barsOf(options: readonly string[], language: string) {
  return options.map((text, index) => ({
    text,
    percent: SHARES[index]!,
    shown: `${new Intl.NumberFormat(language).format(SHARES[index]!)}\u00a0%`,
    color: COLORS[index]!,
  }));
}

function dailyOf(t: TFunction, language: string, question: string, options: readonly string[]) {
  const dilemma: DailyDilemmaDto = {
    ambience: 'classic',
    dilemmaId: 'test-dilemma',
    version: 1,
    publicId: 'test-public',
    category: 'life-and-death',
    language: language as DailyDilemmaDto['language'],
    text: question,
    options: options.map((text, index) => ({ optionId: `test-option-${index}`, text })),
    yours: {
      optionId: 'test-option-0',
      worldPrediction: null,
      world: {
        shown: true,
        answers: 1_234_567,
        options: options.map((_, index) => ({
          optionId: `test-option-${index}`,
          percentage: SHARES[index] ?? 50,
        })),
        yours: { percentage: SHARES[0]!, points: null },
      },
    },
  };
  return dailyCardOf(dilemma, '2026-12-15', true, t, language)!;
}

function groupOf(
  t: TFunction,
  language: string,
  question: string,
  options: readonly string[],
): CardContent {
  return {
    design: 'group',
    eyebrow: [t('card.ourGame')],
    headline: t('card.dilemmas', { count: 12 }),
    subline: null,
    sections: [
      {
        kind: 'dilemma',
        label: t('card.mostDivisive'),
        text: question,
        bars: barsOf(options, language),
      },
    ],
    invitation: t('card.invitation'),
  };
}

function personalOf(
  t: TFunction,
  language: string,
  question: string,
  options: readonly string[],
  knowers: readonly string[],
  titles: readonly (typeof TITLES)[number][],
): CardContent {
  const dilemmas = t('card.dilemmas', { count: 12 });
  return {
    design: 'personal',
    eyebrow: [],
    headline: t('card.place', { position: 12, players: 12 }),
    subline: dilemmas,
    place: {
      position: t('card.position', { position: 12 }),
      of: `${t('card.ofPlayers', { players: 12 })} · ${dilemmas}`,
    },
    sections: [
      {
        kind: 'people',
        label: t('card.knowsMe'),
        someone: t('card.someone'),
        people: knowers.map((name) => ({ avatar: AVATAR, name })),
      },
      {
        kind: 'chips',
        label: t('card.myTitles'),
        chips: titles.map((title) => {
          const text = t(`results.titles.${title}`);
          const partner = title === 'almas-gemelas';
          return {
            icon: 'favorite',
            text,
            shown: partner ? t('card.withPartner', { title: text, name: NAMES[0] }) : text,
            people: partner ? [{ avatar: AVATAR, name: NAMES[0]! }] : [],
          };
        }),
      },
      {
        kind: 'dilemma',
        label: t('card.mostDivisive'),
        text: question,
        bars: barsOf(options, language),
      },
    ],
    invitation: t('card.invitation'),
  };
}

function leagueOf(
  t: TFunction,
  language: string,
  league: string,
  names: readonly string[],
): CardContent {
  const dates = new Intl.DateTimeFormat(language, { day: 'numeric', month: 'short' }).formatRange(
    new Date('2026-12-07T12:00:00Z'),
    new Date('2026-12-13T12:00:00Z'),
  );
  return {
    design: 'league',
    eyebrow: [league, dates],
    headline: names[0]!,
    subline: t('league.week.mentalist'),
    person: { avatar: AVATAR, name: names[0]! },
    sections: [
      {
        kind: 'ranking',
        label: t('league.card.ranking'),
        lines: names.map((name, index) => ({
          position: index + 1,
          name,
          points: t('league.week.points', { count: 1234 - index }),
          score: new Intl.NumberFormat(language).format(1234 - index),
          avatar: AVATAR,
        })),
      },
    ],
    invitation: t('card.invitation'),
  };
}

function texts(layout: CardLayout): Extract<Paint, { kind: 'text' }>[] {
  return layout.paints.filter(
    (paint): paint is Extract<Paint, { kind: 'text' }> => paint.kind === 'text',
  );
}

function boundsOf(paint: Paint) {
  switch (paint.kind) {
    case 'text': {
      const left = paint.align === 'right' ? paint.x - paint.width : paint.x;
      return {
        left,
        right: left + paint.width,
        top: paint.top,
        bottom: paint.top + paint.lineHeight,
      };
    }
    case 'box':
    case 'bar':
      return {
        left: paint.x,
        right: paint.x + paint.width,
        top: paint.top,
        bottom: paint.top + paint.height,
      };
    case 'avatar':
    case 'icon':
    case 'mascot':
      return {
        left: paint.x,
        right: paint.x + paint.size,
        top: paint.top,
        bottom: paint.top + paint.size,
      };
  }
}

const EPSILON = 1e-6;

/** Every text of the card, each line in the order it is drawn, without spaces and in capitals. */
function drawn(layout: CardLayout): string {
  return texts(layout)
    .map(({ text }) => text)
    .join('')
    .replace(/\s+/g, '')
    .toUpperCase();
}

/** What the card has to say whole, as the layout draws it: the top five of a ranking. */
function sayingsOf(content: CardContent): string[] {
  const sections = content.sections.flatMap((section): string[] => {
    switch (section.kind) {
      case 'people':
        return [section.label, ...section.people.map(({ name }) => name ?? section.someone)];
      case 'chips':
        return [...section.chips.map(({ shown }) => shown)];
      case 'dilemma':
        return [
          section.label,
          section.text,
          ...section.bars.flatMap(({ text, shown }) => [text, shown]),
          section.answers ?? '',
        ];
      case 'ranking':
        return [
          section.label,
          ...section.lines.slice(0, 5).flatMap(({ name, score }) => [name, score]),
        ];
    }
  });
  const hero =
    content.design === 'personal'
      ? [content.place?.position ?? '', content.place?.of ?? '']
      : [content.headline, content.subline ?? ''];
  return [...content.eyebrow, ...hero, ...sections, content.invitation].filter(Boolean);
}

function expectWhole(content: CardContent, layout: CardLayout) {
  const all = drawn(layout);
  for (const saying of sayingsOf(content)) {
    expect(all).toContain(saying.replace(/\s+/g, '').toUpperCase());
  }
  for (const { text } of texts(layout)) {
    expect(text).not.toContain('…');
    expect(text.trim()).not.toMatch(/^·|·$/);
  }
}

function expectInside(layout: CardLayout) {
  for (const paint of layout.paints) {
    const { left, right, top, bottom } = boundsOf(paint);
    expect(left).toBeGreaterThanOrEqual(LEFT - EPSILON);
    expect(right).toBeLessThanOrEqual(RIGHT + EPSILON);
    expect(top).toBeGreaterThanOrEqual(SAFE_TOP - EPSILON);
    expect(bottom).toBeLessThanOrEqual(SAFE_BOTTOM + EPSILON);
  }
}

/** The space between the last thing of the content and the closing: the invitation, the wordmark and La Palanca. */
function gapToClosing(layout: CardLayout): number {
  const foot = layout.paints.slice(-4);
  const [invitation, highlight, wordmark, mascot] = foot;
  expect(invitation?.kind).toBe('text');
  expect(highlight?.kind).toBe('box');
  expect(wordmark).toMatchObject({ kind: 'text', text: 'thelever.app' });
  expect(mascot?.kind).toBe('mascot');
  const footTop = Math.min(...foot.map((paint) => boundsOf(paint).top));
  const contentBottom = Math.max(
    ...layout.paints.slice(0, -4).map((paint) => boundsOf(paint).bottom),
  );
  return footTop - contentBottom;
}

describe('linesOf', () => {
  it('should break a word longer than the line letter by letter, losing none', () => {
    // Arrange
    const font = { family: 'display', weight: 600, size: 20, spacing: 0 } as const;

    // Act
    const lines = linesOf('Weichenstellanlagenbetriebsvorschrift', font, 60, measure);

    // Assert
    expect(lines.length).toBeGreaterThan(1);
    expect(lines.join('')).toBe('Weichenstellanlagenbetriebsvorschrift');
    for (const line of lines) expect(measure(line, font)).toBeLessThanOrEqual(60);
  });
});

describe.each(LANGUAGES)('layoutCard, the worst cases in %s', (language) => {
  const words = WORDS[language]!;
  const question = longQuestion(words);

  async function translate() {
    const i18n = await createI18n(language);
    return i18n.t;
  }

  it('should draw the daily card whole, inside its margins and safe zones, 32 over the closing', async () => {
    // Arrange
    const t = await translate();
    const content = dailyOf(t, language, question, words.options);

    // Act
    const layout = layoutCard(content, t('daily.card.myVote'), measure);

    // Assert
    expectWhole(content, layout);
    expect(drawn(layout)).toContain(t('daily.card.myVote').replace(/\s+/g, '').toUpperCase());
    expectInside(layout);
    expect(gapToClosing(layout)).toBeCloseTo(32, 6);
    expect(layout.scale).toBeLessThan(1);
  });

  it('should draw the card of the group whole, inside its margins and safe zones, 32 over the closing', async () => {
    // Arrange
    const t = await translate();
    const content = groupOf(t, language, question, words.options);

    // Act
    const layout = layoutCard(content, '', measure);

    // Assert
    expectWhole(content, layout);
    expectInside(layout);
    expect(gapToClosing(layout)).toBeCloseTo(32, 6);
  });

  it('should draw the card of the player whole, with every title, inside its margins and safe zones', async () => {
    // Arrange
    const t = await translate();
    const content = personalOf(t, language, question, words.options, NAMES.slice(0, 3), TITLES);

    // Act
    const layout = layoutCard(content, '', measure);

    // Assert
    expectWhole(content, layout);
    expectInside(layout);
    expect(gapToClosing(layout)).toBeCloseTo(32, 6);
  });

  it('should draw the card of the week whole, its top five, inside its margins and safe zones', async () => {
    // Arrange
    const t = await translate();
    const content = leagueOf(t, language, words.league.slice(0, 40), NAMES);

    // Act
    const layout = layoutCard(content, '', measure);

    // Assert
    expectWhole(content, layout);
    expectInside(layout);
    expect(gapToClosing(layout)).toBeGreaterThanOrEqual(32 - EPSILON);
  });
});

describe('layoutCard, the usual cases', () => {
  const question =
    'Un tren sin frenos va hacia cinco personas atadas a la vía. Puedes accionar la palanca y desviarlo hacia otra vía donde hay una sola persona. ¿Accionas la palanca?';

  it('should not scale down a usual card of each design, and break the sign on top at its «·» only when it is long', async () => {
    // Arrange
    const { t } = await createI18n('es');
    const contents = [
      dailyOf(t, 'es', question, ['Accionar la palanca', 'No hacer nada']),
      groupOf(t, 'es', question, ['Accionar la palanca', 'No hacer nada']),
      personalOf(
        t,
        'es',
        'Si Luis miente a su pareja, ¿se lo cuentas?',
        ['Contárselo', 'Callar'],
        ['Luis'],
        ['almas-gemelas', 'el-mentalista'],
      ),
      leagueOf(t, 'es', 'Los del curro', ['Marta', 'Luis', 'Ana', 'Pedro', 'Sara']),
    ];

    // Act
    const layouts = contents.map((content) => layoutCard(content, t('daily.card.myVote'), measure));

    // Assert
    for (const layout of layouts) {
      expect(layout.scale).toBe(1);
      expectInside(layout);
    }
    expect(texts(layouts[0]!)[0]?.text).toBe(`${t('daily.card.eyebrow')} · 15 dic`.toUpperCase());
  });

  it('should leave out the «·» where the sign on top breaks, so no line starts or ends with it', async () => {
    // Arrange
    const { t } = await createI18n('es');
    const content = leagueOf(
      t,
      'es',
      'Los insomnes del tercero izquierda Madrid',
      NAMES.slice(0, 2),
    );

    // Act
    const layout = layoutCard(content, '', measure);

    // Assert
    const sign = texts(layout).filter(
      ({ text }) => text === text.toUpperCase() && /INSOMNES|DIC/.test(text),
    );
    expect(sign.length).toBeGreaterThan(1);
    for (const { text } of sign) expect(text.trim()).not.toMatch(/^·|·$/);
  });
});
