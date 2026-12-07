import {
  type AvatarDto,
  NICKNAME_MAX_LENGTH,
  withoutHiddenCharacters,
} from '@thelever-app/protocol';
import { Dialog } from 'radix-ui';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Avatar } from '../avatar/avatar.tsx';
import { Icon } from '../components/icon.tsx';
import { namesakesOf } from '../avatar/namesakes.ts';
import { sameAvatar } from '../avatar/random-avatar.ts';
import form from '../screens/form.module.css';
import { AvatarChoice } from './avatar-choice.tsx';
import styles from './avatar-picker-sheet.module.css';
import sheet from './sheet.module.css';

/** What a player goes by in the room. */
export interface Profile {
  readonly nickname: string;
  readonly avatar: AvatarDto;
}

interface ProfileSheetProps {
  readonly current: Profile;
  /** The other players of the room, so that nobody has both the nickname and the avatar of one. */
  readonly others: readonly Profile[];
  readonly onSave: (profile: Profile) => void;
  readonly onClose: () => void;
}

/**
 * «Tu nombre y avatar», from the own row of the lobby: the nickname, as when joining, and any avatar
 * but those of whoever has the nickname written.
 */
export function ProfileSheet({ current, others, onSave, onClose }: ProfileSheetProps) {
  const { t } = useTranslation();
  const [nickname, setNickname] = useState(current.nickname);
  const [avatar, setAvatar] = useState<AvatarDto>(current.avatar);
  const taken = namesakesOf(nickname, others).map((other) => other.avatar);
  const canSave = nickname.trim() !== '' && !taken.some((other) => sameAvatar(other, avatar));

  return (
    <Dialog.Root open onOpenChange={(open) => !open && onClose()}>
      <Dialog.Portal>
        <Dialog.Overlay className={sheet.overlay} />
        <Dialog.Content className={`${sheet.sheet} ${sheet.roomy}`}>
          <div aria-hidden="true" className={sheet.handle} />
          <div className={sheet.top}>
            <div className={styles.heading}>
              <Avatar avatar={avatar} size="xl" />
              <Dialog.Title className={sheet.title}>{t('profile.title')}</Dialog.Title>
            </div>
            <Dialog.Close className={sheet.close} aria-label={t('avatarPicker.close')}>
              <Icon name="close" />
            </Dialog.Close>
          </div>
          <label className={form.field}>
            {t('profile.nickname')}
            <input
              className={form.input}
              maxLength={NICKNAME_MAX_LENGTH}
              autoComplete="nickname"
              value={nickname}
              onChange={(event) => setNickname(withoutHiddenCharacters(event.target.value))}
            />
          </label>
          <AvatarChoice chosen={avatar} taken={taken} onChange={setAvatar} />
          <Dialog.Description className={sheet.hint}>{t('avatarPicker.hint')}</Dialog.Description>
          <button
            type="button"
            className={sheet.primary}
            disabled={!canSave}
            onClick={() => {
              const changed = { nickname: nickname.trim(), avatar };
              if (changed.nickname !== current.nickname || !sameAvatar(avatar, current.avatar)) {
                onSave(changed);
              }
              onClose();
            }}
          >
            {t('profile.save')}
          </button>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
