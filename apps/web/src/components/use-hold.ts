import {
  type KeyboardEvent,
  type MouseEvent,
  type PointerEvent,
  useEffect,
  useEffectEvent,
  useState,
} from 'react';

/** How long a button is held down before it does what it says. */
export const HOLD_MS = 1000;

const isPressKey = (key: string) => key === 'Enter' || key === ' ';

/**
 * A button that does something only when it is held down, with a finger, the mouse or the keyboard,
 * so a tap by mistake does nothing. Letting go before time, or leaving the button, starts over.
 * Without `onHeld`, the button has nothing to hold for.
 */
export function useHold(onHeld: (() => void) | undefined) {
  const [held, setHeld] = useState(false);
  const enabled = onHeld !== undefined;
  // What was held is over, so the next time the button can be held it does not start on its own.
  if (held && !enabled) setHeld(false);

  // The game may change while the button is held: the time goes on, and what it does is the latest.
  const act = useEffectEvent(() => onHeld?.());
  useEffect(() => {
    if (!held) return;
    const done = setTimeout(() => act(), HOLD_MS);
    return () => clearTimeout(done);
  }, [held]);

  const letGo = () => setHeld(false);
  return {
    held,
    /** The handlers of the button. */
    handlers: {
      onPointerDown: (event: PointerEvent<HTMLButtonElement>) => {
        if (event.button !== 0) return;
        // A touch stays with what it started on, which may be the text inside the button: let free,
        // sliding the finger off the button is leaving it.
        const touched = event.target as Element;
        if (touched.hasPointerCapture?.(event.pointerId)) {
          touched.releasePointerCapture(event.pointerId);
        }
        setHeld(true);
      },
      onPointerUp: letGo,
      onPointerLeave: letGo,
      onPointerCancel: letGo,
      onKeyDown: (event: KeyboardEvent) => {
        if (!isPressKey(event.key)) return;
        event.preventDefault();
        // The key that made the player ready may still be down: only a new press counts.
        if (!event.repeat) setHeld(true);
      },
      onKeyUp: (event: KeyboardEvent) => {
        if (isPressKey(event.key)) letGo();
      },
      onBlur: letGo,
      // A long press on a phone opens a menu that would cut the hold.
      onContextMenu: (event: MouseEvent) => event.preventDefault(),
    },
  };
}
