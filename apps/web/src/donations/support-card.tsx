import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Icon } from '../components/icon.tsx';
import { useDonationUrl } from '../config/donation-url.tsx';
import { useUnderEighteen } from '../first-access/device-age.tsx';
import { closeSupportCard, supportCardClosed } from './support-card-state.ts';
import styles from './donations.module.css';

/** Whether the card to support TheLever shows, with where it leads and how to close it. */
export interface SupportCardState {
  /** The page of the donations, only where the card shows. */
  readonly donationUrl: string | undefined;
  readonly close: () => void;
}

/**
 * Whether the card shows: once closed, it does not come back on the device; nothing for under 18s,
 * nor inside the app of Google Play. The home asks it before showing it, since it shows one notice
 * at most.
 */
export function useSupportCard(): SupportCardState {
  const donationUrl = useDonationUrl();
  const underEighteen = useUnderEighteen();
  const [closed, setClosed] = useState(supportCardClosed);
  return {
    donationUrl: donationUrl && !underEighteen && !closed ? donationUrl : undefined,
    close: () => {
      closeSupportCard();
      setClosed(true);
    },
  };
}

/** The card of the home that invites an adult to support TheLever with a donation, on its page outside the app. */
export function SupportCard({ card }: { readonly card: SupportCardState }) {
  const { t } = useTranslation();
  const { donationUrl } = card;
  if (!donationUrl) return null;
  const link = t('donations.card.link');
  return (
    <aside className={styles.card} aria-label={link}>
      <Icon name="favorite" />
      <div className={styles.text}>
        <strong>{t('donations.card.title')}</strong>
        <span>{t('donations.card.text')}</span>
        <a
          className={styles.support}
          href={donationUrl}
          target="_blank"
          rel="noopener"
          aria-label={t('appSettings.outside', { name: link })}
        >
          {link}
          <Icon name="openInNew" size={18} />
        </a>
      </div>
      <button
        type="button"
        className={styles.close}
        aria-label={t('donations.card.close')}
        onClick={card.close}
      >
        <Icon name="close" size={20} />
      </button>
    </aside>
  );
}
