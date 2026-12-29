import { GAP_MARKER } from '@thelever-app/protocol';
import { useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Icon } from '../components/icon.tsx';
import { shareWithLink } from '../sent-game/share-sent-game.ts';
import { dilemmaLink, type LinkedDilemma } from './dilemma-link.ts';
import styles from './share-dilemma.module.css';

interface ShareDilemmaProps {
  /** The dilemma as the screen shows it: its question may have the gap "someone in the group". */
  readonly dilemma: LinkedDilemma & { readonly text: string };
  /** What the gap reads as in the message, where no group is playing. */
  readonly someone: string;
}

/**
 * «Compartir el dilema»: the question of the dilemma with its link, for anyone the player chooses,
 * with the share sheet of the device or, where there is none, copied, which it says. Nothing of the
 * player goes with it, neither their vote, and the player stays where they were. A tap while the
 * share sheet is still open does nothing.
 */
export function ShareDilemma({ dilemma, someone }: ShareDilemmaProps) {
  const { t } = useTranslation();
  const [copied, setCopied] = useState(false);
  const sharing = useRef(false);
  const share = async () => {
    if (sharing.current) return;
    sharing.current = true;
    const shared = await shareWithLink(
      dilemma.text.replaceAll(GAP_MARKER, someone),
      dilemmaLink(dilemma, window.location.origin),
    );
    sharing.current = false;
    if (shared === 'copied') setCopied(true);
  };
  return (
    <>
      <button type="button" className={styles.share} onClick={() => void share()}>
        <Icon name={copied ? 'checkCircle' : 'iosShare'} size={20} />
        {copied ? t('gameMenu.copied') : t('shareDilemma.button')}
      </button>
      {/* Out of the button, whose content a screen reader does not announce as it changes. */}
      <span role="status" className={styles.hidden}>
        {copied && t('gameMenu.copied')}
      </span>
    </>
  );
}

/**
 * Whether anyone who opens the link of a dilemma can vote it alone: one for adults or compromising
 * is never voted alone by a link, so its link is not shared.
 */
export function canBeShared(dilemma: {
  readonly minimumAge: 16 | 18;
  readonly compromising: boolean;
}): boolean {
  return dilemma.minimumAge !== 18 && !dilemma.compromising;
}
