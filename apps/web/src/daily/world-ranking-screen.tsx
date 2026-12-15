import type {
  AvatarDto,
  DailyAmbienceDto,
  NicknameReportReasonDto,
  WorldNicknameDto,
  WorldRankingResponseDto,
} from '@thelever-app/protocol';
import { DropdownMenu } from 'radix-ui';
import { useCallback, useEffect, useId, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate, useSearchParams } from 'react-router';
import { Avatar } from '../avatar/avatar.tsx';
import { randomAvatar } from '../avatar/random-avatar.ts';
import { AdultsBadge } from '../components/adults-badge.tsx';
import { FailedNotice } from '../components/failed-notice.tsx';
import { Icon } from '../components/icon.tsx';
import { ScreenHeader } from '../components/screen-header.tsx';
import { ScreenNote } from '../components/screen-note.tsx';
import { useUnderEighteen } from '../first-access/device-age.tsx';
import { ReportSheet } from '../game/report-sheet.tsx';
import { ReportThanks } from '../game/report-thanks.tsx';
import { ProfileSheet } from '../lobby/profile-sheet.tsx';
import { useGoHome } from '../navigation/app-history.ts';
import { useRoomApi } from '../room/room-api-context.tsx';
import { today } from './device-day.ts';
import { worldRankingPath } from './daily-paths.ts';
import styles from './world-ranking.module.css';

type Ranking =
  | { readonly status: 'loading' }
  | { readonly status: 'loaded'; readonly ranking: WorldRankingResponseDto }
  | { readonly status: 'failed' };

/**
 * /world-ranking?ambience=…: the world ranking of the week of a daily dilemma, the classic one and,
 * from 18, the spicy one behind a tab. Where the device stands, with the points of today still to
 * count, what it shows as, where it finished last week and the first 20, whose nicknames can be
 * reported.
 */
export function WorldRankingScreen() {
  const { t, i18n } = useTranslation();
  const api = useRoomApi();
  const goHome = useGoHome();
  const navigate = useNavigate();
  const underEighteen = useUnderEighteen();
  const [search] = useSearchParams();
  const ambience: DailyAmbienceDto =
    search.get('ambience') === 'spicy' && !underEighteen ? 'spicy' : 'classic';
  const day = useMemo(() => today(), []);
  // What arrived, and for which ambience: a ranking of another one is still loading.
  const [arrived, setArrived] = useState<{
    readonly ambience: DailyAmbienceDto;
    readonly ranking: Ranking;
  }>();
  const ranking: Ranking = arrived?.ambience === ambience ? arrived.ranking : { status: 'loading' };
  const [choosing, setChoosing] = useState(false);
  const [failed, setFailed] = useState(false);

  // Only the last request is shown: one of a tab left before it answered would cover this one.
  const asked = useRef(0);
  const load = useCallback(() => {
    const request = ++asked.current;
    return api.worldRanking(day, ambience).then(
      (loaded) =>
        request === asked.current &&
        setArrived({ ambience, ranking: { status: 'loaded', ranking: loaded } }),
      () =>
        request === asked.current &&
        setArrived((shown) =>
          shown?.ambience === ambience && shown.ranking.status === 'loaded'
            ? shown
            : { ambience, ranking: { status: 'failed' } },
        ),
    );
  }, [api, day, ambience]);

  useEffect(() => {
    void load();
  }, [load]);

  return (
    <div className={styles.screen}>
      <div className={styles.top}>
        <ScreenHeader back={goHome} backLabel={t('worldRanking.back')} />
        <p className={styles.context}>{t('worldRanking.eyebrow')}</p>
      </div>
      <main className={styles.main} data-testid="world-ranking" data-ambience={ambience}>
        <div className={styles.heading}>
          <h1 className={styles.title}>{t('worldRanking.title')}</h1>
          {ranking.status === 'loaded' && (
            <p className={styles.week}>
              {t('worldRanking.week', weekOf(ranking.ranking.week, i18n.language))}
            </p>
          )}
        </div>
        {!underEighteen && (
          <div role="tablist" aria-label={t('daily.tabs.label')} className={styles.tabs}>
            {(['classic', 'spicy'] as const).map((each) => (
              <button
                key={each}
                type="button"
                role="tab"
                className={styles.tab}
                aria-selected={each === ambience}
                data-ambience={each}
                onClick={() => void navigate(worldRankingPath(each), { replace: true })}
              >
                {t(`daily.tabs.${each}`)}
                {each === 'spicy' && <AdultsBadge />}
              </button>
            ))}
          </div>
        )}
        {ranking.status === 'loading' && (
          <ScreenNote role="status">{t('worldRanking.loading')}</ScreenNote>
        )}
        {ranking.status === 'failed' && (
          <ScreenNote role="alert">{t('roomErrors.unknown')}</ScreenNote>
        )}
        {ranking.status === 'loaded' && (
          <Standings
            ranking={ranking.ranking}
            onChoose={() => setChoosing(true)}
            onFailed={() => setFailed(true)}
          />
        )}
      </main>
      {choosing && ranking.status === 'loaded' && (
        <ProfileSheet
          current={
            ranking.ranking.nickname ?? { nickname: '', avatar: randomAvatar() satisfies AvatarDto }
          }
          others={{ league: [] }}
          onSave={({ nickname, avatar }) =>
            api.chooseWorldNickname(nickname, avatar).then(
              () => {
                void load();
                return true;
              },
              () => {
                setFailed(true);
                return true;
              },
            )
          }
          onClose={() => setChoosing(false)}
        />
      )}
      {failed && <FailedNotice onDismiss={() => setFailed(false)} />}
    </div>
  );
}

