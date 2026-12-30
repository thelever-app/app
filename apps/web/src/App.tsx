import { Navigate, Route, Routes } from 'react-router';
import { HISTORY_PATH, SIGN_IN_LINK_PATH, SIGN_IN_PATH } from './account/account-paths.ts';
import { SignInLinkScreen } from './account/sign-in-link-screen.tsx';
import { SignInScreen } from './account/sign-in-screen.tsx';
import { HistoryEntryScreen } from './history/history-entry-screen.tsx';
import { HistoryScreen } from './history/history-screen.tsx';
import { FirstAccessGate } from './first-access/first-access-gate.tsx';
import { HOME_PATH, NEW_ROOM_PATH } from './home-path.ts';
import { HomeScreen } from './screens/home-screen.tsx';
import { NewRoomScreen } from './screens/new-room-screen.tsx';
import { JoinCodeScreen } from './screens/join-code-screen.tsx';
import { JoinScreen } from './screens/join-screen.tsx';
import { PlayDilemmaScreen } from './screens/play-dilemma-screen.tsx';
import { VoteAloneScreen } from './vote-alone/vote-alone-screen.tsx';
import { RoomScreen } from './screens/room-screen.tsx';
import { SendScreen } from './sent-game/send-screen.tsx';
import { SentGameScreen } from './sent-game/sent-game-screen.tsx';
import { SEND_PATH } from './sent-game/sent-game-paths.ts';
import { DailyScreen } from './daily/daily-screen.tsx';
import { WorldRankingScreen } from './daily/world-ranking-screen.tsx';
import { CreateLeagueScreen } from './league/create-league-screen.tsx';
import { LeagueScreen } from './league/league-screen.tsx';
import { ComeBackScreen } from './screens/come-back-screen.tsx';
import { IllegalContentScreen } from './moderation/illegal-content-screen.tsx';
import { ContactScreen } from './settings/contact-screen.tsx';
import { CreditsScreen } from './settings/credits-screen.tsx';
import { ResearchScreen } from './research/research-screen.tsx';
import { FundingScreen } from './settings/funding-screen.tsx';
import { NoticesScreen } from './settings/notices-screen.tsx';
import { PermissionsScreen } from './settings/permissions-screen.tsx';
import { YourDataScreen } from './settings/your-data-screen.tsx';
import { SettingsScreen } from './settings/settings-screen.tsx';
import {
  CONTACT_PATH,
  CREDITS_PATH,
  FUNDING_PATH,
  RESEARCH_PATH,
  ILLEGAL_CONTENT_PATH,
  NOTICES_PATH,
  PERMISSIONS_PATH,
  SETTINGS_PATH,
  YOUR_DATA_PATH,
} from './settings/settings-paths.ts';
import { useRememberedHistory } from './navigation/app-history.ts';
import { ManageDilemmaScreen } from './my-dilemmas/manage-dilemma-screen.tsx';
import {
  EditDilemmaScreen,
  MyDilemmasScreen,
  NewDilemmaScreen,
} from './my-dilemmas/my-dilemmas-screen.tsx';
import { MY_DILEMMAS_PATH, NEW_DILEMMA_PATH } from './my-dilemmas/my-dilemmas.ts';
import { TranslationScreen, TranslationsScreen } from './my-dilemmas/translations-screens.tsx';
import type { CatalogAds } from './catalog/ad-banner.tsx';
import { CatalogDilemmaScreen } from './catalog/catalog-dilemma-screen.tsx';
import { CATALOG_PATH } from './catalog/catalog-paths.ts';
import { CatalogRoomScreen, MyDilemmaRoomScreen } from './catalog/catalog-room-screen.tsx';
import { CatalogScreen } from './catalog/catalog-screen.tsx';

/**
 * The addresses of the web. The room, not its game, has the address: it outlives the rematch,
 * and its lobby and its game share it. The app starts at /app: the root of the domain is the home
 * of the public web. A public page of a dilemma leads to /new/:publicId to play it with the group.
 * A game is sent to the group from /send, and its link, /sent/:sentGameId, is the only key to it.
 * The account signs in at /sign-in, where the link of its email opens the app, and the games the
 * device keeps are at /history. The public dilemmas are explored at /catalog.
 * Any other address goes back to the start of the app. Every address waits for the first access
 * of the device, and then opens, but the web form of illegal content, which anyone sends without
 * the app.
 */
