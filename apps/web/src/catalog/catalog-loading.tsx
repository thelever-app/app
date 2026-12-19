import { Bone } from '../components/bone.tsx';
import styles from './catalog.module.css';

const ROWS = [0, 1, 2, 3, 4];

/** The rows of the catalog while its first page comes: a text of three lines and its caption. */
export function CatalogRowsLoading() {
  return (
    <ul className={styles.rows} aria-hidden="true" data-testid="catalog-loading">
      {ROWS.map((row) => (
        <li key={row} className={styles.row}>
          <span className={styles.rowLink}>
            <Bone height={16} />
            <Bone width="88%" height={16} />
            <Bone width="56%" height={16} />
            <Bone width="38%" height={11} />
          </span>
          <span className={styles.likeSlot} />
        </li>
      ))}
    </ul>
  );
}

/** The detail of a dilemma while it comes: its caption, its text, its options and how it is doing. */
export function CatalogDilemmaLoading() {
  return (
    <div className={styles.loading} aria-hidden="true" data-testid="catalog-loading">
      <div className={styles.article}>
        <Bone width="62%" height={12} />
        <span className={styles.loadingText}>
          <Bone height={24} />
          <Bone width="94%" height={24} />
          <Bone width="70%" height={24} />
        </span>
        <span className={styles.options}>
          <Bone block height={70} />
          <Bone block height={70} />
        </span>
      </div>
      <div className={styles.tagsRow}>
        <Bone width="96px" height={28} />
        <Bone width="120px" height={28} />
      </div>
      <div className={styles.doing}>
        <Bone width="40%" height={21} />
        <span className={styles.figures}>
          <Bone block height={58} />
          <Bone block height={58} />
          <Bone block height={58} />
        </span>
      </div>
    </div>
  );
}