/**
 * «Del 14 al 20 de diciembre»: each end of the week as the language writes it in a range, so the
 * month goes once and where it belongs («December 14 to 20», «14. bis 20. Dezember»).
 */
function weekOf(
  week: WorldRankingResponseDto['week'],
  language: string,
): { readonly from: string; readonly to: string } {
  const at = (day: string) => new Date(`${day}T12:00:00Z`);
  const parts = new Intl.DateTimeFormat(language, {
    day: 'numeric',
    month: 'long',
    timeZone: 'UTC',
  }).formatRangeToParts(at(week.from), at(week.to));
  const firstEnd = parts.findIndex(({ source }) => source === 'endRange');
  const lastStart = parts.findLastIndex(({ source }) => source === 'startRange');
  const text = (each: readonly { readonly value: string }[]) =>
    each.map(({ value }) => value).join('');
  // What sits between both ends; what comes before its dash or space still marks the first day.
  const between = text(parts.slice(lastStart + 1, firstEnd));
  return {
    from: text(parts.slice(0, lastStart + 1)) + (/^[^\s\p{Pd}]*/u.exec(between)?.[0] ?? ''),
    to: text(parts.slice(firstEnd)),
  };
}

function Standings({
  ranking,
  onChoose,
  onFailed,
}: {
  readonly ranking: WorldRankingResponseDto;
  readonly onChoose: () => void;
  /** A report that could not be sent. */
  readonly onFailed: () => void;
}) {
  const { t } = useTranslation();
  const api = useRoomApi();
  const firstId = useId();
  const [reporting, setReporting] = useState<WorldNicknameDto>();
  const [thanked, setThanked] = useState(false);
  const hideThanks = useCallback(() => setThanked(false), []);
  const { mine, nickname } = ranking;

  const report = (reported: WorldNicknameDto, reason: NicknameReportReasonDto, comment: string) => {
    setReporting(undefined);
    void api
      .reportWorldNickname({
        nicknameId: reported.id,
        reason,
        ...(comment.trim() !== '' && { comment: comment.trim() }),
      })
      .then(() => setThanked(true), onFailed);
  };

  return (
    <>
      <section
        aria-label={t('worldRanking.yourPlace')}
        className={styles.yours}
        data-testid="world-ranking-mine"
        data-players={ranking.players}
      >
        <div className={styles.standing}>
          {mine ? (
            <>
              <span
                className={styles.place}
                data-testid="world-ranking-place"
                data-place={mine.place}
                data-points={mine.points}
              >
                {t('worldRanking.place', { position: mine.place, players: ranking.players })}
              </span>
              <span className={styles.points}>
                {t('worldRanking.points', { count: mine.points })}
              </span>
            </>
          ) : (
            <span className={styles.points}>{t('worldRanking.noPlace')}</span>
          )}
          {ranking.today !== null && (
            <span className={styles.today} data-testid="world-ranking-today">
              {t('worldRanking.today', { count: ranking.today })}
            </span>
          )}
        </div>
        <div className={styles.goesAs}>
          <span className={styles.who}>
            <Face nickname={nickname} size="md" />
            <span className={styles.whoText}>
              <span className={styles.goesAsLabel}>{t('worldRanking.goesAs')}</span>
              <span className={styles.whoName} data-testid="world-ranking-nickname">
                {nickname?.nickname ?? t('worldRanking.anonymous')}
              </span>
            </span>
          </span>
          {nickname && (
            <button type="button" className={styles.change} onClick={onChoose}>
              {t('worldRanking.change')}
            </button>
          )}
        </div>
        {!nickname && (
          <button type="button" className={styles.change} onClick={onChoose}>
            {t('worldRanking.choose')}
          </button>
        )}
      </section>
      {ranking.lastWeek && (
        <p
          className={styles.lastWeek}
          data-testid="world-ranking-last-week"
          data-place={ranking.lastWeek.place}
          data-players={ranking.lastWeek.players}
        >
          {t('worldRanking.lastWeek', {
            position: ranking.lastWeek.place,
            players: ranking.lastWeek.players,
          })}
        </p>
      )}
      <section className={styles.first} aria-labelledby={firstId}>
        <h2 id={firstId} className={styles.firstTitle}>
          {t('worldRanking.first')}
        </h2>
        {ranking.first.length === 0 ? (
          <p className={styles.nobody}>{t('worldRanking.nobody')}</p>
        ) : (
          <ol className={styles.rows} aria-labelledby={firstId}>
            {ranking.first.map((row, index) => {
              const name = row.nickname?.nickname ?? t('worldRanking.anonymous');
              return (
                <li
                  key={row.nickname?.id ?? `anonymous-${index}`}
                  className={styles.row}
                  data-testid="world-ranking-row"
                  data-place={row.place}
                  data-points={row.points}
                  data-yours={row.yours}
                  data-nickname={row.nickname?.nickname}
                >
                  <span className={styles.rowPlace}>
                    {t('ranking.position', { position: row.place })}
                  </span>
                  <Face nickname={row.nickname} size="s" />
                  <span className={styles.rowName} data-anonymous={row.nickname === null}>
                    {row.yours ? t('league.you', { nickname: name }) : name}
                  </span>
                  <span className={styles.rowPoints}>{row.points}</span>
                  <span className={styles.rowMenu}>
                    {row.nickname && !row.yours && (
                      <RowMenu
                        name={name}
                        onReport={() => setReporting(row.nickname ?? undefined)}
                      />
                    )}
                  </span>
                </li>
              );
            })}
          </ol>
        )}
      </section>
      {reporting && (
        <ReportSheet
          target={{ kind: 'nickname', nickname: reporting.nickname }}
          open
          onOpenChange={(open) => !open && setReporting(undefined)}
          onSend={(reason, comment) => report(reporting, reason, comment)}
        />
      )}
      {thanked && <ReportThanks onDone={hideThanks} />}
    </>
  );
}

