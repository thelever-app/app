import {
  type AcceptDocumentRequestDto,
  type AnswerResearchQuestionRequestDto,
  type AvatarDto,
  type CreateRoomRequestDto,
  type CategoryDto,
  CreateRoomResponseDto,
  CatalogDilemmaResponseDto,
  DilemmaPreviewResponseDto,
  ExploreCatalogResponseDto,
  type ReportFromCatalogRequestDto,
  type ErrorCodeDto,
  FirstAccessResponseDto,
  ForgottenPlayersResponseDto,
  type HistoryEntryDto,
  HistoryResponseDto,
  HttpErrorDto,
  type IllegalContentNoticeRequestDto,
  type ModerationNoticeDto,
  ModerationNoticesResponseDto,
  JoinRoomResponseDto,
  MyDataResponseDto,
  RequestToComeBackResponseDto,
  RoomPreviewResponseDto,
  type SearchCatalogRequestDto,
  SearchDilemmasResponseDto,
  type AnswerSentDilemmaRequestDto,
  type ReportSentDilemmaRequestDto,
  type SendGameRequestDto,
  type SendSignInLinkRequestDto,
  GoOnTomorrowResponseDto,
  SendGameResponseDto,
  SentGameDto,
  YourSentGamesResponseDto,
  SentGamePreviewResponseDto,
  type ShareSentGameRequestDto,
  WorldResultResponseDto,
  predictionQueryOf,
  type CastDailyVoteRequestDto,
  CastDailyVoteResponseDto,
  AnswerLeagueDayResponseDto,
  type DailyDilemmaDto,
  DailyDilemmasResponseDto,
  DailyReminderResponseDto,
  type TurnOnDailyReminderRequestDto,
  type GiveFeedbackRequestDto,
  type FeedbackOfferMomentDto,
  type InstallOfferMomentDto,
  type TheLeverSharedRequestDto,
  type FoundLeagueRequestDto,
  FoundLeagueResponseDto,
  type AnswerLeagueDayRequestDto,
  type PredictLeagueDayRequestDto,
  type ReportLeagueDilemmaRequestDto,
  type LikeLeagueDilemmaRequestDto,
  LeagueDto,
  LeaguePreviewDto,
  YourLeaguesResponseDto,
  type DailyAmbienceDto,
  type PredictTheWorldRequestDto,
  type ReportWorldNicknameRequestDto,
  WorldPredictionOfferResponseDto,
  WorldRankingResponseDto,
  MyDilemmaResponseDto,
  MyDilemmasResponseDto,
  PublishDilemmaResponseDto,
  CorrectTranslationResponseDto,
  type PublishDilemmaRequestDto,
  type CorrectTranslationRequestDto,
  type PreviewDilemmaRequestDto,
  PreviewDilemmaResponseDto,
  type SaveDilemmaRequestDto,
  SaveDilemmaResponseDto,
} from '@thelever-app/protocol';
import type { AccessCode } from '../identity/access-code.ts';
import type { PlayerIdentity } from '../identity/anonymous-player.ts';

/** The room server said no, with the stable code the screen translates; none if it did not say why. */
export class RoomApiError extends Error {
  readonly code: ErrorCodeDto | undefined;

  constructor(code: ErrorCodeDto | undefined) {
    super(code ?? 'the room server did not answer as the contract says');
    this.name = 'RoomApiError';
    this.code = code;
  }
}

