import type { AvatarDto } from '@thelever-app/protocol';
import { Dialog } from 'radix-ui';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Avatar } from '../avatar/avatar.tsx';
import { Icon } from '../components/icon.tsx';
import { sameAvatar } from '../avatar/random-avatar.ts';
import { AvatarChoice } from './avatar-choice.tsx';
import styles from './avatar-picker-sheet.module.css';
import sheet from './sheet.module.css';

interface AvatarPickerSheetProps {
  readonly current: AvatarDto;
  /** The avatars the player may not take: those of whoever has the same nickname. */
  readonly taken: readonly AvatarDto[];
  readonly onChoose: (avatar: AvatarDto) => void;
  readonly onClose: () => void;
}

/** The player picks a face, a hair and a colour, but none that someone with the same nickname has. */
export function AvatarPickerSheet({ current, taken, onChoose, onClose }: AvatarPickerSheetProps) {
  const { t } = useTranslation();
  const [chosen, setChosen] = useState<AvatarDto>(current);
  const isTaken = taken.some((other) => sameAvatar(other, chosen));

  return (
    <Dialog.Root open onOpenChange={(open) => !open && onClose()}>
      <Dialog.Portal>
        <Dialog.Overlay className={sheet.overlay} />
        <Dialog.Content className={`${sheet.sheet} ${sheet.roomy}`}>
          <div aria-hidden="true" className={sheet.handle} />
          <div className={sheet.top}>
            <div className={styles.heading}>
              <Avatar avatar={chosen} size="xl" />
              <Dialog.Title className={sheet.title}>{t('avatarPicker.title')}</Dialog.Title>
            </div>
            <Dialog.Close className={sheet.close} aria-label={t('avatarPicker.close')}>
              <Icon name="close" />
            </Dialog.Close>
          </div>
          <AvatarChoice chosen={chosen} taken={taken} onChange={setChosen} />
          <Dialog.Description className={sheet.hint}>{t('avatarPicker.hint')}</Dialog.Description>
          <button
            type="button"
            className={sheet.primary}
            disabled={isTaken}
            onClick={() => {
              if (!sameAvatar(chosen, current)) onChoose(chosen);
              onClose();
            }}
          >
            {t('avatarPicker.use')}
          </button>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
