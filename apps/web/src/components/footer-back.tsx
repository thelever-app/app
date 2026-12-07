import { Icon } from './icon.tsx';
import styles from './footer-back.module.css';

/** Back to the screen before, from the foot of a screen, next to its way on: an arrow, named in words. */
export function FooterBack({
  label,
  onClick,
}: {
  readonly label: string;
  readonly onClick: () => void;
}) {
  return (
    <button type="button" className={styles.back} aria-label={label} onClick={onClick}>
      <Icon name="arrowBack" size={22} />
    </button>
  );
}