/** What a player does with the rooms before entering one, and searching once in it. */
export interface RoomApi {
  /**
   * Opens the app: the first time, it begins the first access, and the visit is recorded with
   * where the link that opened it came from, read from its query; it says where it is.
   */
  openApp(search?: string): Promise<FirstAccessResponseDto>;
  /** Once and for good; the month only of who may be under 18, month-of-birth-needed without it. */
  declareAge(birthYear: number, birthMonth?: number): Promise<FirstAccessResponseDto>;
  /** Accepts the terms of use, or gives the game consent, in the version the app showed. */
  acceptDocument(
    document: AcceptDocumentRequestDto['document'],
    version: number,
  ): Promise<FirstAccessResponseDto>;
  /** An adult continues from the research question with its checkboxes as they are. */
  answerResearchQuestion(answer: AnswerResearchQuestionRequestDto): Promise<FirstAccessResponseDto>;
  /** The end of a game showed the reminder of the research consent, which is shown once. */
  researchReminderShown(): Promise<FirstAccessResponseDto>;
  createRoom(request: CreateRoomRequestDto): Promise<CreateRoomResponseDto>;
  /** The room of a code, as the player typed it or as the link carries it. */
  previewRoom(code: string): Promise<RoomPreviewResponseDto>;
  /** Whoever was expelled from the room asks its host to let them back in. */
  requestToComeBack(roomId: string): Promise<RequestToComeBackResponseDto>;
  /** How the request to come back goes, which keeps it alive while the player waits. */
  checkRequestToComeBack(roomId: string): Promise<RequestToComeBackResponseDto>;
  /** The player stops asking to come back. */
  cancelRequestToComeBack(roomId: string): Promise<void>;
  /**
   * The dilemma a link leads to: to vote it alone, as the public web shows them, or as the catalog
   * does; or to start a room, also one for adults.
   */
  previewDilemma(
    publicId: string,
    purpose?: 'room' | 'catalog',
  ): Promise<DilemmaPreviewResponseDto>;
  /**
   * Votes the option of the dilemma alone, for its world result: once, already-voted the second
   * time; from the catalog, also one the public web does not show.
   */
  voteAlone(publicId: string, optionId: string, fromCatalog?: boolean): Promise<void>;
  /** How the world voted the dilemma, for the vote and the prediction the device keeps. */
  worldResult(
    publicId: string,
    optionId: string,
    prediction: readonly { readonly optionId: string; readonly share: number }[],
    fromCatalog?: boolean,
  ): Promise<WorldResultResponseDto>;
  /** How many dilemmas the catalog has in a language, and of how many categories, with its first page. */
  exploreCatalog(language: string): Promise<ExploreCatalogResponseDto>;
  /** A page of the dilemmas of the catalog that match the filters, with how many do. */
  searchCatalog(search: SearchCatalogRequestDto): Promise<ExploreCatalogResponseDto>;
  /** The player opened the catalog, which the product analytics counts. */
  catalogOpened(): Promise<void>;
  /** A dilemma of the catalog as its detail shows it, with how it is doing. */
  catalogDilemma(publicId: string): Promise<CatalogDilemmaResponseDto>;
  /** Likes a dilemma of the catalog, or takes the like back. */
  likeFromCatalog(dilemmaId: string, liked: boolean): Promise<void>;
  /** Reports a dilemma of the catalog to Moderation. */
  reportFromCatalog(dilemmaId: string, report: ReportFromCatalogRequestDto): Promise<void>;
  /** The daily dilemmas of the day of the device, in its language, with what it voted. */
  dailyDilemmas(day: string, language: string): Promise<readonly DailyDilemmaDto[]>;
  /**
   * Votes a daily dilemma alone, predicting the world; the daily dilemmas again, the voted one with
   * its result, and whether the daily reminder is offered, which happens once.
   */
  castDailyVote(request: CastDailyVoteRequestDto): Promise<CastDailyVoteResponseDto>;
  /** The world ranking of a daily dilemma in the week of the day of the device. */
  worldRanking(day: string, ambience: DailyAmbienceDto): Promise<WorldRankingResponseDto>;
  /** Chooses the world nickname and avatar of the device, or changes them. */
  chooseWorldNickname(nickname: string, avatar: AvatarDto): Promise<void>;
  /** Reports a world nickname of the first 20 to Moderation. */
  reportWorldNickname(report: ReportWorldNicknameRequestDto): Promise<void>;
  /** Whether to offer predicting the world after answering a daily dilemma in a league. */
  worldPredictionOffered(day: string, ambience: DailyAmbienceDto): Promise<boolean>;
  /** Predicts the world after answering a daily dilemma in a league, for its world points. */
  predictTheWorld(request: PredictTheWorldRequestDto): Promise<void>;
  /** Whether the daily reminder of the device is on, and the key its browser subscribes with. */
  dailyReminder(): Promise<DailyReminderResponseDto>;
  /** Turns the daily reminder on, with how the browser takes the notices. */
  turnOnDailyReminder(request: TurnOnDailyReminderRequestDto): Promise<void>;
  turnOffDailyReminder(): Promise<void>;
  /** The player opened a notice of the daily reminder. */
  dailyReminderOpened(): Promise<void>;
  /** The player tells the team what they think of TheLever. */
  giveFeedback(request: GiveFeedbackRequestDto): Promise<void>;
  /** The device asked the player for feedback there, which the product analytics counts. */
  feedbackOffered(moment: FeedbackOfferMomentDto): Promise<void>;
  /** The device offered the player to install TheLever there, which the product analytics counts. */
  installOffered(moment: InstallOfferMomentDto): Promise<void>;
  /** The player installed TheLever from that offer, which the product analytics counts. */
  installAccepted(moment: InstallOfferMomentDto): Promise<void>;
  /**
   * The player chose to share TheLever with another group there, and how it ended on the device,
   * which the product analytics counts.
   */
  theLeverShared(request: TheLeverSharedRequestDto): Promise<void>;
  /** Founds a league; its id, the secret of its link. */
  foundLeague(request: FoundLeagueRequestDto): Promise<FoundLeagueResponseDto>;
  /** The leagues of the device, for the home. */
  yourLeagues(): Promise<YourLeaguesResponseDto['leagues']>;
  /** What the link of a league shows before joining it. */
  leaguePreview(leagueId: string): Promise<LeaguePreviewDto>;
  /** What a member sees of the league, the daily dilemma in that language. */
  league(leagueId: string, language: string): Promise<LeagueDto>;
  joinLeague(leagueId: string, nickname: string, avatar: AvatarDto): Promise<void>;
  answerLeagueDay(
    leagueId: string,
    answer: AnswerLeagueDayRequestDto,
  ): Promise<AnswerLeagueDayResponseDto>;
  /** A member who answered a daily dilemma of the day predicts who came in after. */
  predictLeagueDay(leagueId: string, prediction: PredictLeagueDayRequestDto): Promise<void>;
  leaveLeague(leagueId: string): Promise<void>;
  /** The member rests: the league stops waiting for them until they answer. */
  restInLeague(leagueId: string): Promise<void>;
  /** The member changes the nickname and the avatar the league sees. */
  changeLeagueProfile(leagueId: string, nickname: string, avatar: AvatarDto): Promise<void>;
  takeOutOfLeague(leagueId: string, memberId: string): Promise<void>;
  bringBackToLeague(leagueId: string, memberId: string): Promise<void>;
  /** Reports today’s dilemma of the league to the team, once. */
  reportLeagueDilemma(leagueId: string, report: ReportLeagueDilemmaRequestDto): Promise<void>;
  /** A member likes the dilemma of the reveal of a day of the league, or takes it back. */
  likeLeagueDilemma(leagueId: string, like: LikeLeagueDilemmaRequestDto): Promise<void>;
  /** The member told the league who is missing today: only the analytics keep it. */
  remindLeague(leagueId: string): Promise<void>;
  /** With the dilemmas the device says its player played, which the room puts its games together with. */
  joinRoom(
    roomId: string,
    nickname: string,
    avatar: AvatarDto,
    playedDilemmaIds: readonly string[],
    /** The room of their own the player leaves for this one, which then closes. */
    leavingRoomId?: string,
  ): Promise<JoinRoomResponseDto>;
  /** A page of the search: the first one, or the one after the `next` of the page before. */
  searchDilemmas(
    roomId: string,
    /**
     * One category, or every one; what the player typed, looked for in the text and the tags; the
     * private dilemmas of the player instead of the catalog, with `mine`.
     */
    criteria: {
      readonly category?: CategoryDto;
      readonly q?: string;
      readonly after?: string;
      readonly mine?: boolean;
    },
  ): Promise<SearchDilemmasResponseDto>;
  /** Searches the catalog for a round of a game to send, from what the sender set: it has no room yet. */
  searchDilemmasToSend(criteria: {
    readonly language: string;
    readonly adultsOnly: boolean;
    readonly compromising: boolean;
    readonly category?: CategoryDto;
    readonly q?: string;
    readonly after?: string;
  }): Promise<SearchDilemmasResponseDto>;
  /** Sends a game to the group: its link is the only key to it. */
  sendGame(request: SendGameRequestDto): Promise<SendGameResponseDto>;
  /**
   * Once the game of the room has ended, sends the group a game to go on tomorrow, with how this
   * device says when it closes; or gets the one another player sent first.
   */
  goOnTomorrow(roomId: string, deadlineText: string): Promise<GoOnTomorrowResponseDto>;
  /** Who sent a game, for the welcome of a device that opens its link before its first access. */
  previewSentGame(sentGameId: string): Promise<SentGamePreviewResponseDto>;
  /** The sent games where this device claimed a member, as the home lists them. */
  yourSentGames(): Promise<YourSentGamesResponseDto>;
  /** What this device sees of a sent game, with its dilemmas in the language of the device. */
  sentGame(sentGameId: string, language: string): Promise<SentGameDto>;
  /** The device lets go of the nickname it claimed, before playing with it. */
  letGoOfNickname(sentGameId: string): Promise<void>;
  /** The member will not play: the group stops waiting for them. */
  sitOut(sentGameId: string): Promise<void>;
  /** The member who sat out plays again. */
  playAgain(sentGameId: string): Promise<void>;
  /**
   * The sender stops waiting for a member still missing, who may play again while it is open. If
   * nobody else is missing it closes the game, and is refused unless `closing` says they know it.
   */
  stopWaiting(sentGameId: string, memberId: string, closing: boolean): Promise<void>;
  /** The sender waits again for a member they had stopped waiting for. */
  waitAgain(sentGameId: string, memberId: string): Promise<void>;
  /** The sender deletes the game for everyone, while nobody else has answered. */
  deleteSentGame(sentGameId: string): Promise<void>;
  /** The sender closes the game now, for everyone. */
  closeNow(sentGameId: string): Promise<void>;
  /** The device claims the nickname of a member, for good. */
  claimNickname(sentGameId: string, memberId: string, avatar: AvatarDto): Promise<void>;
  /** A complete answer to a dilemma of the sent game, or a change to one. */
  answerSentDilemma(
    sentGameId: string,
    dilemmaId: string,
    answer: AnswerSentDilemmaRequestDto,
  ): Promise<void>;
  reportSentDilemma(sentGameId: string, report: ReportSentDilemmaRequestDto): Promise<void>;
  /** Skips a dilemma of the sent game the member reported as offensive. */
  skipSentDilemma(sentGameId: string, dilemmaId: string): Promise<void>;
  /** «Buen dilema» on the reveal at that position, or takes it back. */
  likeSentDilemma(sentGameId: string, position: number, liked: boolean): Promise<void>;
  /** The member shared its link, a reminder, or that the result is ready. */
  shareSentGame(sentGameId: string, what: ShareSentGameRequestDto['what']): Promise<void>;
  /** Anyone sends the web form of illegal content, without the first access. */
  sendIllegalContentNotice(notice: IllegalContentNoticeRequestDto): Promise<void>;
  /** The decisions the player has not seen yet, the oldest first, for the app to show on opening. */
  moderationNotices(): Promise<readonly ModerationNoticeDto[]>;
  /** The player saw the decision: the app does not show it again. */
  seeModerationNotice(noticeId: string): Promise<void>;
  /** The access code the player wrote, which every call carries from now on. */
  enterAccessCode(code: string): void;
  /** What Settings › Privacy and data shows: the code for requests by email and the permissions. */
  myData(): Promise<MyDataResponseDto>;
  /** Withdraws the game consent; it says where the first access is, which asks for it again. */
  withdrawGameConsent(): Promise<FirstAccessResponseDto>;
  /** Objects to product analytics, or no longer. */
  objectToAnalytics(objects: boolean): Promise<void>;
  /** Asks for the data of the player to be deleted. */
  requestDataDeletion(): Promise<void>;
  /** The email gets the link to sign in to its account, which opens the app at the address. */
  sendSignInLink(request: SendSignInLinkRequestDto): Promise<void>;
  /** As the account the device signed in to: the device, by the token it had, passes it its data. */
  mergeDevice(deviceToken: string): Promise<void>;
  /** As the new anonymous identity of the device: it goes on with what the account accepted. */
  signOutOf(accountToken: string): Promise<void>;
  /** The account keeps these games of the history of the device. */
  uploadHistory(entries: readonly HistoryEntryDto[]): Promise<void>;
  /** The history of the account, the latest game first. */
  accountHistory(): Promise<readonly HistoryEntryDto[]>;
  /** Which of these players of the history deleted their data. */
  forgottenPlayers(playerIds: readonly string[]): Promise<readonly string[]>;
  /** The automatic filter reviews and classifies what the player wrote, before it is saved. */
  previewMyDilemma(request: PreviewDilemmaRequestDto): Promise<PreviewDilemmaResponseDto>;
  /** Saves a new private dilemma of the player, unless the filter rejects it. */
  createMyDilemma(request: SaveDilemmaRequestDto): Promise<SaveDilemmaResponseDto>;
  /** Saves the changes of a dilemma of the player, unless the filter rejects them. */
  changeMyDilemma(
    dilemmaId: string,
    request: SaveDilemmaRequestDto,
  ): Promise<SaveDilemmaResponseDto>;
  /**
   * The dilemmas of the player, those that need them first, and why the curation team blocked them
   * from creating any, if it did, in that language.
   */
  myDilemmas(language: string): Promise<MyDilemmasResponseDto>;
  /** A dilemma of the player, in that language, with its status and how it is doing. */
  myDilemma(dilemmaId: string, language: string): Promise<MyDilemmaResponseDto>;
  /** Drops the changes of a dilemma of the player that wait for the curation team. */
  discardMyDilemmaChanges(dilemmaId: string): Promise<void>;
  deleteMyDilemma(dilemmaId: string): Promise<void>;
  /** Publishes a private dilemma of the player in the catalog, unless the filter rejects it. */
  publishMyDilemma(
    dilemmaId: string,
    request: PublishDilemmaRequestDto,
  ): Promise<PublishDilemmaResponseDto>;
  /** Takes back a publication that waits for the curation team. */
  cancelMyPublication(dilemmaId: string): Promise<void>;
  /** Takes a public dilemma of the player out of the catalog: only they can play it again. */
  makeMyDilemmaPrivate(dilemmaId: string): Promise<void>;
  /** The player reviews the translation of a private dilemma of theirs into that language. */
  correctMyTranslation(
    dilemmaId: string,
    translation: string,
    request: CorrectTranslationRequestDto,
  ): Promise<CorrectTranslationResponseDto>;
}

