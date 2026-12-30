import { setWorldConstructor, World, type IWorldOptions } from '@cucumber/cucumber';
import type { Category } from '@thelever-app/game';
import { AcceptanceDriver } from './acceptance-driver.ts';
import type {
  AnswerPlan,
  CardView,
  ContactView,
  RoomOfTheFirstDilemmaView,
  GameDriver,
  HistoryGameView,
  ModerationNoticeView,
  CreditsView,
  DilemmaDraft,
  DilemmaNotReviewedView,
  DilemmaPreviewView,
  DonationLinks,
  FundingView,
  PublicPageView,
  RankedView,
  RankingLineView,
  RoomChoices,
  RoundSetting,
  SentGameSetup,
  SentResultView,
  SettingsView,
  MarkedDilemma,
  MyDilemmaDetailView,
  PublishOutcome,
  SaveDilemmaOutcome,
  ResearchReminderView,
  SupportLineView,
  RequestCodeView,
  SharedMessage,
  VisitOriginView,
} from './driver.ts';
import { E2eDriver } from './e2e-driver.ts';
import { e2eStack } from './e2e-stack.ts';
import { TWO_OPTION_DILEMMA_IDS } from './test-catalog.ts';

/** The names the steps give to the people a scenario does not name. */
export const SOMEONE = {
  host: 'Host',
  player: 'Player',
  anotherPlayer: 'Newcomer',
} as const;

/** One instance per scenario, shared by its steps through `this`. */
export class GameWorld extends World {
  readonly driver: GameDriver;

  /** The answer a step changed, so a later step can refer to it as "that dilemma". */
  changedAnswer: { readonly player: string; readonly position: number } | undefined;

  /** The player who reconnected, so a later step can refer to them as "his". */
  reconnectedPlayer: string | undefined;

  /** The players a step looked through, so a later step can refer to them as "they" or "she". */
  viewers: readonly string[] = [];

  /** Who the scenario calls "the player" right now. */
  player: string = SOMEONE.player;

  /** Whether the screen to create a league let the player create it. */
  leagueCreated: boolean | undefined;
  /** Whether the league took the last change of nickname and avatar a member tried. */
  leagueProfileChanged: boolean | undefined;

  /** The daily dilemma the players had before a step moved the clock. */
  dailyDilemmaBefore: string | undefined;

  /**
   * Whether the player voted today's dilemma and the vote waits for the step that says what they
   * predict; the next step that needs it casts it with an even prediction.
   */
  dailyVotePending = false;
  dailyReminderSwitched = false;

  /** How many notices each user had got before the clock struck the hour of the reminder. */
  noticesBefore = new Map<string, number>();

  /** The answers the world result counted of the daily dilemma before a step voted it. */
  worldAnswersBefore: number | undefined;

  /** The answers of the daily dilemma the hourly job published, which a single vote after it does not change. */
  worldAnswersPublishedByTheJob: number | undefined;

  /** How many players have world points this week, before a step says where the player stands. */
  worldRankingPlayers: number | undefined;

  /** The copy of their data the player asked for. */
  personalData: Readonly<Record<string, unknown>> | undefined;

  /** The comment the player gave with their feedback. */
  feedbackComment: string | undefined;

  /** Whether the step running sets the scenario up (a Given), or does or checks something. */
  settingUp = false;

  /** Everyone in the room, by the name the scenario gives them, in the order they entered. */
  readonly inRoom = new Set<string>();

  /** Who left the game or is disconnected now: their screen does not follow the game. */
  readonly away = new Set<string>();

  /** Who the host expelled from the lobby, in order. */
  readonly expelled: string[] = [];

  /** The screens of the group a step went through, in order. */
  groupScreens: readonly { readonly which: 'divided' | 'united'; readonly dilemma: number }[] = [];

  /** The configuration a step changed, to compare with what a later step sees. */
  changes: Partial<SettingsView> = {};

  /** The rounds a step set, to compare with what a later step sees. */
  rounds: readonly RoundSetting[] = [];

  /** The round (from 1) a step talks about as "it" or "the round". */
  round: number | undefined;

  /** The categories a step set for a round. */
  categories: readonly Category[] = [];

  /** Who, besides the player who took it out, could take out the dilemma of a round just before. */
  couldClear: ReadonlyMap<string, boolean> = new Map();

  /** Whether a step tried to start the game, so a later one says whether it started. */
  triedToStartTheGame = false;