interface AppProps {
  readonly adsenseClient?: string | undefined;
  /** The ad unit of the banners of the catalog; none where the app shows no ads. */
  readonly catalogAds?: CatalogAds | undefined;
}

export function App({ adsenseClient, catalogAds }: AppProps) {
  useRememberedHistory();
  return (
    <Routes>
      <Route path={ILLEGAL_CONTENT_PATH} element={<IllegalContentScreen />} />
      <Route
        path="*"
        element={<GatedApp adsenseClient={adsenseClient} catalogAds={catalogAds} />}
      />
    </Routes>
  );
}

function GatedApp({ adsenseClient, catalogAds }: AppProps) {
  return (
    <FirstAccessGate adsenseClient={adsenseClient}>
      <Routes>
        <Route path={HOME_PATH} element={<HomeScreen />} />
        <Route path={NEW_ROOM_PATH} element={<NewRoomScreen />} />
        <Route path="/join" element={<JoinCodeScreen />} />
        <Route path="/join/:code" element={<JoinScreen />} />
        <Route path="/new/:publicId" element={<PlayDilemmaScreen />} />
        <Route path="/vote/:publicId" element={<VoteAloneScreen />} />
        <Route path="/rooms/:roomId" element={<RoomScreen />} />
        <Route path={SEND_PATH} element={<SendScreen />} />
        <Route path="/sent/:sentGameId" element={<SentGameScreen />} />
        <Route path="/daily/:ambience" element={<DailyScreen />} />
        <Route path="/world-ranking" element={<WorldRankingScreen />} />
        <Route path="/leagues/new" element={<CreateLeagueScreen />} />
        <Route path="/league/:leagueId" element={<LeagueScreen />} />
        <Route path="/rooms/:roomId/come-back" element={<ComeBackScreen />} />
        <Route path={SETTINGS_PATH} element={<SettingsScreen adsenseClient={adsenseClient} />} />
        <Route path={FUNDING_PATH} element={<FundingScreen />} />
        <Route path={RESEARCH_PATH} element={<ResearchScreen />} />
        <Route path={CONTACT_PATH} element={<ContactScreen />} />
        <Route path={CREDITS_PATH} element={<CreditsScreen />} />
        <Route path={NOTICES_PATH} element={<NoticesScreen />} />
        <Route
          path={PERMISSIONS_PATH}
          element={<PermissionsScreen adsenseClient={adsenseClient} />}
        />
        <Route path={YOUR_DATA_PATH} element={<YourDataScreen />} />
        <Route path={SIGN_IN_PATH} element={<SignInScreen />} />
        <Route path={SIGN_IN_LINK_PATH} element={<SignInLinkScreen />} />
        <Route path={HISTORY_PATH} element={<HistoryScreen />} />
        <Route path={CATALOG_PATH} element={<CatalogScreen ads={catalogAds} />} />
        <Route path={`${CATALOG_PATH}/:publicId`} element={<CatalogDilemmaScreen />} />
        <Route path={`${CATALOG_PATH}/:publicId/new`} element={<CatalogRoomScreen />} />
        <Route path={MY_DILEMMAS_PATH} element={<MyDilemmasScreen />} />
        <Route path={NEW_DILEMMA_PATH} element={<NewDilemmaScreen />} />
        <Route path={`${MY_DILEMMAS_PATH}/:dilemmaId`} element={<ManageDilemmaScreen />} />
        <Route path={`${MY_DILEMMAS_PATH}/:dilemmaId/edit`} element={<EditDilemmaScreen />} />
        <Route path={`${MY_DILEMMAS_PATH}/:dilemmaId/new`} element={<MyDilemmaRoomScreen />} />
        <Route
          path={`${MY_DILEMMAS_PATH}/:dilemmaId/translations`}
          element={<TranslationsScreen />}
        />
        <Route
          path={`${MY_DILEMMAS_PATH}/:dilemmaId/translations/:translation`}
          element={<TranslationScreen />}
        />
        <Route path={`${HISTORY_PATH}/:gameId`} element={<HistoryEntryScreen />} />
        <Route path="*" element={<Navigate to={HOME_PATH} replace />} />
      </Routes>
    </FirstAccessGate>
  );
}
