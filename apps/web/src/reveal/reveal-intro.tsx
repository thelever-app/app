import type { GameStateDto } from '@thelever-app/protocol';
import { useTranslation } from 'react-i18next';
import mascotCelebrating from '../assets/brand/mascot-celebrating.svg';
import { isAnonymous } from '../components/players.ts';
import type { PlayState } from '../game/play-state.ts';
import styles from './reveal-intro.module.css';

/** How long the passage from the decision of a round to its reveal stays on screen. */
export const REVEAL_INTRO_MS = 2000;

/**
 * «Reveal»: the brief passage from the decision of a round to its reveal, with how many answered;
 * in a sent game, the one passage to all its reveals, with whose game it is and how many voted.
 */
export function RevealIntro({
  game,
  reveal,
  eyebrow,
  answered,
}: {
  readonly game: PlayState;
  readonly reveal: NonNullable<GameStateDto['reveal']>;
  /** Over the title: the dilemma of the round, or whose sent game it is. */
  readonly eyebrow?: string | undefined;
  /** How many answered, or how many voted the sent game. */
  readonly answered?: string | undefined;
}) {
  const { t } = useTranslation();
  // Only who was asked the dilemma: not who joined the game once it was revealed.
  const asked = reveal.voteCount + reveal.didNotVoteCount;
  return (
    <div className={styles.screen} role="status">
      <div aria-hidden="true" className={styles.hazard} />
      <div className={styles.content}>
        <span className={styles.mascot}>
          <img src={mascotCelebrating} alt={t('reveal.introMascot')} width={128} height={128} />
        </span>
        <p className={styles.position}>
          {eyebrow ??
            t('progressStrip.position', {
              position: game.round.position + 1,
              total: game.dilemmas.length,
            })}
        </p>
        <h1 className={styles.title}>{t('reveal.introTitle')}</h1>
        <p className={styles.body}>
          {answered ?? t('reveal.introAnswered', { count: reveal.voteCount, total: asked })}{' '}
          {isAnonymous(game) ? t('reveal.introAnonymous') : t('reveal.introNominal')}
        </p>
      </div>
      <div aria-hidden="true" className={styles.hazard} />
    </div>
  );
}