/** The avatar of a world nickname, or a neutral one for whoever shows as anonymous. */
function Face({
  nickname,
  size,
}: {
  readonly nickname: WorldNicknameDto | null;
  readonly size: 's' | 'md';
}) {
  return nickname ? (
    <Avatar avatar={nickname.avatar} size={size} />
  ) : (
    <span className={styles.anonymous} data-size={size} aria-hidden="true">
      <Icon name="person" size={size === 's' ? 20 : 24} />
    </span>
  );
}

/** «Menú de Mar»: reporting the nickname of a row of the first 20. */
function RowMenu({ name, onReport }: { readonly name: string; readonly onReport: () => void }) {
  const { t } = useTranslation();
  return (
    <DropdownMenu.Root>
      <DropdownMenu.Trigger asChild>
        <button
          type="button"
          className={styles.menuTrigger}
          aria-label={t('worldRanking.menuOf', { name })}
        >
          <Icon name="moreVert" size={22} />
        </button>
      </DropdownMenu.Trigger>
      <DropdownMenu.Portal>
        <DropdownMenu.Content
          className={styles.menu}
          align="end"
          aria-label={t('worldRanking.menuOf', { name })}
        >
          <DropdownMenu.Item className={styles.menuItem} onSelect={onReport}>
            <Icon name="flag" size={20} />
            {t('worldRanking.report')}
          </DropdownMenu.Item>
        </DropdownMenu.Content>
      </DropdownMenu.Portal>
    </DropdownMenu.Root>
  );
}