/** The query `for=catalog`, or none. */
function catalogQueryOf(fromCatalog: boolean | undefined): string {
  return fromCatalog ? '?for=catalog' : '';
}

/** The parameters of the link the app opened with that say where the visit came from. */
const ORIGIN_PARAMETERS = ['utm_source', 'utm_campaign', 'utm_content', 'ref'] as const;

/** The query of the origin of the visit, from the query of the address: nothing else of it. */
function originQueryOf(search: string | undefined): string {
  const from = new URLSearchParams(search);
  const origin = new URLSearchParams();
  for (const name of ORIGIN_PARAMETERS) {
    const value = from.get(name);
    if (value) origin.set(name, value.slice(0, 200));
  }
  return origin.size > 0 ? `?${origin.toString()}` : '';
}

export interface HttpRoomApiOptions {
  /** The room server, as the config gives it for its socket: the same host serves HTTP. */
  readonly realtimeUrl: string;
  readonly player: PlayerIdentity;
  /** The access code of a closed environment, kept on the device. */
  readonly accessCode: AccessCode;
  readonly fetch?: typeof fetch;
  readonly newTraceparent: () => string;
}

/** Any schema of the contract: it reads the body or says it cannot. */
interface Schema<T> {
  safeParse(body: unknown): { success: true; data: T } | { success: false };
}

