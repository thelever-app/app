import type { AvatarDto } from '@thelever-app/protocol';
import { type CSSProperties } from 'react';
import { useTranslation } from 'react-i18next';
import { faceUri } from '../avatar/avatar.tsx';
import { COLORS, FACE_IDS } from '../avatar/faces.ts';
import { sameAvatar } from '../avatar/random-avatar.ts';
import styles from './avatar-picker-sheet.module.css';

interface AvatarChoiceProps {
  readonly chosen: AvatarDto;
  /** The avatars the player may not take: those of whoever has the same nickname. */
  readonly taken: readonly AvatarDto[];
  readonly onChange: (avatar: AvatarDto) => void;
}

/** The faces in the colour chosen and the colours, without the avatars the player may not take. */
export function AvatarChoice({ chosen, taken, onChange }: AvatarChoiceProps) {
  const { t } = useTranslation();
  const isTaken = (avatar: AvatarDto) => taken.some((other) => sameAvatar(other, avatar));
  // A colour that leaves the chosen face taken moves the choice to the first face still free.
  const withColor = (color: AvatarDto['color']): AvatarDto => {
    if (!isTaken({ ...chosen, color })) return { ...chosen, color };
    const face = FACE_IDS.find((other) => !isTaken({ face: other, color })) ?? chosen.face;
    return { face, color };
  };

  return (
    <>
      <div className={styles.faces} role="group" aria-label={t('avatarPicker.title')}>
        {FACE_IDS.map((face, index) => {
          const avatar = { face, color: chosen.color };
          return (
            <button
              key={face}
              type="button"
              className={styles.face}
              aria-label={t('avatarPicker.face', { number: index + 1 })}
              aria-pressed={chosen.face === face}
              disabled={isTaken(avatar)}
              onClick={() => onChange(avatar)}
            >
              <img alt="" src={faceUri(face)} />
            </button>
          );
        })}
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
