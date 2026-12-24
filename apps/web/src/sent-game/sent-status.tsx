import type { AmbienceOrCustomDto, SentGameDto } from '@thelever-app/protocol';
import type { TFunction } from 'i18next';
import { type ReactNode, useId } from 'react';
import { useTranslation } from 'react-i18next';
import { Avatar } from '../avatar/avatar.tsx';
import { Icon } from '../components/icon.tsx';
import { PeopleSection } from '../components/player-list.tsx';
import playerList from '../components/player-list.module.css';
import { whenOf, whenPartsOf } from './when.ts';
import styles from './sent-status.module.css';

type Member = SentGameDto['members'][number];

/** When the game closes, said short in the header, and in full for assistive technology. */
export interface Closing {
  /** «22:00», or the day too when it is not today: «vie 22:00». */
  readonly short: string;
  /** «Cierra hoy a las 22:00». */
  readonly label: string;
}

interface SentStatusHeaderProps {
  /** What game it is: «Partida de Ana · Clásica · 5 dilemas», its name first if it has one. */
  readonly eyebrow: string;
  /** None once it has closed. */
  readonly closing?: Closing | undefined;
  readonly onHome: () => void;
  /** «Más opciones». */
  readonly menu: ReactNode;
}

/**
 * The header of a screen of where the member stands in a sent game, as the strip of a dilemma:
 * the way back to the home, the game, when it closes and the menu.
 */
export function SentStatusHeader({ eyebrow, closing, onHome, menu }: SentStatusHeaderProps) {
  const { t } = useTranslation();
  return (
    <header className={styles.header}>
      <button
        type="button"
        className={styles.back}
        aria-label={t('sentGame.home')}
        onClick={onHome}
      >
        <Icon name="arrowBack" />
      </button>
      <p className={styles.eyebrow}>{eyebrow}</p>
      {closing && (
        <span className={styles.closing} role="img" aria-label={closing.label}>
          <Icon name="schedule" size={18} />
          {closing.short}
        </span>
      )}
      {menu}
    </header>
  );
}

/** What game it is, as the header of its screens says it: its name or whose it is, and what it plays. */
export function eyebrowOf(
  game: {
    readonly name: string | null;
    readonly sender: string;
    readonly ambience: AmbienceOrCustomDto;
    readonly dilemmaCount: number;
  },
  t: TFunction,
): string {
  return [
    game.name ?? t('sentGame.who.gameOf', { sender: game.sender }),
    t('sentGame.sent.summary', {
      ambience: t(`ambience.${game.ambience}.name`),
      count: game.dilemmaCount,
    }),
  ].join(' · ');
}

/**
 * When the game closes, short for the header: the hour today, the day and the hour this week, and
 * the day of the month too a week or more away, which would otherwise read as this same day.
 */
export function closingOf(at: Date, now: Date, t: TFunction, language: string): Closing {
  const { kind } = whenPartsOf(at, now, language);
  const short = new Intl.DateTimeFormat(language, {
    ...(kind !== 'today' && { weekday: 'short' }),
    ...(kind === 'date' && { day: 'numeric' }),
    hour: 'numeric',
    minute: '2-digit',
  }).format(at);
  return { short, label: t('sentGame.status.closes', { when: whenOf(at, now, t, language) }) };
}

interface SentPeopleProps {
  readonly members: readonly Pick<
    Member,
    'memberId' | 'nickname' | 'avatar' | 'finished' | 'sittingOut'
  >[];
  /** Who looks at the screen, written «Ana (tú)». */
  readonly youId: string | undefined;
  /** Without who has voted, as right after sending, when nobody has. */
  readonly withDone?: boolean;
}

/**
 * Who is still to vote, one row each, who has voted, as «Esperando a los demás» says it, and who
 * does not play, apart from them.
 */
export function SentPeople({ members, youId, withDone = true }: SentPeopleProps) {
  const { t } = useTranslation();
  const doneId = useId();
  const outId = useId();
  const nameOf = (member: Pick<Member, 'memberId' | 'nickname'>) =>
    member.memberId === youId ? t('playerList.you', { name: member.nickname }) : member.nickname;
  const pending = members.filter(({ finished }) => !finished);
  const done = members.filter(({ finished, sittingOut }) => finished && !sittingOut);
  const out = members.filter(({ sittingOut }) => sittingOut);
  return (
    <div className={playerList.list}>
      {pending.length > 0 && (
        <PeopleSection
          heading={t('sentGame.sent.missing', { count: pending.length })}
          people={pending.map((member) => ({
            key: member.memberId,
            avatar: member.avatar,
            name: nameOf(member),
          }))}
        />
      )}
      {withDone && done.length > 0 && (
        <section className={playerList.section} aria-labelledby={doneId}>
          <h2 id={doneId} className={playerList.heading}>
            {t('sentGame.sent.done', { count: done.length })}
          </h2>
          <ul className={playerList.done}>
            {done.map((member) => (
              <li key={member.memberId} className={playerList.donePlayer}>
                <Avatar avatar={member.avatar} size="xs" />
                {nameOf(member)}
                <span
                  role="img"
                  aria-label={t('sentGame.sent.voted')}
                  className={playerList.answered}
                >
                  <Icon name="checkCircle" size={18} />
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}
      {out.length > 0 && (
        <section className={playerList.section} aria-labelledby={outId}>
          <h2 id={outId} className={playerList.heading}>
            {t('sentGame.sent.out', { count: out.length })}
          </h2>
          <ul className={playerList.done}>
            {out.map((member) => (
              <li key={member.memberId} className={`${playerList.donePlayer} ${styles.out}`}>
                <Avatar avatar={member.avatar} size="xs" dimmed />
                {nameOf(member)}
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}

/** A main action or the other one at the bottom of the screen, with its symbol if it has one. */
export function StatusAction({
  kind,
  icon,
  label,
  onClick,
  link,
}: {
  readonly kind: 'primary' | 'secondary';
  readonly icon?: 'iosShare' | undefined;
  readonly label: string;
  readonly onClick: () => void;
  /** The link it shares, for whoever checks it. */
  readonly link?: string | undefined;
}) {
  return (
    <button type="button" className={styles[kind]} data-link={link} onClick={onClick}>
      {icon && <Icon name={icon} size={20} />}
      {label}
    </button>
  );
}

/** A line under the actions: what the other action allows, and until when. */
export function StatusCaption({ children }: { readonly children: string }) {
  return <p className={styles.caption}>{children}</p>;
}
