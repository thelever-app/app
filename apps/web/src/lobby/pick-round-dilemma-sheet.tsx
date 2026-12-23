import { GAP_MARKER } from '@thelever-app/protocol';
import { Dialog } from 'radix-ui';
import { useEffect, useId, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Icon } from '../components/icon.tsx';
import { DilemmaText } from '../game/dilemma-text.tsx';
import { deviceLanguage } from '../i18n/i18n.ts';
import { CATEGORIES, type Category } from './categories.ts';
import { MoreDilemmas } from './more-dilemmas.tsx';
import { useRoomApi } from '../room/room-api-context.tsx';
import type { MyDilemmaSummary } from '../my-dilemmas/my-dilemmas.ts';
import {
  type DilemmaSource,
  type FoundDilemma,
  myRoomDilemmas,
  roomDilemmas,
  useDilemmaSearch,
} from './use-dilemma-search.ts';
import styles from './pick-round-dilemma-sheet.module.css';
import sheet from './sheet.module.css';

/** Where the picker looks: the catalog, or the dilemmas the player created. */
type Tab = 'catalog' | 'mine';

/** «Mis dilemas», beside the catalog, where the player puts one of their own dilemmas. */
export interface MyDilemmasTab {
  /** Where the player's own dilemmas that suit the room are searched; none without an account. */
  readonly source: DilemmaSource | undefined;
  /** Every dilemma of the player, once known: to open on them, and to show those in review. */
  readonly dilemmas: readonly MyDilemmaSummary[] | undefined;
  /** With no dilemma yet, «Crear un dilema» makes the round a new one and opens the form. */
  readonly onCreate: () => void;
  /** Without an account, to sign in, where their dilemmas are kept. */
  readonly onSignIn: () => void;
}

interface PickRoundDilemmaSheetProps {
  /** Where the dilemmas are searched: those that suit the room, or the game to send. */
  readonly source: DilemmaSource;
  /** What the search shows, in the words of the room or of the sent game. */
  readonly hint?: string | undefined;
  /** The number of the round, from 1, in the order the game plays them. */
  readonly roundNumber: number;
  /** The dilemma the round has now, checked from the start. */
  readonly current?: string | undefined;
  /** The dilemmas in the other rounds, with the number of each round: none can be chosen again. */
  readonly taken: ReadonlyMap<string, number>;
  readonly onPick: (dilemma: FoundDilemma) => void;
  readonly onClose: () => void;
  /** «Mis dilemas», where the room lets the player put a dilemma of their own. */
  readonly mine?: MyDilemmasTab | undefined;
}

/**
 * The dilemma of one round: whoever chooses it, the host or a player, searches the catalog by
 * category and by text and chooses one that is in no other round. A full screen over the lobby.
 */
