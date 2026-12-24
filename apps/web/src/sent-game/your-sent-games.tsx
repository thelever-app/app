import type { YourSentGamesResponseDto } from '@thelever-app/protocol';
import { Dialog } from 'radix-ui';
import { type ReactNode, useCallback, useEffect, useId, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { Avatar } from '../avatar/avatar.tsx';
import { FailedNotice } from '../components/failed-notice.tsx';
import { Icon } from '../components/icon.tsx';
import sheet from '../components/sheet.module.css';
import { MenuItem } from '../game/game-menu.tsx';
import menu from '../game/game-menu.module.css';
import { deviceLanguage } from '../i18n/i18n.ts';
import type { RoomApi } from '../room/room-api.ts';
import { useRoomApi } from '../room/room-api-context.tsx';
import { LeaveSheet } from './leave-sheet.tsx';
import { removedFromHome, removeFromHome } from './removed-from-home.ts';
import { resultSeen } from './result-seen.ts';
import { sentGamePath } from './sent-game-paths.ts';
import { serverClock, whenOf } from './when.ts';
import rows from '../screens/home-rows.module.css';
import styles from './your-sent-games.module.css';

type YourSentGame = YourSentGamesResponseDto['sentGames'][number];

interface Loaded {
  readonly games: readonly YourSentGame[];
  readonly now: () => Date;
}

/** Once the member has nothing left in it: not the sender who sits out, who still manages it. */
function canBeRemoved({ state, dilemmasLeft }: YourSentGame): boolean {
  return state === 'result' || (state === 'waiting' && dilemmasLeft === 0);
}

/**
 * The member will not play, said from the home: the device claims first the nickname kept for it, if
 * it had not opened the game yet.
 */
async function sitOutOf(api: RoomApi, sentGameId: string, language: string): Promise<void> {
  const { you, keptForYou, members } = await api.sentGame(sentGameId, language);
  const kept = members.find(({ memberId }) => memberId === keptForYou);
  if (!you && kept) await api.claimNickname(sentGameId, kept.memberId, kept.avatar);
  await api.sitOut(sentGameId);
}

/**
 * «Partidas enviadas», on the home under the ways to play with the group: the sent games where the
 * device claimed a member, as the room server orders them, without those whose result it already
 * went through to the end nor those the player removed, each with its menu. Nothing while there are
 * none. It asks again each time the app comes back to the screen; if it cannot, it shows none.
 */
export function YourSentGames() {
  const api = useRoomApi();
  const { t, i18n } = useTranslation();
  const titleId = useId();
  const [loaded, setLoaded] = useState<Loaded>();
  // The game the player is about to say they will not play.
  const [sittingOut, setSittingOut] = useState<string>();
  const [failed, setFailed] = useState(false);
  // Those removed on this screen, which leave it at once.
  const [removed, setRemoved] = useState<readonly string[]>([]);
  // The rows that left with what the player did, and the focus with them: it goes to the title.
  const [gone, setGone] = useState(0);
  const title = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    if (gone > 0) title.current?.focus({ preventScroll: true });
  }, [gone]);

  const read = useCallback(
    () =>
      api.yourSentGames().then(
        ({ sentGames, serverTime }): Loaded => ({
          games: sentGames,
          now: serverClock(serverTime),
        }),
        () => undefined,
      ),
    [api],
  );

  useEffect(() => {
    let active = true;
    const load = () => {
      if (document.visibilityState !== 'visible') return;
      void read().then((next) => {
        if (active && next) setLoaded(next);
      });
    };
    load();
    document.addEventListener('visibilitychange', load);
    return () => {
      active = false;
      document.removeEventListener('visibilitychange', load);
    };
  }, [read]);

  const sitOut = async (sentGameId: string) => {
    await sitOutOf(api, sentGameId, deviceLanguage(i18n)).catch(() => setFailed(true));
    const next = await read();
    if (!next) return;
    setLoaded(next);
    if (!next.games.some((game) => game.sentGameId === sentGameId)) setGone((count) => count + 1);
  };

  const notice = failed && <FailedNotice onDismiss={() => setFailed(false)} />;
  const games = (loaded?.games ?? []).filter(
    ({ state, sentGameId }) =>
      (state !== 'result' || !resultSeen(sentGameId)) &&
      !removed.includes(sentGameId) &&
      !removedFromHome(sentGameId),
  );
  if (!loaded || games.length === 0) return notice || null;

  const when = (at: string) => whenOf(new Date(at), loaded.now(), t, i18n.language);
  const nameOf = (game: YourSentGame) =>
    game.name ?? t('home.yourGames.gameOf', { sender: game.sender.nickname });
  const lineOf = (game: YourSentGame) => {
    if (game.state === 'your-turn') {
      return t('home.yourGames.left', {
        count: game.dilemmasLeft,
        total: game.dilemmaCount,
        when: when(game.deadlineAt),
      });
    }
    if (game.state === 'result') {
      return t('home.yourGames.finished', {
        finished: game.finishedCount,
        total: game.memberCount,
      });
    }
    return t('home.yourGames.waiting', {
      names: new Intl.ListFormat(i18n.language, { type: 'conjunction' }).format(game.waitingFor),
      when: when(game.deadlineAt),
    });
  };

  return (
    <section aria-labelledby={titleId} className={styles.section}>
      <h3 id={titleId} ref={title} tabIndex={-1} className={rows.label}>
        {t('home.yourGames.title')}
      </h3>
      <ul className={rows.rows}>
        {games.map((game) => (
          <li
            key={game.sentGameId}
            className={styles.row}
            data-state={game.state}
            data-asks={game.state === 'your-turn'}
          >
            <Link to={sentGamePath(game.sentGameId)} className={styles.link}>
              <span className={rows.picture}>
                <Avatar avatar={game.sender.avatar} size="md" />
              </span>
              <span className={rows.text}>
                <span className={rows.top}>
                  <span className={rows.title}>{nameOf(game)}</span>
                  {game.state !== 'waiting' && (
                    <span
                      className={rows.badge}
                      data-tone={game.state === 'result' ? 'ink' : undefined}
                    >
                      {t(`home.yourGames.badges.${game.state}`)}
                    </span>
                  )}
                </span>
                <span className={rows.line}>
                  {game.name === null
                    ? lineOf(game)
                    : `${t('home.yourGames.from', { sender: game.sender.nickname })} · ${lineOf(game)}`}
                </span>
              </span>
            </Link>
            {game.state === 'your-turn' && (
              <SentGameOptions name={nameOf(game)}>
                <MenuItem
                  icon="doNotDisturbOn"
                  title={t('gameMenu.sitOut')}
                  subtitle={t('gameMenu.sitOutSubtitle')}
                  onSelect={() => setSittingOut(game.sentGameId)}
                />
              </SentGameOptions>
            )}
            {canBeRemoved(game) && (
              <SentGameOptions name={nameOf(game)}>
                <MenuItem
                  icon="visibilityOff"
                  title={t('home.yourGames.remove')}
                  subtitle={t('home.yourGames.removeSubtitle')}
                  onSelect={() => {
                    removeFromHome(game.sentGameId);
                    setRemoved((ids) => [...ids, game.sentGameId]);
                    setGone((count) => count + 1);
                  }}
                />
              </SentGameOptions>
            )}
          </li>
        ))}
      </ul>
      {sittingOut !== undefined && (
        <LeaveSheet
          leaving={{ kind: 'sit-out' }}
          onConfirm={() => void sitOut(sittingOut)}
          onClose={() => setSittingOut(undefined)}
        />
      )}
      {notice}
    </section>
  );
}

/** The menu of a sent game on its row of the home: not playing it, or removing it from there. */
function SentGameOptions({
  name,
  children,
}: {
  readonly name: string;
  readonly children: ReactNode;
}) {
  const { t } = useTranslation();
  return (
    <Dialog.Root>
      <Dialog.Trigger asChild>
        <button
          type="button"
          className={styles.options}
          aria-label={t('home.yourGames.options', { name })}
        >
          <Icon name="moreVert" size={22} />
        </button>
      </Dialog.Trigger>
      <Dialog.Portal>
        <Dialog.Overlay className={menu.overlay} />
        <Dialog.Content className={`${menu.sheet} ${sheet.roomy}`} aria-describedby={undefined}>
          <div aria-hidden="true" className={menu.handle} />
          <Dialog.Title className={sheet.title}>{name}</Dialog.Title>
          <ul className={menu.items}>{children}</ul>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
