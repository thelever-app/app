import {
  EXPLORATION_PLAYERS,
  GAP_MARKER,
  type MyDilemmaResponseDto,
  type PublishDilemmaResponseDto,
} from '@thelever-app/protocol';
import { Dialog } from 'radix-ui';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import celebratingAtSignal from '../assets/brand/celebrating-at-signal.svg';
import doubtingAtBufferStop from '../assets/brand/doubting-at-buffer-stop.svg';
import waitingOnPlatform from '../assets/brand/waiting-on-platform.svg';
import { Icon, type IconName } from '../components/icon.tsx';
import { legalPathsIn } from '../first-access/legal-links.ts';
import { deviceLanguage, SUPPORTED_LANGUAGES } from '../i18n/i18n.ts';
import sheet from '../lobby/sheet.module.css';
import { useRoomApi } from '../room/room-api-context.tsx';
import { AskSheet } from './ask-sheet.tsx';
import { editDilemmaPath, type Failure, failureOf, isCreatorBlocked } from './my-dilemmas.ts';
import { Outcome } from './outcome.tsx';
import { filterReasons, ReasonList } from './reasons-sheet.tsx';
import styles from './my-dilemmas.module.css';

/** What the sheet says of each failure. */
const FAILURE_TEXTS = {
  'daily-limit': 'myDilemmas.editor.dailyLimit',
  unavailable: 'myDilemmas.publish.unavailable',
  failed: 'myDilemmas.manage.failed',
} as const satisfies Record<Failure, string>;

interface PublishSheetProps {
  readonly dilemma: Pick<MyDilemmaResponseDto, 'dilemmaId' | 'text' | 'options'>;
  /** What came of it: in exploration, waiting for the curation team, or rejected by the filter. */
  readonly onAnswered: (answer: PublishDilemmaResponseDto) => void;
  readonly onBlocked: () => void;
  readonly onClose: () => void;
}

/**
 * «¿Publicar en el catálogo?»: who will play it, that a person reviews it first when it names
 * someone of the group, and the licence the player gives.
 */
export function PublishSheet({ dilemma, onAnswered, onBlocked, onClose }: PublishSheetProps) {
  const { t, i18n } = useTranslation();
  const api = useRoomApi();
  const language = deviceLanguage(i18n);
  const [publishing, setPublishing] = useState(false);
  const [failure, setFailure] = useState<Failure | undefined>(undefined);
  const hasGap = [dilemma.text, ...dilemma.options.map(({ text }) => text)].some((part) =>
    part.includes(GAP_MARKER),
  );
  const facts: readonly { readonly icon: IconName; readonly text: string }[] = [
    {
      icon: 'public',
      text: t('myDilemmas.publish.world', { languages: SUPPORTED_LANGUAGES.length }),
    },
    ...(hasGap
      ? [
          {
            icon: 'hourglass',
            text: t('myDilemmas.publish.gap', { someone: t('pickDilemmas.someone') }),
          } as const,
        ]
      : []),
    { icon: 'dataset', text: t('myDilemmas.publish.licence') },
    { icon: 'lockClock', text: t('myDilemmas.publish.kept') },
  ];

  const publish = () => {
    setPublishing(true);
    setFailure(undefined);
    api.publishMyDilemma(dilemma.dilemmaId, { language }).then(onAnswered, (error: unknown) => {
      if (isCreatorBlocked(error)) onBlocked();
      setPublishing(false);
      setFailure(failureOf(error));
    });
  };

  return (
    <AskSheet
      title={t('myDilemmas.publish.title')}
      confirm={t('myDilemmas.publish.confirm')}
      busy={publishing ? t('myDilemmas.publish.publishing') : undefined}
      failed={failure && t(FAILURE_TEXTS[failure])}
      onConfirm={publish}
      cancel={t('myDilemmas.publish.cancel')}
      onClose={onClose}
    >
      <ul className={styles.askFacts}>
        {facts.map(({ icon, text }) => (
          <li key={icon} className={styles.askFact}>
            <Icon name={icon} size={20} />
            <span>{text}</span>
          </li>
        ))}
      </ul>
      <a
        className={styles.askLink}
        href={legalPathsIn(language).terms}
        target="_blank"
        rel="noreferrer"
      >
        {t('myDilemmas.publish.readLicence')}
      </a>
    </AskSheet>
  );
}

/** «Publicar en el catálogo» to a player under 18: from what age they can, and what they can do meanwhile. */
export function PublishingForAdultsSheet({ onClose }: { readonly onClose: () => void }) {
  const { t } = useTranslation();
  return (
    <Dialog.Root open onOpenChange={(open) => !open && onClose()}>
      <Dialog.Portal>
        <Dialog.Overlay className={sheet.overlay} />
        <Dialog.Content className={styles.ask} aria-describedby={undefined}>
          <div aria-hidden="true" className={sheet.handle} />
          <Dialog.Title className={sheet.title}>{t('myDilemmas.manage.publish')}</Dialog.Title>
          <p className={styles.askText}>{t('myDilemmas.publish.adultsOnly')}</p>
          <Dialog.Close asChild>
            <button type="button" className={styles.askConfirm}>
              {t('moderationNotice.understood')}
            </button>
          </Dialog.Close>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

interface PublishResultProps {
  readonly dilemmaId: string;
  readonly answer: PublishDilemmaResponseDto;
  /** Back to the dilemma, as it stands now. */
  readonly onSee: () => void;
}

/** What came of publishing a dilemma, and what happens with it now. */
export function PublishResult({ dilemmaId, answer, onSee }: PublishResultProps) {
  const { t } = useTranslation();
  if (answer.result === 'rejected') {
    return (
      <Outcome
        illustration={doubtingAtBufferStop}
        illustrationText={t('myDilemmas.published.rejectedImage')}
        badge={t('myDilemmas.published.rejectedBadge')}
        title={t('myDilemmas.published.rejectedTitle')}
        text={t('myDilemmas.published.rejectedText')}
        actions={
          <>
            <button type="button" className={styles.secondary} onClick={onSee}>
              {t('myDilemmas.published.see')}
            </button>
            <Link className={styles.primary} to={editDilemmaPath(dilemmaId)}>
              {t('myDilemmas.manage.edit')}
            </Link>
          </>
        }
      >
        <ReasonList
          decidedBy="filter"
          reasons={filterReasons(answer.reasons)}
          className={styles.outcomeReasons}
        />
        <p className={styles.outcomeAppeal}>{t('moderationNotice.appeal')}</p>
      </Outcome>
    );
  }
  const see = (
    <button type="button" className={styles.primary} onClick={onSee}>
      {t('myDilemmas.published.see')}
    </button>
  );
  return answer.status === 'in-review' ? (
    <Outcome
      illustration={waitingOnPlatform}
      illustrationText={t('myDilemmas.published.reviewImage')}
      badge={t('myDilemmas.status.publication-in-review')}
      title={t('myDilemmas.published.reviewTitle')}
      text={t('myDilemmas.published.reviewText')}
      actions={see}
    />
  ) : (
    <Outcome
      illustration={celebratingAtSignal}
      illustrationText={t('myDilemmas.published.exploringImage')}
      badge={t('myDilemmas.status.in-exploration')}
      title={t('myDilemmas.published.exploringTitle')}
      text={t('myDilemmas.published.exploringText', { players: EXPLORATION_PLAYERS })}
      actions={see}
    />
  );
}
