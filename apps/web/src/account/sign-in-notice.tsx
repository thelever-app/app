import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useLocation } from 'react-router';
import { Icon, type IconName } from '../components/icon.tsx';
import { useAccount } from './account-context.tsx';
import { SIGN_IN_PATH } from './account-paths.ts';
import { signInFrom } from './sign-in-screen.tsx';
import styles from './account.module.css';

interface SignInNoticeProps {
  readonly icon: IconName;
  /** What comes before the way to sign in, if anything. */
  readonly text?: string;
}

/**
 * The way to sign in where what the device keeps is at stake: the end of a game, the history. Only
 * without an account, and until it is closed.
 */
export function SignInNotice({ icon, text }: SignInNoticeProps) {
  const { t } = useTranslation();
  const { email } = useAccount();
  const { pathname, search } = useLocation();
  const [dismissed, setDismissed] = useState(false);
  if (email !== undefined || dismissed) return null;
  return (
    <div className={styles.notice} role="note">
      <Icon name={icon} size={22} />
      <p className={styles.noticeText}>
        {text !== undefined && <>{text} </>}
        <Link className={styles.noticeLink} to={SIGN_IN_PATH} state={signInFrom(pathname, search)}>
          {t('account.signIn')}
        </Link>
      </p>
      <button
        type="button"
        className={styles.dismiss}
        aria-label={t('account.dismiss')}
        onClick={() => setDismissed(true)}
      >
        <Icon name="close" size={18} />
      </button>
    </div>
  );
}