  /** The dilemmas a step found or picked, for a later step to look at. */
  dilemmas: readonly string[] = [];
  /** What the last search of a step showed. */
  found: readonly string[] = [];

  /** The dilemma of the test data a step made the first one of the game. */
  dilemmaId = '';
  /** The moderation notices a player saw when they opened the app. */
  moderationNotices: readonly ModerationNoticeView[] = [];

  /** The dilemma of the public web a scenario talks about as "it", by its name. */
  dilemmaName = '';

  /** The public page a visitor has open. */
  publicPage: PublicPageView | undefined;

  /** Where the pages of the public web a visitor opened link to the donation page, in the order opened. */
  donationLinks: readonly DonationLinks[] = [];

  /** How TheLever is funded, as the settings of the app told the player. */
  funding: FundingView | undefined;

  /** Where the link the app opened with says the first visit came from. */
  visitOrigin: VisitOriginView | undefined;
  /** What a player got to send another group when they shared TheLever. */
  sharedMessage: SharedMessage | undefined;

  /** The code for requests by email «Your data» showed the player, and the one the server keeps. */
  requestCode: RequestCodeView | undefined;

  /** What the credits of the settings showed the player. */
  credits: CreditsView | undefined;
  /** «Contact and reports», as the settings showed it. */
  contact: ContactView | undefined;

  /** The dilemma a visitor chose to play with the group from its public page, by its name. */
  dilemmaToPlayWithTheGroup: string | undefined;
  /** The dilemma a player chose to play live from the app, whose form to create the room they have open. */
  dilemmaToPlayLive: string | undefined;
  /** The room the player created from that form, as they saw it. */
  roomOfTheFirstDilemma: RoomOfTheFirstDilemmaView | undefined;
  /** What the last search with marks showed. */
  marked: readonly MarkedDilemma[] | undefined;

  /** The game in progress before a step tried to start one. */
  gameBefore: string | undefined;

  /** Whether the last thing a step tried was accepted. */
  accepted: boolean | undefined;

  /** The avatar a step chose or saw. */
  avatar: string | undefined;

  /** The nickname a step typed, before confirming it. */
  nickname: string | undefined;

  /** The position (from 1) of the dilemma a step talks about as "it" or "that dilemma". */
  position: number | undefined;

  /** The options a step named, in lower case as the scenario writes them. */
  options: readonly string[] = [];

  /** The vote predictions a step made. */
  predictions: readonly { readonly player: string; readonly vote: string }[] = [];

  /** How many rounds the game plays, besides those a step set; the room decides if unset. */
  dilemmaCount: number | undefined;

  /** Whether the game plays the rounds of the ambience of the room as they are, random ones too. */
  roundsOfTheAmbience = false;

  /** The variant a step said the room has; the room decides if unset. */
  variant: 'nominal' | 'anonymous' | undefined;
  /** The code of the room a player created apart from the room of the scenario, by its host. */
  readonly codesOfTheirOwnRooms = new Map<string, string>();

  /** The options of the dilemma of the round in the order the player saw them before voting. */
  optionsSeen: readonly string[] = [];

  /** What the player saw of their distribution prediction after each move a step made. */
  distributionsSeen: readonly (readonly number[])[] = [];

  /**
   * How each player answers the dilemma in each position (from 1) when a step brings the game to
   * its reveal: their plan, or null for who does not vote. Who is not in it answers in full.
   */
  readonly plans = new Map<number, Map<string, AnswerPlan | null>>();

  /**
   * The reactions each player makes in the reveal of the dilemma in each position (from 1) when a
   * step brings the game to it: to the vote of a player, or to the dilemma for null.
   */
  readonly reactions = new Map<
    number,
    { readonly player: string; readonly to: string | null; readonly emoji: string }[]
  >();

  /** What a step does once the rounds are over, before the game ends. */
  readonly beforeTheEnd: (() => Promise<void>)[] = [];

  /** The device each member of a sent game plays on, by their nickname. */
  readonly memberDevices = new Map<string, string>();

  /** The game a step set up to send, for a later step to send it. */
  sendSetup: SentGameSetup | undefined;

  /** The dilemma of a result a step chose to send to a group, and the device that chose it. */
  sending: { readonly device: string; readonly dilemmaId: string } | undefined;

  /** The avatar a member chose on claiming their nickname, as `PlayerView` writes it. */
  chosenAvatar: string | undefined;
  /** The share of the world the player predicted for each option of the daily dilemma, in order. */
  worldPrediction: readonly number[] | undefined;

