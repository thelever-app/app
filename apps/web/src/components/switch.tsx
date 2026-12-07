import type { ComponentProps } from 'react';
import styles from './switch.module.css';

/** What a switch takes: those of a checkbox, its name from a label around it or an aria attribute. */
export type SwitchProps = Omit<ComponentProps<'input'>, 'type' | 'role' | 'className'>;

/** An on/off setting: a checkbox with the role of a switch, drawn as a track and a knob. */
export function Switch(props: SwitchProps) {
  return <input {...props} type="checkbox" role="switch" className={styles.switch} />;
}
