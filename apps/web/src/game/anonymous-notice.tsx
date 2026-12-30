import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { Icon, type IconName } from '../components/icon.tsx';
import { useResearchConsent } from '../research/research-consent-context.tsx';
import styles from '../first-access/first-access.module.css';
import screen from '../screens/screen.module.css';
import notice from './notice-menu.module.css';

type Point = 'hidden' | 'deleted' | 'research' | 'predict';

/**
 * What the notice tells: the votes of who has given the research consent also count for research,
 * and only they are told so, as nobody sees what the others answered to the research question.
 */
function pointsFor(contributesToResearch: boolean): readonly (readonly [Point, IconName])[] {
  return [
    ['hidden', 'visibilityOff'],
    contributesToResearch ? ['research', 'autoDelete'] : ['deleted', 'autoDelete'],
    ['predict', 'howToVote'],
  ];
}

/** Where the page keeps the game whose notice the player read, while the tab lives. */
const TOLD_KEY = 'thelever.toldAnonymous';

/** The game whose notice the player read in this tab, if any. */
export function toldAnonymousGame(): string | undefined {
  try {
    return sessionStorage.getItem(TOLD_KEY) ?? undefined;
  } catch {
    return undefined;
  }
}

export function rememberToldAnonymous(gameId: string): void {
  try {
    sessionStorage.setItem(TOLD_KEY, gameId);
  } catch {
    // A tab that keeps nothing tells it again after a reload, which is only a notice.
  }
}

/**
 * Before the first dilemma of an anonymous game, every player learns what anonymous means: the
 * group never sees their votes, only how many chose each option, and the votes are only used to
 * play, or also for research for who has given that consent.
 */
export function AnonymousNotice({
  onStart,
  menu,
}: {
  readonly onStart: () => void;
  /** The menu of the game, to leave or invite from the notice too. */
  readonly menu: ReactNode;
}) {
  const { t } = useTranslation();
  const { research } = useResearchConsent();
  const points = pointsFor(research?.given.includes('research') ?? false);
  return (
    <div className={screen.screen}>
      <main className={styles.step}>
        <div className={notice.menu}>{menu}</div>
        <span className={styles.stepOf}>{t('anonymousNotice.label')}</span>
        <h1 className={styles.title}>{t('anonymousNotice.title')}</h1>
        <ul className={styles.points}>
          {points.map(([point, icon]) => (
            <li key={point} className={styles.point} data-point={point}>
              <span className={styles.pointIcon}>
                <Icon name={icon} size={20} />
              </span>
              <p className={styles.pointText}>
                <strong>{t(`anonymousNotice.${point}.title`)}</strong>{' '}
                {t(`anonymousNotice.${point}.text`)}
              </p>
            </li>
          ))}
        </ul>
        <div className={styles.grow} />
        <button type="button" className={styles.primary} onClick={onStart}>
          {t('anonymousNotice.start')}
        </button>
      </main>
    </div>
  );
}
