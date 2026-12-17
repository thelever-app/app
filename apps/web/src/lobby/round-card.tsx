import type { RoomSettingsDto, RoundContentDto } from '@thelever-app/protocol';
import { type ReactNode, useId } from 'react';
import { useTranslation } from 'react-i18next';
import { Icon, type IconName } from '../components/icon.tsx';
import { CATEGORIES, type Category } from './categories.ts';
import { toggledCategory } from './rounds.ts';
import styles from './room-settings-sheet.module.css';

/** What every way to play sets the same: the room adds its time per dilemma, a sent game its deadline. */
export type PlaySettings = Pick<
  RoomSettingsDto,
  'variant' | 'adultsOnly' | 'compromisingDilemmas' | 'newDilemmas'
>;

/** Where the dilemma of a round may come from, with its symbol. */
export type Origins<O extends string> = readonly (readonly [O, IconName])[];

/** The translation of a key, as the rounds use it. */
export type Translate = (key: string, options?: Readonly<Record<string, unknown>>) => string;

export const ANY_CONTENT: RoundContentDto = { age: 'any', compromising: 'any' };

/** Whether the settings let the random rounds choose that part of their content. */
export function allows(settings: PlaySettings, axis: keyof RoundContentDto): boolean {
  return axis === 'age' ? settings.adultsOnly : settings.compromisingDilemmas;
}

/** The content with each part the settings do not allow back to any. */
export function allowedIn(settings: PlaySettings, content: RoundContentDto): RoundContentDto {
  return {
    age: allows(settings, 'age') ? content.age : 'any',
    compromising: allows(settings, 'compromising') ? content.compromising : 'any',
  };
}

/** «De todas las categorías», «De Honestidad», «De Honestidad o Lealtad» or «De 3 categorías». */
export function fromCategories(categories: readonly Category[] | null, t: Translate): string {
  if (categories === null) return t('settings.rounds.fromAll');
  const [first, second] = categories.map((category) => t(`categories.${category}`));
  if (categories.length === 1) return t('settings.rounds.fromOne', { category: first });
  if (categories.length === 2) return t('settings.rounds.fromTwo', { first, second });
  return t('settings.rounds.fromSome', { count: categories.length });
}

/** The line a folded random round reads: its categories and the content that is not «Da igual». */
export function randomSummary(
  categories: readonly Category[] | null,
  content: RoundContentDto,
  settings: PlaySettings,
  t: Translate,
): string {
  const { age, compromising } = allowedIn(settings, content);
  return [
    fromCategories(categories, t),
    age === 'any' ? undefined : t(`settings.content.age.${age}`),
    compromising === 'no' ? t('settings.rounds.summary.notCompromising') : undefined,
    compromising === 'yes' ? t('settings.content.compromising.label') : undefined,
  ]
    .filter((part) => part !== undefined)
    .join(' · ');
}

interface RoundCardProps<O extends string> {
  /** From 1, in the order the game plays them. */
  readonly number: number;
  /** Where its dilemma comes from now. */
  readonly origin: O;
  /** Where its dilemma may come from; none for a round whose origin the player cannot change. */
  readonly origins: Origins<O> | undefined;
  /** The line it reads folded. */
  readonly summary: string;
  /** Whether it shows what can be set, or only its summary line. */
  readonly unfolded: boolean;
  readonly onUnfold: (open: boolean) => void;
  readonly onOrigin: (origin: O) => void;
  /** Whether it can be taken out: not the only round left. */
  readonly removable: boolean;
  readonly onRemove: () => void;
  /** What it shows unfolded below its origins, by its origin. */
  readonly children: ReactNode;
  /** «Listo», where the rounds fold with it. */
  readonly onDone?: (() => void) | undefined;
}

/**
 * A round, folded into a line with its number, where its dilemma comes from and its content;
 * unfolded, where its dilemma comes from, the way to take it out and what its origin sets.
 */
export function RoundCard<O extends string>({
  number,
  origin,
  origins,
  summary,
  unfolded,
  onUnfold,
  onOrigin,
  removable,
  onRemove,
  children,
  onDone,
}: RoundCardProps<O>) {
  const { t } = useTranslation();
  const say = t as unknown as Translate;
  const bodyId = useId();
  const icon = ORIGIN_ICONS[origin] ?? 'shuffle';

  return (
    <li className={styles.round} data-unfolded={unfolded || undefined}>
      <button
        type="button"
        className={styles.roundHead}
        aria-expanded={unfolded}
        aria-controls={bodyId}
        onClick={() => onUnfold(!unfolded)}
      >
        <span aria-hidden="true" className={styles.roundNumber} data-testid="round-number">
          {number}
        </span>
        <span className={styles.roundSummary}>
          <span className={styles.roundOrigin}>
            <span className={styles.hidden}>{t('settings.rounds.round', { number })} </span>
            <Icon name={icon} size={18} />
            {say(`settings.rounds.origins.${origin}`)}
          </span>
          <span className={styles.roundLine} data-testid="round-summary">
            {summary}
          </span>
        </span>
        <Icon name={unfolded ? 'expandLess' : 'expandMore'} size={22} />
      </button>

      {unfolded && (
        <div id={bodyId} className={styles.roundBody}>
          {origins && (
            <div className={styles.roundTop}>
              <div
                className={styles.origins}
                role="radiogroup"
                aria-label={t('settings.rounds.origin', { number })}
              >
                {origins.map(([option, optionIcon]) => (
                  <button
                    key={option}
                    type="button"
                    role="radio"
                    aria-checked={origin === option}
                    className={styles.origin}
                    onClick={() => origin !== option && onOrigin(option)}
                  >
                    <Icon name={optionIcon} size={20} />
                    {say(`settings.rounds.origins.${option}`)}
                  </button>
                ))}
              </div>
              <button
                type="button"
                className={styles.removeRound}
                aria-label={t('settings.rounds.remove', { number })}
                disabled={!removable}
                onClick={onRemove}
              >
                <Icon name="close" size={22} />
              </button>
            </div>
          )}
          {children}
          {onDone && (
            <button type="button" className={styles.done} onClick={onDone}>
              <Icon name="check" size={20} />
              {t('settings.rounds.done')}
            </button>
          )}
        </div>
      )}
    </li>
  );
}

