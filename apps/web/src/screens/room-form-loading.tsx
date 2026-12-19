import { Bone } from '../components/bone.tsx';
import styles from './play-dilemma-screen.module.css';

/**
 * «Nueva sala» while the dilemma it starts with comes: the card of that dilemma, the nickname and
 * the ambiences, where the form will put them.
 */
export function RoomFormLoading({ label }: { readonly label: string }) {
  return (
    <div className={styles.loading} role="status" aria-label={label} data-testid="room-loading">
      <Bone block height={112} />
      <span className={styles.loadingIdentity}>
        <Bone block width="72px" height={72} />
        <Bone block height={52} />
      </span>
      <Bone width="30%" height={14} />
      <Bone block height={96} />
      <Bone block height={96} />
    </div>
  );
}
