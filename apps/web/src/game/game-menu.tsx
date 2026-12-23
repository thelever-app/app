import { Dialog } from 'radix-ui';
import { useId, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Icon, type IconName } from '../components/icon.tsx';
import { Switch } from '../components/switch.tsx';
import { shareInvitation } from '../lobby/invitation.ts';
import { useMuted } from '../sound/sound-context.tsx';
import styles from './game-menu.module.css';
import { RestartGameDialog } from './restart-game-dialog.tsx';

/**
 * How a share went: shared with the sheet of the device, or the player closed it; copied, or the
 * browser refused to copy.
 */
export type Shared = 'shared' | 'dismissed' | 'copied' | 'refused';

interface GameMenuProps {
  /** The code of the room, to invite others during the game; a sent game has none. */
  readonly code?: string | undefined;
  /** Shows the QR of the room at full screen, which outlives the screen of the phase. */
  readonly onShowQr?: (() => void) | undefined;
  /** In a sent game, shares its link: the only key to it. */
  readonly onShareLink?: (() => Promise<Shared>) | undefined;
  /** In the decision of a round: reveals its dilemma without waiting. */
  readonly onRevealEarly?: (() => void) | undefined;
  /** Only for the host, in the rounds: takes everyone back to the lobby, once confirmed. */
  readonly onRestart?: (() => void) | undefined;
  /** Whether the player already reported the dilemma on screen. */
  readonly reported?: boolean;
  /** At the end of a game: back to the titles and the ranking, screen by screen. */
  readonly onReview?: (() => void) | undefined;
  /** At the end of a game: a dilemma the player played, to another group. */
  readonly onSendDilemma?: (() => void) | undefined;
  /** Where the group is not on screen already. */
  readonly onShowGroup?: (() => void) | undefined;
  /** Where the dilemma on screen can be reported: in the decision of its round and in its reveal. */
  readonly onReport?: (() => void) | undefined;
  /** In a room; a sent game is never left, its link stays. */
  readonly onLeave?: (() => void) | undefined;
  /** What the way out says in place of «Salir de la partida»: in the lobby, «Salir de la sala». */
  readonly leaveLabel?: string | undefined;
  /** In a sent game, before playing with the nickname: the device lets go of it. */
  readonly letGoOfNickname?:
    { readonly nickname: string; readonly onSelect: () => void } | undefined;
  /** In a sent game, while the member has dilemmas left: they will not play. */
  readonly onSitOut?: (() => void) | undefined;
  /** In a sent game, while the member changes the answers: back to where they had finished. */
  readonly onStopChanging?: (() => void) | undefined;
  /** In a sent game, only for its sender: who is missing, taking them out, closing it now. */
  readonly onManage?: (() => void) | undefined;
  /** In a sent game, which goes on where it was left: back to the home, without asking. */
  readonly onHome?: (() => void) | undefined;
}

/** «Más opciones» and the menu of the game it opens: the only place to leave and to turn the sound off. */
export function GameMenu({
  code,
  onShowQr,
  onShareLink,
  onRevealEarly,
  onRestart,
  reported,
  onReview,
  onSendDilemma,
  onShowGroup,
  onReport,
  onLeave,
  leaveLabel,
  letGoOfNickname,
  onSitOut,
  onStopChanging,
  onManage,
  onHome,
}: GameMenuProps) {
  const { t } = useTranslation();
  const [isRestartOpen, setIsRestartOpen] = useState(false);

  return (
    <>
      <Dialog.Root>
        <Dialog.Trigger asChild>
          <button type="button" className={styles.trigger} aria-label={t('gameMenu.open')}>
            <Icon name="moreVert" size={22} />
          </button>
        </Dialog.Trigger>
        <Dialog.Portal>
          <Dialog.Overlay className={styles.overlay} />
          <Dialog.Content className={styles.sheet} aria-describedby={undefined}>
            <div aria-hidden="true" className={styles.handle} />
            <Dialog.Title className={styles.hidden}>{t('gameMenu.title')}</Dialog.Title>
            <ul className={styles.items}>
              {onRevealEarly && (
                <MenuItem
                  icon="visibilityOutline"
                  title={t('gameMenu.revealEarly')}
                  onSelect={onRevealEarly}
                />
              )}
              {onRestart && (
                <MenuItem
                  icon="replay"
                  title={t('gameMenu.restart')}
                  subtitle={t('gameMenu.onlyHost')}
                  onSelect={() => setIsRestartOpen(true)}
                />
              )}
              {onManage && (
                <MenuItem
                  icon="tune"
                  title={t('gameMenu.manage')}
                  subtitle={t('gameMenu.manageSubtitle')}
                  onSelect={onManage}
                />
              )}
              {onReview && (
                <MenuItem icon="leaderboard" title={t('end.review')} onSelect={onReview} />
              )}
              {onSendDilemma && (
                <MenuItem
                  icon="groupAdd"
                  title={t('end.sendDilemma.button')}
                  onSelect={onSendDilemma}
                />
              )}
              {onShowGroup && (
                <MenuItem icon="groups" title={t('gameMenu.showGroup')} onSelect={onShowGroup} />
              )}
              {code !== undefined && (
                <ShareRow
                  share={() => shareInvitation(code, t('lobby.shareText', { code }))}
                  subtitle={t('gameMenu.code', { code })}
                />
              )}
              {onShareLink && <ShareRow share={onShareLink} />}
              {onShowQr && (
                <MenuItem icon="qrCode" title={t('gameMenu.showQr')} onSelect={onShowQr} />
              )}
              {onReport && !reported && (
                <MenuItem
                  icon="flag"
                  title={t('gameMenu.report')}
                  subtitle={t('gameMenu.reportSubtitle')}
                  onSelect={onReport}
                />
              )}
              {onReport && reported && (
                <li>
                  <span className={styles.done} aria-disabled="true">
                    <Icon name="checkCircle" size={22} />
                    <span className={styles.itemTitle}>{t('gameMenu.reported')}</span>
                  </span>
                </li>
              )}
              {letGoOfNickname && (
                <MenuItem
                  icon="personOff"
                  title={t('gameMenu.letGo', { nickname: letGoOfNickname.nickname })}
                  subtitle={t('gameMenu.letGoSubtitle')}
                  onSelect={letGoOfNickname.onSelect}
                />
              )}
              {onSitOut && (
                <MenuItem
                  icon="doNotDisturbOn"
                  title={t('gameMenu.sitOut')}
                  subtitle={t('gameMenu.sitOutSubtitle')}
                  onSelect={onSitOut}
                />
              )}
              {onStopChanging && (
                <MenuItem
                  icon="check"
                  title={t('gameMenu.stopChanging')}
                  subtitle={t('gameMenu.stopChangingSubtitle')}
                  onSelect={onStopChanging}
                />
              )}
              <SoundRow />
            </ul>
            {onHome && (
              <>
                <hr className={styles.divider} />
                <ul className={styles.items}>
                  <MenuItem icon="home" title={t('gameMenu.home')} onSelect={onHome} />
                </ul>
              </>
            )}
            {onLeave && (
              <>
                <hr className={styles.divider} />
                <ul className={styles.items}>
                  <MenuItem
                    icon="logout"
                    title={leaveLabel ?? t('gameMenu.leave')}
                    onSelect={onLeave}
                  />
                </ul>
              </>
            )}
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>
      {onRestart && (
        <RestartGameDialog
          open={isRestartOpen}
          onOpenChange={setIsRestartOpen}
          onRestart={onRestart}
        />
      )}
    </>
  );
}

