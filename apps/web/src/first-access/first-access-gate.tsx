import type { FirstAccessResponseDto } from '@thelever-app/protocol';
import { type ReactNode, useCallback, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { matchPath, useLocation } from 'react-router';
import { useAccount } from '../account/account-context.tsx';
import { isSignInPath } from '../account/account-paths.ts';
import { HOME_PATH } from '../home-path.ts';
import { ResearchConsentProvider } from '../research/research-consent-context.tsx';
import { ResearchQuestion } from '../research/research-question.tsx';
import { useRoomApi } from '../room/room-api-context.tsx';
import screen from '../screens/screen.module.css';
import { useAccessGate } from '../screens/use-access-gate.tsx';
import { AgeScreen } from './age-screen.tsx';
import { CookieStep } from './cookie-step.tsx';
import { hasAnsweredCookies } from './cookie-consent.ts';
import { LegalScreen } from './legal-screen.tsx';
import { StopScreen } from './stop-screen.tsx';
import { UnderEighteenProvider } from './device-age.tsx';
import { type Inviter, WelcomeScreen } from './welcome-screen.tsx';
import styles from './first-access.module.css';

interface FirstAccessGateProps {
  /** The publisher of the cookie manager of Google; none where there are no cookies to ask about. */
  readonly adsenseClient: string | undefined;
  /** The app, once the first access is done: at the address the person opened. */
  readonly children: ReactNode;
}

/**
 * Every opening of the app goes through here. The room server says where the first access of
 * this device is, and the gate shows its step: the welcome and the age, the stop under the
 * minimum age or in a blocked country, the legal documents, and the cookie manager. Once done,
 * the address the person opened, a link to a room or a dilemma, is the one they reach. Signing in
 * opens before the age, the documents and the cookies, as the account may have them already: once
 * the device signs in or out, the gate asks again. An adult who has not answered the research
 * question is asked it once, after the cookies and before the home: never on the way to a room, a
 * sent game or a league, where the group is waiting.
 */
export function FirstAccessGate({ adsenseClient, children }: FirstAccessGateProps) {
  const { t } = useTranslation();
  const api = useRoomApi();
  const { withAccess, accessCodeScreen } = useAccessGate();
  const { pathname, search } = useLocation();
  const { identity, session } = useAccount();
  // Where the visit came from is in the address the app opened with, not in the ones after it.
  const [openedWith] = useState(() => withInvitationRef(pathname, search));
  // The question follows the first access only where the home is what the person opened.
  const [openedAtHome] = useState(() => pathname === HOME_PATH);
  const [status, setStatus] = useState<FirstAccessResponseDto>();
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [started, setStarted] = useState(false);
  const [inviter, setInviter] = useState<Inviter>();
  const [cookies, setCookies] = useState(hasAnsweredCookies);
  const code = matchPath('/join/:code', pathname)?.params.code;
  const sentGameId = matchPath('/sent/:sentGameId', pathname)?.params.sentGameId;

  useEffect(() => {
    let active = true;
    // A device that signed out goes on with what the account accepted before it is asked anything.
    withAccess(async () => {
      await session.finishSigningOut();
      return api.openApp(openedWith);
    }).then(
      (opened) => {
        if (!active) return;
        if (opened) setStatus(opened);
        else setFailed(true);
      },
      () => active && setFailed(true),
    );
    return () => {
      active = false;
    };
  }, [api, session, withAccess, attempt, openedWith, identity]);

  // Whoever comes from the link of a room, or of a sent game, sees who invites them; without it,
  // the welcome of always.
  const welcoming = status?.step === 'age' && !started;
  useEffect(() => {
    if (!welcoming || (code === undefined && sentGameId === undefined)) return;
    let active = true;
    const preview: Promise<Inviter> =
      code !== undefined
        ? api.previewRoom(code).then(({ hostNickname, hostAvatar }) => ({
            nickname: hostNickname,
            avatar: hostAvatar,
          }))
        : api.previewSentGame(sentGameId!).then(({ sender }) => sender);
    preview.then(
      (inviter) => active && setInviter(inviter),
      () => undefined,
    );
    return () => {
      active = false;
    };
  }, [api, code, sentGameId, welcoming]);

  const cookiesDone = useCallback(() => setCookies(true), []);

  if (accessCodeScreen) return accessCodeScreen;
  if (!status) {
    return (
      <div className={screen.screen}>
        <main className={styles.message} role={failed ? 'alert' : 'status'}>
          {failed ? (
            <>
              <p className={styles.muted}>{t('roomErrors.unknown')}</p>
              <button
                type="button"
                className={styles.primary}
                onClick={() => {
                  setFailed(false);
                  setAttempt((before) => before + 1);
                }}
              >
                {t('firstAccess.retry')}
              </button>
            </>
          ) : (
            <p className={styles.muted}>{t('firstAccess.loading')}</p>
          )}
        </main>
      </div>
    );
  }
  switch (status.step) {
    case 'blocked-country':
    case 'under-minimum-age':
      return <StopScreen reason={status.step} />;
  }
  // The same tree whatever the step: signing in moves the device on, and the screen of the link
  // must stay as it is.
  if (isSignInPath(pathname)) {
    return (
      <UnderEighteenProvider underEighteen={status.underEighteen}>
        <ResearchConsentProvider research={status.research} onChanged={setStatus}>
          {children}
        </ResearchConsentProvider>
      </UnderEighteenProvider>
    );
  }
  switch (status.step) {
    case 'age':
      return started ? (
        <AgeScreen
          monthOfBirthAskedFrom={status.monthOfBirthAskedFrom}
          onDeclared={setStatus}
          onBack={() => setStarted(false)}
        />
      ) : (
        <WelcomeScreen inviter={inviter} onStart={() => setStarted(true)} />
      );
    case 'documents':
      return <LegalScreen status={status} onAccepted={setStatus} afterTheAge={started} />;
    case 'done':
      if (!cookies) {
        return (
          <CookieStep
            adsenseClient={adsenseClient}
            underEighteen={status.underEighteen}
            onDone={cookiesDone}
          />
        );
      }
      return (
        <UnderEighteenProvider underEighteen={status.underEighteen}>
          <ResearchConsentProvider research={status.research} onChanged={setStatus}>
            {status.research && !status.research.answered && pathname === HOME_PATH ? (
              <ResearchQuestion
                research={status.research}
                moment={started && openedAtHome ? 'first-access' : 'app-open'}
                onDone={() => undefined}
              />
            ) : (
              children
            )}
          </ResearchConsentProvider>
        </UnderEighteenProvider>
      );
  }
}

/** What each link a group invites with leads to, and what its first visits say they come from. */
const INVITATION_REFS = [
  ['/sent/:sentGameId', 'sent-game'],
  ['/join/:code', 'room'],
] as const;

/**
 * The query the visit is recorded with: a link to a sent game, or the link or the QR of a room, says
 * nothing of where it came from, so its first visit is marked as coming from a sent game or from a
 * room, unless the link says otherwise.
 */
export function withInvitationRef(pathname: string, search: string): string {
  const [, ref] = INVITATION_REFS.find(([path]) => matchPath(path, pathname) !== null) ?? [];
  if (ref === undefined) return search;
  const query = new URLSearchParams(search);
  if (!query.has('ref')) query.set('ref', ref);
  return `?${query.toString()}`;
}
