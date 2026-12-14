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
import { namesakesOf, sameNickname } from '../avatar/namesakes.ts';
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

/**
 * Whom the profile cannot clash with. In a room, the other players: nobody has both the nickname
 * and the avatar of one. In a league, the nicknames of the other members: nobody has one of them,
 * whatever the avatar.
 */
export type ProfileOthers =
  { readonly room: readonly Profile[] } | { readonly league: readonly string[] };

interface ProfileSheetProps {
  readonly current: Profile;
  readonly others: ProfileOthers;
  /**
   * Saves the change. In a league it answers whether it was taken: false when another member,
   * one this device does not see included, turned out to have the nickname.
   */
  readonly onSave: (profile: Profile) => void | Promise<boolean>;
  readonly onClose: () => void;
}

/**
 * «Tu nombre y avatar», from the own row of the lobby or of the members of a league: the nickname,
 * as when joining, and the avatar, as the rule of each allows.
 */
export function ProfileSheet({ current, others, onSave, onClose }: ProfileSheetProps) {
  const { t } = useTranslation();
  const [nickname, setNickname] = useState(current.nickname);
  const [avatar, setAvatar] = useState<AvatarDto>(current.avatar);
  const [refused, setRefused] = useState<readonly string[]>([]);
  const [saving, setSaving] = useState(false);
  const takenAvatars =
    'room' in others ? namesakesOf(nickname, others.room).map((other) => other.avatar) : [];
  const nicknameTaken =
    'league' in others &&
    nickname.trim() !== '' &&
    [...others.league, ...refused].some((other) => sameNickname(other, nickname));
  const canSave =
    nickname.trim() !== '' &&
    !nicknameTaken &&
    !saving &&
    !takenAvatars.some((other) => sameAvatar(other, avatar));

  const save = async () => {
    const changed = { nickname: nickname.trim(), avatar };
    if (changed.nickname === current.nickname && sameAvatar(avatar, current.avatar)) {
      onClose();
      return;
    }
    const saved = onSave(changed);
    if (saved === undefined) {
      onClose();
      return;
    }
    setSaving(true);
    if (await saved) onClose();
    else {
      setRefused((before) => [...before, changed.nickname]);
      setSaving(false);
    }
  };

  // While saving it stays open: a nickname the league refuses is said here.
  return (
    <Dialog.Root open onOpenChange={(open) => !open && !saving && onClose()}>
      <Dialog.Portal>
        <Dialog.Overlay className={sheet.overlay} />
        <Dialog.Content
          className={`${sheet.sheet} ${sheet.roomy}`}
          // In a league no avatar is left out, so there is no hint to describe it.
          {...('league' in others ? { 'aria-describedby': undefined } : {})}
        >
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
              aria-invalid={nicknameTaken}
              onChange={(event) => setNickname(withoutHiddenCharacters(event.target.value))}
            />
          </label>
          {nicknameTaken && (
            <p className={form.error} role="alert">
              {t('league.join.nicknameTaken', { nickname: nickname.trim() })}
            </p>
          )}
          <AvatarChoice chosen={avatar} taken={takenAvatars} onChange={setAvatar} />
          {'room' in others && (
            <Dialog.Description className={sheet.hint}>{t('avatarPicker.hint')}</Dialog.Description>
          )}
          <button
            type="button"
            className={sheet.primary}
            disabled={!canSave}
            onClick={() => void save()}
          >
            {t('profile.save')}
          </button>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
