import { useId, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useNavigate } from 'react-router';
import mascotWaving from '../assets/brand/mascot-waving.svg';
import { Icon } from '../components/icon.tsx';
import { SupportCard, useSupportCard } from '../donations/support-card.tsx';
import { InstallOffer, useInstallOffer } from '../install/install-offer.tsx';
import { SEND_PATH } from '../sent-game/sent-game-paths.ts';
import { YourSentGames } from '../sent-game/your-sent-games.tsx';
import { DailyDilemmas } from '../daily/daily-dilemmas.tsx';
import { ModerationNotices } from '../moderation/moderation-notices.tsx';
import { SETTINGS_PATH } from '../settings/settings-paths.ts';
import { CreateRoomForm } from './create-room-form.tsx';
import screen from './screen.module.css';
import styles from './home-screen.module.css';

/** Creating a room is a step of the start, without an address of its own; the code has /join. */
type Step = 'start' | 'create';

/**
 * /app: «¿Jugamos?», the two ways to play: now, creating a room, whose step also leads to join one
 * with its code; or sending a game to the group. Below them, one notice at most: to install the
 * app, or else to support it.
 */
export function HomeScreen() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const playLiveHintId = useId();
  const sendHintId = useId();
  const [step, setStep] = useState<Step>('start');
  const install = useInstallOffer();
  const support = useSupportCard();
  const back = (
    <button
      type="button"
      className={styles.back}
      aria-label={t('home.back')}
      onClick={() => setStep('start')}
    >
      <Icon name="arrowBack" />
    </button>
  );

  if (step === 'create') {
    return (
      <div className={screen.screen}>
        <div className={styles.step} data-step="create">
          {back}
          <h1 className={styles.stepTitle}>{t('createRoom.title')}</h1>
          <Link className={styles.joinRow} to="/join">
            <Icon name="pin" size={22} />
            <span className={styles.joinText}>
              {t('createRoom.joinQuestion')}{' '}
              <span className={styles.joinLink}>{t('createRoom.joinLink')}</span>
            </span>
          </Link>
          <CreateRoomForm />
        </div>
      </div>
    );
  }

  // The start spans the whole window, with the header of the public web, so the app reads as part
  // of it; what is below it keeps the column of the app.
  return (
    <div className={screen.screen} data-layout="wide">
      <header className={styles.header}>
        {/* As on the public web, the logo takes to its home: a page of its own, not of the app. */}
        <a className={styles.brand} href="/">
          <img src={mascotWaving} alt="" width={32} height={32} />
          TheLever.app
        </a>
        <Link className={styles.settings} to={SETTINGS_PATH} aria-label={t('appSettings.open')}>
          <Icon name="settings" />
        </Link>
      </header>
      <div aria-hidden="true" className={styles.stripe} />
      <main className={styles.main} data-column>
        <h1 className={styles.title}>{t('home.title')}</h1>
        <div role="group" aria-label={t('home.waysToPlay')} className={styles.ways}>
          <button
            type="button"
            className={styles.playLive}
            aria-describedby={playLiveHintId}
            onClick={() => setStep('create')}
          >
            <span aria-hidden="true" className={styles.wayIcon}>
              <Icon name="playArrow" size={24} />
            </span>
            <span className={styles.buttonText}>
              {t('home.playLive')}
              <span id={playLiveHintId} aria-hidden="true" className={styles.buttonHint}>
                {t('home.playLiveHint')}
              </span>
            </span>
          </button>
          <button
            type="button"
            className={styles.send}
            aria-describedby={sendHintId}
            onClick={() => void navigate(SEND_PATH)}
          >
            <span aria-hidden="true" className={styles.wayIcon}>
              <Icon name="send" size={24} />
            </span>
            <span className={styles.buttonText}>
              {t('home.sendToGroup')}
              <span id={sendHintId} aria-hidden="true" className={styles.buttonHint}>
                {t('home.sendToGroupHint')}
              </span>
            </span>
          </button>
        </div>
        <YourSentGames />
        <DailyDilemmas />
        {install.shown ? <InstallOffer offer={install} /> : <SupportCard card={support} />}
      </main>
      <ModerationNotices />
    </div>
  );
}
