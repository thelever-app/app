import type { LeagueDto } from '@thelever-app/protocol';
import { Dialog } from 'radix-ui';
import { useTranslation } from 'react-i18next';
import { useLocation, useNavigate } from 'react-router';
import { useAccount } from '../account/account-context.tsx';
import { SIGN_IN_PATH } from '../account/account-paths.ts';
import { signInFrom } from '../account/sign-in-screen.tsx';
import { Avatar } from '../avatar/avatar.tsx';
import { Icon } from '../components/icon.tsx';
import sheet from '../components/sheet.module.css';
import { MenuItem, type Shared, ShareRow, SoundRow } from '../game/game-menu.tsx';
import menu from '../game/game-menu.module.css';
import styles from './league.module.css';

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
  const { email } = useAccount();
  const navigate = useNavigate();
  const { pathname, search } = useLocation();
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
            {email === undefined && (
              <MenuItem
                icon="accountCircle"
                title={t('account.signIn')}
                onSelect={() =>
                  void navigate(SIGN_IN_PATH, { state: signInFrom(pathname, search) })
                }
              />
            )}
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
        <Dialog.Overlay className={sheet.overlay} />
        <Dialog.Content
          className={`${sheet.sheet} ${sheet.roomy}`}
          aria-describedby={undefined}
          data-testid="league-members"
        >
          <div aria-hidden="true" className={sheet.handle} />
          <div className={sheet.top}>
            <Dialog.Title className={sheet.title}>{t('league.members.title')}</Dialog.Title>
            <Dialog.Close className={sheet.close} aria-label={t('league.members.close')}>
              <Icon name="close" />
            </Dialog.Close>
          </div>
          <section className={styles.members} aria-labelledby="league-members-in">
            <span id="league-members-in" className={styles.signage}>
              {t('league.members.in')}
            </span>
            <ul className={styles.memberList}>
              {league.members.map((member) => (
                <li key={member.memberId} className={styles.member} data-member={member.nickname}>
                  <Avatar avatar={member.avatar} size="md" />
                  <span className={styles.memberText}>
                    <span className={styles.nickname}>
                      {member.memberId === league.youId
                        ? t('league.you', { nickname: member.nickname })
                        : member.nickname}
                    </span>
                    <span className={styles.detail}>{lineOf(member)}</span>
                  </span>
                  {member.memberId !== league.youId && (
                    <button
                      type="button"
                      className={styles.memberAction}
                      onClick={() => onTakeOut(member)}
                    >
                      {t('league.members.takeOut')}
                    </button>
                  )}
                </li>
              ))}
            </ul>
          </section>
          {league.takenOut.length > 0 && (
            <section className={styles.members} aria-labelledby="league-members-taken-out">
              <span id="league-members-taken-out" className={styles.signage}>
                {t('league.members.takenOut')}
              </span>
              <ul className={styles.memberList}>
                {league.takenOut.map((member) => (
                  <li
                    key={member.memberId}
                    className={styles.member}
                    data-taken-out={member.nickname}
                  >
                    <Avatar avatar={member.avatar} size="md" dimmed />
                    <span className={styles.memberText}>
                      <span className={styles.nickname}>{member.nickname}</span>
                      <span className={styles.detail}>{t('league.members.cannotComeBack')}</span>
                    </span>
                    <button
                      type="button"
                      className={styles.memberAction}
                      onClick={() => onBringBack(member.memberId)}
                    >
                      {t('league.members.bringBack')}
                    </button>
                  </li>
                ))}
              </ul>
            </section>
          )}
          <p className={styles.sheetNote}>{t('league.members.onlyYou')}</p>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
