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
  /** None while the member already rests. */
  readonly onRest: (() => void) | undefined;
  /** Leaving the league or, with nobody else in it, deleting it. */
  readonly onLeave: () => void;
  /** On a daily dilemma: back to the home of the league, and to the home of the app. */
  readonly away?: { readonly onLeague: () => void; readonly onHome: () => void } | undefined;
}

/**
 * «Más opciones» in a league and the menu it opens: on its home, only what can be done with the
 * league; on a daily dilemma, also reporting it and the ways back. With nobody else in the league
 * there is nobody to tell, nor to rest from, and leaving it deletes it.
 */
export function LeagueMenu({
  league,
  onTell,
  onShareLink,
  report,
  onRest,
  onLeave,
  away,
}: LeagueMenuProps) {
  const { t } = useTranslation();
  const { email } = useAccount();
  const navigate = useNavigate();
  const { pathname, search } = useLocation();
  const alone = league.members.length === 1;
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
            {onTell && !alone && (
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
            <SoundRow />
            {onRest && !alone && (
              <MenuItem
                icon="bedtime"
                title={t('league.menu.rest')}
                subtitle={t('league.menu.restSubtitle')}
                onSelect={onRest}
              />
            )}
            {alone ? (
              <MenuItem
                icon="delete"
                title={t('league.menu.delete')}
                subtitle={t('league.menu.deleteSubtitle')}
                onSelect={onLeave}
              />
            ) : (
              <MenuItem
                icon="logout"
                title={t('league.menu.leave')}
                subtitle={t('league.menu.leaveSubtitle')}
                onSelect={onLeave}
              />
            )}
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
  /** From the own row: changing the nickname and the avatar the league sees. */
  readonly onChangeProfile: () => void;
  /** Only for whoever manages the league: taking members out and bringing them back. */
  readonly manage:
    | {
        readonly onTakeOut: (member: LeagueDto['members'][number]) => void;
        readonly onBringBack: (memberId: string) => void;
      }
    | undefined;
}

/**
 * «Miembros de la liga»: who is in it and how they are doing today, the member first, whose row
 * changes their nickname and avatar. Whoever manages it also takes each one out with «Sacar», and
 * brings back those taken out with «Volver a meter».
 */
export function MembersSheet({
  league,
  open,
  onOpenChange,
  onChangeProfile,
  manage,
}: MembersSheetProps) {
  const { t, i18n } = useTranslation();
  const answered = new Set(league.today.flatMap((today) => today.answered));
  const day = new Intl.DateTimeFormat(i18n.language, {
    day: 'numeric',
    month: 'long',
    timeZone: 'UTC',
  });
  const lineOf = ({
    memberId,
    inactive,
    lastAnsweredOn,
    resting,
  }: LeagueDto['members'][number]) => {
    if (resting) {
      return memberId === league.youId ? t('league.resting.title') : t('league.members.resting');
    }
    if (memberId === league.youId) {
      return answered.has(memberId)
        ? t('league.members.answeredYou')
        : t('league.members.missingYou');
    }
    if (inactive) {
      return lastAnsweredOn === null
        ? t('league.members.inactiveNever')
        : t('league.members.inactive', {
            date: day.format(new Date(`${lastAnsweredOn}T00:00:00Z`)),
          });
    }
    return answered.has(memberId) ? t('league.members.answered') : t('league.members.missing');
  };
  const members = [
    ...league.members.filter(({ memberId }) => memberId === league.youId),
    ...league.members.filter(({ memberId }) => memberId !== league.youId),
  ];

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
          <section
            className={styles.members}
            {...(manage
              ? { 'aria-labelledby': 'league-members-in' }
              : { 'aria-label': t('league.members.title') })}
          >
            {manage && (
              <span id="league-members-in" className={styles.signage}>
                {t('league.members.in')}
              </span>
            )}
            <ul className={styles.memberList}>
              {members.map((member) => (
                <li key={member.memberId} className={styles.member} data-member={member.nickname}>
                  {member.memberId === league.youId ? (
                    <button
                      type="button"
                      className={styles.ownMember}
                      aria-describedby={`league-member-line-${member.memberId}`}
                      aria-label={t('lobby.toChangeProfile', {
                        name: t('league.you', { nickname: member.nickname }),
                      })}
                      onClick={onChangeProfile}
                    >
                      <span className={styles.ownAvatar}>
                        <Avatar avatar={member.avatar} size="md" />
                      </span>
                      <span className={styles.memberText}>
                        <span className={styles.ownNickname}>
                          <span className={styles.nickname}>
                            {t('league.you', { nickname: member.nickname })}
                          </span>
                          <span className={styles.editMark} aria-hidden="true">
                            <Icon name="edit" size={16} />
                          </span>
                        </span>
                        <span
                          id={`league-member-line-${member.memberId}`}
                          className={styles.detail}
                        >
                          {lineOf(member)}
                        </span>
                      </span>
                    </button>
                  ) : (
                    <>
                      <Avatar avatar={member.avatar} size="md" />
                      <span className={styles.memberText}>
                        <span className={styles.nickname}>{member.nickname}</span>
                        <span className={styles.detail}>{lineOf(member)}</span>
                      </span>
                    </>
                  )}
                  {manage && member.memberId !== league.youId && (
                    <button
                      type="button"
                      className={styles.memberAction}
                      aria-label={t('league.takeOut.confirm', { nickname: member.nickname })}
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
                      aria-label={t('league.members.bringBackLabel', {
                        nickname: member.nickname,
                      })}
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
