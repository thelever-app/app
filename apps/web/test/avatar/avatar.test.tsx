import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { Avatar, avatarUri, faceLayerUri, hairLayerUri } from '../../src/avatar/avatar.tsx';
import { FACE_IDS, HAIR_IDS } from '../../src/avatar/faces.ts';

/** The SVG behind a data URI that DiceBear encodes. */
function svgOf(uri: string): string {
  return decodeURIComponent(uri.replace(/^data:image\/svg\+xml;(charset=)?utf-?8,/, ''));
}

describe('avatarUri', () => {
  it('should draw forty-six faces and sixty hairs, each different', () => {
    // Act
    const faces = new Set(FACE_IDS.map(faceLayerUri));
    const hairs = new Set(HAIR_IDS.map((hair) => hairLayerUri(hair, 'turquoise')));

    // Assert
    expect(faces.size).toBe(46);
    expect(hairs.size).toBe(60);
  });

  it('should paint the avatar in the colour of the player and leave the background clear', () => {
    // Act
    const svg = svgOf(avatarUri({ face: 'face-01', hair: 'hair-01', color: 'coral' }));

    // Assert
    expect(svg).toContain('<svg');
    expect(svg).toContain('#ff7a59');
    expect(svg).not.toMatch(/<rect[^>]*fill="#ffffff"/);
  });
});

describe('Avatar', () => {
  it('should draw the avatar on the colour of the player, and dim it while disconnected', () => {
    // Act
    const { container } = render(
      <Avatar avatar={{ face: 'face-02', hair: 'hair-09', color: 'coral' }} dimmed />,
    );

    // Assert
    const avatar = container.firstElementChild as HTMLElement;
    expect(avatar.style.getPropertyValue('--avatar-color')).toBe('var(--color-player-coral)');
    expect(avatar.dataset.dimmed).toBe('true');
    expect(avatar.dataset.hair).toBe('hair-09');
    expect(avatar.querySelector('img')?.getAttribute('alt')).toBe('');
  });
});

