import type { AvatarDto } from '@thelever-app/protocol';
import { type CSSProperties, useMemo } from 'react';
import { avatarDataUri, faceLayerDataUri, hairLayerDataUri } from '@thelever-app/ui';
import styles from './avatar.module.css';

/**
 * xs (28 px) for the predictions, the chips and the dialogs of the game, s (32 px) for its strip and
 * its lists, sm for the lobby, md for the picker, lg (64 px) for the avatar the player enters with,
 * xl (72 px) for the avatar being chosen in the picker, xxl (104 px) for who won a title of the game.
 */
export type AvatarSize = 'xs' | 's' | 'sm' | 'md' | 'lg' | 'xl' | 'xxl';

interface AvatarProps {
  readonly avatar: AvatarDto;
  readonly size?: AvatarSize;
  /** Dimmed while the player is disconnected. */
  readonly dimmed?: boolean;
}

/** Each drawing is generated once: the same avatar draws the same everywhere. */
const drawings = new Map<string, string>();

function drawn(key: string, draw: () => string): string {
  const cached = drawings.get(key);
  if (cached) return cached;
  const uri = draw();
  drawings.set(key, uri);
  return uri;
}

/** The whole avatar as an image, with the skin and the clothes in the colour of the player. */
export function avatarUri({ face, hair, color }: AvatarDto): string {
  return drawn(`${face}|${hair}|${color}`, () => avatarDataUri({ face, hair, color }));
}

/** Only the face, for its tile in the picker. */
export function faceLayerUri(face: AvatarDto['face']): string {
  return drawn(face, () => faceLayerDataUri(face));
}

/** Only the hair, on a head in the colour of the player, for its tile in the picker. */
export function hairLayerUri(hair: AvatarDto['hair'], color: AvatarDto['color']): string {
  return drawn(`${hair}|${color}`, () => hairLayerDataUri(hair, color));
}

/** A player's avatar on their colour. Decorative: the name next to it says who it is. */
export function Avatar({ avatar, size = 'sm', dimmed = false }: AvatarProps) {
  const { face, hair, color } = avatar;
  const src = useMemo(() => avatarUri({ face, hair, color }), [face, hair, color]);
  const style = { '--avatar-color': `var(--color-player-${color})` } as CSSProperties;
  return (
    <span
      className={`${styles.avatar} ${styles[size]}`}
      style={style}
      data-dimmed={dimmed || undefined}
      data-face={face}
      data-hair={hair}
      data-color={color}
    >
      <img alt="" src={src} className={styles.face} />
    </span>
  );
}
