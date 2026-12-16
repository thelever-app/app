import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import type { CreateRoomRequestDto } from '@thelever-app/protocol';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { lastNickname } from '../../src/identity/last-nickname.ts';
import { RoomApiError } from '../../src/room/room-api.ts';
import { CreateRoomForm } from '../../src/screens/create-room-form.tsx';
import { fakeRoomApi, renderAtRoute } from '../support/routing.tsx';

const CREATED = { roomId: 'test-room-id', code: 'K7M2Q', playerId: 'test-ana-id' };

/** The avatar the form shows, as its button tells it. */
function shownAvatar() {
  const button = document.querySelector<HTMLElement>('button[data-face]');
  return { face: button?.dataset.face, hair: button?.dataset.hair, color: button?.dataset.color };
}

function submitButton(): HTMLElement {
  const button = document.querySelector<HTMLElement>('button[type="submit"]');
  if (!button) throw new Error('The form has no submit button');
  return button;
}

/** The switch «Sin filtros». */
function noFilterSwitch(t: (key: 'ambience.noFilter.name') => string): HTMLInputElement {
  return screen.getByRole('switch', { name: new RegExp(`^${t('ambience.noFilter.name')}`) });
}

async function renderForm(createRoom: (request: CreateRoomRequestDto) => Promise<typeof CREATED>) {
  const api = fakeRoomApi({ createRoom: vi.fn(createRoom) });
  const rendered = await renderAtRoute(<CreateRoomForm />, { api });
  const { t } = rendered;
  const fill = ({ nickname = 'Ana', noFilter = false } = {}) => {
    fireEvent.change(screen.getByRole('textbox', { name: t('createRoom.nickname') }), {
      target: { value: nickname },
    });
    if (noFilter) fireEvent.click(noFilterSwitch(t));
    fireEvent.click(
      screen.getByRole('radio', { name: new RegExp(`^${t('ambience.classic.name')}`) }),
    );
  };
  const submit = () =>
    fireEvent.click(screen.getByRole('button', { name: t('createRoom.submit') }));
  return { ...rendered, api, fill, submit };
}

