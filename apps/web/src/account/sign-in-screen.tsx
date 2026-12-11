import { type FormEvent, useEffect, useState } from 'react';
import { Trans, useTranslation } from 'react-i18next';
import { useLocation } from 'react-router';
import mascotWaiting from '../assets/brand/mascot-waiting.svg';
import { Icon } from '../components/icon.tsx';
import { ScreenHeader } from '../components/screen-header.tsx';
import { HOME_PATH } from '../home-path.ts';
import screen from '../screens/screen.module.css';
import { useAccount } from './account-context.tsx';
import { rememberSignInReturn } from './account-paths.ts';
import { EmailField, isEmail } from './email-field.tsx';
import styles from './account.module.css';

/** How long the link waits before it can be sent again. */
export const RESEND_SECONDS = 30;

/** What the history keeps with the sign-in: where the player opened it from. */
export interface SignInState {
  readonly returnTo?: string;
  /** From the link that expired: the email it was sent to, already sent again. */
  readonly sentTo?: string;
}

/** The history state that opens the sign-in from the address the player is at. */
export function signInFrom(pathname: string, search = ''): SignInState {
  return { returnTo: `${pathname}${search}` };
}

/**
 * /sign-in: the email the link is sent to, with what it is used for, and then the wait for the
 * link, which shows where it went and can be sent again after a while. Where the player came
 * from is remembered, as the link opens the app in another page.
 */
export function SignInScreen() {
  const { t } = useTranslation();
  const { session } = useAccount();
  const state = (useLocation().state ?? {}) as SignInState;
  const returnTo = state.returnTo ?? HOME_PATH;
  const [email, setEmail] = useState(state.sentTo ?? '');
  const [sentTo, setSentTo] = useState(state.sentTo);
  const [pending, setPending] = useState(false);
  const [failed, setFailed] = useState(false);
  const [left, setLeft] = useState(RESEND_SECONDS);

  useEffect(() => {
    if (sentTo === undefined || left <= 0) return;
    const tick = setTimeout(() => setLeft(left - 1), 1000);
    return () => clearTimeout(tick);
  }, [sentTo, left]);

  const send = async (to: string) => {
    setPending(true);
    setFailed(false);
    try {
      await session.sendLink(to);
      rememberSignInReturn(returnTo);
      setSentTo(to);
      setLeft(RESEND_SECONDS);
    } catch {
      setFailed(true);
    } finally {
      setPending(false);
    }
  };

  const onSubmit = (event: FormEvent) => {
    event.preventDefault();
    if (isEmail(email)) void send(email.trim());
  };

  const error = failed && (
    <p role="alert" className={styles.error}>
      {t('account.sendFailed')}
    </p>
  );

  if (sentTo !== undefined) {
    const time = `${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}`;
    return (
      <div className={screen.screen}>
        <ScreenHeader back={returnTo} backLabel={t('account.back')} />
        <main className={styles.step}>
          <img src={mascotWaiting} alt="" width={96} height={96} />
          <h1 className={styles.title}>{t('account.check.title')}</h1>
          <p className={styles.lead}>
            <Trans
              i18nKey="account.check.text"
              values={{ email: sentTo }}
              components={{ strong: <strong /> }}
            />
          </p>
          <button type="button" className={styles.link} onClick={() => setSentTo(undefined)}>
            {t('account.check.change')}
          </button>
          <p className={styles.note}>
            <Icon name="info" size={18} />
            <span>{t('account.check.spam')}</span>
          </p>
          {error}
          <div className={styles.actions}>
            <button
              type="button"
              className={styles.secondary}
              disabled={left > 0 || pending}
              onClick={() => void send(sentTo)}
            >
              {left > 0 ? t('account.check.resendIn', { time }) : t('account.check.resend')}
            </button>
          </div>
        </main>
      </div>
    );
  }

  const ready = isEmail(email);
  return (
    <div className={screen.screen}>
      <ScreenHeader back={returnTo} backLabel={t('account.back')} />
      <form className={styles.step} onSubmit={onSubmit}>
        <h1 className={styles.title}>{t('account.form.title')}</h1>
        <EmailField email={email} onChange={setEmail} />
        <p className={styles.note}>
          <Icon name="lock" size={18} />
          <span>{t('account.form.use')}</span>
        </p>
        {error}
        <div className={styles.actions}>
          <button type="submit" className={styles.primary} disabled={!ready || pending}>
            {ready ? t('account.form.send') : t('account.form.missing')}
          </button>
        </div>
      </form>
    </div>
  );
}
