import { render } from '@testing-library/react';
import type { ReactNode } from 'react';
import { I18nextProvider } from 'react-i18next';
import { MemoryRouter, Route, Routes, useLocation, useNavigationType } from 'react-router';
import { vi } from 'vitest';
import { createI18n } from '../../src/i18n/i18n.ts';
import type { FirstAccessResponseDto } from '@thelever-app/protocol';
import type { RoomApi } from '../../src/room/room-api.ts';
import { RoomApiProvider } from '../../src/room/room-api-context.tsx';
import {
  type BrowserNotices,
  BrowserNoticesProvider,
} from '../../src/reminder/browser-notices.tsx';
import { DonationUrlProvider } from '../../src/config/donation-url.tsx';
import { SoundProvider } from '../../src/sound/sound-context.tsx';
import { SILENT } from '../../src/sound/sound-effects.ts';
import { soundPreference } from '../../src/sound/sound-preference.ts';
import { type AccountOptions, TestAccount } from './account.tsx';

/** Test data: the donation page of the environment of the tests. */
export const TEST_DONATION_URL = 'https://ko-fi.test/thelever';

/** Where the first access of a device that finished it is. */
export const FIRST_ACCESS_DONE: FirstAccessResponseDto = {
  region: 'eea',
  step: 'done',
  pending: [],
  changed: [],
  current: { 'terms-of-use': 1, 'game-consent': 1 },
  underEighteen: false,
  monthOfBirthAskedFrom: 2008,
  // The research question was answered before, with nothing given, and its reminder shown.
  research: {
    given: [],
    answered: true,
    reminderDue: false,
    current: { research: 1, 'commercial-licence': 1 },
  },
};

/** Routes of the room server that answer what the test says; anything else fails the test. */
export function fakeRoomApi(overrides: Partial<RoomApi> = {}): RoomApi {
  const unexpected = (name: string) =>
    vi.fn(() => Promise.reject(new Error(`the test did not expect ${name}`)));
  return {
    // Every device of the tests finished the first access, unless the test says otherwise.
    openApp: vi.fn(async () => FIRST_ACCESS_DONE),
    declareAge: unexpected('declareAge'),
    acceptDocument: unexpected('acceptDocument'),
    answerResearchQuestion: unexpected('answerResearchQuestion'),
    researchReminderShown: unexpected('researchReminderShown'),
    createRoom: unexpected('createRoom'),
    previewRoom: unexpected('previewRoom'),
    requestToComeBack: unexpected('requestToComeBack'),
    checkRequestToComeBack: unexpected('checkRequestToComeBack'),
    cancelRequestToComeBack: unexpected('cancelRequestToComeBack'),
    previewDilemma: unexpected('previewDilemma'),
    voteAlone: unexpected('voteAlone'),
    worldResult: unexpected('worldResult'),
    exploreCatalog: unexpected('exploreCatalog'),
    searchCatalog: unexpected('searchCatalog'),
    catalogDilemma: unexpected('catalogDilemma'),
    likeFromCatalog: unexpected('likeFromCatalog'),
    reportFromCatalog: unexpected('reportFromCatalog'),
    joinRoom: unexpected('joinRoom'),
    searchDilemmas: unexpected('searchDilemmas'),
    searchDilemmasToSend: unexpected('searchDilemmasToSend'),
    sendGame: unexpected('sendGame'),
    goOnTomorrow: unexpected('goOnTomorrow'),
    previewSentGame: unexpected('previewSentGame'),
    // No daily dilemma nor league on the home, unless the test says otherwise.
    dailyDilemmas: vi.fn(async () => []),
    castDailyVote: unexpected('castDailyVote'),
    worldRanking: unexpected('worldRanking'),
    chooseWorldNickname: unexpected('chooseWorldNickname'),
    reportWorldNickname: unexpected('reportWorldNickname'),
    worldPredictionOffered: unexpected('worldPredictionOffered'),
    predictTheWorld: unexpected('predictTheWorld'),
    // No notices from the room server, which hides the daily reminder, unless the test says otherwise.
    dailyReminder: vi.fn(async () => ({ on: false, publicKey: null })),
    turnOnDailyReminder: unexpected('turnOnDailyReminder'),
    turnOffDailyReminder: unexpected('turnOffDailyReminder'),
    dailyReminderOpened: unexpected('dailyReminderOpened'),
    giveFeedback: unexpected('giveFeedback'),
    feedbackOffered: unexpected('feedbackOffered'),
    catalogOpened: async () => {},
    installOffered: unexpected('installOffered'),
    installAccepted: unexpected('installAccepted'),
    theLeverShared: unexpected('theLeverShared'),
    foundLeague: unexpected('foundLeague'),
    yourLeagues: vi.fn(async () => []),
    leaguePreview: unexpected('leaguePreview'),
    league: unexpected('league'),
    joinLeague: unexpected('joinLeague'),
    answerLeagueDay: unexpected('answerLeagueDay'),
    predictLeagueDay: unexpected('predictLeagueDay'),
    leaveLeague: unexpected('leaveLeague'),
    restInLeague: unexpected('restInLeague'),
    changeLeagueProfile: unexpected('changeLeagueProfile'),
    takeOutOfLeague: unexpected('takeOutOfLeague'),
    bringBackToLeague: unexpected('bringBackToLeague'),
    remindLeague: async () => {},
    reportLeagueDilemma: unexpected('reportLeagueDilemma'),
    likeLeagueDilemma: unexpected('likeLeagueDilemma'),
    sentGame: unexpected('sentGame'),
    // No sent games on the home, unless the test says otherwise.
    yourSentGames: vi.fn(async () => ({ sentGames: [], serverTime: new Date().toISOString() })),
    claimNickname: unexpected('claimNickname'),
    letGoOfNickname: unexpected('letGoOfNickname'),
    sitOut: unexpected('sitOut'),
    playAgain: unexpected('playAgain'),
    stopWaiting: unexpected('stopWaiting'),
    waitAgain: unexpected('waitAgain'),
    deleteSentGame: unexpected('deleteSentGame'),
    closeNow: unexpected('closeNow'),
    answerSentDilemma: unexpected('answerSentDilemma'),
    reportSentDilemma: unexpected('reportSentDilemma'),
    skipSentDilemma: unexpected('skipSentDilemma'),
    likeSentDilemma: unexpected('likeSentDilemma'),
    shareSentGame: unexpected('shareSentGame'),
    sendIllegalContentNotice: unexpected('sendIllegalContentNotice'),
    // Nothing decided on the reports of the device, unless the test says otherwise.
    moderationNotices: vi.fn(async () => []),
    seeModerationNotice: unexpected('seeModerationNotice'),
    enterAccessCode: vi.fn(),
    myData: unexpected('myData'),
    withdrawGameConsent: unexpected('withdrawGameConsent'),
    objectToAnalytics: unexpected('objectToAnalytics'),
    requestDataDeletion: unexpected('requestDataDeletion'),
    sendSignInLink: unexpected('sendSignInLink'),
    mergeDevice: unexpected('mergeDevice'),
    signOutOf: unexpected('signOutOf'),
    uploadHistory: unexpected('uploadHistory'),
    accountHistory: unexpected('accountHistory'),
    forgottenPlayers: vi.fn(async () => []),
    previewMyDilemma: unexpected('previewMyDilemma'),
    createMyDilemma: unexpected('createMyDilemma'),
    changeMyDilemma: unexpected('changeMyDilemma'),
    // No dilemmas of the player, unless the test says otherwise.
    myDilemmas: vi.fn(async () => ({ blocked: null, dilemmas: [] })),
    myDilemma: unexpected('myDilemma'),
    discardMyDilemmaChanges: unexpected('discardMyDilemmaChanges'),
    deleteMyDilemma: unexpected('deleteMyDilemma'),
    publishMyDilemma: unexpected('publishMyDilemma'),
    cancelMyPublication: unexpected('cancelMyPublication'),
    makeMyDilemmaPrivate: unexpected('makeMyDilemmaPrivate'),
    correctMyTranslation: unexpected('correctMyTranslation'),
    ...overrides,
  };
}

