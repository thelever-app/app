import type { YourSentGamesResponseDto } from '@thelever-app/protocol';
import { useEffect, useId, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { Avatar } from '../avatar/avatar.tsx';
import { Icon } from '../components/icon.tsx';
import { useRoomApi } from '../room/room-api-context.tsx';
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

/**
 * «Partidas enviadas», on the home under the ways to play with the group: the sent games where the
 * device claimed a member, as the room server orders them, without those whose result it already
 * went through to the end. Nothing while there are none. It asks again each time the app comes back
 * to the screen; if it cannot, it shows none.
 */
export function YourSentGames() {
  const api = useRoomApi();
  const { t, i18n } = useTranslation();
  const titleId = useId();
  const [loaded, setLoaded] = useState<Loaded>();

  useEffect(() => {
    let active = true;
    const load = () => {
      if (document.visibilityState !== 'visible') return;
      void api.yourSentGames().then(
        ({ sentGames, serverTime }) => {
          if (active) setLoaded({ games: sentGames, now: serverClock(serverTime) });
        },
        () => undefined,
      );
    };
    load();
    document.addEventListener('visibilitychange', load);
    return () => {
      active = false;
      document.removeEventListener('visibilitychange', load);
    };
  }, [api]);

  const games = (loaded?.games ?? []).filter(
    ({ state, sentGameId }) => state !== 'result' || !resultSeen(sentGameId),
  );
  if (!loaded || games.length === 0) return null;

  const when = (at: string) => whenOf(new Date(at), loaded.now(), t, i18n.language);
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
      <h3 id={titleId} className={rows.label}>
        {t('home.yourGames.title')}
      </h3>
      <ul className={rows.rows}>
        {games.map((game) => (
          <li key={game.sentGameId}>
            <Link
              to={sentGamePath(game.sentGameId)}
              className={rows.row}
              data-state={game.state}
              data-asks={game.state === 'your-turn'}
            >
              <span className={rows.picture}>
                <Avatar avatar={game.sender.avatar} size="md" />
              </span>
              <span className={rows.text}>
                <span className={rows.top}>
                  <span className={rows.title}>
                    {game.name ?? t('home.yourGames.gameOf', { sender: game.sender.nickname })}
                  </span>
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
              <Icon name="chevronRight" size={22} />
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