  /** The nicknames a step wrote before trying to add another one, to compare with what is added. */
  written: readonly string[] = [];

  /** The member of a sent game a step talks about as "it" or by no name. */
  member: string | undefined;

  /** The nicknames a step said are still missing in the sent game. */
  missing: readonly string[] = [];

  /** What a member saw going through the result of the sent game. */
  sentResult: SentResultView | undefined;

  /** How many likes a step gave in the result of the sent game. */
  likesGiven = 0;

  /** The vote a member had in a dilemma before changing it. */
  voteBefore: string | null | undefined;

  /** The email of the account the scenario speaks of as "the account", once a step created it. */
  account: string | undefined;

  /** The league a step named, for a later step to speak of it as "the league". */
  leagueName: string | undefined;

  /** The ranking of the week a member saw before a step changed their device. */
  rankingBefore: readonly RankingLineView[] = [];

  /** The games of the history a device showed, as a step opened it. */
  history: readonly HistoryGameView[] = [];

  /** The ranking the player saw at the end of the game, before opening it in the history. */
  rankingAtTheEnd: readonly RankedView[] = [];

  /** The history each device showed before a step changed what it shows, by its user. */
  readonly historiesBefore = new Map<string, readonly HistoryGameView[]>();

  /** The dilemmas of the test data the scenario calls by a name, by that name. */
  /** What the player writes in the form of a dilemma, before a step saves it. */
  draft: DilemmaDraft = {};
  /** The preview of a dilemma the player has open. */
  preview: DilemmaPreviewView | undefined;
  /** Why the app did not give the preview the player asked for. */
  notReviewed: DilemmaNotReviewedView | undefined;
  /** What saving the dilemma the scenario speaks of gave, once a step saved it. */
  saved: SaveDilemmaOutcome | undefined;
  /** The private dilemma the scenario speaks of, and who created it. */
  myDilemma: { readonly dilemmaId: string; readonly creator: string } | undefined;
  /** That dilemma as its creator saw it before the step that changes it. */
  myDilemmaBefore: MyDilemmaDetailView | undefined;
  /** The other dilemmas of the player the scenario speaks of, by what they are. */
  readonly myDilemmas = new Map<string, string>();
  /** Who the scenario gave an account to. */
  readonly withAccount = new Set<string>();
  /** How many options the form of a dilemma has. */
  optionsInTheForm = 0;
  /** What trying to create a dilemma led to. */
  creating: 'form' | 'sign-in' | 'blocked' | undefined;
  /** What publishing the dilemma the scenario speaks of came to, once a step published it. */
  published: PublishOutcome | undefined;

  readonly #named = new Map<string, string>();

  #sentGameSetup: SentGameSetup | undefined;
  #sentGameSent = false;
  #gameForTomorrow = false;

  #host: string | undefined;
  #choices: RoomChoices = {};
  #roomCreated = false;
  #gameRequested = false;
  #gameStarted = false;
  #endRequested = false;
  #ended = false;

  constructor(options: IWorldOptions) {
    super(options);
    const { driver } = options.parameters;
    if (driver === 'acceptance') this.driver = new AcceptanceDriver();
    else if (driver === 'e2e') this.driver = new E2eDriver(e2eStack());
    else throw new Error(`Unknown driver: ${driver}`);
  }

