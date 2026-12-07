import type { LeagueDto } from '@thelever-app/protocol';
import { Dialog } from 'radix-ui';
import { useTranslation } from 'react-i18next';
import { Avatar } from '../avatar/avatar.tsx';
import { Icon } from '../components/icon.tsx';
import { MenuItem, type Shared, ShareRow, SoundRow } from '../game/game-menu.tsx';
import menu from '../game/game-menu.module.css';
import confirm from '../game/reveal-early-dialog.module.css';
import styles from '../daily/daily.module.css';

interface LeagueMenuProps {
  readonly league: LeagueDto;
  /** Only for whoever manages the league: its members, to take them out or bring them back. */
  readonly onMembers: (() => void) | undefined;
  /** While someone has not answered today: tells the league who is missing. */
  readonly onTell: (() => Promise<Shared>) | undefined;
  readonly onShareLink: () => Promise<Shared>;
  /** While today’s dilemma is on screen: reporting it, once. */
  readonly report: { readonly reported: boolean; readonly onReport: () => void } | undefined;
  /** The ranking of the week, from any step of the day. */
  readonly onWeek: () => void;
  readonly onLeave: () => void;
  readonly onHome: () => void;
}

/** «Más opciones» in a league and the menu it opens. */
export function LeagueMenu({
  league,
  onMembers,
  onTell,
  onShareLink,
  report,
  onWeek,
  onLeave,
  onHome,
}: LeagueMenuProps) {
  const { t } = useTranslation();
  return (
    <Dialog.Root>
      <Dialog.Trigger asChild>
        <button type="button" className={menu.trigger} aria-label={t('gameMenu.open')}>
          <Icon name="moreVert" size={22} />
        </button>
      </Dialog.Trigger>
      <Dialog.Portal>
        <Dialog.Overlay className={menu.overlay} />
        <Dialog.Content className={menu.sheet} aria-describedby={undefined}>
          <div aria-hidden="true" className={menu.handle} />
          <Dialog.Title className={menu.hidden}>
            {t('league.menu.title', { name: league.name })}
          </Dialog.Title>
          <ul className={menu.items}>
            {onMembers && (
              <MenuItem
                icon="groups"
                title={t('league.menu.members')}
                subtitle={t('league.menu.membersSubtitle')}
                onSelect={onMembers}
              />
            )}
            {onTell && (
              <ShareRow
                share={onTell}
                title={t('league.menu.tell')}
                subtitle={t('league.menu.tellSubtitle')}
              />
            )}
            <ShareRow share={onShareLink} />
            {report && !report.reported && (
              <MenuItem
                icon="flag"
                title={t('gameMenu.report')}
                subtitle={t('league.menu.reportSubtitle')}
                onSelect={report.onReport}
              />
            )}
            {report?.reported && (
              <li>
                <span className={menu.done} aria-disabled="true">
                  <Icon name="checkCircle" size={22} />
                  <span className={menu.itemTitle}>{t('gameMenu.reported')}</span>
                </span>
              </li>
            )}
            <MenuItem icon="leaderboard" title={t('league.week.see')} onSelect={onWeek} />
            <MenuItem
              icon="logout"
              title={t('league.menu.leave')}
              subtitle={t('league.menu.leaveSubtitle')}
              onSelect={onLeave}
            />
            <SoundRow />
          </ul>
          <hr className={menu.divider} />
          <ul className={menu.items}>
            <MenuItem icon="home" title={t('gameMenu.home')} onSelect={onHome} />
          </ul>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

interface ConfirmDialogProps {
  readonly open: boolean;
  readonly onOpenChange: (open: boolean) => void;
  readonly title: string;
  readonly body: readonly string[];
  readonly confirmLabel: string;
  readonly cancelLabel: string;
  readonly onConfirm: () => void;
}

/** A choice that cannot be taken back without asking: leaving the league, taking someone out. */
export function ConfirmDialog({
  open,
  onOpenChange,
  title,
  body,
  confirmLabel,
  cancelLabel,
  onConfirm,
}: ConfirmDialogProps) {
  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay className={confirm.overlay} />
        <Dialog.Content className={confirm.dialog}>
          <div aria-hidden="true" className={confirm.hazard} />
          <Dialog.Title className={confirm.title}>{title}</Dialog.Title>
          <Dialog.Description asChild>
            <div>
              {body.map((paragraph) => (
                <p key={paragraph} className={confirm.body}>
                  {paragraph}
                </p>
              ))}
            </div>
          </Dialog.Description>
          <div className={confirm.actions}>
            <button
              type="button"
              className={confirm.launch}
              onClick={() => {
                onConfirm();
                onOpenChange(false);
              }}
            >
              {confirmLabel}
            </button>
            <Dialog.Close asChild>
              <button type="button" className={confirm.wait}>
                {cancelLabel}
              </button>
            </Dialog.Close>
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

interface MembersSheetProps {
  readonly league: LeagueDto;
  readonly open: boolean;
  readonly onOpenChange: (open: boolean) => void;
  readonly onTakeOut: (member: LeagueDto['members'][number]) => void;
  readonly onBringBack: (memberId: string) => void;
}

/**
 * «Miembros de la liga», only for whoever manages it: who is in it and how they are doing today,
 * each with «Sacar», and those taken out, with «Volver a meter».
 */
export function MembersSheet({
  league,
  open,
  onOpenChange,
  onTakeOut,
  onBringBack,
}: MembersSheetProps) {
  const { t } = useTranslation();
  const answered = new Set(league.today.flatMap((today) => today.answered));
  const lineOf = ({ memberId, inactive }: LeagueDto['members'][number]) =>
    inactive
      ? t('league.members.inactive')
      : answered.has(memberId)
        ? t('league.members.answered')
        : t('league.members.missing');

  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay className={menu.overlay} />
        <Dialog.Content
          className={menu.sheet}
          aria-describedby={undefined}
          data-testid="league-members"
        >
          <div aria-hidden="true" className={menu.handle} />
          <Dialog.Title className={styles.heading}>{t('league.members.title')}</Dialog.Title>
          <p className={styles.label}>{t('league.members.in')}</p>
          <ul className={styles.members}>
            {league.members.map((member) => (
              <li key={member.memberId} className={styles.member} data-member={member.nickname}>
                <Avatar avatar={member.avatar} size="sm" />
                <span className={styles.memberName}>
                  {member.memberId === league.youId
                    ? t('league.you', { nickname: member.nickname })
                    : member.nickname}
                  <span className={styles.leagueLine}> · {lineOf(member)}</span>
                </span>
                {member.memberId !== league.youId && (
                  <button type="button" className={styles.small} onClick={() => onTakeOut(member)}>
                    {t('league.members.takeOut')}
                  </button>
                )}
              </li>
            ))}
          </ul>
          {league.takenOut.length > 0 && (
            <>
              <p className={styles.label}>{t('league.members.takenOut')}</p>
              <ul className={styles.members}>
                {league.takenOut.map((member) => (
                  <li
                    key={member.memberId}
                    className={styles.member}
                    data-taken-out={member.nickname}
                  >
                    <Avatar avatar={member.avatar} size="sm" dimmed />
                    <span className={styles.memberName}>
                      {member.nickname}
                      <span className={styles.leagueLine}>
                        {' '}
                        · {t('league.members.cannotComeBack')}
                      </span>
                    </span>
                    <button
                      type="button"
                      className={styles.small}
                      onClick={() => onBringBack(member.memberId)}
                    >
                      {t('league.members.bringBack')}
                    </button>
                  </li>
                ))}
              </ul>
            </>
          )}
          <p className={styles.note}>{t('league.members.onlyYou')}</p>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
