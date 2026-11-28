import { EmojiPicker, type EmojiPickerListComponents, type Locale } from 'frimousse';
import { useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Icon, type IconName } from '../components/icon.tsx';
import styles from './all-emojis.module.css';

/** Where the build serves the data of Emojibase, on our own domain. */
const EMOJI_DATA_URL = '/emojibase';

/** The language of the picker for each one of the app: Emojibase has no Catalan, so Spanish. */
const LOCALES: Readonly<Record<string, Locale>> = {
  es: 'es',
  en: 'en',
  ca: 'es',
  fr: 'fr',
  de: 'de',
  it: 'it',
  pt: 'pt',
};

/**
 * The groups of Emojibase as the list shows them, in their order: every one but its components,
 * which are no emojis of their own.
 */
const LISTED_GROUPS: readonly number[] = [0, 1, 3, 4, 5, 6, 7, 8, 9];

type CategoryKey =
  'faces' | 'people' | 'nature' | 'food' | 'activity' | 'travel' | 'objects' | 'symbols';

/** The categories of the tabs, in the order the design gives them, with the group each one jumps to. */
const CATEGORIES: readonly {
  readonly key: CategoryKey;
  readonly icon: IconName;
  readonly group: number;
}[] = [
  { key: 'faces', icon: 'mood', group: 0 },
  { key: 'people', icon: 'wavingHand', group: 1 },
  { key: 'nature', icon: 'pets', group: 3 },
  { key: 'food', icon: 'restaurant', group: 4 },
  { key: 'activity', icon: 'sportsSoccer', group: 6 },
  { key: 'travel', icon: 'flight', group: 5 },
  { key: 'objects', icon: 'lightbulb', group: 7 },
  { key: 'symbols', icon: 'favorite', group: 8 },
];

/**
 * Every emoji, by category, without the keyboard: a tab jumps to each category of the list, which
 * the player scrolls through; the search is there for whoever wants it, and opens nothing by
 * itself. The data is only downloaded once the player opens it.
 */
export function AllEmojis({
  current,
  onChoose,
}: {
  /** The reaction the player already has there, marked. */
  readonly current: string | null;
  readonly onChoose: (emoji: string) => void;
}) {
  const { t, i18n } = useTranslation();
  const viewport = useRef<HTMLDivElement>(null);
  const [shown, setShown] = useState(0);
  const [searching, setSearching] = useState(false);

  /** The headers of the categories in the list, each where its category starts. */
  const categoriesInTheList = () => [
    ...(viewport.current?.querySelectorAll<HTMLElement>('[frimousse-category]') ?? []),
  ];
  const jump = (index: number) => {
    const category = CATEGORIES[index];
    const target = category && categoriesInTheList()[LISTED_GROUPS.indexOf(category.group)];
    if (!target || !viewport.current) return;
    viewport.current.scrollTop = target.offsetTop;
    setShown(index);
  };
  // As the player scrolls, the tab of the category they are in.
  const follow = () => {
    const top = viewport.current?.scrollTop ?? 0;
    const starts = categoriesInTheList().map(({ offsetTop }) => offsetTop);
    const listed = starts.filter((start) => start <= top + 1).length - 1;
    const tab = CATEGORIES.findIndex(({ group }) => group === LISTED_GROUPS[Math.max(0, listed)]);
    if (tab >= 0) setShown(tab);
  };
  // The same components while the reaction stays, so the list does not draw its rows anew.
  const components = useMemo<Partial<EmojiPickerListComponents>>(
    () => ({
      CategoryHeader: ({ category, ...props }) => (
        <div {...props} className={styles.categoryName}>
          {category.label}
        </div>
      ),
      // ARIA counts rows and columns from 1; the list, from 0.
      Row: (props) => (
        <div {...props} className={styles.row} aria-rowindex={fromOne(props['aria-rowindex'])} />
      ),
      Emoji: ({ emoji, ...props }) => (
        <button
          {...props}
          className={styles.emoji}
          aria-colindex={fromOne(props['aria-colindex'])}
          aria-current={current === emoji.emoji ? 'true' : undefined}
          data-active={emoji.isActive ? '' : undefined}
        >
          {emoji.emoji}
        </button>
      ),
    }),
    [current],
  );

  return (
    <EmojiPicker.Root
      className={styles.picker}
      role="region"
      aria-label={t('react.allEmojis')}
      locale={LOCALES[i18n.resolvedLanguage ?? 'es'] ?? 'es'}
      emojibaseUrl={EMOJI_DATA_URL}
      columns={8}
      onEmojiSelect={({ emoji }) => onChoose(emoji)}
    >
      <label className={styles.search}>
        <Icon name="search" size={20} />
        <EmojiPicker.Search
          className={styles.searchInput}
          placeholder={t('react.searchPlaceholder')}
          aria-label={t('react.search')}
          onChange={(event) => setSearching(event.target.value.trim() !== '')}
        />
      </label>
      <div className={styles.tabs} role="tablist" aria-label={t('react.categories')}>
        {CATEGORIES.map(({ key, icon }, index) => (
          <button
            key={key}
            type="button"
            role="tab"
            className={styles.tab}
            aria-label={t(`react.groups.${key}`)}
            aria-selected={!searching && shown === index}
            disabled={searching}
            onClick={() => jump(index)}
          >
            <Icon name={icon} size={20} />
          </button>
        ))}
      </div>
      <EmojiPicker.Viewport
        ref={viewport}
        className={styles.viewport}
        tabIndex={0}
        aria-label={t('react.allEmojis')}
        onScroll={follow}
      >
        <EmojiPicker.Loading className={styles.status}>{t('react.loading')}</EmojiPicker.Loading>
        <EmojiPicker.Empty className={styles.status}>
          {({ search }) => t('react.nothingFound', { search })}
        </EmojiPicker.Empty>
        <EmojiPicker.List components={components} />
      </EmojiPicker.Viewport>
    </EmojiPicker.Root>
  );
}

/** The position the list counts from 0, as ARIA counts it, from 1; none for who has none. */
function fromOne(index: number | string | undefined): number | undefined {
  return index === undefined ? undefined : Number(index) + 1;
}
