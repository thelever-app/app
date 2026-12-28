import { useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Icon } from '../components/icon.tsx';
import { HOME_PATH } from '../home-path.ts';
import { useRoomApi } from '../room/room-api-context.tsx';
import { shareWithLink } from '../sent-game/share-sent-game.ts';
import end from './end-screen.module.css';
import styles from './share-the-lever.module.css';

/** Where whoever gets the message starts: the start of the app, saying the end of a game sent them. */
function theLeverLink(): string {
  return `${window.location.origin}${HOME_PATH}?ref=room-end`;
}

/**
 * «Compartir TheLever»: a message about the game, with a link to its start, for another group of the
 * player, with the share sheet of the device or, where there is none, copied, which it says. It says
 * nothing of the room, its players or their votes, and the player stays in the room. The product
 * analytics counts that they chose to share it and how it ended, never who it was sent to: once
 * each time, so a tap while the share sheet is still open does nothing.
 */
export function ShareTheLever() {
  const { t } = useTranslation();
  const api = useRoomApi();
  const [copied, setCopied] = useState(false);
  const sharing = useRef(false);
  const share = async () => {
    if (sharing.current) return;
    sharing.current = true;
    const shared = await shareWithLink(t('end.shareTheLever.message'), theLeverLink());
    sharing.current = false;
    if (shared === 'copied') setCopied(true);
    api.theLeverShared({ moment: 'game-end', outcome: shared }).catch(() => undefined);
  };
  return (
    <>
      <button type="button" className={styles.share} onClick={() => void share()}>
        <Icon name={copied ? 'checkCircle' : 'iosShare'} size={18} />
        <span className={copied ? undefined : styles.text}>
          {copied ? t('gameMenu.copied') : t('end.shareTheLever.button')}
        </span>
      </button>
      {/* Out of the button, whose content a screen reader does not announce as it changes. */}
      <span role="status" className={end.hidden}>
        {copied && t('gameMenu.copied')}
      </span>
    </>
  );
}
