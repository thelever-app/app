import {
  type AmbienceOrCustomDto,
  type FeedbackMomentDto,
  ImprovementDto,
} from '@thelever-app/protocol';
import { Dialog } from 'radix-ui';
import { useId, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Icon, type IconName } from '../components/icon.tsx';
import { InlineAlert } from '../components/screen-note.tsx';
import sheet from '../components/sheet.module.css';
import { deviceLanguage } from '../i18n/i18n.ts';
import { useRoomApi } from '../room/room-api-context.tsx';
import { CONTACT_EMAIL } from '../settings/settings-paths.ts';
import { WEB_VERSION } from './web-version.ts';
import styles from './feedback.module.css';

/** The longest comment the room server keeps. */
const COMMENT_MAX_LENGTH = 500;

/** The five faces, from very bad to very good, each with its symbol unchosen and chosen. */
const FACES: readonly (readonly [IconName, IconName])[] = [
  ['sentimentVeryDissatisfied', 'sentimentVeryDissatisfiedFilled'],
  ['sentimentDissatisfied', 'sentimentDissatisfiedFilled'],
  ['sentimentNeutral', 'sentimentNeutralFilled'],
  ['sentimentSatisfied', 'sentimentSatisfiedFilled'],
  ['sentimentVerySatisfied', 'sentimentVerySatisfiedFilled'],
];

interface FeedbackSheetProps {
  /** At the end of a game or of the daily dilemma, where the device asks once; or from Settings. */
  readonly moment: FeedbackMomentDto;
  /** That of the game or of the daily dilemma it asks after; none from Settings. */
  readonly ambience: AmbienceOrCustomDto | null;
  readonly onClose: () => void;
}

/** What the player would improve, in the order of the list, as the sheet shows and sends them. */
const IMPROVEMENTS = ImprovementDto.options;

/**
 * The sheet where the player tells the team what they think of TheLever: a face, which «Enviar»
 * needs, what they would improve and, with «Otra cosa», a comment if they want; then the thanks,
 * with where to write for a reply. Asked once, with «Ahora no»; from Settings, with the X.
 */
