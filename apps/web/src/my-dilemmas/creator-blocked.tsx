import { useCallback, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router';
import doubtingAtTrackEnd from '../assets/brand/doubting-at-track-end.svg';
import { HOME_PATH } from '../home-path.ts';
import { deviceLanguage } from '../i18n/i18n.ts';
import { useRoomApi } from '../room/room-api-context.tsx';
import type { CreatorBlock } from './my-dilemmas.ts';
import { Outcome } from './outcome.tsx';
import { ReasonList } from './reasons-sheet.tsx';
import styles from './my-dilemmas.module.css';

/**
 * Why the curation team blocked the player from creating dilemmas, if it did: asked as the screen
 * opens, unless `atOnce` is false, and again with `ask`, once the room server refuses something.
 */
export function useCreatorBlock({ atOnce = true }: { readonly atOnce?: boolean } = {}): {
  readonly block: CreatorBlock | undefined;
  readonly ask: () => void;
} {
  const { i18n } = useTranslation();
  const api = useRoomApi();
  const language = deviceLanguage(i18n);
  const [block, setBlock] = useState<CreatorBlock | undefined>(undefined);
  const [asked, setAsked] = useState(atOnce ? 1 : 0);
  const ask = useCallback(() => setAsked((count) => count + 1), []);

  useEffect(() => {
    if (asked === 0) return;
    let current = true;
    api.myDilemmas(language).then(
      ({ blocked }) => current && setBlock(blocked ?? undefined),
      // Without knowing it, the player goes on: the room server refuses it if it has to.
      () => undefined,
    );
    return () => {
      current = false;
    };
  }, [api, language, asked]);

  return { block, ask };
}

interface CreatorBlockedProps {
  readonly block: CreatorBlock;
  /** In a sheet over the lobby, how to close it; on a screen, the way on is the home. */
  readonly onClose?: (() => void) | undefined;
}

/** The curation team blocked the player from creating dilemmas: what they keep, why, and how to appeal. */
export function CreatorBlocked({ block, onClose }: CreatorBlockedProps) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  return (
    <Outcome
      illustration={doubtingAtTrackEnd}
      illustrationText={t('myDilemmas.blocked.image')}
      title={t('myDilemmas.blocked.title')}
      text={t('myDilemmas.blocked.text')}
      actions={
        <button
          type="button"
          className={styles.primary}
          onClick={onClose ?? (() => void navigate(HOME_PATH))}
        >
          {onClose ? t('myDilemmas.editor.close') : t('myDilemmas.blocked.home')}
        </button>
      }
    >
      <ReasonList
        decidedBy="team"
        reasons={[{ facts: block.facts, section: block.rule }]}
        className={styles.outcomeReasons}
      />
      <p className={styles.outcomeAppeal}>{t('moderationNotice.appeal')}</p>
    </Outcome>
  );
}
