import mascotWaving from '../assets/brand/mascot-waving.svg';
import styles from './brand-mark.module.css';

/**
 * The logo and the name of TheLever, where whoever came by a link or a QR never saw the start: the
 * screen to join a room and its lobby. Not a link, so that touching it takes nobody out of the room.
 */
export function BrandMark() {
  return (
    <span className={styles.brand} data-testid="brand-mark">
      <img src={mascotWaving} alt="" width={26} height={26} />
      TheLever.app
    </span>
  );
}
