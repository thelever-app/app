import {
  type AvatarDto,
  type LeaguePreviewDto,
  NICKNAME_MAX_LENGTH,
  withoutHiddenCharacters,
} from '@thelever-app/protocol';
import { useActionState, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Avatar } from '../avatar/avatar.tsx';
import { AvatarButton } from '../avatar/avatar-button.tsx';
import { randomAvatar } from '../avatar/random-avatar.ts';
import { AdultsBadge } from '../components/adults-badge.tsx';
import { Icon } from '../components/icon.tsx';
import { RefusalScreen } from '../components/refusal-screen.tsx';
import { ScreenHeader } from '../components/screen-header.tsx';
import { SubmitButton } from '../components/submit-button.tsx';
import { lastNickname, rememberNickname } from '../identity/last-nickname.ts';
import { AMBIENCE_ICONS } from '../lobby/ambiences.ts';
import { AvatarPickerSheet } from '../lobby/avatar-picker-sheet.tsx';
import { RoomApiError } from '../room/room-api.ts';
import { useRoomApi } from '../room/room-api-context.tsx';
import form from '../screens/form.module.css';
import screen from '../screens/screen.module.css';
import styles from './league.module.css';

/** Why the link of a league does not let the player in. */
export type LeagueRefusal = 'gone' | 'full' | 'adults' | 'taken-out';

/**
 * What the link of a league shows whoever is not in it: its name, the daily dilemmas it plays and
 * its members, and their own nickname and avatar to join. A nickname already in the league cannot be taken.
 */
export function JoinLeague({
  preview,
  onJoined,
  onRefused,
  onHome,
}: {
  readonly preview: LeaguePreviewDto;
  readonly onJoined: () => void;
  readonly onRefused: (refusal: LeagueRefusal) => void;
  readonly onHome: () => void;
}) {
  const { t, i18n } = useTranslation();
  const api = useRoomApi();
  const [nickname, setNickname] = useState(lastNickname);
  const [avatar, setAvatar] = useState<AvatarDto>(() => randomAvatar());
  const [pickingAvatar, setPickingAvatar] = useState(false);
  const [taken, setTaken] = useState<string>();
  const names = new Intl.ListFormat(i18n.language, { type: 'conjunction' }).format(
    preview.members.map((member) => member.nickname),
  );

  const [failed, join, joining] = useActionState(async () => {
    const chosen = nickname.trim();
    if (chosen === '') return false;
    try {
      await api.joinLeague(preview.leagueId, chosen, avatar);
      rememberNickname(chosen);
      onJoined();
      return false;
    } catch (error) {
      const code = error instanceof RoomApiError ? error.code : undefined;
      if (code === 'nickname-in-the-league') {
        setTaken(chosen);
        return false;
      }
      if (code === 'league-full') onRefused('full');
      else if (code === 'league-not-found') onRefused('gone');
      else if (code === 'adults-only-league') onRefused('adults');
      else if (code === 'taken-out-of-the-league') onRefused('taken-out');
      else return true;
      return false;
    }
  }, false);

  const sameAsTaken = taken !== undefined && nickname.trim() === taken;

  return (
    <>
      <form action={join} className={`${screen.screen} ${screen.fixed}`} data-testid="join-league">
        <ScreenHeader back={onHome} backLabel={t('home.back')} />
        <main className={styles.main}>
          <section className={styles.preview} aria-labelledby="league-name">
            <h1 id="league-name" className={styles.name}>
              {preview.name}
            </h1>
            <div className={styles.inside}>
              <ul className={styles.faces} data-testid="league-preview-members">
                {preview.members.map((member) => (
                  <li key={member.nickname} data-member={member.nickname}>
                    <Avatar avatar={member.avatar} size="xs" name={member.nickname} />
                  </li>
                ))}
              </ul>
              <span className={styles.names}>{names}</span>
            </div>
            <div className={styles.dailyDilemmas}>
              <span className={styles.signage}>{t('league.join.dailyDilemmas')}</span>
              <ul className={styles.chips} data-testid="league-daily-dilemmas">
                {preview.dailyDilemmas.map((each) => (
                  <li key={each} className={styles.chip} data-ambience={each}>
                    <span className={styles.chipIcon}>
                      <Icon name={AMBIENCE_ICONS[each]} size={18} />
                    </span>
                    <span className={styles.chipName}>
                      {t(`league.dailyDilemmas.${each}.name`)}
                    </span>
                    {each === 'spicy' && <AdultsBadge />}
                  </li>
                ))}
              </ul>
            </div>
            <p className={styles.line}>
              <Icon name="visibility" size={20} />
              <span>
                <strong>{t('league.join.perDay', { count: preview.dailyDilemmas.length })}</strong>{' '}
                {t('league.join.reveal')}
              </span>
            </p>
            {preview.dailyDilemmas.includes('spicy') && (
              <p className={styles.line}>
                <Icon name="adultsOnly" size={20} />
                <span>
                  <strong>{t('league.join.withAdults')}</strong> {t('league.join.adultsOnly')}
                </span>
              </p>
            )}
          </section>
          <div className={form.identity}>
            <AvatarButton avatar={avatar} onClick={() => setPickingAvatar(true)} />
            <label className={form.field}>
              {t('league.create.nickname')}
              <input
                className={styles.input}
                id="league-join-nickname"
                value={nickname}
                maxLength={NICKNAME_MAX_LENGTH}
                onChange={(event) => setNickname(withoutHiddenCharacters(event.target.value))}
                autoComplete="nickname"
                aria-invalid={sameAsTaken}
              />
            </label>
          </div>
          {sameAsTaken && (
            <p className={styles.taken} role="alert" data-testid="league-nickname-taken">
              <Icon name="error" size={20} />
              {t('league.join.nicknameTaken', { nickname: taken })}
            </p>
          )}
          {failed && (
            <p className={form.error} role="alert">
              {t('roomErrors.unknown')}
            </p>
          )}
        </main>
        <footer className={styles.footer}>
          <SubmitButton
            pending={joining}
            disabled={nickname.trim() === '' || sameAsTaken}
            text={
              nickname.trim() === ''
                ? t('league.create.missingNickname')
                : sameAsTaken
                  ? t('league.join.chooseAnother')
                  : t('league.join.submit')
            }
          />
        </footer>
      </form>
      {pickingAvatar && (
        <AvatarPickerSheet
          current={avatar}
          taken={[]}
          onChoose={setAvatar}
          onClose={() => setPickingAvatar(false)}
        />
      )}
    </>
  );
}

/**
 * Why the link does not let the player in: the league is gone or full, it is Spicy and they are
 * under 18, or whoever manages it took them out.
 */
export function LeagueRefused({
  refusal,
  preview,
  onHome,
}: {
  readonly refusal: LeagueRefusal;
  readonly preview: LeaguePreviewDto | undefined;
  readonly onHome: () => void;
}) {
  const { t } = useTranslation();
  const takenOut = refusal === 'taken-out';
  return (
    <div className={styles.contents} data-testid="league-refused" data-refusal={refusal}>
      <RefusalScreen
        onBack={onHome}
        backLabel={t('gameMenu.home')}
        title={t(`league.refused.${refusal}Title`, {
          founder: preview?.founder,
          name: preview?.name,
        })}
        text={t(`league.refused.${refusal}Body`, { founder: preview?.founder })}
        illustration={
          takenOut ? (
            <span className={styles.noEntry}>
              <Icon name="doNotDisturbOn" size={28} />
            </span>
          ) : undefined
        }
        action={{ label: t('gameMenu.home'), onClick: onHome }}
        atTop={takenOut}
      />
    </div>
  );
}
