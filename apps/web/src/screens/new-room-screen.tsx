import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { Icon } from '../components/icon.tsx';
import { ScreenHeader } from '../components/screen-header.tsx';
import { useGoHome } from '../navigation/app-history.ts';
import { CreateRoomForm } from './create-room-form.tsx';
import screen from './screen.module.css';
import styles from './home-screen.module.css';

/**
 * /app/new, «Nueva partida»: the step of the start that creates a room, and above its form the way
 * to join one with its code. Its own address, so going back, also with the system back, returns to
 * the home.
 */
export function NewRoomScreen() {
  const { t } = useTranslation();
  const goHome = useGoHome();
  return (
    <div className={`${screen.screen} ${screen.fixed}`}>
      <ScreenHeader
        back={goHome}
        backLabel={t('home.back')}
        title={t('createRoom.title')}
        titleBelow
      />
      <main className={styles.step} data-step="room">
        <Link className={styles.joinRow} to="/join">
          <Icon name="pin" size={22} />
          <span className={styles.joinText}>{t('createRoom.joinLink')}</span>
          <Icon name="chevronRight" size={22} />
        </Link>
        <CreateRoomForm />
      </main>
    </div>
  );
}
