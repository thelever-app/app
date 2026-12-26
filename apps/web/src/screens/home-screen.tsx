import { useId } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useNavigate } from 'react-router';
import mascotWaving from '../assets/brand/mascot-waving.svg';
import { useAccount } from '../account/account-context.tsx';
import { SIGN_IN_PATH } from '../account/account-paths.ts';
import { signInFrom } from '../account/sign-in-screen.tsx';
import account from '../account/account.module.css';
import { Icon } from '../components/icon.tsx';
import { SupportCard, useSupportCard } from '../donations/support-card.tsx';
import { HOME_PATH, NEW_ROOM_PATH } from '../home-path.ts';
import { InstallOffer, useInstallOffer } from '../install/install-offer.tsx';
import { SEND_PATH } from '../sent-game/sent-game-paths.ts';
import { YourSentGames } from '../sent-game/your-sent-games.tsx';
import { DailyDilemmas } from '../daily/daily-dilemmas.tsx';
import { ModerationNotices } from '../moderation/moderation-notices.tsx';
import { DilemmasBlock } from '../catalog/dilemmas-block.tsx';
import { useOpenedFromANotice } from '../reminder/opened-from-a-notice.ts';
import { SETTINGS_PATH } from '../settings/settings-paths.ts';
import screen from './screen.module.css';
import styles from './home-screen.module.css';

/**
 * /app, in three blocks. «Con tu grupo»: playing live, whose step creates a room or leads to join
 * one with its code, or sending a game to the group, and the sent games of the device. «Dilema del
 * día»: today's daily dilemma and the leagues of the device. «Dilemas»: the catalog, the player's
 * own dilemmas and creating one. Below them, one notice at most: to install the app, or else to
 * support it.
 */
export function HomeScreen() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const withYourGroupId = useId();
  const playLiveHintId = useId();
  const sendHintId = useId();
  const install = useInstallOffer();
  const support = useSupportCard();
  const { email } = useAccount();
  useOpenedFromANotice();

  // The start spans the whole window, with the header of the public web, so the app reads as part
  // of it; what is below it keeps the column of the app.
  return (
    <div className={screen.screen} data-layout="wide">
      <header className={styles.header}>
        {/* The logo takes to the start of the app, not to the public web: nobody leaves by it. */}
        <Link className={styles.brand} to={HOME_PATH} replace>
          <img src={mascotWaving} alt="" width={32} height={32} />
          TheLever.app
        </Link>
        {email === undefined && (
          <Link className={account.pill} to={SIGN_IN_PATH} state={signInFrom(HOME_PATH)}>
            <Icon name="accountCircle" size={22} />
            {t('account.enter')}
          </Link>
        )}
        <Link className={styles.settings} to={SETTINGS_PATH} aria-label={t('appSettings.open')}>
          <Icon name="settings" />
        </Link>
      </header>
      <div aria-hidden="true" className={styles.stripe} />
      <main className={styles.main} data-column>
        {/* The blocks title what is seen; the name of the app heads the page for whoever reads it. */}
        <h1 className={styles.hidden}>TheLever</h1>
        <section aria-labelledby={withYourGroupId} className={styles.block}>
          <h2 id={withYourGroupId} className={styles.blockTitle}>
            {t('home.withYourGroup')}
          </h2>
          <div className={styles.ways}>
            <button
              type="button"
              className={styles.way}
              data-way="live"
              aria-describedby={playLiveHintId}
              onClick={() => void navigate(NEW_ROOM_PATH)}
            >
              <span aria-hidden="true" className={styles.wayIcon}>
                <Icon name="playArrow" size={22} />
              </span>
              <span className={styles.wayText}>
                {t('home.playLive')}
                <span id={playLiveHintId} aria-hidden="true" className={styles.wayHint}>
                  {t('home.playLiveHint')}
                </span>
              </span>
            </button>
            <button
              type="button"
              className={styles.way}
              data-way="send"
              aria-describedby={sendHintId}
              onClick={() => void navigate(SEND_PATH)}
            >
              <span aria-hidden="true" className={styles.wayIcon}>
                <Icon name="forum" size={20} />
              </span>
              <span className={styles.wayText}>
                {t('home.sendToGroup')}
                <span id={sendHintId} aria-hidden="true" className={styles.wayHint}>
                  {t('home.sendToGroupHint')}
                </span>
              </span>
            </button>
          </div>
          <YourSentGames />
        </section>
        <DailyDilemmas />
        <DilemmasBlock />
        {install.shown ? <InstallOffer offer={install} /> : <SupportCard card={support} />}
      </main>
      <ModerationNotices />
    </div>
  );
}