export function PickRoundDilemmaSheet({
  source,
  hint,
  roundNumber,
  current,
  taken,
  onPick,
  onClose,
  mine,
}: PickRoundDilemmaSheetProps) {
  const { t } = useTranslation();
  const tabsId = useId();
  const [category, setCategory] = useState<Category | undefined>(undefined);
  const [text, setText] = useState('');
  // The one checked, once the player taps it; the one the round has until then.
  const [chosen, setChosen] = useState<FoundDilemma | undefined>(undefined);
  const chosenId = chosen?.dilemmaId ?? current;
  // The tab the player chose; until then, their dilemmas if they have any, once known.
  const [tabChosen, setTab] = useState<Tab | undefined>(undefined);
  const tab = tabChosen ?? openingTab(mine);
  const inMine = tab === 'mine' && mine !== undefined;
  const search = useDilemmaSearch(inMine && mine.source ? mine.source : source, { category, text });
  const searched = search.status === 'failed' || tab === undefined ? [] : search.dilemmas;
  // Without an account, or with no dilemma yet, the tab of the player's dilemmas invites instead.
  const invitation = !inMine
    ? undefined
    : mine.source === undefined
      ? 'sign-in'
      : mine.dilemmas?.length === 0 && search.status === 'found' && searched.length === 0
        ? 'create'
        : undefined;
  const found = invitation ? [] : searched;
  const inReview =
    inMine && !invitation
      ? inReviewMatching(mine.dilemmas ?? [], category, text, t('pickDilemmas.someone'))
      : [];

  const confirm = () => {
    if (chosen && chosen.dilemmaId !== current) onPick(chosen);
    onClose();
  };

  return (
    <Dialog.Root open onOpenChange={(open) => !open && onClose()}>
      <Dialog.Portal>
        {/* The overlay holds the scroll lock of the picker: without it, the lock of the settings
            below would keep the lists of the picker from scrolling. */}
        <Dialog.Overlay className={styles.overlay} />
        <Dialog.Content className={styles.screen} aria-describedby={undefined}>
          <header className={styles.header}>
            <div className={styles.headerTop}>
              <Dialog.Close className={styles.back} aria-label={t('pickDilemmas.back')}>
                <Icon name="arrowBack" />
              </Dialog.Close>
              <Dialog.Title className={sheet.title}>
                {t('pickDilemmas.title', { number: roundNumber })}
              </Dialog.Title>
            </div>
            {mine && (
              <div className={styles.tabs} role="tablist" aria-label={t('pickDilemmas.sources')}>
                {(['catalog', 'mine'] as const).map((option) => (
                  <button
                    key={option}
                    type="button"
                    role="tab"
                    id={`${tabsId}-${option}`}
                    aria-selected={tab === option}
                    aria-controls={`${tabsId}-panel`}
                    className={styles.tab}
                    onClick={() => setTab(option)}
                  >
                    {t(`pickDilemmas.${option}`)}
                  </button>
                ))}
              </div>
            )}
            <label className={styles.searchField}>
              <Icon name="search" size={22} />
              <input
                type="search"
                className={styles.searchInput}
                aria-label={t('pickDilemmas.search')}
                placeholder={t('pickDilemmas.searchPlaceholder')}
                value={text}
                onChange={(event) => setText(event.target.value)}
              />
            </label>
            <div
              className={styles.chips}
              role="radiogroup"
              aria-label={t('pickDilemmas.categories')}
            >
              {[undefined, ...CATEGORIES].map((id) => (
                <button
                  key={id ?? 'all'}
                  type="button"
                  role="radio"
                  aria-checked={category === id}
                  className={styles.chip}
                  onClick={() => setCategory(id)}
                >
                  {id ? t(`categories.${id}`) : t('pickDilemmas.all')}
                </button>
              ))}
            </div>
          </header>
          <div
            className={styles.list}
            aria-busy={search.status === 'searching' || tab === undefined}
            {...(mine && {
              id: `${tabsId}-panel`,
              role: 'tabpanel',
              'aria-labelledby': `${tabsId}-${tab ?? 'catalog'}`,
            })}
          >
            {invitation === 'sign-in' && (
              <Invitation
                icon="accountCircle"
                title={t('pickDilemmas.signInTitle')}
                action={t('account.signIn')}
                onAction={() => mine?.onSignIn()}
              />
            )}
            {invitation === 'create' && (
              <Invitation
                icon="editNote"
                title={t('pickDilemmas.mineEmptyTitle')}
                text={t('pickDilemmas.mineEmptyText')}
                action={t('pickDilemmas.create')}
                onAction={() => mine?.onCreate()}
              />
            )}
            {!invitation && tab !== undefined && (
              <p className={sheet.hint}>
                {inMine ? t('pickDilemmas.mineHint') : (hint ?? t('pickDilemmas.hint'))}
              </p>
            )}
            {!invitation &&
              search.status === 'found' &&
              tab !== undefined &&
              found.length === 0 &&
              inReview.length === 0 && <p className={sheet.hint}>{t('pickDilemmas.empty')}</p>}
            <div className={styles.dilemmas} role="radiogroup" aria-label={t('pickDilemmas.list')}>
              {found.map((dilemma) => {
                const inRound = taken.get(dilemma.dilemmaId);
                const checked = inRound === undefined && chosenId === dilemma.dilemmaId;
                return (
                  <button
                    key={dilemma.dilemmaId}
                    type="button"
                    role="radio"
                    aria-checked={checked}
                    aria-disabled={inRound !== undefined}
                    className={`${sheet.dilemma} ${styles.dilemma}`}
                    onClick={() => inRound === undefined && setChosen(dilemma)}
                  >
                    <Icon
                      name={
                        inRound !== undefined
                          ? 'block'
                          : checked
                            ? 'radioChecked'
                            : 'radioUnchecked'
                      }
                      size={22}
                    />
                    <span className={sheet.dilemmaText}>
                      <span className={sheet.dilemmaTitle}>
                        <DilemmaText
                          text={dilemma.text}
                          personInTheGap={t('pickDilemmas.someone')}
                        />
                      </span>
                      {inRound !== undefined ? (
                        <span className={`${sheet.dilemmaMeta} ${styles.taken}`}>
                          {t('pickDilemmas.taken', { number: inRound })}
                        </span>
                      ) : (
                        <span className={sheet.dilemmaMeta}>
                          {[
                            t(`categories.${dilemma.category}`, { defaultValue: dilemma.category }),
                            t('pickDilemmas.options', { count: dilemma.optionCount }),
                          ].join(' · ')}
                        </span>
                      )}
                      {(dilemma.minimumAge === 18 || dilemma.compromising) && (
                        <span className={styles.marks}>
                          {dilemma.minimumAge === 18 && (
                            <span className={styles.mark}>
                              <Icon name="adultsOnly" size={14} />
                              {t('pickDilemmas.adultsOnly')}
                            </span>
                          )}
                          {dilemma.compromising && (
                            <span className={styles.mark}>
                              <Icon name="heartBroken" size={14} />
                              {t('pickDilemmas.compromising')}
                            </span>
                          )}
                        </span>
                      )}
                    </span>
                  </button>
                );
              })}
              {inReview.map((dilemma) => (
                <button
                  key={dilemma.dilemmaId}
                  type="button"
                  role="radio"
                  aria-checked={false}
                  aria-disabled
                  className={`${sheet.dilemma} ${styles.dilemma}`}
                >
                  <Icon name="hourglass" size={22} />
                  <span className={sheet.dilemmaText}>
                    <span className={sheet.dilemmaTitle}>
                      <DilemmaText text={dilemma.text} personInTheGap={t('pickDilemmas.someone')} />
                    </span>
                    <span className={`${sheet.dilemmaMeta} ${styles.taken}`}>
                      {t('pickDilemmas.inReview')}
                    </span>
                  </span>
                </button>
              ))}
            </div>
            {!invitation && tab !== undefined && <MoreDilemmas search={search} />}
          </div>
          <footer className={styles.footer}>
            <button
              type="button"
              className={sheet.primary}
              disabled={chosenId === undefined}
              onClick={confirm}
            >
              {chosenId === undefined
                ? t('pickDilemmas.none')
                : t('pickDilemmas.put', { number: roundNumber })}
            </button>
          </footer>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

/** The tab the picker opens on: the player's dilemmas if they have any, once known. */
function openingTab(mine: MyDilemmasTab | undefined): Tab | undefined {
  if (mine?.source === undefined) return 'catalog';
  if (mine.dilemmas === undefined) return undefined;
  return mine.dilemmas.length > 0 ? 'mine' : 'catalog';
}

/** The player's dilemmas still in review that match the category and what was typed. */
function inReviewMatching(
  dilemmas: readonly MyDilemmaSummary[],
  category: Category | undefined,
  text: string,
  someone: string,
): MyDilemmaSummary[] {
  const typed = text.trim().toLocaleLowerCase();
  return dilemmas.filter(
    (dilemma) =>
      dilemma.status === 'in-review' &&
      (category === undefined || dilemma.category === category) &&
      dilemma.text.replaceAll(GAP_MARKER, someone).toLocaleLowerCase().includes(typed),
  );
}

interface InvitationProps {
  readonly icon: 'accountCircle' | 'editNote';
  readonly title: string;
  readonly text?: string | undefined;
  readonly action: string;
  readonly onAction: () => void;
}

/** In place of the dilemmas of the player: to sign in, or to create the first one. */
function Invitation({ icon, title, text, action, onAction }: InvitationProps) {
  return (
    <div className={styles.invitation}>
      <span aria-hidden="true" className={styles.invitationIcon}>
        <Icon name={icon} size={28} />
      </span>
      <p className={styles.invitationTitle}>{title}</p>
      {text && <p className={sheet.hint}>{text}</p>}
      <button type="button" className={sheet.primary} onClick={onAction}>
        {action}
      </button>
    </div>
  );
}

/** The sheet, searching the dilemmas that suit the room. */
export function RoomPickRoundDilemmaSheet({
  roomId,
  mine,
  ...props
}: Omit<PickRoundDilemmaSheetProps, 'source' | 'hint' | 'mine'> & {
  readonly roomId: string;
  /** «Mis dilemas», whose dilemmas the sheet asks for once the player has an account. */
  readonly mine?:
    (Pick<MyDilemmasTab, 'onCreate' | 'onSignIn'> & { readonly signedIn: boolean }) | undefined;
}) {
  const { i18n } = useTranslation();
  const language = deviceLanguage(i18n);
  const api = useRoomApi();
  const source = useMemo(() => roomDilemmas(api, roomId), [api, roomId]);
  const own = useMemo(() => myRoomDilemmas(api, roomId), [api, roomId]);
  const signedIn = mine?.signedIn ?? false;
  const [dilemmas, setDilemmas] = useState<readonly MyDilemmaSummary[] | undefined>(undefined);

  useEffect(() => {
    if (!signedIn) return;
    let current = true;
    api.myDilemmas(language).then(
      (found) => current && setDilemmas(found.dilemmas),
      // Without them, the sheet opens on the catalog, and the tab searches as ever.
      () => current && setDilemmas([]),
    );
    return () => {
      current = false;
    };
  }, [api, signedIn, language]);

  return (
    <PickRoundDilemmaSheet
      source={source}
      mine={
        mine && {
          onCreate: mine.onCreate,
          onSignIn: mine.onSignIn,
          source: signedIn ? own : undefined,
          dilemmas,
        }
      }
      {...props}
    />
  );
}
