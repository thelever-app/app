import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Icon } from '../components/icon.tsx';
import { useDonationUrl } from '../config/donation-url.tsx';
import { useUnderEighteen } from '../first-access/device-age.tsx';
import { invitesToDonate } from './invitation-draw.ts';
import styles from './donations.module.css';

/**
 * Whether the end of the game invites an adult to support TheLever, in one game in three, drawn
 * once when the end shows. Never for under 18s, nor inside the app of Google Play.
 */
export function useSupportInvitation(random?: () => number): boolean {
  const donationUrl = useDonationUrl();
  const underEighteen = useUnderEighteen();
  const [invited] = useState(() => invitesToDonate(random));
  return Boolean(donationUrl) && !underEighteen && invited;
}

interface SupportLineProps {
  /** Where the draw comes from; chance, but for the tests. */
  readonly random?: () => number;
}

/** The line of the end of the game that invites to support TheLever, when the draw picks the game. */
export function SupportLine({ random }: SupportLineProps) {
  const invited = useSupportInvitation(random);
  return invited ? <SupportLink /> : null;
}

/** The link of the line to support TheLever, for an end of the game that drew the invitation. */
export function SupportLink() {
  const { t } = useTranslation();
  const donationUrl = useDonationUrl();
  if (!donationUrl) return null;
  const line = t('donations.line');
  return (
    <a
      className={styles.line}
      href={donationUrl}
      target="_blank"
      rel="noopener"
      aria-label={t('appSettings.outside', { name: line })}
    >
      <Icon name="favorite" size={18} />
      {line}
    </a>
  );
}
