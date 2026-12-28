import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Switch } from '../components/switch.tsx';
import type { CardContent } from '../results/card-content.ts';
import { ShareCardSheet } from '../results/share-card-sheet.tsx';
import styles from './alone.module.css';

interface WorldCardSheetProps {
  readonly open: boolean;
  readonly onOpenChange: (open: boolean) => void;
  /** The card of the result, with the vote of the player or without it. */
  readonly cardOf: (showVote: boolean) => CardContent;
  /** Where the card takes whoever opens it, if it is not the start of the app. */
  readonly link?: string | undefined;
  readonly fileName: string;
}

/**
 * «La tarjeta del resultado» of a dilemma voted alone, the daily one or any other: the card with how
 * the world split and, only if the player turns it on, what they voted, which it warns of.
 */
export function WorldCardSheet({
  open,
  onOpenChange,
  cardOf,
  link,
  fileName,
}: WorldCardSheetProps) {
  const { t } = useTranslation();
  const [showVote, setShowVote] = useState(false);
  // A new card on each render would be drawn again each time: it stays the same object until what
  // it says changes, as at the end of a game.
  const said = JSON.stringify(cardOf(showVote));
  const card = useMemo(() => JSON.parse(said) as CardContent, [said]);

  return (
    <ShareCardSheet
      open={open}
      onOpenChange={onOpenChange}
      title={t('daily.card.title')}
      content={card}
      fileName={fileName}
      link={link}
    >
      <label className={styles.showVote}>
        <span>{t('daily.card.showVote')}</span>
        <Switch
          checked={showVote}
          onChange={(event) => setShowVote(event.target.checked)}
          data-testid="daily-show-vote"
        />
      </label>
      {showVote ? (
        <p className={styles.warning} data-testid="daily-vote-warning">
          {t('daily.card.warning')}
        </p>
      ) : (
        <p className={styles.warning}>{t('daily.card.voteHidden')}</p>
      )}
    </ShareCardSheet>
  );
}