/**
 * Where the screen is now, what the history keeps with it and how it got there, for a test to read
 * after it navigates.
 */
function Location() {
  const { pathname, state } = useLocation();
  const type = useNavigationType();
  return (
    <output data-testid="location" data-state={JSON.stringify(state)} data-type={type}>
      {pathname}
    </output>
  );
}

interface RouteOptions {
  readonly api?: RoomApi;
  /** The address the screen opens at, and what the history keeps with it; / by default. */
  readonly at?: string | { readonly pathname: string; readonly state: unknown };
  /** The path of the route that shows `ui`, with its parameters; any address by default. */
  readonly path?: string;
  /** Whether the web runs inside the app of Google Play, which shows no donations. */
  readonly inPlayApp?: boolean;
  /** The account of the device: anonymous and without history by default. */
  readonly account?: AccountOptions;
  /** How the browser takes notices: as jsdom, never, by default. */
  readonly notices?: BrowserNotices;
}

/** A browser that takes no notices, as jsdom. */
export const NO_NOTICES: BrowserNotices = {
  here: () => 'unavailable',
  ask: () => Promise.reject(new Error('the test did not expect the browser to ask')),
  subscribe: () => Promise.reject(new Error('the test did not expect a subscription')),
};

/**
 * Renders `ui` in Spanish, at an address of a router in memory, with the routes of the room
 * server the test gives. `location()` says where the screen went.
 */
export async function renderAtRoute(
  ui: ReactNode,
  {
    api,
    at = '/',
    path = '*',
    inPlayApp = false,
    account = {},
    notices = NO_NOTICES,
  }: RouteOptions = {},
) {
  const i18n = await createI18n('es');
  const preference = soundPreference();
  const rendered = render(
    <I18nextProvider i18n={i18n}>
      <RoomApiProvider api={api ?? fakeRoomApi()}>
        <BrowserNoticesProvider notices={notices}>
          <SoundProvider effects={SILENT} preference={preference}>
            <DonationUrlProvider donationUrl={inPlayApp ? undefined : TEST_DONATION_URL}>
              <TestAccount {...account}>
                <MemoryRouter initialEntries={[at]}>
                  <Routes>
                    <Route path={path} element={ui} />
                    {path !== '*' && <Route path="*" element={null} />}
                  </Routes>
                  <Location />
                </MemoryRouter>
              </TestAccount>
            </DonationUrlProvider>
          </SoundProvider>
        </BrowserNoticesProvider>
      </RoomApiProvider>
    </I18nextProvider>,
  );
  const location = () => rendered.getByTestId('location').textContent;
  const locationState = (): unknown =>
    JSON.parse(rendered.getByTestId('location').dataset.state ?? 'null');
  // REPLACE when the screen took the place of the one before in the history, PUSH when it added one.
  const navigationType = () => rendered.getByTestId('location').dataset.type;
  return { ...rendered, t: i18n.t, i18n, preference, location, locationState, navigationType };
}
