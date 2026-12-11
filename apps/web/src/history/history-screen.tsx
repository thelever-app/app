import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import mascotWaving from '../assets/brand/mascot-waving.svg';
import { useAccount } from '../account/account-context.tsx';
import { historyEntryPath } from '../account/account-paths.ts';
import { SignInNotice } from '../account/sign-in-notice.tsx';
import { Icon } from '../components/icon.tsx';
import screen from '../screens/screen.module.css';
import { SettingsHeader } from '../settings/settings-header.tsx';
import { SETTINGS_PATH } from '../settings/settings-paths.ts';
import { playedOn } from './played-on.ts';
import styles from './history.module.css';

/**
 * /history: the games the device keeps, the latest first, each with when, the place and the
 * variant of its room. Without an account, a notice that they are only on this device, with the
 * way to sign in.
 */
export function HistoryScreen() {
  const { t, i18n } = useTranslation();
  const { history } = useAccount();
  const [now] = useState(() => new Date());

  return (
    <div className={screen.screen}>
      <SettingsHeader title={t('history.title')} back={SETTINGS_PATH} />
      {history.length === 0 ? (
        <main className={styles.empty}>
          <img src={mascotWaving} alt="" width={120} height={120} />
          <p className={styles.emptyTitle}>{t('history.empty.title')}</p>
          <p className={styles.muted}>{t('history.empty.text')}</p>
        </main>
      ) : (
        <main className={styles.main}>
          <SignInNotice icon="cloudOff" text={t('history.onlyHere')} />
          <div className={styles.rows}>
            {history.map((entry) => (
              <Link key={entry.gameId} className={styles.row} to={historyEntryPath(entry.gameId)}>
                <span className={styles.rowText}>
                  <span>{t('history.room', { count: entry.playerCount })}</span>
                  <span className={styles.rowDetail}>
                    {[
                      playedOn(entry.playedAt, now, i18n.language, t),
                      t('ranking.position', { position: entry.position }),
                      t(`history.variant.${entry.variant}`),
                    ].join(' · ')}
                  </span>
                </span>
                <Icon name="chevronRight" size={20} />
              </Link>
            ))}
          </div>
        </main>
      )}
    </div>
  );
}
