import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Icon } from '../components/icon.tsx';
import { useDonationUrl } from '../config/donation-url.tsx';
import { useUnderEighteen } from '../first-access/device-age.tsx';
import { closeSupportCard, supportCardClosed } from './support-card-state.ts';
import { HomeNotice, homeNoticeAction } from '../screens/home-notice.tsx';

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
  const title = t('donations.card.title');
  return (
    <HomeNotice
      label={title}
      icon="favorite"
      title={title}
      text={t('donations.card.text')}
      action={
        <a
          className={homeNoticeAction}
          href={donationUrl}
          target="_blank"
          rel="noopener"
          aria-label={t('appSettings.outside', { name: t('donations.card.link') })}
        >
          {t('donations.card.link')}
          <Icon name="openInNew" size={18} />
        </a>
      }
      closeLabel={t('donations.card.close')}
      onClose={card.close}
    />
  );
}
