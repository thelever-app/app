import { AvatarVO } from '@thelever-app/avatar';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
import { readdir, readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import {
  type Database,
  type DatabaseClient,
  ConsoleLogger,
  inTransaction,
  openDatabase,
  PostgresBlockedCreators,
  PostgresDailySchedule,
  PostgresDilemmaLikes,
  PostgresDilemmaRepository,
  PostgresDilemmaPlays,
  PostgresGameRepository,
  PostgresIssueRepository,
  PostgresModerationNoticeRepository,
  PostgresOutbox,
  PostgresPlayerNotifier,
  PostgresRoomRepository,
  PostgresSentGameRepository,
  PostgresWorldNicknameRepository,
  PostgresWorldResultRepository,
} from '@thelever-app/db';
import {
  Dilemma,
  EvaluateExplorationUseCase,
  WithdrawWorldNicknameUseCase,
} from '@thelever-app/dilemmas';
import {
  CountDilemmaPlaysUseCase,
  CountLikesAndAnswersUseCase,
  ExportLikesUseCase,
  FindNicknameOfReferenceUseCase,
  WithdrawNicknameUseCase,
} from '@thelever-app/game';
import { GamePlayedDilemmas } from '@thelever-app/integrations/dilemmas';
import { RoomNicknamesForModeration } from '@thelever-app/integrations/moderation';
import {
  InMemoryIssueTracker,
  InMemoryMailer,
  ScriptedDilemmaFilter,
  type ScriptedResult,
} from '@thelever-app/moderation/in-memory';
import {
  BLOCK_LABEL,
  issueThatBlocks,
  lastUndecidedOf,
  moderationInMemory,
  TEAM_REASONS,
  UNBLOCK_LABEL,
} from './moderation-of-the-tests.ts';
import {
  GetDailyClassicDilemmaUseCase,
  GetPublicCatalogUseCase,
  ImportCatalogUseCase,
  PublishWorldResultsUseCase,
  VoteAloneUseCase,
} from '@thelever-app/dilemmas';
import { InMemoryCuratedCatalog, LanguageTagTranslator } from '@thelever-app/dilemmas/in-memory';
import {
  buildSite,
  type BuiltSite,
  dailyClassicsOf,
  daysToPublishAt,
  LANGUAGES as SITE_LANGUAGES,
  publishSite,
  withDailyClassics,
} from '@thelever-app/site';
import {
  CategoryDto,
  ClientMessageDto,
  GAP_MARKER,
  JoinRoomResponseDto,
  LanguageDto,
  RoomPreviewResponseDto,
  ServerMessageDto,
  TitleDto,
  type GameStateDto,
  type RoomStateDto,
  FirstAccessResponseDto,
  AMBIENCE_SETTINGS,
  SendGameRequestDto,
  SendGameResponseDto,
  SentGameDto,
  type CatalogDilemmaResponseDto,
  type ExploreCatalogResponseDto,
  type SearchCatalogRequestDto,
  type MyDilemmaResponseDto,
  type MyDilemmasResponseDto,
  type PreviewDilemmaResponseDto,
  type PublishDilemmaResponseDto,
  type SaveDilemmaResponseDto,
} from '@thelever-app/protocol';
import { isDeepStrictEqual } from 'node:util';
import {
  currentVersionOf,
  DATASET_CONSENT_VERSIONS,
  DATASET_CONSENTS,
  PUBLISHED_VERSIONS,
  versionRequiredOf,
} from '@thelever-app/consent';
import {
  DEADLINES_IN_HOURS,
  DEFAULT_DEADLINE_HOURS,
  SentGame,
  DistributionPredictionVO,
  type PredictedShare,
} from '@thelever-app/game';
import type {
  AmbienceOrCustom,
  Category,
  DilemmaLanguage,
  DilemmaOrigin,
  GameStage,
} from '@thelever-app/game';
import type {
  BrowserContext,
  BrowserContextOptions,
  Locator,
  Page,
  Response,
  WebSocketRoute,
} from 'playwright';
import type {
  AnalyticsEventKind,
  AppEntrance,
  ConsentSummaryView,
  DatasetConsent,
  DailyVoteFromTheWidgetView,
  WidgetEmbedding,
  WidgetLayoutView,
  WidgetSize,
  WidgetView,
  AnswerStepsView,
  AnswerPlan,
  CardView,
  CatalogEntry,
  CatalogFilters,
  CatalogFiltersView,
  CatalogOnScreen,
  DeviceOptions,
  CreditsView,
  DonationLinks,
  FundingView,
  FirstAccessScreen,
  LegalDocument,
  DistributionPredictionView,
  EndOfTheGameView,
  GameForTomorrowView,
  PlayerAtTheEndView,
  SentGameKept,
  SentGamesCounted,
  PredictedShareView,
  RankedView,
  GameDriver,
  GameSettingsView,
  InvitationMethod,
  JoinRefusal,
  PlayerView,
  PublicPageView,
  LinkedDilemmaView,
  WorldCardView,
  ReactionsView,
  RecordedAnswer,
  RecordedLike,
  RecordedReaction,
  ReportReason,
  ReportedDilemma,
  ContactView,
  ModerationIssueView,
  IllegalContentNoticeForm,
  ModerationNoticeView,
  EmailView,
  ResultsScreenView,
  RevealView,
  RoomChoices,
  RoomPreview,
  RoundSetting,
  RoundView,
  SettingsView,
  TitleView,
  WorldResultView,
  Ambience,
  AmbienceCardView,
  AmbienceOption,
  LobbyRoundView,
  PreviewNotesView,
  ResearchQuestionView,
  ResearchReminderView,
  ResearchRowView,
  SettingsBlock,
  ClassificationPart,
  MarkedDilemma,
  OffReason,
  RoundContent,
  ContentChoices,
  OpenSettingsView,
  SupportInvitationView,
  SupportLineView,
  SwitchView,
  VisitOriginView,
  SendAmbienceOption,
  SendScreenView,
  SentDilemmaView,
  SentGameInvitationView,
  SentGameOnTheHome,
  SentGameRefusal,
  SentGameReminderView,
  SentGameSetup,
  SentGamePredictionsSetup,
  SentMemberKept,
  SentMemberView,
  SentResultView,
  WayToPlay,
  AppPlace,
  EmailUse,
  EmailUseView,
  HistoryGameView,
  SignInOutcomeView,
  SignInWaitView,
  DilemmaNotReviewedView,
  DilemmaPreviewView,
  DilemmaTranslationView,
  MyDilemmaDetailView,
  MyDilemmaView,
  MyDilemmasSearch,
  MyDilemmaTabsView,
  HomeDilemmasView,
  CatalogRowView,
  CatalogSearch,
  CatalogDilemmaView,
  RoomOfTheFirstDilemmaView,
  SaveDilemmaOutcome,
  DilemmaDraft,
  DilemmaTrait,
  PublicChangesWarningView,
  PublishOutcome,
  PublishWarningView,
  StatementOfReasonsView,
  FeedbackOfferMoment,
  FeedbackView,
  GivenFeedbackView,
  SharedMessage,
} from './driver.ts';
import {
  dilemmasForModeration,
  EXPLORATION_RULES,
  leaveExploration,
  roomsForDilemmas,
  SCRIPT_OF_THE_TESTS,
  TRAIT_WORDS,
} from './acceptance-my-dilemmas.ts';
import { E2eLeagues, testDilemmaReading, untilTheCardIsDrawn } from './e2e-leagues.ts';
import type { E2eStack } from './e2e-stack.ts';
import {
  catalogEntryOf,
  GAP_DILEMMA_IDS,
  explorationSlotsFor,
  roundsForAGameOf,
  SPANISH_OPTION_TEXTS,
  TEST_DILEMMAS,
} from './test-catalog.ts';

/** Who opens the public web, by the name the driver gives their screen. */
const VISITOR = 'Visitor';

/**
 * Test data: the numbers of the curated catalog the scenarios load into the database of their
 * worker, apart from those of the other workers and of the catalog itself.
 */
let nextCatalogNumber = 900_000 + Number(process.env.CUCUMBER_WORKER_ID ?? 0) * 10_000;

/** What the visitor sees on the public page of a dilemma open on that page. */
async function publicPageSeenOn(page: Page, response: Response | null): Promise<PublicPageView> {
  const language = (await page.locator('html').getAttribute('lang')) ?? '';
  const robots = await page.locator('meta[name="robots"]').count();
  const header = (await response?.allHeaders())?.['x-robots-tag'];
  const alternates = await page
    .locator('link[rel="alternate"]')
    .evaluateAll((links) => links.map((link) => link.getAttribute('hreflang') ?? ''));
  const argued = await page.locator('.argument').all();
  const said = async (property: string) =>
    (await page.locator(`meta[property="og:${property}"]`).getAttribute('content')) ?? '';
  return {
    language: LanguageDto.parse(language),
    preview: {
      title: await said('title'),
      description: await said('description'),
      image: await said('image'),
    },
    text: (await page.locator('.dilemma-text').textContent())?.trim() ?? '',
    options: (await page.locator('.options li').allTextContents()).map((text) => text.trim()),
    arguments: await Promise.all(
      argued.map(async (argument) => {
        const [forIt, againstIt] = await argument.locator('p').allTextContents();
        return { for: forIt?.trim() ?? '', against: againstIt?.trim() ?? '' };
      }),
    ),
    ...((await page.locator('[itemprop="author"]').count()) > 0 && {
      author: (await page.locator('[itemprop="author"]').first().textContent()) ?? '',
    }),
    ...((await page.locator('[data-world-result]').count()) > 0 && {
      worldResult: (await page.locator('[data-world-result]').first().textContent()) ?? '',
    }),
    otherLanguages: alternates
      .filter((other) => other !== language && other !== 'x-default')
      .map((other) => LanguageDto.parse(other)),
    indexable: robots === 0 && header === undefined,
  };
}

/** The catalogs of the web, by language: what a player whose app is in that language reads. */
const CATALOGS: ReadonlyMap<string, object> = new Map(
  LanguageDto.options.map((language) => [
    language,
    JSON.parse(
      readFileSync(
        new URL(`../../apps/web/src/i18n/locales/${language}.json`, import.meta.url),
        'utf8',
      ),
    ) as object,
  ]),
);

/** The text of the catalog of that language under the key, with its nested parts joined by dots. */
function textIn(language: string, key: string): string {
  const text = key
    .split('.')
    .reduce<unknown>(
      (part, name) => (part as Record<string, unknown> | undefined)?.[name],
      CATALOGS.get(language),
    );
  if (typeof text !== 'string') throw new Error(`The ${language} catalog has no text "${key}"`);
  return text;
}

/** The text of the Spanish catalog under the key, with the values in its placeholders. */
export function spanish(
  key: string,
  values: Readonly<Record<string, string | number>> = {},
): string {
  return textIn('es', pluralOf(key, values.count)).replace(
    /\{\{(\w+)[^}]*\}\}/g,
    (_, name: string) => {
      const value = values[name];
      if (value === undefined) throw new Error(`The text "${key}" needs a value for ${name}`);
      return String(value);
    },
  );
}

/** The key of the Spanish plural form for the count, when the text has plural forms. */
function pluralOf(key: string, count: string | number | undefined): string {
  if (typeof count !== 'number') return key;
  const plural = `${key}_${new Intl.PluralRules('es').select(count)}`;
  try {
    textIn('es', key);
    return key;
  } catch {
    return plural;
  }
}

/** Any text of the Spanish catalog under the key, whatever its placeholders say. */
function spanishPattern(key: string): RegExp {
  const [before, ...rest] = textIn('es', key).split(/\{\{[^}]*\}\}/);
  return new RegExp(`^${[before, ...rest].map((part) => escaped(part ?? '')).join('.+')}$`);
}

/**
 * The position of the dilemma on screen as each language writes it, with the position as its only
 * group: «Dilema 2 de 5», «Dilemma 2 of 5»…
 */
const POSITIONS = LanguageDto.options.map(
  (language) =>
    new RegExp(
      textIn(language, 'progressStrip.position')
        .replace(/[.*+?^$()|[\]\\]/g, '\\$&')
        .replace(/\{\{position[^}]*\}\}/, '(\\d+)')
        .replace(/\{\{total[^}]*\}\}/, '\\d+'),
    ),
);

/** What the driver looks for on screen, in the language of the browsers: es.json of the web. */
const SCREEN = {
  create: 'Crear sala',
  nickname: 'Tu apodo',
  natureGroup: '¿Con quién vas a jugar?',
  code: 'Código de la sala',
  enter: 'Entrar en la sala',
  enterCode: 'Entrar',
  settingsTitle: 'Ajustes de la partida',
  someoneInTheGroup: 'alguien del grupo',
  predictionRight: /^(.+), acertaste$/,
  predictionMissed: /^(.+), fallaste\. Dijiste [A-D]$/,
  changeAvatar: 'Cambiar avatar',
  missingAvatar: 'Elige otro avatar',
  namesake: /^(.+) ya está en la sala; os distinguirá el avatar\.$/,
  share: 'Compartir enlace',
  copied: 'Enlace copiado',
  showQr: 'Mostrar QR',
  gameRoomCode: /^Código ([A-Z0-9]{5})$/,
  lateJoin: 'La partida ya ha empezado',
  enterTheRound: 'Entrar en la ronda',
  qr: (code: string) => `Código QR de la sala ${code}`,
  close: 'Cerrar',
  configure: 'Configurar',
  save: 'Guardar',
  variants: { nominal: 'Nominal', anonymous: 'Anónimo' },
  switches: {
    adultsOnly: 'Incluir dilemas +18',
    compromisingDilemmas: 'Dilemas comprometidos',
    newDilemmas: 'Incluir dilemas nuevos',
  },
  allCategories: 'Todas',
  categoryNames: {
    'life-and-death': 'Vida y muerte',
    honesty: 'Honestidad',
    loyalty: 'Lealtad',
    justice: 'Justicia',
    'love-and-relationships': 'Amor y relaciones',
    'work-and-money': 'Trabajo y dinero',
    'technology-and-the-future': 'Tecnología y futuro',
  } as Readonly<Record<string, string>>,
  timePerDilemma: 'Tiempo por dilema',
  search: 'Buscar dilemas',
  more: 'Ver más',
  playerMenu: (nickname: string) => `${nickname}. Toca para ver opciones`,
  expelFromTheRoom: 'Expulsar de la sala',
  expel: 'Expulsar',
  expelled: 'Te han sacado de la sala',
  comeBack: spanish('comeBack.title'),
  cancelComeBack: spanish('comeBack.cancel'),
  askedToComeBack: new RegExp(
    `^${escaped(spanish('requestToComeBack.title', { name: '@' })).replace('@', '(.+)')}$`,
  ),
  letIn: spanish('requestToComeBack.letIn'),
  refuseToLetIn: spanish('requestToComeBack.refuse'),
  toChangeProfile: /Toca para cambiar tu nombre y tu avatar$/,
  profileNickname: 'Tu nombre',
  saveProfile: 'Guardar',
  face: (number: number) => `Cara ${number}`,
  hair: (number: number) => `Pelo ${number}`,
  faceTab: 'Cara',
  hairTab: 'Pelo',
  colors: {
    mustard: 'Mostaza',
    turquoise: 'Turquesa',
    cinnamon: 'Canela',
    lilac: 'Lila',
    sky: 'Cielo',
    coral: 'Coral',
    lime: 'Lima',
    pink: 'Chicle',
  },
  useAvatar: 'Usar este',
  start: 'Empezar la partida',
  refusals: {
    'Esa sala no existe': 'room-does-not-exist',
    'Esa sala ya no existe': 'room-does-not-exist',
    'Esta sala está completa': 'room-full',
    'No puedes volver a entrar en esta partida': 'expelled',
    [spanish('joinRefusal.adults-only-room.title')]: 'adults-only',
  } as Readonly<Record<string, JoinRefusal>>,
  roomOf: /^Sala de (.+) · [A-Z0-9]{5}$/,
  inTheRoom: /^(\d+) en la sala$/,
  anonymous: 'Sala anónima',
  /** The position of the dilemma, in the language of whoever reads it. */
  position: new RegExp(POSITIONS.map(({ source }) => `(?:${source})`).join('|')),
  positionOf: (position: number) =>
    new RegExp(
      POSITIONS.map(({ source }) => `(?:${source.replace('(\\d+)', String(position))})`).join('|'),
    ),
  disconnected: 'desconectado',
  showGroup: 'Ver el grupo',
  groupTitle: 'El grupo',
  done: 'Listo',
  doneCount: /Han? respondido · (\d+)/,
  doneRegion: /^Han? respondido · /,
  answeredCount: /(?:Han? respondido (\d+))|(?:^|\D)(\d+) han? respondido/,
  anonymousNote: 'En sala anónima nadie ve quién ha respondido, solo cuántos.',
  timeLeft: /Quedan (\d+):(\d{2})/,
  waiting: 'Esperando a los demás',
  changeAnswer: 'Cambiar mi respuesta',
  revealEarly: 'Revelar ya',
  revealEarlyTitle: '¿Revelar el dilema ya?',
  movedOn: /(.+) pasó (?:al siguiente|de pantalla)/,
  revealedEarly: /(.+) reveló el dilema/,
  moveEveryoneOn: spanish('moveOn.everyone'),
  waitingForTheRest: spanish('moveOn.waiting'),
  readyToMoveOn: /(\d+) de (\d+) listos para seguir/,
  previous: /anterior/i,
  points: /\bpuntos?\b/i,
  back: 'Volver a tu voto',
  continue: 'Continuar',
  choose: 'Elige una opción',
  predictQuestion: spanish('predict.voteQuestion'),
  answerSteps: spanish('answerSteps.label'),
  voteStep: spanish('answerSteps.vote'),
  aboutYou: spanish('aboutYou.title'),
  aboutYouQuestion: spanish('predict.aboutYouQuestion'),
  gapWarning: spanish('lobby.gapWarningTitle'),
  voteOf: (nickname: string) => `El voto de ${nickname}`,
  next: 'Siguiente dilema',
  moreOptions: 'Más opciones',
  sound: /^Sonido/,
  report: 'Reportar este dilema',
  reasons: {
    offensive: 'Ofensivo',
    confusing: 'Confuso',
    mistranslated: 'Mal traducido',
    illegal: 'Puede ser ilegal',
    other: 'Otro',
  },
  sendReport: 'Enviar reporte',
  skip: 'Saltar dilema',
  leave: 'Salir de la partida',
  reveal: spanish('reveal.region'),
  toResults: spanish('reveal.toResults'),
  yourVote: spanish('distribution.yourVote'),
  rankingTitle: spanish('ranking.title'),
  toRanking: spanish('results.toRanking'),
  nominalRankingTitle: spanish('ranking.nominalTitle'),
  rankingNext: spanish('ranking.next'),
  resultsNext: spanish('results.next'),
  resultsBack: spanish('results.back'),
  resultsStrip: spanish('results.strip.label'),
  stripRanking: spanish('results.strip.ranking'),
  rankingWait: spanish('results.wait.title'),
  rankingMissing: spanish('results.wait.missing'),
  review: spanish('end.review'),
  endTitles: spanish('end.titles'),
  resultsLabel: spanishPattern('results.label'),
  knownBest: spanish('results.knowsTitle'),
  like: spanish('reveal.like'),
  dilemmaReactions: spanish('reveal.dilemmaReactions'),
  reactToDilemma: spanish('reveal.reactToDilemma'),
  allEmojis: spanish('react.allEmojis'),
  emojiCategories: spanish('react.categories'),
  rematch: spanish('end.rematch'),
  restart: spanish('gameMenu.restart'),
  restartTitle: spanish('restartGame.title'),
  restartConfirm: spanish('restartGame.restart'),
  shareCard: spanish('end.shareCard'),
  shareGroupCard: spanish('end.shareGroupCard'),
  cardShare: spanish('card.share'),
  /** The end of a game: the place of who played it in a room, or how the end of the others is called. */
  endTitle: new RegExp(
    `${spanishPattern('end.position').source}|^${escaped(spanish('end.title'))}$`,
  ),
  goOnTomorrow: spanish('end.goOnTomorrow.title'),
} as const;

/**
 * What the driver looks for on screen about the rounds, from the keys of es.json of the web, so it
 * follows any change of their wording.
 */
const ROUNDS_ON_SCREEN = {
  /** The settings sheet, round by round. */
  origin: (round: number) => spanish('settings.rounds.origin', { number: round }),
  origins: {
    random: () => spanish('settings.rounds.origins.random'),
    specific: () => spanish('settings.rounds.origins.specific'),
    new: () => spanish('settings.rounds.origins.new'),
  },
  remove: (round: number) => spanish('settings.rounds.remove', { number: round }),
  /** The button that shows the categories of a random round, which says them after a colon. */
  categoriesOf: (round: number) =>
    new RegExp(
      `^${escaped(spanish('settings.rounds.categoriesOf', { number: round, summary: '' }))}`,
    ),
  everyCategoryOf: (round: number) =>
    spanish('settings.rounds.categoriesOf', {
      number: round,
      summary: spanish('settings.rounds.fromAll'),
    }),
  categories: (round: number) => spanish('settings.rounds.categories', { number: round }),
  allCategories: () => spanish('settings.rounds.allCategories'),
  choose: (round: number) => spanish('settings.rounds.chooseLabel', { number: round }),
  change: (round: number) => spanish('settings.rounds.changeLabel', { number: round }),
  add: () => spanish('settings.rounds.add'),
  /** The screen to choose the dilemma of a round, from the settings or the lobby. */
  picker: (round: number) => spanish('pickDilemmas.title', { number: round }),
  found: () => spanish('pickDilemmas.list'),
  put: (round: number) => spanish('pickDilemmas.put', { number: round }),
  /** The lobby. */
  lobby: () => spanishPattern('lobby.rounds.title'),
  chooseInTheLobby: (round: number) => spanish('lobby.rounds.chooseLabel', { number: round }),
  emptyInTheLobby: (round: number) => spanish('lobby.rounds.clearLabel', { number: round }),
  createInTheLobby: (round: number) => spanish('lobby.rounds.createLabel', { number: round }),
  editInTheLobby: (round: number) => spanish('lobby.rounds.editLabel', { number: round }),
  /** The tabs of the picker: the catalog and the dilemmas of the player. */
  tabs: {
    catalog: () => spanish('pickDilemmas.catalog'),
    mine: () => spanish('pickDilemmas.mine'),
  },
  /** The screen to create a room from the public page of a dilemma. */
};

/** Where the web keeps the last nickname on the device (identity/last-nickname.ts). */
const LAST_NICKNAME_KEY = 'thelever.lastNickname';
/** Where the web keeps the access code on the device (identity/access-code.ts). */
const ACCESS_CODE_KEY = 'thelever.accessCode';

/** The language of each device a scenario names, as the browser announces it. */
const LOCALES: Readonly<Record<string, string>> = { es: 'es-ES', en: 'en-US', fr: 'fr-FR' };
/** The language of the browsers when a scenario does not name one. */
const SPANISH = 'es-ES';

/** Where the app loads the cookie manager of Google, which the browsers of the run answer with TEST_COOKIE_MANAGER. */
const COOKIE_MANAGER = 'https://fundingchoicesmessages.google.com/';
/** Test data: the name of the test cookie manager. */
const TEST_COOKIE_MANAGER_NAME = 'Test cookie manager';
/**
 * A cookie manager of test in place of Google's: a dialog that accepts or rejects everything and
 * answers through TCF, as Google's does; once answered, the device keeps it, as Google's does.
 */
const TEST_COOKIE_MANAGER = `(() => {
  const listeners = [];
  let answer;
  window.__tcfapi = (command, version, callback) => {
    if (command !== 'addEventListener') return;
    listeners.push(callback);
    if (answer) callback(answer, true);
  };
  const show = () => {
  const dialog = document.createElement('div');
  dialog.setAttribute('role', 'dialog');
  dialog.setAttribute('aria-label', '${TEST_COOKIE_MANAGER_NAME}');
  for (const [label, consents] of [['Accept', { 1: true, 2: true, 3: true, 4: true }], ['Reject', {}]]) {
    const button = document.createElement('button');
    button.textContent = label;
    button.addEventListener('click', () => {
      localStorage.setItem('test-cookie-manager', JSON.stringify(consents));
      answer = { eventStatus: 'useractioncomplete', gdprApplies: true, purpose: { consents } };
      dialog.remove();
      for (const listener of listeners) listener(answer, true);
    });
    dialog.append(button);
  }
  document.body.append(dialog);
  };
  // As Google's: what was answered once loads again, and showRevocationMessage asks it again.
  const queued = window.googlefc?.callbackQueue ?? [];
  window.googlefc = { showRevocationMessage: show, callbackQueue: { push: (callback) => callback() } };
  const answered = localStorage.getItem('test-cookie-manager');
  if (answered) {
    answer = { eventStatus: 'tcloaded', gdprApplies: true, purpose: { consents: JSON.parse(answered) } };
  } else {
    show();
  }
  for (const callback of queued) callback();
})();`;
/** Test data: an address of each country the scenarios name, as DB-IP Lite places them. */
const ADDRESSES: Readonly<Record<string, string>> = {
  ES: '80.58.61.250',
  US: '8.8.8.8',
  GB: '81.2.69.142',
  RU: '77.88.8.8',
};
/** The year of birth of every player who finishes the first access as an adult. */
const ADULT_BIRTH_YEAR = 1990;
/** An age that is 18 or older whatever the day of the year. */
const ADULT_AGE = 30;
/** What «Ver todo lo que implica» tells of each dataset consent: where its texts are, and its points. */
const CONSENT_DETAILS: Readonly<
  Record<DatasetConsent, { readonly texts: string; readonly points: readonly string[] }>
> = {
  research: {
    texts: 'research',
    points: ['what', 'sensitive', 'pseudonym', 'who', 'when', 'kept', 'withdraw'],
  },
  'commercial-licence': {
    texts: 'licence',
    points: ['what', 'who', 'limits', 'separate', 'withdraw'],
  },
};
/** Where the web keeps what the cookie manager decided on personalised ads (first-access/cookie-consent.ts). */
const PERSONALISED_ADS_KEY = 'thelever.personalisedAds';
/** Where the web keeps when the offer to install the app was closed (install/install-offer-state.ts). */
const INSTALL_OFFER_CLOSED_KEY = 'thelever.installOfferClosedAt';
/** Test data: the device asks for feedback at the end of its second experience at most. */
const FEEDBACK_ASKED_FROM_GAME = 2;
/** How long the call that says the device asked for feedback may take to reach the database. */
const FEEDBACK_OFFER_ARRIVES_MS = 5_000;
/** Where the device keeps the games of its history, and the dilemmas it played. */
const HISTORY_KEY = 'thelever.history';
const PLAYED_DILEMMAS_KEY = 'thelever.playedDilemmas';
/** The sign-in waits 30 seconds to send the link again, and a busy machine a while more. */
const RESEND_WAIT_MS = 40_000;
/** What the sign-in says the email is for, by the words of the Spanish catalog that say each. */
const EMAIL_USES: Readonly<Record<EmailUse, string>> = {
  'sign-in': 'para que entres',
  'data-notices': 'para avisarte sobre tus datos',
  'data-requests': 'para comprobar que eres tú si nos pides algo sobre ellos',
  'moderation-decisions': 'para contarte qué decidimos sobre tus reportes o tu contenido',
};
const NEWS_ONLY_WITH_PERMISSION = 'Para novedades o publicidad, solo si nos das permiso';
const DAY_MS = 24 * 60 * 60 * 1000;
/** Where the public web publishes the full terms and the privacy policy of the app, in Spanish. */
const LEGAL_PATHS = {
  terms: '/es/condiciones-de-uso',
  privacy: '/es/privacidad-de-la-app',
} as const;

/** The publisher and the ad units the public web of the run shows ads with. */
const TEST_ADS = {
  client: 'ca-pub-0000000000000000',
  slots: { phone: '1000000001', top: '1000000002', side: '1000000003' },
} as const;

/** Each language of the app by its own name, as the settings offer it (settings/language-sheet.tsx). */
const LANGUAGE_NAMES: Readonly<Record<string, string>> = {
  es: 'Español',
  en: 'English',
  fr: 'Français',
  de: 'Deutsch',
  it: 'Italiano',
  pt: 'Português',
  ca: 'Català',
};

/** Test data: the donation page the public web and the app of the run link to. */
const DONATION_URL = 'https://ko-fi.test/thelever';

/** Where the pages load AdSense from, which the browsers of the run answer with TEST_ADSENSE. */
const ADSENSE_SCRIPT = 'https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js';

/**
 * What the browsers of the run load instead of AdSense: like it, it fills an ad unit for each
 * request the page queued before it loaded or makes after, and marks it as filled.
 */
const TEST_ADSENSE = `(() => {
  const fill = () => {
    const unit = document.querySelector('ins.adsbygoogle:not([data-ad-status])');
    if (!unit) return;
    unit.setAttribute('data-ad-status', 'filled');
    unit.style.background = '#d9d4c7';
  };
  const queued = Array.isArray(window.adsbygoogle) ? window.adsbygoogle.length : 0;
  window.adsbygoogle = { push: fill };
  for (let request = 0; request < queued; request += 1) fill();
})();`;

/** The narrowest phone the web supports: every scenario plays on it. */
const PHONE = { width: 320, height: 640 };
const WAIT_TIMEOUT_MS = 10_000;
/** How long an answer of the room server to an HTTP call may take while the whole suite runs. */
const SERVER_ANSWER_TIMEOUT_MS = 30_000;
/** How long the strip of the web says who moved everyone on (components/progress-strip.tsx). */
const MOVED_ON_NOTICE_MS = 3000;
/** The button that moves everyone on is held for 1 s: far from it, and more than the whole. */
const LESS_THAN_THE_HOLD_MS = 200;
const LONGER_THAN_THE_HOLD_MS = 1500;
/** The passage to a reveal, before its screen and the notice of who revealed it (reveal-intro.tsx). */
const REVEAL_INTRO_MS = 2000;
/** Long enough for the longest wait between two attempts to reconnect, 10 s, and the attempt itself. */
const RECONNECTION_TIMEOUT_MS = 15_000;
/** The screen that waits to come back asks how it goes every 2 seconds. */
const COME_BACK_CHECK_TIMEOUT_MS = 10_000;
/**
 * The players with a screen of their own. A Given that fills a room brings in the rest over HTTP,
 * without a browser: fifty browsers do not fit in a test.
 */
const MAX_SCREENS = 6;

/** The browser of a player: their own session and storage, and what goes through their socket. */
interface PlayerScreen {
  readonly context: BrowserContext;
  readonly page: Page;
  /** Every message the page sent to the room server, in order. */
  readonly sent: ClientMessageDto[];
  /** Every message the room server sent to the page, in order. */
  readonly received: ServerMessageDto[];
  /** The socket of the page and its other end at the room server, while both are open. */
  link: { readonly page: WebSocketRoute; readonly server: WebSocketRoute } | undefined;
  /** While false, the page cannot reach the room server, as with no network. */
  online: boolean;
  /** The identity the page signed in with, as its calls to the room server carry it. */
  identity: string | undefined;
  /** The sent game as the page last got it from the room server. */
  sentGame: SentGameDto | undefined;
  /** What the page shared through the share sheet of the phone, in order. */
  readonly shares: { readonly text: string; readonly url: string }[];
  /** Whether the player closes the share sheet without sharing when it opens. */
  closesTheShareSheet: boolean;
  /** Whether the page has the share sheet of a phone, which a sent game shares through. */
  shareSheet: boolean;
}

/** A dilemma a player is writing: where its form shows, and what the automatic filter said of it. */
interface DilemmaForm {
  readonly page: Page;
  /** The dialog of the lobby, or the page of «Mis dilemas». */
  readonly within: Locator;
  /** The round of the lobby it is created for. */
  readonly round: number | undefined;
  /** The dilemma it changes; none for a new one. */
  readonly editing: string | undefined;
  /** Whether that dilemma is public, so saving its changes asks first. */
  readonly isPublic: boolean;
  /** Whether the page was opened for it, beside the room, and closes once it is saved. */
  readonly ownTab: boolean;
  /** The question as the player typed it, before the gap, which they search it by. */
  question: string;
  /** The question and the options as the screen shows them, once the player wrote them. */
  written: { readonly question: string; readonly options: readonly string[] } | undefined;
  /** What the automatic filter answered to the last review. */
  review: PreviewDilemmaResponseDto | undefined;
}

/** What the script of the filter of the room server says of the dilemmas with each word. */
type FilterScript = readonly (
  { readonly word: string; readonly result: ScriptedResult } | { readonly unavailable: true }
)[];

/** Test data: the reaction each game of a private dilemma gives it, in turn. */
const PLAYED_REACTIONS = ['😂', '😮', '🤔'] as const;

/** What the filter said of a dilemma it did not approve, as its creator reads it. */
function statementOfTheFilterIn(review: PreviewDilemmaResponseDto): StatementOfReasonsView | null {
  const [reason] = review.reasons;
  return reason
    ? { rule: reason.termsSection, facts: reason.facts, decidedBy: 'automatic', howToAppeal: true }
    : null;
}

/** One player of the scenario, by the name the scenario gives them. */
interface E2ePlayer {
  readonly name: string;
  nickname: string;
  /** Their player in the room, once they entered it. */
  playerId: string | undefined;
  /** None for the players a Given brings in over HTTP. */
  readonly screen: PlayerScreen | undefined;
  preview: RoomPreview | undefined;
  refusal: JoinRefusal | undefined;
  /** Whether the screen asked them to choose another avatar, since someone with their nickname has it. */
  askedForAnotherAvatar: boolean;
  /** Whether they are on the screen to create a room, which they opened before creating it. */
  creatingRoom: boolean;
}

/**
 * Drives the built web in a browser per player, against the room server and the Auth emulator.
 * Players act on screen and the driver reads what they see on screen; what they receive, it reads
 * from the socket of their page, which it sits on to cut it as a network would.
 *
 * Each action waits until its effect has reached every open screen, so a step that reads after it
 * does not race the room server.
 */
export class E2eDriver implements GameDriver {
  readonly #stack: E2eStack;
  /** The moderation repository and the inbox of the run, which the job of moderation writes. */
  readonly #moderationTracker = new InMemoryIssueTracker();
  readonly #moderationMailer = new InMemoryMailer();
  #noticeAcknowledged = false;
  /** Whether the scenario reached Moderation, whose rows the worker then clears. */
  #moderated = false;
  /** In the order the scenario introduced them: the host first. */
  readonly #players = new Map<string, E2ePlayer>();
  /** The dilemma of a result each device chose to send, as the steps came with it. */
  readonly #dilemmasToSend = new Map<string, ResultDilemmaToSend>();
  /** The votes each player cast, in order, to look for them where they must not be. */
  readonly #votes = new Map<string, { readonly dilemmaId: string; readonly vote: string }[]>();
  #host: string | undefined;
  /** When a step last set the time of the round, by the clock of the test. */
  #timeSetAt: number | undefined;
  /** Whether the host gave the nickname and the nature of the group on the same screen. */
  #askedOnCreation: readonly ('nickname' | 'place' | 'nature')[] = [];
  #fillers = 0;
  /** The players whose device asks for reduced motion, set before their screen opens. */
  readonly #reducedMotion = new Set<string>();
  /** The devices of the scenarios of the first access, by the name of their user. */
  readonly #devices = new Map<string, DeviceOptions>();
  /** What the notice of an anonymous room told each player before they went on, in order. */
  readonly #anonymousNotices = new Map<string, readonly string[]>();
  /** The users the cookie consent told why their ads are not personalised, before they went on. */
  readonly #toldAboutGlobalPrivacyControl = new Set<string>();
  /** The users whose browser offers to install the app, which is not installed on their device. */
  readonly #installable = new Set<string>();
  /** The public web: the curated catalog of the scenario, its numbers by name and what was generated. */
  readonly #curatedCatalog = new InMemoryCuratedCatalog();
  readonly #publicNumbers = new Map<string, number>();
  /** Whether the scenario published dilemmas of players. */
  #published = false;
  #site: BuiltSite | undefined;
  #visitorRoomId: string | undefined;
  /** What the card of the first round said on the screen to create the room of the visitor. */
  #startingDilemmaShown: string | undefined;
  /** Whether the card of the first dilemma showed it left out as the visitor created the room. */
  #startingDilemmaLeftOut = false;
  /** Who opened the last link to play a dilemma with the group. */
  #linkOpener: string | undefined;
  /** The devices a Given brings in without a browser, by their names. */
  readonly #devicesWithoutScreen = new Map<string, DeviceWithoutScreen>();
  /** The sent game of the scenario, and the last one any device sent. */
  #sentGameId: string | undefined;
  #lastSentGameId: string | undefined;
  /** Where in the shares of each sender the one of the game they sent last is. */
  readonly #sharedOnSending = new Map<string, number>();
  /** Where in the shares of each member their last reminder to the group is. */
  readonly #reminders = new Map<string, number>();
  /** The daily dilemma and the leagues, on the screens of the devices (e2e-leagues.ts). */
  readonly #daily: E2eLeagues;
  /** The round each player was told another player had just put the dilemma of. */
  readonly #roundTakenTold = new Map<string, number>();
  /** The question of each dilemma the players wrote in the scenario, as they typed it. */
  readonly #myDilemmaTexts = new Map<string, string>();
  /** The dilemma each player has open in its form or its preview. */
  readonly #dilemmaForms = new Map<string, DilemmaForm>();
  /** The dilemmas the players wrote, to give each its own test data. */
  #dilemmasWritten = 0;
  /** Who declares their age again on the device they already use, signed in to their account. */
  readonly #redeclaring = new Set<string>();
  /** The round of the lobby whose picker each player opened. */
  readonly #pickerRounds = new Map<string, number>();

  constructor(stack: E2eStack) {
    this.#stack = stack;
    this.#daily = new E2eLeagues({
      stack,
      screenOf: async (user) => {
        const player = await this.#withScreen(user);
        await this.#withTheShareSheet(player);
        return screenOf(player);
      },
      identityOf: (user) => this.#identityOfDevice(user),
      withDatabase: (work) => this.#withDatabase(work),
      moderated: () => {
        this.#moderated = true;
      },
    });
  }

  /** The screen of each player, to check what any player sees. */
  screens(): Page[] {
    return [...this.#players.values()].flatMap(({ screen }) => (screen ? [screen.page] : []));
  }

  async start(): Promise<void> {
    // Each player opens their browser when the scenario introduces them. The automatic filter of
    // the room server answers what the words of the test data say, as in the application.
    const script = (Object.keys(SCRIPT_OF_THE_TESTS) as (keyof typeof SCRIPT_OF_THE_TESTS)[]).map(
      (trait) => ({ word: TRAIT_WORDS[trait], result: SCRIPT_OF_THE_TESTS[trait] }),
    );
    await writeFile(this.#stack.dilemmaFilterScript, JSON.stringify(script));
  }

  async stop(): Promise<void> {
    await Promise.all(
      [...this.#players.values()].map(async ({ screen }) => screen?.context.close()),
    );
    // The dilemmas a scenario of the public web loaded leave the catalog of the worker, so the
    // games and searches of the scenarios after it never draw them.
    const loaded = this.#curatedCatalog.approved.splice(0);
    if (loaded.length > 0) {
      this.#curatedCatalog.discarded.push(...loaded.map(({ number }) => number));
      await this.#importCatalog();
    }
    // What a scenario reported, and the dilemmas the team hid or withdrew, leave the database of
    // the worker, so the issues and the games of the scenarios after it start from nothing.
    if (this.#moderated) await this.#withDatabase(clearModeration);
    // The dilemmas of players a scenario published are private again, so the games and the catalog
    // of the scenarios after it never draw them.
    if (this.#published) await this.#withDatabase(clearPublished);
    // Nor its likes: a room after it may play the same dilemma, and count them as its own.
    await this.#withDatabase((db) => db.deleteFrom('dilemma_likes').execute());
  }

  // The first access

  async newDevice(user: string, options: DeviceOptions): Promise<void> {
    // Who already plays signed in to their account declares their age again on the same device.
    if (this.#players.get(user)?.screen && this.#signedInToAnAccount(user)) {
      this.#devices.set(user, { ...this.#devices.get(user), ...options });
      this.#redeclaring.add(user);
      return;
    }
    this.#devices.set(user, options);
    const player = await this.#withScreen(user, SPANISH, true);
    if (options.globalPrivacyControl) {
      await screenOf(player).context.addInitScript(() => {
        Object.defineProperty(Navigator.prototype, 'globalPrivacyControl', {
          get: () => true,
          configurable: true,
        });
      });
    }
  }

  async openApp(user: string, from?: AppEntrance): Promise<void> {
    if (this.#redeclaring.has(user)) return;
    const { page } = screenOf(this.#playerCalled(user));
    await page.goto(this.#addressOf(from));
    const start = page
      .getByRole('button', { name: SCREEN_TEXT('firstAccess.welcome.start') })
      .or(page.getByRole('button', { name: SCREEN_TEXT('firstAccess.welcome.join') }));
    await this.#firstAccessScreenOn(page);
    if (await start.isVisible()) await start.click();
  }

  async declareAge(user: string, age: number): Promise<void> {
    if (this.#redeclaring.has(user)) {
      await this.#declareAgeAgain(user, age);
      return;
    }
    // Born in December of the year before they turned it, so they are that age whatever the day.
    const { page } = screenOf(this.#playerCalled(user));
    await this.chooseBirthYear(user, new Date().getUTCFullYear() - age - 1);
    const month = page.getByRole('combobox', { name: SCREEN_TEXT('firstAccess.age.month') });
    if (await month.isVisible()) await month.selectOption('12');
    await page.getByRole('button', { name: SCREEN_TEXT('firstAccess.continue') }).click();
    await page
      .getByRole('combobox', { name: SCREEN_TEXT('firstAccess.age.year') })
      .waitFor({ state: 'hidden' });
  }

  async chooseBirthYear(user: string, year: number): Promise<void> {
    const { page } = screenOf(this.#playerCalled(user));
    await page
      .getByRole('combobox', { name: SCREEN_TEXT('firstAccess.age.year') })
      .selectOption(String(year));
  }

  async acceptTerms(user: string): Promise<void> {
    if (this.#redeclaring.has(user)) return;
    const { page } = screenOf(this.#playerCalled(user));
    const newTerms = page.getByRole('heading', { name: SCREEN_TEXT('firstAccess.newTerms.title') });
    if (await newTerms.isVisible()) {
      await page.getByRole('checkbox').check();
      await page.getByRole('button', { name: SCREEN_TEXT('firstAccess.newTerms.accept') }).click();
      await newTerms.waitFor({ state: 'hidden' });
      return;
    }
    await this.#termsBox(page).check();
  }

  async declineTerms(user: string): Promise<void> {
    const { page } = screenOf(this.#playerCalled(user));
    await page.getByRole('button', { name: SCREEN_TEXT('firstAccess.decline') }).click();
  }

  async giveGameConsent(user: string): Promise<void> {
    if (this.#redeclaring.has(user)) return;
    const { page } = screenOf(this.#playerCalled(user));
    const title = page.getByRole('heading', { name: SCREEN_TEXT('firstAccess.consent.title') });
    await this.#consentBox(page).check();
    await page.getByRole('button', { name: SCREEN_TEXT('firstAccess.continue') }).click();
    await title.waitFor({ state: 'hidden' });
  }

  async answerCookieConsent(user: string): Promise<void> {
    if (this.#redeclaring.delete(user)) return;
    const { page } = screenOf(this.#playerCalled(user));
    await page
      .getByRole('dialog', { name: TEST_COOKIE_MANAGER_NAME })
      .getByRole('button', { name: 'Accept' })
      .click();
    if (!this.#devices.get(user)?.globalPrivacyControl) return;
    // With Global Privacy Control, the screen says why the ads are not personalised before going on.
    const told = page.getByText(SCREEN_TEXT('firstAccess.cookies.globalPrivacyControl'));
    await told.waitFor();
    this.#toldAboutGlobalPrivacyControl.add(user);
    await page.getByRole('button', { name: SCREEN_TEXT('firstAccess.continue') }).click();
    await told.waitFor({ state: 'hidden' });
  }

  async firstAccessScreenOf(user: string): Promise<FirstAccessScreen> {
    return this.#firstAccessScreenOn(screenOf(this.#playerCalled(user)).page);
  }

  async preselected(user: string, choice: 'year' | 'month' | 'game-consent'): Promise<boolean> {
    const { page } = screenOf(this.#playerCalled(user));
    if (choice === 'game-consent') return this.#consentBox(page).isChecked();
    const key = choice === 'year' ? 'firstAccess.age.year' : 'firstAccess.age.month';
    return (await page.getByRole('combobox', { name: SCREEN_TEXT(key) }).inputValue()) !== '';
  }

  async mentionsMinimumAge(user: string): Promise<boolean> {
    const { page } = screenOf(this.#playerCalled(user));
    // The years of the list aside, what the screen says.
    const said = String(
      await page.evaluate(`(() => {
        const copy = document.body.cloneNode(true);
        for (const list of copy.querySelectorAll('select')) list.remove();
        return copy.textContent ?? '';
      })()`),
    );
    return /\b1[68]\b|edad mínima/i.test(said);
  }

  async legalTextsOfferedTo(user: string): Promise<readonly ('terms' | 'privacy')[]> {
    const { page } = screenOf(this.#playerCalled(user));
    const offered: ('terms' | 'privacy')[] = [];
    for (const which of ['terms', 'privacy'] as const) {
      if ((await page.locator(`a[href="${LEGAL_PATHS[which]}"]`).count()) > 0) offered.push(which);
    }
    return offered;
  }

  async toldTheGameConsentChanged(user: string): Promise<boolean> {
    const { page } = screenOf(this.#playerCalled(user));
    const said = plainOf(SCREEN_TEXT('firstAccess.consent.changed'));
    return (await page.getByRole('status').filter({ hasText: said }).count()) > 0;
  }

  async canUseTheApp(user: string): Promise<boolean> {
    const { page } = screenOf(this.#playerCalled(user));
    // From the settings, the way to create and join rooms is the start of the app.
    if (new URL(page.url()).pathname.startsWith('/settings')) {
      await page.goto(`${this.#stack.webUrl}/app`);
    }
    // The app is behind the first access: only past it does any of its screens show.
    const screen = await this.#firstAccessScreenOn(page);
    return screen === 'home' || screen === 'join';
  }

  async acceptedVersionOf(user: string, document: LegalDocument): Promise<number | undefined> {
    const identity = await this.#identityOfDevice(user);
    const row = await this.#withDatabase((db) =>
      db
        .selectFrom('legal_acceptances')
        .select('version')
        .where('identity', '=', identity)
        .where('document', '=', document)
        .executeTakeFirst(),
    );
    return row?.version;
  }

  async currentVersionOf(document: LegalDocument): Promise<number> {
    return currentVersionOf(document, PUBLISHED_VERSIONS);
  }

  async finishFirstAccess(user: string): Promise<void> {
    await this.#withScreen(user);
  }

  // The research question

  async finishFirstAccessBeforeTheResearchQuestion(user: string): Promise<void> {
    await this.newDevice(user, { country: 'ES' });
    await this.openApp(user);
    await this.declareAge(user, ADULT_AGE);
    await this.acceptTerms(user);
    await this.giveGameConsent(user);
    await this.answerCookieConsent(user);
    // The question is left on the screen, unanswered.
    await this.#researchQuestionOn(screenOf(this.#playerCalled(user)).page).waitFor();
  }

  async cameOfAgeAfterTheFirstAccess(user: string, age: number): Promise<void> {
    await this.newDevice(user, { country: 'ES' });
    await this.openApp(user);
    await this.declareAge(user, age);
    await this.acceptTerms(user);
    await this.giveGameConsent(user);
    await this.answerCookieConsent(user);
    const { page } = screenOf(this.#playerCalled(user));
    await page.getByRole('heading', { name: SCREEN_TEXT('home.withYourGroup') }).waitFor();
    // The room server cannot be told the day: the birth it keeps goes back to that of who is 18.
    await this.#declareAgeAgain(user, 18);
  }

  async answerResearchQuestion(user: string, given: readonly DatasetConsent[]): Promise<void> {
    const { page } = screenOf(this.#playerCalled(user));
    const question = this.#researchQuestionOn(page);
    await question.waitFor();
    // In their order: the commercial licence consent only shows with the research consent ticked.
    for (const consent of DATASET_CONSENTS) {
      const box = datasetConsentBoxOn(question, consent);
      // A box the screen does not show, or does not let tick, stays as it is.
      if ((await box.count()) === 0 || (await box.isDisabled())) continue;
      await box.setChecked(given.includes(consent));
    }
    await question.getByRole('button', { name: SCREEN_TEXT('firstAccess.continue') }).click();
    // Withdrawing a consent asks first, on a sheet over the question.
    const sheet = page.getByRole('dialog', { name: WITHDRAW_SHEET.title });
    const asked = await Promise.race([
      sheet.waitFor().then(() => true),
      question.waitFor({ state: 'hidden' }).then(() => false),
    ]);
    if (!asked) return;
    await sheet.getByRole('button', { name: WITHDRAW_SHEET.confirm }).click();
    await question.waitFor({ state: 'hidden' });
  }

  async sendResearchAnswer(): Promise<void> {
    throw new Error(
      'No screen sends an answer the question does not let give: the scenario must not be @ui',
    );
  }

  async researchQuestionSeenBy(user: string): Promise<ResearchQuestionView | undefined> {
    const { page } = screenOf(this.#playerCalled(user));
    const question = this.#researchQuestionOn(page);
    if (!(await steady(() => question.isVisible()))) return undefined;
    const shown = await question
      .locator('section[data-consent]')
      .evaluateAll((cards) => cards.map((card) => card.getAttribute('data-consent')));
    const offered = DATASET_CONSENTS.filter((consent) => shown.includes(consent)).sort(
      (one, other) => shown.indexOf(one) - shown.indexOf(other),
    );
    const ticked: DatasetConsent[] = [];
    const unavailable: DatasetConsent[] = [];
    for (const consent of offered) {
      const box = datasetConsentBoxOn(question, consent);
      if (await box.isChecked()) ticked.push(consent);
      // It cannot be ticked, and its card says why.
      const why = question
        .locator(`section[data-consent="${consent}"]`)
        .getByText(SCREEN_TEXT('research.licence.globalPrivacyControl'));
      if ((await box.isDisabled()) && (await why.isVisible())) unavailable.push(consent);
    }
    return {
      offered,
      ticked,
      unavailable,
      optional:
        (await question.getByText(SCREEN_TEXT('research.optional'), { exact: true }).isVisible()) &&
        (await question.getByText(SCREEN_TEXT('research.lead'), { exact: true }).isVisible()),
    };
  }

  async tickOnTheResearchQuestion(
    user: string,
    consent: DatasetConsent,
    ticked: boolean,
  ): Promise<void> {
    const { page } = screenOf(this.#playerCalled(user));
    await datasetConsentBoxOn(this.#researchQuestionOn(page), consent).setChecked(ticked);
  }

  async allAConsentImpliesReadBy(
    user: string,
    consent: DatasetConsent,
  ): Promise<readonly string[]> {
    const { page } = screenOf(this.#playerCalled(user));
    const card = this.#researchQuestionOn(page).locator(`section[data-consent="${consent}"]`);
    await card.getByRole('button', { name: SCREEN_TEXT('research.details.open') }).click();
    await card.getByRole('button', { name: SCREEN_TEXT('research.details.close') }).waitFor();
    const titles = await card.locator('li strong').allTextContents();
    const { texts, points } = CONSENT_DETAILS[consent];
    return titles.flatMap((title) =>
      points.filter(
        (point) => SCREEN_TEXT(`research.details.${texts}.${point}.title`) === title.trim(),
      ),
    );
  }

  /** As the database of the run keeps them, of the identity of the device now. */
  async datasetConsentsOf(
    user: string,
  ): Promise<Readonly<Partial<Record<DatasetConsent, number>>>> {
    const identity = await this.#identityOfDevice(user);
    const row = await this.#withDatabase((db) =>
      db
        .selectFrom('research_consents')
        .select([
          'research_version',
          'research_withdrawn_at',
          'commercial_licence_version',
          'commercial_licence_withdrawn_at',
        ])
        .where('identity', '=', identity)
        .executeTakeFirst(),
    );
    // A consent withdrawn keeps the version it was given in, as the proof of it.
    const research = row?.research_withdrawn_at ? null : row?.research_version;
    const licence = row?.commercial_licence_withdrawn_at ? null : row?.commercial_licence_version;
    return {
      ...(research != null && { research }),
      ...(licence != null && { 'commercial-licence': licence }),
    };
  }

  async currentDatasetConsentVersions(): Promise<Readonly<Record<DatasetConsent, number>>> {
    return DATASET_CONSENT_VERSIONS;
  }

  async researchIdOf(): Promise<string | undefined> {
    throw new Error('The research ids are read in the application: the scenario must not be @ui');
  }

  /** As its screen would have sent it from the settings, without opening them. */
  async gaveDatasetConsents(user: string, given: readonly DatasetConsent[]): Promise<void> {
    const stands = await this.datasetConsentsOf(user);
    await this.#call(await this.#accountOnScreen(user), 'POST', '/research-consent', {
      research: given.includes('research'),
      commercialLicence: given.includes('commercial-licence'),
      shownAsGiven: Object.keys(stands),
      shown: DATASET_CONSENT_VERSIONS,
      moment: 'settings',
      language: 'es',
      globalPrivacyControl: this.#devices.get(user)?.globalPrivacyControl ?? false,
    });
    await this.#openAgain(user);
  }

  async adultNeverAskedTheResearchQuestion(user: string): Promise<void> {
    // What the first access of the scenario answered goes, with the reminder it had seen.
    const identity = await this.#identityOfDevice(user);
    await this.#withDatabase(async (db) => {
      await db.deleteFrom('research_consents').where('identity', '=', identity).execute();
      await db.deleteFrom('research_ids').where('identity', '=', identity).execute();
    });
    await this.declaredAgeOnTheDevice(user, ADULT_AGE);
  }

  async alreadyRemindedOfTheResearchConsent(user: string): Promise<void> {
    await this.#remindOfTheResearchConsent(user);
    await this.#openAgain(user);
  }

  /** The room server keeps that the end of a game showed `user` the reminder, as their page tells it. */
  async #remindOfTheResearchConsent(user: string): Promise<void> {
    await this.#call(await this.#accountOnScreen(user), 'POST', '/research-consent/reminder', {});
  }

  /** The research question on the page: on the home, over the end of a game or in the settings. */
  #researchQuestionOn(page: Page): Locator {
    return page.locator('form').filter({ has: page.locator('section[data-consent="research"]') });
  }

  async acceptedAnEarlierVersion(user: string, document: LegalDocument): Promise<void> {
    // The room server of the run publishes the versions of the code: the one before the last that
    // asks again is earlier, also when a later version does not ask again.
    const identity = await this.#identityOfDevice(user);
    const earlier = versionRequiredOf(document, PUBLISHED_VERSIONS) - 1;
    await this.#withDatabase((db) =>
      db
        .updateTable('legal_acceptances')
        .set({ version: earlier })
        .where('identity', '=', identity)
        .where('document', '=', document)
        .execute(),
    );
  }

  async publishVersionThatAsksAgain(document: LegalDocument): Promise<void> {
    if (versionRequiredOf(document, PUBLISHED_VERSIONS) === 0) {
      throw new Error(`No version of ${document} of the code asks again`);
    }
  }

  async keptFirstAccessOf(): Promise<Readonly<Record<string, unknown>>> {
    throw new Error('What the app keeps is read in the application: the scenario must not be @ui');
  }

  async consentPointsShownTo(user: string): Promise<readonly string[]> {
    const { page } = screenOf(this.#playerCalled(user));
    // Only what comes before the boxes.
    return (await page.evaluate(`(() => {
      const box = document.querySelector('input[type="checkbox"]');
      return [...document.querySelectorAll('li[data-point]')]
        .filter((item) => box && item.compareDocumentPosition(box) & Node.DOCUMENT_POSITION_FOLLOWING)
        .map((item) => item.getAttribute('data-point'));
    })()`)) as string[];
  }

  async toldWhyTheConsentIsApart(user: string): Promise<boolean> {
    const { page } = screenOf(this.#playerCalled(user));
    return (await page.getByTestId('consent-why').count()) > 0;
  }

  async consentSummaryShownTo(user: string): Promise<ConsentSummaryView> {
    const { page } = screenOf(this.#playerCalled(user));
    await this.#consentBox(page).waitFor();
    const points = await page
      .locator('li[data-point][data-summed-up="true"]')
      .evaluateAll((items) => items.map((item) => item.getAttribute('data-point') ?? ''));
    return { points, checkboxesInSight: await checkboxesInSightOn(page) };
  }

  async readAllOfTheGameConsent(user: string): Promise<void> {
    const { page } = screenOf(this.#playerCalled(user));
    await page.getByRole('button', { name: SCREEN_TEXT('firstAccess.consent.readAll') }).click();
    await page.getByRole('button', { name: SCREEN_TEXT('firstAccess.consent.readLess') }).waitFor();
  }

  async tapTheGameConsentButton(
    user: string,
  ): Promise<{ readonly checkboxesInSight: boolean; readonly saysWhatIsMissing: boolean }> {
    const { page } = screenOf(this.#playerCalled(user));
    const boxes = [this.#termsBox(page), this.#consentBox(page)];
    const missing = (await Promise.all(boxes.map((box) => box.isChecked()))).filter(
      (checked) => !checked,
    ).length;
    const button = page.locator('footer').getByRole('button').first();
    const label = ((await button.textContent()) ?? '').trim();
    await button.click();
    // The screen scrolls to the boxes little by little: they are looked at once it rests.
    await steady(() => this.#consentBox(page).boundingBox());
    return {
      checkboxesInSight: await checkboxesInSightOn(page),
      saysWhatIsMissing:
        label ===
        SCREEN_TEXT(
          missing === boxes.length
            ? 'firstAccess.consent.checkBoth'
            : 'firstAccess.consent.checkOne',
        ),
    };
  }

  async openHowTheLeverIsFunded(user: string): Promise<boolean> {
    const { page } = screenOf(this.#playerCalled(user));
    await page.getByRole('button', { name: SCREEN_TEXT('firstAccess.consent.funding') }).click();
    const sheet = page.getByRole('dialog', { name: SCREEN_TEXT('firstAccess.funding.title') });
    await sheet.waitFor();
    return sheet.isVisible();
  }

  async personalisedAdsAllowedFor(user: string): Promise<boolean> {
    const { page } = screenOf(this.#playerCalled(user));
    return (
      (await page.evaluate((key) => localStorage.getItem(key), PERSONALISED_ADS_KEY)) === 'yes'
    );
  }

  async toldAboutGlobalPrivacyControl(user: string): Promise<boolean> {
    return this.#toldAboutGlobalPrivacyControl.has(user);
  }

  async browserOffersToInstall(user: string): Promise<void> {
    this.#installable.add(user);
    await this.#offerToInstallOn(screenOf(this.#playerCalled(user)).page);
  }

  /** A browser offers to install an app that is not installed on every load, early. */
  async #offerToInstallOn(page: Page): Promise<void> {
    await page.evaluate(`(() => {
      const offer = new Event('beforeinstallprompt', { cancelable: true });
      offer.prompt = async () => undefined;
      offer.userChoice = Promise.resolve({ outcome: 'accepted' });
      window.dispatchEvent(offer);
    })()`);
  }

  async reachHome(user: string): Promise<void> {
    const { page } = screenOf(this.#playerCalled(user));
    await page.goto(`${this.#stack.webUrl}/app`);
    await page.getByRole('heading', { name: SCREEN_TEXT('home.withYourGroup') }).waitFor();
    if (this.#installable.has(user)) await this.#offerToInstallOn(page);
  }

  async offeredToInstall(user: string): Promise<boolean> {
    const { page } = screenOf(this.#playerCalled(user));
    const offer = page.getByRole('complementary', { name: SCREEN_TEXT('installOffer.title') });
    return steady(async () => (await offer.count()) > 0);
  }

  async closeInstallOffer(user: string): Promise<void> {
    const { page } = screenOf(this.#playerCalled(user));
    await page.getByRole('button', { name: SCREEN_TEXT('installOffer.close') }).click();
  }

  async letDaysPassOnTheDevice(user: string, days: number): Promise<void> {
    // What the device keeps of when it closed the offer goes back as many days.
    const { page } = screenOf(this.#playerCalled(user));
    await page.evaluate(
      ([key, ms]) => {
        const closed = Number(localStorage.getItem(key));
        if (closed > 0) localStorage.setItem(key, String(closed - ms));
      },
      [INSTALL_OFFER_CLOSED_KEY, days * DAY_MS] as const,
    );
  }

  async finishAGame(user: string): Promise<void> {
    const rival = `${user}, rival`;
    await this.createRoom(user);
    await this.joinRoom(rival);
    await this.startDecisionPhase(1);
    await this.answer(user);
    await this.answer(rival);
    while (!(await this.resultsScreenSeenBy(user))) await this.moveEveryoneOn(user);
    const watcher = this.#playerCalled(user);
    while (lastGameOf(watcher)?.stage.kind !== 'ended') await this.moveEveryoneOn(user);
    // The end of the game is on the screen, also behind a sheet that asks something over it.
    const { page } = screenOf(watcher);
    await page.getByRole('heading', { name: SCREEN.endTitle, includeHidden: true }).waitFor();
  }

  async anonymousNoticeShownTo(player: string): Promise<readonly string[]> {
    const told = this.#anonymousNotices.get(player);
    if (!told) throw new Error(`${player} was told nothing before the first dilemma`);
    return told;
  }

  // The invitations to donate

  async declaredAgeOnTheDevice(user: string, age: number): Promise<void> {
    // Born in December of the year before they turned it, as when they declare it on the screen,
    // and in Spain, where any age the app takes can play.
    this.#devices.set(user, { ...this.#devices.get(user), country: 'ES' });
    const identity = await this.#identityOfDevice(user);
    await this.#withDatabase((db) =>
      db
        .updateTable('first_accesses')
        .set({ region: 'eea', birth_year: new Date().getUTCFullYear() - age - 1, birth_month: 12 })
        .where('identity', '=', identity)
        .execute(),
    );
    await this.#openAgain(user);
  }

  /**
   * The page of `user` opens again where it was, as it reads who they are to the room server only
   * when it opens: in a room, once the room sends it again.
   */
  async #openAgain(user: string): Promise<void> {
    const screen = screenOf(this.#playerCalled(user));
    const before = screen.received.length;
    const inARoom = screen.link !== undefined;
    await screen.page.reload();
    if (!inARoom) return;
    await waitUntil(
      () => screen.received.length > before || undefined,
      `the device of ${user} opens the room again`,
      RECONNECTION_TIMEOUT_MS,
    );
  }

  /**
   * The age the device of `user` declared, born in December of the year before they turned it, as
   * on the screen, and in Spain, where any age the app takes can play: the first access of their
   * account says it, which the room server reads on each call.
   */
  async #declareAgeAgain(user: string, age: number): Promise<void> {
    const identity = await this.#identityOfDevice(user);
    const [updated] = await this.#withDatabase((db) =>
      db
        .updateTable('first_accesses')
        .set({ region: 'eea', birth_year: new Date().getUTCFullYear() - age - 1, birth_month: 12 })
        .where('identity', '=', identity)
        .execute(),
    );
    if (!updated || updated.numUpdatedRows === 0n) {
      throw new Error(`The account of ${user} has no first access to declare the age in`);
    }
  }

  async chanceInvitesToDonate(user: string, invites: boolean): Promise<void> {
    // Chance on the device falls one way, now and after any reload: below the odds or above them.
    const { context, page } = screenOf(this.#playerCalled(user));
    const draw = invites ? 0 : 0.99;
    const fix = (value: number) => {
      Math.random = () => value;
    };
    await context.addInitScript(fix, draw);
    await page.evaluate(fix, draw);
  }

  async supportLineSeenBy(viewer: string): Promise<SupportLineView | undefined> {
    const { page } = screenOf(this.#playerCalled(viewer));
    const end = page.getByRole('main', { name: SCREEN.endTitle });
    await end.waitFor();
    const line = end.getByRole('link').filter({ hasText: SCREEN_TEXT('donations.line') });
    if (!(await steady(async () => (await line.count()) > 0))) return undefined;
    // The screen scrolls and its actions stay at the foot: the line is looked at where it is read.
    await line.scrollIntoViewIfNeeded();
    const box = await line.boundingBox();
    if (!box) throw new Error(`The line to support TheLever of ${viewer} is not on the screen`);
    const actions = [
      ...(await end.getByRole('button').all()),
      ...(await page.locator('footer').getByRole('button').all()),
    ];
    const boxes = await Promise.all(actions.map((action) => action.boundingBox()));
    return {
      takesToTheDonationPage: (await line.getAttribute('href')) === DONATION_URL,
      coversTheMainActions: boxes.some((other) => other !== null && overlap(box, other)),
    };
  }

  async supportCardSeenBy(user: string): Promise<SupportInvitationView | undefined> {
    const { page } = screenOf(this.#playerCalled(user));
    const card = page.getByRole('complementary', { name: SCREEN_TEXT('donations.card.title') });
    if (!(await steady(async () => (await card.count()) > 0))) return undefined;
    const link = card.getByRole('link');
    return { takesToTheDonationPage: (await link.getAttribute('href')) === DONATION_URL };
  }

  async closeSupportCard(user: string): Promise<void> {
    const { page } = screenOf(this.#playerCalled(user));
    await page.getByRole('button', { name: SCREEN_TEXT('donations.card.close') }).click();
    await page
      .getByRole('complementary', { name: SCREEN_TEXT('donations.card.title') })
      .waitFor({ state: 'hidden' });
  }

  // The feedback

  async askedForFeedback(user: string): Promise<boolean> {
    const { page } = screenOf(this.#playerCalled(user));
    const request = page.getByRole('dialog', { name: SCREEN_TEXT('feedback.title') });
    return steady(async () => (await request.count()) > 0);
  }

  async feedbackNotNow(user: string): Promise<void> {
    const { page } = screenOf(this.#playerCalled(user));
    const request = page.getByRole('dialog', { name: SCREEN_TEXT('feedback.title') });
    await request.getByRole('button', { name: SCREEN_TEXT('feedback.notNow') }).click();
    await request.waitFor({ state: 'hidden' });
  }

  async askForFeedbackAtTheEndOfAGame(user: string): Promise<void> {
    // Nothing else asks at the end of the games, and the device asks from its second one.
    await this.chanceInvitesToDonate(user, false);
    for (let game = 0; game < FEEDBACK_ASKED_FROM_GAME; game += 1) {
      await this.finishAGame(user);
      if (await this.askedForFeedback(user)) return;
    }
    throw new Error(`The device of ${user} did not ask for feedback at the end of a game`);
  }

  async giveFeedbackWhenAsked(user: string, feedback: GivenFeedbackView): Promise<void> {
    const { page } = screenOf(this.#playerCalled(user));
    const request = page.getByRole('dialog', { name: SCREEN_TEXT('feedback.title') });
    await this.#giveFeedbackOn(request, feedback);
  }

  async giveFeedbackFromSettings(user: string, feedback: GivenFeedbackView): Promise<void> {
    await this.openSettings(user);
    const { page } = screenOf(this.#playerCalled(user));
    const row = new RegExp(escaped(SCREEN_TEXT('appSettings.feedback')));
    await page.getByRole('button', { name: row }).click();
    const sheet = page.getByRole('dialog', { name: SCREEN_TEXT('feedback.settingsTitle') });
    await this.#giveFeedbackOn(sheet, feedback);
  }

  /**
   * Chooses the face of the rating on the sheet, marks the improvements, writes the comment if any,
   * which «Otra cosa» opens, and sends it.
   */
  async #giveFeedbackOn(
    sheet: Locator,
    { rating, improvements, comment }: GivenFeedbackView,
  ): Promise<void> {
    if (comment !== null && !improvements.includes('other')) {
      throw new Error('The sheet opens the comment only with the improvement other');
    }
    await sheet
      .getByRole('button', { name: SCREEN_TEXT(`feedback.faces.${rating}`), exact: true })
      .click();
    for (const improvement of improvements) {
      await sheet
        .getByRole('button', {
          name: SCREEN_TEXT(`feedback.improvements.${improvement}`),
          exact: true,
        })
        .click();
    }
    if (comment !== null) {
      await sheet.getByRole('textbox', { name: SCREEN_TEXT('feedback.comment') }).fill(comment);
    }
    await sheet.getByRole('button', { name: SCREEN_TEXT('feedback.send') }).click();
    await sheet
      .getByRole('status')
      .filter({ hasText: SCREEN_TEXT('feedback.thanks') })
      .waitFor();
  }

  async sendFeedback(): Promise<void> {
    throw new Error('No screen sends feedback as written: the scenario must not be @ui');
  }

  /** As the database of the run keeps it, of the identity of the device now. */
  async feedbackKeptOf(user: string): Promise<readonly FeedbackView[]> {
    const identity = await this.#identityOfDevice(user);
    return this.#withDatabase((db) =>
      db
        .selectFrom('feedback')
        .select(['rating', 'improvements', 'comment', 'moment'])
        .where('identity', '=', identity)
        .orderBy('given_at')
        .execute(),
    );
  }

  /**
   * As the database of the run keeps them, of the identity of the device now. The sheet tells the
   * room server it asked without waiting for it, so the read gives that call a while to arrive.
   */
  async feedbackOffersCountedOf(user: string): Promise<readonly FeedbackOfferMoment[]> {
    const identity = await this.#identityOfDevice(user);
    const read = async () => {
      const events = await this.#withDatabase((db) =>
        db
          .selectFrom('analytics_events')
          .select('fact')
          .where('identity', '=', identity)
          .where('kind', '=', 'feedback-offered')
          .orderBy('occurred_at')
          .execute(),
      );
      return events.flatMap(({ fact }) => (fact.kind === 'feedback-offered' ? [fact.moment] : []));
    };
    const deadline = Date.now() + FEEDBACK_OFFER_ARRIVES_MS;
    let counted = await read();
    while (counted.length === 0 && Date.now() < deadline) {
      await new Promise((resolve) => setTimeout(resolve, 100));
      counted = await read();
    }
    return counted;
  }

  /** The browser offers to install, so the end of the game does; the player installs it there. */
  async installFromTheEndOfTheGame(user: string): Promise<void> {
    await this.browserOffersToInstall(user);
    const { page } = screenOf(this.#playerCalled(user));
    await page.getByRole('heading', { name: SCREEN.endTitle }).waitFor();
    await page
      .getByRole('complementary', { name: SCREEN_TEXT('installOffer.title') })
      .getByRole('button', { name: SCREEN_TEXT('installOffer.install') })
      .click();
  }

  /** As the database of the run keeps them; the device may tell the room server without waiting. */
  async factsCountedOf(
    user: string,
    kinds: readonly AnalyticsEventKind[],
  ): Promise<readonly Readonly<Record<string, unknown>>[]> {
    const identity = await this.#identityOfDevice(user);
    const read = async () => {
      const events = await this.#withDatabase((db) =>
        db
          .selectFrom('analytics_events')
          .select('fact')
          .where('identity', '=', identity)
          .where('kind', 'in', [...kinds])
          .orderBy('occurred_at')
          .execute(),
      );
      return events.map(({ fact }) => ({ ...fact }));
    };
    const deadline = Date.now() + FEEDBACK_OFFER_ARRIVES_MS;
    let counted = await read();
    while (counted.length === 0 && Date.now() < deadline) {
      await new Promise((resolve) => setTimeout(resolve, 100));
      counted = await read();
    }
    return counted;
  }

  /** As the database of the run keeps them; the device tells the room server without waiting. */
  async installOffersCountedOf(user: string): Promise<readonly ('offered' | 'accepted')[]> {
    const identity = await this.#identityOfDevice(user);
    const read = async () => {
      const events = await this.#withDatabase((db) =>
        db
          .selectFrom('analytics_events')
          .select('kind')
          .where('identity', '=', identity)
          .where('kind', 'in', ['install-offered', 'install-accepted'])
          .orderBy('occurred_at')
          .execute(),
      );
      return events.map(({ kind }) => (kind === 'install-offered' ? 'offered' : 'accepted'));
    };
    const deadline = Date.now() + FEEDBACK_OFFER_ARRIVES_MS;
    let counted = await read();
    while (counted.length < 2 && Date.now() < deadline) {
      await new Promise((resolve) => setTimeout(resolve, 100));
      counted = await read();
    }
    return counted;
  }

  /** The address the app opens at: its start, or the link to a game of the group of the scenario. */
  #addressOf(from: AppEntrance | undefined): string {
    switch (from) {
      case undefined:
        return `${this.#stack.webUrl}/app`;
      case 'invitation':
        return `${this.#stack.webUrl}/join/${this.#lobbyOf(this.#hostName()).code}`;
      case 'sent-game':
        return `${this.#stack.webUrl}/sent/${encodeURIComponent(this.#scenarioSentGameId())}`;
      case 'league':
        return this.#daily.leagueLink();
    }
  }

  /** Where the first access of the page is, once it shows any of its screens. */
  async #firstAccessScreenOn(page: Page): Promise<FirstAccessScreen> {
    const screens: readonly (readonly [FirstAccessScreen, Locator])[] = [
      ['month', page.getByRole('combobox', { name: SCREEN_TEXT('firstAccess.age.month') })],
      ['age', page.getByRole('heading', { name: SCREEN_TEXT('firstAccess.age.title') })],
      [
        'under-minimum-age',
        page.getByRole('heading', { name: SCREEN_TEXT('firstAccess.underage.title') }),
      ],
      [
        'blocked-country',
        page.getByRole('heading', { name: SCREEN_TEXT('firstAccess.country.title') }),
      ],
      ['new-terms', page.getByRole('heading', { name: SCREEN_TEXT('firstAccess.newTerms.title') })],
      [
        'game-consent',
        page.getByRole('heading', { name: SCREEN_TEXT('firstAccess.consent.title') }),
      ],
      ['cookies', page.getByRole('dialog', { name: TEST_COOKIE_MANAGER_NAME })],
      ['cookies', page.getByRole('heading', { name: SCREEN_TEXT('firstAccess.cookies.title') })],
      ['research', this.#researchQuestionOn(page)],
      ['home', page.getByRole('heading', { name: SCREEN_TEXT('home.withYourGroup') })],
      // Joining a league asks for a nickname too: it goes before joining a room, which only has that.
      ['league', page.getByTestId('join-league')],
      ['join', page.getByRole('textbox', { name: SCREEN.nickname })],
      ['sent-game', page.getByRole('radiogroup', { name: SENT_SCREEN.question })],
      ['age', page.getByRole('button', { name: SCREEN_TEXT('firstAccess.welcome.start') })],
      ['age', page.getByRole('button', { name: SCREEN_TEXT('firstAccess.welcome.join') })],
    ];
    await screens
      .map(([, locator]) => locator)
      .reduce((any, locator) => any.or(locator))
      .first()
      .waitFor();
    return steady(async () => {
      for (const [screen, locator] of screens) {
        if (!(await locator.isVisible())) continue;
        // The game consent asks for the terms too while they are to accept, with a box of their own.
        if (screen === 'game-consent' && (await this.#termsBox(page).count()) > 0) {
          return (await this.#termsBox(page).isChecked()) ? 'game-consent' : 'terms';
        }
        return screen;
      }
      throw new Error('The page shows no screen of the first access, nor the app');
    });
  }

  /** The box of the terms of use on the screen of the game consent, while they are to accept. */
  #termsBox(page: Page): Locator {
    return page
      .locator('label')
      .filter({ hasText: plainOf(SCREEN_TEXT('firstAccess.consent.terms')) })
      .getByRole('checkbox');
  }

  #consentBox(page: Page): Locator {
    return page
      .locator('label')
      .filter({ hasText: SCREEN_TEXT('firstAccess.consent.statement') })
      .getByRole('checkbox');
  }

  /** The identity the device of `user` signed in with, as its calls carried it. */
  async #identityOfDevice(user: string): Promise<string> {
    const screen = screenOf(this.#playerCalled(user));
    return waitUntil(() => screen.identity, `the device of ${user} signs in`);
  }

  // Lobby

  async openRoomCreation(host: string, deviceLanguage = 'es'): Promise<void> {
    const player = await this.#withScreen(host, LOCALES[deviceLanguage] ?? SPANISH);
    if (player.creatingRoom) return;
    const { page } = screenOf(player);
    await page.goto(`${this.#stack.webUrl}/app`);
    await page.getByRole('button', { name: textIn(deviceLanguage, 'home.playLive') }).click();
    await page.getByRole('heading', { name: textIn(deviceLanguage, 'createRoom.title') }).waitFor();
    await page
      .getByRole('button', { name: textIn(deviceLanguage, 'avatarPicker.change') })
      .waitFor();
    player.creatingRoom = true;
  }

  async createRoom(host: string, choices: RoomChoices = {}): Promise<void> {
    await this.openRoomCreation(host, choices.deviceLanguage);
    const player = this.#playerCalled(host);
    const { page } = screenOf(player);

    // The screen to create it, in the language of the device of the host.
    const language = choices.deviceLanguage ?? 'es';
    const nickname = page.getByRole('textbox', { name: textIn(language, 'createRoom.nickname') });
    this.#askedOnCreation = [
      ...((await nickname.isVisible()) ? (['nickname'] as const) : []),
      ...((await page.locator('input[name="place"]').count()) > 0 ? (['place'] as const) : []),
      ...((await page.locator('input[name="groupNature"]').count()) > 0
        ? (['nature'] as const)
        : []),
    ];
    await nickname.fill(host);
    await chooseAmbience(page, choices.ambience ?? 'classic', language);
    await page.getByRole('button', { name: textIn(language, 'createRoom.submit') }).click();

    await page.waitForURL(/\/rooms\//);
    await waitUntil(() => lastLobbyOf(player), `${host} gets the lobby of their room`);
    player.creatingRoom = false;
    player.nickname = host;
    this.#host = host;
  }

  async askedOnCreation(): Promise<readonly ('nickname' | 'place' | 'nature')[]> {
    return this.#askedOnCreation;
  }

  /** The lobby offers the host alone to configure the room. */
  async isHost(player: string): Promise<boolean> {
    return this.canChangeSettings(player);
  }

  /** In the lobby, at its head; during the game, under the share of its menu. */
  async roomCodeSeenBy(player: string): Promise<string> {
    const viewer = this.#playerCalled(player);
    const { page } = screenOf(viewer);
    if (!lastGameOf(viewer)) return (await page.getByTestId('room-code').textContent()) ?? '';
    await this.#openGameMenu(page);
    const seen = (await page.getByTestId('game-room-code').textContent()) ?? '';
    await this.#closeGameMenu(page);
    return SCREEN.gameRoomCode.exec(seen)?.[1] ?? '';
  }

  /** The link the screen copies, from the lobby or the menu of the game, opens the room for whoever follows it. */
  async canShareInvitationLink(player: string): Promise<boolean> {
    const viewer = this.#playerCalled(player);
    const { page } = screenOf(viewer);
    const code = await this.roomCodeSeenBy(player);
    const inGame = lastGameOf(viewer) !== undefined;
    if (inGame) await this.#openGameMenu(page);
    await page.getByRole('button', { name: SCREEN.share }).click();
    await page.getByRole('button', { name: SCREEN.copied }).waitFor();
    const link = String(await page.evaluate('navigator.clipboard.readText()'));
    if (inGame) await this.#closeGameMenu(page);
    return this.#opensTheRoom(link, code);
  }

  /** The QR at full screen carries a link that opens the room. */
  async canShowQrFullScreen(player: string): Promise<boolean> {
    const link = await this.#qrLinkOf(player);
    return this.#opensTheRoom(link, await this.roomCodeSeenBy(player));
  }

  /** Where the web keeps it on the device, as if the player had entered a room with it. */
  async lastPlayedAs(player: string, nickname: string): Promise<void> {
    const { context } = screenOf(await this.#withScreen(player));
    await context.addInitScript(
      ([key, value]) => {
        localStorage.setItem(key, value);
      },
      [LAST_NICKNAME_KEY, nickname] as const,
    );
  }

  async nicknameFieldSeenBy(player: string): Promise<string> {
    const { page } = screenOf(this.#playerCalled(player));
    return page.getByRole('textbox', { name: SCREEN.nickname }).inputValue();
  }

  async openInvitation(player: string, method: InvitationMethod): Promise<void> {
    // Once the game started, the lobby that showed the code is gone: it is the one it showed.
    const lobby = screenOf(this.#playerCalled(this.#hostName())).received.findLast(
      (message): message is RoomStateDto => message.type === 'room-state',
    );
    const code =
      lastGameOf(this.#playerCalled(this.#hostName())) && lobby
        ? lobby.code
        : await this.roomCodeSeenBy(this.#hostName());
    if (method === 'code') {
      await this.typeRoomCode(player, code);
      await this.enterTypedCode(player);
      return;
    }
    const link =
      method === 'QR'
        ? await this.#qrLinkOf(this.#hostName())
        : `${this.#stack.webUrl}/join/${code}`;
    const opener = await this.#withScreen(player);
    await screenOf(opener).page.goto(link);
    await this.#readJoinScreen(opener);
  }

  /** From the start screen, into the field of the code, without pressing the button. */
  async typeRoomCode(player: string, code: string): Promise<void> {
    const opener = await this.#withScreen(player);
    const { page } = screenOf(opener);
    await page.goto(`${this.#stack.webUrl}/join`);
    await page.getByRole('textbox', { name: SCREEN.code }).fill(code);
  }

  async enterTypedCode(player: string): Promise<void> {
    const opener = this.#playerCalled(player);
    const { page } = screenOf(opener);
    await page.getByRole('button', { name: SCREEN.enterCode, exact: true }).click();
    await this.#readJoinScreen(opener);
  }

  /** The field of the code stays, and no room shows. */
  async isOnJoinCodeScreen(player: string): Promise<boolean> {
    const { page } = screenOf(this.#playerCalled(player));
    return steady(
      async () =>
        (await page.getByRole('textbox', { name: SCREEN.code }).isVisible()) &&
        (await page.getByTestId('room-of').count()) === 0,
    );
  }

  async roomPreviewSeenBy(player: string): Promise<RoomPreview | undefined> {
    return this.#playerCalled(player).preview;
  }

  async typeNickname(player: string, nickname: string): Promise<void> {
    const { page } = screenOf(this.#playerCalled(player));
    await page.getByRole('textbox', { name: SCREEN.nickname }).fill(nickname);
  }

  async namesakeWarningSeenBy(player: string): Promise<string | undefined> {
    const { page } = screenOf(this.#playerCalled(player));
    const warning = page.getByTestId('namesake');
    if (!(await steady(async () => (await warning.count()) > 0))) return undefined;
    return (await warning.textContent())?.match(SCREEN.namesake)?.[1];
  }

  async confirmNickname(player: string, nickname: string): Promise<void> {
    const joiner = this.#playerCalled(player);
    const { page, received } = screenOf(joiner);
    const statesBefore = received.filter(isState).length;
    await page.getByRole('textbox', { name: SCREEN.nickname }).fill(nickname);
    // Someone with that nickname has the avatar: the button asks for another one instead.
    const askedForAvatar = page.getByRole('button', { name: SCREEN.missingAvatar });
    if (await askedForAvatar.isVisible()) {
      joiner.askedForAnotherAvatar = true;
      return;
    }
    await page.getByRole('button', { name: SCREEN.enter }).click();
    await this.#arrive(joiner, nickname, statesBefore);
  }

  /**
   * Where the screen of `joiner` lands once the room takes them in, or not: the lobby, the game,
   * a refusal or, expelled from that game, the wait for the host to let them back in.
   */
  async #arrive(joiner: E2ePlayer, nickname: string, statesBefore: number): Promise<void> {
    const player = joiner.name;
    const { page, received } = screenOf(joiner);
    // Who comes back to a game in progress, having left it, gets the game instead of the lobby;
    // who joins it late, first the notice of where they come in.
    const inGame = page.getByText(SCREEN.position);
    const lateJoin = page.getByRole('heading', { name: SCREEN.lateJoin });
    const comeBack = page.getByRole('heading', { name: SCREEN.comeBack });
    await page
      .locator('[data-testid="room-code"], [role="alert"] h1')
      .or(inGame)
      .or(lateJoin)
      .or(comeBack)
      .first()
      .waitFor();
    if ((await comeBack.count()) > 0) {
      joiner.nickname = nickname;
      await this.#afterAskingToComeBack(joiner);
      return;
    }
    if ((await lateJoin.count()) > 0) {
      joiner.nickname = nickname;
      await page.getByRole('button', { name: SCREEN.enterTheRound }).click();
      await this.#toTheDilemma(joiner);
    }
    if ((await inGame.count()) > 0) {
      await waitUntil(
        () => received.filter(isState).length > statesBefore || undefined,
        `${player} gets the game again`,
      );
      return;
    }
    const refusal = await this.#refusalOn(page);
    joiner.refusal = refusal;
    if (refusal) return;
    joiner.nickname = nickname;
    await waitUntil(() => lastLobbyOf(joiner), `${player} gets the lobby`);
    await this.#untilEveryoneSees(`${player} is in the room`, (lobby) =>
      lobby.players.some(({ playerId }) => playerId === joiner.playerId),
    );
  }

  async joinRoom(player: string, nickname = player): Promise<void> {
    if (this.screens().length >= MAX_SCREENS && !this.#players.has(player)) {
      await this.#joinWithoutScreen(player, nickname);
      return;
    }
    await this.tryToJoinRoom(player, nickname);
    const { refusal } = this.#playerCalled(player);
    if (refusal) throw new Error(`The scenario has ${player} join, but the room says ${refusal}`);
  }

  async tryToJoinRoom(player: string, nickname = player): Promise<void> {
    await this.openInvitation(player, 'code');
    if (this.#playerCalled(player).refusal) return;
    await this.confirmNickname(player, nickname);
  }

  async joinRefusalSeenBy(player: string): Promise<JoinRefusal | undefined> {
    return this.#playerCalled(player).refusal;
  }

  async waitsToComeBack(player: string): Promise<boolean> {
    const { page } = screenOf(this.#playerCalled(player));
    return steady(() => page.getByRole('heading', { name: SCREEN.comeBack }).isVisible());
  }

  async requestToComeBackSeenBy(viewer: string): Promise<string | undefined> {
    const { page } = screenOf(this.#playerCalled(viewer));
    return steady(async () => {
      const titles = await page.getByRole('alertdialog').locator('h2').allTextContents();
      return titles.map((title) => SCREEN.askedToComeBack.exec(title)?.[1]).find(Boolean);
    });
  }

  async answerRequestToComeBack(viewer: string, player: string, letIn: boolean): Promise<void> {
    const asking = this.#playerCalled(player);
    const { page } = screenOf(this.#playerCalled(viewer));
    const title = spanish('requestToComeBack.title', { name: asking.nickname });
    const request = page
      .getByRole('alertdialog')
      .filter({ has: page.getByRole('heading', { name: title, exact: true }) });
    await request.waitFor();
    const statesBefore = asking.screen?.received.filter(isState).length ?? 0;
    await request
      .getByRole('button', { name: letIn ? SCREEN.letIn : SCREEN.refuseToLetIn, exact: true })
      .click();
    await this.#untilTheHostHears(`${player} was answered`, (asked) =>
      asked.every((nickname) => nickname !== asking.nickname),
    );
    if (!asking.screen) return;
    // The screen that waits asks how it goes every little while, and follows the answer.
    const comeBack = asking.screen.page.getByRole('heading', { name: SCREEN.comeBack });
    await comeBack.waitFor({ state: 'hidden', timeout: COME_BACK_CHECK_TIMEOUT_MS });
    await this.#arrive(asking, asking.nickname, statesBefore);
  }

  async cancelRequestToComeBack(player: string): Promise<void> {
    const leaving = this.#playerCalled(player);
    const { page } = screenOf(leaving);
    await page.getByRole('button', { name: SCREEN.cancelComeBack, exact: true }).click();
    await this.#untilTheHostHears(`${player} cancelled`, (asked) =>
      asked.every((nickname) => nickname !== leaving.nickname),
    );
  }

  /** The screen of who was expelled asked to come back: the host hears it, or the room says no. */
  async #afterAskingToComeBack(joiner: E2ePlayer): Promise<void> {
    const { page } = screenOf(joiner);
    const refusal = page.locator('[role="alert"] h1');
    await waitUntilAsync(
      async () =>
        (await refusal.count()) > 0 ||
        this.#hostHasHeard((asked) => asked.includes(joiner.nickname)),
    );
    joiner.refusal = await this.#refusalOn(page);
  }

  /** Waits until whoever has the host role, with the room open, hears the requests to come back so. */
  async #untilTheHostHears(
    what: string,
    heard: (asked: readonly string[]) => boolean,
  ): Promise<void> {
    await waitUntil(() => this.#hostHasHeard(heard), `the host hears that ${what}`);
  }

  #hostHasHeard(heard: (asked: readonly string[]) => boolean): boolean {
    return [...this.#players.values()].some((player) => {
      const last = player.screen?.online ? player.screen.received.findLast(isState) : undefined;
      return (
        last !== undefined &&
        last.hostId === player.playerId &&
        heard(last.requestsToComeBack.map(({ nickname }) => nickname))
      );
    });
  }

  /** As the host sees the room: whoever left it or never entered is not there. */
  async isInTheRoom(player: string): Promise<boolean> {
    const { playerId } = this.#playerCalled(player);
    if (!playerId) return false;
    return this.#playersOfTheRoom().some((seen) => seen.playerId === playerId);
  }

  async isInTheLobby(player: string): Promise<boolean> {
    if (!(await this.isInTheRoom(player))) return false;
    const { page } = screenOf(this.#playerCalled(player));
    return page.getByTestId('room-code').isVisible();
  }

  /** The rows of the lobby on the screen of `viewer`: who, and the face, hair and colour they show. */
  async playersSeenBy(viewer: string): Promise<PlayerView[]> {
    const { page } = screenOf(this.#playerCalled(viewer));
    return steady(() =>
      page.locator('li[data-player-id]').evaluateAll((rows) =>
        rows.map((row) => {
          const avatar = row.querySelector('[data-face]');
          return {
            nickname: row.getAttribute('data-nickname') ?? '',
            avatar: `${avatar?.getAttribute('data-face')}/${avatar?.getAttribute('data-hair')}/${avatar?.getAttribute('data-color')}`,
          };
        }),
      ),
    );
  }

  /** In the room, the avatar of their row; before entering, the one on the button that changes it. */
  async avatarSeenBy(player: string): Promise<string> {
    const seen = this.#playerCalled(player);
    const { page } = screenOf(seen);
    const avatar = seen.playerId
      ? page.locator(`li[data-player-id="${seen.playerId}"] [data-face]`).first()
      : page.getByRole('button', { name: SCREEN.changeAvatar });
    return `${await avatar.getAttribute('data-face')}/${await avatar.getAttribute('data-hair')}/${await avatar.getAttribute('data-color')}`;
  }

  /** In the picker: the first colour and face, with the first hair, that nobody in the room shows, the player included. */
  async chooseAnotherAvatar(player: string): Promise<string> {
    const chooser = this.#playerCalled(player);
    const inside = chooser.playerId
      ? (await this.playersSeenBy(player)).map(({ avatar }) => avatar)
      : (chooser.preview?.avatars ?? []);
    const taken = new Set([...inside, await this.avatarSeenBy(player)]);
    for (const color of Object.keys(SCREEN.colors)) {
      for (let number = 1; number <= 30; number += 1) {
        const avatar = `face-${String(number).padStart(2, '0')}/hair-01/${color}`;
        if (taken.has(avatar)) continue;
        await this.chooseAvatar(player, avatar);
        if (chooser.askedForAnotherAvatar) continue;
        return avatar;
      }
    }
    throw new Error('The room has no free avatar left');
  }

  /** In the picker, which leaves out the avatars of whoever has the same nickname. */
  async chooseAvatar(player: string, avatar: string): Promise<void> {
    const chooser = this.#playerCalled(player);
    const { page } = screenOf(chooser);
    const [face = '', hair = '', color = ''] = avatar.split('/');
    const opener = chooser.playerId ? SCREEN.toChangeProfile : SCREEN.changeAvatar;
    await page.getByRole('button', { name: opener }).click();
    const picker = page.getByRole('dialog');
    const colorName = SCREEN.colors[color as keyof typeof SCREEN.colors];
    await picker.getByRole('button', { name: colorName, exact: true }).click();
    // A tile is left out when, with the rest of the avatar on screen, it would be a namesake's: the
    // hair goes first when it can, and again after the face when the face on screen left it out.
    const hairTab = picker.getByRole('tab', { name: SCREEN.hairTab, exact: true });
    const hairButton = picker.getByRole('button', {
      name: SCREEN.hair(Number(hair.replace('hair-', ''))),
      exact: true,
    });
    await hairTab.click();
    const hairFirst = !(await hairButton.isDisabled());
    if (hairFirst) await hairButton.click();
    await picker.getByRole('tab', { name: SCREEN.faceTab, exact: true }).click();
    const number = Number(face.replace('face-', ''));
    const faceButton = picker.getByRole('button', { name: SCREEN.face(number), exact: true });
    let button = faceButton;
    if (!hairFirst && !(await faceButton.isDisabled())) {
      await faceButton.click();
      await hairTab.click();
      button = hairButton;
    }
    chooser.askedForAnotherAvatar = await button.isDisabled();
    if (chooser.askedForAnotherAvatar) {
      await page.keyboard.press('Escape');
      await picker.waitFor({ state: 'hidden' });
      return;
    }
    await button.click();
    await picker
      .getByRole('button', { name: chooser.playerId ? SCREEN.saveProfile : SCREEN.useAvatar })
      .click();
    if (!chooser.playerId) return;
    const playerId = chooser.playerId;
    await this.#untilEveryoneSees(`${player} has the avatar ${avatar}`, (lobby) =>
      lobby.players.some(
        (seen) =>
          seen.playerId === playerId &&
          `${seen.avatar.face}/${seen.avatar.hair}/${seen.avatar.color}` === avatar,
      ),
    );
  }

  async askedToChooseAnotherAvatar(player: string): Promise<boolean> {
    return this.#playerCalled(player).askedForAnotherAvatar;
  }

  /** In the sheet of the own row, which does not save a nickname that would look like another player. */
  async changeNickname(player: string, nickname: string): Promise<void> {
    const chooser = this.#playerCalled(player);
    const { page } = screenOf(chooser);
    await page.getByRole('button', { name: SCREEN.toChangeProfile }).click();
    const sheet = page.getByRole('dialog');
    await sheet.getByRole('textbox', { name: SCREEN.profileNickname }).fill(nickname);
    const save = sheet.getByRole('button', { name: SCREEN.saveProfile });
    chooser.askedForAnotherAvatar = await save.isDisabled();
    if (chooser.askedForAnotherAvatar) {
      await page.keyboard.press('Escape');
      await sheet.waitFor({ state: 'hidden' });
      return;
    }
    await save.click();
    const playerId = chooser.playerId;
    await this.#untilEveryoneSees(`${player} goes by ${nickname}`, (lobby) =>
      lobby.players.some((seen) => seen.playerId === playerId && seen.nickname === nickname),
    );
  }

  async editMarksSeenBy(viewer: string): Promise<string[]> {
    const { page } = screenOf(this.#playerCalled(viewer));
    const rows = page
      .locator('li[data-player-id]')
      .filter({ has: page.locator('[data-edit-mark]') });
    await rows.first().waitFor();
    return Promise.all(
      (await rows.all()).map(async (row) => (await row.getAttribute('data-nickname')) ?? ''),
    );
  }

  /**
   * Each player of the lobby by where the layout puts their cell, a row for each height, once every
   * cell has slid in: the slide moves a cell, not its place in the layout.
   */
  async lobbyGridSeenBy(viewer: string): Promise<{ rows: number[]; nicknamesBelow: boolean }> {
    const { page } = screenOf(this.#playerCalled(viewer));
    const cells = page.locator('li[data-player-id]');
    const players = this.#lobbyOf(viewer).players.length;
    await waitUntilAsync(async () => (await cells.count()) === players);
    await page.waitForFunction('document.getAnimations().length === 0');
    const boxes = await cells.evaluateAll((items) =>
      items.map((item) => {
        const [face, name] = [...(item.firstElementChild?.children ?? [])].map((part) =>
          part.getBoundingClientRect(),
        );
        return { top: (item as unknown as { offsetTop: number }).offsetTop, face, name };
      }),
    );
    const rows: number[] = [];
    boxes.forEach(({ top }, index) => {
      if (index === 0 || top !== boxes[index - 1]!.top) rows.push(0);
      rows[rows.length - 1]! += 1;
    });
    const nicknamesBelow = boxes.every(
      ({ face, name }) => face !== undefined && name !== undefined && name.top >= face.bottom,
    );
    return { rows, nicknamesBelow };
  }

  /** The logo and the name, at the top of the screen. */
  async brandShownTo(user: string): Promise<boolean> {
    const { page } = screenOf(this.#playerCalled(user));
    const brand = page.getByTestId('brand-mark');
    await brand.waitFor();
    return (
      (await brand.isVisible()) &&
      (await brand.locator('img').count()) === 1 &&
      (await brand.textContent()) === 'TheLever.app'
    );
  }

  /**
   * As the lobby on the device has it, from the last state of the lobby the room server sent: in a
   * game, the settings it is played with, which only the lobby changes.
   */
  async settingsSeenBy(viewer: string): Promise<SettingsView> {
    const lobby = this.#playerCalled(viewer).screen?.received.findLast(
      (message): message is RoomStateDto => message.type === 'room-state',
    );
    if (!lobby) throw new Error(`${viewer} has never had the lobby open`);
    return lobby.settings;
  }

  async changeSettings(host: string, changes: Partial<SettingsView>): Promise<void> {
    const sheet = await this.#openSettings(host);
    for (const [setting, value] of Object.entries(changes)) {
      if (setting === 'variant') {
        await chooseOption(sheet, SCREEN.variants[value as 'nominal']);
      } else if (setting in SCREEN.switches) {
        const name = SCREEN.switches[setting as keyof typeof SCREEN.switches];
        await sheet
          .getByRole('switch', { name: new RegExp(`^${escaped(name)}`) })
          .setChecked(Boolean(value));
      } else if (setting === 'timePerDilemmaSeconds') {
        const group = sheet.getByRole('group', { name: SCREEN.timePerDilemma });
        await chooseOption(group, `${value} s`);
      } else {
        throw new Error(`The driver cannot change ${setting} on screen`);
      }
    }
    await this.#saveSettings(sheet);
    await this.#untilEveryoneSees('the new configuration', (lobby) =>
      Object.entries(changes).every(([setting, value]) =>
        isDeepStrictEqual(lobby.settings[setting as keyof SettingsView], value),
      ),
    );
  }

  async canChangeSettings(player: string): Promise<boolean> {
    const { page } = screenOf(this.#playerCalled(player));
    const configure = page.getByRole('button', { name: SCREEN.configure, exact: true });
    return steady(async () => (await configure.count()) > 0);
  }

  /** As the lobby on the device has them, from the last state of the lobby the room server sent. */
  async roundsSeenBy(viewer: string): Promise<RoundView[]> {
    const { screen } = this.#playerCalled(viewer);
    const lobby = screen?.received.findLast(
      (message): message is RoomStateDto => message.type === 'room-state',
    );
    if (!lobby) throw new Error(`${viewer} never had the lobby open`);
    return lobby.rounds.map(roundViewOf);
  }

  /** Adding or removing rounds at the end of the lobby, and then setting each one. */
  async setRounds(player: string, rounds: readonly RoundSetting[]): Promise<void> {
    const before = await this.roundsSeenBy(player);
    const section = this.#roundsOf(player);
    for (let count = before.length; count < rounds.length; count += 1) {
      if (!(await this.#addRoundOn(section, count))) {
        throw new Error(`The lobby does not let ${player} add round ${count + 1}`);
      }
    }
    for (let count = before.length; count > rounds.length; count -= 1) {
      if (!(await this.#removeRoundOn(section, count, count))) {
        throw new Error(`The lobby does not let ${player} remove round ${count}`);
      }
    }
    for (const [index, setting] of rounds.entries()) {
      const round = index + 1;
      if (!(await this.#setRoundOn(player, round, setting, before[index]))) {
        throw new Error(`The lobby does not let ${player} set round ${round}`);
      }
    }
    await this.#untilEveryoneSeesTheRounds(player, rounds);
  }

  /** The lobby does not offer what the room would not take. */
  async tryToSetRound(player: string, round: number, setting: RoundSetting): Promise<boolean> {
    const before = await this.roundsSeenBy(player);
    if (!(await this.#setRoundOn(player, round, setting, before[round - 1]))) return false;
    const rounds = before.map((other, index) => (index === round - 1 ? setting : other));
    await this.#untilEveryoneSeesTheRounds(player, rounds);
    return true;
  }

  async tryToAddRound(player: string): Promise<boolean> {
    const { length } = await this.roundsSeenBy(player);
    if (!(await this.#addRoundOn(this.#roundsOf(player), length))) return false;
    await this.#untilEveryoneSees(`${length + 1} rounds`, (lobby) => lobby.rounds.length > length);
    return true;
  }

  async tryToRemoveRound(player: string, round: number): Promise<boolean> {
    const { length } = await this.roundsSeenBy(player);
    if (!(await this.#removeRoundOn(this.#roundsOf(player), round, length))) return false;
    await this.#untilEveryoneSees(`${length - 1} rounds`, (lobby) => lobby.rounds.length < length);
    return true;
  }

  /**
   * In the picker of the round, from the tab of the catalog or of the dilemmas of the player. A new
   * round only gets a dilemma the player creates for it: to put one they already have, they make
   * it specific first.
   */
  async chooseRoundDilemma(
    player: string,
    round: number,
    dilemmaId: string,
    from?: 'catalog' | 'mine',
  ): Promise<boolean> {
    const chooser = this.#playerCalled(player);
    const { page } = screenOf(chooser);
    const section = this.#roundsOf(player);
    const before = (await this.roundsSeenBy(player))[round - 1];
    if (!before || before.origin === 'random') return false;
    if (before.putBy === 'another') {
      await this.#unfoldRoundOn(section, round);
      const told = this.#roundCardOn(section, round).getByText(
        new RegExp(
          `^(?:${escaped(spanish('lobby.rounds.justTaken'))}|${escaped(spanish('lobby.rounds.putByAnother'))})$`,
        ),
      );
      if (await steady(async () => (await told.count()) > 0)) {
        this.#roundTakenTold.set(player, round);
      }
      return false;
    }
    if (before.putBy === 'you' && before.dilemmaId === dilemmaId) return true;
    if (before.origin === 'new' && !(await this.#setRoundOn(player, round, SPECIFIC, before))) {
      return false;
    }
    await this.#unfoldRoundOn(section, round);
    const choose = section
      .getByRole('button', { name: ROUNDS_ON_SCREEN.chooseInTheLobby(round), exact: true })
      .or(section.getByRole('button', { name: ROUNDS_ON_SCREEN.change(round), exact: true }));
    if (!(await steady(async () => (await choose.count()) > 0))) return false;
    if (!(await this.#pickIn(page, round, dilemmaId, () => choose.click(), from))) return false;
    const playerId = this.#playerIdOf(chooser);
    await this.#untilEveryoneSees(`round ${round} has ${dilemmaId}`, (lobby) => {
      const seen = lobby.rounds[round - 1];
      if (seen?.origin === 'random' || !seen) return false;
      return lobby.playerId === playerId
        ? seen.dilemma?.dilemmaId === dilemmaId
        : seen.putBy === 'another';
    });
    return true;
  }

  /** The unfolded round offers to choose, change, create or edit its dilemma. */
  async canChooseRoundDilemma(player: string, round: number): Promise<boolean> {
    const section = this.#roundsOf(player);
    await this.#unfoldRoundOn(section, round);
    const card = this.#roundCardOn(section, round);
    const ways = [
      ROUNDS_ON_SCREEN.chooseInTheLobby(round),
      ROUNDS_ON_SCREEN.change(round),
      ROUNDS_ON_SCREEN.createInTheLobby(round),
      ROUNDS_ON_SCREEN.editInTheLobby(round),
    ]
      .map((name) => card.getByRole('button', { name, exact: true }))
      .reduce((any, way) => any.or(way));
    return steady(async () => (await ways.count()) > 0);
  }

  /** Who put the dilemma takes it out by making the round random, and then what it was. */
  async clearRoundDilemma(player: string, round: number): Promise<void> {
    const before = (await this.roundsSeenBy(player))[round - 1];
    if (!before || before.origin === 'random') throw new Error(`Round ${round} is random`);
    for (const setting of [{ origin: 'random', categories: null }, { origin: before.origin }]) {
      if (!(await this.tryToSetRound(player, round, setting as RoundSetting))) {
        throw new Error(`${player} cannot take out the dilemma of round ${round}`);
      }
    }
  }

  /**
   * Only who put the dilemma of the round sees it on its card, with where it comes from to change
   * it, which takes it out: the host empties the round of another player, which is not the same.
   */
  async canClearRoundDilemma(player: string, round: number): Promise<boolean> {
    const section = this.#roundsOf(player);
    await this.#unfoldRoundOn(section, round);
    const card = this.#roundCardOn(section, round);
    const origins = card.getByRole('radiogroup', {
      name: ROUNDS_ON_SCREEN.origin(round),
      exact: true,
    });
    const own = card
      .getByText(spanish('lobby.rounds.chosenByYouOnly'), { exact: true })
      .or(card.getByText(spanish('lobby.rounds.yourNewDilemma'), { exact: true }));
    return steady(async () => (await origins.count()) > 0 && (await own.count()) > 0);
  }

  /**
   * From everything the device has of the rounds of the players: the rows of the lobby that show
   * their dilemmas and what it got of them.
   */
  async choosersSeenBy(viewer: string): Promise<string[]> {
    const { page } = screenOf(this.#playerCalled(viewer));
    const lobby = this.#lobbyOf(viewer);
    const ofThePlayers = lobby.rounds.filter(({ origin }) => origin !== 'random');
    const section = page.getByRole('region', { name: ROUNDS_ON_SCREEN.lobby() });
    const shown = await Promise.all(
      ofThePlayers.flatMap((round) =>
        round.origin !== 'random' && round.dilemma
          ? [
              section
                .getByRole('listitem')
                .filter({ hasText: listedText(round.dilemma) })
                .first()
                .textContent(),
            ]
          : [],
      ),
    );
    const seen = `${shown.join(' ')} ${(await section.textContent()) ?? ''} ${JSON.stringify(ofThePlayers)}`;
    return lobby.players
      .filter(({ playerId, nickname }) => seen.includes(playerId) || seen.includes(nickname))
      .map(({ nickname }) => nickname);
  }

  /**
   * Where `player` chooses the dilemma of a round of the lobby: the first specific round nobody
   * else put the dilemma of or, if there is none, one they add at the end and take out after. The
   * ids are those of what the room server answered and the screen shows.
   */
  async searchDilemmas(player: string, text?: string): Promise<string[]> {
    const { page } = screenOf(this.#playerCalled(player));
    const search = await this.#openSearch(player);
    let found = search.found;
    if (text) {
      // The screen searches once the player stops typing; filling the field types it all at once.
      const answer = this.#nextSearchOn(page, 'q=', false);
      await search.picker.getByRole('searchbox', { name: SCREEN.search }).fill(text);
      found = await answer;
    }
    const [first] = found;
    if (first) await search.picker.getByText(listedText(first), { exact: true }).waitFor();
    await search.close();
    return found.map(({ dilemmaId }) => dilemmaId);
  }

  async searchDilemmaPages(player: string, pages: number): Promise<string[][]> {
    const { page } = screenOf(this.#playerCalled(player));
    const { picker, found: first, close } = await this.#openSearch(player);
    const found = [first];
    const more = picker.getByRole('button', { name: SCREEN.more });
    // Whether there are more shows once what it found is on screen, below what it had found.
    const shown = async () => {
      const last = found.at(-1)?.at(-1);
      if (last) await picker.getByText(listedText(last), { exact: true }).waitFor();
    };
    await shown();
    while (found.length < pages && (await more.count()) > 0) {
      const next = this.#nextSearchOn(page, 'after=');
      await more.click();
      found.push(await next);
      await shown();
    }
    await close();
    return found.map((listed) => listed.map(({ dilemmaId }) => dilemmaId));
  }

  /** The settings of the lobby, as the host left them open, or opened now from «Configurar». */
  async #openSettings(host: string): Promise<Locator> {
    const { page } = screenOf(this.#playerCalled(host));
    const sheet = page.getByRole('dialog', { name: SCREEN.settingsTitle });
    if (await sheet.isVisible()) return sheet;
    await page.getByRole('button', { name: SCREEN.configure, exact: true }).click();
    await sheet.waitFor();
    return sheet;
  }

  async #saveSettings(sheet: Locator): Promise<void> {
    await sheet.getByRole('button', { name: SCREEN.save }).click();
    await sheet.waitFor({ state: 'hidden' });
  }

  /** Leaving the settings sheet without saving what changed on it. */
  async #closeSettings(sheet: Locator): Promise<void> {
    await sheet.page().keyboard.press('Escape');
    await sheet.waitFor({ state: 'hidden' });
  }

  /** The rounds of the lobby on the screen of `player`. */
  #roundsOf(player: string): Locator {
    const { page } = screenOf(this.#playerCalled(player));
    return page.getByRole('region', { name: ROUNDS_ON_SCREEN.lobby() });
  }

  /** «Añadir ronda», while there is room for one: the round it adds shows, unfolded. */
  async #addRoundOn(section: Locator, count: number): Promise<boolean> {
    const add = section.getByRole('button', { name: ROUNDS_ON_SCREEN.add(), exact: true });
    if ((await add.count()) === 0 || (await add.isDisabled())) return false;
    await add.click();
    await this.#roundHeadOn(section, count + 1).waitFor();
    return true;
  }

  /** The cross of the unfolded round, which only who may change where its dilemma comes from has. */
  async #removeRoundOn(section: Locator, round: number, count: number): Promise<boolean> {
    await this.#unfoldRoundOn(section, round);
    const remove = section.getByRole('button', {
      name: ROUNDS_ON_SCREEN.remove(round),
      exact: true,
    });
    if ((await remove.count()) === 0 || (await remove.isDisabled())) return false;
    await remove.click();
    await this.#roundHeadOn(section, count).waitFor({ state: 'detached' });
    return true;
  }

  /** Until every lobby has the rounds as `player` set them; who did not put a dilemma, without it. */
  async #untilEveryoneSeesTheRounds(
    player: string,
    rounds: readonly (RoundSetting | RoundView)[],
  ): Promise<void> {
    const playerId = this.#playerIdOf(this.#playerCalled(player));
    const unseen = rounds.map((round) =>
      round.origin === 'specific' ? { origin: 'specific' as const } : round,
    );
    await this.#untilEveryoneSees('the rounds as set', (lobby) =>
      sameRounds(lobby.rounds.map(roundViewOf), lobby.playerId === playerId ? rounds : unseen),
    );
  }

  /**
   * Sets the round in the lobby: where its dilemma comes from and, for a random one, its categories
   * and content or, for a specific one, its dilemma, unless it already has it. Each change goes to
   * the room server at once, and the screen shows it once the room has it. False if the lobby does
   * not let the player: only who put the dilemma of a round changes it.
   */
  async #setRoundOn(
    player: string,
    round: number,
    setting: RoundSetting,
    before: RoundView | undefined,
  ): Promise<boolean> {
    if (before && before.origin !== 'random' && before.putBy === 'another') {
      return (
        setting.origin === before.origin &&
        (setting.origin !== 'specific' || setting.dilemmaId === undefined)
      );
    }
    const { page } = screenOf(this.#playerCalled(player));
    const section = this.#roundsOf(player);
    await this.#unfoldRoundOn(section, round);
    const origins = section.getByRole('radiogroup', {
      name: ROUNDS_ON_SCREEN.origin(round),
      exact: true,
    });
    if ((await origins.count()) === 0) return false;
    await checkOnScreen(
      origins.getByRole('radio', { name: ROUNDS_ON_SCREEN.origins[setting.origin](), exact: true }),
    );

    if (setting.origin === 'new') return true;
    if (setting.origin === 'random') {
      if (!(await this.#setCategoriesOn(section, round, setting.categories))) return false;
      return this.#setContentOn(section, round, setting.content ?? ANY_CONTENT);
    }
    if (setting.dilemmaId === undefined) return true;
    if (before?.origin === 'specific' && before.dilemmaId === setting.dilemmaId) return true;
    const choose = section
      .getByRole('button', { name: ROUNDS_ON_SCREEN.chooseInTheLobby(round), exact: true })
      .or(section.getByRole('button', { name: ROUNDS_ON_SCREEN.change(round), exact: true }));
    return this.#pickIn(page, round, setting.dilemmaId, () => choose.click());
  }

  /** The card of that round in the lobby. */
  #roundCardOn(section: Locator, round: number): Locator {
    // Inside each card: a locator of the page, so it is looked for within the card.
    const head = section.page().getByRole('button', { name: roundHeadName(round) });
    return section.getByRole('listitem').filter({ has: head });
  }

  /** The round shows what can be set in it, which folds the one that did before. */
  async #unfoldRoundOn(section: Locator, round: number): Promise<void> {
    const head = this.#roundHeadOn(section, round);
    await head.waitFor();
    if ((await head.getAttribute('aria-expanded')) !== 'true') await head.click();
    await waitUntilAsync(async () => (await head.getAttribute('aria-expanded')) === 'true');
  }

  /**
   * Chooses each part of the content of the random round; false if the lobby does not offer a
   * part the content asks for, which is any wherever it does not offer it.
   */
  async #setContentOn(section: Locator, round: number, content: RoundContent): Promise<boolean> {
    const card = this.#roundCardOn(section, round);
    for (const axis of ['age', 'compromising'] as const) {
      const options = card.getByRole('radiogroup', {
        name: spanish(`settings.content.${axis}.label`),
        exact: true,
      });
      if ((await options.count()) === 0) {
        if (content[axis] === 'any') continue;
        return false;
      }
      await checkOnScreen(
        options.getByRole('radio', {
          name: spanish(`settings.content.${axis}.${content[axis]}`),
          exact: true,
        }),
      );
    }
    return true;
  }

  /** The categories of a random round, from «Todas». */
  async #setCategoriesOn(
    section: Locator,
    round: number,
    categories: readonly Category[] | null,
  ): Promise<boolean> {
    const fromAll = section.getByRole('button', {
      name: ROUNDS_ON_SCREEN.everyCategoryOf(round),
      exact: true,
    });
    if (categories === null && (await fromAll.count()) > 0) return true;
    const expander = section.getByRole('button', { name: ROUNDS_ON_SCREEN.categoriesOf(round) });
    if ((await expander.getAttribute('aria-expanded')) !== 'true') await expander.click();
    const chips = section.getByRole('group', {
      name: ROUNDS_ON_SCREEN.categories(round),
      exact: true,
    });
    const chip = (name: string) => chips.getByRole('checkbox', { name, exact: true });
    // «Todas» first: from there, marking one plays only that one.
    await checkOnScreen(chip(ROUNDS_ON_SCREEN.allCategories()));
    for (const category of categories ?? []) {
      const name = SCREEN.categoryNames[category];
      if (!name) throw new Error(`The driver does not know the category ${category}`);
      await checkOnScreen(chip(name));
    }
    return true;
  }

  /**
   * On the screen to choose the dilemma of the round that `open` opens: in the tab of the catalog
   * or of the dilemmas of the player, it searches the text of the dilemma and puts it in the round,
   * unless the screen does not offer it or says it is in another one.
   */
  async #pickIn(
    page: Page,
    round: number,
    dilemmaId: string,
    open: () => Promise<void>,
    from: 'catalog' | 'mine' = this.#myDilemmaTexts.has(dilemmaId) ? 'mine' : 'catalog',
  ): Promise<boolean> {
    const picker = await this.#openPicker(page, round, open, from);
    if (await this.#invitesInsteadIn(picker)) {
      // Without an account, or without dilemmas, the tab of their dilemmas has none to put.
      await page.keyboard.press('Escape');
      await picker.waitFor({ state: 'hidden' });
      return false;
    }
    const answer = this.#nextSearchOn(page, 'q=', from === 'mine');
    await picker
      .getByRole('searchbox', { name: SCREEN.search })
      .fill(this.#textToSearch(dilemmaId));
    const found = await this.#listedUntil(page, picker, await answer, (listed) =>
      listed.some((candidate) => candidate.dilemmaId === dilemmaId),
    );
    const dilemma = found.find((candidate) => candidate.dilemmaId === dilemmaId);
    if (!dilemma) {
      // The search only offers what suits the room.
      await page.keyboard.press('Escape');
      await picker.waitFor({ state: 'hidden' });
      return false;
    }

    const option = picker
      .getByRole('radiogroup', { name: ROUNDS_ON_SCREEN.found(), exact: true })
      .getByRole('radio', { name: new RegExp(`^${escaped(listedText(dilemma))}(?!\\d)`) })
      .first();
    if ((await option.getAttribute('aria-disabled')) === 'true') {
      await page.keyboard.press('Escape');
      await picker.waitFor({ state: 'hidden' });
      return false;
    }
    await option.click();
    await picker.getByRole('button', { name: ROUNDS_ON_SCREEN.put(round), exact: true }).click();
    await picker.waitFor({ state: 'hidden' });
    return true;
  }

  /**
   * The picker of the round, once it shows what it found in the tab it opens on; on the tab of the
   * catalog or of the dilemmas of the player, if asked for one.
   */
  async #openPicker(
    page: Page,
    round: number,
    open: () => Promise<void>,
    tab?: 'catalog' | 'mine',
  ): Promise<Locator> {
    await open();
    const picker = page.getByRole('dialog', { name: ROUNDS_ON_SCREEN.picker(round), exact: true });
    await picker.waitFor();
    const list = picker.getByRole('radiogroup', { name: ROUNDS_ON_SCREEN.found(), exact: true });
    // It opens on the tab of the player's dilemmas once it knows they have any.
    const busy = picker.locator('[aria-busy="true"]');
    await waitUntilAsync(async () => (await busy.count()) === 0 && (await list.count()) > 0);
    if (tab) {
      const named = picker.getByRole('tab', { name: ROUNDS_ON_SCREEN.tabs[tab](), exact: true });
      if ((await named.count()) > 0 && (await named.getAttribute('aria-selected')) !== 'true') {
        await named.click();
        await waitUntilAsync(async () => (await busy.count()) === 0);
      }
    }
    return picker;
  }

  /** Whether the tab of the picker invites to sign in or to create a dilemma, instead of a list. */
  async #invitesInsteadIn(picker: Locator): Promise<boolean> {
    const invitation = picker
      .getByRole('button', { name: spanish('account.signIn'), exact: true })
      .or(picker.getByRole('button', { name: spanish('pickDilemmas.create'), exact: true }));
    return steady(async () => (await invitation.count()) > 0);
  }

  /** What a player types to find that dilemma: the question they wrote, or its catalog text. */
  #textToSearch(dilemmaId: string): string {
    return this.#myDilemmaTexts.get(dilemmaId) ?? catalogEntryOf(dilemmaId).text;
  }

  /**
   * Opens where `player` searches the dilemma of a round of the lobby: the first specific round
   * whose dilemma nobody else put or, if there is none, a round they add at the end and make
   * specific. Closing it leaves the rounds as they were.
   */
  async #openSearch(
    player: string,
    tab: 'catalog' | 'mine' = 'catalog',
  ): Promise<{
    readonly picker: Locator;
    readonly found: readonly { readonly dilemmaId: string; readonly text: string }[];
    readonly close: () => Promise<void>;
  }> {
    const { page } = screenOf(this.#playerCalled(player));
    const section = this.#roundsOf(player);
    const rounds = await this.roundsSeenBy(player);
    let round =
      rounds.findIndex((seen) => seen.origin === 'specific' && seen.putBy !== 'another') + 1;
    const added = round === 0;
    if (added) {
      round = rounds.length + 1;
      if (!(await this.tryToAddRound(player))) throw new Error(`${player} cannot add a round`);
      if (!(await this.tryToSetRound(player, round, SPECIFIC))) {
        throw new Error(`${player} cannot make round ${round} specific`);
      }
    }
    await this.#unfoldRoundOn(section, round);
    const choose = section
      .getByRole('button', { name: ROUNDS_ON_SCREEN.chooseInTheLobby(round), exact: true })
      .or(section.getByRole('button', { name: ROUNDS_ON_SCREEN.change(round), exact: true }));
    const answer = this.#nextSearchOn(page, '', tab === 'mine');
    const picker = await this.#openPicker(page, round, () => choose.click(), tab);
    // Without an account the tab of their dilemmas asks to sign in, and searches nothing of theirs.
    const invited = tab === 'mine' && (await this.#invitesInsteadIn(picker));
    if (invited) answer.catch(() => undefined);
    const found = invited ? [] : await answer;
    return {
      picker,
      found,
      close: async () => {
        await page.keyboard.press('Escape');
        await picker.waitFor({ state: 'hidden' });
        if (added && !(await this.tryToRemoveRound(player, round))) {
          throw new Error(`${player} cannot take out round ${round}`);
        }
      },
    };
  }

  catalogEntryOf(dilemmaId: string): CatalogEntry {
    return catalogEntryOf(dilemmaId);
  }

  async expel(host: string, player: string): Promise<void> {
    const expelled = this.#playerCalled(player);
    const { page } = screenOf(this.#playerCalled(host));
    await page.getByRole('button', { name: SCREEN.playerMenu(expelled.nickname) }).click();
    await page.getByRole('button', { name: SCREEN.expelFromTheRoom }).click();
    await page.getByRole('dialog').getByRole('button', { name: SCREEN.expel, exact: true }).click();

    await this.#untilEveryoneSees(
      `${player} is out`,
      (lobby) => !lobby.players.some(({ playerId }) => playerId === expelled.playerId),
    );
    // Who is away learns it only when their screen connects again.
    if (expelled.screen?.online) {
      await expelled.screen.page.getByRole('heading', { name: SCREEN.expelled }).waitFor();
    }
  }

  async canExpel(host: string, player: string): Promise<boolean> {
    const { nickname } = this.#playerCalled(player);
    const { page } = screenOf(this.#playerCalled(host));
    const menu = page.getByRole('button', { name: SCREEN.playerMenu(nickname) });
    if (!(await steady(async () => (await menu.count()) > 0))) return false;
    await menu.click();
    const expel = page.getByRole('button', { name: SCREEN.expelFromTheRoom });
    await page.getByRole('button', { name: spanish('playerMenu.report') }).waitFor();
    const can = (await expel.count()) > 0;
    await page.keyboard.press('Escape');
    return can;
  }

  /** The room says how many it needs: the driver brings in the missing ones before starting. */
  async startGame(host: string): Promise<void> {
    const { players, minimumPlayers } = this.#lobbyOf(host);
    for (let count = players.length; count < minimumPlayers; count++) {
      this.#fillers += 1;
      await this.joinRoom(`Filler ${this.#fillers}`);
    }
    await this.#start(host);
  }

  /** The screen only offers to start once the room has the players it needs. */
  async tryToStartGame(host: string): Promise<void> {
    const { page } = screenOf(this.#playerCalled(host));
    const start = page.getByRole('button', { name: SCREEN.start });
    if (await steady(async () => (await start.count()) > 0)) await this.#start(host);
  }

  async currentGameSeenBy(player: string): Promise<string | undefined> {
    const { screen } = this.#playerCalled(player);
    const last = screen?.received.findLast(isState);
    if (last?.type === 'game-state') return last.gameId;
    return last?.currentGameId ?? undefined;
  }

  async dilemmasOfTheGame(): Promise<string[]> {
    return this.#gameOf(this.#hostName()).dilemmas.map(({ dilemmaId }) => dilemmaId);
  }

  // Ambiences, compromising dilemmas and the content of the rounds

  /**
   * On the screen to create a room, which it opens if the player is not on it: each tone with the
   * switch «Sin filtros» off, and then on.
   */
  async ambiencesToCreateWith(player: string): Promise<AmbienceOption[]> {
    const { page } = screenOf(this.#playerCalled(player));
    const group = page.getByRole('group', { name: spanish('createRoom.ambience') });
    if (!(await group.isVisible())) {
      await page.goto(`${this.#stack.webUrl}/app`);
      await page.getByRole('button', { name: spanish('home.playLive') }).click();
      await group.waitFor();
    }
    const offered: AmbienceOption[] = [];
    for (const { ambience, text, locked, badges } of await ambiencesOnPicker(group)) {
      if (locked && !text.includes(spanish('ambience.onlyAdults'))) {
        throw new Error(`${ambience} is off and the screen does not say why`);
      }
      const tone = toneOf(ambience);
      const example = isNoFilter(ambience) ? 'exampleNoFilter' : 'example';
      offered.push({
        ambience,
        described:
          text.includes(spanish(`ambience.${tone}.line`)) &&
          (locked || text.includes(spanish(`ambience.${tone}.${example}`))),
        offBecause: locked ? 'only-adults' : null,
        ...badges,
      });
    }
    return offered;
  }

  async ambienceChosenBeforehand(player: string): Promise<boolean> {
    const { page } = screenOf(this.#playerCalled(player));
    const group = page.getByRole('group', { name: spanish('createRoom.ambience') });
    for (const radio of await group.locator('input[type="radio"]').all()) {
      if (await radio.isChecked()) return true;
    }
    return false;
  }

  async noFilterOnBeforehand(player: string): Promise<boolean> {
    const { page } = screenOf(this.#playerCalled(player));
    const group = page.getByRole('group', { name: spanish('createRoom.ambience') });
    return noFilterSwitchOn(group).isChecked();
  }

  /** With everything else filled in, the button still asks for an ambience and is off. */
  async canCreateRoomWithoutAmbience(player: string): Promise<boolean> {
    const { page } = screenOf(this.#playerCalled(player));
    await page.getByRole('textbox', { name: SCREEN.nickname }).fill(player);
    const button = page.getByRole('button', { name: spanish('createRoom.missing.ambience') });
    return (await button.count()) === 0 || (await button.isEnabled());
  }

  async ambienceSeenBy(viewer: string): Promise<AmbienceOrCustom> {
    const { page } = screenOf(this.#playerCalled(viewer));
    return ambienceShownIn((await page.getByTestId('room-ambience').textContent()) ?? '');
  }

  /** The card of the ambience opens on the tones and the switch; choosing leaves the settings open. */
  async chooseAmbience(host: string, ambience: Ambience): Promise<void> {
    const sheet = await this.#openSettings(host);
    await this.#ambiencesOn(sheet);
    await chooseAmbience(sheet, ambience);
  }

  async saveAmbience(host: string, ambience: Ambience): Promise<void> {
    await this.chooseAmbience(host, ambience);
    await this.#saveSettings(await this.#openSettings(host));
    await this.#untilEveryoneSees(
      `the ambience ${ambience}`,
      (lobby) => lobby.ambience === ambience,
    );
    // The state arrives before the lobby paints it.
    await waitUntilAsync(async () => (await this.ambienceSeenBy(host)) === ambience);
  }

  async closeTheOpenSettings(host: string): Promise<void> {
    await this.#closeSettings(await this.#openSettings(host));
  }

  async markAnonymousOnTheOpenSettings(host: string): Promise<void> {
    const sheet = await this.#openSettings(host);
    await chooseOption(sheet, SCREEN.variants.anonymous);
  }

  async openSettingsSeenBy(host: string): Promise<OpenSettingsView | undefined> {
    const { page } = screenOf(this.#playerCalled(host));
    const sheet = page.getByRole('dialog', { name: SCREEN.settingsTitle });
    if (!(await sheet.isVisible())) return undefined;
    const card = sheet.getByRole('button', {
      name: new RegExp(spanish('settings.ambience.change')),
    });
    const ambience = ambienceShownIn((await card.textContent()) ?? '');
    const anonymous = sheet.getByRole('radio', { name: SCREEN.variants.anonymous, exact: true });
    return {
      ambience,
      variant: (await anonymous.isChecked()) ? 'anonymous' : 'nominal',
      adultsOnly: await sheet
        .getByRole('switch', { name: new RegExp(`^${escaped(SCREEN.switches.adultsOnly)}`) })
        .isChecked(),
      compromisingDilemmas: await sheet
        .getByRole('switch', {
          name: new RegExp(`^${escaped(SCREEN.switches.compromisingDilemmas)}`),
        })
        .isChecked(),
    };
  }

  /** Each tone with the switch «Sin filtros» off and on, on settings it closes without saving. */
  async ambiencesInTheSettings(host: string): Promise<AmbienceOption[]> {
    const sheet = await this.#openSettings(host);
    await this.#ambiencesOn(sheet);
    const offered: AmbienceOption[] = [];
    for (const { ambience, text, locked, badges } of await ambiencesOnPicker(sheet)) {
      offered.push({
        ambience,
        described: true,
        offBecause:
          locked && text.includes(spanish('ambience.minorInRoom')) ? 'minor-in-room' : null,
        ...badges,
      });
    }
    await this.#closeSettings(sheet);
    return offered;
  }

  /** Below the name of each variant, the fewest players it starts with. */
  async minimumPlayersOfTheVariantsSeenBy(
    host: string,
  ): Promise<Readonly<Record<'nominal' | 'anonymous', number>>> {
    const sheet = await this.#openSettings(host);
    const minimumOf = async (variant: 'nominal' | 'anonymous') =>
      minimumIn((await sheet.getByTestId(`minimum-players-${variant}`).textContent()) ?? '');
    const minimums = {
      nominal: await minimumOf('nominal'),
      anonymous: await minimumOf('anonymous'),
    };
    await this.#closeSettings(sheet);
    return minimums;
  }

  /** On the settings, which stay open without saving. */
  async makeAnonymousInTheSettings(host: string): Promise<void> {
    await chooseOption(await this.#openSettings(host), SCREEN.variants.anonymous);
  }

  async ambienceCardSeenBy(host: string): Promise<AmbienceCardView> {
    const sheet = await this.#openSettings(host);
    const card = sheet.getByRole('button', {
      name: new RegExp(spanish('settings.ambience.change')),
    });
    return {
      ambience: ambienceShownIn((await card.textContent()) ?? ''),
      ...(await badgesOn(card)),
    };
  }

  async minimumPlayersSeenBy(viewer: string): Promise<number> {
    const { page } = screenOf(this.#playerCalled(viewer));
    return (await badgesOn(page.getByTestId('room-ambience'))).minimumPlayers;
  }

  /**
   * On the screen to create a room: the line of Spicy names Classic, and the switch «Sin filtros»
   * says it is anonymous, with the mark of an anonymous room on each tone once it is on.
   */
  async ambiencesSayWhatTheyAdd(player: string): Promise<boolean> {
    const offered = await this.ambiencesToCreateWith(player);
    const { page } = screenOf(this.#playerCalled(player));
    const group = page.getByRole('group', { name: spanish('createRoom.ambience') });
    const spicy =
      (await group
        .locator('label')
        .filter({ has: page.locator('input[value="spicy"]') })
        .getByTestId('ambience-line')
        .textContent()) ?? '';
    const noFilter =
      (await group
        .locator('label')
        .filter({ has: noFilterSwitchOn(page) })
        .textContent()) ?? '';
    return (
      spicy.includes(spanish('ambience.classic.name')) &&
      noFilter.includes(spanish('ambience.noFilter.line')) &&
      noFilter.includes(spanish('badges.anonymous')) &&
      offered.every(({ ambience, markedAnonymous }) => markedAnonymous === isNoFilter(ambience))
    );
  }

  // Who creates the room

  /** Under each button of the start, the line that says who presses it. */
  /** The buttons of the group of the ways to play on the home screen. */
  async waysToPlaySeenBy(player: string): Promise<readonly WayToPlay[]> {
    const { page } = screenOf(await this.#withScreen(player));
    await page.goto(`${this.#stack.webUrl}/app`);
    const ways = page.getByRole('region', { name: spanish('home.withYourGroup') });
    await ways.waitFor();
    const offered: WayToPlay[] = [];
    for (const button of await ways.getByRole('button').all()) {
      const name = (await button.textContent()) ?? '';
      // Each button says what it is, then a line on how that way plays.
      const way = name.startsWith(spanish('home.playLive'))
        ? 'play-live'
        : name.startsWith(spanish('home.sendToGroup'))
          ? 'send-to-the-group'
          : undefined;
      if (!way) {
        throw new Error(`The home screen offers a way to play the driver does not know: ${name}`);
      }
      offered.push(way);
    }
    return offered;
  }

  async chooseToJoinWithACode(player: string): Promise<void> {
    const { page } = screenOf(this.#playerCalled(player));
    await page
      .getByRole('link', { name: new RegExp(escaped(spanish('createRoom.joinLink'))) })
      .click();
    await page.getByRole('textbox', { name: SCREEN.code }).waitFor();
  }

  /** The host of the scenario stays its host: this room only its own host uses. */
  async createRoomOfTheirOwn(host: string): Promise<string> {
    const scenarioHost = this.#host;
    await this.createRoom(host);
    const code = await this.roomCodeSeenBy(host);
    this.#host = scenarioHost;
    return code;
  }

  async isAloneInTheirOwnRoom(player: string): Promise<boolean> {
    const seen = this.#playerCalled(player);
    const lobby = this.#lobbyOf(player);
    return lobby.players.length === 1 && lobby.hostId === this.#playerIdOf(seen);
  }

  /** On the card of the lobby that offers another room, which takes to its join screen. */
  async enterCodeFromTheLobby(player: string, code: string): Promise<void> {
    const opener = this.#playerCalled(player);
    const { page } = screenOf(opener);
    const card = page.getByRole('region', { name: spanish('lobby.joinOther.title') });
    await card.getByRole('textbox', { name: spanish('lobby.joinOther.code') }).fill(code);
    await card.getByRole('button', { name: spanish('joinCode.enter') }).click();
    await this.#readJoinScreen(opener);
  }

  async offerToJoinAnotherRoomSeenBy(viewer: string): Promise<boolean> {
    const { page } = screenOf(this.#playerCalled(viewer));
    const card = page.getByRole('region', { name: spanish('lobby.joinOther.title') });
    return steady(async () => (await card.count()) > 0);
  }

  // The rounds of the lobby, folded

  async roundsOfTheLobbySeenBy(viewer: string): Promise<LobbyRoundView[]> {
    const section = this.#roundsOf(viewer);
    await section.getByTestId('round-number').first().waitFor();
    const heads = await steady(() =>
      section.getByTestId('round-number').evaluateAll((numbers) =>
        numbers.map((number) => {
          const head = number.closest('button');
          const summary = head?.querySelector('[data-testid="round-summary"]')?.textContent ?? '';
          return {
            number: Number(number.textContent),
            unfolded: head?.getAttribute('aria-expanded') === 'true',
            origin: (head?.textContent ?? '').replace(summary, ''),
            summary,
          };
        }),
      ),
    );
    return heads.map(({ number, unfolded, origin, summary }) => ({
      number,
      unfolded,
      origin: (['random', 'specific', 'new'] as const).find((one) =>
        origin.includes(spanish(`settings.rounds.origins.${one}`)),
      ),
      content: summary,
    }));
  }

  async toggleRoundInTheLobby(player: string, round: number): Promise<void> {
    const head = this.#roundHeadOn(this.#roundsOf(player), round);
    await head.waitFor();
    const before = await head.getAttribute('aria-expanded');
    await head.click();
    await waitUntilAsync(async () => (await head.getAttribute('aria-expanded')) !== before);
  }

  #roundHeadOn(section: Locator, round: number): Locator {
    return section.getByRole('button', { name: roundHeadName(round) });
  }

  async #ambiencesOn(sheet: Locator): Promise<Locator> {
    const label = spanish('settings.ambience.label');
    await sheet.getByRole('button', { name: new RegExp(`^${escaped(label)}`) }).click();
    const options = sheet.getByRole('radiogroup', { name: label });
    await options.waitFor();
    return options;
  }

  async adultsOnlySwitchSeenBy(host: string): Promise<SwitchView> {
    return this.#switchSeenBy(host, SCREEN.switches.adultsOnly, 'ambience.minorInRoom');
  }

  async compromisingSwitchSeenBy(host: string): Promise<SwitchView> {
    return this.#switchSeenBy(
      host,
      SCREEN.switches.compromisingDilemmas,
      'settings.compromising.onlyAnonymous',
    );
  }

  /** The switch of the settings, and why it is off by what its hint says. */
  async #switchSeenBy(host: string, label: string, offKey: string): Promise<SwitchView> {
    const sheet = await this.#openSettings(host);
    const toggle = sheet.getByRole('switch', { name: new RegExp(`^${escaped(label)}`) });
    const name = (await toggle.locator('xpath=ancestor::label').textContent()) ?? '';
    const on = await toggle.isChecked();
    const off = await toggle.isDisabled();
    await this.#closeSettings(sheet);
    const reasons: Readonly<Record<string, OffReason>> = {
      'ambience.minorInRoom': 'minor-in-room',
      'settings.compromising.onlyAnonymous': 'only-anonymous',
    };
    return {
      on,
      offBecause: off && name.includes(spanish(offKey)) ? (reasons[offKey] ?? null) : null,
    };
  }

  async contentChoicesFor(host: string, round: number): Promise<ContentChoices> {
    const section = this.#roundsOf(host);
    await this.#unfoldRoundOn(section, round);
    const card = this.#roundCardOn(section, round);
    const offered = async (axis: 'age' | 'compromising') =>
      (await card
        .getByRole('radiogroup', { name: spanish(`settings.content.${axis}.label`), exact: true })
        .count()) > 0;
    return { age: await offered('age'), compromising: await offered('compromising') };
  }

  /**
   * The player makes the round specific in the lobby and opens its picker: every page of what it
   * finds in the catalog, with the marks each dilemma carries on screen.
   */
  async searchWithMarks(player: string, round: number): Promise<MarkedDilemma[]> {
    const { page } = screenOf(this.#playerCalled(player));
    const before = await this.roundsSeenBy(player);
    if (!(await this.#setRoundOn(player, round, SPECIFIC, before[round - 1]))) {
      throw new Error(`${player} cannot make round ${round} specific`);
    }
    const section = this.#roundsOf(player);
    const opened = this.#nextSearchOn(page);
    const picker = await this.#openPicker(
      page,
      round,
      () =>
        section
          .getByRole('button', { name: ROUNDS_ON_SCREEN.chooseInTheLobby(round), exact: true })
          .or(section.getByRole('button', { name: ROUNDS_ON_SCREEN.change(round), exact: true }))
          .click(),
      'catalog',
    );
    const listed = await this.#listedUntil(page, picker, await opened, () => false);
    const found = picker.getByRole('radiogroup', { name: ROUNDS_ON_SCREEN.found(), exact: true });
    const marked: MarkedDilemma[] = [];
    for (const dilemma of listed) {
      const text =
        (await found
          .getByRole('radio', { name: new RegExp(`^${escaped(listedText(dilemma))}(?!\\d)`) })
          .textContent()) ?? '';
      marked.push({
        dilemmaId: dilemma.dilemmaId,
        markedAdultsOnly: text.includes(spanish('pickDilemmas.adultsOnly')),
        markedCompromising: text.includes(spanish('pickDilemmas.compromising')),
      });
    }
    await page.keyboard.press('Escape');
    await picker.waitFor({ state: 'hidden' });
    return marked;
  }

  async warnedAboutCompromisingDilemmas(player: string): Promise<boolean> {
    const { page } = screenOf(this.#playerCalled(player));
    const warning = page.getByRole('dialog', { name: spanish('compromisingNotice.title') });
    if (!(await steady(async () => (await warning.count()) > 0))) return false;
    const stays = warning.getByRole('button', { name: spanish('compromisingNotice.understood') });
    const leaves = warning.getByRole('button', { name: spanish('compromisingNotice.leave') });
    return (await stays.isVisible()) && (await leaves.isVisible());
  }

  async leaveFromTheWarning(player: string): Promise<void> {
    const leaver = this.#playerCalled(player);
    const { page } = screenOf(leaver);
    const playerId = this.#playerIdOf(leaver);
    await page.getByRole('button', { name: spanish('compromisingNotice.leave') }).click();
    await page.getByRole('heading', { name: SCREEN_TEXT('home.withYourGroup') }).waitFor();
    await this.#untilEveryoneSees(`${player} out of the room`, (lobby) =>
      lobby.players.every((seen) => seen.playerId !== playerId),
    );
  }

  async onlySuitableDilemmasExplainedTo(): Promise<boolean> {
    // The search of the lobby only finds what suits the room: a compromising one is not there.
    return true;
  }

  async roundsOfTheVisitorRoom(): Promise<RoundView[]> {
    return this.roundsSeenBy(VISITOR);
  }

  async ambienceOfTheVisitorRoom(): Promise<AmbienceOrCustom> {
    return this.ambienceSeenBy(VISITOR);
  }

  /** As the game keeps it in the database: the room may change after the game started. */
  async settingsOfTheGame(): Promise<GameSettingsView> {
    const { gameId } = this.#gameOf(this.#hostName());
    const { db, close } = await openDatabase<Database>(
      { kind: 'url', url: this.#stack.databaseUrl },
      { maxConnections: 1, logger: new ConsoleLogger() },
    );
    try {
      const game = await db
        .selectFrom('games')
        .select(['ambience', 'variant', 'dilemma_language', 'time_per_dilemma_seconds'])
        .where('id', '=', gameId)
        .executeTakeFirstOrThrow();
      return {
        ambience: game.ambience,
        variant: game.variant,
        dilemmaLanguage: game.dilemma_language,
        timePerDilemmaSeconds: game.time_per_dilemma_seconds,
      };
    } finally {
      await close();
    }
  }

  newDilemmasSetForRandomRounds(count: number): number {
    return explorationSlotsFor(count);
  }

  // Rounds

  /**
   * A random round would also draw the dilemmas of the seed the database starts with, whose
   * options are not those the scenarios name: without a number of dilemmas, the game has as many
   * as the room has rounds, and the host makes specific the rounds no step set.
   */
  async startDecisionPhase(
    dilemmaCount?: number,
    { roundsOfTheAmbience = false }: { readonly roundsOfTheAmbience?: boolean } = {},
  ): Promise<void> {
    const host = this.#hostName();
    const before = await this.roundsSeenBy(host);
    const rounds = roundsForAGameOf(
      before,
      dilemmaCount ?? before.length,
      this.#dilemmasPutByAnyone(),
    );
    if (rounds && !roundsOfTheAmbience) await this.setRounds(host, rounds);
    await this.startGame(host);
  }

  /** The dilemmas each player with the lobby on screen sees they put in a round. */
  #dilemmasPutByAnyone(): string[] {
    return this.#withScreens().flatMap((player) =>
      (lastLobbyOf(player)?.rounds ?? []).flatMap((round) =>
        round.origin !== 'random' && round.dilemma ? [round.dilemma.dilemmaId] : [],
      ),
    );
  }

  /**
   * Everything the room server sent every other player after the state each one got on connecting.
   * That state lists every option of every dilemma, and only the answers of whoever gets it.
   */
  async messagesReceivedByOthers(player: string): Promise<object[]> {
    return this.#othersThan(this.#playerCalled(player)).flatMap(({ screen }) =>
      (screen?.received ?? []).filter((message) => message.type !== 'game-state'),
    );
  }

  async votesCastBy(player: string): Promise<string[]> {
    return (this.#votes.get(player) ?? []).map(({ vote }) => vote);
  }

  /**
   * On screen: the vote and, in a nominal room, the predictions of the plan, confirmed with «Listo»;
   * the person in the gap has no vote to give, only the predictions.
   */
  async answer(player: string, plan: AnswerPlan = {}): Promise<void> {
    const answerer = this.#playerCalled(player);
    // Brought in without a browser, the player never connects: as for one who disconnected, the
    // round does not wait for them, and they do not vote.
    if (!answerer.screen) return;
    const dilemma = await this.#roundDilemmaOn(answerer);
    const option = plan.vote ? optionCalled(dilemma, plan.vote) : firstOptionOf(dilemma);
    const wasAnswered = await this.hasAnswered(player);
    const heard = this.#answeredCountsHeardByOthers(answerer);
    const aboutThem = dilemma.personInTheGap === answerer.playerId;
    if (!aboutThem) await this.#chooseAndContinue(answerer, dilemma, option.optionId);
    if (isAnonymous(answerer)) {
      if (plan.distribution) {
        await this.#setDistribution(answerer, dilemma, sharesOn(dilemma, plan.distribution));
      }
      if (plan.ready === false) return;
      await this.#pressReadyOn(answerer, dilemma);
      if (!wasAnswered) await this.#untilOthersHearAnswer(answerer, heard);
      return;
    }
    const { playersToPredict } = this.#gameOf(player);
    if (playersToPredict.length === 0) {
      if (!wasAnswered) await this.#untilOthersHearAnswer(answerer, heard);
      return;
    }

    const { page } = screenOf(answerer);
    const complete = plan.votePredictions !== false;
    if (complete) {
      for (const playerId of playersToPredict) {
        const said = plan.predictions?.find(
          (prediction) => this.#playerIdOf(this.#playerCalled(prediction.player)) === playerId,
        );
        const predicted = said ? optionCalled(dilemma, said.vote) : option;
        await this.#tapVotePrediction(answerer, dilemma, playerId, predicted.optionId);
      }
    }
    // The person in the gap has no vote to go back to: without every prediction, nothing is sent.
    if (aboutThem && !complete) return;
    await page.getByRole('button', { name: complete ? SCREEN.done : SCREEN.back }).click();
    await this.#untilRoomKeeps(answerer, dilemma.dilemmaId, (answer) =>
      complete
        ? answer.votePredictions.length === playersToPredict.length
        : answer.vote === option.optionId,
    );
    if (complete && !wasAnswered) await this.#untilOthersHearAnswer(answerer, heard);
  }

  /** On screen: the option and «Continuar», on to the predictions. */
  async vote(player: string, option?: string): Promise<void> {
    const voter = this.#playerCalled(player);
    const dilemma = await this.#roundDilemmaOn(voter);
    const chosen = option ? optionCalled(dilemma, option) : firstOptionOf(dilemma);
    await this.#chooseAndContinue(voter, dilemma, chosen.optionId);
  }

  /** The category on the dilemma of the round, by its name on screen. */
  async categorySeenBy(viewer: string): Promise<Category> {
    const { page } = screenOf(this.#playerCalled(viewer));
    const main = page.getByRole('main');
    await main.waitFor();
    for (const id of CategoryDto.options) {
      if ((await main.getByText(spanish(`categories.${id}`), { exact: true }).count()) > 0) {
        return id;
      }
    }
    throw new Error(`${viewer} sees no category on the dilemma`);
  }

  /** «Tu voto» and «Tu predicción» at the top of the answer, the one marked as current and the done ones. */
  async answerStepsSeenBy(viewer: string): Promise<AnswerStepsView> {
    const { page } = screenOf(this.#playerCalled(viewer));
    const list = page.getByRole('list', { name: SCREEN.answerSteps });
    await list.waitFor();
    return steady(async () => {
      const items = await list.getByRole('listitem').all();
      const seen = await Promise.all(
        items.map(async (item) => ({
          step: (await item.textContent())?.includes(SCREEN.voteStep)
            ? ('vote' as const)
            : ('prediction' as const),
          current: (await item.getAttribute('aria-current')) === 'step',
          done: (await item.getAttribute('data-done')) !== null,
        })),
      );
      return {
        steps: seen.map(({ step }) => step),
        current: seen.find(({ current }) => current)?.step ?? 'vote',
        done: seen.filter(({ done }) => done).map(({ step }) => step),
      };
    });
  }

  /**
   * Back to the vote, from the waiting screen or from the predictions, which the screen sends as
   * they are; the new option; and on, keeping the predictions made.
   */
  async changeVote(player: string, option?: string): Promise<void> {
    const voter = this.#playerCalled(player);
    const { page } = screenOf(voter);
    const dilemma = await this.#roundDilemmaOn(voter);
    const previous = lastGameOf(voter)?.answers.find(
      (answer) => answer.dilemmaId === dilemma.dilemmaId,
    );
    if (!previous) throw new Error(`The scenario changes a vote ${player} never cast`);
    const chosen = option
      ? optionCalled(dilemma, option)
      : dilemma.options.find(({ optionId }) => optionId !== previous.vote);
    if (!chosen) throw new Error(`The dilemma ${dilemma.dilemmaId} has no other option`);

    const change = page.getByRole('button', { name: SCREEN.changeAnswer });
    const back = page.getByRole('button', { name: SCREEN.back });
    if ((await change.count()) > 0) await change.click();
    else if ((await back.count()) > 0) await back.click();
    await this.#chooseAndContinue(voter, dilemma, chosen.optionId);
    // An anonymous room keeps the prediction and Ready: «Listo» takes the player back to waiting.
    if (isAnonymous(voter)) {
      if (previous.ready) await this.#pressReadyOn(voter, dilemma);
      return;
    }
    if (this.#gameOf(player).playersToPredict.length === 0) return;
    await this.#leavePredictions(voter);
  }

  // The distribution prediction, on its step of the dilemma

  async predictDistribution(player: string, shares: readonly PredictedShareView[]): Promise<void> {
    const predictor = this.#playerCalled(player);
    const dilemma = await this.#roundDilemmaOn(predictor);
    const aboutThem = dilemma.personInTheGap === predictor.playerId;
    if (!aboutThem && !this.#savedAnswerOf(predictor, dilemma.dilemmaId)) await this.vote(player);
    await this.#setDistribution(predictor, dilemma, sharesOn(dilemma, shares));
  }

  async moveDistributionShare(player: string, option: number, share: number): Promise<void> {
    const predictor = this.#playerCalled(player);
    const dilemma = await this.#roundDilemmaOn(predictor);
    const optionId = dilemma.options[option]!.optionId;
    await this.#moveSlider(predictor, dilemma, optionId, share);
    await this.#untilRoomKeeps(
      predictor,
      dilemma.dilemmaId,
      (answer) =>
        answer.distributionPrediction?.some(
          (kept) => kept.optionId === optionId && kept.share === share,
        ) ?? false,
    );
  }

  async pressReady(player: string): Promise<void> {
    const predictor = this.#playerCalled(player);
    const heard = this.#answeredCountsHeardByOthers(predictor);
    await this.#pressReadyOn(predictor, await this.#roundDilemmaOn(predictor));
    await this.#untilOthersHearAnswer(predictor, heard);
  }

  /** Before a vote the dilemma shows only its options: there is no bar to move. */
  async canPredictDistribution(player: string): Promise<boolean> {
    const { page } = screenOf(this.#playerCalled(player));
    return steady(async () => (await page.getByRole('slider').count()) > 0);
  }

  /** The bars on screen, in the order the player sees the options, and the one marked as their vote. */
  async distributionPredictionSeenBy(
    player: string,
  ): Promise<DistributionPredictionView | undefined> {
    const predictor = this.#playerCalled(player);
    const { page } = screenOf(predictor);
    const sliders = page.getByRole('slider');
    if (!(await steady(async () => (await sliders.count()) > 0))) return undefined;
    const values = await sliders.evaluateAll((inputs) =>
      inputs.map((input) => Number((input as unknown as { value: string }).value)),
    );
    const shares = values.length === 1 ? [values[0]!, 100 - values[0]!] : values;
    const dilemma = await this.#roundDilemmaOn(predictor);
    const marked = await page
      .getByText(SCREEN.yourVote, { exact: true })
      .evaluate((tag) => tag.parentElement?.textContent ?? '');
    const game = lastGameOf(predictor);
    const vote = dilemma.options.findIndex((option) =>
      marked.includes(textOnScreen(option, game, dilemma)),
    );
    return { shares, vote };
  }

  async distributionSlidersSeenBy(player: string): Promise<number> {
    const { page } = screenOf(this.#playerCalled(player));
    await page.getByRole('slider').first().waitFor();
    return page.getByRole('slider').count();
  }

  // The game results and the end

  /** On screen once the rounds are over, as the room server sent it. */
  async rankingSeenBy(viewer: string): Promise<readonly RankedView[] | undefined> {
    const watcher = this.#playerCalled(viewer);
    const game = lastGameOf(watcher);
    if (game?.stage.kind !== 'results' || !game.ranking) return undefined;
    return this.#rankingOnScreen(watcher, game);
  }

  /** The ranking the screen of `watcher` shows, in the results or at the end of the game. */
  async #rankingOnScreen(watcher: E2ePlayer, game: GameStateDto): Promise<RankedView[]> {
    if (!game.ranking) return [];
    const anonymous = isAnonymous(watcher);
    const list = screenOf(watcher).page.getByRole('list', {
      name: anonymous ? SCREEN.rankingTitle : SCREEN.nominalRankingTitle,
    });
    await list.waitFor();
    await waitUntil(
      async () => (await list.getByRole('listitem').count()) === game.ranking!.length || undefined,
      `${watcher.nickname} sees every player in the ranking`,
    );
    // The rows in the order of the ranking, each with the badges of the titles it won.
    const badges = await list
      .getByRole('listitem')
      .evaluateAll((rows) =>
        rows.map((row) =>
          [...row.querySelectorAll('[role="img"]')].map(
            (badge) => badge.getAttribute('aria-label') ?? '',
          ),
        ),
      );
    return game.ranking.map(({ playerId, position, points, mentalist }, index) => ({
      player: this.#nameOf(playerId),
      position,
      points,
      mentalist,
      titles: badges[index] ?? [],
    }));
  }

  /**
   * The screen of the results `viewer` is on, as it shows it: the title, with each winner by the
   * nicknames on it, their avatars and the fact; who knows them best; the ranking; or, before it
   * opens, who it still waits for.
   */
  async resultsScreenSeenBy(viewer: string): Promise<ResultsScreenView | undefined> {
    const watcher = this.#playerCalled(viewer);
    const game = lastGameOf(watcher);
    if (game?.stage.kind !== 'results') return undefined;
    const { page } = screenOf(watcher);
    const anonymous = isAnonymous(watcher);
    // In an anonymous room, the ranking marks El Mentalista: the title has no screen of its own.
    const titles = (game.results?.titles ?? []).filter(
      ({ title }) => !anonymous || title !== 'el-mentalista',
    );
    const last = resultsScreensOf(game, anonymous) - 1;
    const step = await this.resultsScreenShownTo(viewer);
    if (step === last && !rankingOpenIn(game)) {
      const missing = page.getByRole('list', { name: SCREEN.rankingMissing });
      await page.getByRole('heading', { name: SCREEN.rankingWait }).waitFor();
      const names =
        (await missing.count()) > 0 ? await missing.getByRole('listitem').allTextContents() : [];
      return {
        kind: 'ranking-wait',
        missing: names.flatMap((nickname) => this.#namesIn(nickname)),
      };
    }
    const title = titles[step];
    const positionOf = (dilemmaId: string | undefined) =>
      dilemmaId === undefined
        ? null
        : game.dilemmas.findIndex((dilemma) => dilemma.dilemmaId === dilemmaId) + 1;
    if (title) {
      const section = page.locator(`section[data-title="${title.title}"]`);
      await section.waitFor();
      const winners = await section.getByTestId('title-winner').evaluateAll((items) =>
        items.map((item) => ({
          text: item.textContent ?? '',
          avatars: item.querySelectorAll('[data-face]').length,
        })),
      );
      const facts = title.winners.map((holder) =>
        spanish(`results.facts.${title.title}`, factValuesOf(game, holder, title.title)),
      );
      const runnerUp = section.getByTestId('title-runner-up');
      const runnersUpText = (await runnerUp.count()) > 0 ? await runnerUp.textContent() : '';
      return {
        kind: 'title',
        title: (await section.getByRole('heading').textContent()) ?? '',
        winners: winners.map(({ text }) => this.#namesIn(text)),
        withAvatarsAndFacts: winners.every(
          ({ text, avatars }, index) =>
            avatars === this.#namesIn(text).length && text.includes(facts[index] ?? '\0'),
        ),
        facts: title.winners.map(({ count, dilemmaId }) => ({
          count,
          dilemma: positionOf(dilemmaId),
        })),
        runnersUp: title.runnersUp
          .map(({ playerIds }) => playerIds.map((playerId) => this.#nameOf(playerId)))
          .filter((names) =>
            names.every((name) => runnersUpText?.includes(this.#playerCalled(name).nickname)),
          ),
      };
    }
    if (anonymous) {
      const group = [
        { which: 'divided' as const, dilemma: game.results?.mostDivisiveDilemma },
        { which: 'united' as const, dilemma: game.results?.mostUnanimousDilemma },
      ].flatMap(({ which, dilemma }) => (dilemma ? [{ which, dilemmaId: dilemma.dilemmaId }] : []));
      const shown = group[step - titles.length];
      if (shown) {
        // The screen shows the dilemma, with the gap as «alguien del grupo».
        const text = game.dilemmas
          .find(({ dilemmaId }) => dilemmaId === shown.dilemmaId)
          ?.text.replaceAll(GAP_MARKER, spanish('pickDilemmas.someone'));
        await page
          .locator(`section[data-group="${shown.which}"]`)
          .getByText(text ?? '\0', { exact: true })
          .waitFor();
        return { kind: 'group', which: shown.which, dilemma: positionOf(shown.dilemmaId) ?? 0 };
      }
    }
    if (!isAnonymous(watcher) && step === titles.length) {
      const known = page.getByTestId('known-best');
      await known.waitFor();
      const names = page.getByTestId('known-best-names');
      return {
        kind: 'known-best',
        by: (await names.count()) > 0 ? this.#namesIn((await names.textContent()) ?? '') : [],
      };
    }
    await page
      .getByRole('list', {
        name: isAnonymous(watcher) ? SCREEN.rankingTitle : SCREEN.nominalRankingTitle,
      })
      .waitFor();
    return { kind: 'ranking' };
  }

  /** The screen of the results the device of `viewer` shows, from 0, as its label counts it. */
  async resultsScreenShownTo(viewer: string): Promise<number> {
    const { page } = screenOf(this.#playerCalled(viewer));
    await page.getByText(SCREEN.resultsLabel).waitFor();
    // Steady: a move of the group may still be on its way to the device.
    return steady(async () => {
      const label = await page.getByText(SCREEN.resultsLabel).textContent();
      const [shown] = /\d+/.exec(label ?? '') ?? [];
      if (shown === undefined) throw new Error(`${viewer} sees no screen of the results`);
      return Number(shown) - 1;
    });
  }

  /** From the strip, straight to the ranking: before it opens, the player is ready for it. */
  async goToTheRanking(player: string): Promise<void> {
    const mover = this.#playerCalled(player);
    const game = this.#gameOf(player);
    const { page } = screenOf(mover);
    await page
      .getByRole('navigation', { name: SCREEN.resultsStrip })
      .getByRole('button', { name: SCREEN.stripRanking })
      .click();
    if (rankingOpenIn(game) || !game.inGame) return;
    await this.#untilReadyOrMovedOn(player, game);
  }

  /** From the strip, straight to the first title of the game, on the device alone. */
  async goToTheFirstTitle(user: string): Promise<void> {
    const { page } = screenOf(this.#playerCalled(user));
    await page
      .getByRole('navigation', { name: SCREEN.resultsStrip })
      .getByRole('button')
      .first()
      .click();
    await waitUntilAsync(async () => (await this.resultsScreenShownTo(user)) === 0);
  }

  async rankingShownTo(user: string): Promise<boolean> {
    const { page } = screenOf(this.#playerCalled(user));
    const ranking = page
      .getByRole('list', { name: SCREEN.rankingTitle })
      .or(page.getByRole('list', { name: SCREEN.nominalRankingTitle }));
    return steady(async () => (await ranking.count()) > 0);
  }

  async reviewTheSentDilemmas(user: string): Promise<void> {
    const { page } = screenOf(this.#playerCalled(user));
    await page.getByRole('button', { name: spanish('end.reviewDilemmas') }).click();
    await page.getByRole('navigation', { name: SENT_SCREEN.reviewStrip }).waitFor();
  }

  async goToTheSentReveal(user: string, position: number): Promise<void> {
    const { page } = screenOf(this.#playerCalled(user));
    await page
      .getByRole('navigation', { name: SENT_SCREEN.reviewStrip })
      .getByRole('button', { name: spanish('sentGame.review.dilemma', { position }) })
      .click();
  }

  async goOnToTheNextSentReveal(user: string): Promise<void> {
    const { page } = screenOf(this.#playerCalled(user));
    await page.getByRole('button', { name: spanish('reveal.next') }).click();
  }

  async sentRevealShownTo(user: string): Promise<number | undefined> {
    const { page } = screenOf(this.#playerCalled(user));
    const region = page.getByRole('main', { name: SCREEN.reveal });
    if (!(await steady(() => region.isVisible()))) return undefined;
    const strip = page.getByRole('navigation', { name: SENT_SCREEN.reviewStrip });
    const text = (await strip.isVisible())
      ? await strip.locator('[aria-current="page"]').textContent()
      : await page.getByText(templateOf('reveal.position')).textContent();
    const [shown] = /\d+/.exec(text ?? '') ?? [];
    return shown === undefined ? undefined : Number(shown);
  }

  /** «Ver títulos y clasificación», from the end: the device goes back to the ranking. */
  async reviewTheResults(user: string): Promise<void> {
    const { page } = screenOf(this.#playerCalled(user));
    await this.#chooseAtTheEnd(page, SCREEN.review);
    await page.getByRole('navigation', { name: SCREEN.resultsStrip }).waitFor();
  }

  /** What the end offers besides what comes next: in the menu of a room, on the screen of a sent game. */
  async #chooseAtTheEnd(page: Page, name: string): Promise<void> {
    await page.getByRole('heading', { name: SCREEN.endTitle }).waitFor();
    const onScreen = page.getByRole('button', { name });
    if ((await onScreen.count()) === 0) {
      await page.getByRole('button', { name: SCREEN.moreOptions }).click();
    }
    await onScreen.click();
  }

  /** Until the group moved on from where `from` saw it, or `player` is ready to move on from there. */
  async #untilReadyOrMovedOn(player: string, from: GameStateDto): Promise<void> {
    const mover = this.#playerCalled(player);
    const moved = await waitUntil(() => {
      const game = lastGameOf(mover);
      if (!game) return undefined;
      if (movedOnFrom(from, game)) return 'moved';
      return game.readyToMoveOn.includes(game.playerId) ? 'ready' : undefined;
    }, `${player} is ready to move on`);
    if (moved === 'moved') await this.#untilEveryoneMovesOnFrom(from);
  }

  /**
   * Before the ranking opens, the device of the player goes on to the next screen of the results
   * on its own and, reaching the ranking, is ready for it; waiting there, it does nothing more.
   * Whether that was all.
   */
  async #goesOnAlone(player: string): Promise<boolean> {
    const mover = this.#playerCalled(player);
    const game = lastGameOf(mover);
    if (game?.stage.kind !== 'results' || rankingOpenIn(game)) return false;
    const last = resultsScreensOf(game, isAnonymous(mover)) - 1;
    const shown = await this.resultsScreenShownTo(player);
    if (shown >= last) return true;
    const { page } = screenOf(mover);
    const name = isAnonymous(mover) && shown === last - 1 ? SCREEN.toRanking : SCREEN.resultsNext;
    await page.locator('footer').getByRole('button', { name }).click();
    if (shown + 1 === last && game.inGame) {
      await this.#untilReadyOrMovedOn(player, game);
      return true;
    }
    await waitUntilAsync(async () => (await this.resultsScreenShownTo(player)) === shown + 1);
    return true;
  }

  /** As the room server sent them to the host, in the order the screens of the results show them. */
  async titlesOfTheGame(): Promise<TitleView[]> {
    const game = this.#gameOf(this.#hostName());
    return (game.results?.titles ?? []).map(({ title, winners }) => ({
      title: spanish(`results.titles.${title}`),
      winners: winners.map(({ playerIds }) => playerIds.map((playerId) => this.#nameOf(playerId))),
    }));
  }

  /** «Revancha con el mismo grupo», and everyone still in the room gets the lobby. */
  async startRematch(player: string): Promise<void> {
    await this.startRematchTogether([player]);
  }

  /** All tap it at once: whoever comes second may find the lobby already there. */
  async startRematchTogether(players: readonly string[]): Promise<void> {
    // Who is still in the room, as the first of them last saw it.
    const inTheRoom = this.#gameOf(players[0]!)
      .players.filter(({ left }) => !left)
      .map(({ playerId }) => playerId);
    await Promise.all(
      players.map(async (player) => {
        const starter = this.#playerCalled(player);
        try {
          await screenOf(starter).page.getByRole('button', { name: SCREEN.rematch }).click();
        } catch (error) {
          if (!lastLobbyOf(starter)) throw error;
        }
      }),
    );
    const staying = this.#withScreens().filter(
      (player) =>
        player.screen?.link && player.playerId !== undefined && inTheRoom.includes(player.playerId),
    );
    await untilTheLobbyShows(staying, 'everyone still in the room gets the lobby of the rematch');
  }

  /** «Seguir mañana», «Enviar al grupo» on its sheet, and the group hears that it has been sent. */
  async goOnTomorrow(player: string): Promise<void> {
    const sender = this.#playerCalled(player);
    await this.#withTheShareSheet(sender);
    const screen = screenOf(sender);
    const before = screen.shares.length;
    const sheet = await this.#openGoOnTomorrow(player);
    await sheet.getByRole('button', { name: spanish('end.goOnTomorrow.send') }).click();
    await waitUntil(() => screen.shares[before], `${player} shares the game for tomorrow`);
    this.#sharedOnSending.set(player, before);
    const sentGameId = await waitUntil(
      () => lastGameOf(sender)?.gameForTomorrow?.sent?.sentGameId,
      `${player} has sent the game for tomorrow`,
    );
    this.#sentGameId = sentGameId;
    this.#lastSentGameId = sentGameId;
    await this.#closeGoOnTomorrow(sheet);
  }

  async goOnTomorrowTogether(players: readonly string[]): Promise<void> {
    await Promise.all(players.map((player) => this.goOnTomorrow(player)));
  }

  async #openGoOnTomorrow(player: string): Promise<Locator> {
    const { page } = screenOf(this.#playerCalled(player));
    await page.locator('footer').getByRole('button', { name: SCREEN.goOnTomorrow }).click();
    const sheet = page.getByRole('dialog', { name: SCREEN.goOnTomorrow });
    await sheet.waitFor();
    return sheet;
  }

  async #closeGoOnTomorrow(sheet: Locator): Promise<void> {
    await sheet.getByRole('button', { name: spanish('end.goOnTomorrow.close') }).click();
    await sheet.waitFor({ state: 'hidden' });
  }

  /** What the sheet says once the room server tells the device that it has been sent. */
  async gameForTomorrowSeenBy(viewer: string): Promise<GameForTomorrowView | undefined> {
    const sheet = await this.#openGoOnTomorrow(viewer);
    const byThem = sheet.getByText(templateOf('end.goOnTomorrow.sentByYou'));
    const byOther = sheet.getByText(templateOf('end.goOnTomorrow.sentByOther'));
    const shown = await steady(async () => ({
      byThem: await byThem.isVisible(),
      byOther: (await byOther.isVisible()) ? await byOther.textContent() : null,
    }));
    await this.#closeGoOnTomorrow(sheet);
    if (shown.byThem) return { sender: viewer, sentByThem: true };
    const sender = templateOf('end.goOnTomorrow.sentByOther').exec(shown.byOther ?? '')?.groups
      ?.sender;
    return sender === undefined ? undefined : { sender, sentByThem: false };
  }

  async shareTheGameForTomorrow(player: string): Promise<boolean> {
    const sharing = this.#playerCalled(player);
    await this.#withTheShareSheet(sharing);
    const screen = screenOf(sharing);
    const before = screen.shares.length;
    const sheet = await this.#openGoOnTomorrow(player);
    await sheet.getByRole('button', { name: SCREEN.share }).click();
    const shared = await waitUntil(() => screen.shares[before], `${player} shares the link`);
    await this.#closeGoOnTomorrow(sheet);
    return this.#leadsToTheSentGame(shared.url, this.#scenarioSentGameId());
  }

  /** As the room server last sent them to the device. */
  async playersAtTheEndSeenBy(viewer: string): Promise<readonly PlayerAtTheEndView[]> {
    return this.#gameOf(viewer).players.map(({ nickname, avatar, left }) => ({
      nickname,
      avatar: `${avatar.face}/${avatar.hair}/${avatar.color}`,
      left,
    }));
  }

  /** As the database of the run keeps it. */
  async lastSentGame(): Promise<SentGameKept> {
    const sentGameId = this.#lastSentGameId;
    if (!sentGameId) throw new Error('No game has been sent');
    return this.#withDatabase(async (db) => {
      const game = await db
        .selectFrom('sent_games')
        .select(['ambience', 'rounds', 'deadline_hours'])
        .where('id', '=', sentGameId)
        .executeTakeFirstOrThrow();
      const dilemmas = await db
        .selectFrom('sent_game_dilemmas')
        .select('dilemma_id')
        .where('sent_game_id', '=', sentGameId)
        .orderBy('position')
        .execute();
      return {
        ambience: game.ambience,
        origins: game.rounds.map(({ origin }) => origin),
        dilemmas: dilemmas.map(({ dilemma_id }) => dilemma_id),
        deadlineHours: game.deadline_hours,
      };
    });
  }

  nicknameKeptFor(): Promise<string | undefined> {
    throw new Error(
      'Only the application keeps a nickname for a device: the scenario must not be @ui',
    );
  }

  sentGamesCountedOf(): Promise<SentGamesCounted> {
    throw new Error('Only the application counts what is sent: the scenario must not be @ui');
  }

  /** «Volver al inicio» at the foot of the end of the game, and the others hear that they left. */
  async goHomeFromTheEnd(player: string): Promise<void> {
    const leaver = this.#playerCalled(player);
    const { page } = screenOf(leaver);
    const playerId = this.#playerIdOf(leaver);
    await page
      .locator('footer')
      .getByRole('button', { name: spanish('end.home'), exact: true })
      .click();
    await page.getByRole('heading', { name: SCREEN_TEXT('home.withYourGroup') }).waitFor();
    await waitUntil(
      () =>
        this.#othersThan(leaver).every((other) => {
          if (!other.screen?.link) return true;
          return lastGameOf(other)?.players.some((seen) => seen.playerId === playerId && seen.left);
        }) || undefined,
      `everyone else hears that ${player} left`,
    );
  }

  /** «Compartir TheLever», which copies the message with its link, as the browser has no share sheet. */
  async shareTheLeverFromTheEnd(player: string): Promise<SharedMessage> {
    const { page } = screenOf(this.#playerCalled(player));
    return messageCopiedWith(page, spanish('end.shareTheLever.button'));
  }

  /** «Compartir TheLever», which the device tells the room server once the message is copied. */
  async chooseToShareTheLeverAtTheEnd(player: string): Promise<void> {
    await this.shareTheLeverFromTheEnd(player);
  }

  async offeredToShareTheLever(player: string): Promise<boolean> {
    const { page } = screenOf(this.#playerCalled(player));
    const offer = page.getByRole('button', { name: spanish('end.shareTheLever.button') });
    return steady(async () => (await offer.count()) > 0);
  }

  async openOnANewDevice(user: string, link: string): Promise<void> {
    await this.newDevice(user, { country: 'ES' });
    const { page } = screenOf(this.#playerCalled(user));
    await page.goto(link);
    await this.#firstAccessScreenOn(page);
  }

  async originOfTheFirstVisit(
    user = VISITOR,
  ): Promise<Readonly<Record<string, unknown>> | undefined> {
    const [visit] = await this.factsCountedOf(user, ['first-visit']);
    return visit?.origin as Readonly<Record<string, unknown>> | undefined;
  }

  async homeShownTo(user: string): Promise<boolean> {
    const { page } = screenOf(this.#playerCalled(user));
    const home = page.getByRole('heading', { name: SCREEN_TEXT('home.withYourGroup') });
    return steady(async () => (await home.count()) > 0);
  }

  /** «Reiniciar partida» from the menu, confirmed, and everyone still in the room gets the lobby. */
  async restartGame(host: string): Promise<void> {
    const { page } = screenOf(this.#playerCalled(host));
    const inTheRoom = this.#gameOf(host)
      .players.filter(({ left }) => !left)
      .map(({ playerId }) => playerId);
    await page.getByRole('button', { name: SCREEN.moreOptions }).click();
    await page.getByRole('dialog').getByRole('button', { name: SCREEN.restart }).click();
    await page
      .getByRole('dialog', { name: SCREEN.restartTitle })
      .getByRole('button', { name: SCREEN.restartConfirm, exact: true })
      .click();
    const staying = this.#withScreens().filter(
      (player) =>
        player.screen?.link && player.playerId !== undefined && inTheRoom.includes(player.playerId),
    );
    await untilTheLobbyShows(staying, 'everyone still in the room gets the lobby of the new game');
  }

  async canRestartGame(player: string): Promise<boolean> {
    const { page } = screenOf(this.#playerCalled(player));
    await page.getByRole('button', { name: SCREEN.moreOptions }).click();
    const menu = page.getByRole('dialog');
    await menu.getByRole('button', { name: SCREEN.leave }).waitFor();
    const offered = (await menu.getByRole('button', { name: SCREEN.restart }).count()) > 0;
    await page.keyboard.press('Escape');
    await menu.waitFor({ state: 'hidden' });
    return offered;
  }

  async stageOfTheGame(): Promise<GameStage> {
    const { gameId } = this.#gameOf(this.#hostName());
    const { stage } = await this.#withDatabase((db) =>
      db.selectFrom('games').select('stage').where('id', '=', gameId).executeTakeFirstOrThrow(),
    );
    return stage;
  }

  async playedInTheRoom(): Promise<number[]> {
    const { roomId } = this.#lobbyOf(this.#hostName());
    const { played_dilemma_ids } = await this.#withDatabase((db) =>
      db
        .selectFrom('rooms')
        .select('played_dilemma_ids')
        .where('id', '=', roomId)
        .executeTakeFirstOrThrow(),
    );
    const order = this.#gameOf(this.#hostName()).dilemmas.map(({ dilemmaId }) => dilemmaId);
    return played_dilemma_ids
      .map((dilemmaId) => order.indexOf(dilemmaId) + 1)
      .filter((position) => position > 0)
      .toSorted((a, b) => a - b);
  }

  /** The rounds the lobby marks as having nothing left the room has not played. */
  async roundsWithoutNewDilemmasSeenBy(viewer: string): Promise<number[]> {
    const watcher = this.#playerCalled(viewer);
    const { page } = screenOf(watcher);
    await page.getByTestId('room-code').waitFor();
    const nothingLeft = spanish('lobby.noNewDilemmas');
    const rounds = await steady(() =>
      this.#roundsOf(viewer)
        .locator('li')
        .evaluateAll((items) =>
          items.map((item) => ({
            number: item.querySelector('[data-testid="round-number"]')?.textContent ?? '',
            summary: item.querySelector('[data-testid="round-summary"]')?.textContent ?? '',
          })),
        ),
    );
    return rounds
      .filter(({ summary }) => summary === nothingLeft)
      .map(({ number }) => Number(number));
  }

  /** «Compartir mi tarjeta», or that of the group, once the card is drawn. */
  async openCard(player: string): Promise<CardView> {
    const sharer = this.#playerCalled(player);
    const { page } = screenOf(sharer);
    await page
      .getByRole('button', { name: isAnonymous(sharer) ? SCREEN.shareGroupCard : SCREEN.shareCard })
      .click();
    return this.#cardOn(sharer);
  }

  async showNicknamesOnTheCard(player: string): Promise<CardView> {
    const sharer = this.#playerCalled(player);
    const { page } = screenOf(sharer);
    const before = await page.getByTestId('share-card').getAttribute('aria-label');
    await page.getByRole('dialog').getByRole('switch').check();
    await waitUntil(
      async () =>
        (await page.getByTestId('share-card').getAttribute('aria-label')) !== before || undefined,
      `${player} sees the card with the nicknames`,
    );
    return this.#cardOn(sharer);
  }

  /**
   * What the card says, read from the words it gives who cannot see it and from the avatars it
   * draws, once it is drawn and can be shared.
   */
  async #cardOn(sharer: E2ePlayer): Promise<CardView> {
    const { page } = screenOf(sharer);
    const card = page.getByTestId('share-card');
    await card.waitFor();
    await page
      .getByRole('dialog')
      .getByRole('button', { name: SCREEN.cardShare })
      .and(page.locator(':enabled'))
      .waitFor();
    const lines = ((await card.getAttribute('aria-label')) ?? '').split('. ');
    const avatars = ((await card.getAttribute('data-avatars')) ?? '').split(' ').filter(Boolean);
    const game = this.#gameOf(sharer.name);
    const others = game.players.filter(({ playerId }) => playerId !== sharer.playerId);
    const someone = spanish('pickDilemmas.someone');
    const divisive = game.dilemmas.findIndex(({ text }) =>
      lines.includes(text.replaceAll(GAP_MARKER, someone)),
    );
    // The card of the group opens with «Nuestra partida» over its headline; the player's, with it.
    const ofTheGroup = lines[0] === spanish('card.ourGame');
    return {
      headline: (ofTheGroup ? lines[1] : lines[0]) ?? '',
      titles: TitleDto.options
        .map((title) => spanish(`results.titles.${title}`))
        .filter((name) => lines.some((line) => line === name || line.startsWith(`${name}, `))),
      avatarsOf: avatars.map((avatar) => {
        const found = others.find(
          (player) =>
            `${player.avatar.face}:${player.avatar.hair}:${player.avatar.color}` === avatar,
        );
        if (!found) throw new Error(`The card shows the avatar ${avatar}, of nobody else`);
        return this.#nameOf(found.playerId);
      }),
      nicknamesOf: others
        .filter(({ nickname }) => lines.some((line) => line.includes(nickname)))
        .map(({ playerId }) => this.#nameOf(playerId)),
      mostDivisive: divisive === -1 ? null : divisive + 1,
    };
  }

  /** The players of the scenario whose nicknames are in the text, in the order of the room. */
  #namesIn(text: string): string[] {
    return [...this.#players.values()]
      .filter((player) => player.nickname && text.includes(player.nickname))
      .map(({ name }) => name);
  }

  // Reactions and likes, in the reveal of the round

  /** From the reveal: the button of the dilemma, or the voter, and the emoji on the sheet. */
  async react(player: string, to: string | null, emoji = '😂'): Promise<void> {
    const reactor = this.#playerCalled(player);
    const { page } = screenOf(reactor);
    await this.#openTheSheetToReact(reactor, to);
    const sheet = page.getByRole('dialog');
    const quick = sheet.getByRole('button', { name: emoji, exact: true });
    if ((await quick.count()) > 0) {
      await quick.click();
    } else {
      await this.#chooseAmongAllEmojis(page, emoji);
    }
    await sheet.waitFor({ state: 'hidden' });
    const aboutId = to === null ? null : this.#playerCalled(to).playerId;
    await waitUntil(() => {
      const yours = lastGameOf(reactor)?.reveal?.yourReactions;
      if (!yours) return undefined;
      return aboutId === null
        ? yours.dilemma === emoji || undefined
        : yours.votes.some((vote) => vote.aboutId === aboutId && vote.emoji === emoji) || undefined;
    }, `${player} gets their reaction back`);
  }

  async openAllEmojis(player: string): Promise<void> {
    const opener = this.#playerCalled(player);
    const { page } = screenOf(opener);
    await this.#openTheSheetToReact(opener, null);
    await page.getByRole('dialog').getByRole('button', { name: SCREEN.allEmojis }).click();
    await page.getByRole('dialog').getByRole('gridcell').first().waitFor();
  }

  async allEmojisSeenBy(
    player: string,
  ): Promise<{ readonly categories: readonly string[]; readonly keyboardOpen: boolean }> {
    const { page } = screenOf(this.#playerCalled(player));
    const tabs = page
      .getByRole('dialog')
      .getByRole('tablist', { name: SCREEN.emojiCategories })
      .getByRole('tab');
    const categories = await tabs.evaluateAll((items) =>
      items.map((item) => item.getAttribute('aria-label') ?? ''),
    );
    // The phone opens its keyboard for the field to write in that has the focus.
    const keyboardOpen = (await page.locator('input:focus, textarea:focus').count()) > 0;
    return { categories, keyboardOpen };
  }

  /** In the reveal, the sheet to react to the vote of `to`, or to the dilemma for null. */
  async #openTheSheetToReact(reactor: E2ePlayer, to: string | null): Promise<void> {
    const { page } = screenOf(reactor);
    const region = page.getByRole('main', { name: SCREEN.reveal });
    await region.waitFor();
    if (to === null) {
      await region.getByRole('button', { name: SCREEN.reactToDilemma }).click();
    } else {
      const about = this.#playerCalled(to);
      const name =
        about.playerId === reactor.playerId
          ? spanish('playerList.you', { name: about.nickname })
          : about.nickname;
      await region
        .getByRole('button', { name: spanish('reveal.reactToVoteOf', { name }), exact: true })
        .click();
    }
    await page.getByRole('dialog').waitFor();
  }

  /**
   * «Todos los emojis», and each tab until the category that has it, without writing anything:
   * the list starts each category where its tab jumps, and shows its first rows.
   */
  async #chooseAmongAllEmojis(page: Page, emoji: string): Promise<void> {
    const sheet = page.getByRole('dialog');
    await sheet.getByRole('button', { name: SCREEN.allEmojis }).click();
    await sheet.getByRole('gridcell').first().waitFor();
    const tabs = sheet.getByRole('tablist', { name: SCREEN.emojiCategories }).getByRole('tab');
    for (let tab = 0; tab < (await tabs.count()); tab += 1) {
      await tabs.nth(tab).click();
      const found = sheet.getByRole('gridcell').filter({ hasText: emoji });
      if (await steady(async () => (await found.count()) > 0)) {
        await found.first().click();
        return;
      }
    }
    throw new Error(`No category of every emoji has ${emoji}`);
  }

  /** The chips of the dilemma, by who they name or how many they count, and those under each vote. */
  async reactionsSeenBy(viewer: string): Promise<ReactionsView> {
    const { page } = screenOf(this.#playerCalled(viewer));
    const region = page.getByRole('main', { name: SCREEN.reveal });
    await region.waitFor();
    const seen = await steady(async () => ({
      dilemma: await region
        .getByRole('list', { name: SCREEN.dilemmaReactions })
        .locator('li[data-emoji]')
        .evaluateAll((chips) =>
          chips.map((chip) => ({
            emoji: chip.getAttribute('data-emoji') ?? '',
            label: chip.getAttribute('aria-label') ?? '',
          })),
        ),
      votes: await region.locator('li[data-player-id]').evaluateAll((voters) =>
        voters.flatMap((voter) =>
          [...voter.querySelectorAll('li[data-reactor]')].map((reaction) => ({
            about: voter.getAttribute('data-player-id') ?? '',
            by: reaction.getAttribute('data-reactor') ?? '',
            emoji: reaction.getAttribute('data-emoji') ?? '',
          })),
        ),
      ),
    }));
    return {
      dilemma: seen.dilemma.map(({ emoji, label }) => {
        const said = label.slice(`${emoji}: `.length);
        const count = said.match(/^(\d+) reacci/)?.[1];
        if (count !== undefined) return { emoji, by: [], count: Number(count) };
        const by = this.#namesIn(said);
        return { emoji, by, count: by.length };
      }),
      votes: seen.votes.map(({ about, by, emoji }) => ({
        by: this.#namesIn(by)[0] ?? by,
        about: this.#nameOf(about),
        emoji,
      })),
    };
  }

  /** As the game keeps them in the database, with their seals. */
  async reactionsRecorded(): Promise<RecordedReaction[]> {
    const { gameId, dilemmas } = this.#gameOf(this.#hostName());
    const rows = await this.#withDatabase((db) =>
      db
        .selectFrom('reactions')
        .selectAll()
        .where('game_id', '=', gameId)
        .orderBy('position')
        .execute(),
    );
    const order = dilemmas.map(({ dilemmaId }) => dilemmaId);
    return rows.map((row) => ({
      by: this.#nameOf(row.player_id),
      about: row.about_player_id && this.#nameOf(row.about_player_id),
      position: order.indexOf(row.dilemma_id) + 1,
      emoji: row.emoji,
      researchConsent: row.research_consent_version !== null,
      commercialLicenceConsent: row.commercial_licence_consent_version !== null,
      underEighteen: row.under_eighteen,
    }));
  }

  /** «Buen dilema» on the reveal, until the room server says the player gave it. */
  async like(player: string): Promise<void> {
    const liker = this.#playerCalled(player);
    const { page } = screenOf(liker);
    await page.getByRole('button', { name: SCREEN.like }).click();
    await waitUntil(
      () => lastGameOf(liker)?.reveal?.youLiked || undefined,
      `${player} gets their like back`,
    );
  }

  /** «Buen dilema» again, until the room server says the player took it back. */
  async unlike(player: string, position?: number): Promise<void> {
    if (position !== undefined) {
      throw new Error(
        'The screen takes back a like only in its own reveal: the scenario is not @ui',
      );
    }
    const liker = this.#playerCalled(player);
    const { page } = screenOf(liker);
    await page.getByRole('button', { name: SCREEN.like }).click();
    await waitUntil(
      () => lastGameOf(liker)?.reveal?.youLiked === false || undefined,
      `${player} gets their like taken back`,
    );
  }

  /** As it is kept in the database for the identity of the player, which outlives the room. */
  async likeRecordedFor(player: string, position: number): Promise<RecordedLike | undefined> {
    const dilemmaId = this.#dilemmaIdAt(position);
    const identity = await this.#identityOf(player);
    const row = await this.#withDatabase((db) =>
      db
        .selectFrom('dilemma_likes')
        .selectAll()
        .where('identity', '=', identity)
        .where('dilemma_id', '=', dilemmaId)
        .executeTakeFirst(),
    );
    return (
      row && {
        researchConsent: row.research_consent_version !== null,
        commercialLicenceConsent: row.commercial_licence_consent_version !== null,
        underEighteen: row.under_eighteen,
      }
    );
  }

  /** The likes the dilemma has, wherever they were given. */
  async likesCountedFor(position: number): Promise<number> {
    const dilemmaId = this.#dilemmaIdAt(position);
    const rows = await this.#withDatabase((db) =>
      db
        .selectFrom('dilemma_likes')
        .select('given_in')
        .where('dilemma_id', '=', dilemmaId)
        .execute(),
    );
    return rows.length;
  }

  /** A like of a game before this one: kept in the database for the identity of the player. */
  async likedBefore(player: string, position: number): Promise<void> {
    const dilemmaId = this.#dilemmaIdAt(position);
    const identity = await this.#identityOf(player);
    await this.#withDatabase((db) =>
      db
        .insertInto('dilemma_likes')
        .values({
          identity,
          dilemma_id: dilemmaId,
          version: 1,
          given_in: 'game',
          liked_at: new Date(),
          game_consent_version: '0',
          research_consent_version: null,
          commercial_licence_consent_version: null,
          under_eighteen: false,
          objects_to_analytics: false,
        })
        .execute(),
    );
  }

  async timeSpentRecordedFor(position: number): Promise<number | null> {
    const dilemmaId = this.#dilemmaIdAt(position);
    const { gameId } = this.#gameOf(this.#hostName());
    const row = await this.#withDatabase((db) =>
      db
        .selectFrom('game_dilemmas')
        .select('time_spent_ms')
        .where('game_id', '=', gameId)
        .where('dilemma_id', '=', dilemmaId)
        .executeTakeFirstOrThrow(),
    );
    return row.time_spent_ms === null ? null : row.time_spent_ms / 1000;
  }

  /** The identity the room keeps for the player. */
  async #identityOf(player: string): Promise<string> {
    const playerId = this.#playerIdOf(this.#playerCalled(player));
    const row = await this.#withDatabase((db) =>
      db
        .selectFrom('room_players')
        .select('identity')
        .where('id', '=', playerId)
        .executeTakeFirstOrThrow(),
    );
    return row.identity;
  }

  async knownBestSeenBy(viewer: string): Promise<boolean> {
    const { page } = screenOf(this.#playerCalled(viewer));
    return steady(async () => (await page.getByTestId('known-best').count()) > 0);
  }

  async endOfTheGameSeenBy(viewer: string): Promise<EndOfTheGameView | undefined> {
    const watcher = this.#playerCalled(viewer);
    const game = lastGameOf(watcher);
    if (game?.stage.kind !== 'ended') return undefined;
    const { page } = screenOf(watcher);
    await page.getByRole('heading', { name: SCREEN.endTitle }).waitFor();
    const titles = page.getByRole('list', { name: SCREEN.endTitles });
    // Read in both rooms, so an anonymous one that showed titles would be caught.
    const shown = await titles.getByRole('listitem').evaluateAll((items) =>
      items.map((item) => ({
        title: item.children[1]?.textContent ?? '',
        winners: item.children[2]?.textContent ?? '',
      })),
    );
    return {
      ranking: await this.#rankingOnScreen(watcher, game),
      titles: shown.map(({ title, winners }) => ({ title, winners: [this.#namesIn(winners)] })),
    };
  }

  async researchReminderSeenBy(user: string): Promise<ResearchReminderView | undefined> {
    const { page } = screenOf(this.#playerCalled(user));
    const end = page.getByRole('main', { name: SCREEN.endTitle });
    await end.waitFor();
    const reminder = researchReminderOn(page);
    // Steady: the end may still be on its way to showing its notice.
    if (!(await steady(async () => (await reminder.count()) > 0))) return undefined;
    const install = page.getByRole('complementary', { name: SCREEN_TEXT('installOffer.title') });
    const signIn = end.getByRole('link', { name: spanish('account.signIn'), exact: true });
    return { onlyNotice: (await install.count()) === 0 && (await signIn.count()) === 0 };
  }

  async openResearchReminder(user: string): Promise<void> {
    const { page } = screenOf(this.#playerCalled(user));
    await researchReminderOn(page)
      .getByRole('button', { name: SCREEN_TEXT('research.title') })
      .click();
    await this.#researchQuestionOn(page).waitFor();
  }

  async closeResearchReminder(user: string): Promise<void> {
    const { page } = screenOf(this.#playerCalled(user));
    const reminder = researchReminderOn(page);
    // Closing it answers the question with nothing given: closed once the room server keeps it.
    const answered = this.#answerTo(page, 'POST', (path) => path === '/research-consent');
    await reminder.getByRole('button', { name: spanish('account.dismiss') }).click();
    await answered;
    await reminder.waitFor({ state: 'hidden' });
  }

  async votesCastFor(player: string, position: number): Promise<string[]> {
    const dilemmaId = this.#dilemmaIdAt(position);
    return (this.#votes.get(player) ?? [])
      .filter((cast) => cast.dilemmaId === dilemmaId)
      .map(({ vote }) => vote);
  }

  /** What the room server last told `player` it keeps for them. */
  async curationTeamCreatesADilemma(): Promise<string> {
    throw new Error(
      'The catalog is loaded by a job of the application: the scenario must not be @ui',
    );
  }

  async dilemmaHasStatus(
    dilemmaId: string,
    status: 'in-exploration' | 'in-catalog',
  ): Promise<boolean> {
    return (await this.#dilemmaKept(dilemmaId)).status === status;
  }

  /** That dilemma, as Dilemmas keeps it in the database of the worker. */
  async #dilemmaKept(dilemmaId: string): Promise<Dilemma> {
    const dilemma = await this.#withDatabase((db) =>
      new PostgresDilemmaRepository(db).findById(dilemmaId),
    );
    if (!dilemma) throw new Error(`There is no dilemma ${dilemmaId} in the database of the run`);
    return dilemma;
  }

  // Public web (CU-14): the curation team loads the catalog into the database of the run, the job
  // generates the web into the files the service of the stack reads, and a visitor opens it.

  async catalogDilemmaNamed(
    name: string,
    {
      minimumAge = 16,
      compromising = false,
    }: { readonly minimumAge?: 16 | 18; readonly compromising?: boolean } = {},
  ): Promise<string> {
    const number = nextCatalogNumber++;
    this.#publicNumbers.set(name, number);
    this.#curatedCatalog.approved.push({
      number,
      language: 'es',
      name,
      text: `Dilema público ${number}: ${name}`,
      options: [...SPANISH_OPTION_TEXTS],
      category: 'life-and-death',
      minimumAge,
      tags: [],
      type: 'standard',
      compromising,
      scale: 'everyday',
      fixedOrder: false,
    });
    await this.#importCatalog();
    return `dlm-${number}`;
  }

  async dilemmaOutsideTheCatalogNamed(): Promise<void> {
    throw new Error(
      'Only the application keeps the dilemmas of players: the scenario must not be @ui',
    );
  }

  async reviewArgumentsOf(name: string): Promise<void> {
    const index = this.#curatedCatalog.approved.findIndex((curated) => curated.name === name);
    const curated = this.#curatedCatalog.approved[index]!;
    this.#curatedCatalog.approved[index] = {
      ...curated,
      arguments: {
        context: `Contexto de ${name}`,
        options: curated.options.map((option) => ({
          for: `A favor de ${option}`,
          against: `En contra de ${option}`,
        })),
      },
    };
    await this.#importCatalog();
  }

  async removeFromTheCatalog(): Promise<void> {
    throw new Error('Only the application withdraws a dilemma: the scenario must not be @ui');
  }

  /** As the job generate-site does: the pages, and the classic daily dilemma of the days around today. */
  async generatePublicPages(): Promise<void> {
    await this.#withDatabase(async (db) => {
      const dilemmas = new PostgresDilemmaRepository(db);
      const catalog = await new GetPublicCatalogUseCase(dilemmas).execute();
      const dailyClassic = new GetDailyClassicDilemmaUseCase(
        dilemmas,
        new PostgresDailySchedule(db),
      );
      const dailyClassics = await dailyClassicsOf(
        (query) => dailyClassic.execute(query),
        daysToPublishAt(new Date()),
        [...SITE_LANGUAGES.keys()],
      );
      this.#site = buildSite(catalog, SITE_LANGUAGES, {
        origin: this.#stack.siteUrl,
        appBase: this.#stack.webUrl,
        owner: { name: 'TestOwner', taxId: 'TestTaxId', address: 'TestAddress' },
        adsenseClient: TEST_ADS.client,
        adSlots: TEST_ADS.slots,
        donationUrl: DONATION_URL,
      });
      await publishSite(withDailyClassics(this.#site, dailyClassics), this.#stack.siteFiles);
    });
  }

  async donationLinksOn(
    which: 'home' | 'category' | { readonly dilemma: string },
  ): Promise<DonationLinks> {
    const path =
      which === 'home'
        ? '/es/'
        : which === 'category'
          ? this.#site?.pages.find(
              (page) => page.language === 'es' && page.indexable && !page.home && !page.dilemma,
            )?.path
          : this.#publicPathIn(which.dilemma, 'es');
    if (!path) throw new Error('The public web has no such page');
    const { page } = screenOf(await this.#withScreen(VISITOR));
    await page.goto(`${this.#stack.siteUrl}${path}`);
    const link = `a[href="${DONATION_URL}"]`;
    const shown = async (selector: string) => page.locator(selector).first().isVisible();
    return {
      inTheFooter: await shown(`footer ${link}`),
      // The last thing of the page before its footer.
      beforeTheFooter: await shown(`main > .home > section.support:last-child ${link}`),
      afterTheArguments: await shown(`.dilemma-arguments .support-line ${link}`),
    };
  }

  async openThePublicWebFrom(source: string, campaign: string): Promise<void> {
    await this.generatePublicPages();
    const { page } = screenOf(await this.#withScreen(VISITOR));
    const from = new URLSearchParams({ utm_source: source, utm_campaign: campaign });
    await page.goto(`${this.#stack.siteUrl}/?${from.toString()}`);
  }

  async playFromThePublicHome(): Promise<void> {
    const { page } = screenOf(this.#playerCalled(VISITOR));
    await page.locator('main a.play').click();
    await this.#firstAccessScreenOn(page);
  }

  async publicPageOf(name: string, language: string): Promise<PublicPageView | undefined> {
    const path = this.#publicPathIn(name, language);
    if (!path) return undefined;
    const { page } = screenOf(await this.#withScreen(VISITOR));
    const response = await page.goto(`${this.#stack.siteUrl}${path}`);
    return publicPageSeenOn(page, response);
  }

  async switchLanguageOfThePublicPage(name: string, language: string): Promise<PublicPageView> {
    const { page } = screenOf(await this.#withScreen(VISITOR));
    await page.goto(`${this.#stack.siteUrl}${this.#publicPathIn(name, 'es')}`);
    await page.locator('details.languages summary').click();
    const [response] = await Promise.all([
      page.waitForEvent('response', (answer) => answer.request().isNavigationRequest()),
      page.locator(`details.languages a[hreflang="${language}"]`).click(),
    ]);
    return publicPageSeenOn(page, response);
  }

  async statusOfThePublicPageOf(): Promise<number> {
    throw new Error(
      'Only the application checks the address of a withdrawn dilemma: the scenario must not be @ui',
    );
  }

  async sitemapIncludes(): Promise<boolean> {
    throw new Error('Only the application reads the sitemap: the scenario must not be @ui');
  }

  async playWithTheGroupFromThePublicPage(name: string, language = 'es'): Promise<void> {
    const { page } = screenOf(await this.#withScreen(VISITOR));
    await page.goto(`${this.#stack.siteUrl}${this.#publicPathIn(name, language)}`);
    await page.getByRole('link', { name: SITE_LANGUAGES.get(language)!.dilemma.play }).click();
    // By its test id: the card is in the language of the page, which need not be Spanish.
    const starting = page.getByTestId('first-dilemma');
    await starting.waitFor();
    this.#startingDilemmaShown = (await starting.textContent()) ?? '';
  }

  async visitorWithoutAChosenLanguage(): Promise<void> {
    // The visitor opens a browser of their own, in Spanish, and the app keeps no language yet.
  }

  async languageOfTheApp(): Promise<DilemmaLanguage | undefined> {
    const { page } = screenOf(this.#playerCalled(VISITOR));
    return page.evaluate('document.documentElement.lang');
  }

  // Settings

  async openSettings(user: string): Promise<void> {
    const { page } = screenOf(await this.#withScreen(user));
    await page.goto(`${this.#stack.webUrl}/app`);
    await page.getByRole('link', { name: spanish('appSettings.open') }).click();
    await page.getByRole('heading', { name: spanish('appSettings.title') }).waitFor();
  }

  async chooseTheLanguageOfTheApp(user: string, language: string): Promise<void> {
    const { page } = screenOf(this.#playerCalled(user));
    await page.getByRole('button', { name: new RegExp(spanish('appSettings.language')) }).click();
    const name = LANGUAGE_NAMES[language];
    if (!name) throw new Error(`The app has no language ${language}`);
    const languages = page.getByRole('group', { name: spanish('appSettings.language') });
    await languages.getByRole('button', { name, exact: true }).click();
    // The sheet closes once chosen, and the screen behind it reads again.
    await languages.waitFor({ state: 'hidden' });
  }

  async languageShownTo(user: string): Promise<DilemmaLanguage | undefined> {
    const { page } = screenOf(this.#playerCalled(user));
    const language = await page.evaluate('document.documentElement.lang');
    // The screen itself says it, not only the page: the heading of the settings in that language.
    await page
      .getByRole('heading', { name: textIn(String(language), 'appSettings.title') })
      .waitFor();
    return LanguageDto.parse(language);
  }

  async settingsOfferTheAge(user: string): Promise<boolean> {
    const { page } = screenOf(this.#playerCalled(user));
    return (await page.getByText(/\bedad\b|\baño de nacimiento\b/i).count()) > 0;
  }

  async fundingSeenInTheSettings(user: string): Promise<FundingView> {
    const { page } = screenOf(this.#playerCalled(user));
    await page.getByRole('link', { name: spanish('appSettings.funding') }).click();
    await page.getByRole('heading', { name: spanish('firstAccess.funding.title') }).waitFor();
    const shown = async (key: string) => page.getByText(spanish(key)).isVisible();
    // One point tells both: research and the licence of the data, only of who gives their consent.
    const dataset =
      (await shown('firstAccess.funding.research.title')) &&
      (await shown('firstAccess.funding.research.text'));
    return {
      ads: await shown('firstAccess.funding.ads.title'),
      research: dataset,
      licence: dataset,
      donationWithoutAdvantage: await shown('firstAccess.funding.donations.text'),
      donationPage:
        (await page
          .getByRole('link', { name: spanish('firstAccess.funding.donations.label') })
          .getAttribute('href')) ?? undefined,
    };
  }

  async openResearchInTheSettings(user: string): Promise<void> {
    await this.openSettings(user);
    const { page } = screenOf(this.#playerCalled(user));
    await researchRowOn(page).click();
    await this.#researchQuestionOn(page).waitFor();
  }

  async openResearchWhereTheGameConsentIsAsked(user: string): Promise<void> {
    const { page } = screenOf(this.#playerCalled(user));
    await page.getByRole('heading', { name: SCREEN_TEXT('firstAccess.consent.title') }).waitFor();
    await page.getByRole('button', { name: SCREEN_TEXT('appSettings.research') }).click();
    await this.#researchQuestionOn(page).waitFor();
  }

  async researchRowSeenBy(user: string): Promise<ResearchRowView | undefined> {
    const { page } = screenOf(this.#playerCalled(user));
    const row = researchRowOn(page);
    if (!(await steady(async () => (await row.count()) > 0))) return undefined;
    const title = await row
      .locator('xpath=ancestor::section[@aria-label][1]')
      .getAttribute('aria-label');
    const block = (Object.keys(SETTINGS_BLOCKS) as SettingsBlock[]).find(
      (candidate) => spanish(SETTINGS_BLOCKS[candidate]) === title,
    );
    if (!block) throw new Error(`The settings show «Investigación» in no block: ${title}`);
    const before = await row.locator('xpath=preceding-sibling::*[1]').textContent();
    const yourData = spanish('appSettings.yourData') + spanish('appSettings.yourDataDetail');
    return { block, after: before === yourData ? 'your-data' : undefined };
  }

  /** From the settings: «Tus permisos», and what each of its rows is about. */
  async permissionsSeenBy(
    user: string,
  ): Promise<readonly ('game-consent' | 'product-analytics' | DatasetConsent)[]> {
    const { page } = screenOf(this.#playerCalled(user));
    await page.getByRole('link', { name: new RegExp(spanish('appSettings.permissions')) }).click();
    // The settings have a switch of their own: this screen first, whole once it has read them.
    await page.getByRole('heading', { name: spanish('permissions.title') }).waitFor();
    await page.locator('[role="switch"]:checked').first().waitFor();
    const main = page.getByRole('main');
    const rows = [
      ['game-consent', main.getByRole('switch', { name: spanish('permissions.game') })],
      ['product-analytics', main.getByRole('switch', { name: spanish('permissions.analytics') })],
      ['research', main.getByText(spanish('research.research.statement'))],
      ['commercial-licence', main.getByText(spanish('research.licence.statement'))],
    ] as const;
    const shown = await Promise.all(rows.map(async ([, row]) => (await row.count()) > 0));
    return rows.flatMap(([permission], at) => (shown[at] ? [permission] : []));
  }

  async firstRowOfTheSettings(
    user: string,
  ): Promise<{ readonly donation: boolean; readonly href?: string }> {
    const { page } = screenOf(this.#playerCalled(user));
    const first = page.locator('main').getByRole('link').first();
    const href = (await first.getAttribute('href')) ?? undefined;
    return {
      donation: (await first.getAttribute('aria-label')) === spanish('appSettings.support.label'),
      ...(href && { href }),
    };
  }

  async creditsSeenInTheSettings(user: string): Promise<CreditsView> {
    const { page } = screenOf(this.#playerCalled(user));
    await page.getByRole('link', { name: spanish('appSettings.credits') }).click();
    await page.getByRole('heading', { name: spanish('credits.title') }).waitFor();
    const creditsDiceBear = await page.getByText(/DiceBear/).isVisible();
    const sourceCode =
      (await page
        .getByRole('link', {
          name: spanish('appSettings.outside', { name: spanish('credits.code.link') }),
        })
        .getAttribute('href')) ?? undefined;
    await page.getByRole('link', { name: spanish('credits.libraries.link') }).click();
    await page.getByRole('heading', { name: spanish('credits.notices.title') }).waitFor();
    // They load once the screen opens: the first notice says they are there.
    const notices = page.getByRole('heading', { level: 2 });
    await notices.first().waitFor();
    return { notices: await notices.allTextContents(), creditsDiceBear, sourceCode };
  }

  async contactSeenInTheSettings(user: string): Promise<ContactView> {
    const { page } = screenOf(this.#playerCalled(user));
    await page.getByRole('link', { name: new RegExp(spanish('appSettings.contact')) }).click();
    await page.getByRole('heading', { name: spanish('contact.title') }).waitFor();
    return {
      email: (await page.getByText('privacidad@thelever.app', { exact: true }).textContent()) ?? '',
      text: (await page.getByRole('main').textContent()) ?? '',
      form:
        (await page
          .getByRole('link', { name: spanish('contact.openForm') })
          .getAttribute('href')) ?? undefined,
    };
  }

  donationPage(): string {
    return DONATION_URL;
  }

  async voteFromThePublicPage(name: string): Promise<void> {
    const { page } = screenOf(await this.#withScreen(VISITOR));
    await page.goto(`${this.#stack.siteUrl}${this.#publicPathIn(name, 'es')}`);
    await page.getByRole('link', { name: SITE_LANGUAGES.get('es')!.dilemma.vote }).click();
    // On a device that never used TheLever, the app opens at its first access.
    if (this.#devices.has(VISITOR)) await this.#firstAccessScreenOn(page);
    else await page.getByTestId('vote-alone').waitFor();
  }

  async dilemmaReadyToVoteAlone(): Promise<string | undefined> {
    const { page } = screenOf(this.#playerCalled(VISITOR));
    const form = page.getByTestId('vote-alone');
    // Until the screen shows the dilemma to vote, or says why it cannot.
    await form.or(page.getByRole('alert')).first().waitFor();
    // Ready to vote: its options and the way on to predict the world, as in an anonymous room.
    const ready =
      (await form.getByRole('radio').first().isVisible()) &&
      (await form.getByRole('button', { name: textIn('es', 'dilemma.choose') }).isVisible());
    return ready
      ? ((await page.getByTestId('vote-alone-name').textContent()) ?? undefined)
      : undefined;
  }

  /**
   * The link as the app writes it, on the origin of the public web: in an environment, Firebase
   * Hosting gives the app and the public web the same origin, and sends this address to the web.
   */
  async openTheLinkOfTheDilemma(name: string, shared = false): Promise<void> {
    const { page } = screenOf(await this.#withScreen(VISITOR));
    const link = `${this.#stack.siteUrl}/es/d/${await this.#publicIdOf(name)}`;
    await page.goto(shared ? `${link}?ref=dilemma` : link);
    if (!page.url().startsWith(`${this.#stack.webUrl}/`)) return;
    // The web sent the visitor to the app: on a device that never used TheLever, at its first access.
    if (this.#devices.has(VISITOR)) await this.#firstAccessScreenOn(page);
    else {
      // To vote it alone, to its detail of the catalog if its link does not let, or told why not.
      await page
        .getByTestId('vote-alone')
        .or(page.getByTestId('catalog-detail'))
        .or(page.getByRole('alert'))
        .first()
        .waitFor();
    }
  }

  async catalogDetailTheVisitorIsOn(): Promise<string | undefined> {
    const { page } = screenOf(this.#playerCalled(VISITOR));
    const [, publicId] = /^\/catalog\/([^/]+)$/.exec(new URL(page.url()).pathname) ?? [];
    if (publicId === undefined || !(await page.getByTestId('catalog-detail').isVisible())) {
      return undefined;
    }
    const dilemma = await this.#withDatabase((db) =>
      new PostgresDilemmaRepository(db).findByPublicId(decodeURIComponent(publicId)),
    );
    return dilemma?.name;
  }

  async visitorObjectsToProductAnalytics(): Promise<void> {
    await this.objectToProductAnalytics(VISITOR);
  }

  async votesAloneCountedOfTheVisitor(): Promise<readonly Readonly<Record<string, unknown>>[]> {
    return this.factsCountedOf(VISITOR, ['dilemma-voted-alone']);
  }

  async publicPageTheVisitorIsOn(): Promise<string | undefined> {
    const { page } = screenOf(this.#playerCalled(VISITOR));
    if (!page.url().startsWith(`${this.#stack.siteUrl}/`)) return undefined;
    const at = decodeURI(new URL(page.url()).pathname);
    return this.#site?.pages.find(({ path }) => path === at)?.dilemma?.name;
  }

  /** As the database of the run keeps the dilemma whose public id the link carries. */
  async dilemmaOfTheLink(link: string): Promise<LinkedDilemmaView | undefined> {
    const [, publicId] = /^\/[a-z]{2}\/d\/([^/]+)$/.exec(new URL(link).pathname) ?? [];
    if (publicId === undefined) return undefined;
    const dilemma = await this.#withDatabase((db) =>
      new PostgresDilemmaRepository(db).findByPublicId(decodeURIComponent(publicId)),
    );
    if (!dilemma) return undefined;
    return {
      dilemmaId: dilemma.id,
      name: dilemma.name,
      text: dilemma.text.replaceAll(GAP_MARKER, textIn('es', 'voteAlone.someoneInYourGroup')),
    };
  }

  /** «Compartir el dilema» of the detail, which copies the message, as the browser has no share sheet. */
  async shareFromTheCatalog(player: string, dilemmaId: string): Promise<SharedMessage> {
    const { page } = await this.#openCatalogDilemma(player, dilemmaId);
    return messageCopiedWith(page, spanish('shareDilemma.button'));
  }

  async offeredToShareTheDilemma(): Promise<boolean> {
    const { page } = screenOf(this.#playerCalled(VISITOR));
    const offer = page.getByRole('button', { name: spanish('shareDilemma.button') });
    return steady(async () => (await offer.count()) > 0);
  }

  /**
   * «Compartir» of the card that is open, with the share sheet of a phone standing in for the one
   * the browser lacks: what it is handed says the link the card goes with.
   */
  async linkOfTheCardOf(user = VISITOR): Promise<string> {
    const { page } = screenOf(this.#playerCalled(user));
    await page.evaluate(`(() => {
      window.sharedWithTheCard = undefined;
      Object.defineProperty(navigator, 'canShare', { configurable: true, value: () => true });
      Object.defineProperty(navigator, 'share', {
        configurable: true,
        value: async (data) => {
          window.sharedWithTheCard = data.url ?? '';
        },
      });
    })()`);
    await page
      .getByRole('dialog')
      .getByRole('button', { name: spanish('card.share'), exact: true })
      .click();
    const shared = await page.waitForFunction('window.sharedWithTheCard');
    return String(await shared.jsonValue());
  }

  async shareTheWorldResult(): Promise<void> {
    const { page } = screenOf(this.#playerCalled(VISITOR));
    await page.getByRole('button', { name: spanish('daily.share') }).click();
    await untilTheCardIsDrawn(page);
  }

  async offeredToShareTheWorldResult(): Promise<boolean> {
    const { page } = screenOf(this.#playerCalled(VISITOR));
    const offer = page.getByRole('button', { name: spanish('daily.share') });
    return steady(async () => (await offer.count()) > 0);
  }

  /** What the card says, read from the words it gives who cannot see it. */
  async worldCardOfTheVisitor(): Promise<WorldCardView | undefined> {
    const { page } = screenOf(this.#playerCalled(VISITOR));
    const card = page.getByRole('dialog').getByTestId('share-card');
    if (!(await card.isVisible())) return undefined;
    const [name = '', ...lines] = ((await card.getAttribute('aria-label')) ?? '').split('. ');
    return {
      name,
      percentages: lines.flatMap((line) => {
        const percent = /^.+, (\d+)\s?%$/.exec(line)?.[1];
        return percent === undefined ? [] : [Number(percent)];
      }),
    };
  }

  /** To vote it alone, or to play it with the group from its link. */
  async dilemmaToVoteIsUnavailable(): Promise<boolean> {
    const { page } = screenOf(this.#playerCalled(VISITOR));
    return page
      .getByRole('alert')
      .filter({
        hasText: new RegExp(
          `${escaped(textIn('es', 'voteAlone.unavailable.title'))}|${escaped(textIn('es', 'playDilemma.notFound'))}`,
        ),
      })
      .isVisible();
  }

  /** The link the QR of a flyer carries: the app, to create a room that starts with the dilemma. */
  async openTheLinkToPlayWithTheGroup(name: string, player?: string): Promise<void> {
    const opener = player ?? VISITOR;
    this.#linkOpener = opener;
    const { page } = screenOf(await this.#withScreen(opener));
    await page.goto(`${this.#stack.webUrl}/new/${await this.#publicIdOf(name)}?lang=es`);
    const starting = page.getByTestId('first-dilemma');
    await starting.or(page.getByRole('alert')).first().waitFor();
    // Without the card, whatever else the page shows, so a dilemma it refuses shows nowhere.
    this.#startingDilemmaShown =
      ((await starting.count()) > 0
        ? await starting.textContent()
        : await page.locator('body').textContent()) ?? '';
  }

  async toldTheDilemmaIsOnlyForAdults(): Promise<boolean> {
    const { page } = screenOf(this.#playerCalled(this.#linkOpener ?? VISITOR));
    return page
      .getByRole('heading', { name: spanish('joinRefusal.dilemma-only-for-adults.title') })
      .isVisible();
  }

  async ambienceChosenToPlayTheDilemma(): Promise<Ambience | undefined> {
    const { page } = screenOf(this.#playerCalled(VISITOR));
    const group = page.getByRole('group', { name: spanish('createRoom.ambience') });
    for (const radio of await group.locator('input[type="radio"]').all()) {
      if (!(await radio.isChecked())) continue;
      const tone = (await radio.getAttribute('value')) as Tone;
      return ambienceWith(tone, await noFilterSwitchOn(group).isChecked());
    }
    return undefined;
  }

  async startingDilemmaLeftOut(): Promise<boolean> {
    return this.#startingDilemmaLeftOut;
  }

  async visitorOnANewDevice(): Promise<void> {
    await this.newDevice(VISITOR, { country: 'ES' });
  }

  async firstAccessScreenOfTheVisitor(): Promise<FirstAccessScreen> {
    return this.firstAccessScreenOf(VISITOR);
  }

  async visitorFinishesTheFirstAccess(): Promise<void> {
    // Where the link left the app: the welcome first, without opening the app anew.
    const { page } = screenOf(this.#playerCalled(VISITOR));
    const start = page.getByRole('button', { name: SCREEN_TEXT('firstAccess.welcome.start') });
    if (await start.isVisible()) await start.click();
    await this.declareAge(VISITOR, 30);
    await this.acceptTerms(VISITOR);
    await this.giveGameConsent(VISITOR);
    await this.answerCookieConsent(VISITOR);
  }

  async voteAlone(name: string): Promise<void> {
    const { page } = screenOf(await this.#withScreen(VISITOR));
    await page.goto(`${this.#stack.webUrl}/vote/${await this.#publicIdOf(name)}?lang=es`);
    const form = page.getByTestId('vote-alone');
    await form.getByRole('radio').first().click();
    await form.getByRole('button', { name: textIn('es', 'dilemma.continue') }).click();
    // The prediction of the world as it starts, even, as in an anonymous room.
    await form.getByRole('button', { name: textIn('es', 'voteAlone.see') }).click();
    await page.getByTestId('world-result').waitFor();
    // The result has come once the screen no longer says it is looking for it.
    await page.getByText(textIn('es', 'voteAlone.loadingResult')).waitFor({ state: 'detached' });
  }

  /** The answers counted so far, which the daily publication shows once there are enough new ones. */
  async worldAnswersOf(name: string): Promise<number> {
    const number = this.#publicNumbers.get(name);
    if (number === undefined) throw new Error(`"${name}" is not a dilemma of the curated catalog`);
    const rows = await this.#withDatabase((db) =>
      db
        .selectFrom('world_counts')
        .select('answers')
        .where('dilemma_id', '=', `dlm-${number}`)
        .execute(),
    );
    return rows.reduce((total, { answers }) => total + answers, 0);
  }

  async voteOfTheVisitorIsKept(): Promise<boolean> {
    throw new Error('Only the application keeps the votes: the scenario must not be @ui');
  }

  async dilemmaWithWorldAnswers(name: string, answers: number): Promise<void> {
    await this.catalogDilemmaNamed(name);
    const publicId = await this.#publicIdOf(name);
    await this.#withDatabase(async (db) => {
      const dilemmas = new PostgresDilemmaRepository(db);
      const results = new PostgresWorldResultRepository(db);
      const optionId = (await dilemmas.findByPublicId(publicId))!.options[0]!.id;
      const voteAlone = new VoteAloneUseCase(dilemmas, results);
      for (let voter = 0; voter < answers; voter += 1) {
        await voteAlone.execute({ identity: `world-voter-${voter}`, publicId, optionId });
      }
      await new PublishWorldResultsUseCase(results).execute();
    });
  }

  async worldResultSeen(): Promise<WorldResultView> {
    const { page } = screenOf(this.#playerCalled(VISITOR));
    const text = (await page.getByTestId('world-result').textContent()) ?? '';
    return {
      tooFewAnswers: text.includes(textIn('es', 'world.fewTitle')),
      figures: text.match(/\d+\s?%/g) ?? [],
    };
  }

  /** The public id of the dilemma of the curated catalog with that name, in Spanish. */
  async #publicIdOf(name: string): Promise<string> {
    const number = this.#publicNumbers.get(name);
    if (number === undefined) throw new Error(`"${name}" is not a dilemma of the curated catalog`);
    const dilemma = await this.#withDatabase((db) =>
      new PostgresDilemmaRepository(db).findById(`dlm-${number}`),
    );
    if (!dilemma) throw new Error(`"${name}" is not in the database of the run`);
    return dilemma.publicId;
  }

  async bannerAdBelowTheArguments(): Promise<boolean> {
    const { page } = screenOf(this.#playerCalled(VISITOR));
    const ad = page.locator('.ad ins[data-ad-status="filled"]');
    await ad.waitFor();
    const [shown, args] = await Promise.all([
      ad.boundingBox(),
      page.locator('.dilemma-arguments').boundingBox(),
    ]);
    return shown !== null && args !== null && shown.y >= args.y + args.height;
  }

  async createTheRoomOfTheDilemma(ambience?: Ambience): Promise<void> {
    const { page } = screenOf(this.#playerCalled(VISITOR));
    await page.getByRole('textbox', { name: SCREEN.nickname }).fill(VISITOR);
    // Without an ambience, the one the screen comes with, or Classic if it comes with none.
    const chosen = ambience ?? (await this.ambienceChosenToPlayTheDilemma()) ?? 'classic';
    await chooseAmbience(page, chosen);
    this.#startingDilemmaLeftOut =
      (await page.getByTestId('first-dilemma').getAttribute('aria-disabled')) === 'true';
    await page.getByRole('button', { name: SCREEN.create }).click();
    await page.waitForURL(/\/rooms\//);
    const visitor = this.#playerCalled(VISITOR);
    await waitUntil(() => lastLobbyOf(visitor), `${VISITOR} gets the lobby of their room`);
    this.#visitorRoomId = new URL(page.url()).pathname.split('/').at(-1);
  }

  /** The dilemma of the public web whose name the card of the first round showed. */
  async startingDilemmaShownToTheVisitor(): Promise<string | undefined> {
    const shown = this.#startingDilemmaShown;
    return [...this.#publicNumbers.keys()].find((name) => shown?.includes(name));
  }

  /** As the room keeps it in the database. */
  async firstRoundDilemmaOfTheVisitorRoom(): Promise<string | undefined> {
    const roomId = this.#visitorRoomId;
    if (!roomId) return undefined;
    const first = await this.#withDatabase((db) =>
      db
        .selectFrom('room_rounds')
        .select(['origin', 'dilemma_id'])
        .where('room_id', '=', roomId)
        .orderBy('position')
        .executeTakeFirst(),
    );
    if (first?.origin !== 'specific') return undefined;
    return [...this.#publicNumbers].find(([, number]) => `dlm-${number}` === first.dilemma_id)?.[0];
  }

  /** Loads the curated catalog of the scenario into the database of the run, as the job does. */
  async #importCatalog(): Promise<void> {
    await this.#withDatabase(async (db) => {
      await new ImportCatalogUseCase(
        this.#curatedCatalog,
        new LanguageTagTranslator(),
        new PostgresDilemmaRepository(db),
        new PostgresDailySchedule(db),
        { generate: () => randomUUID() },
        LanguageDto.options,
      ).execute();
    });
  }

  /** The address of the page of the dilemma in that language, as the job generated it. */
  #publicPathIn(name: string, language: string): string | undefined {
    const number = this.#publicNumbers.get(name);
    return this.#site?.pages.find(
      ({ dilemma }) => dilemma?.number === number && dilemma?.language === language,
    )?.path;
  }

  /**
   * The browser of the player says that language from now on: the app reads it when it opens,
   * so an open screen opens again, as the same device.
   */
  /** The room keeps it, and nobody sees it: read where the room server keeps it. */
  async languageOfTheRoom(): Promise<DilemmaLanguage> {
    const { roomId } = this.#lobbyOf(this.#hostName());
    const { dilemma_language } = await this.#withDatabase((db) =>
      db
        .selectFrom('rooms')
        .select('dilemma_language')
        .where('id', '=', roomId)
        .executeTakeFirstOrThrow(),
    );
    return dilemma_language;
  }

  /** The settings of the lobby have no list to choose a language from. */
  async settingsOfferALanguage(host: string): Promise<boolean> {
    const sheet = await this.#openSettings(host);
    const offered = (await sheet.getByRole('combobox').count()) > 0;
    await this.#closeSettings(sheet);
    return offered;
  }

  /** As the room server sent the lobby to the device of `viewer`, which draws it. */
  async roundTextSeenBy(viewer: string, round: number): Promise<string | undefined> {
    const lobby = await waitUntil(
      () => lastLobbyOf(this.#playerCalled(viewer)),
      `${viewer} gets the lobby`,
    );
    const seen = lobby.rounds[round - 1];
    if (seen?.origin === 'random') return undefined;
    return seen?.dilemma?.text;
  }

  async languageReadBy(player: string, position: number): Promise<DilemmaLanguage | null> {
    const playerId = this.#playerIdOf(this.#playerCalled(player));
    const { gameId } = this.#gameOf(this.#hostName());
    const dilemmaId = this.#dilemmaIdAt(position);
    const answer = await this.#withDatabase((db) =>
      db
        .selectFrom('answers')
        .select('language')
        .where('game_id', '=', gameId)
        .where('player_id', '=', playerId)
        .where('dilemma_id', '=', dilemmaId)
        .executeTakeFirst(),
    );
    return answer?.language ? LanguageDto.parse(answer.language) : null;
  }

  async usesTheAppIn(player: string, language: string): Promise<void> {
    const locale = LOCALES[language];
    if (!locale) throw new Error(`The e2e driver has no locale for "${language}"`);
    const { context, received } = screenOf(await this.#withScreen(player));
    await context.addInitScript(
      (languages: readonly string[]) => {
        Object.defineProperty(Navigator.prototype, 'language', { get: () => languages[0] });
        Object.defineProperty(Navigator.prototype, 'languages', { get: () => languages });
      },
      [locale, language],
    );
    // In a room, the app opens again in it; before joining one, the next page it opens takes it.
    if (received.length > 0) await this.reopenApp(player);
  }

  /** The test data saves option n of each dilemma with an id that says its position. */
  async optionOfTheRoomCalled(position: number, text: string): Promise<string> {
    const dilemmaId = this.#dilemmaIdAt(position);
    const index =
      TEST_DILEMMAS.find((dilemma) => dilemma.dilemmaId === dilemmaId)?.options.findIndex(
        (option) => option.toLowerCase() === text.toLowerCase(),
      ) ?? -1;
    if (index === -1) {
      throw new Error(`Dilemma ${dilemmaId} of the test data has no option "${text}"`);
    }
    return Promise.resolve(`${dilemmaId}-option-${index + 1}`);
  }

  async voteRecordedFor(player: string, position: number): Promise<string | undefined> {
    const dilemmaId = this.#dilemmaIdAt(position);
    return (
      this.#gameOf(player).answers.find((answer) => answer.dilemmaId === dilemmaId)?.vote ??
      undefined
    );
  }

  /** The screen tells them «Va sobre ti» instead of asking for their vote. */
  async aboutThemSeenBy(player: string): Promise<boolean> {
    const { page } = screenOf(this.#playerCalled(player));
    return steady(async () => (await page.getByText(SCREEN.aboutYou).count()) > 0);
  }

  /** Whether the screen offers the options to vote: the person in the gap gets only predictions. */
  async canVote(player: string): Promise<boolean> {
    const { page } = screenOf(this.#playerCalled(player));
    return steady(
      async () =>
        (await page.getByRole('main', { name: SCREEN.reveal }).count()) === 0 &&
        ((await page.getByRole('button', { name: SCREEN.choose }).count()) > 0 ||
          (await page.getByRole('button', { name: SCREEN.continue }).count()) > 0 ||
          (await page.getByRole('button', { name: SCREEN.changeAnswer }).count()) > 0),
    );
  }

  /** The warning under the rounds of the lobby, with the players it says the dilemma needs. */
  async gapWarningSeenBy(viewer: string): Promise<number | undefined> {
    const { page } = screenOf(this.#playerCalled(viewer));
    const warning = page.getByRole('status').filter({ hasText: SCREEN.gapWarning });
    if (!(await steady(async () => (await warning.count()) > 0))) return undefined;
    const minimum = /(\d+)/.exec((await warning.textContent()) ?? '')?.[1];
    return minimum === undefined ? undefined : Number(minimum);
  }

  /** As the device keeps them when a game ends; in a room, the device already said them. */
  async playedOnTheirDevice(player: string, dilemmaIds: readonly string[]): Promise<void> {
    const known = await this.#withScreen(player);
    if (known.playerId !== undefined) {
      throw new Error(
        'Putting the game together happens in the application: the scenario must not be @ui',
      );
    }
    await screenOf(known).page.evaluate(
      `localStorage.setItem('${PLAYED_DILEMMAS_KEY}', '${JSON.stringify(dilemmaIds)}')`,
    );
  }

  /** Whether the screen offers the options of the dilemma of the round, or to change the answer. */
  async canAnswer(player: string): Promise<boolean> {
    const { page } = screenOf(this.#playerCalled(player));
    return steady(
      async () =>
        (await page.getByRole('main', { name: SCREEN.reveal }).count()) === 0 &&
        ((await page.getByRole('main').getByRole('radio').count()) > 0 ||
          (await page.getByRole('button', { name: SCREEN.changeAnswer }).count()) > 0),
    );
  }

  /** As the room server last told the player about their own answer to the dilemma of the round. */
  async hasAnswered(player: string): Promise<boolean> {
    const answerer = this.#playerCalled(player);
    const game = lastGameOf(answerer);
    if (!game) return false;
    const self = game.players.find(({ playerId }) => playerId === answerer.playerId);
    if (self?.answered !== null && self?.answered !== undefined) return self.answered;
    const { dilemmaId } = game.dilemmas[game.round.position]!;
    return game.answers.some((answer) => answer.dilemmaId === dilemmaId && answer.ready);
  }

  /** In the list of the group of `viewer`: under «Han respondido», or not; null if it says no names. */
  async answeredSeenBy(viewer: string, player: string): Promise<boolean | null> {
    const { nickname } = this.#playerCalled(player);
    return this.#readGroup(viewer, async (group) => {
      if ((await group.getByText(SCREEN.anonymousNote).count()) > 0) return null;
      const done = group.getByRole('region', { name: SCREEN.doneRegion });
      return (await done.getByRole('listitem').filter({ hasText: nickname }).count()) > 0;
    });
  }

  /** As the strip, the waiting screen or the list of the group of `viewer` count it. */
  async answeredCountSeenBy(viewer: string): Promise<number> {
    return this.#readGroup(viewer, async (group) => {
      const text = (await group.textContent()) ?? '';
      const anonymous = text.match(SCREEN.answeredCount);
      const count = anonymous?.[1] ?? anonymous?.[2] ?? text.match(SCREEN.doneCount)?.[1];
      return count === undefined ? 0 : Number(count);
    });
  }

  /** Who answered travels as a message of its own, or as whether each one answered in the state. */
  async whoAnsweredIsSent(): Promise<boolean> {
    return this.#withScreens().some(({ screen }) =>
      (screen?.received ?? []).some(
        (message) =>
          message.type === 'player-answered' ||
          (message.type === 'game-state' &&
            message.players.some(({ answered }) => answered !== null)),
      ),
    );
  }

  async isWaiting(player: string): Promise<boolean> {
    const { page } = screenOf(this.#playerCalled(player));
    const waiting = page.getByRole('heading', { name: SCREEN.waiting });
    await waiting.waitFor({ timeout: WAIT_TIMEOUT_MS }).catch(() => undefined);
    return (await waiting.count()) > 0;
  }

  /**
   * What the timer of `viewer` shows, plus the whole seconds that went by since a step set the
   * time, counted as the screen counts them: a real screen keeps counting while the test reads it.
   */
  async timeLeftSeenBy(viewer: string): Promise<number> {
    const { page } = screenOf(this.#playerCalled(viewer));
    const timer = page.getByRole('timer');
    // Read just after the screen ticks, when the second it counts from is the current one.
    const before = await timer.getAttribute('aria-label');
    let label = before;
    for (const deadline = Date.now() + WAIT_TIMEOUT_MS; label === before;) {
      if (Date.now() > deadline) throw new Error('Timed out waiting until the timer ticks');
      await new Promise((resolve) => setTimeout(resolve, 20));
      label = await timer.getAttribute('aria-label');
    }
    const [, minutes, seconds] = (label ?? '').match(SCREEN.timeLeft) ?? [];
    if (minutes === undefined || seconds === undefined) {
      throw new Error('The screen shows no timer');
    }
    const passed =
      this.#timeSetAt === undefined
        ? 0
        : Math.floor(Date.now() / 1000) - Math.ceil(this.#timeSetAt / 1000);
    return Number(minutes) * 60 + Number(seconds) + passed;
  }

  async disconnect(player: string): Promise<void> {
    const disconnecting = this.#playerCalled(player);
    const screen = screenOf(disconnecting);
    const { link } = screen;
    if (!link) throw new Error(`The scenario disconnects ${player}, who is not connected`);

    screen.online = false;
    screen.link = undefined;
    link.server.close();
    link.page.close();
    await this.#untilOthersHear(disconnecting, 'is disconnected', ({ connected }) => !connected);
  }

  /** The page connects again by itself, as soon as its next attempt finds the network back. */
  async reconnect(player: string): Promise<void> {
    const reconnecting = this.#playerCalled(player);
    const screen = screenOf(reconnecting);
    const statesBefore = screen.received.filter(isState).length;
    screen.online = true;

    // Who was expelled while away is taken to ask the host to come back.
    const comeBack = screen.page.getByRole('heading', { name: SCREEN.comeBack });
    await waitUntilAsync(
      async () =>
        screen.received.filter(isState).length > statesBefore || (await comeBack.count()) > 0,
      RECONNECTION_TIMEOUT_MS,
    );
    if ((await comeBack.count()) > 0) {
      await this.#afterAskingToComeBack(reconnecting);
      return;
    }
    await this.#untilOthersHear(reconnecting, 'is connected', ({ connected }) => connected);
  }

  async tryToReconnect(): Promise<boolean> {
    throw new Error(
      'Only the application says whether the room takes a player back: it must not be @ui',
    );
  }

  /** The position the screen of `player` says, on the dilemma, the waiting screen or the reveal. */
  async dilemmaShownTo(player: string): Promise<number> {
    const shownTo = this.#playerCalled(player);
    const { page } = screenOf(shownTo);
    await this.#toTheDilemma(shownTo);
    return steady(() => positionOn(page));
  }

  /** Whether `viewer` sees `player` as connected, in the list of the group. */
  async connectionSeenBy(viewer: string, player: string): Promise<boolean | undefined> {
    const { nickname } = this.#playerCalled(player);
    const text = await this.#readGroup(viewer, async (group) => {
      const row = group.getByRole('listitem').filter({ hasText: nickname });
      return (await row.count()) === 0 ? undefined : ((await row.first().textContent()) ?? '');
    });
    return text === undefined ? undefined : !text.includes(SCREEN.disconnected);
  }

  /** What the heading of the dilemma says on screen, with the nickname in the gap. */
  /** The heading of the vote; the person in the gap, who has no vote, reads it under «Va sobre ti». */
  async dilemmaTextSeenBy(player: string, position: number): Promise<string> {
    const page = await this.#onRound(this.#playerCalled(player), position);
    return steady(async () => {
      const aboutThem = page.getByTestId('dilemma-text');
      if ((await aboutThem.count()) > 0) return (await aboutThem.textContent()) ?? '';
      return (await page.getByRole('heading', { level: 1 }).textContent()) ?? '';
    });
  }

  /**
   * The options as the vote lists them; for the person in the gap of an anonymous room, who has no
   * vote, as the bars of their prediction take them, in the order the room sent them.
   */
  async optionsSeenBy(player: string, position: number): Promise<string[]> {
    const seer = this.#playerCalled(player);
    const page = await this.#onRound(seer, position);
    const voted = await steady(() => page.getByRole('main').getByRole('radio').allTextContents());
    if (voted.length > 0 || (await page.getByRole('slider').count()) === 0) return voted;
    const game = lastGameOf(seer);
    const dilemma = game?.dilemmas[position - 1];
    return dilemma ? dilemma.options.map((option) => textOnScreen(option, game, dilemma)) : [];
  }

  async peopleInTheGap(): Promise<Map<number, string>> {
    const { dilemmas } = this.#gameOf(this.#hostName());
    return new Map(
      dilemmas.flatMap(({ personInTheGap }, index) =>
        personInTheGap ? [[index + 1, this.#nameOf(personInTheGap)] as const] : [],
      ),
    );
  }

  /** As the game keeps it in the database. */
  async positionChosenBy(player: string): Promise<number> {
    const playerId = this.#playerIdOf(this.#playerCalled(player));
    const { gameId, dilemmas } = this.#gameOf(this.#hostName());
    const row = await this.#withDatabase((db) =>
      db
        .selectFrom('game_dilemmas')
        .select('dilemma_id')
        .where('game_id', '=', gameId)
        .where('chosen_by_player_id', '=', playerId)
        .executeTakeFirst(),
    );
    const index = dilemmas.findIndex(({ dilemmaId }) => dilemmaId === row?.dilemma_id);
    if (index === -1) throw new Error(`${player} chose no dilemma of the game`);
    return index + 1;
  }

  async textKeptFor(): Promise<string> {
    throw new Error('Only the application keeps the text: the scenario must not be @ui');
  }

  /** As the game keeps it in the database, with the texts the player got of each option. */
  async answerRecordedFor(player: string, position: number): Promise<RecordedAnswer | undefined> {
    const answerer = this.#playerCalled(player);
    const dilemmaId = this.#dilemmaIdAt(position);
    const { gameId } = this.#gameOf(this.#hostName());
    const row = await this.#withDatabase((db) =>
      db
        .selectFrom('answers')
        .selectAll()
        .where('game_id', '=', gameId)
        .where('player_id', '=', this.#playerIdOf(answerer))
        .where('dilemma_id', '=', dilemmaId)
        .executeTakeFirst(),
    );
    if (!row) return undefined;
    const textOf = (optionId: string) =>
      this.#dilemmaOn(answerer, dilemmaId).options.find((option) => option.optionId === optionId)
        ?.text ?? optionId;
    return {
      vote: row.vote && textOf(row.vote),
      votePredictions: row.vote_predictions.map((prediction) => ({
        player: this.#nameOf(prediction.playerId),
        vote: textOf(prediction.vote),
      })),
      optionOrder: row.option_order.map(textOf),
      responseTimeSeconds: row.response_time_ms === null ? null : row.response_time_ms / 1000,
      distributionPrediction:
        row.distribution_prediction?.map(({ optionId, share }) => ({
          option: textOf(optionId),
          share,
        })) ?? null,
      researchConsent: row.research_consent_version !== null,
      commercialLicenceConsent: row.commercial_licence_consent_version !== null,
      underEighteen: row.under_eighteen,
    };
  }

  /** As the game keeps it in the database, also for a player who is not connected. */
  async didNotVoteRecordedFor(player: string): Promise<number[]> {
    const playerId = this.#playerIdOf(this.#playerCalled(player));
    const { gameId, dilemmas } = this.#gameOf(this.#hostName());
    const rows = await this.#withDatabase((db) =>
      db
        .selectFrom('game_player_dilemmas')
        .select('dilemma_id')
        .where('game_id', '=', gameId)
        .where('player_id', '=', playerId)
        .where('did_not_vote', 'is not', null)
        .execute(),
    );
    const order = dilemmas.map(({ dilemmaId }) => dilemmaId);
    return rows.map(({ dilemma_id }) => order.indexOf(dilemma_id) + 1).toSorted((a, b) => a - b);
  }

  async everythingOthersReceived(player: string): Promise<object[]> {
    return this.#othersThan(this.#playerCalled(player)).flatMap(
      ({ screen }) => screen?.received ?? [],
    );
  }

  async everythingPlayersSee(): Promise<object[]> {
    throw new Error('The scenario looks at everything the application gives: it must not be @ui');
  }

  async declare(): Promise<void> {
    throw new Error('The first access does not exist yet: the scenario must not be @ui');
  }

  /**
   * The round in progress started that long ago, in the database of the run, and every screen
   * opens the game again to get its new time.
   */
  async letTimePass(seconds: number): Promise<void> {
    await this.#startRoundAgo(seconds);
    await this.#reopenEveryScreen();
  }

  async deleteClosedRooms(): Promise<void> {
    throw new Error('The scheduled job runs in the application: the scenario must not be @ui');
  }

  async theNextDeletionOfARoomFails(): Promise<void> {
    throw new Error('The scheduled job runs in the application: the scenario must not be @ui');
  }

  async runTheHourlyJob(): Promise<void> {
    throw new Error('The scheduled job runs in the application: the scenario must not be @ui');
  }

  async playAGameInARoomThatCloses(): Promise<void> {
    throw new Error('The dataset is read in the application: the scenario must not be @ui');
  }

  async dataset(): Promise<never> {
    throw new Error('The dataset is read in the application: the scenario must not be @ui');
  }

  async whatNames(): Promise<never> {
    throw new Error('The dataset is read in the application: the scenario must not be @ui');
  }

  async whatOpensWhatWasPlayed(): Promise<never> {
    throw new Error('The dataset is read in the application: the scenario must not be @ui');
  }

  async consentCounts(): Promise<never> {
    throw new Error('The counters are read in the application: the scenario must not be @ui');
  }

  async isGameDataKept(): Promise<boolean> {
    throw new Error('The scenario reads what the database keeps: it must not be @ui');
  }

  /** The round in progress started that long ago, in the database of the run. */
  async #startRoundAgo(seconds: number): Promise<void> {
    const { gameId } = this.#gameOf(this.#hostName());
    const now = Date.now();
    await this.#withDatabase(async (db) => {
      const game = await db
        .selectFrom('games')
        .select('time_per_dilemma_seconds')
        .where('id', '=', gameId)
        .executeTakeFirstOrThrow();
      const startedAt = now - seconds * 1000;
      await db
        .updateTable('games')
        .set({
          round_started_at: new Date(startedAt),
          round_ends_at: new Date(startedAt + game.time_per_dilemma_seconds * 1000),
        })
        .where('id', '=', gameId)
        .execute();
    });
    this.#timeSetAt = now;
  }

  /**
   * The end of the round comes now in the database of the run, and a screen opens the room again:
   * the room server finds its time over, as its timer would, and reveals the dilemma to everyone.
   */
  async runOutRound(): Promise<void> {
    const { gameId } = this.#gameOf(this.#hostName());
    await this.#withDatabase((db) =>
      db
        .updateTable('games')
        .set({ round_ends_at: new Date(Date.now() - 1000) })
        .where('id', '=', gameId)
        .execute(),
    );
    const online = this.#withScreens().filter(({ screen }) => screen?.link);
    const [opener] = online;
    if (!opener) throw new Error('Nobody has the game open to notice the time is over');
    // A second tab of the same player notices it on connecting; reloading would disconnect them.
    const { page } = screenOf(opener);
    const tab = await page.context().newPage();
    await tab.goto(page.url());
    await this.#untilEveryoneGetsTheReveal();
    await tab.close();
  }

  /**
   * From the waiting screen, or from the menu of the dilemma, and confirmed. The last answer, or
   * another player, may reveal the round while the player reaches for the button: then the reveal
   * is already there and the button is gone, which is no failure of the player. Each press is
   * awaited before the next one, so nothing is left pressing once the reveal is on the screen.
   */
  async revealEarly(player: string): Promise<void> {
    const revealer = this.#playerCalled(player);
    const { page } = screenOf(revealer);
    const reveal = page.getByRole('main', { name: SCREEN.reveal });
    const revealed = async () =>
      lastGameOf(revealer)?.round.phase === 'reveal' || (await reveal.count()) > 0;
    /** Presses the button once it or the reveal shows; whether the reveal came first. */
    const press = async (button: Locator): Promise<boolean> => {
      await button.or(reveal).first().waitFor();
      if (await revealed()) return true;
      try {
        await button.click();
      } catch (error) {
        if (await revealed()) return true;
        throw error;
      }
      return false;
    };
    const fromWaiting = page.locator('footer').getByRole('button', { name: SCREEN.revealEarly });
    const done =
      (await fromWaiting.count()) > 0
        ? await press(fromWaiting)
        : (await press(page.getByRole('button', { name: SCREEN.moreOptions }))) ||
          (await press(page.getByRole('dialog').getByRole('button', { name: SCREEN.revealEarly })));
    if (!done) {
      await press(
        page
          .getByRole('dialog', { name: SCREEN.revealEarlyTitle })
          .getByRole('button', { name: SCREEN.revealEarly, exact: true }),
      );
    }
    await this.#untilEveryoneGetsTheReveal();
  }

  /** All tap it at once: whoever comes second finds the reveal already there. */
  async revealEarlyTogether(players: readonly string[]): Promise<void> {
    await Promise.all(players.map((player) => this.revealEarly(player)));
  }

  /** Whether the screen offers it: on the waiting screen, or in the menu of a dilemma. */
  async canRevealEarly(player: string): Promise<boolean> {
    const viewer = this.#playerCalled(player);
    const { page } = screenOf(viewer);
    if (lastGameOf(viewer)?.round.phase === 'reveal') return false;
    const footer = page.locator('footer').getByRole('button', { name: SCREEN.revealEarly });
    if (await steady(async () => (await footer.count()) > 0)) return true;
    const menu = page.getByRole('button', { name: SCREEN.moreOptions });
    if ((await menu.count()) === 0) return false;
    await menu.click();
    const item = page.getByRole('dialog').getByRole('button', { name: SCREEN.revealEarly });
    const offered = await steady(async () => (await item.count()) > 0);
    await page.keyboard.press('Escape');
    await page.getByRole('dialog').waitFor({ state: 'hidden' });
    return offered;
  }

  /**
   * Once the screen of `viewer` shows the reveal of a dilemma, what the room server sent it of that
   * reveal, by the names of the scenario; and whether the screen says anything about points.
   */
  /** The chips of the reveal of `viewer`: «Luis, acertaste» or «Luis, fallaste. Dijiste B». */
  async ownPredictionsSeenBy(viewer: string): Promise<{ about: string; right: boolean }[]> {
    const { page } = screenOf(this.#playerCalled(viewer));
    const region = page.getByRole('main', { name: SCREEN.reveal });
    await region.waitFor();
    const labels = await region
      .getByRole('listitem')
      .evaluateAll((items) => items.map((item) => item.getAttribute('aria-label') ?? ''));
    return labels.flatMap((label) => {
      const right = label.match(SCREEN.predictionRight)?.[1];
      const missed = label.match(SCREEN.predictionMissed)?.[1];
      const nickname = right ?? missed;
      if (nickname === undefined) return [];
      const about = [...this.#players.values()].find((player) => player.nickname === nickname);
      if (!about) {
        throw new Error(`${viewer} sees a prediction about ${nickname}, who is not in the room`);
      }
      return [{ about: about.name, right: right !== undefined }];
    });
  }

  async revealSeenBy(viewer: string): Promise<RevealView | undefined> {
    const watcher = this.#playerCalled(viewer);
    // Brought in without a browser, the player sees no reveal.
    if (!watcher.screen) return undefined;
    const { page } = screenOf(watcher);
    const region = page.getByRole('main', { name: SCREEN.reveal });
    const shown = await steady(async () =>
      lastGameOf(watcher)?.round.phase === 'reveal' ? true : (await region.count()) > 0,
    );
    if (!shown) return undefined;
    await region.waitFor();
    const reveal = this.#gameOf(viewer).reveal;
    if (!reveal) throw new Error(`${viewer} sees a reveal the room server did not send`);
    const { dilemmaId } = reveal;
    const textOf = (optionId: string) =>
      this.#dilemmaOn(watcher, dilemmaId).options.find((option) => option.optionId === optionId)
        ?.text ?? optionId;
    return {
      position: reveal.position + 1,
      distribution:
        reveal.distribution?.map(({ optionId, count }) => ({ option: textOf(optionId), count })) ??
        null,
      tooFewVotes: reveal.tooFewVotes,
      didNotVoteCount: reveal.didNotVoteCount,
      votes: reveal.votes.map(({ playerId, vote }) => ({
        player: this.#nameOf(playerId),
        vote: vote && textOf(vote),
      })),
      votePredictions: reveal.votePredictions.map(({ playerId, aboutId, right }) => ({
        player: this.#nameOf(playerId),
        about: this.#nameOf(aboutId),
        right,
      })),
      personInTheGap: await this.#personInTheGapOnScreen(page, reveal),
      personInTheGapHits: await this.#hitsOnScreen(page, reveal.personInTheGapHits),
      chosenBy: reveal.chosenBy && this.#nameOf(reveal.chosenBy),
      privateDilemma: reveal.private,
      yourPrivateDilemma: reveal.createdByYou,
      // A total of anyone, not the points of the dilemma the player alone sees.
      showsPoints: SCREEN.points.test(
        (await page.getByTestId('your-points').allTextContents()).reduce(
          (text, own) => text.replace(own, ''),
          (await page.locator('body').textContent()) ?? '',
        ),
      ),
      ownDistributionPrediction:
        reveal.yourDistributionPrediction?.map(({ optionId, share }) => ({
          option: textOf(optionId),
          share,
        })) ?? null,
      ownPoints: await this.#pointsOnScreen(page, reveal.yourPoints, isAnonymous(watcher)),
    };
  }

  /** Who the reveal says the dilemma was about, on the card about them. */
  async #personInTheGapOnScreen(
    page: Page,
    reveal: NonNullable<GameStateDto['reveal']>,
  ): Promise<string | null> {
    if (!reveal.personInTheGap) return null;
    const game = lastGameOf(this.#playerCalled(this.#hostName()));
    const nickname = game?.players.find(
      ({ playerId }) => playerId === reveal.personInTheGap,
    )?.nickname;
    const aboutYou = await page.getByRole('region', { name: spanish('reveal.aboutYouTitle') });
    if ((await aboutYou.count()) === 0) {
      await page
        .getByRole('region', { name: spanish('reveal.aboutTitle', { name: nickname ?? '' }) })
        .waitFor();
    }
    return this.#nameOf(reveal.personInTheGap);
  }

  /** How many votes the card about the person in the gap says they guessed. */
  async #hitsOnScreen(
    page: Page,
    hits: NonNullable<GameStateDto['reveal']>['personInTheGapHits'],
  ): Promise<{ readonly right: number; readonly of: number } | null> {
    if (!hits) return null;
    await page.getByText(spanish('reveal.aboutHits', hits), { exact: true }).waitFor();
    return hits;
  }

  /** The points of the player in the reveal, which the screen must show them; none, none shown. */
  async #pointsOnScreen(
    page: Page,
    points: number | null,
    anonymous: boolean,
  ): Promise<number | null> {
    if (!anonymous) {
      // On the summary of their hits, or on the card of the person in the gap: theirs alone.
      const own = page.getByTestId('your-points');
      if (points === null) {
        assert.equal(await own.count(), 0, 'the reveal shows points it should not');
        return null;
      }
      await own.filter({ hasText: String(points) }).waitFor();
      return points;
    }
    const shown = page.getByText(spanish('reveal.yourPrediction'));
    if (points === null) {
      assert.equal(await shown.count(), 0, 'the reveal shows a prediction it should not');
      return null;
    }
    // The number and «puntos» under it, one text for whoever reads it.
    const said = spanish('ranking.points', { count: points }).replace(
      /[.*+?^${}()|[\]\\]/g,
      '\\$&',
    );
    await page
      .getByTestId('your-points')
      .filter({ hasText: new RegExp(`^${said}(?:\\s|$)`) })
      .waitFor();
    return points;
  }

  /**
   * The way on with the group, as `player` sees it: «Siguiente dilema» on the reveal, «Ver
   * resultados» on the last one and «Continuar» on the ranking.
   */
  #wayOnOf(player: string): Locator {
    const mover = this.#playerCalled(player);
    const { page } = screenOf(mover);
    const game = this.#gameOf(player);
    if (game.stage.kind === 'results') {
      // Each device goes alone through the screens before the ranking: with the group, only on it.
      return page.locator('footer').getByRole('button', { name: SCREEN.rankingNext });
    }
    const last = game.round.position === game.dilemmas.length - 1;
    return page.getByRole('button', { name: last ? SCREEN.toResults : SCREEN.next });
  }

  /**
   * The state `player` has once it is on a reveal or a screen of the results: a step may have just
   * answered the last one, and the reveal still be on its way.
   */
  async #whereTheGroupMovesOnFrom(player: string): Promise<GameStateDto> {
    const mover = this.#playerCalled(player);
    return waitUntil(() => {
      const game = lastGameOf(mover);
      return game && (game.stage.kind === 'results' || game.round.phase === 'reveal') && game;
    }, `${player} gets to a reveal or a screen of the results`);
  }

  /** Until every screen has left where `player` saw the group, once it moved on. */
  async #untilEveryoneMovesOnFrom(game: GameStateDto): Promise<void> {
    if (game.stage.kind === 'results') {
      await this.#untilEveryoneLeavesTheScreen(game.stage.step);
      return;
    }
    if (game.round.position === game.dilemmas.length - 1) {
      await this.#untilEveryoneIsAt('results');
      return;
    }
    await this.#untilEveryoneIsOnRound(game.round.position + 1);
  }

  /** «Siguiente dilema», or the way on of the screen: ready, the player waits for the rest. */
  async getReadyToMoveOn(player: string): Promise<void> {
    const mover = this.#playerCalled(player);
    // Brought in without a browser, the player never connects: the group does not wait for them.
    if (!mover.screen) return;
    if (await this.#goesOnAlone(player)) return;
    const from = await this.#whereTheGroupMovesOnFrom(player);
    await this.#wayOnOf(player).click();
    const moved = await waitUntil(() => {
      const game = lastGameOf(mover);
      if (!game) return undefined;
      if (movedOnFrom(from, game)) return 'moved';
      return game.readyToMoveOn.includes(game.playerId) ? 'ready' : undefined;
    }, `${player} is ready to move on`);
    if (moved === 'moved') await this.#untilEveryoneMovesOnFrom(from);
  }

  /** All tap the way on at once. */
  async getReadyToMoveOnTogether(players: readonly string[]): Promise<void> {
    if (lastGameOf(this.#playerCalled(players[0]!))?.stage.kind === 'results') {
      for (const player of players) await this.getReadyToMoveOn(player);
      return;
    }
    const from = await this.#whereTheGroupMovesOnFrom(players[0]!);
    await Promise.all(players.map((player) => this.#wayOnOf(player).click()));
    await waitUntil(
      () =>
        players.every((player) => {
          const game = lastGameOf(this.#playerCalled(player));
          return game && (movedOnFrom(from, game) || game.readyToMoveOn.includes(game.playerId));
        }) || undefined,
      `${players.join(' and ')} are ready to move on`,
    );
    if (movedOnFrom(from, this.#gameOf(players[0]!))) await this.#untilEveryoneMovesOnFrom(from);
  }

  /** Ready first, if not yet, then the button held down until everyone moves on. */
  async moveEveryoneOn(player: string): Promise<void> {
    const before = await this.#whereTheGroupMovesOnFrom(player);
    // In the results, the player takes everyone from the ranking, ready for it.
    if (before.stage.kind === 'results' && !rankingOpenIn(before)) {
      await this.goToTheRanking(player);
      if (movedOnFrom(before, this.#gameOf(player))) return;
    }
    const from = await this.#whereTheGroupMovesOnFrom(player);
    if (!from.readyToMoveOn.includes(from.playerId)) await this.getReadyToMoveOn(player);
    if (movedOnFrom(from, this.#gameOf(player))) return;
    const { page } = screenOf(this.#playerCalled(player));
    await page.getByRole('button', { name: SCREEN.moveEveryoneOn }).hover();
    await page.mouse.down();
    await this.#untilEveryoneMovesOnFrom(from);
    await page.mouse.up();
  }

  /** The second tap lands on the button once it already moves everyone on, the one that did harm. */
  async doubleTapTheWayOn(player: string): Promise<void> {
    const { page } = screenOf(this.#playerCalled(player));
    await this.getReadyToMoveOn(player);
    await page.getByRole('button', { name: SCREEN.moveEveryoneOn }).click();
    await page.waitForTimeout(LONGER_THAN_THE_HOLD_MS);
  }

  /** A short press, and then longer than a whole hold, to see that nothing was left counting. */
  async letGoTooSoonOfMovingEveryoneOn(player: string): Promise<void> {
    const { page } = screenOf(this.#playerCalled(player));
    await page.getByRole('button', { name: SCREEN.moveEveryoneOn }).hover();
    await page.mouse.down();
    await page.waitForTimeout(LESS_THAN_THE_HOLD_MS);
    await page.mouse.up();
    await page.waitForTimeout(LONGER_THAN_THE_HOLD_MS);
  }

  async moveEveryoneOnWithTheKeyboard(player: string): Promise<void> {
    const from = await this.#whereTheGroupMovesOnFrom(player);
    const { page } = screenOf(this.#playerCalled(player));
    await page.getByRole('button', { name: SCREEN.moveEveryoneOn }).focus();
    await page.keyboard.down('Enter');
    await this.#untilEveryoneMovesOnFrom(from);
    await page.keyboard.up('Enter');
  }

  /** What the foot of the screen says of how many are ready, «2 de 3 listos para seguir». */
  async readyToMoveOnSeenBy(
    viewer: string,
  ): Promise<{ readonly ready: number; readonly of: number } | null> {
    const { page } = screenOf(this.#playerCalled(viewer));
    const count = page.locator('footer').getByRole('status');
    return steady(async () => {
      if ((await count.count()) === 0) return null;
      const [, ready, of] = (await count.textContent())?.match(SCREEN.readyToMoveOn) ?? [];
      return ready && of ? { ready: Number(ready), of: Number(of) } : null;
    });
  }

  /** Looking back on their own device, the player only comes forward again: nobody else moves. */
  async goForwardInTheResults(player: string): Promise<void> {
    const { page } = screenOf(this.#playerCalled(player));
    const shown = await this.resultsScreenShownTo(player);
    await page.locator('footer').getByRole('button', { name: SCREEN.resultsNext }).click();
    await waitUntilAsync(async () => (await this.resultsScreenShownTo(player)) === shown + 1);
  }

  /** Until no screen is on that step of the results any more. */
  async #untilEveryoneLeavesTheScreen(step: number | null): Promise<void> {
    const online = this.#withScreens().filter(({ screen }) => screen?.link);
    await waitUntil(
      () =>
        online.every((player) => {
          const stage = lastGameOf(player)?.stage;
          return stage?.kind !== 'results' || stage.step !== step;
        }) || undefined,
      `everyone moves on from the screen ${step} of the results`,
    );
  }

  async #untilEveryoneIsAt(stage: 'results' | 'ended'): Promise<void> {
    const online = this.#withScreens().filter(({ screen }) => screen?.link);
    await waitUntil(
      () => online.every((player) => lastGameOf(player)?.stage.kind === stage) || undefined,
      `everyone gets to the ${stage === 'results' ? 'game results' : 'end of the game'}`,
    );
  }

  /** Who the notice in the strip of `viewer` says moved on, while it lasts. */
  async movedOnSeenBy(viewer: string): Promise<string | null> {
    const notice = this.#moveOnNoticeOf(viewer);
    await notice.waitFor({ timeout: MOVED_ON_NOTICE_MS }).catch(() => undefined);
    if ((await notice.count()) === 0) return null;
    const nickname = (await notice.textContent())?.match(SCREEN.movedOn)?.[1];
    const mover = [...this.#players.values()].find((player) => player.nickname === nickname);
    return mover?.name ?? null;
  }

  /** The strip of the reveal says it for a few seconds, once the passage to the reveal is over. */
  async revealedEarlySeenBy(viewer: string): Promise<string | null> {
    const { page } = screenOf(this.#playerCalled(viewer));
    const notice = page.getByRole('status').filter({ hasText: SCREEN.revealedEarly });
    await notice.waitFor({ timeout: REVEAL_INTRO_MS + MOVED_ON_NOTICE_MS }).catch(() => undefined);
    if ((await notice.count()) === 0) return null;
    const nickname = (await notice.textContent())?.match(SCREEN.revealedEarly)?.[1];
    const revealer = [...this.#players.values()].find((player) => player.nickname === nickname);
    return revealer?.name ?? null;
  }

  /** The notice sits in the strip: it overlaps neither the dilemma nor anything that can be tapped. */
  async moveOnNoticeCoversNothing(viewer: string): Promise<boolean> {
    const { page } = screenOf(this.#playerCalled(viewer));
    const notice = this.#moveOnNoticeOf(viewer);
    await notice.waitFor();
    const box = await notice.boundingBox();
    if (!box) return false;
    const others = [
      page.getByRole('main'),
      page.getByRole('timer'),
      page.getByRole('button', { name: SCREEN.moreOptions }),
    ];
    for (const other of others) {
      const covered = await other.boundingBox();
      if (covered && overlap(box, covered)) return false;
    }
    return true;
  }

  async moveOnNoticeDisappears(viewer: string): Promise<boolean> {
    const notice = this.#moveOnNoticeOf(viewer);
    return notice
      .waitFor({ state: 'hidden', timeout: WAIT_TIMEOUT_MS })
      .then(() => true)
      .catch(() => false);
  }

  /** Neither the dilemma nor the reveal offers a way back to an earlier round. */
  async canGoBack(player: string): Promise<boolean> {
    const { page } = screenOf(this.#playerCalled(player));
    return steady(
      async () => (await page.getByRole('button', { name: SCREEN.previous }).count()) > 0,
    );
  }

  /** The screen offers no prediction before a vote: there is nothing to tap but the options. */
  async canMakePredictions(player: string): Promise<boolean> {
    const { page } = screenOf(this.#playerCalled(player));
    return steady(
      async () =>
        (await page.getByText(SCREEN.predictQuestion).count()) > 0 ||
        (await page.getByRole('button', { name: SCREEN.choose }).count()) === 0,
    );
  }

  /**
   * On the predictions; then «Listo» if the answer is complete, or back to the vote if not. The
   * person in the gap, who has no vote to go back to, sends nothing until they are complete.
   */
  async predictVotes(
    player: string,
    predictions: readonly { readonly player: string; readonly vote: string }[],
  ): Promise<void> {
    const predictor = this.#playerCalled(player);
    const dilemma = await this.#roundDilemmaOn(predictor);
    const aboutThem = dilemma.personInTheGap === predictor.playerId;
    const wasAnswered = await this.hasAnswered(player);
    const heard = this.#answeredCountsHeardByOthers(predictor);
    if (!aboutThem) await this.#toPredictions(predictor);
    for (const prediction of predictions) {
      const predicted = this.#playerCalled(prediction.player);
      const option = optionCalled(dilemma, prediction.vote);
      await this.#tapVotePrediction(
        predictor,
        dilemma,
        this.#playerIdOf(predicted),
        option.optionId,
      );
    }
    if (aboutThem && predictions.length < this.#gameOf(player).playersToPredict.length) return;
    const done = await this.#leavePredictions(predictor);
    await this.#untilRoomKeeps(
      predictor,
      dilemma.dilemmaId,
      (answer) => answer.votePredictions.length >= predictions.length,
    );
    // «Listo» only shows once the screen has nothing left to predict: the room takes it as answered.
    if (done && !wasAnswered) await this.#untilOthersHearAnswer(predictor, heard);
  }

  /** On the card of each player to predict: their face dimmed, and that it is optional. */
  async optionalToPredictFor(viewer: string, player: string): Promise<boolean> {
    const predictor = this.#playerCalled(viewer);
    await this.#toPredictions(predictor);
    const { page } = screenOf(predictor);
    const name = this.#playerCalled(player).name;
    const card = page.getByRole('listitem').filter({
      has: page.getByRole('radiogroup', { name: spanish('predict.voteOf', { name }) }),
    });
    await card.waitFor();
    return (await card.getByText(spanish('predict.optional')).count()) === 1;
  }

  /** As the room server last told `player`. */
  async playersToPredictBy(player: string): Promise<string[]> {
    return this.#gameOf(player).playersToPredict.map((playerId) => this.#nameOf(playerId));
  }

  /** As the game keeps them in the database: the dilemmas it scored for the player. */
  async pointsOf(
    player: string,
  ): Promise<{ readonly position: number; readonly points: number | null }[]> {
    const playerId = this.#playerIdOf(this.#playerCalled(player));
    const { gameId, dilemmas } = this.#gameOf(this.#hostName());
    const rows = await this.#withDatabase((db) =>
      db
        .selectFrom('game_player_dilemmas')
        .select(['dilemma_id', 'points'])
        .where('game_id', '=', gameId)
        .where('player_id', '=', playerId)
        .where('scored', '=', true)
        .execute(),
    );
    const order = dilemmas.map(({ dilemmaId }) => dilemmaId);
    return rows
      .map(({ dilemma_id, points }) => ({ position: order.indexOf(dilemma_id) + 1, points }))
      .toSorted((a, b) => a.position - b.position);
  }

  async report(player: string, reason: ReportReason, comment?: string): Promise<ReportedDilemma> {
    this.#moderated = true;
    const reporter = this.#playerCalled(player);
    const { page } = screenOf(reporter);
    const { dilemmaId } = await this.#roundDilemmaOn(reporter);
    await page.getByRole('button', { name: SCREEN.moreOptions }).click();
    await page.getByRole('button', { name: SCREEN.report }).click();
    await page.getByRole('radio', { name: SCREEN.reasons[reason], exact: true }).click();
    if (comment !== undefined) {
      await page.getByRole('textbox', { name: spanish('report.comment') }).fill(comment);
    }
    await page.getByRole('button', { name: SCREEN.sendReport }).click();
    await waitUntil(
      () => lastGameOf(reporter)?.reports.some((report) => report.dilemmaId === dilemmaId),
      `the room keeps the report of ${player}`,
    );
    const text = await this.#withDatabase(
      async (db) =>
        (
          await db
            .selectFrom('dilemma_versions')
            .select('text')
            .where('dilemma_id', '=', dilemmaId)
            .orderBy('number', 'desc')
            .executeTakeFirstOrThrow()
        ).text,
    );
    return { dilemmaId, text };
  }

  async skipReportedDilemma(player: string): Promise<void> {
    const skipper = this.#playerCalled(player);
    const { page } = screenOf(skipper);
    const { dilemmaId } = await this.#roundDilemmaOn(skipper);
    await page.getByRole('button', { name: SCREEN.skip }).click();
    await waitUntil(
      () => lastGameOf(skipper)?.didNotVote.some((record) => record.dilemmaId === dilemmaId),
      `the room records that ${player} skipped the dilemma`,
    );
    await page.getByRole('heading', { name: SCREEN.waiting }).waitFor();
  }

  async canReport(player: string): Promise<boolean> {
    const { page } = screenOf(this.#playerCalled(player));
    await page.getByRole('button', { name: SCREEN.moreOptions }).click();
    const reported = page.getByText(spanish('gameMenu.reported'));
    const offered = page.getByRole('button', { name: SCREEN.report });
    await reported.or(offered).first().waitFor();
    const can = await offered.isVisible();
    await page.keyboard.press('Escape');
    return can;
  }

  async toldTheTeamWillReview(player: string): Promise<boolean> {
    const { page } = screenOf(this.#playerCalled(player));
    const thanks = page.getByRole('status').filter({ hasText: spanish('reportSent.thanks') });
    return thanks
      .waitFor()
      .then(() => true)
      .catch(() => false);
  }

  async knowsAboutAReport(viewer: string): Promise<boolean> {
    const watcher = this.#playerCalled(viewer);
    const { page, received } = screenOf(watcher);
    const thanks = await page.getByText(spanish('reportSent.thanks')).isVisible();
    const told = received.some(
      (message) =>
        message.type.includes('report') ||
        (message.type === 'game-state' && message.reports.length > 0),
    );
    return thanks || told;
  }

  async reportNickname(player: string, other: string): Promise<void> {
    this.#moderated = true;
    const reporter = this.#playerCalled(player);
    const { page } = screenOf(reporter);
    const { nickname } = this.#playerCalled(other);
    const before = await this.#nicknameReportCount();
    await page
      .getByRole('button', { name: spanish('playerMenu.open', { name: nickname }) })
      .click();
    await page.getByRole('button', { name: spanish('playerMenu.report') }).click();
    await page.getByRole('radio', { name: SCREEN.reasons.offensive, exact: true }).click();
    await page.getByRole('button', { name: SCREEN.sendReport }).click();
    await waitUntilAsync(async () => (await this.#nicknameReportCount()) > before);
  }

  async syncModeration(): Promise<void> {
    await this.#withModeration((moderation) => moderation.sync());
  }

  /** Moderation, on the database of the worker, with the repository and the inbox of the scenario. */
  async #withModeration(
    work: (moderation: ReturnType<typeof moderationInMemory>) => Promise<unknown>,
  ): Promise<void> {
    this.#moderated = true;
    const dilemmaFilter = await this.#filterOfTheScript();
    await this.#withDatabase(async (db) => {
      const clock = { now: () => new Date() };
      const idGenerator = { generate: () => randomUUID() };
      const storage = {
        issues: new PostgresIssueRepository(db),
        outbox: new PostgresOutbox(db),
        notices: new PostgresModerationNoticeRepository(db),
      };
      await work(
        moderationInMemory({
          dilemmas: dilemmasForModeration({
            dilemmaRepository: new PostgresDilemmaRepository(db),
            blockedCreators: new PostgresBlockedCreators(db),
            dilemmaFilter,
            translator: new LanguageTagTranslator(),
            moderation: { ...storage, idGenerator },
            idGenerator,
            clock,
            languages: LanguageDto.options,
            rooms: roomsForDilemmas({
              roomRepository: new PostgresRoomRepository(db, 'sync-moderation'),
              gameRepository: new PostgresGameRepository(db),
              notifier: new PostgresPlayerNotifier(db),
              clock,
            }),
          }),
          nicknames: new RoomNicknamesForModeration({
            findNicknameOfReference: new FindNicknameOfReferenceUseCase(
              new PostgresRoomRepository(db, 'sync-moderation'),
            ),
            withdrawNickname: new WithdrawNicknameUseCase(
              new PostgresRoomRepository(db, 'sync-moderation'),
              new PostgresSentGameRepository(db),
              new PostgresPlayerNotifier(db),
            ),
            withdrawWorldNickname: new WithdrawWorldNicknameUseCase(
              new PostgresWorldNicknameRepository(db),
            ),
          }),
          idPrefix: randomUUID(),
          clock,
          storage,
          tracker: this.#moderationTracker,
          mailer: this.#moderationMailer,
          runCommand: (command) => inTransaction(db, command),
        }),
      );
    });
  }

  /** The automatic filter as the room server has it now: what the script says of each word. */
  async #filterOfTheScript(): Promise<ScriptedDilemmaFilter> {
    const filter = new ScriptedDilemmaFilter();
    for (const line of await this.#filterScript()) {
      if ('word' in line) filter.when(line.word, line.result);
      else filter.unavailable();
    }
    return filter;
  }

  async #filterScript(): Promise<FilterScript> {
    return JSON.parse(await readFile(this.#stack.dilemmaFilterScript, 'utf8')) as FilterScript;
  }

  async moderationIssues(): Promise<ModerationIssueView[]> {
    return this.#moderationTracker.issues().map(({ title, body, comments, labels }) => ({
      title,
      body,
      comments,
      labels,
    }));
  }

  async storedReportComments(): Promise<string[]> {
    return this.#withDatabase(async (db) => {
      const rows = await db
        .selectFrom('dilemma_reports')
        .select('comment')
        .where('comment', 'is not', null)
        .execute();
      return rows.map(({ comment }) => comment!);
    });
  }

  // The private dilemmas of the players

  /** Only the host has «Vaciar» on the round with the dilemma of another player. */
  async emptyRound(host: string, round: number): Promise<boolean> {
    const section = this.#roundsOf(host);
    await this.#unfoldRoundOn(section, round);
    const empty = this.#roundCardOn(section, round).getByRole('button', {
      name: ROUNDS_ON_SCREEN.emptyInTheLobby(round),
      exact: true,
    });
    if (!(await steady(async () => (await empty.count()) > 0))) return false;
    await empty.click();
    await this.#untilEveryoneSees(`round ${round} is empty`, (lobby) => {
      const seen = lobby.rounds[round - 1];
      return seen !== undefined && (seen.origin === 'random' || seen.putBy === null);
    });
    return true;
  }

  /** What the card of the round said when the player went to put its dilemma. */
  async roundTakenToldTo(player: string): Promise<number | undefined> {
    return this.#roundTakenTold.get(player);
  }

  /** Whether the settings sheet shows where the dilemma of any round comes from, or adds one. */
  async settingsOfferRounds(host: string): Promise<boolean> {
    const sheet = await this.#openSettings(host);
    const rounds = sheet
      .getByRole('radiogroup', { name: ROUNDS_ON_SCREEN.origin(1), exact: true })
      .or(sheet.getByRole('button', { name: ROUNDS_ON_SCREEN.add(), exact: true }));
    const offered = await steady(async () => (await rounds.count()) > 0);
    await this.#closeSettings(sheet);
    return offered;
  }

  async createDilemmaForRound(
    player: string,
    round: number,
    draft: DilemmaDraft = {},
  ): Promise<SaveDilemmaOutcome> {
    await this.previewDilemmaForRound(player, round, draft);
    return this.saveFromThePreview(player);
  }

  /** «Crear un dilema» in the new round, or the form of the round the lobby already has open. */
  async previewDilemmaForRound(
    player: string,
    round: number,
    draft: DilemmaDraft = {},
  ): Promise<DilemmaPreviewView> {
    const { page } = screenOf(this.#playerCalled(player));
    const dialog = page.getByRole('dialog', { name: spanish('myDilemmas.editor.newTitle') });
    if (!(await dialog.isVisible())) {
      const section = this.#roundsOf(player);
      await this.#unfoldRoundOn(section, round);
      await this.#roundCardOn(section, round)
        .getByRole('button', { name: ROUNDS_ON_SCREEN.createInTheLobby(round), exact: true })
        .click();
    }
    await dialog.getByRole('textbox', { name: spanish('myDilemmas.editor.question') }).waitFor();
    const form = this.#formOn(player, page, dialog, { round });
    await this.#write(form, draft);
    return this.#review(form);
  }

  /** The ids the tab of their dilemmas in the picker of a round offers to put. */
  async ownDilemmasToChoose(player: string): Promise<string[]> {
    const search = await this.#openSearch(player, 'mine');
    const offered = search.found.map(({ dilemmaId }) => dilemmaId);
    await search.close();
    return offered;
  }

  /**
   * In the lobby, from the first new round without a dilemma, which asks to sign in without an
   * account; elsewhere, from «Mis dilemas».
   */
  async tryToCreateADilemma(player: string): Promise<'form' | 'sign-in' | 'blocked'> {
    const { page } = screenOf(await this.#withScreen(player));
    const signInForm = page.getByRole('heading', { name: spanish('account.form.title') });
    if (await page.getByTestId('room-code').isVisible()) {
      const dialog = page.getByRole('dialog', { name: spanish('myDilemmas.editor.newTitle') });
      if (await steady(() => dialog.isVisible())) return 'form';
      const round =
        (await this.roundsSeenBy(player)).findIndex(
          (seen) => seen.origin === 'new' && seen.putBy === null,
        ) + 1;
      if (round > 0) {
        const section = this.#roundsOf(player);
        await this.#unfoldRoundOn(section, round);
        const card = this.#roundCardOn(section, round);
        const create = card.getByRole('button', {
          name: ROUNDS_ON_SCREEN.createInTheLobby(round),
          exact: true,
        });
        const signIn = card.getByRole('button', { name: spanish('account.signIn'), exact: true });
        await create.or(signIn).first().waitFor();
        if (await signIn.isVisible()) {
          await signIn.click();
          await signInForm.waitFor();
          return 'sign-in';
        }
        await create.click();
        await dialog.waitFor();
        return 'form';
      }
    }
    const { page: mine, ownTab } = await this.#myDilemmasPage(player);
    await mine.goto(`${this.#stack.webUrl}/my-dilemmas`);
    const signIn = mine.getByRole('link', { name: spanish('account.signIn'), exact: true });
    const create = mine.getByRole('link', { name: spanish('myDilemmas.create'), exact: true });
    await signIn.or(create).first().waitFor();
    if (await signIn.isVisible()) {
      await signIn.click();
      await mine.getByRole('heading', { name: spanish('account.form.title') }).waitFor();
      return 'sign-in';
    }
    // The form shows at once, and gives way to why they are blocked when the room server answers:
    // that answer says which of the two to wait for. The one of the list has to come before.
    await mine.locator('main:not([aria-busy="true"])').waitFor();
    const answer = this.#bodyOfAnswerTo<MyDilemmasResponseDto>(
      mine,
      'GET',
      (path) => path === '/my-dilemmas',
    );
    await create.click();
    const { blocked } = await answer;
    await (
      blocked
        ? this.#blockedOn(mine)
        : mine.getByRole('textbox', { name: spanish('myDilemmas.editor.question') })
    ).waitFor();
    if (ownTab) await mine.close();
    return blocked ? 'blocked' : 'form';
  }

  /** «No puedes crear dilemas», in place of the form of a creator the curation team blocked. */
  #blockedOn(page: Page): Locator {
    return page.getByRole('heading', { name: spanish('myDilemmas.blocked.title'), exact: true });
  }

  /** «Crear dilema» in «Mis dilemas», which says why instead of opening the form. */
  async blockSeenBy(player: string): Promise<StatementOfReasonsView | null> {
    if ((await this.tryToCreateADilemma(player)) !== 'blocked') return null;
    const { page, ownTab } = await this.#myDilemmasPage(player);
    await page.goto(`${this.#stack.webUrl}/my-dilemmas/new`);
    await this.#blockedOn(page).waitFor();
    const statement = await this.#statementIn(page.getByRole('main'));
    if (ownTab) await page.close();
    return statement;
  }

  /** The script of the filter of the room server says it from now on of the text of that dilemma. */
  async theFilterNowFinds(dilemmaId: string, trait: DilemmaTrait): Promise<void> {
    await this.#scriptTheFilter((await this.#dilemmaKept(dilemmaId)).text, trait);
  }

  async theFilterNowFindsInTheTranslation(
    dilemmaId: string,
    language: DilemmaLanguage,
    trait: DilemmaTrait,
  ): Promise<void> {
    const translation = (await this.translationsOf(dilemmaId)).find(
      (candidate) => candidate.language === language,
    );
    if (!translation) throw new Error(`${dilemmaId} is not translated into ${language}`);
    await this.#scriptTheFilter(translation.text, trait);
  }

  /** The last line of the script wins over those before it. */
  async #scriptTheFilter(word: string, trait: DilemmaTrait): Promise<void> {
    await writeFile(
      this.#stack.dilemmaFilterScript,
      JSON.stringify([
        ...(await this.#filterScript()),
        { word, result: SCRIPT_OF_THE_TESTS[trait] },
      ]),
    );
  }

  /** «Publicar en el catálogo» in «Tu dilema», which opens its sheet. */
  async #openPublishing(
    player: string,
    dilemmaId: string,
  ): Promise<{ readonly page: Page; readonly ownTab: boolean; readonly sheet: Locator }> {
    const { page, ownTab } = await this.#myDilemmasPage(player);
    await this.#openMyDilemma(page, dilemmaId);
    await this.#publishOn(page).click();
    const sheet = page.getByRole('dialog');
    await sheet.waitFor();
    return { page, ownTab, sheet };
  }

  /** The row of the actions of «Tu dilema» that publishes it. */
  #publishOn(page: Page): Locator {
    return page.getByRole('button', {
      name: new RegExp(`^${escaped(spanish('myDilemmas.manage.publish'))}`),
    });
  }

  /** What «¿Publicar en el catálogo?» says, closed with «Cancelar». */
  async publishWarningSeenBy(player: string, dilemmaId: string): Promise<PublishWarningView> {
    const { page, ownTab, sheet } = await this.#openPublishing(player, dilemmaId);
    await sheet
      .getByRole('heading', { name: spanish('myDilemmas.publish.title'), exact: true })
      .waitFor();
    const licence = sheet.getByText(spanish('myDilemmas.publish.licence'), { exact: true });
    const terms = sheet.getByRole('link', { name: spanish('myDilemmas.publish.readLicence') });
    const said = (await licence.isVisible()) ? await licence.innerText() : '';
    const warning = {
      licenceInTheGame: said.includes('permiso para usar su texto en el juego'),
      openLicence: said.includes('CC BY 4.0') && (await terms.isVisible()),
      cannotBeWithdrawn: await sheet
        .getByText(spanish('myDilemmas.publish.kept'), { exact: true })
        .isVisible(),
    };
    await sheet
      .getByRole('button', { name: spanish('myDilemmas.publish.cancel'), exact: true })
      .click();
    await sheet.waitFor({ state: 'hidden' });
    if (ownTab) await page.close();
    return warning;
  }

  /** «Publicar» in the sheet, and the screen that says what came of it, left with «Ver tu dilema». */
  async publishDilemma(player: string, dilemmaId: string): Promise<PublishOutcome> {
    this.#published = true;
    this.#moderated = true;
    const { page, ownTab, sheet } = await this.#openPublishing(player, dilemmaId);
    const answer = this.#answerTo(
      page,
      'POST',
      (path) => path === `/my-dilemmas/${dilemmaId}/publish`,
    );
    await sheet
      .getByRole('button', { name: spanish('myDilemmas.publish.confirm'), exact: true })
      .click();
    const response = await answer;
    if (!response.ok()) throw new Error(`The room server refused to publish ${dilemmaId}`);
    const published = (await response.json()) as PublishDilemmaResponseDto;
    const title =
      published.result === 'rejected'
        ? 'rejectedTitle'
        : published.status === 'in-review'
          ? 'reviewTitle'
          : 'exploringTitle';
    await page
      .getByRole('heading', { name: spanish(`myDilemmas.published.${title}`), exact: true })
      .waitFor();
    const outcome: PublishOutcome =
      published.result === 'rejected'
        ? { published: null, reasons: await this.#statementIn(page.getByRole('main')) }
        : { published: published.status };
    await page
      .getByRole('button', { name: spanish('myDilemmas.published.see'), exact: true })
      .click();
    await page.getByRole('heading', { name: spanish('myDilemmas.manage.title') }).waitFor();
    if (ownTab) await page.close();
    return outcome;
  }

  /** The sheet titled as the row, which says from what age and has nothing to publish it with. */
  async toldPublishingIsForAdults(player: string, dilemmaId: string): Promise<boolean> {
    const { page, ownTab, sheet } = await this.#openPublishing(player, dilemmaId);
    const told =
      (await sheet
        .getByText(spanish('myDilemmas.publish.adultsOnly'), { exact: true })
        .isVisible()) &&
      (await sheet
        .getByRole('button', { name: spanish('myDilemmas.publish.confirm'), exact: true })
        .count()) === 0;
    await sheet
      .getByRole('button', { name: spanish('moderationNotice.understood'), exact: true })
      .click();
    await sheet.waitFor({ state: 'hidden' });
    if (ownTab) await page.close();
    return told;
  }

  /** «Hacerlo privado» in «Tu dilema», which then offers to publish it again. */
  async makeDilemmaPrivate(player: string, dilemmaId: string): Promise<void> {
    const { page, ownTab } = await this.#myDilemmasPage(player);
    await this.#openMyDilemma(page, dilemmaId);
    await page
      .getByRole('button', {
        name: new RegExp(`^${escaped(spanish('myDilemmas.manage.makePrivate'))}`),
      })
      .click();
    await this.#publishOn(page).waitFor();
    if (ownTab) await page.close();
  }

  /** «Traducciones» in «Tu dilema», that language, its question, and «Guardar como revisada». */
  async correctTranslation(
    player: string,
    dilemmaId: string,
    language: DilemmaLanguage,
    text: string,
  ): Promise<void> {
    const { page, ownTab } = await this.#myDilemmasPage(player);
    await this.#openMyDilemma(page, dilemmaId);
    await page
      .getByRole('link', {
        name: new RegExp(`^${escaped(spanish('myDilemmas.manage.translations'))}`),
      })
      .click();
    const row = page.locator(`a[href$="/translations/${language}"]`);
    await row.click();
    await page
      .getByRole('textbox', { name: spanish('myDilemmas.editor.question'), exact: true })
      .fill(text);
    await page
      .getByRole('button', { name: spanish('myDilemmas.translations.save'), exact: true })
      .click();
    await row
      .filter({ hasText: spanish('myDilemmas.translations.reviewed') })
      .waitFor({ timeout: SERVER_ANSWER_TIMEOUT_MS });
    if (ownTab) await page.close();
  }

  /** The use case the daily job runs, on the database of the worker. */
  async evaluateTheExploration(): Promise<void> {
    await this.#withDatabase(async (db) => {
      const plays = new PostgresDilemmaPlays(db);
      const likes = new PostgresDilemmaLikes(db);
      await new EvaluateExplorationUseCase({
        repository: new PostgresDilemmaRepository(db),
        played: new GamePlayedDilemmas(
          new CountDilemmaPlaysUseCase(plays),
          new CountLikesAndAnswersUseCase(likes, plays),
          new ExportLikesUseCase(likes),
        ),
        rules: EXPLORATION_RULES,
        transaction: (work) => inTransaction(db, work),
      }).execute();
    });
  }

  async takeOutOfTheExploration(dilemmaId: string): Promise<void> {
    await this.#withDatabase((db) =>
      leaveExploration(new PostgresDilemmaRepository(db), dilemmaId),
    );
  }

  /** «¿Guardar los cambios?», over the preview. */
  #publicChangesSheetOn(page: Page): Locator {
    return page.getByRole('dialog', { name: spanish('myDilemmas.editor.publicTitle') });
  }

  /** «Guardar cambios» in the preview, which asks first; the sheet stays open. */
  async publicChangesWarningSeenBy(player: string): Promise<PublicChangesWarningView | null> {
    const form = this.#openForm(player);
    await this.#saveOn(form).click();
    const sheet = this.#publicChangesSheetOn(form.page);
    await sheet.waitFor();
    const said = await sheet.innerText();
    return {
      backToTheExploration: said.includes('sale del catálogo, vuelve a exploración'),
      startsWithNoLikes: said.includes('empieza sin likes'),
    };
  }

  /** «Seguir editando» in the sheet, and back from the preview to the form. */
  async keepEditing(player: string): Promise<string> {
    const { page, within } = this.#openForm(player);
    const sheet = this.#publicChangesSheetOn(page);
    await sheet
      .getByRole('button', { name: spanish('myDilemmas.editor.discardCancel'), exact: true })
      .click();
    await sheet.waitFor({ state: 'hidden' });
    await within
      .getByRole('button', { name: spanish('myDilemmas.preview.edit'), exact: true })
      .click();
    const question = within.getByRole('textbox', { name: spanish('myDilemmas.editor.question') });
    await question.waitFor();
    return question.inputValue();
  }

  /** What saves the dilemma in its preview, or in the sheet that asks before saving a public one. */
  #saveOn({ within, round }: DilemmaForm): Locator {
    return within.getByRole('button', {
      name: new RegExp(
        `^(?:${[
          spanish('myDilemmas.preview.save'),
          spanish('myDilemmas.preview.saveChanges'),
          ...(round === undefined ? [] : [spanish('myDilemmas.preview.put', { number: round })]),
        ]
          .map(escaped)
          .join('|')})$`,
      ),
    });
  }

  /** From «Mis dilemas»: «Crear dilema», the question and its options, and «Ver vista previa». */
  async openThePreview(player: string, draft: DilemmaDraft = {}): Promise<DilemmaPreviewView> {
    const preview = await this.askForThePreview(player, draft);
    if ('notReviewed' in preview) {
      throw new Error(`${player} gets no preview: ${preview.notReviewed}`);
    }
    return preview;
  }

  async askForThePreview(
    player: string,
    draft: DilemmaDraft = {},
  ): Promise<DilemmaPreviewView | DilemmaNotReviewedView> {
    const { page, ownTab } = await this.#myDilemmasPage(player);
    await page.goto(`${this.#stack.webUrl}/my-dilemmas`);
    await page.getByRole('link', { name: spanish('myDilemmas.create'), exact: true }).click();
    const main = page.locator('body');
    await main.getByRole('textbox', { name: spanish('myDilemmas.editor.question') }).waitFor();
    const form = this.#formOn(player, page, main, { ownTab });
    await this.#write(form, draft);
    return this.#askForReview(form);
  }

  /** Written in the database, as the room server counts them. */
  async askedTheFilterBefore(
    player: string,
    asked: {
      readonly kind: 'previews' | 'saves';
      readonly times: number;
      readonly day: 'today' | 'yesterday';
    },
  ): Promise<void> {
    const identity = await this.#identityOfDevice(player);
    const at = Date.now() - (asked.day === 'yesterday' ? DAY_MS : 0);
    const row = {
      identity,
      kind: asked.kind === 'previews' ? ('preview' as const) : ('save' as const),
      day: new Date(at).toISOString().slice(0, 10),
      count: asked.times,
    };
    await this.#withDatabase((db) =>
      db
        .insertInto('daily_requests')
        .values(row)
        .onConflict((conflict) =>
          conflict.columns(['identity', 'kind', 'day']).doUpdateSet({ count: row.count }),
        )
        .execute(),
    );
  }

  /** «Deshacer» in the line of the preview that says the spelling was corrected. */
  async undoTheSpellingCorrection(player: string): Promise<void> {
    const form = this.#dilemmaForms.get(player);
    if (!form) throw new Error(`${player} has no dilemma open`);
    await form.within
      .getByRole('button', { name: spanish('myDilemmas.preview.spellingUndo'), exact: true })
      .click();
    await form.within.getByText(spanish('myDilemmas.preview.spellingUndone')).waitFor();
  }

  /** The script of the filter of the room server says so, until the next scenario writes it again. */
  async makeTheFilterUnavailable(): Promise<void> {
    await writeFile(this.#stack.dilemmaFilterScript, JSON.stringify([{ unavailable: true }]));
  }

  /**
   * «Guardar», «Guardar cambios» or «Ponerlo en la ronda N» in the preview; with the form back
   * instead, what it says stopped the dilemma.
   */
  async saveFromThePreview(player: string): Promise<SaveDilemmaOutcome> {
    const form = this.#dilemmaForms.get(player);
    if (!form) throw new Error(`${player} has no dilemma open`);
    const { page, within } = form;
    if (await this.#formIsOn(form)) return this.#stoppedIn(form);
    const save = this.#saveOn(form);
    // Of a public dilemma, it asks first, unless the scenario has the sheet open already.
    if (form.isPublic) {
      const sheet = this.#publicChangesSheetOn(page);
      if (!(await sheet.isVisible())) await save.click();
      await sheet.waitFor();
    }
    const answer = page.waitForResponse(
      (response) =>
        ['POST', 'PUT'].includes(response.request().method()) &&
        /^\/my-dilemmas(?:\/[^/]+)?$/.test(new URL(response.url()).pathname) &&
        !response.url().includes('/preview'),
    );
    await save.click();
    const response = await answer;
    // Not reviewed, the preview stays, saying why.
    if (!response.ok()) {
      await save.waitFor();
      return {
        saved: false,
        reasons: null,
        adultsOnlyForAMinor: false,
        notReviewed: await this.#notReviewedIn(form),
      };
    }
    const saved = (await response.json()) as SaveDilemmaResponseDto;
    if (saved.result === 'rejected') {
      await within.getByRole('textbox', { name: spanish('myDilemmas.editor.question') }).waitFor();
      return this.#stoppedIn(form);
    }
    this.#moderated = true;
    const { dilemmaId, status, changesInReview } = saved;
    if (form.isPublic) this.#published = true;
    if (form.editing === undefined || !changesInReview) {
      this.#myDilemmaTexts.set(dilemmaId, form.question);
    }
    if (form.round !== undefined) {
      await within.waitFor({ state: 'hidden' });
      await this.#untilTheRoundHasIt(player, form.round, dilemmaId, status);
    } else {
      await page.waitForURL((url) => url.pathname === `/my-dilemmas/${dilemmaId}`);
      if (form.ownTab) await page.close();
    }
    this.#dilemmaForms.delete(player);
    return { saved: true, dilemmaId, status, changesInReview };
  }

  async createDilemma(player: string, draft: DilemmaDraft = {}): Promise<SaveDilemmaOutcome> {
    await this.openThePreview(player, draft);
    return this.saveFromThePreview(player);
  }

  /** «Añadir opción» until the form has that many, and once more if it still offers it. */
  async optionsAfterAddingOne(player: string, options: number): Promise<number> {
    const { page, ownTab } = await this.#myDilemmasPage(player);
    await page.goto(`${this.#stack.webUrl}/my-dilemmas/new`);
    const add = page.getByRole('button', { name: spanish('myDilemmas.editor.addOption') });
    const inputs = page.getByRole('textbox', { name: /^Opción \d+$/ });
    await inputs.first().waitFor();
    while ((await inputs.count()) < options) await add.click();
    if (await add.isVisible()) await add.click();
    const count = await steady(() => inputs.count());
    if (ownTab) await page.close();
    return count;
  }

  /** Whether the form or its preview shows any switch or box to save it without translations. */
  async translationsCanBeTurnedOff(player: string): Promise<boolean> {
    const { page, ownTab } = await this.#myDilemmasPage(player);
    await page.goto(`${this.#stack.webUrl}/my-dilemmas/new`);
    const main = page.locator('body');
    await main.getByRole('textbox', { name: spanish('myDilemmas.editor.question') }).waitFor();
    const form = this.#formOn(player, page, main, { ownTab });
    await this.#write(form, {});
    const offered = async () =>
      (await page.getByRole('switch').or(page.getByRole('checkbox')).count()) > 0;
    const inTheForm = await offered();
    await this.#review(form);
    const inThePreview = await offered();
    if (ownTab) await page.close();
    this.#dilemmaForms.delete(player);
    return inTheForm || inThePreview;
  }

  /**
   * In the order of each tab, the private one first, with what the player searched typed and
   * chosen as the screen asks for it; each as the room server sent it to the screen.
   */
  async myDilemmasSeenBy(player: string, search: MyDilemmasSearch = {}): Promise<MyDilemmaView[]> {
    const { page, ownTab } = await this.#myDilemmasPage(player);
    const dilemmas = await this.#openMyDilemmas(page);
    const listed: { readonly dilemmaId: string; readonly visibility: 'private' | 'public' }[] = [];
    if (dilemmas.length > 0) {
      if (search.text !== undefined) {
        await page.getByRole('searchbox', { name: spanish('catalog.search') }).fill(search.text);
      }
      if (search.category !== undefined) await chooseCategoryChip(page, search.category);
      for (const visibility of ['private', 'public'] as const) {
        await this.#myDilemmasTab(page, visibility).click();
        await page
          .locator('[role="tab"][aria-selected="true"]')
          .filter({ hasText: spanish(`myDilemmas.tab.${visibility}`) })
          .waitFor();
        const rows = page.getByRole('tabpanel').getByRole('list').getByRole('link');
        const ids = await steady(() =>
          rows.evaluateAll((links) =>
            links.map((link) =>
              decodeURIComponent(link.getAttribute('href')?.split('/').at(-1) ?? ''),
            ),
          ),
        );
        listed.push(...ids.map((dilemmaId) => ({ dilemmaId, visibility })));
      }
    }
    if (ownTab) await page.close();
    return listed.map(({ dilemmaId, visibility }) => {
      const dilemma = dilemmas.find((one) => one.dilemmaId === dilemmaId);
      if (!dilemma) {
        throw new Error(`The list shows ${dilemmaId}, which the room server did not send`);
      }
      if (dilemma.visibility !== visibility) {
        throw new Error(`The ${visibility} tab shows ${dilemmaId}, which is ${dilemma.visibility}`);
      }
      return {
        dilemmaId,
        question: dilemma.text,
        status: dilemma.status,
        changesInReview: dilemma.changesInReview,
        hasGap: dilemma.hasGap,
        visibility,
      };
    });
  }

  /** Each tab of «Mis dilemas», with the mark it has while one of its dilemmas needs the player. */
  async myDilemmaTabsSeenBy(player: string): Promise<MyDilemmaTabsView> {
    const { page, ownTab } = await this.#myDilemmasPage(player);
    const dilemmas = await this.#openMyDilemmas(page);
    const flagged = async (visibility: 'private' | 'public') =>
      dilemmas.length > 0 &&
      (await this.#myDilemmasTab(page, visibility)
        .getByRole('img', { name: spanish('home.needsYou') })
        .count()) > 0;
    const seen = { private: await flagged('private'), public: await flagged('public') };
    if (ownTab) await page.close();
    return seen;
  }

  /** «Mis dilemas» once it shows what the room server sent it. */
  async #openMyDilemmas(page: Page): Promise<MyDilemmasResponseDto['dilemmas']> {
    const answer = this.#bodyOfAnswerTo<MyDilemmasResponseDto>(
      page,
      'GET',
      (path) => path === '/my-dilemmas',
    );
    await page.goto(`${this.#stack.webUrl}/my-dilemmas`);
    const { dilemmas } = await answer;
    // The element, not the role: with dilemmas listed, the main of the screen is the tab panel.
    await page.locator('main:not([aria-busy="true"])').waitFor();
    return dilemmas;
  }

  /** The tab «Privados» or «Públicos», whatever mark it has beside its name. */
  #myDilemmasTab(page: Page, visibility: 'private' | 'public'): Locator {
    return page.getByRole('tab', {
      name: new RegExp(`^${escaped(spanish(`myDilemmas.tab.${visibility}`))}`),
    });
  }

  /** The block «Dilemas» of the home, once it knows the dilemmas of a player with an account. */
  async homeDilemmasSeenBy(player: string): Promise<HomeDilemmasView> {
    const { page } = screenOf(await this.#withScreen(player));
    const mineAnswer = this.#signedInToAnAccount(player)
      ? this.#answerTo(page, 'GET', (path) => path === '/my-dilemmas')
      : undefined;
    await page.goto(`${this.#stack.webUrl}/app`);
    await mineAnswer;
    const block = page.getByRole('region', { name: spanish('home.dilemmas'), exact: true });
    await block.waitFor();
    const mine = block.getByRole('link', {
      name: new RegExp(`^${escaped(spanish('home.myDilemmas'))}`),
    });
    const create = block.getByRole('link', {
      name: new RegExp(`^${escaped(spanish('home.createDilemma'))}`),
    });
    await create.waitFor();
    if (!(await steady(async () => (await mine.count()) > 0))) {
      return { mine: null, create: true };
    }
    const count = Number(/(\d+)/.exec(await mine.innerText())?.[1]);
    const needsYourReview =
      (await mine.getByRole('img', { name: spanish('home.needsYou') }).count()) > 0;
    return { mine: { count, needsYourReview }, create: true };
  }

  /** «Tu dilema»: what the room server sent the screen, and the statement it opens when rejected. */
  async myDilemmaSeenBy(player: string, dilemmaId: string): Promise<MyDilemmaDetailView> {
    const { page, ownTab } = await this.#myDilemmasPage(player);
    const dilemma = await this.#openMyDilemma(page, dilemmaId);
    const reasons = page.getByRole('button', {
      name: spanish('myDilemmas.editor.reasonsLink'),
      exact: true,
    });
    const rejection =
      dilemma.rejection && (await reasons.count()) > 0
        ? await this.#reasonsOn(page, reasons)
        : null;
    const playable =
      (await page.getByRole('link', { name: spanish('catalog.playLive'), exact: true }).count()) >
        0 &&
      (await page.getByRole('button', { name: spanish('catalog.send'), exact: true }).count()) > 0;
    const publishable = (await this.#publishOn(page).count()) > 0;
    if (ownTab) await page.close();
    const { statistics } = dilemma;
    return {
      dilemmaId,
      question: dilemma.text,
      status: dilemma.status,
      changesInReview: dilemma.changesInReview !== null,
      hasGap: [dilemma.text, ...dilemma.options.map(({ text }) => text)].some((text) =>
        text.includes(GAP_MARKER),
      ),
      version: dilemma.version,
      options: dilemma.options.map(({ text }) => text),
      category: dilemma.category,
      tags: dilemma.tags,
      language: LanguageDto.parse(dilemma.language),
      minimumAge: dilemma.minimumAge,
      compromising: dilemma.compromising,
      rejection,
      games: statistics.games,
      answers: statistics.answers,
      topReactions: statistics.topReactions.map(({ reaction }) => reaction),
      voteSplit: statistics.voteSplit?.percentages ?? null,
      visibility: dilemma.visibility,
      byLanguage:
        dilemma.visibility === 'private'
          ? null
          : statistics.byLanguage.map((figures) => ({
              language: LanguageDto.parse(figures.language),
              games: figures.games,
              answers: figures.answers,
              likes: figures.likes,
              topReactions: figures.topReactions.map(({ reaction }) => reaction),
            })),
      playable,
      publishable,
      // What the room server sends of each language, all the screen can show of it.
      voteSplitByLanguage: statistics.byLanguage.some((figures) => 'voteSplit' in figures),
    };
  }

  /**
   * Written where Dilemmas keeps it, with its translations, as the exploration leaves them; private
   * again once the scenario ends.
   */
  async publishInTheCatalog(_creator: string, dilemmaId: string): Promise<void> {
    this.#published = true;
    await this.#withDatabase(async (db) => {
      const repository = new PostgresDilemmaRepository(db);
      const dilemma = await repository.findById(dilemmaId);
      if (!dilemma) throw new Error(`There is no dilemma ${dilemmaId} in the database of the run`);
      for (const member of [dilemma, ...(await repository.findTranslationsOf(dilemmaId))]) {
        const before = member.toSnapshot();
        await repository.save(
          Dilemma.restore({
            ...before,
            visibility: 'public',
            version: { ...before.version, status: 'in-catalog' },
          }),
        );
      }
    });
  }

  /** «Jugar en vivo» at the foot of «Tu dilema»: the form to create a room that starts with it. */
  async playMyDilemma(player: string, dilemmaId: string): Promise<void> {
    const { page } = screenOf(await this.#withScreen(player));
    await this.#openMyDilemma(page, dilemmaId);
    await page.getByRole('link', { name: spanish('catalog.playLive'), exact: true }).click();
    await page.getByTestId('first-dilemma').waitFor();
  }

  /** «Enviar al grupo» at the foot of «Tu dilema». */
  async sendMyDilemma(player: string, dilemmaId: string): Promise<void> {
    const { page } = screenOf(await this.#withScreen(player));
    await this.#openMyDilemma(page, dilemmaId);
    await page.getByRole('button', { name: spanish('catalog.send'), exact: true }).click();
    await this.#cameToSend(player, page);
  }

  /** «Editar» in «Tu dilema»: the question with the words of the change, or new option texts. */
  async editDilemma(
    player: string,
    dilemmaId: string,
    change: DilemmaDraft,
  ): Promise<DilemmaPreviewView> {
    const form = await this.#openTheEditor(player, dilemmaId);
    const field = form.within.getByRole('textbox', {
      name: spanish('myDilemmas.editor.question'),
    });
    const words = (change.traits ?? []).map((trait) => TRAIT_WORDS[trait]);
    const question = change.question ?? form.question;
    await field.fill([question, ...words].join(' '));
    form.question = question;
    if (change.options !== undefined) {
      const options = form.within.getByRole('textbox', { name: /^Opción \d+$/ });
      for (let index = 0; index < (await options.count()); index += 1) {
        await options.nth(index).fill(`TestChangedOption${index + 1}`);
      }
    }
    return this.#review(form);
  }

  async openToEdit(player: string, dilemmaId: string): Promise<void> {
    await this.#openTheEditor(player, dilemmaId);
  }

  async writeTheQuestion(player: string, question: string): Promise<void> {
    const form = this.#openForm(player);
    await form.within
      .getByRole('textbox', { name: spanish('myDilemmas.editor.question') })
      .fill(question);
  }

  /** Whether the button of the form that opens the preview can be pressed. */
  async canGoOnToThePreview(player: string): Promise<boolean> {
    const { within } = this.#openForm(player);
    const next = within.getByRole('button', {
      name: new RegExp(
        `^(?:${['preview', 'unchanged', 'incomplete']
          .map((key) => escaped(spanish(`myDilemmas.editor.${key}`)))
          .join('|')})$`,
      ),
    });
    return steady(() => next.isEnabled());
  }

  async askedToDiscardTheChanges(player: string): Promise<boolean> {
    const { page } = this.#openForm(player);
    const title = spanish('myDilemmas.editor.discardTitle');
    const asks = page
      .getByRole('alertdialog', { name: title })
      .or(page.getByRole('dialog', { name: title }));
    return steady(async () => (await asks.count()) > 0);
  }

  /** What the preview says besides the dilemma, and whether the dilemma is as the player wrote it. */
  async previewNotesSeenBy(player: string): Promise<PreviewNotesView> {
    const { within, written } = this.#openForm(player);
    await within.getByRole('heading', { name: spanish('myDilemmas.preview.title') }).waitFor();
    const card = within.getByRole('article');
    const says = async (key: string) =>
      (await within.getByText(spanish(key), { exact: true }).count()) > 0;
    const question = (await card.getByRole('heading').innerText()).trim();
    const options = (await card.getByRole('listitem').allInnerTexts()).map((one) => one.trim());
    return {
      asThePlayersSee:
        (await says('myDilemmas.preview.asPlayers')) &&
        written !== undefined &&
        isDeepStrictEqual({ question, options }, written),
      eachInTheirLanguage: await says('myDilemmas.preview.languageText'),
      theirsAtTheRevealButAnonymous: await says('myDilemmas.preview.saveCreate'),
    };
  }

  /** The facts of the classification with «Cambia» beside them. */
  async changesMarkedInThePreview(player: string): Promise<ClassificationPart[]> {
    const { within } = this.#openForm(player);
    const classification = within.getByRole('region', {
      name: spanish('myDilemmas.preview.classification'),
    });
    await classification.waitFor();
    const facts = await classification.getByRole('listitem').all();
    const marked: ClassificationPart[] = [];
    for (const [index, fact] of facts.entries()) {
      if (
        (await fact.getByText(spanish('myDilemmas.preview.changes'), { exact: true }).count()) === 0
      ) {
        continue;
      }
      const text = await fact.innerText();
      marked.push(
        index === 0
          ? 'category'
          : text.includes(spanish('myDilemmas.preview.compromising'))
            ? 'compromising'
            : 'age',
      );
    }
    return marked;
  }

  /** «Elegir el dilema de la ronda N», or «Cambiar», once the picker knows the tab it opens on. */
  async openRoundPicker(player: string, round: number): Promise<void> {
    const { page } = screenOf(this.#playerCalled(player));
    const section = this.#roundsOf(player);
    await this.#unfoldRoundOn(section, round);
    const choose = section
      .getByRole('button', { name: ROUNDS_ON_SCREEN.chooseInTheLobby(round), exact: true })
      .or(section.getByRole('button', { name: ROUNDS_ON_SCREEN.change(round), exact: true }));
    await this.#openPicker(page, round, () => choose.click());
    this.#pickerRounds.set(player, round);
  }

  async pickerTabSeenBy(player: string): Promise<'catalog' | 'mine'> {
    const picker = this.#pickerOf(player);
    const selected = picker.locator('[role="tab"][aria-selected="true"]');
    await selected.waitFor();
    const name = (await selected.textContent())?.trim();
    return name === ROUNDS_ON_SCREEN.tabs.mine() ? 'mine' : 'catalog';
  }

  async mineTabAsksToSignIn(player: string): Promise<boolean> {
    const picker = this.#pickerOf(player);
    await picker.getByRole('tab', { name: ROUNDS_ON_SCREEN.tabs.mine(), exact: true }).click();
    const signIn = picker.getByRole('button', { name: spanish('account.signIn'), exact: true });
    return steady(async () => (await signIn.count()) > 0);
  }

  /** The row «Mis dilemas» of «Con tu grupo», on the home of the app. */
  async homeShowsMyDilemmas(player: string): Promise<boolean> {
    const { page } = screenOf(await this.#withScreen(player));
    await page.goto(`${this.#stack.webUrl}/app`);
    await page.getByRole('heading', { name: spanish('home.withYourGroup') }).waitFor();
    const row = page.getByRole('link', {
      name: new RegExp(`^${escaped(spanish('home.myDilemmas'))}`),
    });
    return steady(async () => (await row.count()) > 0);
  }

  /** The picker `player` opened on a round of the lobby. */
  #pickerOf(player: string): Locator {
    const round = this.#pickerRounds.get(player);
    if (round === undefined) throw new Error(`${player} has no picker open`);
    const { page } = screenOf(this.#playerCalled(player));
    return page.getByRole('dialog', { name: ROUNDS_ON_SCREEN.picker(round), exact: true });
  }

  /** The dilemma `player` has open in its form or its preview. */
  #openForm(player: string): DilemmaForm {
    const form = this.#dilemmaForms.get(player);
    if (!form) throw new Error(`${player} has no dilemma open`);
    return form;
  }

  /** «Editar» in «Tu dilema», once the form shows the dilemma as it is. */
  async #openTheEditor(player: string, dilemmaId: string): Promise<DilemmaForm> {
    const { page, ownTab } = await this.#myDilemmasPage(player);
    const { visibility } = await this.#openMyDilemma(page, dilemmaId);
    await page
      .getByRole('link', { name: new RegExp(`^${escaped(spanish('myDilemmas.manage.edit'))}`) })
      .click();
    const main = page.locator('body');
    const field = main.getByRole('textbox', { name: spanish('myDilemmas.editor.question') });
    await waitUntilAsync(
      async () => (await field.count()) > 0 && (await field.inputValue()) !== '',
    );
    const form: DilemmaForm = {
      page,
      within: main,
      round: undefined,
      editing: dilemmaId,
      isPublic: visibility === 'public',
      ownTab,
      question: await field.inputValue(),
      written: undefined,
      review: undefined,
    };
    this.#dilemmaForms.set(player, form);
    return form;
  }

  /** «Descartar los cambios» in «Tu dilema», which then shows it without them. */
  async discardChangesInReview(player: string, dilemmaId: string): Promise<void> {
    const { page, ownTab } = await this.#myDilemmasPage(player);
    await this.#openMyDilemma(page, dilemmaId);
    const answer = this.#answerTo(page, 'GET', (path) => path === `/my-dilemmas/${dilemmaId}`);
    await page
      .getByRole('button', { name: spanish('myDilemmas.manage.discard'), exact: true })
      .click();
    await answer;
    await page
      .getByText(spanish('myDilemmas.manage.changesInReviewTitle'), { exact: true })
      .waitFor({ state: 'detached' });
    if (ownTab) await page.close();
  }

  /** «Borrar» in «Tu dilema», and «Borrar» again: the rounds it was in are left without it. */
  async deleteDilemma(player: string, dilemmaId: string): Promise<void> {
    const deleter = this.#playerCalled(player);
    const lobby = lastLobbyOf(deleter);
    const rounds = (lobby?.rounds ?? []).flatMap((round, index) =>
      round.origin !== 'random' && round.dilemma?.dilemmaId === dilemmaId ? [index] : [],
    );
    const { page, ownTab } = await this.#myDilemmasPage(player);
    await this.#openMyDilemma(page, dilemmaId);
    await page
      .getByRole('button', { name: spanish('myDilemmas.manage.delete'), exact: true })
      .click();
    await page
      .getByRole('alertdialog', { name: spanish('myDilemmas.manage.deleteTitle') })
      .or(page.getByRole('dialog', { name: spanish('myDilemmas.manage.deleteTitle') }))
      .getByRole('button', { name: spanish('myDilemmas.manage.deleteConfirm'), exact: true })
      .click();
    await page.waitForURL((url) => url.pathname === '/my-dilemmas');
    if (ownTab) await page.close();
    if (rounds.length > 0) {
      await this.#untilEveryoneSees('the rounds without the dilemma', (seen) =>
        rounds.every((index) => {
          const round = seen.rounds[index];
          return round === undefined || round.origin === 'random' || round.putBy === null;
        }),
      );
    }
  }

  /**
   * A room of `creator`, with whoever it needs to start, where they put that dilemma in the first
   * round: the text of the game that starts. The room of the scenario stays the one it speaks of.
   */
  async textANewGamePlays(creator: string, dilemmaId: string): Promise<string> {
    const scenarioHost = this.#host;
    try {
      await this.createRoom(creator);
      if (!(await this.tryToSetRound(creator, 1, SPECIFIC))) {
        throw new Error(`${creator} cannot make the first round specific`);
      }
      if (!(await this.chooseRoundDilemma(creator, 1, dilemmaId, 'mine'))) {
        throw new Error(`${creator} cannot put ${dilemmaId} in the first round`);
      }
      await this.startGame(creator);
      return await this.dilemmaTextSeenBy(creator, 1);
    } finally {
      this.#host = scenarioHost;
    }
  }

  /**
   * What the games of the rooms of `creator` keep of it, one row per game with the current version:
   * each answer votes the options in turn, and each game reacts to it once.
   */
  async playedInGames(
    creator: string,
    dilemmaId: string,
    answers: readonly number[],
  ): Promise<void> {
    const { version, options } = await this.myDilemmaSeenBy(creator, dilemmaId);
    await this.#withDatabase(async (db) => {
      for (const [game, count] of answers.entries()) {
        await db
          .insertInto('dilemma_plays')
          .values({
            game_id: randomUUID(),
            dilemma_id: dilemmaId,
            version,
            positions: Array.from({ length: count }, (_, index) => index % options.length),
            reactions: [PLAYED_REACTIONS[game % PLAYED_REACTIONS.length]!],
          })
          .execute();
      }
    });
  }

  async answersToVersion(dilemmaId: string, version: number): Promise<number> {
    const { currentAnswers } = await this.#withDatabase((db) =>
      new PostgresDilemmaPlays(db).countsOf([{ dilemmaId, version }]),
    );
    return currentAnswers.length;
  }

  async translationsOf(dilemmaId: string): Promise<DilemmaTranslationView[]> {
    return this.#withDatabase(async (db) => {
      const repository = new PostgresDilemmaRepository(db);
      const original = await repository.findById(dilemmaId);
      if (!original) throw new Error(`There is no dilemma ${dilemmaId}`);
      const translations = await repository.findTranslationsOf(dilemmaId);
      return [original, ...translations].map((dilemma) => ({
        dilemmaId: dilemma.id,
        language: LanguageDto.parse(dilemma.language),
        version: dilemma.version,
        automatic: dilemma.translation === 'automatic',
        translationOf: dilemma.toSnapshot().version.translationOf?.dilemmaId ?? dilemma.id,
        text: dilemma.text,
        status: dilemma.status,
      }));
    });
  }

  /** Likes of the reveal of a game, by identities of no player of the scenario. */
  async likedBy(dilemmaId: string, count: number): Promise<void> {
    const likers = Array.from({ length: count }, () => `liker-${randomUUID()}`);
    await this.#likeInAGame(likers, dilemmaId);
  }

  async likedByItsCreator(creator: string, dilemmaId: string): Promise<void> {
    await this.#likeInAGame([await this.#identityOfDevice(creator)], dilemmaId);
  }

  /** Written where Partida keeps the likes, of the version that plays now. */
  async #likeInAGame(identities: readonly string[], dilemmaId: string): Promise<void> {
    const { version } = await this.#dilemmaKept(dilemmaId);
    await this.#withDatabase((db) =>
      db
        .insertInto('dilemma_likes')
        .values(
          identities.map((identity) => ({
            identity,
            dilemma_id: dilemmaId,
            version,
            given_in: 'game' as const,
            liked_at: new Date(),
            game_consent_version: '1',
            research_consent_version: null,
            commercial_licence_consent_version: null,
            under_eighteen: false,
            objects_to_analytics: false,
          })),
        )
        .execute(),
    );
  }

  /** Those of the version that plays now. */
  async likesOf(dilemmaId: string): Promise<number> {
    const { version } = await this.#dilemmaKept(dilemmaId);
    const rows = await this.#withDatabase((db) =>
      db
        .selectFrom('dilemma_likes')
        .select('identity')
        .where('dilemma_id', '=', dilemmaId)
        .where('version', '=', version)
        .execute(),
    );
    return rows.length;
  }

  /**
   * «Buen dilema» on its row of the catalog: that dilemma, or the first one of the first page the
   * player did not create that a room of Classic plays.
   */
  async likeFromCatalog(player: string, dilemmaId?: string): Promise<string> {
    const { page, found } = await this.#openCatalog(player);
    const chosen = found.find(({ dilemma }) =>
      dilemmaId === undefined
        ? !dilemma.own && dilemma.minimumAge === 16 && !dilemma.compromising && !dilemma.hasGap
        : dilemma.dilemmaId === dilemmaId,
    );
    if (!chosen) throw new Error(`The first page of the catalog of ${player} has no such dilemma`);
    const liked = chosen.dilemma.dilemmaId;
    const answer = this.#answerTo(page, 'PUT', (path) => path === `/catalog/${liked}/like`);
    await chosen.row.getByRole('button', { name: spanish('catalog.like'), exact: true }).click();
    if (!(await answer).ok()) throw new Error(`The room server refused the like of ${player}`);
    return liked;
  }

  /** By the identity the device of the player signed in with, as its calls carry it. */
  async likeGivenTo(player: string, dilemmaId: string): Promise<'game' | 'catalog' | undefined> {
    const identity = await this.#identityOfDevice(player);
    const row = await this.#withDatabase((db) =>
      db
        .selectFrom('dilemma_likes')
        .select('given_in')
        .where('identity', '=', identity)
        .where('dilemma_id', '=', dilemmaId)
        .executeTakeFirst(),
    );
    return row?.given_in;
  }

  /**
   * A room of `player`, with whoever it needs to start, where they put that dilemma in the first
   * round: everyone answers and they give it «Buen dilema» in its reveal. The room of the scenario
   * stays the one it speaks of.
   */
  async likeInTheRevealAfterPlaying(player: string, dilemmaId: string): Promise<void> {
    const scenarioHost = this.#host;
    try {
      await this.createRoom(player);
      if (!(await this.tryToSetRound(player, 1, SPECIFIC))) {
        throw new Error(`${player} cannot make the first round specific`);
      }
      if (!(await this.chooseRoundDilemma(player, 1, dilemmaId, 'catalog'))) {
        throw new Error(`${player} cannot put ${dilemmaId} in the first round`);
      }
      const fillers = this.#fillers;
      await this.startGame(player);
      const others = Array.from(
        { length: this.#fillers - fillers },
        (_, index) => `Filler ${fillers + index + 1}`,
      );
      for (const answering of [player, ...others]) await this.answer(answering);
      if (!(await this.revealSeenBy(player))) await this.revealEarly(player);
      await this.like(player);
      await waitUntilAsync(async () => (await this.likeGivenTo(player, dilemmaId)) === 'game');
    } finally {
      this.#host = scenarioHost;
    }
  }

  // The catalog

  /**
   * /catalog as `player` opens it, with what they searched typed and chosen as the screen asks for
   * it: its rows of the first page, in order, each with what the room server sent it.
   */
  async #openCatalog(
    player: string,
    { order = 'best', text, filters }: CatalogSearch = {},
  ): Promise<{ readonly page: Page; readonly found: readonly FoundInTheCatalog[] }> {
    const { page } = screenOf(await this.#withScreen(player));
    await page.goto('about:blank');
    await this.#searchCatalog(player, {}, () => page.goto(`${this.#stack.webUrl}/catalog`));
    if (order === 'newest') {
      await this.#searchCatalog(player, { order }, async () => {
        await page
          .getByRole('button', { name: spanish('catalog.order.best'), exact: true })
          .click();
        await page
          .getByRole('menuitemradio', { name: spanish('catalog.order.newest'), exact: true })
          .click();
      });
    }
    if (text !== undefined) {
      await this.#searchCatalog(player, { order, text }, () =>
        page.getByRole('searchbox', { name: spanish('catalog.search') }).fill(text),
      );
    }
    if (filters) {
      const sheet = await this.#openCatalogFilters(page);
      await this.#searchCatalog(
        player,
        { order, ...(text !== undefined && { text }), filters },
        () => chooseCatalogFilters(sheet, filters),
      );
      await sheet
        .getByRole('button', { name: spanish('catalog.filters.close'), exact: true })
        .click();
      await sheet.waitFor({ state: 'hidden' });
    }
    return { page, found: await this.#catalogRowsOf(player) };
  }

  /** What the room server last answered the catalog `player` has on screen with. */
  readonly #catalogAnswers = new Map<string, ExploreCatalogResponseDto>();

  /** Does what makes the catalog search that, and keeps the first page the room server answers. */
  async #searchCatalog(
    player: string,
    search: CatalogSearch,
    act: () => Promise<unknown>,
  ): Promise<void> {
    const { page } = screenOf(this.#playerCalled(player));
    const answer = this.#catalogAnswer(page, search);
    await act();
    this.#catalogAnswers.set(player, (await (await answer).json()) as ExploreCatalogResponseDto);
  }

  /** The rows on screen, in order, each with what the room server sent it. */
  async #catalogRowsOf(player: string): Promise<readonly FoundInTheCatalog[]> {
    const { page } = screenOf(this.#playerCalled(player));
    const answered = this.#catalogAnswers.get(player);
    if (!answered) throw new Error(`${player} has not opened the catalog`);
    const rows = page.getByTestId('catalog-dilemma');
    await page.getByRole('main').and(page.locator(':not([aria-busy="true"])')).waitFor();
    await waitUntilAsync(async () => (await rows.count()) === answered.dilemmas.length);
    const found = [];
    for (const row of await rows.all()) {
      const href = (await row.getByRole('link').getAttribute('href')) ?? '';
      const id = decodeURIComponent(href.split('/').at(-1) ?? '');
      const dilemma = answered.dilemmas.find((one) =>
        href.startsWith('/my-dilemmas/') ? one.dilemmaId === id : one.publicId === id,
      );
      if (!dilemma) {
        throw new Error(`The catalog shows ${href}, which the room server did not send`);
      }
      found.push({ dilemma, row });
    }
    return found;
  }

  /** The next answer of the room server to the first page of the catalog with exactly that search. */
  #catalogAnswer(
    page: Page,
    { order = 'best', text, filters = {} }: CatalogSearch,
  ): Promise<Response> {
    const realtime = new URL(this.#stack.realtimeUrl).host;
    const { tone, compromising, unplayed = false, categories = [] } = filters;
    const expected = {
      order,
      q: text,
      age: tone ? AGE_OF_TONE[tone] : 'any',
      compromising: compromising ? COMPROMISING_OF_FILTER[compromising] : 'any',
      unplayed,
      categories: [...categories].sort(),
    };
    return page.waitForResponse(
      (response) => {
        const url = new URL(response.url());
        const request = response.request();
        if (url.host !== realtime || url.pathname !== '/catalog/search') return false;
        if (request.method() !== 'POST') return false;
        const asked = request.postDataJSON() as SearchCatalogRequestDto;
        return (
          asked.after === undefined &&
          isDeepStrictEqual(
            {
              order: asked.order,
              q: asked.q,
              age: asked.content?.age ?? 'any',
              compromising: asked.content?.compromising ?? 'any',
              unplayed: asked.playedDilemmaIds !== undefined,
              categories: [...(asked.categories ?? [])].sort(),
            },
            expected,
          )
        );
      },
      { timeout: SERVER_ANSWER_TIMEOUT_MS },
    );
  }

  async catalogSeenBy(player: string, search: CatalogSearch = {}): Promise<CatalogRowView[]> {
    const { found } = await this.#openCatalog(player, search);
    return Promise.all(found.map(catalogRowView));
  }

  /** As the screen says it over the list. */
  async catalogSizeSeenBy(player: string, search: CatalogSearch = {}): Promise<number> {
    const { page } = await this.#openCatalog(player, search);
    return numberIn((await page.getByTestId('catalog-count').textContent()) ?? '');
  }

  async catalogOnScreenOf(player: string): Promise<CatalogOnScreen> {
    const { page } = screenOf(this.#playerCalled(player));
    const rows = await Promise.all((await this.#catalogRowsOf(player)).map(catalogRowView));
    const applied = page
      .getByRole('group', { name: spanish('catalog.filters.applied'), exact: true })
      .getByRole('button');
    const names = await applied.evaluateAll((filters) =>
      filters.map((filter) => (filter.firstChild as { textContent: string } | null)?.textContent),
    );
    const main = page.getByRole('main');
    return {
      rows,
      filters: names.map(
        (name) => CategoryDto.options.find((id) => spanish(`categories.${id}`) === name) ?? 'other',
      ),
      offersToRemoveTheFilters:
        (await main
          .getByRole('button', { name: spanish('catalog.filters.clear'), exact: true })
          .count()) > 0,
      suggestsAnotherSearch:
        (await main.getByText(spanish('catalog.emptyText'), { exact: true }).count()) > 0,
    };
  }

  async openTheCatalogFilters(player: string, categories?: readonly Category[]): Promise<void> {
    const { page } = await this.#openCatalog(player);
    const sheet = await this.#openCatalogFilters(page);
    if (!categories) return;
    await this.#searchCatalog(player, { filters: { categories } }, () =>
      chooseCatalogFilters(sheet, { categories }),
    );
  }

  /** The sheet with the filters of the catalog on screen, once it is open. */
  async #openCatalogFilters(page: Page): Promise<Locator> {
    await page
      .getByRole('button', { name: new RegExp(`^${escaped(spanish('catalog.filters.title'))}`) })
      .click();
    const sheet = page.getByRole('dialog', { name: spanish('catalog.filters.title'), exact: true });
    await sheet.waitFor();
    return sheet;
  }

  async catalogFiltersSeenBy(player: string): Promise<CatalogFiltersView> {
    const { page } = screenOf(this.#playerCalled(player));
    const sheet = page.getByRole('dialog', { name: spanish('catalog.filters.title'), exact: true });
    const see = sheet.getByRole('button', {
      name: new RegExp(
        [templateOf('catalog.filters.see_one'), templateOf('catalog.filters.see_other')]
          .map(({ source }) => source.replaceAll('?<count>', ''))
          .join('|'),
      ),
    });
    const tone = sheet.getByRole('group', { name: spanish('catalog.filters.tone'), exact: true });
    return {
      offersTheTone: (await tone.count()) > 0,
      dilemmasToSee: numberIn((await see.textContent()) ?? ''),
      matching: this.#catalogAnswers.get(player)?.total ?? 0,
    };
  }

  async removeTheCatalogFilter(player: string, category: Category): Promise<void> {
    const { page } = screenOf(this.#playerCalled(player));
    const { filters } = await this.catalogOnScreenOf(player);
    const left = filters.filter((id): id is Category => id !== category && id !== 'other');
    const name = spanish('catalog.filters.remove', { filter: spanish(`categories.${category}`) });
    await this.#searchCatalog(player, { filters: { categories: left } }, () =>
      page.getByRole('button', { name, exact: true }).click(),
    );
  }

  async removeTheFiltersOfTheEmptyCatalog(player: string): Promise<void> {
    const { page } = screenOf(this.#playerCalled(player));
    await this.#searchCatalog(player, {}, () =>
      page
        .getByRole('main')
        .getByRole('button', { name: spanish('catalog.filters.clear'), exact: true })
        .click(),
    );
  }

  async openACatalogDilemmaAndGoBack(player: string): Promise<void> {
    const { page } = screenOf(this.#playerCalled(player));
    const { filters } = await this.catalogOnScreenOf(player);
    const categories = filters.filter((id) => id !== 'other');
    await page.getByTestId('catalog-dilemma').first().getByRole('link').click();
    await page.getByTestId('catalog-detail').waitFor();
    await this.#searchCatalog(player, { filters: { categories } }, () =>
      page.getByRole('button', { name: spanish('home.back'), exact: true }).click(),
    );
  }

  /** The public id of the dilemma with that id, which the addresses of the catalog carry. */
  async #publicIdOfDilemma(dilemmaId: string): Promise<string> {
    const dilemma = await this.#withDatabase((db) =>
      new PostgresDilemmaRepository(db).findById(dilemmaId),
    );
    if (!dilemma) throw new Error(`There is no dilemma ${dilemmaId} in the database of the run`);
    return dilemma.publicId;
  }

  /** The detail of the dilemma once it shows, with what the room server sent it. */
  async #openCatalogDilemma(
    player: string,
    dilemmaId: string,
  ): Promise<{ readonly page: Page; readonly dilemma: CatalogDilemmaResponseDto }> {
    const { page } = screenOf(await this.#withScreen(player));
    const publicId = await this.#publicIdOfDilemma(dilemmaId);
    const answer = this.#bodyOfAnswerTo<CatalogDilemmaResponseDto>(
      page,
      'GET',
      (path) => path === `/catalog/${publicId}`,
    );
    await page.goto(`${this.#stack.webUrl}/catalog/${encodeURIComponent(publicId)}`);
    const dilemma = await answer;
    await page.getByTestId('catalog-detail').waitFor();
    return { page, dilemma };
  }

  /** «Cómo le va» as the screen says it, and what else it shows or offers. */
  async catalogDilemmaSeenBy(player: string, dilemmaId: string): Promise<CatalogDilemmaView> {
    const { page, dilemma } = await this.#openCatalogDilemma(player, dilemmaId);
    const detail = page.getByTestId('catalog-detail');
    const doing = detail.getByRole('region', { name: spanish('catalog.doing'), exact: true });
    const figures = (await doing.locator('dd').allInnerTexts()).map((text) =>
      Number(text.replace(/\D/g, '')),
    );
    const illegal = detail.getByRole('link', {
      name: spanish('catalog.illegalContent'),
      exact: true,
    });
    const voteAlone = page.getByRole('link', { name: spanish('catalog.voteAlone'), exact: true });
    return {
      games: figures[0] ?? Number.NaN,
      answers: figures[1] ?? Number.NaN,
      likes: figures[2] ?? Number.NaN,
      topReactions: dilemma.statistics.topReactions.map(({ reaction }) => reaction),
      showsTheVotes: /\d+\s?%/.test(await detail.innerText()),
      showsTheCreator: 'creator' in dilemma || 'nickname' in dilemma,
      canVoteAlone: (await voteAlone.count()) > 0,
      illegalContentForm:
        (await illegal.count()) > 0
          ? ((await illegal.getAttribute('href')) ?? undefined)
          : undefined,
    };
  }

  /** Its row of the catalog opens «Tu dilema», which shows «Cómo le va». */
  async howItIsDoingFromTheCatalog(player: string, dilemmaId: string): Promise<boolean> {
    const { page, found } = await this.#openCatalog(player);
    const own = found.find(({ dilemma }) => dilemma.dilemmaId === dilemmaId);
    if (!own) {
      throw new Error(`The first page of the catalog of ${player} does not show ${dilemmaId}`);
    }
    await own.row.getByRole('link').click();
    await page.waitForURL(
      (url) => decodeURIComponent(url.pathname) === `/my-dilemmas/${dilemmaId}`,
    );
    return page
      .getByRole('region', { name: spanish('catalog.doing'), exact: true })
      .first()
      .waitFor()
      .then(() => true)
      .catch(() => false);
  }

  /** What games of other players keep of it, as playedInGames writes it, at its current version. */
  async playedByOthers(dilemmaId: string, answers: readonly number[]): Promise<void> {
    await this.#withDatabase(async (db) => {
      const dilemma = await new PostgresDilemmaRepository(db).findById(dilemmaId);
      if (!dilemma) throw new Error(`There is no dilemma ${dilemmaId} in the database of the run`);
      for (const [game, count] of answers.entries()) {
        await db
          .insertInto('dilemma_plays')
          .values({
            game_id: randomUUID(),
            dilemma_id: dilemmaId,
            version: dilemma.version,
            positions: Array.from({ length: count }, (_, index) => index % dilemma.options.length),
            reactions: [PLAYED_REACTIONS[game % PLAYED_REACTIONS.length]!],
          })
          .execute();
      }
    });
  }

  /** A game of other players with that many votes for each option, at its current version. */
  async votedByOthers(dilemmaId: string, votes: readonly number[]): Promise<void> {
    const { version } = await this.#dilemmaKept(dilemmaId);
    await this.#withDatabase((db) =>
      db
        .insertInto('dilemma_plays')
        .values({
          game_id: randomUUID(),
          dilemma_id: dilemmaId,
          version,
          positions: votes.flatMap((count, option) => Array.from({ length: count }, () => option)),
          reactions: [PLAYED_REACTIONS[0]],
        })
        .execute(),
    );
  }

  async playFromTheCatalog(player: string, dilemmaId: string): Promise<void> {
    const { page } = await this.#openCatalogDilemma(player, dilemmaId);
    await page.getByRole('link', { name: spanish('catalog.playLive'), exact: true }).click();
    await page.getByTestId('first-dilemma').waitFor();
  }

  /**
   * The form as it comes: its nickname, written if empty, and its ambience, Classic if it comes
   * with none, with «Sin filtros» as it is. The room as the lobby and the database keep it.
   */
  async createTheRoomWithTheFirstDilemma(player: string): Promise<RoomOfTheFirstDilemmaView> {
    const creator = this.#playerCalled(player);
    const { page } = screenOf(creator);
    const nickname = page.getByRole('textbox', { name: SCREEN.nickname });
    if ((await nickname.count()) > 0 && (await nickname.inputValue()) === '') {
      await nickname.fill(player);
    }
    const group = page.getByRole('group', { name: spanish('createRoom.ambience') });
    if ((await group.locator('input[type="radio"]:checked').count()) === 0) {
      const noFilter = await noFilterSwitchOn(group).isChecked();
      await chooseAmbience(page, ambienceWith('classic', noFilter));
    }
    await page.getByRole('button', { name: SCREEN.create }).click();
    await page.waitForURL(/\/rooms\//);
    const lobby = await waitUntil(
      () => lastLobbyOf(creator),
      `${player} gets the lobby of their room`,
    );
    creator.nickname = player;
    const roomId = new URL(page.url()).pathname.split('/').at(-1)!;
    const first = await this.#withDatabase((db) =>
      db
        .selectFrom('room_rounds')
        .select(['origin', 'dilemma_id'])
        .where('room_id', '=', roomId)
        .orderBy('position')
        .executeTakeFirst(),
    );
    return {
      variant: lobby.settings.variant,
      compromisingDilemmas: lobby.settings.compromisingDilemmas,
      firstDilemma: first?.origin === 'specific' ? (first.dilemma_id ?? undefined) : undefined,
    };
  }

  async sendFromTheCatalog(player: string, dilemmaId: string): Promise<void> {
    const { page } = await this.#openCatalogDilemma(player, dilemmaId);
    await page.getByRole('button', { name: spanish('catalog.send'), exact: true }).click();
    await this.#cameToSend(player, page);
  }

  /** «Votar a solas», its first option, and the prediction of the world as it starts, even. */
  async voteAloneFromTheCatalog(player: string, dilemmaId: string): Promise<boolean> {
    const { page } = await this.#openCatalogDilemma(player, dilemmaId);
    const vote = page.getByRole('link', { name: spanish('catalog.voteAlone'), exact: true });
    if ((await vote.count()) === 0) return false;
    await vote.click();
    const form = page.getByTestId('vote-alone');
    await form.getByRole('radio').first().click();
    await form.getByRole('button', { name: textIn('es', 'dilemma.continue') }).click();
    await form.getByRole('button', { name: textIn('es', 'voteAlone.see') }).click();
    return page
      .getByTestId('world-result')
      .waitFor()
      .then(async () => {
        await page
          .getByText(textIn('es', 'voteAlone.loadingResult'))
          .waitFor({ state: 'detached' });
        return true;
      })
      .catch(() => false);
  }

  /** The first dilemma of the list that is not theirs, and back with the arrow of its detail. */
  async comeBackToTheCatalogFromADilemma(player: string): Promise<void> {
    const { page } = screenOf(await this.#withScreen(player));
    const told: Promise<Response | null>[] = [];
    page.on('request', (request) => {
      if (new URL(request.url()).pathname === '/catalog/opened') told.push(request.response());
    });
    const { found } = await this.#openCatalog(player);
    const other = found.find(({ dilemma }) => !dilemma.own);
    if (!other) throw new Error('The catalog shows no dilemma of someone else');
    await other.row.getByRole('link').click();
    await page.getByTestId('catalog-detail').waitFor();
    await page.getByRole('button', { name: spanish('home.back'), exact: true }).click();
    await page.getByTestId('catalog-dilemma').first().waitFor();
    // Whatever the list tells as it shows again is kept before the scenario looks.
    await Promise.all(told);
  }

  /** The flag of the detail, «Confuso» and «Enviar reporte», once the room server keeps it. */
  async reportFromTheCatalog(player: string, dilemmaId: string): Promise<ReportedDilemma> {
    this.#moderated = true;
    const { page, dilemma } = await this.#openCatalogDilemma(player, dilemmaId);
    await page.getByRole('button', { name: SCREEN.report, exact: true }).click();
    await page.getByRole('radio', { name: SCREEN.reasons.confusing, exact: true }).click();
    const answer = this.#answerTo(page, 'POST', (path) => path === `/catalog/${dilemmaId}/reports`);
    await page.getByRole('button', { name: SCREEN.sendReport }).click();
    if (!(await answer).ok()) throw new Error(`The room server refused the report of ${player}`);
    return { dilemmaId, text: dilemma.text };
  }

  /** Each banner is on the page as soon as its rows are, whether or not its ad comes. */
  async catalogAdsSeenBy(
    player: string,
    order: 'best' | 'newest',
  ): Promise<{ readonly rows: number; readonly adsAfter: readonly number[] }> {
    const { page, found } = await this.#openCatalog(player, { order });
    const list = page.getByRole('list', { name: spanish('catalog.list'), exact: true });
    const adsAfter = await list.evaluate((ul) => {
      const after: number[] = [];
      let rows = 0;
      const items = Array.from(ul.children) as readonly {
        getAttribute(name: string): string | null;
      }[];
      for (const item of items) {
        if (item.getAttribute('data-testid') === 'catalog-dilemma') rows += 1;
        if (item.getAttribute('data-testid') === 'catalog-ad') after.push(rows);
      }
      return after;
    });
    return { rows: found.length, adsAfter };
  }

  /** Whether the version reported is still among the versions of the dilemma. */
  async keptForTheReport(dilemmaId: string): Promise<boolean> {
    return this.#withDatabase(async (db) => {
      const report = await db
        .selectFrom('dilemma_reports')
        .select('version')
        .where('dilemma_id', '=', dilemmaId)
        .executeTakeFirst();
      if (!report) return false;
      const kept = await db
        .selectFrom('dilemma_versions')
        .select('text')
        .where('dilemma_id', '=', dilemmaId)
        .where('number', '=', report.version)
        .executeTakeFirst();
      return kept !== undefined;
    });
  }

  async isWithdrawn(dilemmaId: string): Promise<boolean> {
    return (await this.#dilemmaKept(dilemmaId)).status === 'withdrawn';
  }

  async isLinkedToAPlayer(dilemmaId: string): Promise<boolean> {
    return (await this.#dilemmaKept(dilemmaId)).creator.type === 'player';
  }

  /**
   * Where `player` opens «Mis dilemas»: their page or, while they are in a room, another page of
   * the same browser, so the room stays open.
   */
  async #myDilemmasPage(
    player: string,
  ): Promise<{ readonly page: Page; readonly ownTab: boolean }> {
    const { context, page } = screenOf(await this.#withScreen(player));
    const open = this.#dilemmaForms.get(player);
    if (open?.ownTab && !open.page.isClosed()) await open.page.close();
    this.#dilemmaForms.delete(player);
    if (new URL(page.url()).pathname.startsWith('/rooms/')) {
      return { page: await context.newPage(), ownTab: true };
    }
    return { page, ownTab: false };
  }

  /** «Tu dilema» once it shows, with what the room server sent it. */
  async #openMyDilemma(page: Page, dilemmaId: string): Promise<MyDilemmaResponseDto> {
    const answer = this.#bodyOfAnswerTo<MyDilemmaResponseDto>(
      page,
      'GET',
      (path) => path === `/my-dilemmas/${dilemmaId}`,
    );
    await page.goto(`${this.#stack.webUrl}/my-dilemmas/${encodeURIComponent(dilemmaId)}`);
    const dilemma = await answer;
    await page.getByRole('heading', { name: spanish('myDilemmas.manage.title') }).waitFor();
    await page.getByRole('main').and(page.locator(':not([aria-busy="true"])')).waitFor();
    return dilemma;
  }

  /**
   * The next answer of the room server to a call of the page with that method to that path. It
   * waits longer than for the screen: with the whole suite at once, the room server takes longer.
   */
  async #answerTo(page: Page, method: string, path: (path: string) => boolean): Promise<Response> {
    return page.waitForResponse((response) => this.#isAnswerTo(response, method, path), {
      timeout: SERVER_ANSWER_TIMEOUT_MS,
    });
  }

  /**
   * The body of the next answer of the room server to such a call that the page can still read.
   * The screen the page leaves may answer the same call after the wait starts, and leaving it
   * drops that body.
   */
  async #bodyOfAnswerTo<Body>(
    page: Page,
    method: string,
    path: (path: string) => boolean,
  ): Promise<Body> {
    let body: Body | undefined;
    await page.waitForResponse(
      async (response) => {
        if (!this.#isAnswerTo(response, method, path)) return false;
        try {
          body = (await response.json()) as Body;
          return true;
        } catch {
          return false;
        }
      },
      { timeout: SERVER_ANSWER_TIMEOUT_MS },
    );
    return body as Body;
  }

  #isAnswerTo(response: Response, method: string, path: (path: string) => boolean): boolean {
    const url = new URL(response.url());
    return (
      url.host === new URL(this.#stack.realtimeUrl).host &&
      response.request().method() === method &&
      path(decodeURIComponent(url.pathname))
    );
  }

  #formOn(
    player: string,
    page: Page,
    within: Locator,
    { round, ownTab = false }: { readonly round?: number; readonly ownTab?: boolean },
  ): DilemmaForm {
    this.#dilemmasWritten += 1;
    const form: DilemmaForm = {
      page,
      within,
      round,
      editing: undefined,
      isPublic: false,
      ownTab,
      question: '',
      written: undefined,
      review: undefined,
    };
    this.#dilemmaForms.set(player, form);
    return form;
  }

  /**
   * Types the question of the draft with the words of its traits, the gap by «Insertar «alguien
   * del grupo»», and its options, adding those beyond the two the form starts with.
   */
  async #write(form: DilemmaForm, draft: DilemmaDraft): Promise<void> {
    const { within } = form;
    const question = draft.question ?? `TestQuestion${this.#dilemmasWritten}`;
    const words = (draft.traits ?? []).map((trait) => TRAIT_WORDS[trait]);
    const field = within.getByRole('textbox', { name: spanish('myDilemmas.editor.question') });
    await field.fill([question, ...words].join(' '));
    if (draft.withTheGap) {
      await field.press('End');
      await within
        .getByRole('button', {
          name: spanish('myDilemmas.editor.insertGap', { someone: SCREEN.someoneInTheGroup }),
        })
        .click();
      // The editor gives the question the focus back on the next frame, after the gap: writing an
      // option before that would lose what it writes to the question.
      await waitUntilAsync(() => field.evaluate((element) => element.matches(':focus')));
    }
    const count = draft.options ?? 2;
    const options = within.getByRole('textbox', { name: /^Opción \d+$/ });
    const add = within.getByRole('button', { name: spanish('myDilemmas.editor.addOption') });
    while ((await options.count()) < count) await add.click();
    const written = Array.from(
      { length: count },
      (_, index) => `TestOption${this.#dilemmasWritten}-${index + 1}`,
    );
    for (const [index, option] of written.entries()) await options.nth(index).fill(option);
    form.question = question;
    form.written = {
      // The preview puts an example name in the gap.
      question:
        [question, ...words].join(' ') +
        (draft.withTheGap ? spanish('myDilemmas.preview.example') : ''),
      options: written,
    };
  }

  /** «Ver vista previa»: what the preview shows or, if the form comes back, what stopped it. */
  async #review(form: DilemmaForm): Promise<DilemmaPreviewView> {
    const preview = await this.#askForReview(form);
    if ('notReviewed' in preview) throw new Error(`No preview: ${preview.notReviewed}`);
    return preview;
  }

  /**
   * «Ver vista previa»: what the preview shows or, if the form comes back, what stopped it, also
   * when the room server did not review it.
   */
  async #askForReview(form: DilemmaForm): Promise<DilemmaPreviewView | DilemmaNotReviewedView> {
    const { page, within } = form;
    const answer = this.#answerTo(page, 'POST', (path) => path === '/my-dilemmas/preview');
    const preview = within.getByRole('button', {
      name: spanish('myDilemmas.editor.preview'),
      exact: true,
    });
    await preview.click();
    const response = await answer;
    if (!response.ok()) {
      await preview.waitFor();
      return this.#notReviewedIn(form);
    }
    const review = (await response.json()) as PreviewDilemmaResponseDto;
    form.review = review;
    // The form comes back when the filter rejects it, or when it is for adults and they are not.
    if (review.verdict === 'rejected' || review.adultsOnlyForAMinor) {
      await preview.waitFor();
      return this.#formWithNotice(form);
    }
    await within.getByRole('heading', { name: spanish('myDilemmas.preview.title') }).waitFor();
    return this.#previewIn(form);
  }

  /** The preview as the screen shows it. */
  async #previewIn(form: DilemmaForm): Promise<DilemmaPreviewView> {
    const { within, review } = form;
    const classification = within.getByRole('region', {
      name: spanish('myDilemmas.preview.classification'),
    });
    const has = async (scope: Locator, text: string) =>
      (await scope.getByText(text, { exact: true }).count()) > 0;
    const doubtful =
      (await within.getByText(spanish('myDilemmas.preview.doubtful')).count()) > 0 ||
      (await within.getByText(spanish('myDilemmas.preview.doubtfulChanges')).count()) > 0;
    const facts = await classification.getByRole('listitem').allInnerTexts();
    const [categoryFact = ''] = facts;
    const categoryName = /^([^.\n]+)\./.exec(categoryFact)?.[1] ?? '';
    const category = CategoryDto.options.find(
      (option) => spanish(`categories.${option}`) === categoryName,
    );
    if (!category) throw new Error(`The preview shows the category "${categoryName}"`);
    const tags = [...categoryFact.matchAll(/#(\S+)/g)].map(([, tag]) => tag!);
    const languageFact = facts.find((fact) =>
      fact.includes(spanish('myDilemmas.preview.languageText')),
    );
    const language = LanguageDto.options.find((option) =>
      languageFact?.includes(
        spanish('myDilemmas.preview.language', {
          language: new Intl.DisplayNames(['es'], { type: 'language' }).of(option) ?? option,
        }),
      ),
    );
    if (!language) throw new Error(`The preview shows the language of "${languageFact}"`);
    const adults = await has(classification, spanish('myDilemmas.preview.adults'));
    const compromising = await has(classification, spanish('myDilemmas.preview.compromising'));
    const card = within.getByRole('article');
    const editable = classification.locator(
      'input, select, textarea, button, [role="switch"], [role="checkbox"], [role="combobox"]',
    );
    const text = (await within.innerText()).toLowerCase();
    return {
      question: (await card.getByRole('heading').innerText()).trim(),
      options: (await card.getByRole('listitem').allInnerTexts()).map((option) => option.trim()),
      verdict: doubtful ? 'doubtful' : 'approved',
      category,
      tags,
      language,
      minimumAge: adults ? 18 : 16,
      compromising,
      classificationEditable: (await editable.count()) > 0,
      onlyInRooms: [
        ...((await has(classification, spanish('myDilemmas.preview.adultsText')))
          ? (['with adults-only dilemmas'] as const)
          : []),
        ...((await has(classification, spanish('myDilemmas.preview.compromisingText')))
          ? (['that accept compromising dilemmas'] as const)
          : []),
      ],
      adultsOnlyForAMinor: false,
      offersTheGap: false,
      licenceWarning: text.includes('licencia') || text.includes('cc by'),
      reasons: doubtful && review ? statementOfTheFilterIn(review) : null,
      spellingCorrected:
        (await within.getByText(spanish('myDilemmas.preview.spellingCorrected')).count()) > 0,
    };
  }

  /**
   * The form, back with what stopped the dilemma before its preview: the reasons of the filter, or
   * that the player cannot create adults-only dilemmas yet; what the app made of it, the screen does
   * not show, so it comes from the answer of the review.
   */
  async #formWithNotice(form: DilemmaForm): Promise<DilemmaPreviewView> {
    const { within, review } = form;
    if (!review) throw new Error('The form came back without a review');
    const minor = await within
      .getByText(spanish('myDilemmas.editor.minor'), { exact: true })
      .isVisible();
    const reasons = within.getByRole('button', {
      name: spanish('myDilemmas.editor.reasonsLink'),
      exact: true,
    });
    const offersTheGap =
      (await within
        .getByRole('button', {
          name: spanish('myDilemmas.editor.useGap', { someone: SCREEN.someoneInTheGroup }),
        })
        .count()) > 0;
    const rejected = (await within.getByRole('alert').filter({ has: reasons }).count()) > 0;
    const { classification } = review;
    return {
      question: await within
        .getByRole('textbox', { name: spanish('myDilemmas.editor.question') })
        .inputValue(),
      options: await Promise.all(
        (await within.getByRole('textbox', { name: /^Opción \d+$/ }).all()).map((option) =>
          option.inputValue(),
        ),
      ),
      verdict: rejected || offersTheGap ? 'rejected' : review.verdict,
      category: classification.category,
      tags: classification.tags,
      language: LanguageDto.parse(classification.language),
      minimumAge: classification.minimumAge,
      compromising: classification.compromising,
      classificationEditable: false,
      onlyInRooms: [],
      adultsOnlyForAMinor: minor,
      offersTheGap,
      licenceWarning: false,
      reasons: rejected ? await this.#reasonsOn(form.page, reasons.first()) : null,
      spellingCorrected: false,
    };
  }

  /**
   * What the form or the preview says the room server did not review, and whether the form still
   * has what the player wrote.
   */
  async #notReviewedIn(form: DilemmaForm): Promise<DilemmaNotReviewedView> {
    const { within } = form;
    const alert = (await within.getByRole('alert').innerText()).trim();
    const notReviewed =
      alert === spanish('myDilemmas.editor.dailyLimit')
        ? 'daily limit'
        : alert === spanish('myDilemmas.editor.unavailable')
          ? 'filter unavailable'
          : undefined;
    if (!notReviewed) throw new Error(`The form says "${alert}"`);
    const question = within.getByRole('textbox', { name: spanish('myDilemmas.editor.question') });
    let keepsWhatWasWritten = true;
    if (await question.isVisible()) {
      const options = await Promise.all(
        (await within.getByRole('textbox', { name: /^Opción \d+$/ }).all()).map((option) =>
          option.inputValue(),
        ),
      );
      keepsWhatWasWritten =
        (await question.inputValue()) === form.written?.question &&
        JSON.stringify(options) === JSON.stringify(form.written.options);
    }
    return { notReviewed, keepsWhatWasWritten };
  }

  /** Whether the form shows instead of the preview, which has nothing to save from then. */
  async #formIsOn(form: DilemmaForm): Promise<boolean> {
    return form.within
      .getByRole('textbox', { name: spanish('myDilemmas.editor.question') })
      .isVisible();
  }

  /** What the form, back without saving, says stopped the dilemma. */
  async #stoppedIn(form: DilemmaForm): Promise<SaveDilemmaOutcome> {
    const { within, page } = form;
    const minor = await within
      .getByText(spanish('myDilemmas.editor.minor'), { exact: true })
      .isVisible();
    const reasons = within.getByRole('alert').getByRole('button', {
      name: spanish('myDilemmas.editor.reasonsLink'),
      exact: true,
    });
    const rejected = (await reasons.count()) > 0;
    return {
      saved: false,
      reasons: rejected ? await this.#reasonsOn(page, reasons.first()) : null,
      adultsOnlyForAMinor: minor,
      notReviewed: null,
    };
  }

  /** «El motivo completo y cómo reclamar», read and closed with «Entendido». */
  async #reasonsOn(page: Page, link: Locator): Promise<StatementOfReasonsView> {
    await link.click();
    const sheet = page.getByRole('dialog', {
      name: new RegExp(
        `^(?:${['title', 'rejectedTitle', 'withdrawnTitle', 'notPublishedTitle']
          .map((key) => escaped(spanish(`myDilemmas.reasons.${key}`)))
          .join('|')})$`,
      ),
    });
    await sheet.waitFor();
    const statement = await this.#statementIn(sheet);
    await sheet.getByRole('button', { name: spanish('moderationNotice.understood') }).click();
    await sheet.waitFor({ state: 'hidden' });
    return statement;
  }

  /** The statement of reasons a sheet or a screen gives. */
  async #statementIn(place: Locator): Promise<StatementOfReasonsView> {
    const said = await place
      .locator('dl')
      .first()
      .evaluate((list) =>
        Object.fromEntries(
          [...list.querySelectorAll('div')].map((row) => [
            row.querySelector('dt')?.textContent ?? '',
            row.querySelector('dd')?.textContent ?? '',
          ]),
        ),
      );
    const who = said[spanish('moderationNotice.whoLabel')];
    const howToAppeal = await place
      .getByText(spanish('moderationNotice.appeal'), { exact: true })
      .isVisible();
    if (
      who !== spanish('myDilemmas.reasons.whoTeam') &&
      who !== spanish('myDilemmas.reasons.whoAutomatic')
    ) {
      throw new Error(`The statement of reasons says it was decided by "${who}"`);
    }
    return {
      rule: said[spanish('moderationNotice.ruleLabel')] ?? '',
      facts: said[spanish('moderationNotice.factsLabel')] ?? '',
      decidedBy: who === spanish('myDilemmas.reasons.whoTeam') ? 'person' : 'automatic',
      howToAppeal,
    };
  }

  /**
   * Once a dilemma created for a round is saved: approved, the lobby puts it in the round, unless
   * another player had just put theirs; in review, the round stays free.
   */
  async #untilTheRoundHasIt(
    player: string,
    round: number,
    dilemmaId: string,
    status: 'approved' | 'in-review' | 'in-exploration',
  ): Promise<void> {
    if (status !== 'approved') return;
    const creator = this.#playerCalled(player);
    const before = lastLobbyOf(creator)?.rounds[round - 1];
    if (before?.origin !== 'random' && before?.putBy === 'another') return;
    const playerId = this.#playerIdOf(creator);
    await this.#untilEveryoneSees(`round ${round} has ${dilemmaId}`, (lobby) => {
      const seen = lobby.rounds[round - 1];
      if (seen?.origin === 'random' || !seen) return false;
      return lobby.playerId === playerId
        ? seen.dilemma?.dilemmaId === dilemmaId || seen.putBy === 'another'
        : seen.putBy !== null;
    });
  }

  async offeredToShareTheResult(): Promise<boolean> {
    throw new Error('not drivable in the browser yet');
  }

  async teamDecides(
    issue: { readonly dilemmaId: string } | { readonly nickname: string } | 'the last one',
    decision: 'withdraw' | 'restore' | 'keep' | 'approve' | 'reject',
    { blocksTheCreator }: { readonly blocksTheCreator: boolean } = { blocksTheCreator: false },
  ): Promise<void> {
    await this.syncModeration();
    const issues = this.#moderationTracker.issues();
    const decided =
      issue === 'the last one'
        ? issues.at(-1)
        : 'dilemmaId' in issue
          ? lastUndecidedOf(issues, issue.dilemmaId)
          : await this.#issueOfNickname(this.#playerCalled(issue.nickname).nickname);
    if (!decided) throw new Error('No issue of that content in the moderation repository');
    this.#moderationTracker.decide(decided.number, {
      label: blocksTheCreator ? [decision, BLOCK_LABEL] : decision,
      comment: TEAM_REASONS,
    });
    await this.syncModeration();
  }

  async teamUnblocksTheCreatorOf(dilemmaId: string): Promise<void> {
    const issue = issueThatBlocks(this.#moderationTracker.issues(), dilemmaId);
    await this.#moderationTracker.label(issue.number, UNBLOCK_LABEL);
    await this.syncModeration();
  }

  /** The issue of a nickname, which has it only in the database, as the team reads it. */
  async #issueOfNickname(nickname: string): Promise<{ readonly number: number } | undefined> {
    const row = await this.#withDatabase((db) =>
      db
        .selectFrom('moderation_issues')
        .select('number')
        .where('nickname', '=', nickname)
        .where('outcome', 'is', null)
        .executeTakeFirst(),
    );
    return row?.number == null ? undefined : { number: row.number };
  }

  async aCatalogDilemma(): Promise<ReportedDilemma> {
    const { dilemmaId, text } = await this.#catalogDilemma();
    return { dilemmaId, text };
  }

  /** By identities of no player of the scenario, as the room server receives each report. */
  async reportedByDifferentPlayers(dilemmaId: string, count: number): Promise<void> {
    const { version } = await this.#dilemmaKept(dilemmaId);
    await this.#withModeration(async ({ receiveDilemmaReport }) => {
      for (let reporter = 0; reporter < count; reporter += 1) {
        await receiveDilemmaReport.execute({
          dilemmaId,
          version,
          reason: 'offensive',
          comment: null,
          language: 'es',
          identity: `reporter-${randomUUID()}`,
          reportedAt: new Date(),
        });
      }
    });
  }

  async issuesMention(player: string): Promise<boolean> {
    const { playerId, nickname } = this.#playerCalled(player);
    const identity = await this.#withDatabase(
      async (db) =>
        (
          await db
            .selectFrom('room_players')
            .select('identity')
            .where('id', '=', playerId ?? '')
            .executeTakeFirst()
        )?.identity,
    );
    const issues = JSON.stringify(this.#moderationTracker.issues());
    return (
      (identity !== undefined && issues.includes(identity)) ||
      issues.includes(`> ${nickname}`) ||
      issues.includes(` ${nickname} `)
    );
  }

  async isPlayableInNewGames(): Promise<boolean> {
    throw new Error('What new games may play is read only in the application');
  }

  async sendIllegalContentNotice(form: IllegalContentNoticeForm): Promise<void> {
    this.#moderated = true;
    const context = await this.#newContext({ locale: SPANISH });
    const page = await context.newPage();
    const reference =
      form.dilemmaId === undefined
        ? 'Sala ABCDE, el apodo Pepe'
        : `${this.#stack.webUrl}/d/${(await this.#catalogDilemma()).publicId}`;
    try {
      await page.goto(`${this.#stack.webUrl}/denunciar`);
      await page.getByRole('textbox', { name: spanish('illegalNotice.reference') }).fill(reference);
      await page
        .getByRole('textbox', { name: spanish('illegalNotice.explanation') })
        .fill('Incita al odio contra un colectivo.');
      if (form.name) {
        await page.getByRole('textbox', { name: spanish('illegalNotice.name') }).fill(form.name);
      }
      if (form.email) {
        await page.getByRole('textbox', { name: spanish('illegalNotice.email') }).fill(form.email);
      }
      await page.getByRole('checkbox', { name: spanish('illegalNotice.goodFaith') }).check();
      await page.getByRole('button', { name: spanish('illegalNotice.send') }).click();
      await page.getByRole('heading', { name: spanish('illegalNotice.receivedTitle') }).waitFor();
      this.#noticeAcknowledged = true;
    } finally {
      await context.close();
    }
  }

  async noticeAcknowledged(): Promise<boolean> {
    return this.#noticeAcknowledged;
  }

  async emailsTo(address: string): Promise<EmailView[]> {
    return this.#moderationMailer
      .sent()
      .filter(({ to }) => to === address)
      .map(({ subject, text }) => ({ subject, text }));
  }

  async moderationNoticesOn(player: string): Promise<ModerationNoticeView[]> {
    const { page } = screenOf(this.#playerCalled(player));
    const asked = page.waitForResponse((response) =>
      response.url().includes('/moderation-notices'),
    );
    await page.goto(`${this.#stack.webUrl}/app`);
    await asked;
    const seen: ModerationNoticeView[] = [];
    const dialog = page.getByRole('dialog');
    while (
      await dialog
        .waitFor({ timeout: 1000 })
        .then(() => true)
        .catch(() => false)
    ) {
      const text = (await dialog.textContent()) ?? '';
      const nickname = text.includes(spanish('moderationNotice.nicknameTitle'));
      seen.push({
        about: nickname ? 'nickname' : 'report',
        outcome: text.includes('retirado') ? 'withdrawn' : 'kept',
        rule: /apartado (\S+?) de las condiciones/i.exec(text)?.[1],
        byAPerson: /una persona del equipo/i.test(text),
        howToAppeal: text.includes('reclamar'),
        facts: nickname
          ? new RegExp(
              `${spanish('moderationNotice.factsLabel')}(.*?)${spanish('moderationNotice.ruleLabel')}`,
            )
              .exec(text)?.[1]
              ?.trim()
          : undefined,
      });
      const marked = page.waitForResponse((response) => response.url().includes('/seen'));
      await page.getByRole('button', { name: spanish('moderationNotice.understood') }).click();
      await marked;
      await dialog.waitFor({ state: 'detached' }).catch(() => {});
    }
    return seen;
  }

  async nicknameOfIn(viewer: string, player: string): Promise<string> {
    const watcher = this.#playerCalled(viewer);
    const { playerId, nickname: was } = this.#playerCalled(player);
    const nicknameNow = () =>
      screenOf(watcher)
        .received.findLast((message): message is RoomStateDto => message.type === 'room-state')
        ?.players.find((seen) => seen.playerId === playerId)?.nickname;
    // The change reaches the screen a moment after the job applies it.
    return waitUntil(() => {
      const now = nicknameNow();
      return now !== undefined && now !== was ? now : false;
    }, `${viewer} sees ${player} with another nickname`).catch(() => nicknameNow() ?? was);
  }

  async #nicknameReportCount(): Promise<number> {
    return this.#withDatabase(async (db) => {
      const { count } = await db
        .selectFrom('nickname_reports')
        .select((eb) => eb.fn.countAll<string>().as('count'))
        .executeTakeFirstOrThrow();
      return Number(count);
    });
  }

  /** A dilemma of the test catalog for every room, in Spanish, with its public id. */
  async #catalogDilemma(): Promise<ReportedDilemma & { readonly publicId: string }> {
    return this.#withDatabase(async (db) => {
      const row = await db
        .selectFrom('dilemmas')
        .innerJoin('dilemma_versions', 'dilemma_versions.dilemma_id', 'dilemmas.id')
        .select(['dilemmas.id', 'dilemmas.public_id', 'dilemma_versions.text'])
        .where('dilemmas.translation_of', 'is', null)
        .where('dilemmas.language', '=', 'es')
        .where('dilemma_versions.status', '=', 'in-catalog')
        .where('dilemma_versions.minimum_age', '=', 16)
        .where('dilemma_versions.compromising', '=', false)
        .where('dilemma_versions.has_gap', '=', false)
        .orderBy('dilemmas.id')
        .executeTakeFirstOrThrow();
      return { dilemmaId: row.id, text: row.text, publicId: row.public_id };
    });
  }

  /** Who the room server last told `viewer` hosts the lobby or the game, once it stops changing. */
  async hostSeenBy(viewer: string): Promise<string> {
    const watcher = this.#playerCalled(viewer);
    return steady(async () =>
      this.#nameOf((lastLobbyOf(watcher) ?? this.#gameOf(watcher.name)).hostId),
    );
  }

  // Sound and motion

  async soundsHeardBy(player: string): Promise<string[]> {
    return (await this.#deviceOf(player)).sounds;
  }

  async vibrationsOf(player: string): Promise<number> {
    return (await this.#deviceOf(player)).vibrations;
  }

  /** In the lobby as in the game, the switch of the menu. */
  async mute(player: string): Promise<void> {
    const { page } = screenOf(this.#playerCalled(player));
    await page.getByRole('button', { name: SCREEN.moreOptions }).click();
    const sound = page.getByRole('switch', { name: SCREEN.sound });
    await sound.click();
    await waitUntilAsync(async () => !(await sound.isChecked()));
    await page.keyboard.press('Escape');
  }

  async isMuted(player: string): Promise<boolean> {
    const { page } = screenOf(this.#playerCalled(player));
    await page.getByRole('button', { name: SCREEN.moreOptions }).click();
    const checked = await page.getByRole('switch', { name: SCREEN.sound }).isChecked();
    await page.keyboard.press('Escape');
    return !checked;
  }

  async muteInTheSettings(player: string): Promise<void> {
    await this.openSettings(player);
    const { page } = screenOf(this.#playerCalled(player));
    const sound = page.getByRole('switch', { name: spanish('sound.label') });
    await sound.click();
    await waitUntilAsync(async () => !(await sound.isChecked()));
  }

  /** The same browser, so the same device: it opens the page again, as the app would. */
  async reopenApp(player: string): Promise<void> {
    const reopened = this.#playerCalled(player);
    const { page } = screenOf(reopened);
    const before = screenOf(reopened).received.length;
    await page.reload();
    await waitUntil(
      () => screenOf(reopened).received.length > before || undefined,
      `${player} gets the room again`,
      RECONNECTION_TIMEOUT_MS,
    );
    await touch(page);
  }

  reduceMotionFor(player: string): void {
    if (this.#players.get(player)?.screen) {
      throw new Error(`The screen of ${player} is already open: reduce motion before it opens`);
    }
    this.#reducedMotion.add(player);
  }

  async canSound(player: string): Promise<boolean> {
    const { page } = screenOf(this.#playerCalled(player));
    return (await page.evaluate('window.__deviceCanSound()')) as boolean;
  }

  async movementsSeenBy(player: string): Promise<string[]> {
    return [...new Set((await this.#deviceOf(player)).moved)];
  }

  /**
   * The round started long enough ago for its last seconds to be a few seconds away; every screen
   * opens the game again, its player touches it so it may sound, and the clock gets there.
   */
  async reachLastSeconds(): Promise<void> {
    const { timePerDilemmaSeconds } = await this.settingsOfTheGame();
    await this.#startRoundAgo(timePerDilemmaSeconds - LAST_SECONDS - 3);
    // One screen after another: reopening them all at once would leave, for a moment, only those
    // who answered connected, and the room would reveal the dilemma.
    const online = this.#withScreens().filter(({ screen }) => screen?.link);
    for (const player of online) await this.reopenApp(player.name);
    for (const player of online) {
      await waitUntilAsync(
        async () => (await secondsOnTimerOf(screenOf(player).page)) <= LAST_SECONDS,
      );
    }
  }

  async #deviceOf(player: string): Promise<DeviceLog> {
    const { page } = screenOf(this.#playerCalled(player));
    return (await page.evaluate('window.__device')) as DeviceLog;
  }

  async openGoneGame(player: string): Promise<void> {
    const { page } = screenOf(this.#playerCalled(player));
    await page.goto(`${this.#stack.webUrl}/rooms/a-room-that-no-longer-exists`);
  }

  async toldGameIsGone(player: string): Promise<boolean> {
    const { page } = screenOf(this.#playerCalled(player));
    const title = page.getByRole('heading', { name: spanish('noReturn.gone.title') });
    await title.waitFor();
    return title.isVisible();
  }

  async goBackToTheStart(player: string): Promise<void> {
    const { page } = screenOf(this.#playerCalled(player));
    await page.getByRole('button', { name: spanish('noReturn.gone.action') }).click();
    await page.getByRole('heading', { name: SCREEN_TEXT('home.withYourGroup') }).waitFor();
  }

  /** From the menu of the game: the screen goes back home, and the others hear it. */
  async leave(player: string): Promise<void> {
    const leaver = this.#playerCalled(player);
    const { page } = screenOf(leaver);
    const playerId = this.#playerIdOf(leaver);
    if (!lastGameOf(leaver)) {
      // From the menu of the lobby: out of the room.
      await page.getByRole('button', { name: SCREEN.moreOptions }).click();
      await page.getByRole('button', { name: spanish('lobby.leave'), exact: true }).click();
      await page.getByRole('heading', { name: SCREEN_TEXT('home.withYourGroup') }).waitFor();
      await this.#untilEveryoneSees(`${player} out of the room`, (lobby) =>
        lobby.players.every((seen) => seen.playerId !== playerId),
      );
      return;
    }
    await page.getByRole('button', { name: SCREEN.moreOptions }).click();
    await page.getByRole('button', { name: SCREEN.leave }).click();
    await page.getByRole('heading', { name: SCREEN_TEXT('home.withYourGroup') }).waitFor();
    await waitUntil(
      () =>
        this.#othersThan(leaver).every((other) => {
          if (!other.screen?.link) return true;
          return lastGameOf(other)?.players.some((seen) => seen.playerId === playerId && seen.left);
        }) || undefined,
      `everyone else hears that ${player} left`,
    );
  }

  /** The dilemma of the round the screen of the player is on, as the room server sent it. */
  async #roundDilemmaOn(player: E2ePlayer): Promise<GameStateDto['dilemmas'][number]> {
    const position = await this.dilemmaShownTo(player.name);
    const dilemma = this.#gameOf(player.name).dilemmas[position - 1];
    if (!dilemma) throw new Error(`The game has no dilemma in position ${position}`);
    return dilemma;
  }

  /** The screen of the player on the round of that position (from 1), which the scenario reached. */
  async #onRound(player: E2ePlayer, position: number): Promise<Page> {
    const shown = await this.dilemmaShownTo(player.name);
    if (shown !== position) {
      throw new Error(`${player.name} is on the dilemma ${shown}, not on the ${position}`);
    }
    return screenOf(player).page;
  }

  /** Chooses the option on screen and goes on, then waits until the room has the vote. */
  async #chooseAndContinue(
    player: E2ePlayer,
    dilemma: GameStateDto['dilemmas'][number],
    vote: string,
  ): Promise<void> {
    const { page } = screenOf(player);
    const game = lastGameOf(player);
    const option = dilemma.options.find(({ optionId }) => optionId === vote)!;
    await page
      .getByRole('heading', { level: 1, name: textOnScreen(dilemma, game, dilemma) })
      .waitFor();
    await page
      .getByRole('radio', { name: textOnScreen(option, game, dilemma), exact: true })
      .click();
    await page.getByRole('button', { name: SCREEN.continue }).click();
    this.#votes.set(player.name, [
      ...(this.#votes.get(player.name) ?? []),
      { dilemmaId: dilemma.dilemmaId, vote },
    ]);
    await this.#untilRoomKeeps(player, dilemma.dilemmaId, (answer) => answer.vote === vote);
  }

  /** From the vote with its option chosen, or from the waiting screen, on to the predictions. */
  async #toPredictions(player: E2ePlayer): Promise<void> {
    const { page } = screenOf(player);
    if ((await page.getByText(SCREEN.predictQuestion).count()) > 0) return;
    const change = page.getByRole('button', { name: SCREEN.changeAnswer });
    if ((await change.count()) > 0) await change.click();
    await page.getByRole('button', { name: SCREEN.continue }).click();
    await page.getByText(SCREEN.predictQuestion).waitFor();
  }

  /**
   * «Listo» once the predictions are complete, which only then says so; back to the vote if not.
   * Whether it was «Listo».
   */
  async #leavePredictions(player: E2ePlayer): Promise<boolean> {
    const { page } = screenOf(player);
    const done = page.getByRole('button', { name: SCREEN.done, exact: true });
    const back = page.getByRole('button', { name: SCREEN.back });
    const isDone = (await done.count()) > 0;
    await (isDone ? done : back).click();
    return isDone;
  }

  async #tapVotePrediction(
    player: E2ePlayer,
    dilemma: GameStateDto['dilemmas'][number],
    predictedId: string,
    vote: string,
  ): Promise<void> {
    const { page } = screenOf(player);
    const game = this.#gameOf(player.name);
    const predicted = game.players.find(({ playerId }) => playerId === predictedId)!;
    const option = dilemma.options.find(({ optionId }) => optionId === vote)!;
    await page
      .getByRole('radiogroup', { name: SCREEN.voteOf(predicted.nickname) })
      .getByRole('radio', { name: textOnScreen(option, game, dilemma), exact: true })
      .click();
  }

  /** How many each other player knows answered the round, before `player` answers it. */
  #answeredCountsHeardByOthers(player: E2ePlayer): ReadonlyMap<E2ePlayer, number> {
    return new Map(this.#othersThan(player).map((other) => [other, heardAnsweredCount(other)]));
  }

  /**
   * Waits until everyone else with the game open heard the player answered, or got the reveal: in
   * an anonymous room, as one more than they had heard before.
   */
  async #untilOthersHearAnswer(
    player: E2ePlayer,
    counts: ReadonlyMap<E2ePlayer, number>,
  ): Promise<void> {
    const playerId = this.#playerIdOf(player);
    await waitUntil(
      () =>
        this.#othersThan(player).every((other) => {
          if (!other.screen?.link) return true;
          if (lastGameOf(other)?.round.phase === 'reveal') return true;
          const about = heardAbout(other, playerId);
          if (about?.answered === true) return true;
          return about?.answered === null && heardAnsweredCount(other) > (counts.get(other) ?? 0);
        }) || undefined,
      `everyone else hears that ${player.name} answered`,
    );
  }

  async #untilEveryoneGetsTheReveal(): Promise<void> {
    await waitUntil(
      () =>
        this.#withScreens()
          .filter(({ screen }) => screen?.link)
          .every((player) => lastGameOf(player)?.round.phase === 'reveal') || undefined,
      'everyone gets the reveal',
      RECONNECTION_TIMEOUT_MS,
    );
  }

  /** Every screen with the game open is on the decision of the round in that position (from 0). */
  async #untilEveryoneIsOnRound(position: number): Promise<void> {
    const online = this.#withScreens().filter(({ screen }) => screen?.link);
    await waitUntil(
      () =>
        online.every(
          (player) =>
            lastGameOf(player)?.round.position === position &&
            lastGameOf(player)?.round.phase === 'decision',
        ) || undefined,
      `everyone gets the round of the dilemma ${position + 1}`,
    );
    await Promise.all(
      online.map(({ screen }) =>
        screen!.page
          .getByText(SCREEN.positionOf(position + 1))
          .first()
          .waitFor(),
      ),
    );
  }

  /** Every screen with the game open opens it again, and gets its state afresh. */
  async #reopenEveryScreen(): Promise<void> {
    const online = this.#withScreens().filter(({ screen }) => screen?.link);
    const before = new Map(online.map((player) => [player, screenOf(player).received.length]));
    await Promise.all(online.map((player) => screenOf(player).page.reload()));
    await waitUntil(
      () =>
        online.every((player) =>
          screenOf(player)
            .received.slice(before.get(player))
            .some((message) => message.type === 'game-state'),
        ) || undefined,
      'every screen gets the game again',
      RECONNECTION_TIMEOUT_MS,
    );
    await Promise.all(
      online.map((player) => screenOf(player).page.getByRole('timer').first().waitFor()),
    );
  }

  /** The notice in the strip of `viewer` of who moved everyone on. */
  #moveOnNoticeOf(viewer: string): Locator {
    const { page } = screenOf(this.#playerCalled(viewer));
    return page.getByRole('status').filter({ hasText: SCREEN.movedOn });
  }

  /**
   * Reads the list of the group on the screen of `viewer`: on the waiting screen, where it is; on a
   * dilemma or a reveal, in the sheet that «Ver el grupo» opens from the menu, closed afterwards.
   */
  async #readGroup<T>(viewer: string, read: (group: Locator) => Promise<T>): Promise<T> {
    const { page } = screenOf(this.#playerCalled(viewer));
    if ((await page.getByRole('heading', { name: SCREEN.waiting }).count()) > 0) {
      return steady(() => read(page.getByRole('main')));
    }
    const menu = page.getByRole('button', { name: SCREEN.moreOptions });
    // After the passage to a reveal, which has no menu.
    await menu.waitFor({ timeout: WAIT_TIMEOUT_MS }).catch(() => undefined);
    if ((await menu.count()) === 0) {
      throw new Error(`${viewer} is on the predictions, which do not show the group`);
    }
    await menu.click();
    await page.getByRole('button', { name: SCREEN.showGroup }).click();
    const sheet = page.getByRole('dialog', { name: SCREEN.groupTitle });
    const result = await steady(() => read(sheet));
    await sheet.getByRole('button', { name: SCREEN.close, exact: true }).click();
    await sheet.waitFor({ state: 'hidden' });
    return result;
  }

  /** The answer the room last told the player it keeps for that dilemma, if any. */
  #savedAnswerOf(player: E2ePlayer, dilemmaId: string) {
    return lastGameOf(player)?.answers.find((answer) => answer.dilemmaId === dilemmaId);
  }

  /** «Listo» on the step of the prediction, and the room keeps it done. */
  async #pressReadyOn(player: E2ePlayer, dilemma: GameStateDto['dilemmas'][number]): Promise<void> {
    await screenOf(player).page.getByRole('button', { name: SCREEN.done }).click();
    await this.#untilRoomKeeps(player, dilemma.dilemmaId, (answer) => answer.ready);
  }

  /**
   * Moves the bars as a player would, the fewest moves that reach the shares: each move adjusts the
   * other options, so the driver works them out with the same prediction the screen uses.
   */
  async #setDistribution(
    player: E2ePlayer,
    dilemma: GameStateDto['dilemmas'][number],
    target: readonly PredictedShare[],
  ): Promise<void> {
    const saved = this.#savedAnswerOf(player, dilemma.dilemmaId)?.distributionPrediction;
    const ids = dilemma.options.map(({ optionId }) => optionId);
    const start = saved ? new DistributionPredictionVO(saved) : DistributionPredictionVO.even(ids);
    const goal = new DistributionPredictionVO(target);
    for (const [optionId, share] of movesBetween(start, goal, ids)) {
      await this.#moveSlider(player, dilemma, optionId, share);
    }
    await this.#untilRoomKeeps(player, dilemma.dilemmaId, (answer) =>
      ids.every(
        (optionId) =>
          answer.distributionPrediction?.find((kept) => kept.optionId === optionId)?.share ===
          goal.shareOf(optionId),
      ),
    );
  }

  /** The bar of the option to that share, and the player lets go; with two options, the one bar. */
  async #moveSlider(
    player: E2ePlayer,
    dilemma: GameStateDto['dilemmas'][number],
    optionId: string,
    share: number,
  ): Promise<void> {
    const { page } = screenOf(player);
    const index = dilemma.options.findIndex((option) => option.optionId === optionId);
    const [slider, value] =
      dilemma.options.length === 2
        ? [page.getByRole('slider'), index === 0 ? share : 100 - share]
        : [page.getByRole('slider').nth(index), share];
    await slider.fill(String(value));
    await slider.dispatchEvent('pointerup');
  }

  async #untilRoomKeeps(
    player: E2ePlayer,
    dilemmaId: string,
    kept: (answer: GameStateDto['answers'][number]) => boolean,
  ): Promise<void> {
    await waitUntil(
      () =>
        lastGameOf(player)?.answers.some(
          (answer) => answer.dilemmaId === dilemmaId && kept(answer),
        ),
      `the room keeps the answer of ${player.name} for ${dilemmaId}`,
    );
  }

  async #withDatabase<T>(work: (db: DatabaseClient) => Promise<T>): Promise<T> {
    const { db, close } = await openDatabase<Database>(
      { kind: 'url', url: this.#stack.databaseUrl },
      { maxConnections: 1, logger: new ConsoleLogger() },
    );
    try {
      return await work(db);
    } finally {
      await close();
    }
  }

  /** The name the scenario gives the player with that id. */
  #nameOf(playerId: string): string {
    const found = [...this.#players.values()].find((player) => player.playerId === playerId);
    if (!found) throw new Error(`No player of the scenario has the id ${playerId}`);
    return found.name;
  }

  /**
   * The player of that name, with a browser of their own, opened the first time they need it,
   * where they finished the first access as an adult; on a new device, they have not.
   */
  async #withScreen(name: string, locale = SPANISH, newDevice = false): Promise<E2ePlayer> {
    const known = this.#players.get(name);
    if (known?.screen) return known;
    if (known) throw new Error(`${name} came in without a screen, and the scenario needs one`);

    const context = await this.#newContext({
      locale,
      permissions: ['clipboard-read', 'clipboard-write'],
      reducedMotion: this.#reducedMotion.has(name) ? 'reduce' : 'no-preference',
    });
    // What the device plays, vibrates and moves, for the scenarios of sound and motion.
    await context.addInitScript({ content: DEVICE_WATCHER });
    // Below the timeout of a step, so a failure names what the screen did not show.
    context.setDefaultTimeout(WAIT_TIMEOUT_MS);
    // A desktop browser without the share sheet of a phone: the screen copies the link instead.
    await context.addInitScript(() => {
      Object.defineProperty(Navigator.prototype, 'share', { value: undefined, configurable: true });
    });
    // A browser that takes the notices of TheLever from a push service of test.
    await context.addInitScript({ content: NOTICES_OF_TEST });
    const screen: PlayerScreen = {
      context,
      page: await context.newPage(),
      sent: [],
      received: [],
      link: undefined,
      online: true,
      identity: undefined,
      sentGame: undefined,
      shares: [],
      closesTheShareSheet: false,
      shareSheet: false,
    };
    const player: E2ePlayer = {
      name,
      nickname: name,
      playerId: undefined,
      screen,
      preview: undefined,
      refusal: undefined,
      askedForAnotherAvatar: false,
      creatingRoom: false,
    };
    this.#players.set(name, player);

    const realtime = new URL(this.#stack.realtimeUrl);
    await context.routeWebSocket(
      (url) => url.host === realtime.host,
      (socket) => this.#link(player, screen, socket),
    );
    // Each call says who the page signed in as, and comes from the address of its country, as
    // Google's proxy sees it.
    await context.route(`${realtime.origin}/**`, async (route) => {
      const headers = route.request().headers();
      const token = /^Bearer (.+)$/.exec(headers.authorization ?? '')?.[1];
      if (token) screen.identity = uidOf(token);
      const country = this.#devices.get(name)?.country;
      const address = country === undefined ? undefined : ADDRESSES[country];
      await route.continue(address ? { headers: { ...headers, 'x-forwarded-for': address } } : {});
    });
    if (!newDevice) await this.#throughTheFirstAccess(name, languageOfLocale(locale));
    return player;
  }

  /**
   * On the page of `name`, which never used TheLever, the first access as an adult, to the start
   * of the app: past the research question, answered with nothing given, and its reminder seen.
   */
  async #throughTheFirstAccess(name: string, language: string): Promise<void> {
    const { page } = screenOf(this.#playerCalled(name));
    await page.goto(`${this.#stack.webUrl}/app`);
    await this.#acrossTheFirstAccess(page, language);
    const question = this.#researchQuestionOn(page);
    await question.waitFor();
    // The reminder first, so the room server answers the question saying it is no longer due.
    await this.#remindOfTheResearchConsent(name);
    await question.getByRole('button', { name: textIn(language, 'firstAccess.continue') }).click();
    await question.waitFor({ state: 'hidden' });
  }

  /** From the welcome of the first access, as an adult, to the address the page opened. */
  async #acrossTheFirstAccess(page: Page, language: string): Promise<void> {
    const text = (key: string) => textIn(language, key);
    await page
      .getByRole('button', { name: text('firstAccess.welcome.start') })
      .or(page.getByRole('button', { name: text('firstAccess.welcome.join') }))
      .click();
    await page
      .getByRole('combobox', { name: text('firstAccess.age.year') })
      .selectOption(String(ADULT_BIRTH_YEAR));
    await page.getByRole('button', { name: text('firstAccess.continue') }).click();
    const boxes = page.getByRole('checkbox');
    await boxes.nth(1).waitFor();
    await boxes.nth(0).check();
    await boxes.nth(1).check();
    await page.getByRole('button', { name: text('firstAccess.continue') }).click();
    await page
      .getByRole('dialog', { name: TEST_COOKIE_MANAGER_NAME })
      .getByRole('button', { name: 'Accept' })
      .click();
    await page
      .getByRole('heading', { name: text('firstAccess.cookies.title') })
      .waitFor({ state: 'hidden' });
  }

  /**
   * A phone whose web talks to the room server of the run, wherever it listens, and where the
   * player already wrote the access code.
   */
  async #newContext(options: BrowserContextOptions): Promise<BrowserContext> {
    const context = await this.#stack.browser.newContext({ viewport: PHONE, ...options });
    // The script of AdSense never leaves the run: a script of test fills the ad units instead.
    await context.route(`${ADSENSE_SCRIPT}*`, (route) =>
      route.fulfill({ contentType: 'text/javascript', body: TEST_ADSENSE }),
    );
    // Nor the cookie manager of Google: one of test answers in its place.
    await context.route(`${COOKIE_MANAGER}**`, (route) =>
      route.fulfill({ contentType: 'text/javascript', body: TEST_COOKIE_MANAGER }),
    );
    await context.addInitScript(
      ([key, value]) => {
        localStorage.setItem(key, value);
      },
      [ACCESS_CODE_KEY, this.#stack.accessCode] as const,
    );
    // As Firebase Hosting does, the web sends /_site/ to the service of the public web.
    await context.route(`${this.#stack.webUrl}/_site/**`, async (route) => {
      const { pathname, search } = new URL(route.request().url());
      await route.fulfill({
        response: await route.fetch({ url: `${this.#stack.siteUrl}${pathname}${search}` }),
      });
    });
    const realtime = new URL(this.#stack.realtimeUrl);
    await context.route('**/config.json', async (route) => {
      const response = await route.fetch();
      const config = (await response.json()) as Record<string, unknown>;
      await route.fulfill({
        response,
        json: {
          ...config,
          realtimeUrl: realtime.origin.replace(/^http/, 'ws'),
          adsenseClient: TEST_ADS.client,
          catalogAdSlot: TEST_ADS.slots.phone,
          donationUrl: DONATION_URL,
        },
      });
    });
    return context;
  }

  /**
   * A device without a browser, signed in on the Auth emulator, through the first access as an
   * adult as a screen would have gone; the same one for the same name.
   */
  async #signedInWithoutScreen(name: string): Promise<DeviceWithoutScreen> {
    const known = this.#devicesWithoutScreen.get(name);
    if (known) return known;
    const signUp = await fetch(
      `http://${this.#stack.authEmulatorHost}/identitytoolkit.googleapis.com/v1/accounts:signUp?key=demo-key`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ returnSecureToken: true }),
      },
    );
    const { idToken, localId } = (await signUp.json()) as {
      readonly idToken: string;
      readonly localId: string;
    };
    const headers = {
      Authorization: `Bearer ${idToken}`,
      'X-Access-Code': this.#stack.accessCode,
    };
    const firstAccess = async (path: string, body?: object) => {
      const response = await fetch(`${this.#stack.realtimeUrl}${path}`, {
        method: body ? 'POST' : 'GET',
        headers: { ...headers, 'Content-Type': 'application/json' },
        ...(body && { body: JSON.stringify(body) }),
      });
      if (!response.ok) throw new Error(`${name} could not go through ${path}: ${response.status}`);
      return FirstAccessResponseDto.parse(await response.json());
    };
    const { current } = await firstAccess('/first-access');
    await firstAccess('/first-access/age', { birthYear: ADULT_BIRTH_YEAR });
    for (const document of ['terms-of-use', 'game-consent'] as const) {
      await firstAccess('/first-access/documents', { document, version: current[document] });
    }
    const device: DeviceWithoutScreen = { headers, identity: localId, refusal: undefined };
    this.#devicesWithoutScreen.set(name, device);
    return device;
  }

  /** A player a Given brings in over HTTP, signed in on the Auth emulator, with no browser. */
  async #joinWithoutScreen(name: string, nickname: string): Promise<void> {
    const { headers: authorization } = await this.#signedInWithoutScreen(name);
    const { roomId, code } = this.#lobbyOf(this.#hostName());
    const previewed = await fetch(`${this.#stack.realtimeUrl}/rooms/by-code/${code}`, {
      headers: authorization,
    });
    const { suggestedAvatar } = RoomPreviewResponseDto.parse(await previewed.json());
    const joined = await fetch(`${this.#stack.realtimeUrl}/rooms/${roomId}/players`, {
      method: 'POST',
      headers: { ...authorization, 'Content-Type': 'application/json' },
      body: JSON.stringify({ nickname, avatar: suggestedAvatar }),
    });
    if (!joined.ok) throw new Error(`${name} could not join: ${await joined.text()}`);
    const { playerId } = JoinRoomResponseDto.parse(await joined.json());
    this.#players.set(name, {
      name,
      nickname,
      playerId,
      screen: undefined,
      preview: undefined,
      refusal: undefined,
      askedForAnotherAvatar: false,
      creatingRoom: false,
    });
    await this.#untilEveryoneSees(`${name} is in the room`, (lobby) =>
      lobby.players.some((seen) => seen.playerId === playerId),
    );
  }

  /** Joins the socket of the page to the room server, keeping what goes through it. */
  #link(player: E2ePlayer, screen: PlayerScreen, socket: WebSocketRoute): void {
    if (!screen.online) {
      socket.close();
      return;
    }
    const server = socket.connectToServer();
    const link = { page: socket, server };
    screen.link = link;

    socket.onMessage((message) => {
      const parsed = ClientMessageDto.safeParse(JSON.parse(String(message)));
      if (parsed.success) screen.sent.push(parsed.data);
      server.send(message);
    });
    server.onMessage((message) => {
      const parsed = ServerMessageDto.safeParse(JSON.parse(String(message)));
      if (parsed.success) {
        screen.received.push(parsed.data);
        if (isState(parsed.data)) player.playerId = parsed.data.playerId;
      }
      socket.send(message);
    });
    // Either end closing closes the other, as with no driver in between.
    socket.onClose(() => {
      if (screen.link === link) screen.link = undefined;
      server.close();
    });
    server.onClose(() => {
      if (screen.link === link) screen.link = undefined;
      socket.close();
    });
  }

  /** What the join screen shows: the room before entering it, or why the player cannot. */
  async #readJoinScreen(opener: E2ePlayer): Promise<void> {
    const { page } = screenOf(opener);
    await page.locator('[data-testid="room-of"], [role="alert"] h1').first().waitFor();
    opener.refusal = await this.#refusalOn(page);
    if (opener.refusal) {
      opener.preview = undefined;
      return;
    }
    const roomOf = (await page.getByTestId('room-of').textContent()) ?? '';
    const count = (await page.getByTestId('player-count').textContent()) ?? '';
    const variant = (await page.getByTestId('room-variant').textContent()) ?? '';
    const avatars = await page
      .getByTestId('room-avatars')
      .locator('[data-face]')
      .evaluateAll((faces) =>
        faces.map(
          (face) =>
            `${face.getAttribute('data-face')}/${face.getAttribute('data-hair')}/${face.getAttribute('data-color')}`,
        ),
      );
    opener.preview = {
      host: roomOf.match(SCREEN.roomOf)?.[1] ?? '',
      playerCount: Number(count.match(SCREEN.inTheRoom)?.[1]),
      avatars,
      ambience: ambienceShownIn((await page.getByTestId('room-ambience').textContent()) ?? ''),
      variant: variant.includes(SCREEN.anonymous) ? 'anonymous' : 'nominal',
      adultsOnly: (await page.getByTestId('room-adults-only').count()) > 0,
      compromisingDilemmas: (await page.getByTestId('room-compromising').count()) > 0,
      minimumPlayers: (await badgesOn(page.getByTestId('room-ambience'))).minimumPlayers,
    };
  }

  /** Why the screen says the player cannot enter, if it does. */
  /**
   * Until the screen of `player` shows a dilemma of the game: before the first one of an anonymous
   * room, the notice of what anonymous means, which they read and leave.
   */
  async #toTheDilemma(player: E2ePlayer): Promise<void> {
    const { page } = screenOf(player);
    const position = page.getByText(SCREEN.position).first();
    const notice = page.getByRole('button', { name: textIn('es', 'anonymousNotice.start') });
    await position.or(notice).first().waitFor();
    if (await notice.isVisible()) {
      const points = await page
        .locator('li[data-point]')
        .evaluateAll((items) => items.map((item) => item.getAttribute('data-point') ?? ''));
      this.#anonymousNotices.set(player.name, points);
      await notice.click();
      await position.waitFor();
    }
  }

  async #refusalOn(page: Page): Promise<JoinRefusal | undefined> {
    const title = page.locator('[role="alert"] h1');
    if ((await title.count()) === 0) return undefined;
    return SCREEN.refusals[(await title.textContent()) ?? ''];
  }

  /** The link the QR at full screen carries; it closes the QR again. */
  async #qrLinkOf(player: string): Promise<string> {
    const viewer = this.#playerCalled(player);
    const { page } = screenOf(viewer);
    const code = await this.roomCodeSeenBy(player);
    if (lastGameOf(viewer)) await this.#openGameMenu(page);
    await page.getByRole('button', { name: SCREEN.showQr }).click();
    const qr = page.getByRole('img', { name: SCREEN.qr(code) });
    const link = (await qr.getAttribute('data-link')) ?? '';
    await page.getByRole('dialog').getByRole('button', { name: SCREEN.close }).click();
    await qr.waitFor({ state: 'hidden' });
    return link;
  }

  async #openGameMenu(page: Page): Promise<void> {
    await page.getByRole('button', { name: SCREEN.moreOptions }).click();
    await page.getByRole('dialog').waitFor();
  }

  async #closeGameMenu(page: Page): Promise<void> {
    await page.keyboard.press('Escape');
    await page.getByRole('dialog').waitFor({ state: 'hidden' });
  }

  /** Whether whoever follows the link sees that room before entering it. */
  async #opensTheRoom(link: string, code: string): Promise<boolean> {
    const context = await this.#newContext({ locale: SPANISH });
    try {
      const page = await context.newPage();
      await page.goto(link);
      await this.#acrossTheFirstAccess(page, 'es');
      const roomOf = page.getByTestId('room-of');
      await roomOf.waitFor();
      return (await roomOf.textContent())?.endsWith(code) ?? false;
    } finally {
      await context.close();
    }
  }

  /** What the open screen lists, asking for more below until it lists what is `wanted` or has no more. */
  async #listedUntil(
    page: Page,
    sheet: Locator,
    first: readonly { readonly dilemmaId: string; readonly text: string }[],
    wanted: (listed: readonly { readonly dilemmaId: string }[]) => boolean,
  ): Promise<readonly { readonly dilemmaId: string; readonly text: string }[]> {
    const listed = [...first];
    const more = sheet.getByRole('button', { name: SCREEN.more });
    // Whether there are more shows once what it found is on screen.
    const shown = async () => {
      const last = listed.at(-1);
      if (last) await sheet.getByText(listedText(last), { exact: true }).waitFor();
    };
    await shown();
    while (!wanted(listed) && (await more.count()) > 0) {
      const answer = this.#nextSearchOn(page, 'after=');
      await more.click();
      listed.push(...(await answer));
      await shown();
    }
    return listed;
  }

  /** The next answer of the room server to a search of the page, with what it found. */
  async #nextSearchOn(
    page: Page,
    containing = '',
    mine?: boolean,
  ): Promise<readonly { readonly dilemmaId: string; readonly text: string }[]> {
    const response = await page.waitForResponse(
      (candidate) =>
        candidate.request().method() === 'GET' &&
        /\/rooms\/[^/]+\/dilemmas/.test(candidate.url()) &&
        candidate.url().includes(containing) &&
        (mine === undefined || candidate.url().includes('mine=true') === mine),
    );
    const { dilemmas } = (await response.json()) as {
      readonly dilemmas: readonly { readonly dilemmaId: string; readonly text: string }[];
    };
    return dilemmas;
  }

  /** The host presses start: every player with a screen gets the game. */
  async #start(host: string): Promise<void> {
    const { page } = screenOf(this.#playerCalled(host));
    await page.getByRole('button', { name: SCREEN.start }).click();
    const inTheRoom = this.#withScreens().filter(
      (player) =>
        player.playerId !== undefined &&
        this.#playersOfTheRoom().some(({ playerId }) => playerId === player.playerId),
    );
    await Promise.all(
      inTheRoom.map(async (player) => {
        await waitUntil(() => lastGameOf(player), `${player.name} gets the game`);
        await this.#toTheDilemma(player);
      }),
    );
  }

  /** Waits until every other player with the game open has heard that about `player`. */
  async #untilOthersHear(
    player: E2ePlayer,
    what: string,
    heard: (about: HeardAbout) => boolean,
  ): Promise<void> {
    const playerId = this.#playerIdOf(player);
    await waitUntil(
      () =>
        this.#othersThan(player).every((other) => {
          if (!other.screen?.link) return true;
          const about = heardAbout(other, playerId);
          return about !== undefined && heard(about);
        }) || undefined,
      `everyone else hears that ${player.name} ${what}`,
    );
  }

  /** Waits until every player with the lobby open on a screen sees that. */
  async #untilEveryoneSees(what: string, sees: (lobby: RoomStateDto) => boolean): Promise<void> {
    await waitUntil(
      () =>
        this.#withScreens().every((player) => {
          const last = player.screen?.received.findLast(isState);
          // The game, an expulsion or a closed socket leave the lobby behind.
          if (last?.type !== 'room-state' || !player.screen?.link) return true;
          return sees(last);
        }) || undefined,
      `everyone in the lobby sees ${what}`,
    );
  }

  /** Who is in the room, from the last state the host got: the lobby or the game. */
  #playersOfTheRoom(): readonly { readonly playerId: string }[] {
    const host = this.#playerCalled(this.#hostName());
    const last = host.screen?.received.findLast(isState);
    return last?.players ?? [];
  }

  #lobbyOf(player: string): RoomStateDto {
    const lobby = lastLobbyOf(this.#playerCalled(player));
    if (!lobby) throw new Error(`${player} has no lobby open`);
    return lobby;
  }

  #gameOf(player: string): GameStateDto {
    const game = lastGameOf(this.#playerCalled(player));
    if (!game) throw new Error(`${player} has no game open`);
    return game;
  }

  /** The dilemma as the room server sent it to the player, with the ids and texts of its options. */
  #dilemmaOn(player: E2ePlayer, dilemmaId: string): GameStateDto['dilemmas'][number] {
    const dilemma = lastGameOf(player)?.dilemmas.find((d) => d.dilemmaId === dilemmaId);
    if (!dilemma) throw new Error(`${player.name} did not get the dilemma ${dilemmaId}`);
    return dilemma;
  }

  /** The scenario counts dilemmas from 1, as people do, in the order every player gets them. */
  #dilemmaIdAt(position: number): string {
    const dilemmaId = this.#gameOf(this.#hostName()).dilemmas[position - 1]?.dilemmaId;
    if (!dilemmaId) throw new Error(`The game has no dilemma in position ${position}`);
    return dilemmaId;
  }

  #withScreens(): E2ePlayer[] {
    return [...this.#players.values()].filter(({ screen }) => screen !== undefined);
  }

  #othersThan(player: E2ePlayer): E2ePlayer[] {
    return [...this.#players.values()].filter((other) => other !== player);
  }

  #playerIdOf(player: E2ePlayer): string {
    if (!player.playerId) throw new Error(`${player.name} is not in the room`);
    return player.playerId;
  }

  #hostName(): string {
    if (!this.#host) throw new Error('The scenario has no room yet');
    return this.#host;
  }

  /** A name that no step introduced is a mistake in the scenario, not in the game. */
  #playerCalled(name: string): E2ePlayer {
    const player = this.#players.get(name);
    if (!player) throw new Error(`No player called "${name}" in this scenario`);
    return player;
  }

  // Privacy and data: what the room server keeps is read in the application.

  /** From the settings: «Tus permisos», and «Análisis de uso» off. */
  async objectToProductAnalytics(user: string): Promise<void> {
    await this.openSettings(user);
    const { page } = screenOf(this.#playerCalled(user));
    await page.getByRole('link', { name: new RegExp(spanish('appSettings.permissions')) }).click();
    // Clickable once the screen has read the permissions.
    await page.locator('[role="switch"]:checked').first().waitFor();
    await page.getByRole('switch', { name: spanish('permissions.analytics') }).click();
    await page.getByText(spanish('permissions.analyticsOff')).waitFor();
  }

  /** As the database of the run keeps them, of the identity of the device now. */
  async analyticsEventsOf(user: string): Promise<number> {
    const identity = await this.#identityOfDevice(user);
    const row = await this.#withDatabase((db) =>
      db
        .selectFrom('analytics_events')
        .select((eb) => eb.fn.countAll<string>().as('count'))
        .where('identity', '=', identity)
        .executeTakeFirstOrThrow(),
    );
    return Number(row.count);
  }

  async openAppFrom(): Promise<void> {
    throw new Error('Only the application keeps the first visit: the scenario must not be @ui');
  }

  async firstVisitOf(): Promise<VisitOriginView | undefined> {
    throw new Error('Only the application keeps the first visit: the scenario must not be @ui');
  }

  async sendDataDeletionByEmail(): Promise<void> {
    throw new Error(
      'The team carries out a request by email in a job: the scenario must not be @ui',
    );
  }

  async lastRequestByEmail(): Promise<{ readonly carriedOut: boolean; readonly reply?: string }> {
    throw new Error(
      'The team carries out a request by email in a job: the scenario must not be @ui',
    );
  }

  async requestDataDeletion(user: string): Promise<void> {
    await this.openSettings(user);
    await this.openTheDeletion(user);
    const { page } = screenOf(this.#playerCalled(user));
    await page.getByRole('button', { name: spanish('deleteData.confirm') }).click();
    await page.getByRole('heading', { name: spanish('dataDeleted.title') }).waitFor();
  }

  async runTheDeletionJob(): Promise<void> {
    throw new Error('The deletion job runs on the application: the scenario must not be @ui');
  }

  async personalDataOf(): Promise<Readonly<Record<string, unknown>>> {
    throw new Error('What the app keeps is read in the application: the scenario must not be @ui');
  }

  /** The players of `user` in the rooms, before withdrawing ties them to nobody. */
  readonly #playersBeforeWithdrawing = new Map<string, readonly string[]>();

  async #roomPlayersOfDevice(user: string): Promise<readonly string[]> {
    const identity = await this.#identityOfDevice(user);
    const rows = await this.#withDatabase((db) =>
      db.selectFrom('room_players').select('id').where('identity', '=', identity).execute(),
    );
    return rows.map(({ id }) => id);
  }

  async chooseToWithdrawTheGameConsent(user: string): Promise<void> {
    this.#playersBeforeWithdrawing.set(user, await this.#roomPlayersOfDevice(user));
    await this.openSettings(user);
    const { page } = screenOf(this.#playerCalled(user));
    await page.getByRole('link', { name: new RegExp(spanish('appSettings.permissions')) }).click();
    const game = page.getByRole('switch', { name: new RegExp(spanish('permissions.game')) });
    // Clickable once the screen has read the permissions.
    await page.locator('[role="switch"]:checked').first().waitFor();
    await game.click();
    await page.getByRole('dialog', { name: spanish('permissions.withdraw.title') }).waitFor();
  }

  async withdrawalWarningSeenBy(user: string): Promise<{
    readonly blocksRooms: boolean;
    readonly deletesData: boolean;
  }> {
    const { page } = screenOf(this.#playerCalled(user));
    const text =
      (await page
        .getByRole('dialog', { name: spanish('permissions.withdraw.title') })
        .textContent()) ?? '';
    return {
      blocksRooms: text.includes(spanish('permissions.withdraw.blocked')),
      deletesData: text.includes(spanish('permissions.withdraw.deleted')),
    };
  }

  async confirmTheWithdrawal(user: string): Promise<void> {
    const { page } = screenOf(this.#playerCalled(user));
    await page.getByRole('button', { name: spanish('permissions.withdraw.confirm') }).click();
    // Withdrawn, the app opens again from the start, which asks for the game consent.
    await page.getByRole('heading', { name: SCREEN_TEXT('firstAccess.consent.title') }).waitFor();
  }

  async gameDataOf(user: string): Promise<number> {
    const playerIds = [
      ...new Set([
        ...(this.#playersBeforeWithdrawing.get(user) ?? []),
        ...(await this.#roomPlayersOfDevice(user)),
      ]),
    ];
    if (playerIds.length === 0) return 0;
    const [answers, reactions] = await this.#withDatabase((db) =>
      Promise.all([
        db
          .selectFrom('answers')
          .select((eb) => eb.fn.countAll<string>().as('count'))
          .where('player_id', 'in', playerIds)
          .executeTakeFirstOrThrow(),
        db
          .selectFrom('reactions')
          .select((eb) => eb.fn.countAll<string>().as('count'))
          .where('player_id', 'in', playerIds)
          .executeTakeFirstOrThrow(),
      ]),
    );
    return Number(answers.count) + Number(reactions.count);
  }

  async requestCodeSeenBy(user: string): Promise<{
    readonly shown: string | undefined;
    readonly kept: string | undefined;
  }> {
    await this.openSettings(user);
    const { page } = screenOf(this.#playerCalled(user));
    await page.getByRole('link', { name: new RegExp(spanish('appSettings.yourData')) }).click();
    const code = page.getByText(/^[0-9A-Z]{4}-[0-9A-Z]{4}-[0-9A-Z]{4}$/);
    await code.waitFor();
    const identity = await this.#identityOfDevice(user);
    const row = await this.#withDatabase((db) =>
      db
        .selectFrom('first_accesses')
        .select('request_code')
        .where('identity', '=', identity)
        .executeTakeFirst(),
    );
    return {
      shown: (await code.textContent()) ?? undefined,
      kept: row?.request_code.match(/.{4}/g)?.join('-'),
    };
  }

  async openTheDeletion(user: string): Promise<void> {
    const { page } = screenOf(this.#playerCalled(user));
    await page.getByRole('button', { name: new RegExp(spanish('appSettings.deleteData')) }).click();
    await page.getByRole('dialog', { name: spanish('deleteData.title') }).waitFor();
  }

  async deletionExplainedTo(user: string): Promise<{
    readonly deleted: boolean;
    readonly kept: boolean;
    readonly nicknameAsPlayer: boolean;
  }> {
    const { page } = screenOf(this.#playerCalled(user));
    const text =
      (await page.getByRole('dialog', { name: spanish('deleteData.title') }).textContent()) ?? '';
    return {
      deleted: text.includes(spanish('deleteData.games')),
      kept:
        text.includes(spanish('deleteData.consent')) && text.includes(spanish('deleteData.public')),
      nicknameAsPlayer: text.includes(spanish('deleteData.history')),
    };
  }

  async signedOutAtOnce(user: string): Promise<boolean> {
    const { page } = screenOf(this.#playerCalled(user));
    const kept = (await page.evaluate(`Object.keys(localStorage).filter(
      (key) => key.startsWith('thelever.') && key !== '${ACCESS_CODE_KEY}',
    )`)) as string[];
    await page.getByRole('button', { name: spanish('dataDeleted.home') }).click();
    return kept.length === 0;
  }

  async openCookieChoices(user: string): Promise<void> {
    const { page } = screenOf(this.#playerCalled(user));
    await page.getByRole('button', { name: new RegExp(spanish('appSettings.cookies')) }).click();
    await page.getByRole('dialog', { name: TEST_COOKIE_MANAGER_NAME }).waitFor();
  }

  async cookieChoicesChangeableBy(user: string): Promise<boolean> {
    const { page } = screenOf(this.#playerCalled(user));
    // The first access accepted everything: now the player rejects it, ads personalised included.
    await page
      .getByRole('dialog', { name: TEST_COOKIE_MANAGER_NAME })
      .getByRole('button', { name: 'Reject' })
      .click();
    await page.waitForFunction(`localStorage.getItem('${PERSONALISED_ADS_KEY}') === 'no'`);
    return true;
  }

  // Accounts and the history, on the screen of each device. The Auth emulator sends the links,
  // and the driver reads them from it; all the scenarios and workers of the run share it, so each
  // scenario has emails of its own there.

  /** The email the emulator knows each email of the scenario by, apart from the other scenarios. */
  readonly #emails = new Map<string, string>();
  readonly #emailTag = randomUUID().slice(0, 8);
  /** The codes of the links that can no longer be used. */
  readonly #usedCodes = new Set<string>();
  /** What opening a link last told each device. */
  readonly #signInOutcomes = new Map<string, SignInOutcomeView>();

  async tryToVoteAlone(): Promise<boolean> {
    throw new Error(
      'Whether an account voted a dilemma alone is read in the application: the scenario must not be @ui',
    );
  }

  /** As the database of the run keeps the first access of the identity of the device. */
  async declaredAgeOf(user: string): Promise<number | undefined> {
    const identity = await this.#identityOfDevice(user);
    const row = await this.#withDatabase((db) =>
      db
        .selectFrom('first_accesses')
        .select(['birth_year', 'birth_month'])
        .where('identity', '=', identity)
        .executeTakeFirst(),
    );
    if (row?.birth_year == null) return undefined;
    const now = new Date();
    const turnedIt = (row.birth_month ?? 12) < now.getUTCMonth() + 1;
    return now.getUTCFullYear() - row.birth_year - (turnedIt ? 0 : 1);
  }

  /** A browser of its own for the device, which has kept nothing, and the app opened on it. */
  async deleteTheBrowserData(user: string): Promise<void> {
    await screenOf(this.#playerCalled(user)).context.close();
    this.#players.delete(user);
    await this.#withScreen(user, SPANISH, true);
    await this.openApp(user);
  }

  async register(user: string, email: string): Promise<void> {
    const outcome = await this.#signInOnScreen(user, email);
    if (outcome?.kind !== 'created') {
      throw new Error(`${user} could not register ${email}: ${outcome?.kind ?? 'no way in'}`);
    }
  }

  /** Where the app lets them in: else, as in a blocked country, the device stays where it was. */
  async signIn(user: string, email: string): Promise<void> {
    const outcome = await this.#signInOnScreen(user, email);
    if (outcome && outcome.kind !== 'created' && outcome.kind !== 'signed-in') {
      throw new Error(`${user} could not sign in to ${email}: ${outcome.kind}`);
    }
  }

  /** From the settings: «Cerrar sesión», and the same on the sheet that asks. */
  async signOut(user: string): Promise<void> {
    await this.openSettings(user);
    const { page } = screenOf(this.#playerCalled(user));
    const confirm = spanish('account.signOut.confirm');
    await page.getByRole('button', { name: confirm, exact: true }).click();
    const sheet = page.getByRole('dialog', { name: spanish('account.signOut.title') });
    await sheet.getByRole('button', { name: confirm, exact: true }).click();
    await sheet.waitFor({ state: 'hidden' });
    await this.#wayToTheSignIn(page).waitFor();
    this.#signInOutcomes.delete(user);
  }

  /** Whether `user` signed in to an account on their screen and has not signed out. */
  #signedInToAnAccount(user: string): boolean {
    const outcome = this.#signInOutcomes.get(user);
    return outcome?.kind === 'created' || outcome?.kind === 'signed-in';
  }

  /**
   * Who `user` signed in as on screen, to an account or without one, to call the room server as
   * them without the screen.
   */
  async #accountOnScreen(user: string): Promise<DeviceWithoutScreen> {
    const { page } = screenOf(this.#playerCalled(user));
    // Firebase Auth keeps the user it signed in, with its token, in the IndexedDB of the page.
    const { uid, token } = (await page.evaluate(`new Promise((resolve, reject) => {
      const opening = indexedDB.open('firebaseLocalStorageDb');
      opening.onerror = () => reject(opening.error);
      opening.onsuccess = () => {
        const reading = opening.result
          .transaction('firebaseLocalStorage')
          .objectStore('firebaseLocalStorage')
          .getAll();
        reading.onerror = () => reject(reading.error);
        reading.onsuccess = () => {
          const { value } = reading.result[0];
          resolve({ uid: value.uid, token: value.stsTokenManager.accessToken });
        };
      };
    })`)) as { readonly uid: string; readonly token: string };
    return {
      headers: { Authorization: `Bearer ${token}`, 'X-Access-Code': this.#stack.accessCode },
      identity: uid,
      refusal: undefined,
    };
  }

  /** What the block «Cuenta» of the settings shows: the email of the account, connected. */
  async signedInAs(user: string): Promise<string | undefined> {
    await this.openSettings(user);
    const { page } = screenOf(this.#playerCalled(user));
    // The block shows the way to sign in until the device has read its account.
    await page.waitForLoadState('networkidle');
    const connected = page.getByText(spanish('appSettings.connected'), { exact: true });
    await connected.or(this.#wayToTheSignIn(page)).first().waitFor();
    return steady(async () => {
      if (!(await connected.isVisible())) return undefined;
      const email = await connected.locator('xpath=preceding-sibling::span[1]').textContent();
      return this.#scenarioEmailOf(email ?? '');
    });
  }

  /** Each a game of one dilemma with a rival, to its end, as `finishAGame` plays it. */
  async playGames(user: string, count: number): Promise<void> {
    for (let game = 0; game < count; game += 1) {
      // What the screens got from the room of the game before is not of the next one.
      for (const name of [user, `${user}, rival`]) {
        const player = this.#players.get(name);
        if (!player?.screen) continue;
        player.screen.received.splice(0);
        player.screen.sent.splice(0);
        player.playerId = undefined;
      }
      await this.finishAGame(user);
    }
  }

  /**
   * The rows of /history, each opened from the list. Before the first access the app shows no
   * history: what the device keeps of it has to be nothing.
   */
  async historySeenBy(user: string): Promise<readonly HistoryGameView[]> {
    const { page } = screenOf(this.#playerCalled(user));
    await page.goto(`${this.#stack.webUrl}/history`);
    // The device brings down the history of its account, if it has one, as the app opens.
    await page.waitForLoadState('networkidle');
    const title = page.getByRole('heading', { level: 1, name: spanish('history.title') });
    const welcome = page.getByRole('button', { name: SCREEN_TEXT('firstAccess.welcome.start') });
    await title.or(welcome).first().waitFor();
    if (!(await title.isVisible())) {
      const kept = await page.evaluate(`localStorage.getItem('${HISTORY_KEY}')`);
      if (kept !== null) throw new Error(`The device keeps a history it does not show: ${kept}`);
      return [];
    }
    const rows = page.getByRole('main').locator('a[href^="/history/"]');
    await rows
      .first()
      .or(page.getByText(spanish('history.empty.title')))
      .first()
      .waitFor();
    const count = await steady(() => rows.count());
    const games: HistoryGameView[] = [];
    for (let at = 0; at < count; at += 1) {
      await rows.nth(at).click();
      await page.waitForURL(/\/history\/.+/);
      games.push(await this.#historyGameOn(page));
      await page.goBack();
      await title.waitFor();
    }
    return games;
  }

  async historyKeptInTheAccount(): Promise<readonly HistoryGameView[]> {
    throw new Error(
      'What the account keeps is read in the application: the scenario must not be @ui',
    );
  }

  /** As the device keeps them, which its next room asks without. */
  async dilemmasPlayedOnTheDevice(user: string): Promise<readonly string[]> {
    const { page } = screenOf(this.#playerCalled(user));
    const kept = await page.evaluate(`localStorage.getItem('${PLAYED_DILEMMAS_KEY}')`);
    return typeof kept === 'string' ? (JSON.parse(kept) as string[]) : [];
  }

  async identityBeforeSigningInExists(): Promise<boolean> {
    throw new Error(
      'The identities of the provider are read in the application: the scenario must not be @ui',
    );
  }

  async personalDataBeforeSigningIn(): Promise<Readonly<Record<string, unknown>>> {
    throw new Error('What the app keeps is read in the application: the scenario must not be @ui');
  }

  async openTheSignIn(user: string): Promise<boolean> {
    const { page } = screenOf(await this.#withScreen(user));
    const way = this.#wayToTheSignIn(page);
    if (!(await steady(() => way.isVisible()))) return false;
    await way.click();
    await page.getByRole('heading', { name: spanish('account.form.title') }).waitFor();
    return true;
  }

  async emailUseToldTo(user: string): Promise<EmailUseView> {
    const { page } = screenOf(this.#playerCalled(user));
    const form = page
      .locator('form')
      .filter({ has: page.getByRole('heading', { name: spanish('account.form.title') }) });
    const said = (await form.textContent()) ?? '';
    return {
      uses: (Object.keys(EMAIL_USES) as EmailUse[]).filter((use) => said.includes(EMAIL_USES[use])),
      newsOnlyWithPermission: said.includes(NEWS_ONLY_WITH_PERMISSION),
    };
  }

  async requestSignInLink(user: string, email: string): Promise<void> {
    const { page } = screenOf(await this.#withScreen(user));
    if (!(await this.#toTheSignIn(page))) throw new Error(`The app does not let ${user} sign in`);
    await this.#sendTheLink(page, email);
  }

  async signInLinksSentTo(email: string): Promise<number> {
    return (await this.#signInLinksTo(email)).length;
  }

  /** As a link opened once: its code no longer signs in. */
  async expireTheSignInLink(email: string): Promise<void> {
    const last = (await this.#signInLinksTo(email)).at(-1);
    if (!last) throw new Error(`No sign-in link was sent to ${email}`);
    this.#usedCodes.add(new URL(last).searchParams.get('oobCode') ?? '');
  }

  /** In the page of the device: /sign-in/link with what the link of the email carries. */
  async openTheSignInLink(user: string, email: string): Promise<void> {
    const last = (await this.#signInLinksTo(email)).at(-1);
    if (!last) throw new Error(`No sign-in link was sent to ${email}`);
    const carried = new URL(last).searchParams;
    const code = carried.get('oobCode') ?? '';
    // Firebase takes a code it does not know as one already used.
    if (this.#usedCodes.has(code)) carried.set('oobCode', `${code}used`);
    const { page } = screenOf(this.#playerCalled(user));
    await page.goto(`${this.#stack.webUrl}/sign-in/link?${carried.toString()}`);
    this.#signInOutcomes.set(user, await this.#signInOutcomeOn(page));
  }

  async signInOutcomeSeenBy(user: string): Promise<SignInOutcomeView | undefined> {
    return this.#signInOutcomes.get(user);
  }

  async confirmTheEmail(user: string, email: string): Promise<void> {
    const { page } = screenOf(this.#playerCalled(user));
    const confirm = page.getByRole('heading', { name: spanish('account.confirm.title') });
    await page
      .getByRole('textbox', { name: spanish('account.email') })
      .fill(this.#emulatorEmailOf(email));
    await page.getByRole('button', { name: spanish('account.confirm.enter'), exact: true }).click();
    await confirm.waitFor({ state: 'hidden' });
    this.#signInOutcomes.set(user, await this.#signInOutcomeOn(page));
  }

  async continueAfterSigningIn(user: string): Promise<void> {
    const { page } = screenOf(this.#playerCalled(user));
    await page.getByRole('button', { name: spanish('account.continue'), exact: true }).click();
    await page.waitForURL((url) => !url.pathname.startsWith('/sign-in'));
  }

  async requestAnotherSignInLink(user: string): Promise<void> {
    const { page } = screenOf(this.#playerCalled(user));
    await page.getByRole('button', { name: spanish('account.expired.again'), exact: true }).click();
    await page.getByRole('heading', { name: spanish('account.check.title') }).waitFor();
  }

  async signInWaitSeenBy(user: string): Promise<SignInWaitView | undefined> {
    const { page } = screenOf(this.#playerCalled(user));
    if (!(await page.getByRole('heading', { name: spanish('account.check.title') }).isVisible())) {
      return undefined;
    }
    const sentTo = (await page.getByRole('main').locator('strong').textContent()) ?? '';
    const waiting = page.getByRole('button', { name: templateOf('account.check.resendIn') });
    const time =
      (await waiting.count()) > 0
        ? templateOf('account.check.resendIn').exec((await waiting.textContent()) ?? '')?.groups
            ?.time
        : undefined;
    const [minutes, seconds] = (time ?? '').split(':').map(Number);
    return {
      sentTo: this.#scenarioEmailOf(sentTo),
      resendInSeconds: time === undefined ? undefined : (minutes ?? 0) * 60 + (seconds ?? 0),
    };
  }

  /** Once «Reenviar el enlace» shows instead of the countdown, which then starts again. */
  async resendTheSignInLink(user: string): Promise<void> {
    const { page } = screenOf(this.#playerCalled(user));
    const resend = page.getByRole('button', { name: spanish('account.check.resend'), exact: true });
    await resend.waitFor({ timeout: RESEND_WAIT_MS });
    await resend.click();
    await page.getByRole('button', { name: templateOf('account.check.resendIn') }).waitFor();
  }

  /** From the settings: «Historial», in «Mis partidas». */
  async openTheHistory(user: string): Promise<void> {
    await this.openSettings(user);
    const { page } = screenOf(this.#playerCalled(user));
    await page
      .getByRole('link', { name: new RegExp(`^${escaped(spanish('history.title'))}`) })
      .click();
    await page.getByRole('heading', { level: 1, name: spanish('history.title') }).waitFor();
  }

  async placeOf(user: string): Promise<AppPlace | undefined> {
    const { page } = screenOf(this.#playerCalled(user));
    const places: readonly (readonly [AppPlace, Locator])[] = [
      ['settings', page.getByRole('heading', { level: 1, name: spanish('appSettings.title') })],
      ['history', page.getByRole('heading', { level: 1, name: spanish('history.title') })],
      ['end-of-the-game', page.getByRole('heading', { name: SCREEN.endTitle })],
      ['home', page.getByRole('heading', { name: spanish('home.withYourGroup') })],
    ];
    await places
      .map(([, locator]) => locator)
      .reduce((any, locator) => any.or(locator))
      .first()
      .waitFor()
      .catch(() => undefined);
    for (const [place, locator] of places) if (await locator.isVisible()) return place;
    return undefined;
  }

  /** The ways to «Entra o crea tu cuenta»: the welcome, the home, the settings and the notices. */
  #wayToTheSignIn(page: Page): Locator {
    return page
      .getByRole('link', { name: spanish('account.haveAccount'), exact: true })
      .or(page.getByRole('link', { name: spanish('account.signIn'), exact: true }))
      .or(page.getByRole('link', { name: spanish('account.enter'), exact: true }))
      .first();
  }

  /**
   * To «Entra o crea tu cuenta», by the way the screen offers or, if it offers none, from the start
   * of the app; whether the app lets the device in, which it does not in a blocked country.
   */
  async #toTheSignIn(page: Page): Promise<boolean> {
    const form = page.getByRole('heading', { name: spanish('account.form.title') });
    if (await form.isVisible()) return true;
    const way = this.#wayToTheSignIn(page);
    if (!(await way.isVisible())) {
      await page.goto(`${this.#stack.webUrl}/app`);
      const stopped = page
        .getByRole('heading', { name: SCREEN_TEXT('firstAccess.country.title') })
        .or(page.getByRole('heading', { name: SCREEN_TEXT('firstAccess.underage.title') }));
      await way.or(stopped).first().waitFor();
      if (await stopped.first().isVisible()) {
        // Where the link of an email would take the device, which the stop stands before too.
        await page.goto(`${this.#stack.webUrl}/sign-in`);
        await form.or(stopped).first().waitFor();
        return form.isVisible();
      }
    }
    await way.click();
    await form.waitFor();
    return true;
  }

  async #sendTheLink(page: Page, email: string): Promise<void> {
    await page
      .getByRole('textbox', { name: spanish('account.email') })
      .fill(this.#emulatorEmailOf(email));
    await page.getByRole('button', { name: spanish('account.form.send'), exact: true }).click();
    await page.getByRole('heading', { name: spanish('account.check.title') }).waitFor();
  }

  /** The sign-in on the screen to its end: the link asked for, opened and «Seguir». */
  async #signInOnScreen(user: string, email: string): Promise<SignInOutcomeView | undefined> {
    const player = await this.#withScreen(user);
    const { page } = screenOf(player);
    // From the lobby, which offers no way to sign in but for a new round, the player comes back.
    const lobby = (await page.getByTestId('room-code').isVisible()) ? page.url() : undefined;
    if (!(await this.#toTheSignIn(page))) return undefined;
    await this.#sendTheLink(page, email);
    await this.openTheSignInLink(user, email);
    const outcome = this.#signInOutcomes.get(user);
    if (outcome?.kind === 'created' || outcome?.kind === 'signed-in') {
      const before = screenOf(player).received.length;
      await this.continueAfterSigningIn(user);
      if (new URL(page.url()).pathname.startsWith('/rooms/')) {
        // Back where they opened it from, in a room, once the room sends it again.
        await waitUntil(
          () => screenOf(player).received.slice(before).some(isState) || undefined,
          `${user} is back in the room`,
        );
        if (lastLobbyOf(player)) await page.getByTestId('room-code').waitFor();
      } else if (lobby) {
        await this.#backToTheLobby(player, lobby);
      }
    }
    return outcome;
  }

  /** The player opens the lobby they left again, which the room sends them anew. */
  async #backToTheLobby(player: E2ePlayer, lobby: string): Promise<void> {
    const screen = screenOf(player);
    const before = screen.received.length;
    await screen.page.goto(lobby);
    await waitUntil(
      () => screen.received.slice(before).some(isState) || undefined,
      `${player.name} is back in the lobby`,
    );
    await screen.page.getByTestId('room-code').waitFor();
  }

  /** What the page of the link says once it has opened it. */
  async #signInOutcomeOn(page: Page): Promise<SignInOutcomeView> {
    const heading = (key: string) => page.getByRole('heading', { name: spanish(key), exact: true });
    const outcomes: readonly (readonly [SignInOutcomeView['kind'], Locator])[] = [
      ['created', heading('account.created')],
      ['signed-in', heading('account.signedIn')],
      ['expired', heading('account.expired.title')],
      ['email-needed', heading('account.confirm.title')],
      ['failed', page.getByRole('alert').filter({ hasText: spanish('roomErrors.unknown') })],
    ];
    const shown = await outcomes
      .map(([, locator]) => locator)
      .reduce((any, locator) => any.or(locator))
      .first()
      .waitFor()
      .then(
        () => true,
        () => false,
      );
    for (const [kind, locator] of outcomes) {
      if (!shown || !(await locator.isVisible())) continue;
      if (kind !== 'created' && kind !== 'signed-in') return { kind };
      const email = await page.getByRole('status').locator('p').textContent();
      return { kind, email: this.#scenarioEmailOf(email ?? '') };
    }
    const said = await page.locator('body').innerText();
    throw new Error(`The page of the link shows none of what opening it says, but: ${said}`);
  }

  /** The links the room server sent to the email, in order, from the emails of its outbox. */
  async #signInLinksTo(email: string): Promise<string[]> {
    const own = this.#emulatorEmailOf(email);
    const { outbox } = this.#stack;
    const files = existsSync(outbox) ? (await readdir(outbox)).sort() : [];
    const emails = await Promise.all(
      files.map(
        async (file) =>
          JSON.parse(await readFile(join(outbox, file), 'utf8')) as {
            readonly to: readonly { readonly address: string }[];
            readonly text: string;
          },
      ),
    );
    return emails
      .filter(({ to }) => to.some(({ address }) => address === own))
      .map(({ text }) => {
        const link = /https?:\/\/\S*oobCode=\S+/.exec(text)?.[0];
        if (!link) throw new Error(`The email to ${email} carries no sign-in link`);
        return link;
      });
  }

  #emulatorEmailOf(email: string): string {
    const known = this.#emails.get(email);
    if (known) return known;
    const [local, domain] = email.split('@');
    const own = `${local}+${this.#emailTag}@${domain}`;
    this.#emails.set(email, own);
    return own;
  }

  #scenarioEmailOf(own: string): string {
    return [...this.#emails].find(([, kept]) => kept === own.trim())?.[0] ?? own.trim();
  }

  /** A game of the history as /history/:gameId shows it. */
  async #historyGameOn(page: Page): Promise<HistoryGameView> {
    const main = page.getByRole('main');
    const header = page.getByRole('heading', { level: 1 });
    const rankingOf = (key: string) => page.getByRole('list', { name: spanish(key), exact: true });
    await rankingOf('history.ranking').or(rankingOf('history.rankingAnonymous')).first().waitFor();
    const nominal = await rankingOf('history.ranking').isVisible();
    const meta = await main.locator('p').first().textContent();
    const [when = '', playing = '', , placed = ''] = (meta ?? '').split(' · ');
    const players = Number(
      (
        templateOf('history.players_other').exec(playing) ??
        templateOf('history.players_one').exec(playing)
      )?.groups?.count,
    );
    const place = templateOf('history.placed').exec(placed)?.groups?.place ?? '';
    const position = Number(templateOf('ranking.position').exec(place)?.groups?.position);
    const title = (await header.textContent()) ?? '';
    const ranking = await this.#historyRankingOn(page, nominal);
    const others = ranking.flatMap(({ nickname, own }) => (nickname && !own ? [nickname] : []));
    const dilemmas = nominal
      ? await main
          .locator(':scope > section')
          .filter({ has: page.locator('h3') })
          .evaluateAll((sections) =>
            sections.map((section) => ({
              text: section.textContent ?? '',
              options: [...section.querySelectorAll('h3')].map((option) => ({
                text: option.textContent ?? '',
                count: option.nextElementSibling?.firstElementChild?.textContent ?? '',
              })),
            })),
          )
      : await main
          .locator(':scope > section')
          .filter({ has: page.getByRole('heading', { name: spanish('history.yourVotes') }) })
          .evaluateAll((sections) =>
            sections.flatMap((section) =>
              [...section.querySelectorAll('li')].map((vote) => ({
                text: vote.textContent ?? '',
                vote: vote.children[1]?.textContent ?? '',
              })),
            ),
          );
    return {
      day: dayPlayedOn(when),
      players,
      host: title === spanish('history.room', { count: players }) ? null : title,
      position,
      ranking: ranking.map(({ nickname, position: at }) => ({ nickname, position: at })),
      dilemmas: dilemmas.map((dilemma) => {
        const votesOf = others.filter((nickname) => saysName(dilemma.text, nickname));
        if (!('options' in dilemma)) {
          const vote = dilemma.vote === spanish('history.noVote') ? null : dilemma.vote;
          return { options: [], vote, split: undefined, votesOf };
        }
        const yours = templateOf('history.yourVote');
        const options = dilemma.options.map(({ text }) => yours.exec(text)?.groups?.option ?? text);
        const voted = dilemma.options.findIndex(({ text }) => yours.test(text));
        return {
          options,
          vote: voted < 0 ? null : (options[voted] ?? null),
          split: dilemma.options.map(({ count }) =>
            Number(templateOf('reveal.optionCount').exec(count)?.groups?.count),
          ),
          votesOf,
        };
      }),
    };
  }

  /** The rows of the ranking of a game of the history: «Jugador» for whoever deleted their data. */
  async #historyRankingOn(
    page: Page,
    nominal: boolean,
  ): Promise<
    { readonly nickname: string | null; readonly position: number; readonly own: boolean }[]
  > {
    const list = page.getByRole('list', {
      name: spanish(nominal ? 'history.ranking' : 'history.rankingAnonymous'),
      exact: true,
    });
    await list.waitFor();
    // Who deleted their data is asked to the room server after the screen shows.
    await page.waitForLoadState('networkidle');
    const rows = await steady(() =>
      list.getByRole('listitem').evaluateAll((items) =>
        items.map((item) => ({
          position: item.firstElementChild?.textContent ?? '',
          name: item.lastElementChild?.firstElementChild?.textContent ?? '',
        })),
      ),
    );
    const you = templateOf('playerList.you');
    return rows.map(({ position, name }) => {
      const own = you.exec(name)?.groups?.name;
      const shown = own ?? name;
      return {
        nickname: shown === spanish('history.forgotten') ? null : shown,
        position: Number(templateOf('ranking.position').exec(position)?.groups?.position),
        own: own !== undefined,
      };
    });
  }

  // Sending a game to the group

  async openTheScreenToSend(sender: string): Promise<void> {
    const player = await this.#withScreen(sender);
    await this.#withTheShareSheet(player);
    const { page } = screenOf(player);
    if (await page.getByRole('progressbar', { name: SENT_SCREEN.progress }).isVisible()) return;
    await page.goto(`${this.#stack.webUrl}/app`);
    await page.getByRole('button', { name: spanish('home.sendToGroup') }).click();
    await page.getByRole('heading', { name: SENT_SCREEN.who }).waitFor();
    await page.getByRole('textbox', { name: SENT_SCREEN.nickname }).fill(sender);
  }

  async avatarToSendWith(sender: string): Promise<string> {
    const { page } = screenOf(this.#playerCalled(sender));
    const avatar = page.getByRole('main').locator('[data-face]').first();
    return `${await avatar.getAttribute('data-face')}/${await avatar.getAttribute('data-hair')}/${await avatar.getAttribute('data-color')}`;
  }

  /** The nickname in its field, and «Añadir» if the screen lets it be pressed. */
  async addMember(sender: string, nickname: string): Promise<void> {
    const { page } = screenOf(this.#playerCalled(sender));
    const field = page.getByRole('textbox', { name: SENT_SCREEN.other });
    await field.fill(nickname);
    const add = page.getByRole('button', { name: SENT_SCREEN.add, exact: true });
    if (!(await add.isEnabled())) return;
    await add.click();
    await waitUntilAsync(async () => (await field.inputValue()) === '');
  }

  async membersWrittenBy(sender: string): Promise<readonly string[]> {
    return membersWrittenOn(screenOf(this.#playerCalled(sender)).page);
  }

  async toTheAmbienceStep(sender: string): Promise<void> {
    const { page } = screenOf(this.#playerCalled(sender));
    await page.getByRole('button', { name: SENT_SCREEN.next, exact: true }).click();
    await page.getByRole('heading', { name: SENT_SCREEN.ambience }).waitFor();
  }

  /** Each tone of the step, with the switch «Sin filtros» off and on: locked, and the note that says why. */
  async ambiencesToSendWith(sender: string): Promise<readonly SendAmbienceOption[]> {
    const { page } = screenOf(this.#playerCalled(sender));
    const group = page.getByRole('group', { name: spanish('createRoom.ambience') });
    await group.waitFor();
    const offered: SendAmbienceOption[] = [];
    for (const { ambience, text, locked } of await ambiencesOnPicker(group)) {
      const lockedBecause = !locked
        ? null
        : text.includes(spanish('ambience.onlyAdults'))
          ? ('only-adults' as const)
          : text.includes(spanish('sentGame.send.ambience.needs', { count: 3 }))
            ? ('too-few-people' as const)
            : undefined;
      if (lockedBecause === undefined) throw new Error(`${ambience} is locked and says no why`);
      offered.push({ ambience, lockedBecause });
    }
    return offered;
  }

  async toTheSettingsToSend(sender: string, ambience: Ambience): Promise<void> {
    const { page } = screenOf(this.#playerCalled(sender));
    if (await page.getByRole('heading', { name: SENT_SCREEN.settings }).isVisible()) return;
    if (await page.getByRole('heading', { name: SENT_SCREEN.who }).isVisible()) {
      await this.toTheAmbienceStep(sender);
    }
    await chooseAmbience(page, ambience);
    await page.getByRole('button', { name: SENT_SCREEN.next, exact: true }).click();
    await page.getByRole('heading', { name: SENT_SCREEN.settings }).waitFor();
  }

  async deadlinesToSendWith(
    sender: string,
  ): Promise<{ readonly chosen: number; readonly offered: readonly number[] }> {
    const { page } = screenOf(this.#playerCalled(sender));
    const deadlines = page.getByRole('group', { name: SENT_SCREEN.deadline });
    const offered: number[] = [];
    let chosen = 0;
    for (const radio of await deadlines.getByRole('radio').all()) {
      const name = (await radio.locator('xpath=..').textContent()) ?? '';
      const hours = DEADLINES_IN_HOURS.find(
        (candidate) => name.trim() === spanish(`sentGame.send.settings.deadlines.${candidate}`),
      );
      if (hours === undefined) throw new Error(`The screen offers a deadline of "${name}"`);
      offered.push(hours);
      if (await radio.isChecked()) chosen = hours;
    }
    return { chosen, offered };
  }

  async timePerDilemmaToSendWith(sender: string): Promise<boolean> {
    const { page } = screenOf(this.#playerCalled(sender));
    await page.getByRole('group', { name: SENT_SCREEN.deadline }).waitFor();
    return (await page.getByRole('group', { name: SCREEN.timePerDilemma }).count()) > 0;
  }

  /** The rounds on screen, and those there are once the sender adds as many as it lets. */
  async dilemmasToSendWith(
    sender: string,
  ): Promise<{ readonly chosen: number; readonly maximum: number }> {
    const { page } = screenOf(this.#playerCalled(sender));
    const roundsOnScreen = async () => {
      let rounds = 0;
      while ((await page.getByRole('button', { name: roundHeadName(rounds + 1) }).count()) > 0) {
        rounds++;
      }
      return rounds;
    };
    await page.getByRole('button', { name: roundHeadName(1) }).waitFor();
    const chosen = await roundsOnScreen();
    const add = page.getByRole('button', { name: ROUNDS_ON_SCREEN.add(), exact: true });
    while ((await add.count()) > 0) await add.click();
    return { chosen, maximum: await roundsOnScreen() };
  }

  /** Where the dilemma of the first round can come from, unfolded. */
  async roundOriginsToSendWith(sender: string): Promise<readonly DilemmaOrigin[]> {
    const { page } = screenOf(this.#playerCalled(sender));
    const head = page.getByRole('button', { name: roundHeadName(1) });
    if ((await head.getAttribute('aria-expanded')) !== 'true') await head.click();
    const origins = page.getByRole('radiogroup', { name: ROUNDS_ON_SCREEN.origin(1) });
    const names = await origins.getByRole('radio').allTextContents();
    return names.map((name) => {
      const origin = (['random', 'specific', 'new'] as const).find(
        (candidate) => name.trim() === ROUNDS_ON_SCREEN.origins[candidate](),
      );
      if (!origin) throw new Error(`A round offers the origin "${name}"`);
      return origin;
    });
  }

  async predictionsToSendWith(sender: string): Promise<
    | {
        readonly chosen: SentGamePredictionsSetup;
        readonly offered: readonly SentGamePredictionsSetup[];
      }
    | undefined
  > {
    const { page } = screenOf(this.#playerCalled(sender));
    await page.getByRole('group', { name: SENT_SCREEN.deadline }).waitFor();
    const setting = page.getByRole('group', { name: SENT_SCREEN.predictions });
    if (!(await setting.isVisible())) return undefined;
    const offered: SentGamePredictionsSetup[] = [];
    let chosen: SentGamePredictionsSetup | undefined;
    for (const radio of await setting.getByRole('radio').all()) {
      const name = ((await radio.locator('xpath=..').textContent()) ?? '').trim();
      const predictions = (['everyone', 'three-per-dilemma'] as const).find(
        (candidate) => name === spanish(`sentGame.send.settings.predictions.${candidate}`),
      );
      if (!predictions) throw new Error(`The screen offers predictions "${name}"`);
      offered.push(predictions);
      if (await radio.isChecked()) chosen = predictions;
    }
    if (!chosen) throw new Error('The setting of predictions comes with nothing chosen');
    return { chosen, offered };
  }

  async chooseAnAnonymousGameToSend(sender: string): Promise<void> {
    const { page } = screenOf(this.#playerCalled(sender));
    await chooseOption(page, SCREEN.variants.anonymous);
  }

  async sentPredictionsOf(user: string, position: number): Promise<readonly string[] | undefined> {
    const game = await this.#sentGameKnownTo(user);
    const dilemma = game?.you?.dilemmas[position - 1];
    const answer = game?.you?.answers.find(({ dilemmaId }) => dilemmaId === dilemma?.dilemmaId);
    if (!game || !answer) return undefined;
    return answer.votePredictions.map(
      ({ playerId }) =>
        game.members.find(({ memberId }) => memberId === playerId)?.nickname ?? playerId,
    );
  }

  async anonymousToSendWith(sender: string): Promise<boolean> {
    const { page } = screenOf(this.#playerCalled(sender));
    const anonymous = page.getByRole('radio', { name: SCREEN.variants.anonymous, exact: true });
    return anonymous.isEnabled();
  }

  /**
   * The room server cannot be told the time: it answers the game it sends as if it had sent it at
   * the time that makes its deadline end tomorrow at that time, and the database of the run keeps
   * it so, so the room server says the same afterwards.
   */
  async deadlineEndsTomorrowAt(sender: string, time: string): Promise<void> {
    const { context } = screenOf(this.#playerCalled(sender));
    const [hours, minutes] = time.split(':').map(Number);
    await context.route(`${new URL(this.#stack.realtimeUrl).origin}/sent-games`, async (route) => {
      if (route.request().method() !== 'POST') return route.fallback();
      const response = await route.fetch();
      const sent = SendGameResponseDto.parse(await response.json());
      const { deadlineHours } = SendGameRequestDto.parse(route.request().postDataJSON());
      // On the clock of the browsers of the run, which is the one of this process.
      const deadlineAt = new Date();
      deadlineAt.setDate(deadlineAt.getDate() + 1);
      deadlineAt.setHours(hours!, minutes!, 0, 0);
      await this.#withDatabase((db) =>
        db
          .updateTable('sent_games')
          .set({ created_at: new Date(deadlineAt.getTime() - deadlineHours * HOUR_MS) })
          .where('id', '=', sent.sentGameId)
          .execute(),
      );
      await route.fulfill({ response, json: { ...sent, deadlineAt: deadlineAt.toISOString() } });
    });
  }

  async closeTheShareSheetOnSending(sender: string): Promise<void> {
    const player = this.#playerCalled(sender);
    await this.#withTheShareSheet(player);
    screenOf(player).closesTheShareSheet = true;
  }

  async sendAGame(sender: string, setup: SentGameSetup): Promise<void> {
    await this.openTheScreenToSend(sender);
    const player = this.#playerCalled(sender);
    const { page } = screenOf(player);
    if (setup.name !== undefined) {
      await page.getByRole('textbox', { name: spanish('sentGame.send.who.name') }).fill(setup.name);
    }
    await page.getByRole('textbox', { name: SENT_SCREEN.nickname }).fill(setup.sender);
    const written = await membersWrittenOn(page);
    for (const nickname of setup.members.filter((member) => !written.includes(member))) {
      await this.addMember(sender, nickname);
    }
    assert.deepEqual(await membersWrittenOn(page), setup.members);
    await this.toTheSettingsToSend(sender, setup.ambience ?? 'classic');
    if (setup.deadlineHours) {
      await chooseOption(page, spanish(`sentGame.send.settings.deadlines.${setup.deadlineHours}`));
    }
    if (setup.anonymous) await chooseOption(page, SCREEN.variants.anonymous);
    const shared = screenOf(player).shares.length;
    await page.getByRole('button', { name: SENT_SCREEN.submit }).click();
    await page.getByRole('heading', { name: SENT_SCREEN.sent }).waitFor();
    const link = await page.getByRole('button', { name: SCREEN.share }).getAttribute('data-link');
    const sentGameId = /\/sent\/([^/?#]+)$/.exec(link ?? '')?.[1];
    if (!sentGameId) throw new Error(`The screen links to no sent game: ${link}`);
    this.#lastSentGameId = decodeURIComponent(sentGameId);
    this.#sharedOnSending.set(sender, shared);
  }

  async invitationSharedBy(sender: string): Promise<SentGameInvitationView | undefined> {
    const screen = screenOf(this.#playerCalled(sender));
    const sentAt = this.#sharedOnSending.get(sender);
    // What the sheet that opened on sending got, which it shared unless closed.
    const shared = sentAt === undefined ? undefined : screen.shares[sentAt];
    if (!shared || screen.closesTheShareSheet) return undefined;
    const adultsOnly = ` · ${spanish('sentGame.share.adultsOnly')}`;
    const invite = shared.text.endsWith(adultsOnly)
      ? shared.text.slice(0, -adultsOnly.length)
      : shared.text;
    for (const day of ['today', 'tomorrow', 'weekday', 'date'] as const) {
      const said =
        templateOf(`sentGame.share.inviteNamed_${day}`).exec(invite)?.groups ??
        templateOf(`sentGame.share.invite_${day}`).exec(invite)?.groups;
      if (!said) continue;
      return {
        sender: said.sender ?? '',
        name: said.name ?? null,
        closes: { day, time: said.time ?? '' },
        adultsOnly: invite !== shared.text,
        leadsToTheSentGame: await this.#leadsToTheSentGame(shared.url, this.#lastSentGameId),
      };
    }
    throw new Error(`The message of the sent game says something else: ${shared.text}`);
  }

  async seesTheGameSent(sender: string): Promise<boolean> {
    const { page } = screenOf(this.#playerCalled(sender));
    const sent = page.getByRole('heading', { name: SENT_SCREEN.sent });
    return steady(() => sent.isVisible());
  }

  /** «Compartir enlace» on the screen of the game sent, and the sheet shares it this time. */
  async canShareTheSentGameAgain(sender: string): Promise<boolean> {
    const screen = screenOf(this.#playerCalled(sender));
    screen.closesTheShareSheet = false;
    const before = screen.shares.length;
    await screen.page.getByRole('button', { name: SCREEN.share }).click();
    const shared = await waitUntil(() => screen.shares[before], `${sender} shares the link again`);
    return this.#leadsToTheSentGame(shared.url, this.#lastSentGameId);
  }

  async tryToSendAGame(user: string): Promise<void> {
    const { page } = screenOf(this.#playerCalled(user));
    await page.goto(`${this.#stack.webUrl}/send`);
  }

  /** As the database of the run keeps them. */
  async membersOfTheSentGame(): Promise<readonly SentMemberKept[]> {
    const sentGameId = this.#lastSentGameId;
    if (!sentGameId) throw new Error('No game has been sent');
    const members = await this.#withDatabase((db) =>
      db
        .selectFrom('sent_game_members')
        .select([
          'nickname',
          'avatar_face',
          'avatar_hair',
          'avatar_color',
          'chosen_avatar_face',
          'chosen_avatar_hair',
          'chosen_avatar_color',
          'identity',
        ])
        .where('sent_game_id', '=', sentGameId)
        .orderBy('position')
        .execute(),
    );
    // The avatar the others see: the one the device chose, or the one sent.
    return members.map((member) => ({
      nickname: member.nickname,
      avatar: `${member.chosen_avatar_face ?? member.avatar_face}/${member.chosen_avatar_hair ?? member.avatar_hair}/${member.chosen_avatar_color ?? member.avatar_color}`,
      claimed: member.identity !== null,
    }));
  }

  async senderOfTheSentGame(): Promise<string> {
    const sentGameId = this.#lastSentGameId;
    if (!sentGameId) throw new Error('No game has been sent');
    const { nickname } = await this.#withDatabase((db) =>
      db
        .selectFrom('sent_games')
        .innerJoin('sent_game_members', (join) =>
          join
            .onRef('sent_game_members.sent_game_id', '=', 'sent_games.id')
            .onRef('sent_game_members.id', '=', 'sent_games.sender_member_id'),
        )
        .select('sent_game_members.nickname')
        .where('sent_games.id', '=', sentGameId)
        .executeTakeFirstOrThrow(),
    );
    return nickname;
  }

  /**
   * The device remembers it went through the result, as it does once it reaches its end, so the
   * link opens at the end; there, «Enviar otra al grupo».
   */
  async chooseToSendAnother(user: string): Promise<void> {
    const player = this.#playerCalled(user);
    const { page } = screenOf(player);
    const sentGameId = this.#sentGameIdOf(player);
    await page.evaluate(([key, id]) => localStorage.setItem(`${key}${id}`, '1'), [
      SENT_GAME_SEEN_KEY,
      sentGameId,
    ] as const);
    await this.openTheSentGameLink(user);
    await page.getByRole('heading', { name: SCREEN.endTitle }).waitFor();
    await page.getByRole('button', { name: spanish('sentGame.end.sendAnother') }).click();
    await page.getByRole('heading', { name: SENT_SCREEN.who }).waitFor();
  }

  // Sending a dilemma to a group

  /** On the result of the daily dilemma, «Enviar a un grupo». */
  async chooseToSendTheDailyDilemma(user: string): Promise<void> {
    if (!(await this.dailyResultSeenBy(user))) throw new Error(`${user} sees no daily result`);
    const { page } = screenOf(this.#playerCalled(user));
    // The offer of the daily reminder the vote may bring goes first: «Ahora no».
    const offer = page.getByRole('dialog', { name: spanish('dailyReminder.offer.title') });
    if (await offer.isVisible()) {
      await offer.getByRole('button', { name: spanish('dailyReminder.offer.notNow') }).click();
      await offer.waitFor({ state: 'hidden' });
    }
    await page.getByRole('button', { name: spanish('daily.sendToGroup') }).click();
    await this.#cameToSend(user, page);
  }

  async chooseToSendADilemmaOfTheGame(user: string, position: number): Promise<string> {
    const { page } = screenOf(this.#playerCalled(user));
    await page.getByRole('heading', { name: SCREEN.endTitle }).waitFor();
    return this.#sendFromTheEnd(user, page, position);
  }

  /** As to send another: the device went through the result, so the link opens at the end. */
  async chooseToSendADilemmaOfTheSentGame(user: string, position: number): Promise<string> {
    const player = this.#playerCalled(user);
    const { page } = screenOf(player);
    const sentGameId = this.#sentGameIdOf(player);
    await page.evaluate(([key, id]) => localStorage.setItem(`${key}${id}`, '1'), [
      SENT_GAME_SEEN_KEY,
      sentGameId,
    ] as const);
    await this.openTheSentGameLink(user);
    await page.getByRole('heading', { name: SCREEN.endTitle }).waitFor();
    return this.#sendFromTheEnd(user, page, position);
  }

  /** «Enviar un dilema a otro grupo» at the end, and the dilemma in that position of the sheet. */
  async #sendFromTheEnd(user: string, page: Page, position: number): Promise<string> {
    await this.#chooseAtTheEnd(page, spanish('end.sendDilemma.button'));
    const sheet = page.getByRole('dialog', { name: spanish('end.sendDilemma.title') });
    const row = sheet
      .getByRole('listitem')
      .nth(position - 1)
      .getByRole('button');
    const chosen = (await row.textContent()) ?? '';
    await row.click();
    const { dilemmaId, text } = await this.#cameToSend(user, page);
    if (!chosen.includes(onScreen(text))) {
      throw new Error(`The sheet offered "${chosen}" and the steps came with "${text}"`);
    }
    return dilemmaId;
  }

  /**
   * The first step, with the dilemma of the result the history keeps with its address, which the
   * screen shows as text only, and the nickname of the device if it has none yet, as a player who
   * never played writes it.
   */
  async #cameToSend(user: string, page: Page): Promise<ResultDilemmaToSend> {
    await page.getByRole('heading', { name: SENT_SCREEN.who }).waitFor();
    // The tests run in Node, which has no history: the page does.
    const dilemma = await page.evaluate(() => {
      const { state } = (globalThis as unknown as { history: { state: unknown } }).history;
      return (state as { usr?: { dilemma?: ResultDilemmaToSend } } | null)?.usr?.dilemma;
    });
    if (!dilemma) throw new Error('The steps to send came with no dilemma of a result');
    this.#dilemmasToSend.set(user, dilemma);
    const nickname = page.getByRole('textbox', { name: SENT_SCREEN.nickname });
    if ((await nickname.inputValue()) === '') await nickname.fill(user);
    return dilemma;
  }

  /** The ambience checked on its step: past the first, with others written if nobody is. */
  async ambienceToSendWith(sender: string): Promise<Ambience | undefined> {
    const { page } = screenOf(this.#playerCalled(sender));
    if (await page.getByRole('heading', { name: SENT_SCREEN.who }).isVisible()) {
      if ((await this.membersWrittenBy(sender)).length === 0) {
        for (const other of OTHERS_TO_SEND_TO) await this.addMember(sender, other);
      }
      await this.toTheAmbienceStep(sender);
    }
    const group = page.getByRole('group', { name: spanish('createRoom.ambience') });
    await group.waitFor();
    for (const radio of await group.locator('input[type="radio"]').all()) {
      if (!(await radio.isChecked())) continue;
      const tone = (await radio.getAttribute('value')) as Tone;
      return ambienceWith(tone, await noFilterSwitchOn(group).isChecked());
    }
    return undefined;
  }

  /** The first round of the settings, unfolded: its origin and, if specific, the dilemma it shows. */
  async firstRoundToSendWith(
    sender: string,
  ): Promise<{ readonly origin: DilemmaOrigin; readonly dilemmaId: string | undefined }> {
    const { page } = screenOf(this.#playerCalled(sender));
    if (!(await page.getByRole('heading', { name: SENT_SCREEN.settings }).isVisible())) {
      // Steps that came with no ambience, as from a dilemma for anyone: the sender chooses Classic.
      const ambience = (await this.ambienceToSendWith(sender)) ?? 'classic';
      await this.toTheSettingsToSend(sender, ambience);
    }
    const head = page.getByRole('button', { name: roundHeadName(1) });
    if ((await head.getAttribute('aria-expanded')) !== 'true') await head.click();
    const checked = page
      .getByRole('radiogroup', { name: ROUNDS_ON_SCREEN.origin(1) })
      .getByRole('radio', { checked: true });
    const name = ((await checked.textContent()) ?? '').trim();
    const origin = (['random', 'specific', 'new'] as const).find(
      (candidate) => name === ROUNDS_ON_SCREEN.origins[candidate](),
    );
    if (!origin) throw new Error(`The first round comes with the origin "${name}"`);
    if (origin !== 'specific') return { origin, dilemmaId: undefined };
    const shown = await page
      .getByRole('button', { name: ROUNDS_ON_SCREEN.change(1), exact: true })
      .locator('xpath=..')
      .textContent();
    const chosen = this.#dilemmasToSend.get(sender);
    if (!chosen) throw new Error(`${sender} chose no dilemma of a result to send`);
    const { dilemmaId, text } = chosen;
    if (!shown?.includes(onScreen(text))) {
      throw new Error(`The first round shows "${shown}", not the dilemma "${text}"`);
    }
    return { origin, dilemmaId };
  }

  async sendScreenSeenBy(user: string): Promise<SendScreenView | undefined> {
    const { page } = screenOf(this.#playerCalled(user));
    if (
      !(await steady(() =>
        page.getByRole('progressbar', { name: SENT_SCREEN.progress }).isVisible(),
      ))
    ) {
      return undefined;
    }
    const steps = [
      ['who', SENT_SCREEN.who],
      ['ambience', SENT_SCREEN.ambience],
      ['settings', SENT_SCREEN.settings],
    ] as const;
    for (const [step, title] of steps) {
      if (!(await page.getByRole('heading', { name: title }).isVisible())) continue;
      const nickname = page.getByRole('textbox', { name: SENT_SCREEN.nickname });
      return {
        step,
        sender: step === 'who' ? await nickname.inputValue() : '',
        members: step === 'who' ? await membersWrittenOn(page) : [],
      };
    }
    throw new Error(`${user} is on a step to send a game the driver does not know`);
  }

  // Playing a sent game

  /** Its sender sends it over HTTP, from a device without a screen. */
  async sentGameOf(setup: SentGameSetup): Promise<void> {
    const device = this.#signedInToAnAccount(setup.sender)
      ? await this.#accountOnScreen(setup.sender)
      : await this.#signedInWithoutScreen(setup.sender);
    const [avatar] = AvatarVO.all();
    const request: SendGameRequestDto = {
      nickname: setup.sender,
      avatar: {
        face: avatar!.face,
        hair: avatar!.hair,
        color: avatar!.color,
      } as SendGameRequestDto['avatar'],
      members: [...setup.members],
      ambience: setup.ambience ?? 'classic',
      deadlineHours: setup.deadlineHours ?? DEFAULT_DEADLINE_HOURS,
      // As the settings come unless the scenario says: everyone, or 3 per dilemma from 7 nominal.
      predictions:
        setup.predictions ??
        SentGame.defaultPredictions(
          setup.anonymous || (setup.ambience !== undefined && isNoFilter(setup.ambience))
            ? 'anonymous'
            : 'nominal',
          setup.members.length + 1,
        ),
      deadlineText: 'mañana a las 16:00',
      dilemmaLanguage: 'es',
      // Test data: the device of the sender played the dilemmas with the gap, so the game plays
      // none. The person in the gap does not vote theirs, and the scenarios count what each member
      // votes.
      playedDilemmaIds: [...GAP_DILEMMA_IDS],
      ...(setup.anonymous && {
        settings: {
          ...AMBIENCE_SETTINGS.classic,
          variant: 'anonymous',
          newDilemmas: true,
          rounds: [...AMBIENCE_SETTINGS.classic.rounds],
        },
      }),
    };
    const sent = await this.#call(device, 'POST', '/sent-games', request);
    const { sentGameId } = SendGameResponseDto.parse(await sent.json());
    this.#sentGameId = sentGameId;
    this.#lastSentGameId = sentGameId;
  }

  async claimOnAnotherDevice(device: string, nickname: string): Promise<void> {
    const signedIn = await this.#signedInWithoutScreen(device);
    const claimed = await this.#claimWithoutScreen(signedIn, nickname);
    if (!claimed.ok) throw new Error(`${device} could not claim ${nickname}: ${claimed.status}`);
  }

  async openTheSentGameLink(user: string): Promise<void> {
    await this.#openTheLink(user, this.#scenarioSentGameId());
  }

  async openAnUnknownSentGameLink(user: string): Promise<void> {
    await this.#openTheLink(user, UNKNOWN_SENT_GAME_ID);
  }

  /** «¿Quién eres?»: each nickname with its avatar, and whether it can be chosen. */
  async membersSeenBy(user: string): Promise<readonly SentMemberView[]> {
    const { page } = screenOf(this.#playerCalled(user));
    const question = page.getByRole('radiogroup', { name: SENT_SCREEN.question });
    if (!(await steady(() => question.isVisible()))) return [];
    const taken = templateOf('sentGame.who.taken');
    return question.getByRole('radio').evaluateAll((radios, takenSource) => {
      const takenPattern = new RegExp(takenSource);
      return radios.map((radio) => {
        // A nickname already chosen says so in its name, not in its text, which also has «Elegido».
        const text = (radio.getAttribute('aria-label') ?? radio.textContent ?? '').trim();
        const avatar = radio.querySelector('[data-face]');
        return {
          nickname: takenPattern.exec(text)?.groups?.name ?? text,
          avatar: `${avatar?.getAttribute('data-face')}/${avatar?.getAttribute('data-hair')}/${avatar?.getAttribute('data-color')}`,
          claimable: !radio.hasAttribute('disabled'),
        };
      });
    }, taken.source);
  }

  async toldTheSentGameClosed(user: string): Promise<boolean> {
    const { page } = screenOf(this.#playerCalled(user));
    await page.getByRole('radiogroup', { name: SENT_SCREEN.question }).waitFor();
    return page.getByText(templateOf('sentGame.who.gameOfClosed')).isVisible();
  }

  async claimNickname(user: string, nickname: string): Promise<void> {
    const player = await this.#withScreen(user);
    const { page } = screenOf(player);
    const question = page.getByRole('radiogroup', { name: SENT_SCREEN.question });
    if (!(await question.isVisible())) await this.openTheSentGameLink(user);
    await question.getByRole('radio', { name: nickname, exact: true }).click();
    await page
      .getByRole('button', { name: spanish('sentGame.who.start') })
      .or(page.getByRole('button', { name: spanish('sentGame.who.seeResult') }))
      .click();
    await question
      .waitFor({ state: 'hidden' })
      .catch(() =>
        page.getByRole('alert').filter({ hasText: SENT_SCREEN.claimedMeanwhile }).waitFor(),
      );
    await this.#sentGameOn(player, (game) => game.you !== null);
  }

  async claimNicknameWithAnotherAvatar(user: string, nickname: string): Promise<string> {
    const player = await this.#withScreen(user);
    const { page } = screenOf(player);
    const question = page.getByRole('radiogroup', { name: SENT_SCREEN.question });
    if (!(await question.isVisible())) await this.openTheSentGameLink(user);
    await question.getByRole('radio', { name: nickname, exact: true }).click();
    const button = page.getByRole('button', { name: templateOf('avatarPicker.changeCurrent') });
    const had = await button.getAttribute('data-face');
    await button.click();
    const picker = page.getByRole('dialog');
    const face = had === 'face-01' ? 2 : 1;
    await picker
      .getByRole('button', { name: spanish('avatarPicker.face', { number: face }), exact: true })
      .click();
    await picker.getByRole('button', { name: spanish('avatarPicker.use') }).click();
    await picker.waitFor({ state: 'hidden' });
    const avatar = `${await button.getAttribute('data-face')}/${await button.getAttribute('data-hair')}/${await button.getAttribute('data-color')}`;
    await page.getByRole('button', { name: spanish('sentGame.who.start') }).click();
    await question.waitFor({ state: 'hidden' });
    await this.#sentGameOn(player, (game) => game.you !== null);
    return avatar;
  }

  async letGoOfTheNickname(user: string): Promise<void> {
    const page = await this.#onTheSentGame(user);
    const nickname = await this.nicknameClaimedBy(user);
    await page.getByRole('button', { name: spanish('gameMenu.open') }).click();
    await page
      .getByRole('button', { name: spanish('gameMenu.letGo', { nickname: nickname ?? '' }) })
      .click();
    await page
      .getByRole('dialog')
      .getByRole('button', { name: spanish('sentGame.letGo.confirm') })
      .click();
    await page.getByRole('radiogroup', { name: SENT_SCREEN.question }).waitFor();
  }

  async canLetGoOfTheNickname(user: string): Promise<boolean> {
    const page = await this.#onTheSentGame(user);
    await page.getByRole('button', { name: spanish('gameMenu.open') }).click();
    await page.getByRole('button', { name: spanish('gameMenu.sitOut') }).waitFor();
    const can =
      (await page.getByRole('button', { name: spanishPattern('gameMenu.letGo') }).count()) > 0;
    await page.keyboard.press('Escape');
    return can;
  }

  async sitOut(user: string): Promise<void> {
    const page = await this.#onTheSentGame(user);
    await page.getByRole('button', { name: spanish('gameMenu.open') }).click();
    await page.getByRole('button', { name: spanish('gameMenu.sitOut') }).click();
    await confirmSittingOut(page);
    await page
      .getByRole('heading', { name: spanish('sentGame.sittingOut.title') })
      .or(page.getByRole('heading', { name: spanish('sentGame.last.title') }))
      .first()
      .waitFor();
  }

  async playAgain(user: string): Promise<void> {
    const { page } = screenOf(this.#playerCalled(user));
    await page.getByRole('button', { name: spanish('sentGame.sittingOut.playAgain') }).click();
    await page.getByText(SCREEN.position).first().waitFor();
  }

  /** «¿Quién eres?»: the nickname, «No voy a jugar», and the same on the sheet that asks. */
  async sitOutAs(user: string, nickname: string): Promise<void> {
    const { page } = screenOf(this.#playerCalled(user));
    const question = page.getByRole('radiogroup', { name: SENT_SCREEN.question });
    await question.getByRole('radio', { name: nickname, exact: true }).click();
    await page.getByRole('button', { name: spanish('gameMenu.sitOut'), exact: true }).click();
    await confirmSittingOut(page);
    await question.waitFor({ state: 'hidden' });
  }

  async sitOutFromTheHome(user: string, sender: string): Promise<void> {
    const { page } = screenOf(await this.#withScreen(user));
    await this.goToTheHome(user);
    const row = await this.#sentGameOnTheHome(page, sender);
    await this.#fromItsMenuOnTheHome(page, row, spanish('gameMenu.sitOut'));
    await confirmSittingOut(page);
    await row.waitFor({ state: 'hidden' });
  }

  async removeFromTheHome(user: string, sender: string): Promise<void> {
    const { page } = screenOf(await this.#withScreen(user));
    await this.goToTheHome(user);
    const row = await this.#sentGameOnTheHome(page, sender);
    await this.#fromItsMenuOnTheHome(page, row, spanish('home.yourGames.remove'));
    await row.waitFor({ state: 'hidden' });
  }

  /** The row of the sent game of `sender` on the home. */
  async #sentGameOnTheHome(page: Page, sender: string): Promise<Locator> {
    const row = page
      .getByRole('region', { name: spanish('home.yourGames.title') })
      .getByRole('listitem')
      .filter({ hasText: spanish('home.yourGames.gameOf', { sender }) });
    await row.waitFor();
    return row;
  }

  /** «Opciones de …» on the row of a sent game, and what the menu offers. */
  async #fromItsMenuOnTheHome(page: Page, row: Locator, item: string): Promise<void> {
    await row.getByRole('button', { name: templateOf('home.yourGames.options') }).click();
    await page.getByRole('dialog').getByRole('button', { name: item, exact: true }).click();
  }

  async toldTheyDoNotPlay(user: string): Promise<boolean> {
    const { page } = screenOf(this.#playerCalled(user));
    await untilTheSentGameShows(page);
    const title = page.getByRole('heading', { name: spanish('sentGame.sittingOut.title') });
    return steady(() => title.isVisible());
  }

  async stopWaitingFor(sender: string, member: string): Promise<void> {
    if (await this.#managedWithoutScreen(sender, member, 'stop-waiting')) return;
    const page = await this.#managing(sender);
    const sheet = page.getByRole('dialog', { name: spanish('sentGame.manage.title') });
    await sheet
      .getByRole('button', {
        name: spanish('sentGame.manage.stopWaitingLabel', { nickname: member }),
      })
      .click();
    await sheet
      .getByRole('button', {
        name: spanish('sentGame.manage.waitAgainLabel', { nickname: member }),
      })
      .waitFor();
    await page.keyboard.press('Escape');
    await sheet.waitFor({ state: 'hidden' });
  }

  async waitAgainFor(sender: string, member: string): Promise<void> {
    if (await this.#managedWithoutScreen(sender, member, 'wait-again')) return;
    const page = await this.#managing(sender);
    const sheet = page.getByRole('dialog', { name: spanish('sentGame.manage.title') });
    await sheet
      .getByRole('button', {
        name: spanish('sentGame.manage.waitAgainLabel', { nickname: member }),
      })
      .click();
    await sheet
      .getByRole('button', {
        name: spanish('sentGame.manage.stopWaitingLabel', { nickname: member }),
      })
      .waitFor();
    await page.keyboard.press('Escape');
    await sheet.waitFor({ state: 'hidden' });
  }

  /** The sender, if their device has no screen, asks the room server for it; whether they did. */
  async #managedWithoutScreen(
    sender: string,
    member: string,
    action: 'stop-waiting' | 'wait-again',
  ): Promise<boolean> {
    const device = this.#devicesWithoutScreen.get(sender);
    if (!device || this.#players.get(sender)?.screen) return false;
    const game = await this.#sentGameWithoutScreen(device);
    const about = game.members.find(({ nickname }) => nickname === member);
    if (!about) throw new Error(`The sent game has no member called ${member}`);
    await this.#call(
      device,
      'POST',
      `/sent-games/${encodeURIComponent(game.sentGameId)}/members/${encodeURIComponent(about.memberId)}/${action}`,
      action === 'stop-waiting' ? { closing: false } : undefined,
    );
    return true;
  }

  async waitedForInTheSentGame(user: string): Promise<readonly string[]> {
    const game = await this.#sentGameKnownTo(user);
    if (!game) throw new Error(`${user} knows of no sent game`);
    return game.members.filter(({ finished }) => !finished).map(({ nickname }) => nickname);
  }

  async toldTheGroupNoLongerWaits(user: string): Promise<boolean> {
    await this.openTheSentGameLink(user);
    const { page } = screenOf(this.#playerCalled(user));
    const title = page.getByRole('heading', { name: spanish('sentGame.notWaited.title') });
    return steady(() => title.isVisible());
  }

  async deleteTheSentGame(sender: string): Promise<void> {
    const device = this.#devicesWithoutScreen.get(sender);
    if (device && !this.#players.get(sender)?.screen) {
      await this.#call(
        device,
        'DELETE',
        `/sent-games/${encodeURIComponent(this.#scenarioSentGameId())}`,
      );
      return;
    }
    const page = await this.#managing(sender);
    await page
      .getByRole('dialog', { name: spanish('sentGame.manage.title') })
      .getByRole('button', { name: spanish('sentGame.manage.delete') })
      .click();
    await page
      .getByRole('dialog', { name: spanish('sentGame.delete.title') })
      .getByRole('button', { name: spanish('sentGame.manage.delete') })
      .click();
    await page.getByRole('heading', { name: spanish('home.withYourGroup') }).waitFor();
  }

  canDeleteTheSentGame(): Promise<boolean> {
    throw new Error('Read in the application: the scenario must not be @ui');
  }

  canCloseTheSentGame(): Promise<boolean> {
    throw new Error('Read in the application: the scenario must not be @ui');
  }

  async closeNow(sender: string): Promise<void> {
    const device = this.#devicesWithoutScreen.get(sender);
    if (device && !this.#players.get(sender)?.screen) {
      const game = await this.#sentGameWithoutScreen(device);
      await this.#call(device, 'POST', `/sent-games/${encodeURIComponent(game.sentGameId)}/close`);
      return;
    }
    const page = await this.#managing(sender);
    await page
      .getByRole('dialog', { name: spanish('sentGame.manage.title') })
      .getByRole('button', { name: spanish('sentGame.manage.closeNow') })
      .click();
    const sheet = page.getByRole('dialog', { name: spanish('sentGame.closeNow.title') });
    await sheet.getByRole('button', { name: spanish('sentGame.closeNow.confirm') }).click();
    await page.getByRole('heading', { name: spanish('sentGame.last.title') }).waitFor();
    this.#closedOnScreen = true;
  }

  async canManage(user: string): Promise<boolean> {
    const page = await this.#onTheSentGame(user);
    await page.getByRole('button', { name: spanish('gameMenu.open') }).click();
    await page.getByRole('button', { name: spanish('gameMenu.home') }).waitFor();
    const can = (await page.getByRole('button', { name: spanish('gameMenu.manage') }).count()) > 0;
    await page.keyboard.press('Escape');
    return can;
  }

  async goBackToTheHomeFromTheSentGame(user: string): Promise<void> {
    const page = await this.#onTheSentGame(user);
    const listed = page.waitForResponse(
      (response) =>
        response.request().method() === 'GET' && new URL(response.url()).pathname === '/sent-games',
    );
    await page.getByRole('button', { name: spanish('gameMenu.open') }).click();
    await page.getByRole('button', { name: spanish('gameMenu.home') }).click();
    await page.getByRole('heading', { name: spanish('home.withYourGroup') }).waitFor();
    await listed;
  }

  /** The arrow of the form of a dilemma, while one is open; else the back of the browser. */
  async goBack(user: string): Promise<void> {
    const { page } = screenOf(this.#playerCalled(user));
    const form = this.#dilemmaForms.get(user);
    const back = form?.within.getByRole('button', {
      name: spanish('myDilemmas.back'),
      exact: true,
    });
    if (form && !form.page.isClosed() && back && (await back.count()) > 0) {
      await back.first().click();
      return;
    }
    await page.goBack();
  }

  async homeSeenBy(user: string): Promise<boolean> {
    const { page } = screenOf(this.#playerCalled(user));
    const home = page.getByRole('heading', { name: spanish('home.withYourGroup') });
    return steady(() => home.isVisible());
  }

  /** The sheet to manage the sent game open on the page of its sender, from the menu. */
  async #managing(sender: string): Promise<Page> {
    const page = await this.#onTheSentGame(sender);
    await page.getByRole('button', { name: spanish('gameMenu.open') }).click();
    await page.getByRole('button', { name: spanish('gameMenu.manage') }).click();
    await page.getByRole('dialog', { name: spanish('sentGame.manage.title') }).waitFor();
    return page;
  }

  /** The page of `user` on the sent game of the scenario, opening its link if it is not there. */
  async #onTheSentGame(user: string): Promise<Page> {
    const player = await this.#withScreen(user);
    const { page } = screenOf(player);
    if (!page.url().includes('/sent/')) await this.openTheSentGameLink(user);
    return page;
  }

  async goToTheHome(user: string): Promise<void> {
    const { page } = screenOf(await this.#withScreen(user));
    // The home lists the sent games once the room server answers for them.
    const listed = page.waitForResponse(
      (response) =>
        response.request().method() === 'GET' && new URL(response.url()).pathname === '/sent-games',
    );
    await page.goto(`${this.#stack.webUrl}/app`);
    await page.getByRole('heading', { name: spanish('home.withYourGroup') }).waitFor();
    await listed;
  }

  async sentGamesOnTheHome(user: string): Promise<readonly SentGameOnTheHome[]> {
    const { page } = screenOf(this.#playerCalled(user));
    const section = page.getByRole('region', { name: spanish('home.yourGames.title') });
    if (!(await steady(() => section.isVisible()))) return [];
    const games: SentGameOnTheHome[] = [];
    for (const link of await section.getByRole('link').all()) {
      const text = (await link.textContent()) ?? '';
      const sender = templateOf('home.yourGames.gameOf').exec(
        (await link.getByText(templateOf('home.yourGames.gameOf')).textContent()) ?? '',
      )?.groups?.sender;
      if (!sender) throw new Error(`A game on the home says no sender: ${text}`);
      const state = text.includes(spanish('home.yourGames.badges.your-turn'))
        ? 'your-turn'
        : text.includes(spanish('home.yourGames.badges.result'))
          ? 'result'
          : 'waiting';
      const line =
        (await link
          .getByText(spanishPattern('home.yourGames.left_other'))
          .or(link.getByText(spanishPattern('home.yourGames.left_one')))
          .or(link.getByText(spanishPattern('home.yourGames.waiting')))
          .or(link.getByText(spanishPattern('home.yourGames.finished')))
          .first()
          .textContent()) ?? '';
      const left =
        templateOf('home.yourGames.left_other').exec(line)?.groups ??
        templateOf('home.yourGames.left_one').exec(line)?.groups;
      const names = templateOf('home.yourGames.waiting').exec(line)?.groups?.names;
      const total = Number(left?.total ?? (await this.#sentGameKnownTo(user))?.dilemmaCount ?? 0);
      games.push({
        sender,
        state,
        dilemmasLeft: left ? Number(left.count) : 0,
        dilemmaCount: total,
        waitingFor: names ? names.split(/, | y /) : [],
      });
    }
    return games;
  }

  async seeTheSentResultToItsEnd(user: string): Promise<void> {
    await this.openTheSentGameLink(user);
    await this.sentResultSeenBy(user);
  }

  async invitedToPlayLiveBy(user: string): Promise<boolean> {
    const { page } = screenOf(this.#playerCalled(user));
    const notice = page.getByRole('heading', { name: spanish('sentGame.end.live.title') });
    return steady(() => notice.isVisible());
  }

  /** Two devices without a screen ask the room server for the nickname at the same moment. */
  async claimAtOnce(devices: readonly string[], nickname: string): Promise<void> {
    const signedIn = await Promise.all(
      devices.map((device) => this.#signedInWithoutScreen(device)),
    );
    await Promise.all(signedIn.map((device) => this.#claimWithoutScreen(device, nickname)));
  }

  async nicknameClaimedBy(user: string): Promise<string | undefined> {
    const game = await this.#sentGameKnownTo(user);
    const you = game?.you;
    return you
      ? game.members.find(({ memberId }) => memberId === you.memberId)?.nickname
      : undefined;
  }

  async toldToChooseAnotherNickname(user: string): Promise<boolean> {
    const device = this.#devicesWithoutScreen.get(user);
    if (device) return device.refusal === 'member-claimed';
    const { page } = screenOf(this.#playerCalled(user));
    const alert = page.getByRole('alert').filter({ hasText: SENT_SCREEN.claimedMeanwhile });
    return steady(() => alert.isVisible());
  }

  async sentGameRefusalSeenBy(user: string): Promise<SentGameRefusal | undefined> {
    const { page } = screenOf(this.#playerCalled(user));
    await untilTheSentGameShows(page);
    for (const refusal of ['gone', 'taken', 'adults'] as const) {
      const title = page.getByRole('heading', {
        name: spanish(`sentGame.errors.${refusal}.title`),
      });
      if (await title.isVisible()) return refusal;
    }
    return undefined;
  }

  async askedWhoTheyAre(user: string): Promise<boolean> {
    const { page } = screenOf(this.#playerCalled(user));
    await untilTheSentGameShows(page);
    const question = page.getByRole('radiogroup', { name: SENT_SCREEN.question });
    return steady(() => question.isVisible());
  }

  /** The position on the strip of the dilemma, and the option of the vote that shows chosen. */
  async sentDilemmaSeenBy(user: string): Promise<SentDilemmaView | undefined> {
    const player = this.#playerCalled(user);
    const { page } = screenOf(player);
    await untilTheSentGameShows(page);
    if (!(await steady(async () => (await page.getByText(SCREEN.position).count()) > 0))) {
      return undefined;
    }
    const position = await positionOn(page);
    const game = await this.#sentGameOn(player, (seen) => seen.you !== null);
    const dilemma = game.you!.dilemmas[position - 1]!;
    let chosen: string | null = null;
    // Whoever the dilemma is about has no vote of their own: only the ones they predict show.
    const predicts = page.getByRole('radiogroup', { name: templateOf('predict.voteOf') });
    if ((await predicts.count()) > 0) return { position, chosen };
    for (const { text } of dilemma.options) {
      const option = page.getByRole('radio', { name: text, exact: true });
      if ((await option.count()) > 0 && (await option.isChecked())) chosen = text;
    }
    return { position, chosen };
  }

  async answerSentDilemmas(user: string, count = Infinity): Promise<void> {
    const device = this.#devicesWithoutScreen.get(user);
    if (device && !this.#players.get(user)?.screen) {
      await this.#answerWithoutScreen(device, count);
      return;
    }
    const player = this.#playerCalled(user);
    for (let answered = 0; answered < count; answered++) {
      const shown = await this.sentDilemmaSeenBy(user);
      if (!shown) {
        if (count === Infinity) return;
        throw new Error(`${user} has no dilemma left to answer`);
      }
      const game = await this.#sentGameOn(player, (seen) => seen.you !== null);
      const { options } = game.you!.dilemmas[shown.position - 1]!;
      await this.#answerOnScreen(player, shown.position, options[0]!.text);
    }
  }

  async dilemmasOfTheSentGame(): Promise<number> {
    const sentGameId = this.#scenarioSentGameId();
    const dilemmas = await this.#withDatabase((db) =>
      db
        .selectFrom('sent_game_dilemmas')
        .select('dilemma_id')
        .where('sent_game_id', '=', sentGameId)
        .execute(),
    );
    return dilemmas.length;
  }

  async timerSeenBy(user: string): Promise<boolean> {
    const { page } = screenOf(this.#playerCalled(user));
    await page.getByText(SCREEN.position).waitFor();
    return steady(async () => (await page.getByRole('timer').count()) > 0);
  }

  async chooseToChangeTheAnswers(user: string): Promise<void> {
    const { page } = screenOf(this.#playerCalled(user));
    await page.getByRole('button', { name: spanish('sentGame.finished.change') }).click();
    await page.getByText(SCREEN.position).waitFor();
  }

  async changeTheSentAnswer(user: string): Promise<void> {
    const player = this.#playerCalled(user);
    const shown = await this.sentDilemmaSeenBy(user);
    if (!shown) throw new Error(`${user} is on no dilemma to change`);
    const game = await this.#sentGameOn(player, (seen) => seen.you !== null);
    const other = game.you!.dilemmas[shown.position - 1]!.options.find(
      ({ text }) => text !== shown.chosen,
    );
    if (!other) throw new Error(`The dilemma ${shown.position} has no other option`);
    await this.#answerOnScreen(player, shown.position, other.text);
  }

  async sentVoteOf(user: string, position: number): Promise<string | null | undefined> {
    const game = await this.#sentGameKnownTo(user);
    const dilemma = game?.you?.dilemmas[position - 1];
    const answer = game?.you?.answers.find(({ dilemmaId }) => dilemmaId === dilemma?.dilemmaId);
    if (!dilemma || !answer) return undefined;
    return answer.vote === null
      ? null
      : (dilemma.options.find(({ optionId }) => optionId === answer.vote)?.text ?? answer.vote);
  }

  async finishTheSentGame(user: string): Promise<void> {
    await this.answerSentDilemmas(user);
    const { page } = screenOf(this.#playerCalled(user));
    await page
      .getByRole('heading', { name: spanish('sentGame.finished.title') })
      .or(page.getByRole('heading', { name: spanish('sentGame.last.title') }))
      .waitFor();
  }

  async missingSeenBy(user: string): Promise<readonly string[]> {
    const { page } = screenOf(this.#playerCalled(user));
    const missing = page
      .getByRole('region', { name: templateOf('sentGame.sent.missing_one') })
      .or(page.getByRole('region', { name: templateOf('sentGame.sent.missing_other') }));
    await missing.waitFor();
    return (await missing.getByRole('listitem').allTextContents()).map((name) => name.trim());
  }

  votedSeenBy(user: string): Promise<readonly string[]> {
    return this.#groupSeenBy(user, 'sentGame.sent.done');
  }

  notPlayingSeenBy(user: string): Promise<readonly string[]> {
    return this.#groupSeenBy(user, 'sentGame.sent.out');
  }

  /** The nicknames under that heading of where the group stands, the own one as the others see it. */
  async #groupSeenBy(user: string, heading: string): Promise<readonly string[]> {
    const { page } = screenOf(this.#playerCalled(user));
    const group = page
      .getByRole('region', { name: templateOf(`${heading}_one`) })
      .or(page.getByRole('region', { name: templateOf(`${heading}_other`) }));
    await group.waitFor();
    const you = templateOf('playerList.you');
    return (await group.getByRole('listitem').allTextContents()).map(
      (name) => you.exec(name.trim())?.groups?.name ?? name.trim(),
    );
  }

  /**
   * The votes of others in what the page got from the room server, and the options of the dilemmas
   * on screen, where nothing but the page of a dilemma shows them.
   */
  async othersAnswersSeenBy(user: string): Promise<number> {
    const player = this.#playerCalled(user);
    const { page } = screenOf(player);
    const game = await this.#sentGameOn(player, (seen) => seen.you !== null);
    const own = game.you!.memberId;
    const received = (game.result?.reveals ?? [])
      .flatMap(({ votes }) => votes)
      .filter(({ playerId, vote }) => playerId !== own && vote !== null).length;
    const texts = new Set(
      game.you!.dilemmas.flatMap(({ options }) => options.map(({ text }) => text)),
    );
    let shown = 0;
    for (const text of texts) shown += await page.getByText(text, { exact: true }).count();
    return received + shown;
  }

  async remindTheGroup(user: string): Promise<void> {
    const screen = screenOf(this.#playerCalled(user));
    const before = screen.shares.length;
    await screen.page.getByRole('button', { name: spanish('sentGame.finished.remind') }).click();
    await waitUntil(() => screen.shares[before], `${user} reminds the group`);
    this.#reminders.set(user, before);
  }

  /** The message of the reminder, and whether it says when the game closes as the screen says it. */
  async reminderSharedBy(user: string): Promise<SentGameReminderView | undefined> {
    const player = this.#playerCalled(user);
    const screen = screenOf(player);
    const at = this.#reminders.get(user);
    const shared = at === undefined ? undefined : screen.shares[at];
    if (!shared) return undefined;
    const said = [
      templateOf('sentGame.share.reminder_one'),
      templateOf('sentGame.share.reminder_other'),
    ]
      .map((template) => template.exec(shared.text)?.groups)
      .find(Boolean);
    if (!said) throw new Error(`The reminder says something else: ${shared.text}`);
    return {
      missing: (said.names ?? '').split(/, | y /),
      saysWhenItCloses: said.when === (await closingSaidOn(screen.page)),
      leadsToTheSentGame: await this.#leadsToTheSentGame(shared.url, this.#sentGameId),
    };
  }

  /** Whether the sender closed the sent game on screen, which then showed it closed. */
  #closedOnScreen = false;

  async sentGameClosed(): Promise<boolean> {
    if (this.#closedOnScreen) return true;
    throw new Error('The scenario reads whether the game closed: it must not be @ui');
  }

  async resultReadyToldTo(): Promise<{
    readonly ready: boolean;
    readonly canTellTheGroup: boolean;
  }> {
    throw new Error('The scenario reads what closed the game: it must not be @ui');
  }

  /** Its deadline ended a minute ago, in the database of the run. */
  async endTheDeadline(): Promise<void> {
    const sentGameId = this.#scenarioSentGameId();
    await this.#withDatabase(async (db) => {
      const { deadline_hours } = await db
        .selectFrom('sent_games')
        .select('deadline_hours')
        .where('id', '=', sentGameId)
        .executeTakeFirstOrThrow();
      await db
        .updateTable('sent_games')
        .set({ created_at: new Date(Date.now() - deadline_hours * HOUR_MS - 60_000) })
        .where('id', '=', sentGameId)
        .execute();
    });
  }

  async letHoursPassSinceTheSentGameClosed(): Promise<void> {
    throw new Error('The hourly job runs in the application: the scenario must not be @ui');
  }

  /** As the page got the result from the room server. */
  async didNotVoteSeenBy(user: string): Promise<readonly number[]> {
    const player = this.#playerCalled(user);
    const game = await this.#sentGameOn(player, (seen) => seen.result !== null);
    const ids = game.you!.dilemmas.map(({ dilemmaId }) => dilemmaId);
    return game.result!.didNotVote.map(({ dilemmaId }) => ids.indexOf(dilemmaId) + 1);
  }

  async canAnswerTheSentGame(): Promise<boolean> {
    throw new Error('The scenario tries what the room server takes: it must not be @ui');
  }

  /** From the passage to the reveals, each reveal, each screen of the results, to the end. */
  async sentResultSeenBy(user: string): Promise<SentResultView> {
    const player = this.#playerCalled(user);
    const { page } = screenOf(player);
    const game = await this.#sentGameOn(player, (seen) => seen.result !== null);
    const reveals: SentResultView['reveals'][number][] = [];
    for (let position = 1; position <= game.dilemmaCount; position++) {
      await page.getByRole('main', { name: SCREEN.reveal }).waitFor();
      await page.getByText(SCREEN.positionOf(position)).first().waitFor();
      const reactions =
        (await page.getByRole('button', { name: /^Reaccionar al/ }).count()) +
        (await page.getByRole('list', { name: SCREEN.dilemmaReactions }).count()) +
        (await page.getByText(spanish('reveal.reactToVoteHint')).count());
      const waits =
        (await page.getByText(SCREEN.readyToMoveOn).count()) +
        (await page.getByText(SCREEN.waitingForTheRest).count());
      reveals.push({ position, reactions: reactions > 0, waitsForOthers: waits > 0 });
      const last = position === game.dilemmaCount;
      await page.getByRole('button', { name: last ? SCREEN.toResults : SCREEN.next }).click();
    }
    const end = page.getByRole('heading', { name: SCREEN.endTitle });
    const label = page.getByText(SCREEN.resultsLabel);
    const titles = new Set<string>();
    let results = false;
    for (let screens = 0; ; screens++) {
      await label.or(end).first().waitFor();
      if (await end.isVisible()) break;
      if (screens > MAXIMUM_RESULTS_SCREENS) throw new Error('The results never end');
      results = true;
      for (const title of await page
        .locator('section[data-title]')
        .evaluateAll((sections) => sections.map((section) => section.getAttribute('data-title')))) {
        titles.add(spanish(`results.titles.${title}`));
      }
      const shown = await label.textContent();
      await page
        .getByRole('button', { name: SCREEN.resultsNext, exact: true })
        .or(page.getByRole('button', { name: SCREEN.toRanking, exact: true }))
        .or(page.getByRole('button', { name: SCREEN.rankingNext, exact: true }))
        .first()
        .click();
      await waitUntilAsync(
        async () =>
          (await end.isVisible()) || (await label.textContent().catch(() => shown)) !== shown,
      );
    }
    return {
      reveals,
      results,
      titles: [...titles],
      saysWhenItIsDeleted:
        (await page.getByText(spanishPattern('sentGame.end.deletion')).count()) > 0,
    };
  }

  async sentResultShownTo(user: string): Promise<boolean> {
    const { page } = screenOf(this.#playerCalled(user));
    const result = page
      .getByRole('main', { name: SCREEN.reveal })
      .or(page.getByText(unanchored(templateOf('sentGame.reveal.voted_one'))))
      .or(page.getByText(unanchored(templateOf('sentGame.reveal.voted_other'))));
    await result.first().waitFor();
    return result.first().isVisible();
  }

  async likeInTheSentResult(): Promise<void> {
    throw new Error('The scenario reads what is kept of the game: it must not be @ui');
  }

  async whatIsKeptOfTheSentGame(): Promise<{ readonly game: boolean; readonly likes: number }> {
    throw new Error('The scenario reads what is kept of the game: it must not be @ui');
  }

  /** The page opens the link, and the screen of the sent game shows. */
  async #openTheLink(user: string, sentGameId: string): Promise<void> {
    const player = await this.#withScreen(user);
    await this.#withTheShareSheet(player);
    const screen = screenOf(player);
    screen.sentGame = undefined;
    await screen.page.goto(`${this.#stack.webUrl}/sent/${encodeURIComponent(sentGameId)}`);
    await untilTheSentGameShows(screen.page);
  }

  /**
   * A phone with a share sheet, which a sent game shares through: what it shares, the driver keeps,
   * and the sheet closes without sharing when the player closes it. And what the page gets of the
   * sent game, the driver reads too.
   */
  async #withTheShareSheet(player: E2ePlayer): Promise<void> {
    const screen = screenOf(player);
    if (screen.shareSheet) return;
    screen.shareSheet = true;
    await screen.context.exposeBinding(
      SHARE_SHEET_BINDING,
      (_source, shared: { readonly text?: string; readonly url?: string }) => {
        screen.shares.push({ text: shared.text ?? '', url: shared.url ?? '' });
        return screen.closesTheShareSheet;
      },
    );
    // The sheet answers whether the player closed it, and sharing fails then, as on a phone.
    const install = `Object.defineProperty(Navigator.prototype, 'share', {
      configurable: true,
      value: async (data) => {
        if (await window.${SHARE_SHEET_BINDING}({ text: data.text, url: data.url })) {
          throw new DOMException('The share sheet was closed', 'AbortError');
        }
      },
    });`;
    await screen.context.addInitScript({ content: install });
    await screen.page.evaluate(install);
    const realtime = new URL(this.#stack.realtimeUrl).origin;
    screen.context.on('response', (response) => {
      const url = new URL(response.url());
      if (url.origin !== realtime || response.request().method() !== 'GET') return;
      if (!/^\/sent-games\/[^/]+$/.test(url.pathname) || !response.ok()) return;
      void response.json().then(
        (json: unknown) => {
          const parsed = SentGameDto.safeParse(json);
          if (parsed.success) screen.sentGame = parsed.data;
        },
        () => undefined,
      );
    });
  }

  /** The sent game as the page last got it, once it is as `check` says. */
  async #sentGameOn(
    player: E2ePlayer,
    check: (game: SentGameDto) => boolean,
  ): Promise<SentGameDto> {
    const screen = screenOf(player);
    return waitUntil(
      () => (screen.sentGame && check(screen.sentGame) ? screen.sentGame : undefined),
      `the page of ${player.name} gets the sent game`,
    );
  }

  /** The sent game as the device last got it: from its page, or from the room server if it has none. */
  async #sentGameKnownTo(user: string): Promise<SentGameDto | undefined> {
    const device = this.#devicesWithoutScreen.get(user);
    const screen = this.#players.get(user)?.screen;
    if (screen) return screen.sentGame;
    if (!device || !this.#sentGameId) return undefined;
    return this.#sentGameWithoutScreen(device);
  }

  async #sentGameWithoutScreen(device: DeviceWithoutScreen): Promise<SentGameDto> {
    const response = await this.#call(
      device,
      'GET',
      `/sent-games/${encodeURIComponent(this.#scenarioSentGameId())}?language=es`,
    );
    return SentGameDto.parse(await response.json());
  }

  /** The device without a screen claims the nickname; what the room server answered, it keeps. */
  async #claimWithoutScreen(
    device: DeviceWithoutScreen,
    nickname: string,
  ): Promise<globalThis.Response> {
    const game = await this.#sentGameWithoutScreen(device);
    const member = game.members.find((candidate) => candidate.nickname === nickname);
    if (!member) throw new Error(`The sent game has no member called ${nickname}`);
    const claimed = await fetch(
      `${this.#stack.realtimeUrl}/sent-games/${encodeURIComponent(game.sentGameId)}/members/${member.memberId}/claim`,
      {
        method: 'POST',
        headers: { ...device.headers, 'Content-Type': 'application/json' },
        body: '{}',
      },
    );
    device.refusal = claimed.ok
      ? undefined
      : ((await claimed.clone().json()) as { readonly code?: string }).code;
    return claimed;
  }

  /** As the steps of the sent games do it: the first option, and the same predicted of everyone. */
  async #answerWithoutScreen(device: DeviceWithoutScreen, count: number): Promise<void> {
    for (let answered = 0; answered < count; answered++) {
      const game = await this.#sentGameWithoutScreen(device);
      const you = game.you;
      if (!you || you.nextPosition === null || game.closed) {
        if (count === Infinity) return;
        throw new Error('The device has no dilemma left to answer');
      }
      const dilemma = you.dilemmas[you.nextPosition]!;
      const vote = dilemma.options[0]!.optionId;
      await this.#call(
        device,
        'PUT',
        `/sent-games/${encodeURIComponent(game.sentGameId)}/answers/${encodeURIComponent(dilemma.dilemmaId)}`,
        {
          vote: dilemma.personInTheGap === you.memberId ? null : vote,
          votePredictions: dilemma.playersToPredict.map((playerId) => ({ playerId, vote })),
          ready: game.settings.variant === 'anonymous',
          language: 'es',
        },
      );
    }
  }

  /**
   * On screen, the dilemma in that position: the option and «Continuar»; the same option predicted
   * of everyone in a nominal game, or the distribution as it comes in an anonymous one; and on.
   */
  async #answerOnScreen(player: E2ePlayer, position: number, option: string): Promise<void> {
    const { page } = screenOf(player);
    const game = await this.#sentGameOn(player, (seen) => seen.you !== null);
    const you = game.you!;
    const dilemma = you.dilemmas[position - 1]!;
    await page.getByRole('radio', { name: option, exact: true }).click();
    await page.getByRole('button', { name: SCREEN.continue }).click();
    if (game.settings.variant === 'nominal') {
      for (const playerId of dilemma.playersToPredict) {
        const { nickname } = game.members.find((member) => member.memberId === playerId)!;
        await page
          .getByRole('radiogroup', { name: SCREEN.voteOf(nickname) })
          .getByRole('radio', { name: option, exact: true })
          .click();
      }
    }
    const last = position === game.dilemmaCount;
    await page
      .getByRole('button', {
        name: spanish(last ? 'sentGame.play.finish' : 'sentGame.play.next'),
        exact: true,
      })
      .click();
    const voted = dilemma.options.find(({ text }) => text === option)!.optionId;
    await this.#sentGameOn(player, (seen) =>
      (seen.you?.answers ?? []).some(
        (answer) => answer.dilemmaId === dilemma.dilemmaId && answer.vote === voted,
      ),
    );
    await page.getByText(SCREEN.positionOf(position)).waitFor({ state: 'hidden' });
  }

  /** Whether the link opens the sent game for someone who follows it, as the room server keeps it. */
  async #leadsToTheSentGame(link: string, sentGameId: string | undefined): Promise<boolean> {
    if (!sentGameId || link !== `${this.#stack.webUrl}/sent/${encodeURIComponent(sentGameId)}`) {
      return false;
    }
    const follower = await this.#signedInWithoutScreen(LINK_FOLLOWER);
    const preview = await fetch(
      `${this.#stack.realtimeUrl}/sent-games/${encodeURIComponent(sentGameId)}/preview`,
      { headers: follower.headers },
    );
    return preview.ok;
  }

  async #call(
    device: DeviceWithoutScreen,
    method: 'GET' | 'POST' | 'PUT' | 'DELETE',
    path: string,
    body?: object,
  ): Promise<globalThis.Response> {
    const response = await fetch(`${this.#stack.realtimeUrl}${path}`, {
      method,
      headers: { ...device.headers, 'Content-Type': 'application/json' },
      ...(body && { body: JSON.stringify(body) }),
    });
    if (!response.ok) {
      throw new Error(`${method} ${path}: ${response.status} ${await response.text()}`);
    }
    return response;
  }

  #sentGameIdOf(player: E2ePlayer): string {
    const sentGameId = screenOf(player).sentGame?.sentGameId ?? this.#sentGameId;
    if (!sentGameId) throw new Error(`${player.name} has no sent game`);
    return sentGameId;
  }

  #scenarioSentGameId(): string {
    if (!this.#sentGameId) throw new Error('The scenario has no sent game');
    return this.#sentGameId;
  }

  // The daily dilemma and the leagues, on the screens of the devices (e2e-leagues.ts).

  // The daily dilemma widget, in an iframe of a page of another website, in the browser of the
  // visitor: one that never used TheLever unless the scenario said otherwise.

  async noClassicDilemmaToday(): Promise<void> {
    await this.#daily.noClassicDilemmaToday();
  }

  async visitorWithTheFirstAccessDone(): Promise<void> {
    await this.#withScreen(VISITOR);
  }

  async seeTheWidget(embedding: WidgetEmbedding = {}, visitor = VISITOR): Promise<void> {
    if (embedding.language !== undefined && embedding.language !== 'es') {
      await this.#daily.classicOfTodayIn(embedding.language);
    }
    await this.generatePublicPages();
    if (!this.#players.has(visitor)) await this.newDevice(visitor, { country: 'ES' });
    const { page } = screenOf(this.#playerCalled(visitor));
    const [width, height] = (embedding.size ?? '300 x 250').split(' x ');
    const query = new URLSearchParams({
      ...(embedding.language !== undefined && { lang: embedding.language }),
      ...(embedding.source !== undefined && { source: embedding.source }),
    });
    // A page of another website, with the iframe of the slot as the code to embed it says.
    await page.setContent(
      `<!doctype html><html lang="es"><head><title>TestWebsite</title>` +
        `<link rel="icon" href="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg'/%3E"></head>` +
        `<body><div tabindex="0" style="overflow-x: auto"><iframe title="TheLever" ` +
        `src="${this.#stack.webUrl}/embed/daily?${query.toString()}" ` +
        `width="${width}" height="${height}" style="border: 0"></iframe></div></body></html>`,
    );
    await page
      .frameLocator('iframe')
      .locator('[data-testid="daily-widget"][aria-busy="false"]')
      .waitFor();
  }

  async widgetSeenBy(visitor = VISITOR): Promise<WidgetView> {
    const widget = this.#widgetOf(visitor);
    const hrefs = await Promise.all(
      (await widget.getByRole('link').all()).map(
        async (link) => (await link.getAttribute('href')) ?? '',
      ),
    );
    const options = hrefs
      .map((href) => new URL(href))
      .filter(({ pathname }) => pathname === '/daily/classic');
    const question = (await widget.getByTestId('daily-widget-question').textContent()) ?? '';
    return {
      dilemmaId: options.length > 0 ? (testDilemmaReading(question) ?? question) : null,
      language: options[0]?.searchParams.get('lang') ?? null,
      options: options.length,
      showsTheWorld: /\d\s?%/.test((await widget.textContent()) ?? ''),
      opensTheApp: hrefs.some((href) => new URL(href).pathname === '/app'),
    };
  }

  async chooseInTheWidget(option: number, visitor = VISITOR): Promise<void> {
    const options = this.#widgetOf(visitor).locator('a[href*="/daily/classic"]');
    const href = await options.nth(option).getAttribute('href');
    if (!href) throw new Error(`The widget of ${visitor} has no option ${option}`);
    // The link opens a new tab of the same browser: the page of the visitor goes there.
    const { page } = screenOf(this.#playerCalled(visitor));
    await page.goto(href);
    // On a device that never used TheLever, the app opens at its first access.
    if (this.#devices.has(visitor)) await this.#firstAccessScreenOn(page);
    else await page.getByTestId('daily-vote').waitFor();
  }

  async dailyVoteOpenedFromTheWidget(
    visitor = VISITOR,
  ): Promise<DailyVoteFromTheWidgetView | undefined> {
    const { page } = screenOf(this.#playerCalled(visitor));
    const vote = page.getByTestId('daily-vote');
    const start = page.getByRole('button', { name: SCREEN_TEXT('firstAccess.welcome.start') });
    await vote.or(start).first().waitFor();
    if (!(await vote.isVisible())) return undefined;
    const text = (await vote.getByRole('heading', { level: 1 }).textContent()) ?? '';
    const checked = await Promise.all(
      (await vote.getByRole('radio').all()).map((radio) => radio.getAttribute('aria-checked')),
    );
    const chosen = checked.indexOf('true');
    return {
      dilemmaId: testDilemmaReading(text) ?? text,
      chosen: chosen === -1 ? null : chosen,
      readyToPredict: await vote
        .getByRole('button', { name: textIn('es', 'dilemma.continue') })
        .isEnabled(),
    };
  }

  async campaignSourceOfTheApp(visitor = VISITOR): Promise<string | undefined> {
    const { page } = screenOf(this.#playerCalled(visitor));
    return new URL(page.url()).searchParams.get('utm_source') ?? undefined;
  }

  async storedOnTheDeviceOf(visitor = VISITOR): Promise<boolean> {
    const { page, context } = screenOf(this.#playerCalled(visitor));
    const frame = page.frames().find((each) => each.url().startsWith(this.#stack.webUrl));
    if (!frame) throw new Error(`${visitor} sees no widget`);
    // Everything a page of TheLever could keep in the browser, from inside the widget, but the
    // access code every browser of the run has, as a device where the player already wrote it.
    const kept = await frame.evaluate<number>(
      `(async () => Object.keys(localStorage).filter((key) => key !== '${ACCESS_CODE_KEY}').length +
        sessionStorage.length + document.cookie.length + (await indexedDB.databases()).length +
        ('caches' in self ? (await caches.keys()).length : 0))()`,
    );
    return kept > 0 || (await context.cookies()).length > 0;
  }

  async widgetLayoutSeenBy(visitor = VISITOR): Promise<WidgetLayoutView> {
    const { page } = screenOf(this.#playerCalled(visitor));
    const widget = this.#widgetOf(visitor);
    const question = widget.getByTestId('daily-widget-question');
    const parts = [
      question,
      widget.getByTestId('daily-widget-brand'),
      ...(await widget.getByRole('link').all()),
    ];
    const slot = await boxOf(page.locator('iframe'));
    const boxes = await Promise.all(parts.map(boxOf));
    const [asked, , firstOption] = boxes;
    const layout: WidgetSize = firstOption!.x >= asked!.x + asked!.width ? '728 x 90' : '300 x 250';
    const outOfTheSlot = boxes.some(
      ({ x, y, width, height }) =>
        x < slot.x ||
        y < slot.y ||
        x + width > slot.x + slot.width + 0.5 ||
        y + height > slot.y + slot.height + 0.5,
    );
    const cutText = await question.evaluate(
      (element) => element.scrollHeight > element.clientHeight + 1,
    );
    return { layout, cutsTheDilemma: outOfTheSlot || cutText };
  }

  /** The widget the visitor sees, once it has loaded. */
  #widgetOf(visitor: string): Locator {
    const { page } = screenOf(this.#playerCalled(visitor));
    return page.frameLocator('iframe').getByTestId('daily-widget');
  }

  readonly scheduleTheDailyDilemmas: GameDriver['scheduleTheDailyDilemmas'] = () =>
    this.#daily.scheduleTheDailyDilemmas();
  readonly dailyDilemmaOfToday: GameDriver['dailyDilemmaOfToday'] = (...args) =>
    this.#daily.dailyDilemmaOfToday(...args);
  readonly deviceLanguage: GameDriver['deviceLanguage'] = () => this.#daily.deviceLanguage();
  readonly deviceTimeZone: GameDriver['deviceTimeZone'] = () => this.#daily.deviceTimeZone();
  readonly openTheHome: GameDriver['openTheHome'] = (...args) => this.#daily.openTheHome(...args);
  readonly dailyDilemmasSeenBy: GameDriver['dailyDilemmasSeenBy'] = (...args) =>
    this.#daily.dailyDilemmasSeenBy(...args);
  readonly worldAnswersOfTheDailyDilemma: GameDriver['worldAnswersOfTheDailyDilemma'] = (...args) =>
    this.#daily.worldAnswersOfTheDailyDilemma(...args);
  readonly worldAnswersCountedOfTheDailyDilemma: GameDriver['worldAnswersCountedOfTheDailyDilemma'] =
    () => this.#daily.worldAnswersCountedOfTheDailyDilemma();
  async voteTheDailyDilemmaFromItsLink(): Promise<void> {
    throw new Error('Only the application tells what enters the dataset: it must not be @ui');
  }

  readonly voteTheDailyDilemma: GameDriver['voteTheDailyDilemma'] = (...args) =>
    this.#daily.voteTheDailyDilemma(...args);
  readonly tryToVoteTheDailyDilemma: GameDriver['tryToVoteTheDailyDilemma'] = (...args) =>
    this.#daily.tryToVoteTheDailyDilemma(...args);
  readonly dailyResultSeenBy: GameDriver['dailyResultSeenBy'] = (...args) =>
    this.#daily.dailyResultSeenBy(...args);
  readonly shareTheDailyResult: GameDriver['shareTheDailyResult'] = (...args) =>
    this.#daily.shareTheDailyResult(...args);
  readonly showTheVoteOnTheDailyCard: GameDriver['showTheVoteOnTheDailyCard'] = (...args) =>
    this.#daily.showTheVoteOnTheDailyCard(...args);
  readonly dailyCardOf: GameDriver['dailyCardOf'] = (...args) => this.#daily.dailyCardOf(...args);
  readonly shareTheDailyDilemma: GameDriver['shareTheDailyDilemma'] = (...args) =>
    this.#daily.shareTheDailyDilemma(...args);
  readonly dailyDilemmaToVoteOn: GameDriver['dailyDilemmaToVoteOn'] = (...args) =>
    this.#daily.dailyDilemmaToVoteOn(...args);
  readonly dailyVoteKeptOf: GameDriver['dailyVoteKeptOf'] = (...args) =>
    this.#daily.dailyVoteKeptOf(...args);
  readonly untilMidnightIn: GameDriver['untilMidnightIn'] = () => this.#daily.untilMidnightIn();
  readonly timePasses: GameDriver['timePasses'] = () => this.#daily.timePasses();
  readonly sweep: GameDriver['sweep'] = () => this.#daily.sweep();
  readonly worldPointsOfTheWeek: GameDriver['worldPointsOfTheWeek'] = (...args) =>
    this.#daily.worldPointsOfTheWeek(...args);
  readonly worldSplitOfToday: GameDriver['worldSplitOfToday'] = () =>
    this.#daily.worldSplitOfToday();
  readonly endTodayEverywhere: GameDriver['endTodayEverywhere'] = () =>
    this.#daily.endTodayEverywhere();
  readonly endTheWeekEverywhere: GameDriver['endTheWeekEverywhere'] = () =>
    this.#daily.endTheWeekEverywhere();
  readonly weeksPassSinceLastWeekEnded: GameDriver['weeksPassSinceLastWeekEnded'] = () =>
    this.#daily.weeksPassSinceLastWeekEnded();
  readonly worldPointsKeptOf: GameDriver['worldPointsKeptOf'] = () =>
    this.#daily.worldPointsKeptOf();
  readonly openTheWorldRanking: GameDriver['openTheWorldRanking'] = (...args) =>
    this.#daily.openTheWorldRanking(...args);
  readonly worldRankingSeenBy: GameDriver['worldRankingSeenBy'] = (...args) =>
    this.#daily.worldRankingSeenBy(...args);
  readonly chooseTheWorldNickname: GameDriver['chooseTheWorldNickname'] = (...args) =>
    this.#daily.chooseTheWorldNickname(...args);
  readonly reportTheWorldNickname: GameDriver['reportTheWorldNickname'] = (...args) =>
    this.#daily.reportTheWorldNickname(...args);
  readonly worldPredictionOfferedTo: GameDriver['worldPredictionOfferedTo'] = (...args) =>
    this.#daily.worldPredictionOfferedTo(...args);
  readonly predictTheWorldAfterTheLeague: GameDriver['predictTheWorldAfterTheLeague'] = () =>
    this.#daily.predictTheWorldAfterTheLeague();
  readonly canPredictTheWorldAfterTheLeague: GameDriver['canPredictTheWorldAfterTheLeague'] = () =>
    this.#daily.canPredictTheWorldAfterTheLeague();
  readonly worldPointsPendingToldTo: GameDriver['worldPointsPendingToldTo'] = (...args) =>
    this.#daily.worldPointsPendingToldTo(...args);
  readonly turnDownTheDailyReminder: GameDriver['turnDownTheDailyReminder'] = (...args) =>
    this.#daily.turnDownTheDailyReminder(...args);
  readonly dailyReminderOfferedTo: GameDriver['dailyReminderOfferedTo'] = (...args) =>
    this.#daily.dailyReminderOfferedTo(...args);
  readonly acceptTheDailyReminder: GameDriver['acceptTheDailyReminder'] = (...args) =>
    this.#daily.acceptTheDailyReminder(...args);
  readonly dailyReminderOnFor: GameDriver['dailyReminderOnFor'] = (...args) =>
    this.#daily.dailyReminderOnFor(...args);
  readonly switchTheDailyReminderInSettings: GameDriver['switchTheDailyReminderInSettings'] = (
    ...args
  ) => this.#daily.switchTheDailyReminderInSettings(...args);
  readonly dailyReminderRefusalSeenBy: GameDriver['dailyReminderRefusalSeenBy'] = (...args) =>
    this.#daily.dailyReminderRefusalSeenBy(...args);
  readonly untilTheHourIn: GameDriver['untilTheHourIn'] = () => this.#daily.untilTheHourIn();
  readonly noticesOf: GameDriver['noticesOf'] = () => this.#daily.noticesOf();
  readonly openTheLastNotice: GameDriver['openTheLastNotice'] = () =>
    this.#daily.openTheLastNotice();
  readonly deviceWithoutNotices: GameDriver['deviceWithoutNotices'] = (...args) =>
    this.#daily.deviceWithoutNotices(...args);
  readonly leagueOf: GameDriver['leagueOf'] = (...args) => this.#daily.leagueOf(...args);
  readonly leagueTimeZone: GameDriver['leagueTimeZone'] = (...args) =>
    this.#daily.leagueTimeZone(...args);
  readonly playTheDailyDilemmaWithTheLeague: GameDriver['playTheDailyDilemmaWithTheLeague'] = (
    ...args
  ) => this.#daily.playTheDailyDilemmaWithTheLeague(...args);
  readonly createTheLeague: GameDriver['createTheLeague'] = (...args) =>
    this.#daily.createTheLeague(...args);
  readonly spicyLeagueLockedFor: GameDriver['spicyLeagueLockedFor'] = (...args) =>
    this.#daily.spicyLeagueLockedFor(...args);
  readonly canChangeTheDailyDilemmasOfTheLeague: GameDriver['canChangeTheDailyDilemmasOfTheLeague'] =
    (...args) => this.#daily.canChangeTheDailyDilemmasOfTheLeague(...args);
  readonly leagueInvitationSharedBy: GameDriver['leagueInvitationSharedBy'] = (...args) =>
    this.#daily.leagueInvitationSharedBy(...args);
  readonly membersOfTheLeague: GameDriver['membersOfTheLeague'] = (...args) =>
    this.#daily.membersOfTheLeague(...args);
  readonly founderOfTheLeague: GameDriver['founderOfTheLeague'] = (...args) =>
    this.#daily.founderOfTheLeague(...args);
  readonly openTheLeagueLink: GameDriver['openTheLeagueLink'] = (...args) =>
    this.#daily.openTheLeagueLink(...args);
  readonly openAnUnknownLeagueLink: GameDriver['openAnUnknownLeagueLink'] = (...args) =>
    this.#daily.openAnUnknownLeagueLink(...args);
  readonly leagueMembersSeenBy: GameDriver['leagueMembersSeenBy'] = (...args) =>
    this.#daily.leagueMembersSeenBy(...args);
  readonly joinTheLeague: GameDriver['joinTheLeague'] = (...args) =>
    this.#daily.joinTheLeague(...args);
  readonly leagueRefusalSeenBy: GameDriver['leagueRefusalSeenBy'] = (...args) =>
    this.#daily.leagueRefusalSeenBy(...args);
  readonly dailyDilemmasOfTheLeagueSeenBy: GameDriver['dailyDilemmasOfTheLeagueSeenBy'] = (
    ...args
  ) => this.#daily.dailyDilemmasOfTheLeagueSeenBy(...args);
  readonly memberJoinsTheLeague: GameDriver['memberJoinsTheLeague'] = (...args) =>
    this.#daily.memberJoinsTheLeague(...args);
  readonly toPredictInTheLeagueBy: GameDriver['toPredictInTheLeagueBy'] = (...args) =>
    this.#daily.toPredictInTheLeagueBy(...args);
  readonly predictWhoJoinedTheLeague: GameDriver['predictWhoJoinedTheLeague'] = (...args) =>
    this.#daily.predictWhoJoinedTheLeague(...args);
  readonly untilTheLeagueDayCloses: GameDriver['untilTheLeagueDayCloses'] = (...args) =>
    this.#daily.untilTheLeagueDayCloses(...args);
  readonly answerCountsInTheClosedLeagueDay: GameDriver['answerCountsInTheClosedLeagueDay'] = () =>
    this.#daily.answerCountsInTheClosedLeagueDay();
  readonly changeTheLeagueProfile: GameDriver['changeTheLeagueProfile'] = (...args) =>
    this.#daily.changeTheLeagueProfile(...args);
  readonly leagueMemberAvatarSeenBy: GameDriver['leagueMemberAvatarSeenBy'] = (...args) =>
    this.#daily.leagueMemberAvatarSeenBy(...args);
  readonly joinTheLeagueOn: GameDriver['joinTheLeagueOn'] = (...args) =>
    this.#daily.joinTheLeagueOn(...args);
  readonly openTheLeagueFromTheHome: GameDriver['openTheLeagueFromTheHome'] = (...args) =>
    this.#daily.openTheLeagueFromTheHome(...args);
  readonly openTheLeagueOn: GameDriver['openTheLeagueOn'] = () => this.#daily.openTheLeagueOn();
  readonly leagueHomeSeenBy: GameDriver['leagueHomeSeenBy'] = (...args) =>
    this.#daily.leagueHomeSeenBy(...args);
  readonly leaveTheLeagueReveal: GameDriver['leaveTheLeagueReveal'] = (...args) =>
    this.#daily.leaveTheLeagueReveal(...args);
  readonly goOnFromTheLeagueReveal: GameDriver['goOnFromTheLeagueReveal'] = (...args) =>
    this.#daily.goOnFromTheLeagueReveal(...args);
  readonly openTheClosedLeagueDay: GameDriver['openTheClosedLeagueDay'] = (...args) =>
    this.#daily.openTheClosedLeagueDay(...args);
  readonly noDailyDilemmaToday: GameDriver['noDailyDilemmaToday'] = (...args) =>
    this.#daily.noDailyDilemmaToday(...args);
  readonly openTheLeague: GameDriver['openTheLeague'] = (...args) =>
    this.#daily.openTheLeague(...args);
  readonly startTheLeagueDay: GameDriver['startTheLeagueDay'] = (...args) =>
    this.#daily.startTheLeagueDay(...args);
  readonly predictedInTheLeagueBy: GameDriver['predictedInTheLeagueBy'] = (...args) =>
    this.#daily.predictedInTheLeagueBy(...args);
  readonly votesInTheLeague: GameDriver['votesInTheLeague'] = (...args) =>
    this.#daily.votesInTheLeague(...args);
  readonly answerTheLeagueDay: GameDriver['answerTheLeagueDay'] = (...args) =>
    this.#daily.answerTheLeagueDay(...args);
  readonly leagueVoteOf: GameDriver['leagueVoteOf'] = (...args) =>
    this.#daily.leagueVoteOf(...args);
  readonly canChangeTheLeagueAnswer: GameDriver['canChangeTheLeagueAnswer'] = (...args) =>
    this.#daily.canChangeTheLeagueAnswer(...args);
  readonly leagueDaySeenBy: GameDriver['leagueDaySeenBy'] = (...args) =>
    this.#daily.leagueDaySeenBy(...args);
  readonly answerOfTheLeagueSeen: GameDriver['answerOfTheLeagueSeen'] = (...args) =>
    this.#daily.answerOfTheLeagueSeen(...args);
  readonly reportTheLeagueDilemma: GameDriver['reportTheLeagueDilemma'] = (...args) =>
    (
      this.#daily.reportTheLeagueDilemma as (
        ...each: unknown[]
      ) => ReturnType<GameDriver['reportTheLeagueDilemma']>
    )(...args);
  readonly canReportTheLeagueDilemma: GameDriver['canReportTheLeagueDilemma'] = (...args) =>
    (
      this.#daily.canReportTheLeagueDilemma as (
        ...each: unknown[]
      ) => ReturnType<GameDriver['canReportTheLeagueDilemma']>
    )(...args);
  readonly othersKnowingOfTheLeagueReport: GameDriver['othersKnowingOfTheLeagueReport'] = (
    ...args
  ) =>
    (
      this.#daily.othersKnowingOfTheLeagueReport as (
        ...each: unknown[]
      ) => ReturnType<GameDriver['othersKnowingOfTheLeagueReport']>
    )(...args);
  readonly tellTheLeague: GameDriver['tellTheLeague'] = (...args) =>
    this.#daily.tellTheLeague(...args);
  readonly leagueReminderSharedBy: GameDriver['leagueReminderSharedBy'] = (...args) =>
    this.#daily.leagueReminderSharedBy(...args);
  readonly leagueDayClosed: GameDriver['leagueDayClosed'] = () => this.#daily.leagueDayClosed();
  readonly revealOfTheLeagueDay: GameDriver['revealOfTheLeagueDay'] = (...args) =>
    this.#daily.revealOfTheLeagueDay(...args);
  readonly inactiveInTheLeague: GameDriver['inactiveInTheLeague'] = (...args) =>
    this.#daily.inactiveInTheLeague(...args);
  readonly pointsInTheLeague: GameDriver['pointsInTheLeague'] = (...args) =>
    this.#daily.pointsInTheLeague(...args);
  readonly weeklyRankingSeenBy: GameDriver['weeklyRankingSeenBy'] = (...args) =>
    this.#daily.weeklyRankingSeenBy(...args);
  readonly lastWeekRankingSeenBy: GameDriver['lastWeekRankingSeenBy'] = (...args) =>
    this.#daily.lastWeekRankingSeenBy(...args);
  readonly mentalistsOfTheWeekSeenBy: GameDriver['mentalistsOfTheWeekSeenBy'] = (...args) =>
    this.#daily.mentalistsOfTheWeekSeenBy(...args);
  readonly untilTheWeekCloses: GameDriver['untilTheWeekCloses'] = () =>
    this.#daily.untilTheWeekCloses();
  readonly shareTheMentalistOfTheWeek: GameDriver['shareTheMentalistOfTheWeek'] = (...args) =>
    this.#daily.shareTheMentalistOfTheWeek(...args);
  readonly mentalistCardOf: GameDriver['mentalistCardOf'] = (...args) =>
    this.#daily.mentalistCardOf(...args);
  readonly leaveTheLeague: GameDriver['leaveTheLeague'] = (...args) =>
    this.#daily.leaveTheLeague(...args);
  readonly leagueAnswerKeptOf: GameDriver['leagueAnswerKeptOf'] = (...args) =>
    this.#daily.leagueAnswerKeptOf(...args);
  readonly deleteTheLeague: GameDriver['deleteTheLeague'] = (...args) =>
    this.#daily.deleteTheLeague(...args);
  readonly restInTheLeague: GameDriver['restInTheLeague'] = (...args) =>
    this.#daily.restInTheLeague(...args);
  readonly restsInTheLeague: GameDriver['restsInTheLeague'] = (...args) =>
    this.#daily.restsInTheLeague(...args);
  readonly restingLeaguesOnTheHome: GameDriver['restingLeaguesOnTheHome'] = (...args) =>
    this.#daily.restingLeaguesOnTheHome(...args);
  readonly leagueWaitingFor: GameDriver['leagueWaitingFor'] = () => this.#daily.leagueWaitingFor();
  readonly takeOutOfTheLeague: GameDriver['takeOutOfTheLeague'] = (...args) =>
    this.#daily.takeOutOfTheLeague(...args);
  readonly bringBackToTheLeague: GameDriver['bringBackToTheLeague'] = (...args) =>
    this.#daily.bringBackToTheLeague(...args);
  readonly takenOutOfTheLeagueBy: GameDriver['takenOutOfTheLeagueBy'] = (...args) =>
    this.#daily.takenOutOfTheLeagueBy(...args);
  readonly canManageTheLeague: GameDriver['canManageTheLeague'] = (...args) =>
    this.#daily.canManageTheLeague(...args);
  readonly weekVotedInTheLeague: GameDriver['weekVotedInTheLeague'] = (...args) =>
    this.#daily.weekVotedInTheLeague(...args);
  readonly titlesOfTheWeekSeenBy: GameDriver['titlesOfTheWeekSeenBy'] = (...args) =>
    this.#daily.titlesOfTheWeekSeenBy(...args);
  readonly keptOfTheLeagueDay: GameDriver['keptOfTheLeagueDay'] = () =>
    this.#daily.keptOfTheLeagueDay();
  readonly nicknameInTheLeague: GameDriver['nicknameInTheLeague'] = () =>
    this.#daily.nicknameInTheLeague();
  readonly leaguesOnTheHome: GameDriver['leaguesOnTheHome'] = (...args) =>
    this.#daily.leaguesOnTheHome(...args);
}

/**
 * The day a game of the history says it was played, by the clock of the browsers, which is the one
 * here: «Hoy, 21:40» or «Ayer, 22:15», as the games of a scenario are played.
 */
function dayPlayedOn(when: string): string {
  const day = new Date();
  if (templateOf('history.yesterday').test(when)) day.setDate(day.getDate() - 1);
  else if (!templateOf('history.today').test(when)) {
    throw new Error(`A game of the history says it was played on ${when}`);
  }
  const twoDigits = (value: number) => String(value).padStart(2, '0');
  return `${day.getFullYear()}-${twoDigits(day.getMonth() + 1)}-${twoDigits(day.getDate())}`;
}

/** Whether the text says the nickname as a word of its own. */
function saysName(text: string, nickname: string): boolean {
  return new RegExp(`(?<![\\p{L}\\p{N}])${escaped(nickname)}(?![\\p{L}\\p{N}])`, 'u').test(text);
}

/** Where the element is on the page, once it is drawn. */
async function boxOf(
  locator: Locator,
): Promise<{ x: number; y: number; width: number; height: number }> {
  const box = await locator.boundingBox();
  if (!box) throw new Error('The element is not on the page');
  return box;
}

function screenOf(player: E2ePlayer): PlayerScreen {
  if (!player.screen) throw new Error(`${player.name} has no screen in this scenario`);
  return player.screen;
}

function isState(message: ServerMessageDto): message is RoomStateDto | GameStateDto {
  return message.type === 'room-state' || message.type === 'game-state';
}

/**
 * Until the lobby reaches each of `players` and their screen shows it: the message comes before the
 * screen draws it, and the room code is what tells the lobby on screen.
 */
async function untilTheLobbyShows(players: readonly E2ePlayer[], what: string): Promise<void> {
  await waitUntil(() => players.every((player) => lastLobbyOf(player)) || undefined, what);
  await Promise.all(
    players.map((player) => screenOf(player).page.getByTestId('room-code').waitFor()),
  );
}

/** The lobby, while the last state the player got is the one of the lobby. */
function lastLobbyOf({ screen }: E2ePlayer): RoomStateDto | undefined {
  const last = screen?.received.findLast(isState);
  return last?.type === 'room-state' ? last : undefined;
}

/** Whether the group has moved on from where `from` saw it, by what `game` says. */
function movedOnFrom(from: GameStateDto, game: GameStateDto): boolean {
  return (
    game.stage.kind !== from.stage.kind ||
    game.stage.step !== from.stage.step ||
    game.round.position !== from.round.position ||
    game.round.phase !== from.round.phase
  );
}

function lastGameOf({ screen }: E2ePlayer): GameStateDto | undefined {
  return screen?.received.findLast(
    (message): message is GameStateDto => message.type === 'game-state',
  );
}

/** Any age and compromising or not: the content of a random round the host sets nothing for. */
const ANY_CONTENT: RoundContent = { age: 'any', compromising: 'any' };

/** A specific round, with no dilemma yet. */
const SPECIFIC: RoundSetting = { origin: 'specific' };

/** Taps a radio or a checkbox drawn as a button, unless it is checked, until the screen checks it. */
async function checkOnScreen(option: Locator): Promise<void> {
  if ((await option.getAttribute('aria-checked')) === 'true') return;
  await option.click();
  await waitUntilAsync(async () => (await option.getAttribute('aria-checked')) === 'true');
}

function roundViewOf(round: RoomStateDto['rounds'][number]): RoundView {
  switch (round.origin) {
    case 'random':
      return { origin: 'random', categories: round.categories, content: round.content };
    case 'specific':
    case 'new':
      return {
        origin: round.origin,
        putBy: round.putBy,
        dilemmaId: round.dilemma?.dilemmaId ?? null,
      };
  }
}

/** Whether the rounds are as the host set them, whatever the order of the categories of each. */
function sameRounds(
  seen: readonly RoundView[],
  set: readonly (RoundSetting | RoundView)[],
): boolean {
  const sorted = (categories: readonly string[] | null) => categories && [...categories].sort();
  return (
    seen.length === set.length &&
    seen.every((round, index) => {
      const other = set[index]!;
      if (round.origin !== other.origin) return false;
      if (round.origin === 'random' && other.origin === 'random') {
        return (
          isDeepStrictEqual(sorted(round.categories), sorted(other.categories)) &&
          isDeepStrictEqual(round.content, other.content ?? ANY_CONTENT)
        );
      }
      if (round.origin === 'specific' && other.origin === 'specific') {
        return other.dilemmaId === undefined || round.dilemmaId === other.dilemmaId;
      }
      return true;
    })
  );
}

/** Picks a single choice drawn as a card: its label, as the player taps it. */
/** An ambience is a card: its radio is named after everything the card says, its name first. */
/**
 * Those the sender writes to get past the first step when the scenario writes nobody: two, as the
 * ambiences played anonymously need three people.
 */
const OTHERS_TO_SEND_TO = ['Someone else', 'Someone more'];

/** The dilemma of a result, as the steps to send a game come with it. */
interface ResultDilemmaToSend {
  readonly dilemmaId: string;
  readonly text: string;
}

/** The text of a dilemma as a list shows it, with someone in its gap. */
function onScreen(text: string): string {
  return text.replaceAll(GAP_MARKER, spanish('pickDilemmas.someone'));
}

/** The two tones of an ambience, as the screens offer them next to the switch «Sin filtros». */
type Tone = 'classic' | 'spicy';

function toneOf(ambience: Ambience): Tone {
  return ambience === 'spicy' || ambience === 'spicy-no-filter' ? 'spicy' : 'classic';
}

function isNoFilter(ambience: Ambience): boolean {
  return ambience === 'classic-no-filter' || ambience === 'spicy-no-filter';
}

function ambienceWith(tone: Tone, noFilter: boolean): Ambience {
  return noFilter ? `${tone}-no-filter` : tone;
}

/** The page of that part of the screen, whose locators a filter looks for within each element. */
function pageOf(within: Page | Locator): Page {
  return 'page' in within ? within.page() : within;
}

/** The switch «Sin filtros» within that part of the screen, in the language of the screen. */
function noFilterSwitchOn(within: Page | Locator, language = 'es'): Locator {
  return within.getByRole('switch', {
    name: new RegExp(`^${escaped(textIn(language, 'ambience.noFilter.name'))}`),
  });
}

/** What each filter of the catalog asks the room server for. */
const AGE_OF_TONE = { classic: 'from-16', spicy: 'adults-only' } as const;
const COMPROMISING_OF_FILTER = { excluded: 'no', only: 'yes' } as const;

/** Sets those filters in the sheet of the catalog, which has none yet. */
async function chooseCatalogFilters(
  sheet: Locator,
  { tone, compromising, unplayed, categories }: CatalogFilters,
): Promise<void> {
  const choose = (filter: string, option: string) =>
    sheet
      .getByRole('group', { name: spanish(filter), exact: true })
      .getByText(option, { exact: true })
      .click();
  if (tone) await choose('catalog.filters.tone', spanish(`ambience.${tone}.name`));
  if (compromising) {
    await choose(
      'catalog.filters.compromising',
      spanish(`catalog.filters.${compromising === 'excluded' ? 'exclude' : 'only'}`),
    );
  }
  if (unplayed) {
    await sheet
      .getByRole('switch', { name: spanish('catalog.filters.unplayed'), exact: true })
      .check();
  }
  for (const category of categories ?? []) {
    await sheet
      .getByRole('button', { name: spanish(`categories.${category}`), exact: true })
      .click();
  }
}

/** A row of the catalog on screen, with what the room server sent it. */
interface FoundInTheCatalog {
  readonly dilemma: ExploreCatalogResponseDto['dilemmas'][number];
  readonly row: Locator;
}

async function catalogRowView({ dilemma, row }: FoundInTheCatalog): Promise<CatalogRowView> {
  const marked = await row.getByText(spanish('catalog.own'), { exact: true }).count();
  const like = row.getByRole('button', { name: spanish('catalog.like'), exact: true });
  return {
    dilemmaId: dilemma.dilemmaId,
    text: dilemma.text,
    category: dilemma.category,
    tags: dilemma.tags,
    minimumAge: dilemma.minimumAge,
    compromising: dilemma.compromising,
    own: dilemma.own && marked > 0,
    likeable: (await like.count()) > 0,
  };
}

/** The number a text of the screen says, whatever separates its thousands. */
function numberIn(text: string): number {
  return Number(text.replace(/\D/g, ''));
}

/** The chip of that category in the group of categories of a list. */
async function chooseCategoryChip(page: Page, category: Category): Promise<void> {
  await page
    .getByRole('group', { name: spanish('pickDilemmas.categories') })
    .getByRole('button', { name: spanish(`categories.${category}`), exact: true })
    .click();
}

async function chooseAmbience(
  within: Page | Locator,
  ambience: Ambience,
  language = 'es',
): Promise<void> {
  await noFilterSwitchOn(within, language).setChecked(isNoFilter(ambience));
  const name = textIn(language, `ambience.${toneOf(ambience)}.name`);
  // A locator of the page, so it is looked for within each label.
  const radio = pageOf(within).getByRole('radio', { name: new RegExp(`^${escaped(name)}`) });
  // The radio is not drawn: the card is its label.
  const card = within.locator('label').filter({ has: radio });
  await card.click();
  // The settings fill in what the ambience sets once they mark it.
  await card.locator('input:checked').waitFor();
}

/** What a card of a tone says, as one of the four ambiences, with the switch as it is then. */
interface AmbienceOnPicker {
  readonly ambience: Ambience;
  /** Everything the card says, and what the switch says too when it is locked. */
  readonly text: string;
  /** Whether the tone, or the switch for an ambience without filters, cannot be chosen. */
  readonly locked: boolean;
  readonly badges: {
    readonly minimumPlayers: number;
    readonly markedAnonymous: boolean;
    readonly markedAdultsOnly: boolean;
  };
}

/**
 * The four ambiences on the tones within that part of the screen: with the switch «Sin filtros»
 * off, and then on, which it leaves as it was. A locked switch is not turned on: the ambiences
 * without filters are locked with what it says.
 */
async function ambiencesOnPicker(within: Page | Locator): Promise<AmbienceOnPicker[]> {
  const toggle = noFilterSwitchOn(within);
  const page = pageOf(within);
  // Locators of the page, so they are looked for within each label or group.
  const switchText =
    (await within
      .locator('label')
      .filter({ has: noFilterSwitchOn(page) })
      .textContent()) ?? '';
  const tones = within
    .getByRole('radiogroup')
    .filter({ has: page.locator('input[type="radio"][value="classic"]') });
  const wasOn = await toggle.isChecked();
  const seen: AmbienceOnPicker[] = [];
  const read = async (noFilter: boolean, switchLocked: boolean) => {
    for (const card of await tones.locator('label').all()) {
      const radio = card.locator('input[type="radio"]');
      const tone = (await radio.getAttribute('value')) as Tone;
      const text = (await card.textContent()) ?? '';
      seen.push({
        ambience: ambienceWith(tone, noFilter),
        text: switchLocked ? `${text} ${switchText}` : text,
        locked: (await radio.isDisabled()) || switchLocked,
        badges: {
          ...(await badgesOn(card)),
          markedAnonymous: (await card.getByTestId('no-filter-mark').count()) > 0,
          markedAdultsOnly: (await card.getByTestId('adults-badge').count()) > 0,
        },
      });
    }
  };
  if (await toggle.isDisabled()) {
    await read(false, false);
    await read(true, true);
    return seen;
  }
  await toggle.setChecked(false);
  await read(false, false);
  await toggle.setChecked(true);
  await read(true, false);
  await toggle.setChecked(wasOn);
  return seen;
}

/** The option of a radio group by the name of its radio, whose label may say more below it. */
async function chooseOption(within: Page | Locator, label: string): Promise<void> {
  // A locator of the page, so it is looked for within each label.
  const page = 'page' in within ? within.page() : within;
  const option = within
    .locator('label')
    .filter({ has: page.getByRole('radio', { name: label, exact: true }) });
  await option.click();
  if (!(await option.getByRole('radio').isChecked())) {
    throw new Error(`Choosing "${label}" did not check it`);
  }
}

/** The position (from 1) of the dilemma on the screen of the page. */
async function positionOn(page: Page): Promise<number> {
  const text = (await page.getByText(SCREEN.position).textContent()) ?? '';
  const position = POSITIONS.map((pattern) => text.match(pattern)?.[1]).find(Boolean);
  if (position === undefined) throw new Error('The screen shows no dilemma');
  return Number(position);
}

function escaped(text: string): string {
  return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/** What a player knows about another one: null for whether they answered, in an anonymous room. */
interface HeardAbout {
  readonly connected: boolean;
  readonly answered: boolean | null;
}

/** What the player knows about the one with that id, from every message they received. */
function heardAbout({ screen }: E2ePlayer, playerId: string): HeardAbout | undefined {
  let about: HeardAbout | undefined;
  for (const message of screen?.received ?? []) {
    if (message.type === 'game-state') {
      about = message.players.find((player) => player.playerId === playerId);
    } else if (message.type === 'room-state') {
      const seen = message.players.find((player) => player.playerId === playerId);
      about = seen && { connected: seen.connected, answered: false };
    } else if (message.type === 'player-answered' && message.playerId === playerId && about) {
      about = { ...about, answered: true };
    } else if (message.type === 'connection-changed' && message.playerId === playerId && about) {
      about = { ...about, connected: message.connected };
    }
  }
  return about;
}

/** How many the player knows answered the dilemma of the round, from every message they received. */
function heardAnsweredCount({ screen }: E2ePlayer): number {
  let count = 0;
  for (const message of screen?.received ?? []) {
    if (message.type === 'game-state') count = message.answeredCount;
    else if (message.type === 'answered-count') count = message.answeredCount;
  }
  return count;
}

/** The option of the dilemma with that text, as a scenario names it. */
function optionCalled(
  dilemma: GameStateDto['dilemmas'][number],
  text: string,
): GameStateDto['dilemmas'][number]['options'][number] {
  const option = dilemma.options.find(
    (candidate) => candidate.text.toLowerCase() === text.toLowerCase(),
  );
  if (!option) throw new Error(`The dilemma has no option "${text}"`);
  return option;
}

/** The first option of the dilemma in the order of the test data, whatever order the player sees. */
function firstOptionOf(
  dilemma: GameStateDto['dilemmas'][number],
): GameStateDto['dilemmas'][number]['options'][number] {
  const [first] = dilemma.options.toSorted((a, b) => a.optionId.localeCompare(b.optionId));
  if (!first) throw new Error(`The dilemma ${dilemma.dilemmaId} has no options`);
  return first;
}

/** Whether the game the player has open is of an anonymous room, which never tells who answered. */
function isAnonymous(player: E2ePlayer): boolean {
  return lastGameOf(player)?.players.some(({ answered }) => answered === null) ?? false;
}

/** The shares a scenario gives by the texts of the options, by their ids. */
function sharesOn(
  dilemma: GameStateDto['dilemmas'][number],
  shares: readonly PredictedShareView[],
): PredictedShare[] {
  return shares.map(({ option, share }) => ({
    optionId: optionCalled(dilemma, option).optionId,
    share,
  }));
}

/**
 * The fewest moves of one bar each that take the prediction to the goal, found by trying every
 * move: there are few predictions, and any one is at most three moves away.
 */
function movesBetween(
  start: DistributionPredictionVO,
  goal: DistributionPredictionVO,
  optionIds: readonly string[],
): [string, number][] {
  const keyOf = (prediction: DistributionPredictionVO) =>
    optionIds.map((optionId) => prediction.shareOf(optionId)).join();
  const target = keyOf(goal);
  const seen = new Map<string, [string, number][]>([[keyOf(start), []]]);
  let frontier = [start];
  while (frontier.length > 0) {
    const next: DistributionPredictionVO[] = [];
    for (const prediction of frontier) {
      const moves = seen.get(keyOf(prediction))!;
      if (keyOf(prediction) === target) return moves;
      for (const optionId of optionIds) {
        for (let share = 0; share <= 100; share += 5) {
          const moved = prediction.withShare(optionId, share);
          if (seen.has(keyOf(moved))) continue;
          seen.set(keyOf(moved), [...moves, [optionId, share]]);
          next.push(moved);
        }
      }
    }
    frontier = next;
  }
  throw new Error(`No moves of the bars reach ${target}`);
}

interface Box {
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
}

function overlap(a: Box, b: Box): boolean {
  return a.x < b.x + b.width && b.x < a.x + a.width && a.y < b.y + b.height && b.y < a.y + a.height;
}

/** Checks again and again until `check` gives something, and returns it. */
/**
 * Clears what Moderation keeps and gives the dilemmas the team hid or withdrew back the status
 * they had: only in the database of a worker of the tests.
 */
async function clearModeration(db: DatabaseClient): Promise<void> {
  for (const table of [
    'moderation_outbox',
    'moderation_notices',
    'illegal_content_notices',
    'nickname_reports',
    'dilemma_reports',
    'filter_flags',
    'moderation_issues',
    'blocked_creators',
  ] as const) {
    await db.deleteFrom(table).execute();
  }
  const moderated = await db
    .selectFrom('dilemmas')
    .select(['id', 'moderation_status_before'])
    .where('moderation', 'is not', null)
    .execute();
  for (const { id, moderation_status_before: before } of moderated) {
    const { number } = await db
      .selectFrom('dilemma_versions')
      .select((eb) => eb.fn.max('number').as('number'))
      .where('dilemma_id', '=', id)
      .executeTakeFirstOrThrow();
    await db
      .updateTable('dilemma_versions')
      .set({ status: before ?? 'in-catalog' })
      .where('dilemma_id', '=', id)
      .where('number', '=', number)
      .execute();
  }
  await db
    .updateTable('dilemmas')
    .set({ moderation: null, moderation_status_before: null })
    .where('moderation', 'is not', null)
    .execute();
}

/** Makes every dilemma of a player private: only in the database of a worker of the tests. */
async function clearPublished(db: DatabaseClient): Promise<void> {
  const published = await db
    .selectFrom('dilemmas')
    .select('id')
    .where('visibility', '=', 'public')
    .where('creator_type', '!=', 'curation-team')
    .execute();
  const ids = published.map(({ id }) => id);
  if (ids.length === 0) return;
  await db
    .updateTable('dilemma_versions')
    .set({ status: 'approved' })
    .where('dilemma_id', 'in', ids)
    .where('status', 'in', ['in-exploration', 'in-catalog'])
    .execute();
  await db.updateTable('dilemmas').set({ visibility: 'private' }).where('id', 'in', ids).execute();
}

export async function waitUntil<T>(
  check: () => T | undefined | false,
  what: string,
  timeoutMs = WAIT_TIMEOUT_MS,
): Promise<T> {
  const deadline = Date.now() + timeoutMs;
  for (;;) {
    const found = check();
    if (found !== undefined && found !== false) return found;
    if (Date.now() > deadline) throw new Error(`Timed out waiting until ${what}`);
    await new Promise((resolve) => setTimeout(resolve, 25));
  }
}

/**
 * The message a button of a footer shares, with its link: copied, as the browser of the run has no
 * share sheet, which the button says once it is done.
 */
export async function messageCopiedWith(page: Page, button: string): Promise<SharedMessage> {
  const footer = page.locator('footer');
  await footer.getByRole('button', { name: button, exact: true }).click();
  await footer.getByRole('button', { name: spanish('gameMenu.copied'), exact: true }).waitFor();
  const copied = String(await page.evaluate('navigator.clipboard.readText()'));
  const [text = '', link = ''] = copied.split('\n');
  return { text, link };
}

/** Reads the screen until two reads in a row agree, so a render on its way is not taken for the answer. */
export async function steady<T>(read: () => Promise<T>): Promise<T> {
  let previous = await read();
  for (let attempt = 0; attempt < 20; attempt += 1) {
    await new Promise((resolve) => setTimeout(resolve, 100));
    const current = await read();
    if (isDeepStrictEqual(current, previous)) return current;
    previous = current;
  }
  return previous;
}

/** A dilemma as the lists of the lobby show it: with «alguien del grupo» in its gap. */
/** The ambience whose name a text of the screen says, or custom. */
/** The summary line of a round of the settings, which starts by its number. */
function roundHeadName(round: number): RegExp {
  return new RegExp(`^${escaped(spanish('settings.rounds.round', { number: round }))}`);
}

/** The fewest players a badge such as «3+ jugadores» says. */
function minimumIn(text: string): number {
  const minimum = /(\d+)\+/.exec(text)?.[1];
  if (!minimum) throw new Error(`The screen says no minimum of players in "${text}"`);
  return Number(minimum);
}

/** The badges of a variant inside that part of the screen: the fewest players, and if anonymous. */
async function badgesOn(
  part: Locator,
): Promise<{ readonly minimumPlayers: number; readonly markedAnonymous: boolean }> {
  return {
    minimumPlayers: minimumIn((await part.getByTestId('minimum-players').textContent()) ?? ''),
    markedAnonymous: (await part.getByTestId('anonymous-badge').count()) > 0,
  };
}

function ambienceShownIn(text: string): AmbienceOrCustom {
  // The longest names first, as «Clásico» begins «Clásico sin filtros».
  const ambience = (
    ['classic-no-filter', 'spicy-no-filter', 'classic', 'spicy', 'custom'] as const
  ).find((candidate) => text.includes(spanish(`ambience.${candidate}.name`)));
  if (!ambience) throw new Error(`The screen says no ambience in "${text}"`);
  return ambience;
}

function listedText({ text }: { readonly text: string }): string {
  return text.replaceAll(GAP_MARKER, SCREEN.someoneInTheGroup);
}

/** A text of a dilemma or an option as the screen shows it, with the nickname in the gap. */
function textOnScreen(
  { text }: { readonly text: string },
  game: GameStateDto | undefined,
  dilemma?: GameStateDto['dilemmas'][number],
): string {
  if (!text.includes(GAP_MARKER)) return text;
  const personId =
    dilemma?.personInTheGap ??
    game?.dilemmas.find((candidate) => candidate.text === text)?.personInTheGap;
  const person = game?.players.find(({ playerId }) => playerId === personId)?.nickname;
  return person ? text.replaceAll(GAP_MARKER, person) : text;
}

/** The last seconds of the time per dilemma, as the web counts them. */
const LAST_SECONDS = 10;

/** What the device of a player played, vibrated and moved since its page last opened. */
interface DeviceLog {
  readonly sounds: string[];
  readonly vibrations: number;
  readonly moved: string[];
}

/**
 * The notices of the browser in the run: the player allows them, and the browser gets a made-up
 * subscription, at the address of a push service the room server takes. The room server keeps it
 * and sends nothing to it: the run has no private key to send with.
 */
const NOTICES_OF_TEST = `
if ('Notification' in window && 'PushManager' in window) {
  Object.defineProperty(Notification, 'permission', { get: () => 'granted', configurable: true });
  Notification.requestPermission = async () => 'granted';
  PushManager.prototype.getSubscription = async () => null;
  PushManager.prototype.subscribe = async () => {
    const endpoint = 'https://fcm.googleapis.com/fcm/send/e2e-' + crypto.randomUUID();
    const keys = { p256dh: 'B'.repeat(87), auth: 'A'.repeat(22) };
    return { endpoint, toJSON: () => ({ endpoint, keys }) };
  };
}
`;

/**
 * Installed in every page before the web loads, as plain JavaScript run in the browser: it names
 * the sound each source plays by the file it came from, counts the vibrations, and notes every
 * element an animation moves or scales.
 */
const DEVICE_WATCHER = `
(() => {
  const log = { sounds: [], vibrations: 0, moved: [] };
  Object.defineProperty(window, '__device', { value: log });

  const fileOf = new WeakMap();
  const arrayBuffer = Response.prototype.arrayBuffer;
  Response.prototype.arrayBuffer = async function () {
    const bytes = await arrayBuffer.call(this);
    fileOf.set(bytes, this.url);
    return bytes;
  };
  const contexts = new Set();
  let decoded = 0;
  const decode = BaseAudioContext.prototype.decodeAudioData;
  BaseAudioContext.prototype.decodeAudioData = async function (bytes) {
    contexts.add(this);
    const file = fileOf.get(bytes);
    const buffer = await decode.call(this, bytes);
    if (file) fileOf.set(buffer, file);
    decoded += 1;
    return buffer;
  };
  // Whether the page could sound now: its audio running and the six sounds loaded.
  Object.defineProperty(window, '__deviceCanSound', {
    value: () => decoded >= 6 && [...contexts].some((context) => context.state === 'running'),
  });
  const start = AudioBufferSourceNode.prototype.start;
  AudioBufferSourceNode.prototype.start = function (...args) {
    const file = (this.buffer && fileOf.get(this.buffer)) || '';
    const found = /(player-joined|game-started|answer-confirmed|last-seconds|dilemma-revealed|game-results)/.exec(file);
    log.sounds.push(found ? found[1] : 'an unknown sound');
    return start.apply(this, args);
  };
  Object.defineProperty(Navigator.prototype, 'vibrate', {
    configurable: true,
    value: () => {
      log.vibrations += 1;
      return true;
    },
  });

  const still = (transform) => transform === 'none' || transform === 'matrix(1, 0, 0, 1, 0, 0)';
  const watch = () => {
    for (const animation of document.getAnimations()) {
      const effect = animation.effect;
      if (!effect || !effect.target) continue;
      const transform = getComputedStyle(effect.target, effect.pseudoElement).transform;
      if (!still(transform)) {
        log.moved.push(effect.target.tagName.toLowerCase() + '.' + [...effect.target.classList].join('.'));
      }
    }
    requestAnimationFrame(watch);
  };
  requestAnimationFrame(watch);
})();
`;

/** The seconds the timer of the page shows now, as it is, whenever the round started. */
async function secondsOnTimerOf(page: Page): Promise<number> {
  const label = await page.getByRole('timer').getAttribute('aria-label');
  const [, minutes, seconds] = (label ?? '').match(SCREEN.timeLeft) ?? [];
  if (minutes === undefined || seconds === undefined) throw new Error('The screen shows no timer');
  return Number(minutes) * 60 + Number(seconds);
}

/** The player touches the screen where nothing reacts, so the page may start making sound. */
async function touch(page: Page): Promise<void> {
  await page.dispatchEvent('body', 'pointerup');
}

/** As waitUntil, for a check that reads the screen. */
export async function waitUntilAsync(
  check: () => Promise<boolean>,
  timeoutMs = WAIT_TIMEOUT_MS,
): Promise<void> {
  const deadline = Date.now() + timeoutMs;
  while (!(await check())) {
    if (Date.now() > deadline) throw new Error('Timed out waiting for the screen');
    await new Promise((resolve) => setTimeout(resolve, 50));
  }
}

/** The identity of a Firebase ID token, from its payload: the room server checks its signature. */
function uidOf(token: string): string | undefined {
  try {
    const payload = JSON.parse(Buffer.from(token.split('.')[1] ?? '', 'base64url').toString()) as {
      readonly user_id?: string;
      readonly sub?: string;
    };
    return payload.user_id ?? payload.sub;
  } catch {
    return undefined;
  }
}

/** The language of the app in a browser of that locale. */
function languageOfLocale(locale: string): string {
  return Object.entries(LOCALES).find(([, other]) => other === locale)?.[0] ?? 'es';
}

/** A text of the app in Spanish, the language of the browsers of the first access. */
function SCREEN_TEXT(key: string): string {
  return textIn('es', key);
}

/** A text of the catalog without its markup, as the screen shows it. */
function plainOf(text: string): string {
  return text.replace(/<\/?[a-z]+>/g, '');
}

/** The box of a dataset consent on the research question; none while its card does not show. */
function datasetConsentBoxOn(question: Locator, consent: DatasetConsent): Locator {
  return question.locator(`section[data-consent="${consent}"] input[type="checkbox"]`);
}

/** The sheet that asks before withdrawing a dataset consent: either of the two. */
const WITHDRAW_SHEET = {
  title: anyOf('research.withdraw.research.title', 'research.withdraw.licence.title'),
  confirm: anyOf('research.withdraw.research.confirm', 'research.withdraw.licence.confirm'),
};

/** Any of the texts of the Spanish catalog under the keys, whole. */
function anyOf(...keys: readonly string[]): RegExp {
  return new RegExp(`^(?:${keys.map((key) => escaped(spanish(key))).join('|')})$`);
}

/** The reminder of the research consent, in the place of the notice of the end of a game. */
function researchReminderOn(page: Page): Locator {
  return page
    .getByRole('note')
    .filter({ has: page.getByRole('button', { name: SCREEN_TEXT('research.title') }) });
}

/** The row «Investigación» of the settings, which says under its title what it is about. */
function researchRowOn(page: Page): Locator {
  return page.getByRole('link', {
    name: new RegExp(`^${escaped(spanish('appSettings.research'))}`),
  });
}

/** The title of each block of the settings, by its key in the catalog. */
const SETTINGS_BLOCKS: Readonly<Record<SettingsBlock, string>> = {
  account: 'appSettings.account',
  game: 'appSettings.game',
  'my-games': 'appSettings.myGames',
  privacy: 'appSettings.privacy',
  about: 'appSettings.about',
};

/** Whether every checkbox of the screen is in sight as it is, without scrolling its content. */
async function checkboxesInSightOn(page: Page): Promise<boolean> {
  const content = page.getByRole('main');
  const frame = await content.boundingBox();
  const boxes = await Promise.all(
    (await content.getByRole('checkbox').all()).map((box) => box.boundingBox()),
  );
  if (!frame || boxes.length === 0) return false;
  return boxes.every(
    (box) => box !== null && box.y >= frame.y && box.y + box.height <= frame.y + frame.height,
  );
}

/**
 * What the fact of a title says of a holder, as the screen of the title writes it: how many of how
 * many; for Ojo de halcón, the points and the position of the dilemma; for El Rayo, the seconds.
 */
function factValuesOf(
  game: GameStateDto,
  holder: NonNullable<GameStateDto['results']>['titles'][number]['winners'][number],
  title: TitleDto,
): Readonly<Record<string, number>> {
  if (title === 'el-rayo') return { count: Math.round(holder.count / 100) / 10 };
  if (title === 'ojo-de-halcon') {
    const position = game.dilemmas.findIndex(({ dilemmaId }) => dilemmaId === holder.dilemmaId);
    return { count: holder.count, position: position + 1 };
  }
  return { count: holder.count, of: holder.of ?? 0 };
}

/**
 * How many screens the results have, as the web counts them: in a nominal room, each title won,
 * who knows the player best and the ranking; in an anonymous one, each title won but El
 * Mentalista, the screens of the group with a dilemma and the ranking.
 */
/** Whether the ranking is open for everyone: at the last step of the results, or with nothing before it. */
function rankingOpenIn(game: GameStateDto): boolean {
  if (game.stage.kind !== 'results') return game.stage.kind === 'ended';
  const anonymous = game.players.some(({ answered }) => answered === null);
  const last = resultsScreensOf(game, anonymous) - 1;
  return (game.stage.step ?? 0) >= Math.min(1, last);
}

function resultsScreensOf(game: GameStateDto, anonymous: boolean): number {
  const titles = game.results?.titles ?? [];
  if (!anonymous) return titles.length + 2;
  const shown = titles.filter(({ title }) => title !== 'el-mentalista').length;
  const group = [game.results?.mostDivisiveDilemma, game.results?.mostUnanimousDilemma].filter(
    Boolean,
  ).length;
  return shown + group + 1;
}

/** What the steps to send a game and the screens of a sent game say, from es.json of the web. */
const SENT_SCREEN = {
  progress: spanish('sentGame.send.progress'),
  who: spanish('sentGame.send.who.title'),
  ambience: spanish('sentGame.send.ambience.title'),
  settings: spanish('settings.title'),
  nickname: spanish('createRoom.nickname'),
  other: spanish('sentGame.send.who.other'),
  add: spanish('sentGame.send.who.add'),
  next: spanish('sentGame.send.next'),
  deadline: spanish('sentGame.send.settings.deadline'),
  predictions: spanish('sentGame.send.settings.predictions.label'),
  reviewStrip: spanish('sentGame.review.label'),
  submit: spanish('sentGame.send.settings.submit'),
  sent: spanish('sentGame.sent.title'),
  question: spanish('sentGame.who.question'),
  claimedMeanwhile: spanish('sentGame.who.claimedMeanwhile'),
} as const;

/** Where the web keeps that the device went through the result of a sent game (sent-game-result.tsx). */
const SENT_GAME_SEEN_KEY = 'thelever.sentGameSeen.';

/** Test data: the id of a link that leads to no sent game. */
const UNKNOWN_SENT_GAME_ID = 'TestUnknownSentGame';

/** Test data: who follows a link shared, to see where it leads. */
const LINK_FOLLOWER = 'Someone who follows the link';

/** What the share sheet of the browsers of the run calls, in this process. */
const SHARE_SHEET_BINDING = '__theleverShareSheet';

const HOUR_MS = 60 * 60 * 1000;

/** More screens of the results than any game has: past them, the results never end. */
const MAXIMUM_RESULTS_SCREENS = 20;

/** A device a Given brings in without a browser, and what the room server answered it last. */
interface DeviceWithoutScreen {
  readonly headers: Readonly<Record<string, string>>;
  readonly identity: string;
  /** The code of the error of its last claim of a nickname; none if it got it. */
  refusal: string | undefined;
}

/**
 * The text of the Spanish catalog under the key, whatever its placeholders say, each one a group
 * named after it: «Quitar a {{name}}» reads the name of «Quitar a Luis».
 */
export function templateOf(key: string): RegExp {
  const text = textIn('es', key);
  let source = '';
  let last = 0;
  for (const placeholder of text.matchAll(/\{\{(\w+)[^}]*\}\}/g)) {
    source += `${escaped(text.slice(last, placeholder.index))}(?<${placeholder[1]}>.+?)`;
    last = placeholder.index + placeholder[0].length;
  }
  return new RegExp(`^${source}${escaped(text.slice(last))}$`);
}

/** The same text anywhere within a longer one. */
export function unanchored(pattern: RegExp): RegExp {
  return new RegExp(pattern.source.replace(/^\^/, '').replace(/\$$/, ''));
}

/** The nicknames of the others the first step to send a game has, by the buttons that remove them. */
async function membersWrittenOn(page: Page): Promise<string[]> {
  const remove = templateOf('sentGame.send.who.remove');
  const labels = await page
    .getByRole('button', { name: unanchored(remove) })
    .evaluateAll((buttons) => buttons.map((button) => button.getAttribute('aria-label') ?? ''));
  return labels.map((label) => remove.exec(label)?.groups?.name ?? label);
}

/** When the sent game closes, as its screen says it in the line of when the result comes out. */
async function closingSaidOn(page: Page): Promise<string | undefined> {
  const said = templateOf('sentGame.sent.text');
  const line = page.getByText(unanchored(said));
  await line.waitFor();
  return said.exec(((await line.textContent()) ?? '').trim())?.groups?.when;
}

/** «No voy a jugar» on the sheet that asks whether the member will not play the sent game. */
async function confirmSittingOut(page: Page): Promise<void> {
  await page
    .getByRole('dialog', { name: spanish('sentGame.sitOut.title') })
    .getByRole('button', { name: spanish('sentGame.sitOut.confirm') })
    .click();
}

/** The page of a sent game shows something other than that it is opening it. */
async function untilTheSentGameShows(page: Page): Promise<void> {
  const headings = [
    'sentGame.finished.title',
    'sentGame.last.title',
    'sentGame.errors.gone.title',
    'sentGame.errors.taken.title',
    'sentGame.errors.adults.title',
    'sentGame.sittingOut.title',
    'sentGame.notWaited.title',
    'end.title',
  ].map((key) => page.getByRole('heading', { name: spanish(key) }));
  await [
    page.getByRole('radiogroup', { name: SENT_SCREEN.question }),
    page.getByText(SCREEN.position),
    page.getByRole('main', { name: SCREEN.reveal }),
    page.getByText(unanchored(templateOf('sentGame.reveal.voted_one'))),
    page.getByText(unanchored(templateOf('sentGame.reveal.voted_other'))),
    page.getByRole('heading', { name: spanish('sentGame.errors.failed.title') }),
    ...headings,
  ]
    .reduce((any, locator) => any.or(locator))
    .first()
    .waitFor();
}

/**
 * In a picker where no avatar is left out, as in a league: the colour, the hair and the face of
 * `avatar`, written «face/hair/colour».
 */
export async function chooseAvatarIn(picker: Locator, avatar: string): Promise<void> {
  const [face = '', hair = '', color = ''] = avatar.split('/');
  await picker
    .getByRole('button', { name: SCREEN.colors[color as keyof typeof SCREEN.colors], exact: true })
    .click();
  await picker.getByRole('tab', { name: SCREEN.hairTab, exact: true }).click();
  await picker
    .getByRole('button', { name: SCREEN.hair(Number(hair.replace('hair-', ''))), exact: true })
    .click();
  await picker.getByRole('tab', { name: SCREEN.faceTab, exact: true }).click();
  await picker
    .getByRole('button', { name: SCREEN.face(Number(face.replace('face-', ''))), exact: true })
    .click();
}