/** An answer with no body, as 204 is. */
const NO_CONTENT: Schema<void> = { safeParse: () => ({ success: true, data: undefined }) };

/**
 * The HTTP routes of the room server, as the player who signed in: every call carries their
 * token, where the environment asks for it the proof that it comes from the app and, once the
 * player wrote it, the access code. A code the server turns down is forgotten.
 */
export function httpRoomApi({
  realtimeUrl,
  player,
  accessCode,
  fetch: send = fetch,
  newTraceparent,
}: HttpRoomApiOptions): RoomApi {
  const base = realtimeUrl.replace(/^ws/, 'http');

  async function call<T>(
    method: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE',
    path: string,
    schema: Schema<T>,
    body?: unknown,
  ): Promise<T> {
    const headers = new Headers({
      Authorization: `Bearer ${await player.getToken(false)}`,
      traceparent: newTraceparent(),
    });
    const appCheckToken = await player.getAppCheckToken(false);
    if (appCheckToken) headers.set('X-Firebase-AppCheck', appCheckToken);
    const code = accessCode.current();
    // Encoded, since a header only carries Latin-1 and the player may type anything.
    if (code !== undefined) headers.set('X-Access-Code', encodeURIComponent(code));
    if (body !== undefined) headers.set('Content-Type', 'application/json');

    const response = await send(`${base}${path}`, {
      method,
      headers,
      ...(body !== undefined && { body: JSON.stringify(body) }),
    });
    const read: unknown = await response.json().catch(() => undefined);
    if (!response.ok) {
      const error = new RoomApiError(HttpErrorDto.safeParse(read).data?.code);
      if (error.code === 'invalid-access-code' && code !== undefined) accessCode.forget(code);
      throw error;
    }
    const parsed = schema.safeParse(read);
    if (!parsed.success) throw new RoomApiError(undefined);
    return parsed.data;
  }

  return {
    openApp: (search) =>
      call('GET', `/first-access${originQueryOf(search)}`, FirstAccessResponseDto),
    declareAge: (birthYear, birthMonth) =>
      call('POST', '/first-access/age', FirstAccessResponseDto, {
        birthYear,
        ...(birthMonth !== undefined && { birthMonth }),
      }),
    acceptDocument: (document, version) =>
      call('POST', '/first-access/documents', FirstAccessResponseDto, { document, version }),
    answerResearchQuestion: (answer) =>
      call('POST', '/research-consent', FirstAccessResponseDto, answer),
    researchReminderShown: () =>
      call('POST', '/research-consent/reminder', FirstAccessResponseDto, {}),
    createRoom: (request) => call('POST', '/rooms', CreateRoomResponseDto, request),
    previewRoom: (code) =>
      call('GET', `/rooms/by-code/${encodeURIComponent(code)}`, RoomPreviewResponseDto),
    requestToComeBack: (roomId) =>
      call(
        'POST',
        `/rooms/${encodeURIComponent(roomId)}/requests-to-come-back`,
        RequestToComeBackResponseDto,
      ),
    checkRequestToComeBack: (roomId) =>
      call(
        'GET',
        `/rooms/${encodeURIComponent(roomId)}/requests-to-come-back`,
        RequestToComeBackResponseDto,
      ),
    cancelRequestToComeBack: (roomId) =>
      call('DELETE', `/rooms/${encodeURIComponent(roomId)}/requests-to-come-back`, NO_CONTENT),
    previewDilemma: (publicId, purpose) =>
      call(
        'GET',
        `/dilemmas/${encodeURIComponent(publicId)}${purpose ? `?for=${purpose}` : ''}`,
        DilemmaPreviewResponseDto,
      ),
    voteAlone: (publicId, optionId, fromCatalog) =>
      call(
        'POST',
        `/dilemmas/${encodeURIComponent(publicId)}/vote${catalogQueryOf(fromCatalog)}`,
        NO_CONTENT,
        { optionId },
      ),
    worldResult: (publicId, optionId, prediction, fromCatalog) => {
      const query = new URLSearchParams({
        option: optionId,
        prediction: predictionQueryOf(prediction),
        ...(fromCatalog && { for: 'catalog' }),
      });
      return call(
        'GET',
        `/dilemmas/${encodeURIComponent(publicId)}/world-result?${query.toString()}`,
        WorldResultResponseDto,
      );
    },
    joinRoom: (roomId, nickname, avatar, playedDilemmaIds, leavingRoomId) =>
      call('POST', `/rooms/${encodeURIComponent(roomId)}/players`, JoinRoomResponseDto, {
        nickname,
        avatar,
        playedDilemmaIds,
        ...(leavingRoomId && { leavingRoomId }),
      }),
    searchDilemmas: async (roomId, { category, q, after, mine }) => {
      const query = new URLSearchParams();
      if (category) query.set('category', category);
      if (q) query.set('q', q);
      if (after) query.set('after', after);
      if (mine) query.set('mine', 'true');
      const search = query.size > 0 ? `?${query.toString()}` : '';
      return call(
        'GET',
        `/rooms/${encodeURIComponent(roomId)}/dilemmas${search}`,
        SearchDilemmasResponseDto,
      );
    },
    searchDilemmasToSend: ({ language, adultsOnly, compromising, category, q, after }) => {
      const query = new URLSearchParams({
        language,
        adultsOnly: String(adultsOnly),
        compromising: String(compromising),
      });
      if (category) query.set('category', category);
      if (q) query.set('q', q);
      if (after) query.set('after', after);
      return call('GET', `/dilemmas-to-send?${query.toString()}`, SearchDilemmasResponseDto);
    },
    sendGame: (request) => call('POST', '/sent-games', SendGameResponseDto, request),
    goOnTomorrow: (roomId, deadlineText) =>
      call(
        'POST',
        `/rooms/${encodeURIComponent(roomId)}/game-for-tomorrow`,
        GoOnTomorrowResponseDto,
        { deadlineText },
      ),
    previewSentGame: (sentGameId) =>
      call(
        'GET',
        `/sent-games/${encodeURIComponent(sentGameId)}/preview`,
        SentGamePreviewResponseDto,
      ),
    yourSentGames: () => call('GET', '/sent-games', YourSentGamesResponseDto),
    sentGame: (sentGameId, language) =>
      call(
        'GET',
        `/sent-games/${encodeURIComponent(sentGameId)}?${new URLSearchParams({ language }).toString()}`,
        SentGameDto,
      ),
    letGoOfNickname: (sentGameId) =>
      call('POST', `/sent-games/${encodeURIComponent(sentGameId)}/let-go`, NO_CONTENT, {}),
    sitOut: (sentGameId) =>
      call('POST', `/sent-games/${encodeURIComponent(sentGameId)}/sit-out`, NO_CONTENT, {}),
    playAgain: (sentGameId) =>
      call('POST', `/sent-games/${encodeURIComponent(sentGameId)}/play-again`, NO_CONTENT, {}),
    stopWaiting: (sentGameId, memberId, closing) =>
      call(
        'POST',
        `/sent-games/${encodeURIComponent(sentGameId)}/members/${encodeURIComponent(memberId)}/stop-waiting`,
        NO_CONTENT,
        { closing },
      ),
    waitAgain: (sentGameId, memberId) =>
      call(
        'POST',
        `/sent-games/${encodeURIComponent(sentGameId)}/members/${encodeURIComponent(memberId)}/wait-again`,
        NO_CONTENT,
        {},
      ),
    deleteSentGame: (sentGameId) =>
      call('DELETE', `/sent-games/${encodeURIComponent(sentGameId)}`, NO_CONTENT),
    closeNow: (sentGameId) =>
      call('POST', `/sent-games/${encodeURIComponent(sentGameId)}/close`, NO_CONTENT, {}),
    claimNickname: (sentGameId, memberId, avatar) =>
      call(
        'POST',
        `/sent-games/${encodeURIComponent(sentGameId)}/members/${encodeURIComponent(memberId)}/claim`,
        NO_CONTENT,
        { avatar },
      ),
    answerSentDilemma: (sentGameId, dilemmaId, answer) =>
      call(
        'PUT',
        `/sent-games/${encodeURIComponent(sentGameId)}/answers/${encodeURIComponent(dilemmaId)}`,
        NO_CONTENT,
        answer,
      ),
    reportSentDilemma: (sentGameId, report) =>
      call('POST', `/sent-games/${encodeURIComponent(sentGameId)}/reports`, NO_CONTENT, report),
    skipSentDilemma: (sentGameId, dilemmaId) =>
      call('POST', `/sent-games/${encodeURIComponent(sentGameId)}/skips`, NO_CONTENT, {
        dilemmaId,
      }),
    likeSentDilemma: (sentGameId, position, liked) =>
      call('PUT', `/sent-games/${encodeURIComponent(sentGameId)}/likes/${position}`, NO_CONTENT, {
        liked,
      }),
    shareSentGame: (sentGameId, what) =>
      call('POST', `/sent-games/${encodeURIComponent(sentGameId)}/shares`, NO_CONTENT, { what }),
    sendIllegalContentNotice: (notice) =>
      call('POST', '/illegal-content-notices', NO_CONTENT, notice),
    moderationNotices: async () =>
      (await call('GET', '/moderation-notices', ModerationNoticesResponseDto)).notices,
    seeModerationNotice: (noticeId) =>
      call('POST', `/moderation-notices/${encodeURIComponent(noticeId)}/seen`, NO_CONTENT),
    enterAccessCode: (code) => accessCode.remember(code),
    myData: () => call('GET', '/my-data', MyDataResponseDto),
    withdrawGameConsent: () =>
      call('POST', '/my-data/game-consent-withdrawal', FirstAccessResponseDto, {}),
    objectToAnalytics: (objects) =>
      call('POST', '/my-data/analytics-objection', NO_CONTENT, { objects }),
    requestDataDeletion: () => call('POST', '/my-data/deletion', NO_CONTENT, {}),
    sendSignInLink: (request) => call('POST', '/account/sign-in-link', NO_CONTENT, request),
    mergeDevice: (deviceToken) => call('POST', '/account/merge', NO_CONTENT, { deviceToken }),
    signOutOf: (accountToken) => call('POST', '/account/sign-out', NO_CONTENT, { accountToken }),
    uploadHistory: (entries) => call('POST', '/history', NO_CONTENT, { entries }),
    accountHistory: async () => (await call('GET', '/history', HistoryResponseDto)).entries,
    previewMyDilemma: (request) =>
      call('POST', '/my-dilemmas/preview', PreviewDilemmaResponseDto, request),
    createMyDilemma: (request) => call('POST', '/my-dilemmas', SaveDilemmaResponseDto, request),
    changeMyDilemma: (dilemmaId, request) =>
      call('PUT', `/my-dilemmas/${encodeURIComponent(dilemmaId)}`, SaveDilemmaResponseDto, request),
    catalogOpened: () => call('POST', '/catalog/opened', NO_CONTENT),
    exploreCatalog: (language) =>
      call(
        'GET',
        `/catalog?${new URLSearchParams({ language }).toString()}`,
        ExploreCatalogResponseDto,
      ),
    searchCatalog: (search) => call('POST', '/catalog/search', ExploreCatalogResponseDto, search),
    catalogDilemma: (publicId) =>
      call('GET', `/catalog/${encodeURIComponent(publicId)}`, CatalogDilemmaResponseDto),
    likeFromCatalog: (dilemmaId, liked) =>
      call('PUT', `/catalog/${encodeURIComponent(dilemmaId)}/like`, NO_CONTENT, { liked }),
    reportFromCatalog: (dilemmaId, report) =>
      call('POST', `/catalog/${encodeURIComponent(dilemmaId)}/reports`, NO_CONTENT, report),
    myDilemmas: (language) =>
      call(
        'GET',
        `/my-dilemmas?${new URLSearchParams({ language }).toString()}`,
        MyDilemmasResponseDto,
      ),
    myDilemma: (dilemmaId, language) =>
      call(
        'GET',
        `/my-dilemmas/${encodeURIComponent(dilemmaId)}?${new URLSearchParams({ language }).toString()}`,
        MyDilemmaResponseDto,
      ),
    discardMyDilemmaChanges: (dilemmaId) =>
      call('POST', `/my-dilemmas/${encodeURIComponent(dilemmaId)}/discard-changes`, NO_CONTENT, {}),
    deleteMyDilemma: (dilemmaId) =>
      call('DELETE', `/my-dilemmas/${encodeURIComponent(dilemmaId)}`, NO_CONTENT),
    publishMyDilemma: (dilemmaId, request) =>
      call(
        'POST',
        `/my-dilemmas/${encodeURIComponent(dilemmaId)}/publish`,
        PublishDilemmaResponseDto,
        request,
      ),
    cancelMyPublication: (dilemmaId) =>
      call(
        'POST',
        `/my-dilemmas/${encodeURIComponent(dilemmaId)}/cancel-publication`,
        NO_CONTENT,
        {},
      ),
    makeMyDilemmaPrivate: (dilemmaId) =>
      call('POST', `/my-dilemmas/${encodeURIComponent(dilemmaId)}/make-private`, NO_CONTENT, {}),
    correctMyTranslation: (dilemmaId, translation, request) =>
      call(
        'PUT',
        `/my-dilemmas/${encodeURIComponent(dilemmaId)}/translations/${encodeURIComponent(translation)}`,
        CorrectTranslationResponseDto,
        request,
      ),
    forgottenPlayers: async (playerIds) =>
      (await call('POST', '/history/forgotten-players', ForgottenPlayersResponseDto, { playerIds }))
        .forgotten,
    dailyDilemmas: async (day, language) =>
      (
        await call(
          'GET',
          `/daily-dilemmas?${new URLSearchParams({ day, language }).toString()}`,
          DailyDilemmasResponseDto,
        )
      ).dilemmas,
    castDailyVote: (request) =>
      call('POST', '/daily-dilemmas/votes', CastDailyVoteResponseDto, request),
    worldRanking: (day, ambience) =>
      call(
        'GET',
        `/world-ranking?${new URLSearchParams({ day, ambience }).toString()}`,
        WorldRankingResponseDto,
      ),
    chooseWorldNickname: (nickname, avatar) =>
      call('PUT', '/world-ranking/nickname', NO_CONTENT, { nickname, avatar }),
    reportWorldNickname: (report) => call('POST', '/world-ranking/reports', NO_CONTENT, report),
    worldPredictionOffered: async (day, ambience) =>
      (
        await call(
          'GET',
          `/daily-dilemmas/world-prediction?${new URLSearchParams({ day, ambience }).toString()}`,
          WorldPredictionOfferResponseDto,
        )
      ).offered,
    predictTheWorld: (request) =>
      call('POST', '/daily-dilemmas/world-prediction', NO_CONTENT, request),
    dailyReminder: () => call('GET', '/daily-reminder', DailyReminderResponseDto),
    turnOnDailyReminder: (request) => call('PUT', '/daily-reminder', NO_CONTENT, request),
    turnOffDailyReminder: () => call('DELETE', '/daily-reminder', NO_CONTENT),
    dailyReminderOpened: () => call('POST', '/daily-reminder/opened', NO_CONTENT),
    giveFeedback: (request) => call('POST', '/feedback', NO_CONTENT, request),
    feedbackOffered: (moment) => call('POST', '/feedback/offered', NO_CONTENT, { moment }),
    installOffered: (moment) => call('POST', '/install/offered', NO_CONTENT, { moment }),
    installAccepted: (moment) => call('POST', '/install/accepted', NO_CONTENT, { moment }),
    theLeverShared: (request) => call('POST', '/thelever-shares', NO_CONTENT, request),
    foundLeague: (request) => call('POST', '/leagues', FoundLeagueResponseDto, request),
    yourLeagues: async () => (await call('GET', '/leagues', YourLeaguesResponseDto)).leagues,
    leaguePreview: (leagueId) =>
      call('GET', `/leagues/${encodeURIComponent(leagueId)}/preview`, LeaguePreviewDto),
    league: (leagueId, language) =>
      call(
        'GET',
        `/leagues/${encodeURIComponent(leagueId)}?${new URLSearchParams({ language }).toString()}`,
        LeagueDto,
      ),
    joinLeague: (leagueId, nickname, avatar) =>
      call('POST', `/leagues/${encodeURIComponent(leagueId)}/members`, NO_CONTENT, {
        nickname,
        avatar,
      }),
    answerLeagueDay: (leagueId, answer) =>
      call(
        'POST',
        `/leagues/${encodeURIComponent(leagueId)}/answers`,
        AnswerLeagueDayResponseDto,
        answer,
      ),
    predictLeagueDay: (leagueId, prediction) =>
      call('POST', `/leagues/${encodeURIComponent(leagueId)}/predictions`, NO_CONTENT, prediction),
    reportLeagueDilemma: (leagueId, report) =>
      call('POST', `/leagues/${encodeURIComponent(leagueId)}/reports`, NO_CONTENT, report),
    likeLeagueDilemma: (leagueId, like) =>
      call('PUT', `/leagues/${encodeURIComponent(leagueId)}/likes`, NO_CONTENT, like),
    remindLeague: (leagueId) =>
      call('POST', `/leagues/${encodeURIComponent(leagueId)}/reminders`, NO_CONTENT),
    leaveLeague: (leagueId) =>
      call('DELETE', `/leagues/${encodeURIComponent(leagueId)}/members/me`, NO_CONTENT),
    restInLeague: (leagueId) =>
      call('POST', `/leagues/${encodeURIComponent(leagueId)}/rest`, NO_CONTENT, {}),
    changeLeagueProfile: (leagueId, nickname, avatar) =>
      call('PATCH', `/leagues/${encodeURIComponent(leagueId)}/members/me`, NO_CONTENT, {
        nickname,
        avatar,
      }),
    takeOutOfLeague: (leagueId, memberId) =>
      call('POST', `/leagues/${encodeURIComponent(leagueId)}/taken-out`, NO_CONTENT, { memberId }),
    bringBackToLeague: (leagueId, memberId) =>
      call(
        'DELETE',
        `/leagues/${encodeURIComponent(leagueId)}/taken-out/${encodeURIComponent(memberId)}`,
        NO_CONTENT,
      ),
  };
}
