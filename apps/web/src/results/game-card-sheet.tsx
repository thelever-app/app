import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { isAnonymous } from '../components/players.ts';
import { Switch } from '../components/switch.tsx';
import type { PlayState } from '../game/play-state.ts';
import { type CardContent, groupCardOf, personalCardOf } from './card-content.ts';
import { ShareCardSheet } from './share-card-sheet.tsx';
import styles from './share-card-sheet.module.css';
import { soulmatesOf } from './titles.ts';

interface GameCardSheetProps {
  readonly game: PlayState;
  readonly open: boolean;
  readonly onOpenChange: (open: boolean) => void;
}

/**
 * The card of a game that has ended, to share: the player's own, without the nicknames of others
 * unless they choose to show them, or in an anonymous game that of the group.
 */
export function GameCardSheet({ game, open, onOpenChange }: GameCardSheetProps) {
  const { t, i18n } = useTranslation();
  const [showNames, setShowNames] = useState(false);
  const anonymous = isAnonymous(game);
  // Each state of the game is a new object, also when nothing on the card changes, as someone
  // connects: the card stays the same object until what it says changes, so it is drawn only then.
  const said = JSON.stringify(
    anonymous
      ? groupCardOf(game, t, i18n.language)
      : personalCardOf(game, t, showNames, i18n.language),
  );
  const card = useMemo(() => JSON.parse(said) as CardContent, [said]);
  const named = [
    ...new Set(
      [
        ...(game.results?.knownBestBy?.playerIds ?? []),
        ...soulmatesOf(game.results, game.playerId),
      ].flatMap((playerId) =>
        game.players
          .filter((player) => player.playerId === playerId)
          .map(({ nickname }) => nickname),
      ),
    ),
  ];

  return (
    <ShareCardSheet
      open={open}
      onOpenChange={onOpenChange}
      title={anonymous ? t('card.groupTitle') : t('card.personalTitle')}
      content={card}
      fileName={anonymous ? 'thelever-grupo.png' : 'thelever-mi-partida.png'}
    >
      {anonymous ? (
        <p className={styles.note}>{t('card.groupNote')}</p>
      ) : (
        named.length > 0 && (
          <label className={styles.switch}>
            <span>
              {t('card.showNames', {
                names: new Intl.ListFormat(i18n.language, { type: 'conjunction' }).format(named),
                count: named.length,
              })}
            </span>
            <Switch checked={showNames} onChange={(event) => setShowNames(event.target.checked)} />
          </label>
        )
      )}
    </ShareCardSheet>
  );
}