/** The symbol of each origin a round may have. */
const ORIGIN_ICONS: Readonly<Record<string, IconName>> = {
  random: 'shuffle',
  specific: 'pushPin',
  new: 'editNote',
};

interface RandomRoundBodyProps {
  readonly number: number;
  readonly categories: readonly Category[] | null;
  readonly content: RoundContentDto;
  /** The settings, which decide the contents a random round may have. */
  readonly settings: PlaySettings;
  /** Whether it shows the chips of its categories. */
  readonly expanded: boolean;
  readonly onExpand: (open: boolean) => void;
  readonly onChange: (change: {
    readonly categories: readonly Category[] | null;
    readonly content: RoundContentDto;
  }) => void;
}

/** What a random round sets: its categories and, where the settings allow it, its content. */
export function RandomRoundBody({
  number,
  categories,
  content,
  settings,
  expanded,
  onExpand,
  onChange,
}: RandomRoundBodyProps) {
  const { t } = useTranslation();
  const say = t as unknown as Translate;
  const categoriesId = useId();
  const summary = fromCategories(categories, say);

  return (
    <>
      <button
        type="button"
        className={styles.expander}
        aria-expanded={expanded}
        aria-controls={categoriesId}
        aria-label={t('settings.rounds.categoriesOf', { number, summary })}
        onClick={() => onExpand(!expanded)}
      >
        <span>{summary}</span>
        <Icon name={expanded ? 'expandLess' : 'expandMore'} size={22} />
      </button>
      {expanded && (
        <div
          id={categoriesId}
          className={styles.chips}
          role="group"
          aria-label={t('settings.rounds.categories', { number })}
        >
          <button
            type="button"
            role="checkbox"
            aria-checked={categories === null}
            className={styles.chip}
            onClick={() => onChange({ categories: null, content })}
          >
            {t('settings.rounds.allCategories')}
          </button>
          {CATEGORIES.map((category) => (
            <button
              key={category}
              type="button"
              role="checkbox"
              aria-checked={categories?.includes(category) ?? false}
              className={styles.chip}
              onClick={() =>
                onChange({ categories: toggledCategory(categories, category), content })
              }
            >
              {t(`categories.${category}`)}
            </button>
          ))}
        </div>
      )}
      {allows(settings, 'age') && (
        <AxisChoice
          label={t('settings.content.age.label')}
          icon="adultsOnly"
          options={[
            ['any', t('settings.content.age.any')],
            ['from-16', t('settings.content.age.from-16')],
            ['adults-only', t('settings.content.age.adults-only')],
          ]}
          value={content.age}
          onChange={(age) => onChange({ categories, content: { ...content, age } })}
        />
      )}
      {allows(settings, 'compromising') && (
        <AxisChoice
          label={t('settings.content.compromising.label')}
          icon="heartBroken"
          options={[
            ['any', t('settings.content.compromising.any')],
            ['no', t('settings.content.compromising.no')],
            ['yes', t('settings.content.compromising.yes')],
          ]}
          value={content.compromising}
          onChange={(compromising) =>
            onChange({ categories, content: { ...content, compromising } })
          }
        />
      )}
    </>
  );
}

interface AxisChoiceProps<T extends string> {
  readonly label: string;
  readonly icon: IconName;
  /** Each option with its text, in the order the screen offers them. */
  readonly options: readonly (readonly [T, string])[];
  readonly value: T;
  readonly onChange: (value: T) => void;
}

/** One part of the content of a random round: its age, or whether compromising. */
function AxisChoice<T extends string>({
  label,
  icon,
  options,
  value,
  onChange,
}: AxisChoiceProps<T>) {
  const labelId = useId();
  return (
    <div className={styles.axis}>
      <span id={labelId} className={styles.axisLabel}>
        <Icon name={icon} size={16} />
        {label}
      </span>
      <div className={styles.axisOptions} role="radiogroup" aria-labelledby={labelId}>
        {options.map(([option, text]) => (
          <button
            key={option}
            type="button"
            role="radio"
            aria-checked={value === option}
            className={styles.axisOption}
            onClick={() => onChange(option)}
          >
            {text}
          </button>
        ))}
      </div>
    </div>
  );
}
