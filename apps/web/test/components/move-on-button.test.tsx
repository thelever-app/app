import { act, fireEvent, screen, within } from '@testing-library/react';
import type { GameStateDto } from '@thelever-app/protocol';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { MoveOnButton } from '../../src/components/move-on-button.tsx';
import { HOLD_MS } from '../../src/components/use-hold.ts';
import { aGame } from '../support/game.ts';
import { renderWithProviders } from '../support/render.tsx';

/** Ana uses the screen; Marta is disconnected and Pablo left the game. */
const PLAYERS: GameStateDto['players'] = ['Ana', 'Luis', 'Sara', 'Marta', 'Pablo'].map(
  (nickname) => ({
    playerId: `test-${nickname.toLowerCase()}-id`,
    nickname,
    avatar: { face: 'face-01', hair: 'hair-01', color: 'turquoise' } as const,
    answered: true,
    connected: nickname !== 'Marta',
    left: nickname === 'Pablo',
  }),
);

async function renderButton({
  readyToMoveOn = [],
  inRoom = false,
}: { readonly readyToMoveOn?: readonly string[]; readonly inRoom?: boolean } = {}) {
  const game = aGame({ players: PLAYERS, readyToMoveOn: [...readyToMoveOn] });
  const onReady = vi.fn();
  const onMoveEveryoneOn = vi.fn();
  const rendered = await renderWithProviders(
    <MoveOnButton
      game={game}
      label="TestNext"
      onReady={onReady}
      onMoveEveryoneOn={inRoom ? onMoveEveryoneOn : undefined}
    />,
    { game },
  );
  return { ...rendered, onReady, onMoveEveryoneOn };
}

