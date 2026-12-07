import {
  MAXIMUM_LEAGUE_NAME_LENGTH,
  NICKNAME_MAX_LENGTH,
  withoutHiddenCharacters,
  type AvatarDto,
  type LeagueAmbienceDto,
} from '@thelever-app/protocol';
import { useActionState, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate, useSearchParams } from 'react-router';
import { AvatarButton } from '../avatar/avatar-button.tsx';
import { randomAvatar } from '../avatar/random-avatar.ts';
import { Icon } from '../components/icon.tsx';
import { SubmitButton } from '../components/submit-button.tsx';
import badges from '../components/variant-badges.module.css';
import { deviceTimeZone } from '../daily/device-day.ts';
import { leaguePath } from '../daily/daily-paths.ts';
import { useUnderEighteen } from '../first-access/device-age.tsx';
import { lastNickname, rememberNickname } from '../identity/last-nickname.ts';
import { AvatarPickerSheet } from '../lobby/avatar-picker-sheet.tsx';
import { useGoHome } from '../navigation/app-history.ts';
import { useRoomApi } from '../room/room-api-context.tsx';
import form from '../screens/form.module.css';
import home from '../screens/home-screen.module.css';
import screen from '../screens/screen.module.css';
import { shareWithLink } from '../sent-game/share-sent-game.ts';

const DAILY_DILEMMAS: readonly LeagueAmbienceDto[] = ['classic', 'spicy'];

/**
 * /leagues/new?ambience=…: «Nueva liga», as «Nueva partida». The nickname and avatar of whoever
 * founds it, its name and the daily dilemmas it plays, the classic one, the spicy one or both,
 * which never change (the spicy one only from 18); created, the share sheet opens with the
 * invitation and its link, and then the league.
 */
export function CreateLeagueScreen() {
  const { t } = useTranslation();
  const api = useRoomApi();
  const navigate = useNavigate();
  const goHome = useGoHome();
  const underEighteen = useUnderEighteen();
  const [search] = useSearchParams();
  const [chosen, setChosen] = useState<ReadonlySet<LeagueAmbienceDto>>(
    () => new Set([search.get('ambience') === 'spicy' && !underEighteen ? 'spicy' : 'classic']),
  );
  const [name, setName] = useState('');
  const [nickname, setNickname] = useState(lastNickname);
  const [avatar, setAvatar] = useState<AvatarDto>(() => randomAvatar());
  const [pickingAvatar, setPickingAvatar] = useState(false);
  const dailyDilemmas = DAILY_DILEMMAS.filter(
    (each) => chosen.has(each) && !(each === 'spicy' && underEighteen),
  );
  const missing =
    nickname.trim() === ''
      ? 'missingNickname'
      : name.trim() === ''
        ? 'missingName'
        : dailyDilemmas.length === 0
          ? 'missingDailyDilemma'
          : undefined;
  const toggle = (each: LeagueAmbienceDto) =>
    setChosen((current) => {
      const next = new Set(current);
      if (next.has(each)) next.delete(each);
      else next.add(each);
      return next;
    });

  const [failed, create, creating] = useActionState(async () => {
    if (missing) return false;
    try {
      const { leagueId } = await api.foundLeague({
        nickname: nickname.trim(),
        avatar,
        name: name.trim(),
        dailyDilemmas,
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
      <div className={home.step} data-step="create">
        <button type="button" className={home.back} aria-label={t('home.back')} onClick={goHome}>
          <Icon name="arrowBack" />
        </button>
        <h1 className={home.stepTitle}>{t('league.create.title')}</h1>
        <p className={home.lead}>{t('league.create.intro')}</p>
        <form action={create} className={form.form} data-testid="create-league">
          <div className={form.identity}>
            <AvatarButton avatar={avatar} onClick={() => setPickingAvatar(true)} />
            <label className={form.field}>
              {t('league.create.nickname')}
              <input
                className={form.input}
                id="league-nickname"
                value={nickname}
                maxLength={NICKNAME_MAX_LENGTH}
                onChange={(event) => setNickname(withoutHiddenCharacters(event.target.value))}
                autoComplete="nickname"
              />
            </label>
          </div>
          <label className={form.field}>
            {t('league.create.name')}
            <input
              className={form.input}
              id="league-name"
              value={name}
              maxLength={MAXIMUM_LEAGUE_NAME_LENGTH}
              placeholder={t('league.create.namePlaceholder')}
              onChange={(event) => setName(event.target.value)}
              autoComplete="off"
            />
          </label>
          <fieldset className={form.choice}>
            <legend className={form.legend}>{t('league.create.dailyDilemmas')}</legend>
            <div className={form.ambiences}>
              {DAILY_DILEMMAS.map((each) => {
                const locked = each === 'spicy' && underEighteen;
                const checked = dailyDilemmas.includes(each);
                return (
                  <label
                    key={each}
                    className={form.ambience}
                    data-locked={locked || undefined}
                    data-ambience={each}
                  >
                    <input
                      className={form.radio}
                      type="checkbox"
                      name="dailyDilemmas"
                      value={each}
                      disabled={locked}
                      checked={checked}
                      onChange={() => toggle(each)}
                    />
                    <span className={form.ambienceIcon}>
                      <Icon
                        name={
                          locked ? 'lock' : each === 'spicy' ? 'localFireDepartment' : 'diversity'
                        }
                        size={22}
                      />
                    </span>
                    <span className={form.ambienceText}>
                      <span className={form.ambienceHead}>
                        <span className={form.ambienceName}>
                          {t(`league.dailyDilemmas.${each}.name`)}
                        </span>
                        {each === 'spicy' && (
                          <span
                            className={badges.badge}
                            data-tone="dark"
                            data-off={locked || undefined}
                          >
                            <Icon name="localFireDepartment" size={15} />
                            {t('daily.adults')}
                          </span>
                        )}
                      </span>
                      <span>{t(`league.dailyDilemmas.${each}.line`)}</span>
                      <span className={form.ambienceNote}>
                        {locked
                          ? t('league.dailyDilemmas.spicy.locked')
                          : t('league.dailyDilemmas.everyDay')}
                      </span>
                    </span>
                    {!locked && (
                      <span className={form.ambienceMark}>
                        <Icon name={checked ? 'checkBox' : 'checkBoxBlank'} />
                      </span>
                    )}
                  </label>
                );
              })}
            </div>
            <p className={form.hint}>
              {underEighteen ? t('league.create.fixedMinor') : t('league.create.fixed')}
            </p>
          </fieldset>
          {failed && (
            <p className={form.error} role="alert">
              {t('roomErrors.unknown')}
            </p>
          )}
          <div className={form.submit}>
            <SubmitButton
              pending={creating}
              disabled={missing !== undefined}
              text={missing ? t(`league.create.${missing}`) : t('league.create.submit')}
            />
          </div>
        </form>
      </div>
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
