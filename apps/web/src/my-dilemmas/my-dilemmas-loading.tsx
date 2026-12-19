import { Bone } from '../components/bone.tsx';
import catalog from '../catalog/catalog.module.css';
import styles from './my-dilemmas.module.css';

const ROWS = [0, 1, 2];

/** «Mis dilemas» while the list comes: the hint of the tab and three rows. */
export function MyDilemmasLoading() {
  return (
    <>
      <Bone width="64%" height={12} />
      <ul className={styles.rows} aria-hidden="true" data-testid="my-dilemmas-loading">
        {ROWS.map((row) => (
          <li key={row} className={styles.row}>
            <span className={styles.rowText}>
              <Bone height={16} />
              <Bone width="72%" height={16} />
              <Bone width="40%" height={11} />
            </span>
            <span className={styles.chevron} />
          </li>
        ))}
      </ul>
    </>
  );
}

/** «Tu dilema» while it comes: the card of the dilemma and its statistics. */
export function ManageDilemmaLoading() {
  return (
    <>
      <div className={styles.dilemmaCard} aria-hidden="true" data-testid="my-dilemmas-loading">
        <Bone height={18} />
        <Bone width="78%" height={18} />
        <Bone block height={36} />
        <Bone block height={36} />
        <Bone width="52%" height={12} />
      </div>
      <div className={catalog.doing} aria-hidden="true">
        <Bone width="36%" height={21} />
        <span className={catalog.figures} data-count="2">
          <Bone block height={58} />
          <Bone block height={58} />
        </span>
      </div>
    </>
  );
}
