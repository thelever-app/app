import { type FormEvent, useCallback, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useLocation, useNavigate } from 'react-router';
import mascotCelebrating from '../assets/brand/mascot-celebrating.svg';
import mascotDoubting from '../assets/brand/mascot-doubting.svg';
import screen from '../screens/screen.module.css';
import type { AccountSession, SignInOutcome } from '../identity/firebase-account.ts';
import { useAccount } from './account-context.tsx';
import { SIGN_IN_PATH, signInReturn } from './account-paths.ts';
import { EmailField, isEmail } from './email-field.tsx';
import type { SignInState } from './sign-in-screen.tsx';
import styles from './account.module.css';

type Opening = SignInOutcome | { readonly kind: 'opening' } | { readonly kind: 'failed' };

/**
 * Each link opens once per session of the page: opening it again, as when the screen is drawn
 * anew once the device signed in, would find it used.
 */
const openings = new WeakMap<AccountSession, Map<string, Promise<SignInOutcome>>>();

function openOnce(session: AccountSession, link: string): Promise<SignInOutcome> {
  const ofTheSession = openings.get(session) ?? new Map<string, Promise<SignInOutcome>>();
  openings.set(session, ofTheSession);
  const opened = ofTheSession.get(link) ?? session.openLink(link);
  ofTheSession.set(link, opened);
  return opened;
}

/**
 * /sign-in/link: where the link of the email opens the app. It signs in, or creates the account,
 * and says which; a used or old link asks for another, and a link opened on another device asks
 * for the email first. «Seguir» goes back to where the player opened the sign-in.
 */
export function SignInLinkScreen() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { session, changed } = useAccount();
  const { pathname, search } = useLocation();
  const [link] = useState(() => `${window.location.origin}${pathname}${search}`);
  const [opening, setOpening] = useState<Opening>({ kind: 'opening' });
  const [email, setEmail] = useState('');
  const [pending, setPending] = useState(false);

  const apply = useCallback(
    (result: SignInOutcome) => {
      setOpening(result);
      if (result.kind === 'created' || result.kind === 'signed-in') changed();
    },
    [changed],
  );

  useEffect(() => {
    let active = true;
    openOnce(session, link).then(
      (result) => active && apply(result),
      () => active && setOpening({ kind: 'failed' }),
    );
    return () => {
      active = false;
    };
  }, [session, link, apply]);

  const toTheForm = (state: SignInState = {}) =>
    void navigate(SIGN_IN_PATH, { replace: true, state: { returnTo: signInReturn(), ...state } });

  const sendAgain = async () => {
    const waiting = session.waitingEmail();
    if (waiting === undefined) return toTheForm();
    setPending(true);
    try {
      await session.sendLink(waiting);
      toTheForm({ sentTo: waiting });
    } catch {
      setOpening({ kind: 'failed' });
    } finally {
      setPending(false);
    }
  };

  const confirm = async (event: FormEvent) => {
    event.preventDefault();
    if (!isEmail(email)) return;
    setPending(true);
    await session.openLink(link, email.trim()).then(apply, () => setOpening({ kind: 'failed' }));
    setPending(false);
  };

  switch (opening.kind) {
    case 'opening':
      return (
        <div className={screen.screen}>
          <main className={styles.step} role="status">
            <div className={styles.outcome}>
              <p className={styles.lead}>{t('account.opening')}</p>
            </div>
          </main>
        </div>
      );
    case 'created':
    case 'signed-in':
      return (
        <div className={screen.screen}>
          <main className={styles.step}>
            <div className={styles.outcome} role="status">
              <img src={mascotCelebrating} alt="" width={120} height={120} />
              <h1 className={styles.title}>
                {opening.kind === 'created' ? t('account.created') : t('account.signedIn')}
              </h1>
              <p className={styles.lead}>{opening.email}</p>
            </div>
            <div className={styles.actions}>
              <button
                type="button"
                className={styles.primary}
                onClick={() => void navigate(signInReturn(), { replace: true })}
              >
                {t('account.continue')}
              </button>
            </div>
          </main>
        </div>
      );
    case 'expired':
      return (
        <div className={screen.screen}>
          <main className={styles.step}>
            <div className={styles.outcome} role="alert">
              <img src={mascotDoubting} alt="" width={120} height={120} />
              <h1 className={styles.title}>{t('account.expired.title')}</h1>
              <p className={styles.lead}>{t('account.expired.text')}</p>
            </div>
            <div className={styles.actions}>
              <button
                type="button"
                className={styles.primary}
                disabled={pending}
                onClick={() => void sendAgain()}
              >
                {t('account.expired.again')}
              </button>
              <button type="button" className={styles.secondary} onClick={() => toTheForm()}>
                {t('account.expired.otherEmail')}
              </button>
            </div>
          </main>
        </div>
      );
    case 'email-needed':
      return (
        <div className={screen.screen}>
          <form className={styles.step} onSubmit={(event) => void confirm(event)}>
            <h1 className={styles.title}>{t('account.confirm.title')}</h1>
            <p className={styles.lead}>{t('account.confirm.text')}</p>
            <EmailField email={email} onChange={setEmail} />
            <div className={styles.actions}>
              <button
                type="submit"
                className={styles.primary}
                disabled={!isEmail(email) || pending}
              >
                {isEmail(email) ? t('account.confirm.enter') : t('account.form.missing')}
              </button>
            </div>
          </form>
        </div>
      );
    case 'failed':
      return (
        <div className={screen.screen}>
          <main className={styles.step}>
            <div className={styles.outcome} role="alert">
              <img src={mascotDoubting} alt="" width={120} height={120} />
              <p className={styles.lead}>{t('roomErrors.unknown')}</p>
            </div>
            <div className={styles.actions}>
              <button type="button" className={styles.secondary} onClick={() => toTheForm()}>
                {t('account.retry')}
              </button>
            </div>
          </main>
        </div>
      );
  }
}
