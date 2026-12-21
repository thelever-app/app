import type { AvatarDto } from '@thelever-app/protocol';
import { type CSSProperties, useLayoutEffect, useMemo, useRef } from 'react';
import { createPortal } from 'react-dom';
import { avatarDataUri, faceLayerDataUri, hairLayerDataUri } from '@thelever-app/ui';
import { useAvatarZoom } from './avatar-zoom.ts';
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
  /** Who it is, said by the enlarged avatar where the name is not next to the small one. */
  readonly name?: string | undefined;
}

/** The sizes too small to make out the hair and the face, which grow while they are looked at. */
const ZOOMABLE: ReadonlySet<AvatarSize> = new Set(['xs', 's', 'sm', 'md']);
/** The enlarged avatar, its gap to the small one and to the edges of the screen, in px. */
const ZOOM = 160;
const GAP = 8;
const EDGE = 8;
/** The height of the name under the enlarged avatar, with its gap. */
const NAME = 36;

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
export function Avatar({ avatar, size = 'sm', dimmed = false, name }: AvatarProps) {
  const { face, hair, color } = avatar;
  const src = useMemo(() => avatarUri({ face, hair, color }), [face, hair, color]);
  const style = { '--avatar-color': `var(--color-player-${color})` } as CSSProperties;
  const zoom = useAvatarZoom(ZOOMABLE.has(size));
  return (
    <span
      className={`${styles.avatar} ${styles[size]}`}
      style={style}
      data-dimmed={dimmed || undefined}
      data-face={face}
      data-hair={hair}
      data-color={color}
      {...zoom.handlers}
    >
      <img alt="" src={src} className={styles.face} draggable={false} />
      {zoom.at &&
        createPortal(
          <Enlarged
            at={zoom.at}
            src={src}
            style={style}
            dimmed={dimmed}
            name={name}
            data={{ face, hair, color }}
          />,
          document.body,
        )}
    </span>
  );
}

interface EnlargedProps {
  readonly at: DOMRect;
  readonly src: string;
  readonly style: CSSProperties;
  readonly dimmed: boolean;
  readonly name: string | undefined;
  readonly data: AvatarDto;
}

/** A position kept between the edges of the screen, the nearer one when it does not fit. */
function within(position: number, size: number, screen: number): number {
  return Math.max(EDGE, Math.min(position, screen - size - EDGE));
}

/**
 * The avatar enlarged over the screen, above the small one so the finger that holds it does not
 * cover it, under it when there is no room above, and inside the screen when it fits neither. It
 * grows from the small one and takes no touch.
 */
function Enlarged({ at, src, style, dimmed, name, data }: EnlargedProps) {
  const height = ZOOM + (name ? NAME : 0);
  const centre = at.left + at.width / 2;
  const left = within(centre - ZOOM / 2, ZOOM, window.innerWidth);
  const above = at.top - GAP - height;
  const top = above >= EDGE ? above : within(at.bottom + GAP, height, window.innerHeight);
  const origin = `${centre - left}px ${at.top + at.height / 2 - top}px`;
  // A long name is wider than the avatar: it moves aside to stay inside the screen.
  const label = useRef<HTMLSpanElement>(null);
  useLayoutEffect(() => {
    const pill = label.current;
    if (!pill) return;
    const width = pill.offsetWidth;
    const centred = left + ZOOM / 2 - width / 2;
    pill.style.translate = `${within(centred, width, window.innerWidth) - centred}px 0`;
  }, [left, name]);
  return (
    <div
      className={styles.zoom}
      style={{ ...style, left, top, transformOrigin: origin }}
      aria-hidden="true"
      data-testid="avatar-zoom"
      data-face={data.face}
      data-hair={data.hair}
      data-color={data.color}
    >
      <span className={styles.zoomed} data-dimmed={dimmed || undefined}>
        <img alt="" src={src} className={styles.face} draggable={false} />
      </span>
      {name && (
        <span ref={label} className={styles.zoomName}>
          {name}
        </span>
      )}
    </div>
  );
}
