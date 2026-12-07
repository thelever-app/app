import type { AvatarDto, LeaguePreviewDto } from '@thelever-app/protocol';
import { useActionState, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Avatar } from '../avatar/avatar.tsx';
import { AvatarButton } from '../avatar/avatar-button.tsx';
import { randomAvatar } from '../avatar/random-avatar.ts';
import { Icon } from '../components/icon.tsx';
import styles from '../daily/daily.module.css';
import { lastNickname, rememberNickname } from '../identity/last-nickname.ts';
import { AvatarPickerSheet } from '../lobby/avatar-picker-sheet.tsx';
import { RoomApiError } from '../room/room-api.ts';
import { useRoomApi } from '../room/room-api-context.tsx';
import screen from '../screens/screen.module.css';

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
    <div className={screen.screen}>
      <header className={styles.header}>
        <button
          type="button"
          className={styles.iconButton}
          aria-label={t('home.back')}
          onClick={onHome}
        >
          <Icon name="arrowBack" />
        </button>
      </header>
      <form action={join} className={styles.main} data-testid="join-league">
        <h1 className={styles.heading}>{preview.name}</h1>
        <div className={styles.faces} data-testid="league-preview-members">
          {preview.members.map((member) => (
            <span key={member.nickname} data-member={member.nickname}>
              <Avatar avatar={member.avatar} size="xs" />
            </span>
          ))}
          <span className={styles.leagueLine}>{names}</span>
        </div>
        <section className={styles.card}>
          <p className={styles.label}>{t('league.join.dailyDilemmas')}</p>
          <p className={styles.text} data-testid="league-daily-dilemmas">
            {preview.dailyDilemmas.map((each) => (
              <span key={each} className={styles.leagueName} data-ambience={each}>
                {t(`league.dailyDilemmas.${each}.name`)}
                {each === 'spicy' && (
                  <span className={styles.adults}>
                    <Icon name="localFireDepartment" size={14} />
                    {t('daily.adults')}
                  </span>
                )}{' '}
              </span>
            ))}
          </p>
          <p className={styles.note}>
            {t('league.join.perDay', { count: preview.dailyDilemmas.length })}{' '}
            {t('league.join.reveal')}
          </p>
          {preview.dailyDilemmas.includes('spicy') && (
            <p className={styles.note}>
              {t('league.join.withAdults')} {t('league.join.adultsOnly')}
            </p>
          )}
        </section>
        <div className={styles.field}>
          <label htmlFor="league-join-nickname">{t('league.create.nickname')}</label>
          <div className={styles.member}>
            <AvatarButton avatar={avatar} onClick={() => setPickingAvatar(true)} />
            <input
              id="league-join-nickname"
              value={nickname}
              maxLength={24}
              onChange={(event) => setNickname(event.target.value)}
              autoComplete="nickname"
              aria-invalid={sameAsTaken}
            />
          </div>
          {sameAsTaken && (
            <p className={styles.alert} role="alert" data-testid="league-nickname-taken">
              {t('league.join.nicknameTaken', { nickname: taken })}
            </p>
          )}
        </div>
        {failed && (
          <p className={styles.alert} role="alert">
            {t('roomErrors.unknown')}
          </p>
        )}
        <button
          type="submit"
          className={styles.primary}
          disabled={nickname.trim() === '' || sameAsTaken || joining}
        >
          {nickname.trim() === ''
            ? t('league.create.missingNickname')
            : sameAsTaken
              ? t('league.join.chooseAnother')
              : t('league.join.submit')}
        </button>
      </form>
      {pickingAvatar && (
        <AvatarPickerSheet
          current={avatar}
          taken={[]}
          onChoose={setAvatar}
          onClose={() => setPickingAvatar(false)}
        />
      )}
    </div>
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
  const title = t(`league.refused.${refusal}Title`, {
    founder: preview?.founder,
    name: preview?.name,
  });
  return (
    <div className={screen.screen}>
      <header className={styles.header}>
        <button
          type="button"
          className={styles.iconButton}
          aria-label={t('home.back')}
          onClick={onHome}
        >
          <Icon name={refusal === 'taken-out' ? 'close' : 'arrowBack'} />
        </button>
      </header>
      <main className={styles.main} data-testid="league-refused" data-refusal={refusal}>
        <h1 className={styles.heading}>{title}</h1>
        <p className={styles.note}>{t(`league.refused.${refusal}Body`)}</p>
        <button type="button" className={styles.primary} onClick={onHome}>
          {t('gameMenu.home')}
        </button>
      </main>
    </div>
  );
}
