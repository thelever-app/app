import type { AvatarDto } from '@thelever-app/protocol';
import { type CSSProperties, useId, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { faceLayerUri, hairLayerUri } from '../avatar/avatar.tsx';
import { COLORS, FACE_IDS, HAIR_IDS } from '../avatar/faces.ts';
import { sameAvatar } from '../avatar/random-avatar.ts';
import styles from './avatar-picker-sheet.module.css';

interface AvatarChoiceProps {
  readonly chosen: AvatarDto;
  /** The avatars the player may not take: those of whoever has the same nickname. */
  readonly taken: readonly AvatarDto[];
  readonly onChange: (avatar: AvatarDto) => void;
}

type Part = 'face' | 'hair';

/**
 * The face or the hair, by tabs, each tile showing only its layer, and the colours, without the
 * avatars the player may not take.
 */
export function AvatarChoice({ chosen, taken, onChange }: AvatarChoiceProps) {
  const { t } = useTranslation();
  const [part, setPart] = useState<Part>('face');
  const panelId = useId();
  const isTaken = (avatar: AvatarDto) => taken.some((other) => sameAvatar(other, avatar));
  // A colour that leaves the chosen avatar taken moves the choice to the first face, or else the first hair, still free.
  const withColor = (color: AvatarDto['color']): AvatarDto => {
    const avatar = { ...chosen, color };
    if (!isTaken(avatar)) return avatar;
    const face = FACE_IDS.find((other) => !isTaken({ ...avatar, face: other }));
    if (face) return { ...avatar, face };
    const hair = HAIR_IDS.find((other) => !isTaken({ ...avatar, hair: other }));
    return hair ? { ...avatar, hair } : avatar;
  };
  const tiles =
    part === 'face'
      ? FACE_IDS.map((face, index) => ({
          key: face,
          avatar: { ...chosen, face },
          label: t('avatarPicker.face', { number: index + 1 }),
          layer: faceLayerUri(face),
          pressed: chosen.face === face,
        }))
      : HAIR_IDS.map((hair, index) => ({
          key: hair,
          avatar: { ...chosen, hair },
          label: t('avatarPicker.hair', { number: index + 1 }),
          layer: hairLayerUri(hair, chosen.color),
          pressed: chosen.hair === hair,
        }));

  return (
    <>
      <div role="tablist" aria-label={t('avatarPicker.parts.label')} className={styles.tabs}>
        {(['face', 'hair'] as const).map((each) => (
          <button
            key={each}
            type="button"
            role="tab"
            className={styles.tab}
            aria-selected={part === each}
            aria-controls={panelId}
            onClick={() => setPart(each)}
          >
            {t(`avatarPicker.parts.${each}`)}
          </button>
        ))}
      </div>
      <div
        id={panelId}
        role="tabpanel"
        className={styles.tiles}
        aria-label={t(`avatarPicker.parts.${part}`)}
        data-part={part}
      >
        {tiles.map(({ key, avatar, label, layer, pressed }) => (
          <button
            key={key}
            type="button"
            className={styles.tile}
            aria-label={label}
            aria-pressed={pressed}
            disabled={isTaken(avatar)}
            onClick={() => onChange(avatar)}
          >
            <img alt="" src={layer} />
          </button>
        ))}
      </div>
      <div className={styles.colors} role="group" aria-label={t('avatarPicker.title')}>
        {COLORS.map((color) => (
          <button
            key={color}
            type="button"
            className={styles.color}
            style={{ '--swatch': `var(--color-player-${color})` } as CSSProperties}
            aria-label={t(`avatarPicker.colors.${color}`)}
            aria-pressed={chosen.color === color}
            onClick={() => onChange(withColor(color))}
          />
        ))}
      </div>
    </>
  );
}