export function FeedbackSheet({ moment, ambience, onClose }: FeedbackSheetProps) {
  const { t, i18n } = useTranslation();
  const api = useRoomApi();
  const helperId = useId();
  const commentId = useId();
  const improveId = useId();
  const improveHintId = useId();
  const [rating, setRating] = useState<number>();
  const [improvements, setImprovements] = useState<readonly ImprovementDto[]>([]);
  const [comment, setComment] = useState('');
  const other = improvements.includes('other');

  const toggle = (improvement: ImprovementDto) =>
    setImprovements((marked) =>
      marked.includes(improvement)
        ? marked.filter((each) => each !== improvement)
        : IMPROVEMENTS.filter((each) => each === improvement || marked.includes(each)),
    );
  const [sending, setSending] = useState(false);
  const [failed, setFailed] = useState(false);
  const [thanked, setThanked] = useState(false);
  const asked = moment !== 'settings';

  const send = async () => {
    if (rating === undefined || sending) return;
    setSending(true);
    setFailed(false);
    try {
      await api.giveFeedback({
        rating,
        improvements: [...improvements],
        comment: other ? comment.trim() || null : null,
        moment,
        language: deviceLanguage(i18n),
        ambience,
        webVersion: WEB_VERSION,
      });
      setThanked(true);
    } catch {
      setFailed(true);
    }
    setSending(false);
  };

  return (
    <Dialog.Root open onOpenChange={(open) => !open && onClose()}>
      <Dialog.Portal>
        <Dialog.Overlay className={sheet.overlay} />
        <Dialog.Content className={styles.sheet} aria-describedby={undefined}>
          <div aria-hidden="true" className={sheet.handle} />
          {asked ? (
            <div className={styles.header}>
              <span className={styles.badge}>
                <Icon name="rateReview" size={24} />
              </span>
              <Dialog.Title className={styles.title}>{t('feedback.title')}</Dialog.Title>
              {!thanked && <p className={styles.why}>{t('feedback.why')}</p>}
            </div>
          ) : (
            <div className={sheet.top}>
              <Dialog.Title className={sheet.title}>{t('feedback.settingsTitle')}</Dialog.Title>
              <Dialog.Close className={styles.close} aria-label={t('feedback.close')}>
                <Icon name="close" size={22} />
              </Dialog.Close>
            </div>
          )}
          {thanked ? (
            <>
              <div role="status" className={styles.thanks}>
                <Icon name="checkCircle" size={22} />
                <span className={styles.thanksText}>
                  <span className={styles.thanksTitle}>{t('feedback.thanks')}</span>
                  <span>{t('feedback.reply', { email: CONTACT_EMAIL })}</span>
                </span>
              </div>
              <Dialog.Close className={styles.secondary}>{t('feedback.close')}</Dialog.Close>
            </>
          ) : (
            <>
              <div className={styles.rating}>
                {!asked && (
                  <p aria-hidden="true" className={styles.question}>
                    {t('feedback.title')}
                  </p>
                )}
                <div role="group" aria-label={t('feedback.title')} className={styles.faces}>
                  {FACES.map(([unchosen, chosen], index) => {
                    const value = index + 1;
                    const pressed = rating === value;
                    return (
                      <button
                        key={value}
                        type="button"
                        className={styles.face}
                        aria-label={t(`feedback.faces.${value}` as 'feedback.faces.1')}
                        aria-pressed={pressed}
                        onClick={() => setRating(value)}
                      >
                        <Icon name={pressed ? chosen : unchosen} size={32} />
                      </button>
                    );
                  })}
                </div>
                <div aria-hidden="true" className={styles.ends}>
                  <span>{t('feedback.faces.1')}</span>
                  <span>{t('feedback.faces.5')}</span>
                </div>
              </div>
              <div className={styles.improve}>
                <p id={improveId} className={styles.improveLabel}>
                  {t('feedback.improve')}
                </p>
                <div
                  role="group"
                  aria-labelledby={improveId}
                  aria-describedby={improveHintId}
                  className={styles.improvements}
                >
                  {IMPROVEMENTS.map((improvement) => (
                    <button
                      key={improvement}
                      type="button"
                      className={styles.improvement}
                      aria-pressed={improvements.includes(improvement)}
                      onClick={() => toggle(improvement)}
                    >
                      {t(`feedback.improvements.${improvement}`)}
                    </button>
                  ))}
                </div>
                <p id={improveHintId} className={styles.helper}>
                  {t('feedback.improveHint')}
                </p>
              </div>
              {other && (
                <div className={styles.commentField}>
                  <label htmlFor={commentId} className={styles.commentLabel}>
                    {t('feedback.comment')}
                  </label>
                  <textarea
                    id={commentId}
                    className={styles.comment}
                    rows={2}
                    maxLength={COMMENT_MAX_LENGTH}
                    aria-describedby={helperId}
                    value={comment}
                    onChange={(event) => setComment(event.target.value)}
                  />
                  <p id={helperId} className={styles.helper}>
                    <span>{t('feedback.commentHint')}</span>
                    <span className={styles.counter}>
                      {t('report.counter', { count: comment.length, max: COMMENT_MAX_LENGTH })}
                    </span>
                  </p>
                </div>
              )}
              {failed && <InlineAlert>{t('roomErrors.unknown')}</InlineAlert>}
              <div className={styles.actions}>
                <button
                  type="button"
                  className={styles.send}
                  aria-disabled={rating === undefined || sending}
                  onClick={() => void send()}
                >
                  {t('feedback.send')}
                </button>
                {asked && (
                  <Dialog.Close className={styles.secondary}>{t('feedback.notNow')}</Dialog.Close>
                )}
              </div>
            </>
          )}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
