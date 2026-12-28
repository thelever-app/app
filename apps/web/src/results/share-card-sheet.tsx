import { Dialog } from 'radix-ui';
import { type ReactNode, useEffect, useId, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Icon } from '../components/icon.tsx';
import { describeCard, peopleOn, type CardContent } from './card-content.ts';
import { CARD_HEIGHT, CARD_WIDTH, drawCard } from './draw-card.ts';
import { cardLink, shareImage } from './share-image.ts';
import sheet from '../components/sheet.module.css';
import styles from './share-card-sheet.module.css';

interface ShareCardSheetProps {
  readonly open: boolean;
  readonly onOpenChange: (open: boolean) => void;
  readonly title: string;
  /** The same object while nothing on the card changes, so it is drawn again only when it does. */
  readonly content: CardContent;
  readonly fileName: string;
  /**
   * Where the card takes whoever opens it: the dilemma it is about, or else the start of the app,
   * saying which card it came from.
   */
  readonly link?: string | undefined;
  /** Below the card: the switch of the nicknames of the others, or a note. */
  readonly children?: ReactNode;
}

/**
 * The card as it will be shared, drawn on a canvas the player sees, and the button that hands the
 * image to the menu of the phone. Who cannot see it reads what it says.
 */
export function ShareCardSheet({
  open,
  onOpenChange,
  title,
  content,
  fileName,
  link,
  children,
}: ShareCardSheetProps) {
  const { t } = useTranslation();
  const titleId = useId();
  // The canvas itself, to draw on it and take the image out of it: React only puts it on the page.
  // The sheet mounts it a render after it opens, so the canvas is state: arriving, it draws.
  const [canvas, setCanvas] = useState<HTMLCanvasElement | null>(null);
  const [drawn, setDrawn] = useState<CardContent | undefined>(undefined);

  useEffect(() => {
    const context = canvas?.getContext('2d');
    if (!open || !context) return;
    let current = true;
    void drawCard(context, content, t('daily.card.myVote'), () => current).then(() => {
      if (current) setDrawn(content);
    });
    return () => {
      current = false;
    };
  }, [open, canvas, content, t]);

  const share = () => {
    canvas?.toBlob((blob) => {
      if (blob) {
        void shareImage(blob, fileName, title, {
          text: content.invitation,
          url: link ?? cardLink(content.design, window.location.origin),
        });
      }
    }, 'image/png');
  };

  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay className={sheet.overlay} />
        <Dialog.Content
          className={`${sheet.sheet} ${sheet.roomy} ${styles.sheet}`}
          aria-describedby={undefined}
        >
          <div aria-hidden="true" className={sheet.handle} />
          <div className={sheet.top}>
            <Dialog.Title id={titleId} className={sheet.title}>
              {title}
            </Dialog.Title>
            <Dialog.Close className={sheet.close} aria-label={t('card.close')}>
              <Icon name="close" />
            </Dialog.Close>
          </div>
          <canvas
            ref={setCanvas}
            className={styles.card}
            width={CARD_WIDTH}
            height={CARD_HEIGHT}
            role="img"
            aria-label={describeCard(content, t)}
            data-testid="share-card"
            data-avatars={peopleOn(content)
              .map(({ avatar }) => `${avatar.face}:${avatar.hair}:${avatar.color}`)
              .join(' ')}
          />
          {children}
          <button
            type="button"
            className={`${sheet.primary} ${styles.share}`}
            disabled={drawn !== content}
            onClick={share}
          >
            <Icon name="iosShare" size={20} />
            {t('card.share')}
          </button>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
