import { MAXIMUM_LEAGUE_NAME_LENGTH, type AvatarDto } from '@thelever-app/protocol';
import { useActionState, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate, useSearchParams } from 'react-router';
import { AvatarButton } from '../avatar/avatar-button.tsx';
import { randomAvatar } from '../avatar/random-avatar.ts';
import { Icon } from '../components/icon.tsx';
import { deviceTimeZone } from '../daily/device-day.ts';
import { leaguePath } from '../daily/daily-paths.ts';
import styles from '../daily/daily.module.css';
import { useUnderEighteen } from '../first-access/device-age.tsx';
import { lastNickname, rememberNickname } from '../identity/last-nickname.ts';
import { AvatarPickerSheet } from '../lobby/avatar-picker-sheet.tsx';
import { useGoHome } from '../navigation/app-history.ts';
import { useRoomApi } from '../room/room-api-context.tsx';
import screen from '../screens/screen.module.css';
import { shareWithLink } from '../sent-game/share-sent-game.ts';

type Ambience = 'classic' | 'spicy';

/**
 * /leagues/new?ambience=…: «Nueva liga». Its ambience, which never changes (Spicy only from 18),
 * its name, and the nickname and avatar of whoever founds it; created, the share sheet opens with
 * the invitation and its link, and then the league.
 */
export function CreateLeagueScreen() {
  const { t } = useTranslation();
  const api = useRoomApi();
  const navigate = useNavigate();
  const goHome = useGoHome();
  const underEighteen = useUnderEighteen();
  const [search] = useSearchParams();
  const [ambience, setAmbience] = useState<Ambience>(
    search.get('ambience') === 'spicy' && !underEighteen ? 'spicy' : 'classic',
  );
  const [name, setName] = useState('');
  const [nickname, setNickname] = useState(lastNickname);
  const [avatar, setAvatar] = useState<AvatarDto>(() => randomAvatar());
  const [pickingAvatar, setPickingAvatar] = useState(false);
  const missing = name.trim() === '' ? 'name' : nickname.trim() === '' ? 'nickname' : undefined;

  const [failed, create, creating] = useActionState(async () => {
    if (missing) return false;
    try {
      const { leagueId } = await api.foundLeague({
        nickname: nickname.trim(),
        avatar,
        name: name.trim(),
        ambience,
        timeZone: deviceTimeZone(),
      });
      rememberNickname(nickname.trim());
      const link = new URL(leaguePath(leagueId), window.location.origin).toString();
      await shareWithLink(
        t('league.invitation', { nickname: nickname.trim(), name: name.trim() }),
        link,
      );
      void navigate(leaguePath(leagueId), { replace: true });
      return false;
    } catch {
      return true;
    }
  }, false);

  return (
    <div className={screen.screen}>
      <header className={styles.header}>
        <button
          type="button"
          className={styles.iconButton}
          aria-label={t('home.back')}
          onClick={goHome}
        >
          <Icon name="close" />
        </button>
      </header>
      <form action={create} className={styles.main} data-testid="create-league">
        <h1 className={styles.heading}>{t('league.create.title')}</h1>
        <p className={styles.note}>{t('league.create.intro')}</p>
        <fieldset className={styles.ambiences}>
          <legend className={styles.label}>{t('league.create.ambience')}</legend>
          {(['classic', 'spicy'] as const).map((each) => {
            const locked = each === 'spicy' && underEighteen;
            return (
              <button
                key={each}
                type="button"
                className={styles.ambience}
                aria-pressed={ambience === each}
                disabled={locked}
                data-ambience={each}
                onClick={() => setAmbience(each)}
              >
                <span className={styles.ambienceName}>
                  {each === 'spicy' && <Icon name="localFireDepartment" size={18} />}
                  {t(`league.ambiences.${each}.name`)}
                  {each === 'spicy' && <span className={styles.badge}>{t('daily.adults')}</span>}
                </span>
                <span className={styles.note}>
                  {locked ? t('league.ambiences.spicy.locked') : t(`league.ambiences.${each}.line`)}
                </span>
              </button>
            );
          })}
          <p className={styles.note}>{t('league.create.fixed')}</p>
        </fieldset>
        <div className={styles.field}>
          <label htmlFor="league-name">{t('league.create.name')}</label>
          <input
            id="league-name"
            value={name}
            maxLength={MAXIMUM_LEAGUE_NAME_LENGTH}
            onChange={(event) => setName(event.target.value)}
            autoComplete="off"
          />
        </div>
        <div className={styles.field}>
          <label htmlFor="league-nickname">{t('league.create.nickname')}</label>
          <div className={styles.member}>
            <AvatarButton avatar={avatar} onClick={() => setPickingAvatar(true)} />
            <input
              id="league-nickname"
              value={nickname}
              maxLength={24}
              onChange={(event) => setNickname(event.target.value)}
              autoComplete="nickname"
            />
          </div>
        </div>
        {failed && (
          <p className={styles.alert} role="alert">
            {t('roomErrors.unknown')}
          </p>
        )}
        <button
          type="submit"
          className={styles.primary}
          disabled={missing !== undefined || creating}
        >
          {missing === 'name'
            ? t('league.create.missingName')
            : missing === 'nickname'
              ? t('league.create.missingNickname')
              : t('league.create.submit')}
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