  /** `host` is on the screen to create a room; the room exists once a step needs it. */
  beginRoomCreation(host: string, choices: RoomChoices = {}): void {
    if (this.#roomCreated) throw new Error('The scenario creates a second room');
    this.#host = host;
    this.#choices = { ...this.#choices, ...choices };
  }

  /** The host of the room of the scenario, who creates it if no step has yet. */
  async host(): Promise<string> {
    if (!this.#roomCreated) {
      const host = this.#host ?? SOMEONE.host;
      await this.driver.createRoom(host, this.#choices);
      this.#host = host;
      this.#roomCreated = true;
      this.inRoom.add(host);
      if (this.variant === 'anonymous') {
        await this.driver.changeSettings(host, { variant: 'anonymous' });
      }
    }
    if (!this.#host) throw new Error('The room has no host');
    return this.#host;
  }

  /** Whether a step has created the room of the scenario. */
  get roomCreated(): boolean {
    return this.#roomCreated;
  }

  /** The room is hosted by `host`, who creates it if no step has yet. */
  async hostIs(host: string): Promise<void> {
    if (!this.#roomCreated) this.beginRoomCreation(host);
    if ((await this.host()) !== host) throw new Error(`The scenario says ${host} is the host`);
  }

  /** `player` is in the room of the scenario, and joins it if no step has brought them in yet. */
  async isInTheRoom(player: string, nickname = player): Promise<void> {
    await this.host();
    if (this.inRoom.has(player)) return;
    await this.driver.joinRoom(player, nickname);
    this.inRoom.add(player);
  }

  /** The avatar of a player of the room, by their nickname, as the host sees it. */
  async avatarOf(nickname: string): Promise<string> {
    const seen = await this.driver.playersSeenBy(await this.host());
    const avatar = seen.find((player) => player.nickname === nickname)?.avatar;
    if (!avatar) throw new Error(`Nobody called ${nickname} is in the room`);
    return avatar;
  }

  /** The scenario plays a game; it starts once a step needs it, so earlier steps can set it up. */
  requestGame(): void {
    this.#gameRequested = true;
  }

  /** The game of the scenario, which the host starts with everyone if no step has yet. */
  async game(): Promise<void> {
    if (this.#gameStarted) return;
    await this.host();
    await this.driver.startDecisionPhase(this.dilemmaCount, {
      roundsOfTheAmbience: this.roundsOfTheAmbience,
    });
    this.#gameStarted = true;
  }

  /**
   * The scenario plays a game to its end, once its Givens have set it up: the first When or Then
   * plays it (see the hooks).
   */
  requestEnd(): void {
    this.requestGame();
    this.#endRequested = true;
  }

  /** Whether the game of the scenario is played to its end, or will be. */
  get endRequested(): boolean {
    return this.#endRequested;
  }

  /** Whether a step started the game of the scenario. */
  get gameStarted(): boolean {
    return this.#gameStarted;
  }

  /** Whether a step already played the game of the scenario to its end. */
  get ended(): boolean {
    return this.#ended;
  }

  /** The card the player has open, as the last step opened or changed it. */
  card: CardView | undefined;

  /** The line to support TheLever the player saw at the end of the game; none if they saw none. */
  supportLine: SupportLineView | undefined;

  /** The reminder of the research consent the player saw at the end of the game; none if they saw none. */
  researchReminder: ResearchReminderView | undefined;

  /** The research id the player had before a step withdrew their research consent. */
  researchIdBefore: string | undefined;

  /** The daily dilemma the player had already voted from its link, if the scenario says so. */
  dailyDilemmaVotedFromItsLink: string | undefined;

  /** What a scenario of the dataset plays before what was played closes, once its Givens are set up. */
  readonly beforeClosing: (() => Promise<void>)[] = [];

  /** How what a scenario of the dataset plays closes: everyone leaves the room, or the deadline ends. */
  closeWhatWasPlayed: (() => Promise<void>) | undefined;

  /** What happens an hour after what was played closed. */
  readonly anHourAfterClosing: (() => Promise<void>)[] = [];

  /** What opens what was played, as it was before it closed: it must not be in the dataset. */
  whatOpensIt: readonly string[] = [];

  /** The text of the private dilemma of the game, which must not be in the dataset. */
  privateText: string | undefined;

  /** Whether a step already took the device of the scenario to the cookie consent of the first access. */
  atTheCookieConsent = false;

  /** The game of the group whose link the user opens, as the scenario words it. */
  linkedGame: string | undefined;

  /** What the button of the game consent did when tapped with a checkbox still to tick. */
  consentButton:
    { readonly checkboxesInSight: boolean; readonly saysWhatIsMissing: boolean } | undefined;

  /** What «Your permissions» lets the player decide on. */
  permissions: readonly string[] | undefined;

  /** The points a consent of the research question told when the user opened all it implies. */
  consentDetails: readonly string[] | undefined;

  /** The seconds a step recorded the group spent on a dilemma, which nobody must see. */
  timeSpentSeconds: number | undefined;

  /** Plays the game to its end if the scenario asked for it and no step has yet. */
  async endIfRequested(): Promise<void> {
    if (!this.#endRequested || this.#ended) return;
    this.#ended = true;
    await this.toTheResults();
    for (const step of this.beforeTheEnd) await step();
    await this.throughTheResults();
  }

  /**
   * Whoever is still in the room plays the rematch to its end: the host starts it, from the end of
   * the game or from its lobby if a step took them there.
   */
  async playTheRematch(): Promise<void> {
    await this.endIfRequested();
    const host = await this.host();
    if (!(await this.driver.isInTheLobby(host))) await this.driver.startRematch(host);
    await this.driver.startGame(host);
    await this.toTheResults();
    await this.throughTheResults();
  }

  /**
   * The game is on its results: every round played as its plans say, on the first screen of the
   * results, or still on the one where a step left it.
   */
  async toTheResults(): Promise<void> {
    await this.game();
    const viewer = this.present()[0];
    if (!viewer) throw new Error('Nobody is left to move on to the results');
    if (await this.driver.resultsScreenSeenBy(viewer)) return;
    const last = (await this.driver.dilemmasOfTheGame()).length;
    await this.toRevealOf(last);
    if (!(await this.driver.resultsScreenSeenBy(viewer))) await this.everyoneMovesOn();
  }

  /** From the screen of the results everyone is on, everyone moves on to the end. */
  async throughTheResults(): Promise<void> {
    const viewer = this.present()[0];
    if (!viewer) throw new Error('Nobody is left to move on to the end');
    while (!(await this.driver.endOfTheGameSeenBy(viewer))) await this.everyoneMovesOn();
  }

  /**
   * Every player present is ready to move on from the reveal or the screen of the results the
   * group is on, so everyone moves on.
   */
  async everyoneMovesOn(): Promise<void> {
    for (const player of this.present()) await this.driver.getReadyToMoveOn(player);
  }

  /** The plan of `player` for the dilemma in that position, which a later step follows. */
  plan(position: number, player: string, plan: AnswerPlan | null): void {
    const plans = this.plans.get(position) ?? new Map<string, AnswerPlan | null>();
    plans.set(player, plan);
    this.plans.set(position, plans);
  }

  /**
   * The game is on the decision phase of the round of the dilemma in that position (from 1): each
   * earlier round is revealed, as its plans say, and everyone moves on.
   */
  async toRound(position: number): Promise<void> {
    await this.game();
    const host = await this.host();
    for (let current = await this.driver.dilemmaShownTo(host); current < position; current += 1) {
      await this.toRevealOf(current);
      await this.everyoneMovesOn();
    }
  }

  /**
   * The game is on the reveal of the dilemma in that position (from 1): whoever is present and has
   * not answered answers as their plan says, and the host reveals it if someone did not vote.
   */
  async toRevealOf(position: number): Promise<void> {
    await this.toRound(position);
    const host = await this.host();
    if ((await this.driver.revealSeenBy(host))?.position === position) return;
    const plans = this.plans.get(position);
    // Who takes fewer seconds answers first; the others, at once, in their order.
    const after = (player: string) => plans?.get(player)?.afterSeconds ?? -1;
    const answering = [...this.present()].sort((one, other) => after(one) - after(other));
    for (const player of answering) {
      const plan = plans?.get(player);
      if (plan === null || (await this.driver.hasAnswered(player))) continue;
      await this.driver.answer(player, plan);
    }
    if (!(await this.driver.revealSeenBy(host))) await this.driver.revealEarly(host);
    for (const { player, to, emoji } of this.reactions.get(position) ?? []) {
      await this.driver.react(player, to, emoji);
    }
  }

  /**
   * The dilemma of the test data the scenario calls by that name: one with the two usual options,
   * the same for the same name, from the last ones so as not to be one the game takes for a round.
   */
  dilemmaCalled(name: string): string {
    const named = this.#named.get(name);
    if (named) return named;
    const taken = new Set(this.#named.values());
    const dilemmaId = TWO_OPTION_DILEMMA_IDS.findLast((candidate) => !taken.has(candidate));
    if (!dilemmaId) throw new Error(`The test data has no dilemma left to call "${name}"`);
    this.#named.set(name, dilemmaId);
    return dilemmaId;
  }

  /** A dilemma of the test data with the two usual options that is in no round and has no name. */
  async unusedDilemma(): Promise<string> {
    await this.host();
    const seen = await Promise.all(
      [...this.inRoom].map((player) => this.driver.roundsSeenBy(player)),
    );
    const taken = new Set([
      ...this.#named.values(),
      ...seen
        .flat()
        .flatMap((round) =>
          round.origin !== 'random' && round.dilemmaId ? [round.dilemmaId] : [],
        ),
    ]);
    const dilemmaId = TWO_OPTION_DILEMMA_IDS.find((candidate) => !taken.has(candidate));
    if (!dilemmaId) throw new Error('The test data has no dilemma left that is in no round');
    return dilemmaId;
  }

  /** A step that sets up the game, so it must come before anything starts it. */
  beforeTheGame(): void {
    if (this.#gameStarted) throw new Error('A step sets up the game after it started');
    if (!this.#gameRequested) throw new Error('A step sets up a game the scenario does not play');
  }

  /** The sent game of the scenario, sent once a step needs it, so earlier steps can set it up. */
  setUpSentGame(setup: SentGameSetup): void {
    if (this.#sentGameSent) throw new Error('A step sets up the sent game after it was sent');
    this.#sentGameSetup = { ...this.#sentGameSetup, ...setup };
    this.memberDevices.set(setup.sender, setup.sender);
  }

  /**
   * `sender` has sent the game for tomorrow of the room: each player is a member of it on the device
   * they play with.
   */
  playsTomorrow(sender: string): void {
    this.player = sender;
    this.#gameForTomorrow = true;
    for (const player of this.inRoom) this.memberDevices.set(player, player);
  }

  /** Whether a player has sent the game for tomorrow of the room. */
  get hasGameForTomorrow(): boolean {
    return this.#gameForTomorrow;
  }

  /** Whether the scenario plays a sent game. */
  get hasSentGame(): boolean {
    return this.#sentGameSetup !== undefined;
  }

  /** How the sent game of the scenario is set up, sent or not. */
  sentGameSetup(): SentGameSetup {
    if (!this.#sentGameSetup) throw new Error('The scenario has no sent game');
    return this.#sentGameSetup;
  }

  /** A step changes how the sent game of the scenario is set up, before it is sent. */
  changeSentGame(changes: Partial<SentGameSetup>): void {
    if (!this.#sentGameSetup) throw new Error('The scenario has no sent game to change');
    this.setUpSentGame({ ...this.#sentGameSetup, ...changes });
  }

  /** The sent game of the scenario, which its sender sends if no step has yet. */
  async sentGame(): Promise<SentGameSetup> {
    const setup = this.#sentGameSetup;
    if (!setup) throw new Error('The scenario has no sent game');
    if (!this.#sentGameSent) {
      await this.driver.sentGameOf(setup);
      this.#sentGameSent = true;
    }
    return setup;
  }

  /**
   * The device a member of the sent game plays on: the one a step gave them or, for the first one
   * no step gave a device, the player's, so the scenario sees it on screen; another of their own
   * for the rest.
   */
  deviceOf(nickname: string): string {
    const known = this.memberDevices.get(nickname);
    if (known) return known;
    const taken = new Set(this.memberDevices.values());
    const device = taken.has(this.player) ? nickname : this.player;
    this.memberDevices.set(nickname, device);
    return device;
  }

  /**
   * The member has claimed their nickname on their device: on screen on the player's, without a
   * screen on another one.
   */
  async claimed(nickname: string): Promise<string> {
    const setup = await this.sentGame();
    const device = this.deviceOf(nickname);
    if (nickname === setup.sender) return device;
    if ((await this.driver.nicknameClaimedBy(device)) === nickname) return device;
    if (device === this.player) await this.driver.claimNickname(device, nickname);
    else await this.driver.claimOnAnotherDevice(device, nickname);
    return device;
  }

  /**
   * The sent game of the scenario has closed by its deadline, after its sender answered every
   * dilemma, so its result has votes to show.
   */
  async closeSentGame(): Promise<void> {
    const { sender } = await this.sentGame();
    await this.driver.answerSentDilemmas(this.deviceOf(sender));
    await this.driver.endTheDeadline();
  }

  /** `user`, the player unless said, goes through the first access on a new device, declaring that age. */
  async declaredAge(age: number, user = this.player): Promise<void> {
    await this.driver.newDevice(user, { country: 'ES' });
    await this.driver.openApp(user);
    await this.driver.declareAge(user, age);
    await this.driver.acceptTerms(user);
    await this.driver.giveGameConsent(user);
    await this.driver.answerCookieConsent(user);
    // An adult is asked the research question before the home, and goes on with nothing given.
    if ((await this.driver.firstAccessScreenOf(user)) === 'research') {
      await this.driver.answerResearchQuestion(user, []);
    }
  }

  /** Who in the room follows the game on their screen now. */
  present(): string[] {
    return [...this.inRoom].filter((player) => !this.away.has(player));
  }

  /** The players in the room other than its host. */
  async guests(): Promise<string[]> {
    const host = await this.host();
    return [...this.inRoom].filter((player) => player !== host);
  }
}

setWorldConstructor(GameWorld);