/**
 * Shares the link, of the room with its code under it as the lobby does, of the sent game or of
 * the league; it stays open to say so when it copied the link instead.
 */
export function ShareRow({
  share: shareLink,
  title: ownTitle,
  subtitle,
}: {
  readonly share: () => Promise<Shared>;
  /** What it says in place of «Compartir enlace». */
  readonly title?: string;
  readonly subtitle?: string;
}) {
  const { t } = useTranslation();
  const subtitleId = useId();
  const [copied, setCopied] = useState(false);
  const title = copied ? t('gameMenu.copied') : (ownTitle ?? t('gameMenu.share'));
  const share = async () => {
    const shared = await shareLink();
    if (shared === 'copied') setCopied(true);
  };
  return (
    <li>
      <button
        type="button"
        className={styles.item}
        aria-label={title}
        aria-describedby={subtitle ? subtitleId : undefined}
        onClick={() => void share()}
      >
        <Icon name="iosShare" size={22} />
        <span className={styles.itemText}>
          <span className={styles.itemTitle}>{title}</span>
          {subtitle && (
            <span id={subtitleId} className={styles.itemSubtitle} data-testid="game-room-code">
              {subtitle}
            </span>
          )}
        </span>
      </button>
    </li>
  );
}

interface MenuItemProps {
  readonly icon: IconName;
  readonly title: string;
  readonly subtitle?: string;
  readonly onSelect: () => void;
}

/** Closes the menu and then does what it says, so a sheet it opens is the only one on screen. */
export function MenuItem({ icon, title, subtitle, onSelect }: MenuItemProps) {
  const subtitleId = useId();
  return (
    <li>
      <Dialog.Close asChild>
        <button
          type="button"
          className={styles.item}
          aria-label={title}
          aria-describedby={subtitle ? subtitleId : undefined}
          onClick={onSelect}
        >
          <Icon name={icon} size={22} />
          <span className={styles.itemText}>
            <span className={styles.itemTitle}>{title}</span>
            {subtitle && (
              <span id={subtitleId} className={styles.itemSubtitle}>
                {subtitle}
              </span>
            )}
          </span>
        </button>
      </Dialog.Close>
    </li>
  );
}

/** One setting for sound and vibration alike; it does not close the menu. */
export function SoundRow() {
  const { t } = useTranslation();
  const labelId = useId();
  const hintId = useId();
  const [muted, setMuted] = useMuted();
  return (
    <li className={styles.soundRow}>
      <Icon name={muted ? 'volumeOff' : 'volumeUp'} size={22} />
      <span className={styles.itemText}>
        <span id={labelId} className={styles.itemTitle}>
          {t('sound.label')}
        </span>
        <span id={hintId} className={styles.itemSubtitle}>
          {t('sound.hint')}
        </span>
      </span>
      <Switch
        checked={!muted}
        aria-labelledby={labelId}
        aria-describedby={hintId}
        onChange={(event) => setMuted(!event.target.checked)}
      />
    </li>
  );
}
