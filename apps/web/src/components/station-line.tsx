import styles from './station-line.module.css';

interface StationLineProps {
  readonly stations: number;
  /** How many stations the player has passed. */
  readonly passed: number;
  /** Stations after the current one also passed: the dilemmas a member of a sent game goes back to change. */
  readonly alsoPassed?: readonly number[] | undefined;
}

/**
 * The tram line with one station per dilemma; none for a single dilemma, which has nowhere to go.
 * Decorative: the position is also said in words.
 */
export function StationLine({ stations, passed, alsoPassed = [] }: StationLineProps) {
  if (stations <= 1) return null;
  const stationOf = (index: number) => {
    if (index === passed) return 'current';
    return index < passed || alsoPassed.includes(index) ? 'passed' : 'next';
  };
  return (
    <div aria-hidden="true" className={styles.line} data-complete={passed >= stations}>
      {Array.from({ length: stations }, (_, index) => (
        <span key={index} className={styles.station} data-station={stationOf(index)} />
      ))}
    </div>
  );
}
