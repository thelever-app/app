import type { AvatarDto, GameStateDto } from '@thelever-app/protocol';
import { type CSSProperties, useId } from 'react';
import { useTranslation } from 'react-i18next';
import { Avatar } from '../avatar/avatar.tsx';
import { Icon } from './icon.tsx';
import { hasAnswered, pendingCountOf, usePlayerName } from './players.ts';
import styles from './player-list.module.css';

type Player = GameStateDto['players'][number];

interface PlayerListProps {
  readonly game: Pick<GameStateDto, 'players' | 'answeredCount'>;
  /** In an anonymous room nobody sees who answered, only how many. */
  readonly anonymous: boolean;
}

/** Who answered the dilemma of the round and who is still to; never what anybody answered. */
export function PlayerList({ game, anonymous }: PlayerListProps) {
  return anonymous ? <AnsweredCount game={game} /> : <WhoAnswered players={game.players} />;
}

function WhoAnswered({ players }: { readonly players: readonly Player[] }) {
  const { t } = useTranslation();
  const doneId = useId();
  const nameOf = usePlayerName();
  const pending = players.filter((player) => !player.left && !hasAnswered(player));
  const done = players.filter(hasAnswered);

  return (
    <div className={styles.list}>
      {pending.length > 0 && (
        <PeopleSection
          heading={t('playerList.pending', { count: pending.length })}
          people={pending.map((player) => ({
            key: player.playerId,
            avatar: player.avatar,
            name: nameOf(player),
            disconnected: !player.connected,
          }))}
        />
      )}
      <section className={styles.section} aria-labelledby={doneId}>
        <h2 id={doneId} className={styles.heading}>
          {t('playerList.done', { count: done.length })}
        </h2>
        <ul className={styles.done}>
          {done.map((player) => (
            <li key={player.playerId} className={styles.donePlayer}>
              <Avatar avatar={player.avatar} size="xs" dimmed={!player.connected} />
              {nameOf(player)}
              {!player.connected && (
                <span className={styles.disconnected}>
                  {' · '}
                  {t('playerList.disconnected')}
                </span>
              )}
              <span role="img" aria-label={t('playerList.answered')} className={styles.answered}>
                <Icon name="checkCircle" size={18} />
              </span>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}

function AnsweredCount({
  game,
}: {
  readonly game: Pick<GameStateDto, 'players' | 'answeredCount'>;
}) {
  const { t } = useTranslation();
  const roomId = useId();
  const nameOf = usePlayerName();
  const inRoom = game.players.filter(({ left }) => !left);
  const pending = pendingCountOf(game);
  const share = {
    '--share': `${inRoom.length === 0 ? 0 : (game.answeredCount / inRoom.length) * 100}%`,
  } as CSSProperties;

  return (
    <div className={styles.list}>
      <section className={styles.count}>
        <p className={styles.countLine}>
          <span className={styles.countNumber}>{game.answeredCount}</span>{' '}
          <span>
            {t('playerList.anonymousAnswered', { count: game.answeredCount })}
            {' · '}
            {t('playerList.anonymousPending', { count: pending })}
          </span>
        </p>
        <div aria-hidden="true" className={styles.countTrack}>
          <div className={styles.countBar} style={share} />
        </div>
        <p className={styles.countNote}>{t('playerList.anonymousNote')}</p>
      </section>
      <section className={styles.section} aria-labelledby={roomId}>
        <h2 id={roomId} className={styles.heading}>
          {t('playerList.inRoom', { count: inRoom.length })}
        </h2>
        <ul className={styles.done}>
          {inRoom.map((player) => (
            <li key={player.playerId} className={styles.donePlayer}>
              <Avatar avatar={player.avatar} size="xs" dimmed={!player.connected} />
              {nameOf(player)}
              {!player.connected && (
                <span className={styles.disconnected}>
                  {' · '}
                  {t('playerList.disconnected')}
                </span>
              )}
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}

/** Someone in a list of people: their face, their name and whether their connection is lost. */
export interface ListedPerson {
  readonly key: string;
  readonly avatar: AvatarDto;
  /** As the screen writes it: «Luis (tú)». */
  readonly name: string;
  /** Dimmed, with « · desconectado» after the name. */
  readonly disconnected?: boolean;
}

/** People under a sign, one row each with their face: «Faltan por responder · 2». */
export function PeopleSection({
  heading,
  people,
}: {
  /** The sign, with how many there are. */
  readonly heading: string;
  readonly people: readonly ListedPerson[];
}) {
  const { t } = useTranslation();
  const headingId = useId();
  return (
    <section className={styles.section} aria-labelledby={headingId}>
      <h2 id={headingId} className={styles.heading}>
        {heading}
      </h2>
      <ul className={styles.players}>
        {people.map((person) => (
          <li key={person.key} className={styles.player}>
            <Avatar avatar={person.avatar} size="s" dimmed={person.disconnected ?? false} />
            <span className={styles.name}>
              {person.name}
              {person.disconnected && (
                <span className={styles.disconnected}>
                  {' · '}
                  {t('playerList.disconnected')}
                </span>
              )}
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}
