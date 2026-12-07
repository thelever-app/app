import { useTranslation } from 'react-i18next';
import { TrackEndIllustration } from '../components/refusal-screen.tsx';
import { IpGeolocationCredit } from './ip-geolocation-credit.tsx';
import { MessageScreen } from './message-screen.tsx';
import styles from './first-access.module.css';

interface StopScreenProps {
  /** Under the minimum age of the region, for good on this device; or in a blocked country. */
  readonly reason: 'under-minimum-age' | 'blocked-country';
}

/** Where the first access stops: nothing of the app is reachable from here, on purpose. */
export function StopScreen({ reason }: StopScreenProps) {
  const { t } = useTranslation();
  const key = reason === 'blocked-country' ? 'firstAccess.country' : 'firstAccess.underage';
  return (
    <MessageScreen
      role="alert"
      icon="publicOff"
      illustration={reason === 'under-minimum-age' ? <TrackEndIllustration /> : undefined}
      title={t(`${key}.title`)}
      text={t(`${key}.text`)}
    >
      {reason === 'blocked-country' && (
        <a className={styles.link} href={`mailto:privacidad@thelever.app`}>
          {t('firstAccess.country.contact')}
        </a>
      )}
      {/* Both stops come from the region of the device: its country, or its minimum age. */}
      <IpGeolocationCredit className={styles.attribution} />
    </MessageScreen>
  );
}
