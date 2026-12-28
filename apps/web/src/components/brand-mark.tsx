import mascotWaving from '../assets/brand/mascot-waving.svg';
import styles from './brand-mark.module.css';

interface BrandMarkProps {
  /** Takes to the start of the app, as each screen leaves for it: the lobby asks before. */
  readonly onSelect: () => void;
}

/**
 * The logo and the name of TheLever, where whoever came by a link or a QR never saw the start: the
 * screen to join a room and its lobby. It is the way to the start, which the screen decides how to
 * take, so that touching it takes nobody out of a room without asking.
 */
export function BrandMark({ onSelect }: BrandMarkProps) {
  return (
    <button type="button" className={styles.brand} data-testid="brand-mark" onClick={onSelect}>
      <img src={mascotWaving} alt="" width={26} height={26} />
      TheLever.app
    </button>
  );
}