describe('Avatar zoom', () => {
  const avatar = { face: 'face-02', hair: 'hair-09', color: 'coral' } as const;

  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  function zoom(): HTMLElement | null {
    return screen.queryByTestId('avatar-zoom');
  }

  function wait(ms: number): void {
    act(() => {
      vi.advanceTimersByTime(ms);
    });
  }

  it('should enlarge a small avatar while the mouse is over it, and say whose it is', () => {
    // Arrange
    const { container } = render(<Avatar avatar={avatar} size="xs" name="Marta" />);
    const small = container.firstElementChild as HTMLElement;

    // Act
    fireEvent.pointerEnter(small, { pointerType: 'mouse' });
    wait(200);

    // Assert
    expect(zoom()?.dataset.hair).toBe('hair-09');
    expect(zoom()?.textContent).toBe('Marta');
    expect(zoom()?.getAttribute('aria-hidden')).toBe('true');
  });

  it('should take the enlarged avatar away when the mouse leaves it', () => {
    // Arrange
    const { container } = render(<Avatar avatar={avatar} size="s" />);
    const small = container.firstElementChild as HTMLElement;
    fireEvent.pointerEnter(small, { pointerType: 'mouse' });
    wait(200);

    // Act
    fireEvent.pointerLeave(small, { pointerType: 'mouse' });

    // Assert
    expect(zoom()).toBeNull();
  });

  it('should not enlarge it when the mouse only passes over it', () => {
    // Arrange
    const { container } = render(<Avatar avatar={avatar} size="sm" />);
    const small = container.firstElementChild as HTMLElement;

    // Act
    fireEvent.pointerEnter(small, { pointerType: 'mouse' });
    wait(50);
    fireEvent.pointerLeave(small, { pointerType: 'mouse' });
    wait(200);

    // Assert
    expect(zoom()).toBeNull();
  });

  it('should enlarge it while it is held down, and not open what is under it on release', () => {
    // Arrange
    const onClick = vi.fn();
    render(
      <button type="button" onClick={onClick}>
        <Avatar avatar={avatar} size="md" />
      </button>,
    );
    const small = screen.getByRole('button').firstElementChild as HTMLElement;

    // Act
    fireEvent.pointerDown(small, { pointerType: 'touch', clientX: 10, clientY: 10 });
    wait(500);
    const held = zoom();
    fireEvent.pointerUp(small, { pointerType: 'touch', clientX: 10, clientY: 10 });
    fireEvent.click(small);

    // Assert
    expect(held).not.toBeNull();
    expect(zoom()).toBeNull();
    expect(onClick).not.toHaveBeenCalled();
  });

  it('should keep the tap of what is under it when it is not held', () => {
    // Arrange
    const onClick = vi.fn();
    render(
      <button type="button" onClick={onClick}>
        <Avatar avatar={avatar} size="xs" />
      </button>,
    );
    const small = screen.getByRole('button').firstElementChild as HTMLElement;

    // Act
    fireEvent.pointerDown(small, { pointerType: 'touch', clientX: 10, clientY: 10 });
    wait(100);
    fireEvent.pointerUp(small, { pointerType: 'touch', clientX: 10, clientY: 10 });
    fireEvent.click(small);
    wait(500);

    // Assert
    expect(zoom()).toBeNull();
    expect(onClick).toHaveBeenCalledOnce();
  });

  it('should not enlarge it when the finger moves away, as when scrolling', () => {
    // Arrange
    const { container } = render(<Avatar avatar={avatar} size="s" />);
    const small = container.firstElementChild as HTMLElement;

    // Act
    fireEvent.pointerDown(small, { pointerType: 'touch', clientX: 10, clientY: 10 });
    fireEvent.pointerMove(small, { pointerType: 'touch', clientX: 10, clientY: 40 });
    wait(500);

    // Assert
    expect(zoom()).toBeNull();
  });

  it('should keep the system menu of the image away while it is held', () => {
    // Arrange
    const { container } = render(<Avatar avatar={avatar} size="s" />);
    const small = container.firstElementChild as HTMLElement;
    fireEvent.pointerDown(small, { pointerType: 'touch', clientX: 10, clientY: 10 });

    // Act
    const shown = fireEvent.contextMenu(small);

    // Assert
    expect(shown).toBe(false);
  });

  it('should not open what is under it though the page moved while it was held', () => {
    // Arrange
    const onClick = vi.fn();
    render(
      <button type="button" onClick={onClick}>
        <Avatar avatar={avatar} size="s" />
      </button>,
    );
    const small = screen.getByRole('button').firstElementChild as HTMLElement;
    fireEvent.pointerDown(small, { pointerType: 'touch', clientX: 10, clientY: 10 });
    wait(500);

    // Act
    fireEvent.scroll(window);
    fireEvent.pointerUp(small, { pointerType: 'touch', clientX: 10, clientY: 10 });
    fireEvent.click(small);

    // Assert
    expect(zoom()).toBeNull();
    expect(onClick).not.toHaveBeenCalled();
  });

  it('should keep the next tap when the release of a long press brought no click', () => {
    // Arrange
    const onClick = vi.fn();
    const { container } = render(
      <>
        <Avatar avatar={avatar} size="s" />
        <button type="button" onClick={onClick}>
          Otra cosa
        </button>
      </>,
    );
    const small = container.firstElementChild as HTMLElement;
    fireEvent.pointerDown(small, { pointerType: 'touch', clientX: 10, clientY: 10 });
    wait(500);
    fireEvent.pointerUp(small, { pointerType: 'touch', clientX: 10, clientY: 10 });

    // Act
    fireEvent.pointerDown(screen.getByRole('button'), { pointerType: 'touch' });
    fireEvent.click(screen.getByRole('button'));

    // Assert
    expect(onClick).toHaveBeenCalledOnce();
  });

  it('should put the enlarged avatar inside the screen when it fits neither above nor below', () => {
    // Arrange
    vi.stubGlobal('innerHeight', 375);
    const { container } = render(<Avatar avatar={avatar} size="s" name="Marta" />);
    const small = container.firstElementChild as HTMLElement;
    small.getBoundingClientRect = () => new DOMRect(100, 150, 32, 32);

    // Act
    fireEvent.pointerEnter(small, { pointerType: 'mouse' });
    wait(200);

    // Assert
    const top = parseFloat(zoom()!.style.top);
    expect(top).toBeGreaterThanOrEqual(8);
    expect(top + 160 + 36).toBeLessThanOrEqual(375 - 8);
    vi.unstubAllGlobals();
  });

  it('should not enlarge the avatars that are already big', () => {
    // Arrange
    const { container } = render(<Avatar avatar={avatar} size="lg" />);
    const big = container.firstElementChild as HTMLElement;

    // Act
    fireEvent.pointerEnter(big, { pointerType: 'mouse' });
    fireEvent.pointerDown(big, { pointerType: 'touch', clientX: 10, clientY: 10 });
    wait(500);

    // Assert
    expect(zoom()).toBeNull();
  });
});
