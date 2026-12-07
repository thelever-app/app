import { useTranslation } from 'react-i18next';
import { MessageScreen } from '../first-access/message-screen.tsx';
import { HOME_PATH } from '../home-path.ts';
import buttons from '../styles/buttons.module.css';

/**
 * The deletion is asked for: the device already keeps nothing of the player. Going back opens the
 * app again from the start, as on a new device.
 */
export function DataDeletedScreen() {
  const { t } = useTranslation();
  return (
    <MessageScreen
      role="status"
      icon="check"
      title={t('dataDeleted.title')}
      text={t('dataDeleted.text')}
    >
      <button
        type="button"
        className={`${buttons.primary} ${buttons.full}`}
        onClick={() => window.location.assign(HOME_PATH)}
      >
        {t('dataDeleted.home')}
      </button>
    </MessageScreen>
  );
}
