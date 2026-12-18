import {
  type AmbienceDto,
  type DilemmaPreviewResponseDto,
  NICKNAME_MAX_LENGTH,
  withoutHiddenCharacters,
} from '@thelever-app/protocol';
import { useActionState, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router';
import { AvatarButton } from '../avatar/avatar-button.tsx';
import { randomAvatar } from '../avatar/random-avatar.ts';
import { useUnderEighteen } from '../first-access/device-age.tsx';
import { AmbiencePicker } from '../lobby/ambience-picker.tsx';
import { ambienceWith, type Tone } from '../lobby/ambiences.ts';
import { AvatarPickerSheet } from '../lobby/avatar-picker-sheet.tsx';
import { SubmitButton } from '../components/submit-button.tsx';
import { FirstDilemmaCard } from './first-dilemma-card.tsx';
import { playedDilemmas } from '../game/played-dilemmas.ts';
import { lastNickname, rememberNickname } from '../identity/last-nickname.ts';
import { deviceLanguage } from '../i18n/i18n.ts';
import { useRoomApi } from '../room/room-api-context.tsx';
import { codeOf } from './room-error.ts';
import { useAccessGate } from './use-access-gate.tsx';
import styles from './form.module.css';

/** What the room is created with, as the player fills it in. */
interface CreateRoomChoices {
  readonly nickname: string;
  readonly tone: Tone | undefined;
  /** Whether the switch «Sin filtros» is on, which makes the tone its no filter ambience. */
  readonly noFilter: boolean;
}

/** The ambience chosen, once a tone is. */
function ambienceOf({ tone, noFilter }: CreateRoomChoices): AmbienceDto | undefined {
  return tone && ambienceWith(tone, noFilter);
}

/** The first thing still to fill in, which the button asks for instead of creating the room. */
function missingOf(choices: CreateRoomChoices) {
  if (choices.nickname.trim() === '') return 'nickname';
  if (choices.tone === undefined) return 'ambience';
  return undefined;
}

/**
 * The dilemma for the first round of the room: of the general catalog, as its link opened it, or
 * one the catalog shows, which may be compromising.
 */
export type FirstDilemma = Pick<
  DilemmaPreviewResponseDto,
  'dilemmaId' | 'name' | 'text' | 'category' | 'minimumAge' | 'language'
> & { readonly compromising?: boolean };

/** Why the ambience leaves the first dilemma out: for adults in Classic, or compromising with filters. */
export type LeftOut = 'in-classic' | 'with-filters';

export interface CreateRoomFormProps {
  readonly firstDilemma?: FirstDilemma | undefined;
}

/**
 * Creating a room: the avatar, the nickname and the ambience, a tone and the switch «Sin filtros»,
 * on the same screen; who declared they are under 18 cannot choose the spicy tone. The avatar
 * starts at random and may be any: nobody is in the
 * room yet. The dilemmas take the language of the device, or that of the dilemma of its first
 * round; the host changes it in the lobby. The button says what is still missing, and creates the
 * room once nothing is. Once created, the host enters its lobby.
 */
export function CreateRoomForm({ firstDilemma }: CreateRoomFormProps = {}) {
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();
  const api = useRoomApi();
  const { withAccess, accessCodeScreen } = useAccessGate();
  const underEighteen = useUnderEighteen();

  // A dilemma for adults comes with Spicy chosen; with Classic, the room starts without it. A
  // compromising one comes with «Sin filtros» on; with it off, the room starts without it.
  const forAdults = firstDilemma?.minimumAge === 18;
  const compromising = firstDilemma?.compromising === true;
  const [choices, setChoices] = useState<CreateRoomChoices>(() => ({
    nickname: lastNickname(),
    tone: forAdults ? 'spicy' : undefined,
    noFilter: compromising,
  }));
  const leftOut: LeftOut | undefined =
    forAdults && choices.tone === 'classic'
      ? 'in-classic'
      : compromising && !choices.noFilter
        ? 'with-filters'
        : undefined;
  const [avatar, setAvatar] = useState(() => randomAvatar());
  const [pickingAvatar, setPickingAvatar] = useState(false);
  const missing = missingOf(choices);
  // Why the last attempt failed; what the player chose stays in the fields.
  const [error, formAction, isPending] = useActionState(async (): Promise<string | undefined> => {
    const { nickname } = choices;
    const ambience = ambienceOf(choices);
    if (ambience === undefined) {
      return undefined;
    }
    try {
      const created = await withAccess(() =>
        api.createRoom({
          nickname,
          ambience,
          avatar,
          dilemmaLanguage: firstDilemma?.language ?? deviceLanguage(i18n),
          ...(firstDilemma && !leftOut && { firstRoundDilemmaId: firstDilemma.dilemmaId }),
          playedDilemmaIds: playedDilemmas(),
        }),
      );
      // Back from the access code: the form stays as the player left it.
      if (!created) return undefined;
      rememberNickname(nickname);
      // In place of the form: back from the room does not create another.
      void navigate(`/rooms/${created.roomId}`, { replace: true });
      return undefined;
    } catch (failure) {
      return codeOf(failure);
    }
  }, undefined);

  return (
    <>
      {firstDilemma && <FirstDilemmaCard dilemma={firstDilemma} leftOut={leftOut} />}
      <form action={formAction} className={styles.form}>
        <div className={styles.identity}>
          <AvatarButton avatar={avatar} onClick={() => setPickingAvatar(true)} />
          <label className={styles.field}>
            {t('createRoom.nickname')}
            <input
              className={styles.input}
              name="nickname"
              required
              maxLength={NICKNAME_MAX_LENGTH}
              autoComplete="nickname"
              placeholder={t('createRoom.nicknamePlaceholder')}
              value={choices.nickname}
              onChange={(event) =>
                setChoices({ ...choices, nickname: withoutHiddenCharacters(event.target.value) })
              }
            />
          </label>
        </div>

        <fieldset className={styles.choice}>
          <legend className={styles.legend}>{t('createRoom.ambience')}</legend>
          <AmbiencePicker
            tone={choices.tone}
            noFilter={choices.noFilter}
            onTone={(tone) => setChoices({ ...choices, tone })}
            onNoFilter={(noFilter) => setChoices({ ...choices, noFilter })}
            toneLocked={(tone) =>
              underEighteen && tone === 'spicy' ? t('ambience.onlyAdults') : undefined
            }
            size="card"
            label={t('createRoom.ambience')}
            uncontrolled
          />
        </fieldset>

        {error && (
          <p role="alert" className={styles.error}>
            {t(`roomErrors.${error}`, { defaultValue: t('roomErrors.unknown') })}
          </p>
        )}
        <div className={styles.footer}>
          <SubmitButton
            pending={isPending}
            disabled={missing !== undefined}
            text={
              isPending
                ? t('createRoom.submitting')
                : missing
                  ? t(`createRoom.missing.${missing}`)
                  : t('createRoom.submit')
            }
          />
        </div>
        {pickingAvatar && (
          <AvatarPickerSheet
            current={avatar}
            taken={[]}
            onChoose={setAvatar}
            onClose={() => setPickingAvatar(false)}
          />
        )}
      </form>
      {accessCodeScreen}
    </>
  );
}
