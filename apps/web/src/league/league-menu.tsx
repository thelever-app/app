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
  /** While someone has not answered today: tells the league who is missing. */
  readonly onTell: (() => Promise<Shared>) | undefined;
  readonly onShareLink: () => Promise<Shared>;
  /** While today’s dilemma is on screen: reporting it, once. */
  readonly report: { readonly reported: boolean; readonly onReport: () => void } | undefined;
  readonly onLeave: () => void;
  /** On a daily dilemma: back to the home of the league, and to the home of the app. */
  readonly away?: { readonly onLeague: () => void; readonly onHome: () => void } | undefined;
}

/**
 * «Más opciones» in a league and the menu it opens: on its home, only what can be done with the
 * league; on a daily dilemma, also reporting it and the ways back.
 */
export function LeagueMenu({
  league,
  onTell,
  onShareLink,
  report,
  onLeave,
  away,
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
            <MenuItem
              icon="logout"
              title={t('league.menu.leave')}
              subtitle={t('league.menu.leaveSubtitle')}
              onSelect={onLeave}
            />
            <SoundRow />
          </ul>
          {away && (
            <>
              <hr className={menu.divider} />
              <ul className={menu.items}>
                <MenuItem icon="arrowBack" title={t('league.back')} onSelect={away.onLeague} />
                <MenuItem icon="home" title={t('gameMenu.home')} onSelect={away.onHome} />
              </ul>
            </>
          )}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

interface MembersSheetProps {
  readonly league: LeagueDto;
  readonly open: boolean;
  readonly onOpenChange: (open: boolean) => void;
  /** Only for whoever manages the league: taking members out and bringing them back. */
  readonly manage:
    | {
        readonly onTakeOut: (member: LeagueDto['members'][number]) => void;
        readonly onBringBack: (memberId: string) => void;
      }
    | undefined;
}

/**
 * «Miembros de la liga»: who is in it and how they are doing today. Whoever manages it also takes
 * each one out with «Sacar», and brings back those taken out with «Volver a meter».
 */
export function MembersSheet({ league, open, onOpenChange, manage }: MembersSheetProps) {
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
                  {manage && member.memberId !== league.youId && (
                    <button
                      type="button"
                      className={styles.memberAction}
                      onClick={() => manage.onTakeOut(member)}
                    >
                      {t('league.members.takeOut')}
                    </button>
                  )}
                </li>
              ))}
            </ul>
          </section>
          {manage && league.takenOut.length > 0 && (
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
                      onClick={() => manage.onBringBack(member.memberId)}
                    >
                      {t('league.members.bringBack')}
                    </button>
                  </li>
                ))}
              </ul>
            </section>
          )}
          {manage && <p className={styles.sheetNote}>{t('league.members.onlyYou')}</p>}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