describe('MoveOnButton', () => {
  it('should let the player say they are ready, with no count while nobody is', async () => {
    // Arrange
    const { onReady } = await renderButton();

    // Act
    fireEvent.click(screen.getByRole('button', { name: 'TestNext' }));

    // Assert
    expect(onReady).toHaveBeenCalledOnce();
    expect(screen.queryByRole('status')).toBeNull();
  });

  it('should count who is ready among those connected and still in the game', async () => {
    // Act
    const { t } = await renderButton({
      readyToMoveOn: ['test-luis-id', 'test-marta-id', 'test-pablo-id'],
    });

    // Assert
    expect(screen.getByRole('status').textContent).toBe(
      t('moveOn.readyCount', { ready: 1, of: 3 }),
    );
    expect(screen.getByRole('button', { name: 'TestNext' })).toBeDefined();
  });

  it('should make who is ready wait for the rest', async () => {
    // Act
    const { t } = await renderButton({ readyToMoveOn: ['test-ana-id'] });

    // Assert
    expect(
      (screen.getByRole('button', { name: t('moveOn.waiting') }) as HTMLButtonElement).disabled,
    ).toBe(true);
  });

  describe('moving everyone on, once the player is ready in a room', () => {
    afterEach(() => {
      vi.useRealTimers();
    });

    async function renderHold() {
      const rendered = await renderButton({ readyToMoveOn: ['test-ana-id'], inRoom: true });
      vi.useFakeTimers();
      const button = screen.getByRole('button', { name: rendered.t('moveOn.everyone') });
      return { ...rendered, button };
    }

    const wait = (ms: number) => act(() => vi.advanceTimersByTime(ms));

    it('should move everyone on once, after holding the button down', async () => {
      // Arrange
      const { button, onMoveEveryoneOn } = await renderHold();

      // Act
      fireEvent.pointerDown(button);
      wait(HOLD_MS - 1);
      const before = onMoveEveryoneOn.mock.calls.length;
      wait(HOLD_MS * 3);

      // Assert
      expect(before).toBe(0);
      expect(onMoveEveryoneOn).toHaveBeenCalledOnce();
    });

    it('should move nobody on with a tap, however many', async () => {
      // Arrange
      const { button, onMoveEveryoneOn } = await renderHold();

      // Act
      for (let tap = 0; tap < 3; tap += 1) {
        fireEvent.pointerDown(button);
        wait(HOLD_MS / 2);
        fireEvent.pointerUp(button);
        fireEvent.click(button);
      }
      wait(HOLD_MS * 2);

      // Assert
      expect(onMoveEveryoneOn).not.toHaveBeenCalled();
    });

    it.each(['pointerUp', 'pointerLeave', 'pointerCancel', 'blur'] as const)(
      'should move nobody on when the hold ends too soon by %s',
      async (end) => {
        // Arrange
        const { button, onMoveEveryoneOn } = await renderHold();

        // Act
        fireEvent.pointerDown(button);
        wait(HOLD_MS / 2);
        fireEvent[end](button);
        wait(HOLD_MS * 2);

        // Assert
        expect(onMoveEveryoneOn).not.toHaveBeenCalled();
      },
    );

    it('should let the touch go from the text it started on, so sliding off the button is leaving it', async () => {
      // Arrange
      const { button, t } = await renderHold();
      const text = within(button).getByText(t('moveOn.everyone'));
      const releasePointerCapture = vi.fn();
      Object.assign(text, { hasPointerCapture: () => true, releasePointerCapture });

      // Act
      fireEvent.pointerDown(text, { pointerId: 7 });

      // Assert
      expect(releasePointerCapture).toHaveBeenCalledExactlyOnceWith(7);
    });

    it('should not start with any button of the mouse but the main one', async () => {
      // Arrange
      const { button, onMoveEveryoneOn } = await renderHold();

      // Act
      fireEvent.pointerDown(button, { button: 2 });
      wait(HOLD_MS * 2);

      // Assert
      expect(onMoveEveryoneOn).not.toHaveBeenCalled();
    });

    it.each(['Enter', ' '])('should move everyone on by holding down the key «%s»', async (key) => {
      // Arrange
      const { button, onMoveEveryoneOn } = await renderHold();

      // Act
      fireEvent.keyDown(button, { key });
      wait(HOLD_MS / 2);
      fireEvent.keyDown(button, { key, repeat: true });
      wait(HOLD_MS / 2);

      // Assert
      expect(onMoveEveryoneOn).toHaveBeenCalledOnce();
    });

    it('should move nobody on when the key that made the player ready is still down', async () => {
      // Arrange
      const { button, onMoveEveryoneOn } = await renderHold();

      // Act
      fireEvent.keyDown(button, { key: 'Enter', repeat: true });
      wait(HOLD_MS * 2);

      // Assert
      expect(onMoveEveryoneOn).not.toHaveBeenCalled();
    });

    it('should move nobody on when the key is let go too soon', async () => {
      // Arrange
      const { button, onMoveEveryoneOn } = await renderHold();

      // Act
      fireEvent.keyDown(button, { key: 'Enter' });
      wait(HOLD_MS / 2);
      fireEvent.keyUp(button, { key: 'Enter' });
      wait(HOLD_MS * 2);

      // Assert
      expect(onMoveEveryoneOn).not.toHaveBeenCalled();
    });
  });

  it('should keep the focus on the button when the player gets ready', async () => {
    // Arrange
    const game = aGame({ players: PLAYERS, readyToMoveOn: [] });
    const button = (readyToMoveOn: string[]) => (
      <MoveOnButton
        game={{ ...game, readyToMoveOn }}
        label="TestNext"
        onReady={vi.fn()}
        onMoveEveryoneOn={vi.fn()}
      />
    );
    const { rerender, t } = await renderWithProviders(button([]), { game });
    screen.getByRole('button', { name: 'TestNext' }).focus();

    // Act
    rerender(button(['test-ana-id']));

    // Assert
    expect(document.activeElement).toBe(screen.getByRole('button', { name: t('moveOn.everyone') }));
  });

  it('should forget a hold when the player is no longer ready', async () => {
    // Arrange
    const game = aGame({ players: PLAYERS, readyToMoveOn: ['test-ana-id'] });
    const onMoveEveryoneOn = vi.fn();
    const button = (readyToMoveOn: string[]) => (
      <MoveOnButton
        game={{ ...game, readyToMoveOn }}
        label="TestNext"
        onReady={vi.fn()}
        onMoveEveryoneOn={onMoveEveryoneOn}
      />
    );
    const { rerender, t } = await renderWithProviders(button(['test-ana-id']), { game });
    vi.useFakeTimers();

    // Act
    fireEvent.pointerDown(screen.getByRole('button', { name: t('moveOn.everyone') }));
    rerender(button([]));
    rerender(button(['test-ana-id']));
    act(() => vi.advanceTimersByTime(HOLD_MS * 2));
    vi.useRealTimers();

    // Assert
    expect(onMoveEveryoneOn).not.toHaveBeenCalled();
  });

  it('should go on with the hold when the game changes meanwhile', async () => {
    // Arrange
    const game = aGame({ players: PLAYERS, readyToMoveOn: ['test-ana-id'] });
    const onMoveEveryoneOn = vi.fn();
    const button = (readyToMoveOn: string[]) => (
      <MoveOnButton
        game={{ ...game, readyToMoveOn }}
        label="TestNext"
        onReady={vi.fn()}
        onMoveEveryoneOn={() => onMoveEveryoneOn(readyToMoveOn.length)}
      />
    );
    const { rerender, t } = await renderWithProviders(button(['test-ana-id']), { game });
    vi.useFakeTimers();

    // Act
    fireEvent.pointerDown(screen.getByRole('button', { name: t('moveOn.everyone') }));
    act(() => vi.advanceTimersByTime(HOLD_MS / 2));
    rerender(button(['test-ana-id', 'test-luis-id']));
    act(() => vi.advanceTimersByTime(HOLD_MS / 2));
    vi.useRealTimers();

    // Assert
    expect(onMoveEveryoneOn).toHaveBeenCalledExactlyOnceWith(2);
  });
});