describe('CreateRoomForm', () => {
  afterEach(() => {
    localStorage.clear();
  });

  it('should offer the two tones, none chosen, and the switch off, with Spicy off for a minor', async () => {
    // Act: below no first access, the device counts as under 18.
    const { t } = await renderForm(async () => CREATED);

    // Assert
    const ambiences = screen.getByRole('group', { name: t('createRoom.ambience') });
    const radios = [...ambiences.querySelectorAll('input[type="radio"]')] as HTMLInputElement[];
    expect(radios.map(({ value }) => value)).toEqual(['classic', 'spicy']);
    expect(radios.some(({ checked }) => checked)).toBe(false);
    expect(radios.map(({ disabled }) => disabled)).toEqual([false, true]);
    expect(ambiences.textContent).toContain(t('ambience.onlyAdults'));
    expect(noFilterSwitch(t)).toMatchObject({ checked: false, disabled: false });
  });

  it('should create the room Classic no filter with the switch on, also for a minor', async () => {
    // Arrange
    const { t, api, fill, submit } = await renderForm(async () => CREATED);
    fill({ noFilter: true });

    // Act
    submit();

    // Assert
    await waitFor(() => expect(api.createRoom).toHaveBeenCalled());
    expect(api.createRoom).toHaveBeenCalledWith(
      expect.objectContaining({ ambience: 'classic-no-filter' }),
    );
    expect(noFilterSwitch(t).checked).toBe(true);
  });

  it('should start with the nickname the device last played with', async () => {
    // Arrange
    localStorage.setItem('thelever.lastNickname', 'Ana');

    // Act
    const { t } = await renderForm(async () => CREATED);

    // Assert
    expect(screen.getByRole('textbox', { name: t('createRoom.nickname') })).toHaveProperty(
      'value',
      'Ana',
    );
  });

  it('should ask for the nickname, and neither for the nature of the group nor for where it plays', async () => {
    // Act
    const { t } = await renderForm(async () => CREATED);

    // Assert
    expect(screen.getByRole('textbox', { name: t('createRoom.nickname') })).toHaveProperty(
      'required',
      true,
    );
    expect(document.querySelector('input[name="groupNature"]')).toBeNull();
    expect(document.querySelector('input[name="place"]')).toBeNull();
  });

  it('should create the room in the language of the device, remember the nickname and enter it in place of the form', async () => {
    // Arrange
    const { api, fill, submit, location, navigationType } = await renderForm(async () => CREATED);
    fill({ nickname: ' Ana ' });

    // Act
    submit();

    // Assert
    await waitFor(() => expect(location()).toBe('/rooms/test-room-id'));
    expect(navigationType()).toBe('REPLACE');
    expect(api.createRoom).toHaveBeenCalledWith({
      nickname: ' Ana ',
      ambience: 'classic',
      avatar: shownAvatar(),
      dilemmaLanguage: 'es',
      playedDilemmaIds: [],
    });
    expect(lastNickname()).toBe('Ana');
  });

  it('should create the room with the avatar the host chose instead of the random one', async () => {
    // Arrange
    const { t, api, fill, submit } = await renderForm(async () => CREATED);
    fill();
    fireEvent.click(
      screen.getByRole('button', { name: new RegExp(`^${t('avatarPicker.change')}`) }),
    );
    const picker = screen.getByRole('dialog');

    // Act
    fireEvent.click(within(picker).getByRole('button', { name: t('avatarPicker.colors.lime') }));
    fireEvent.click(
      within(picker).getByRole('button', { name: t('avatarPicker.face', { number: 7 }) }),
    );
    fireEvent.click(within(picker).getByRole('tab', { name: t('avatarPicker.parts.hair') }));
    fireEvent.click(
      within(picker).getByRole('button', { name: t('avatarPicker.hair', { number: 7 }) }),
    );
    fireEvent.click(within(picker).getByRole('button', { name: t('avatarPicker.use') }));
    submit();

    // Assert
    await waitFor(() => expect(api.createRoom).toHaveBeenCalled());
    expect(api.createRoom).toHaveBeenCalledWith(
      expect.objectContaining({ avatar: { face: 'face-07', hair: 'hair-07', color: 'lime' } }),
    );
  });

  it('should not let the room be created, and say what is missing, until everything is chosen', async () => {
    // Arrange
    const { t } = await renderForm(async () => CREATED);
    const button = () => submitButton();
    const missing: string[] = [];

    // Act
    fireEvent.change(screen.getByRole('textbox', { name: t('createRoom.nickname') }), {
      target: { value: '   ' },
    });
    missing.push(button().textContent);
    fireEvent.change(screen.getByRole('textbox', { name: t('createRoom.nickname') }), {
      target: { value: 'Ana' },
    });
    missing.push(button().textContent);
    const disabledUntilTheEnd = button().hasAttribute('disabled');
    fireEvent.click(
      screen.getByRole('radio', { name: new RegExp(`^${t('ambience.classic.name')}`) }),
    );

    // Assert
    expect(missing).toEqual([t('createRoom.missing.nickname'), t('createRoom.missing.ambience')]);
    expect(disabledUntilTheEnd).toBe(true);
    expect(screen.getByRole('button', { name: t('createRoom.submit') })).toHaveProperty(
      'disabled',
      false,
    );
  });

  it('should say why the room server said no, and keep what the player chose', async () => {
    // Arrange
    const { fill, submit, t, location } = await renderForm(async () => {
      throw new RoomApiError('dilemmas-missing');
    });
    fill({ nickname: 'Ana', noFilter: true });

    // Act
    submit();

    // Assert
    expect(await screen.findByRole('alert')).toHaveProperty(
      'textContent',
      t('roomErrors.dilemmas-missing'),
    );
    expect(noFilterSwitch(t).checked).toBe(true);
    expect(screen.getByRole('textbox', { name: t('createRoom.nickname') })).toHaveProperty(
      'value',
      'Ana',
    );
    expect(
      screen.getByRole('radio', { name: new RegExp(`^${t('ambience.classic.name')}`) }),
    ).toHaveProperty('checked', true);
    expect(location()).toBe('/');
    expect(lastNickname()).toBe('');
  });

  it('should say it did not go well when the room server does not say why', async () => {
    // Arrange
    const { fill, submit, t } = await renderForm(async () => {
      throw new TypeError('Failed to fetch');
    });
    fill();

    // Act
    submit();

    // Assert
    expect(await screen.findByRole('alert')).toHaveProperty('textContent', t('roomErrors.unknown'));
  });

  it('should show on each tone the badges of the ambience it would be, and its example', async () => {
    // Arrange
    const { t } = await renderForm(async () => CREATED);
    const card = (tone: 'classic' | 'spicy') =>
      screen
        .getByRole('radio', { name: new RegExp(`^${t(`ambience.${tone}.name`)}`) })
        .closest('label')!;
    const badges = (tone: 'classic' | 'spicy') =>
      [
        ...within(card(tone)).queryAllByTestId(
          /^(minimum-players|anonymous-badge|adults-badge|no-filter-mark)$/,
        ),
      ].map((badge) => badge.dataset.testid);
    const before = { classic: badges('classic'), spicy: badges('spicy') };
    const exampleBefore = card('classic').textContent;

    // Act
    fireEvent.click(noFilterSwitch(t));

    // Assert
    expect(before).toEqual({
      classic: ['minimum-players'],
      spicy: ['minimum-players', 'adults-badge'],
    });
    expect(exampleBefore).toContain(t('ambience.classic.example'));
    expect(badges('classic')).toEqual(['no-filter-mark', 'minimum-players']);
    expect(within(card('classic')).getByTestId('minimum-players').textContent).toBe(
      t('badges.players', { minimum: 3 }),
    );
    expect(card('classic').textContent).toContain(t('ambience.classic.exampleNoFilter'));
    expect(
      screen.getByRole('radio', {
        name: new RegExp(`^${t('ambience.classic.name')}\\s*${t('badges.anonymous')}`),
      }),
    ).toBeDefined();
  });
});
