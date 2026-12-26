import type { LobbyRoundDto } from '@thelever-app/protocol';
import { fireEvent, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { renderLobby } from '../support/lobby.tsx';
import { AMBIENCES, aRoom, DEFAULT_ROUNDS } from '../support/room.ts';

type Translate = Awaited<ReturnType<typeof renderLobby>>['t'];

/** The host opens the settings of the room from the lobby. */
async function openSettings(...args: Parameters<typeof renderLobby>) {
  const rendered = await renderLobby(...args);
  fireEvent.click(screen.getByRole('button', { name: rendered.t('lobby.configure') }));
  const sheet = screen.getByRole('dialog', { name: rendered.t('settings.title') });
  return { ...rendered, sheet };
}

/** What the element says besides its name, as its description points to it. */
function descriptionOf(element: HTMLElement): string | null | undefined {
  const id = element.getAttribute('aria-describedby');
  return id ? document.getElementById(id)?.textContent : undefined;
}

/** The switch whose label starts with that text. */
const switchCalled = (label: string) =>
  screen.getByRole('switch', { name: (name) => name.startsWith(label) });

const save = (t: Translate) =>
  fireEvent.click(screen.getByRole('button', { name: t('settings.save') }));

describe('RoomSettingsSheet', () => {
  afterEach(() => {
    localStorage.clear();
  });

  it('should send only what changed in the configuration', async () => {
    // Arrange
    const { t, send } = await openSettings();

    // Act
    fireEvent.click(screen.getByRole('radio', { name: t('settings.anonymous') }));
    fireEvent.click(switchCalled(t('settings.adultsOnly.label')));
    fireEvent.click(switchCalled(t('settings.newDilemmas.label')));
    save(t);

    // Assert
    expect(send).toHaveBeenCalledWith({
      type: 'change-settings',
      changes: { variant: 'anonymous', adultsOnly: true, newDilemmas: false },
    });
  });

  it('should offer 45, 90, 120 and 180 seconds per dilemma, with the time of the room chosen', async () => {
    // Arrange
    const { t, send } = await openSettings();
    const times = within(screen.getByRole('group', { name: t('settings.timePerDilemma') }));

    // Act
    const offered = times.getAllByRole('radio') as HTMLInputElement[];
    const names = offered.map((time) => time.closest('label')?.textContent);
    const chosen = offered.map((time) => time.checked);
    fireEvent.click(times.getByRole('radio', { name: '180 s' }));
    save(t);

    // Assert
    expect(names).toEqual(['45 s', '90 s', '120 s', '180 s']);
    expect(chosen).toEqual([false, false, true, false]);
    expect(send).toHaveBeenCalledWith({
      type: 'change-settings',
      changes: { timePerDilemmaSeconds: 180 },
    });
  });

  it('should turn compromising dilemmas off in a nominal room, leaving the rounds to the room', async () => {
    // Arrange
    const { t, send } = await openSettings(
      aRoom({
        settings: { ...aRoom().settings, variant: 'anonymous', compromisingDilemmas: true },
        rounds: [
          { ...DEFAULT_ROUNDS[0]!, content: { age: 'any', compromising: 'yes' } } as LobbyRoundDto,
        ],
      }),
    );

    // Act
    fireEvent.click(screen.getByRole('radio', { name: t('settings.nominal') }));
    save(t);

    // Assert
    expect(send).toHaveBeenCalledWith({
      type: 'change-settings',
      changes: { variant: 'nominal', compromisingDilemmas: false },
    });
  });

  it('should fill the settings in with the ambience the host chooses, and the room takes it on saving', async () => {
    // Arrange
    const { t, send } = await openSettings();
    fireEvent.click(
      screen.getByRole('button', { name: new RegExp(t('settings.ambience.change')) }),
    );
    const ambiences = screen.getByRole('radiogroup', { name: t('settings.ambience.label') });

    // Act
    fireEvent.click(
      within(ambiences).getByRole('radio', { name: new RegExp(`^${t('ambience.spicy.name')}`) }),
    );
    const sentOnChoosing = send.mock.calls.length;
    const adultsOnly = switchCalled(t('settings.adultsOnly.label'));
    const shown = screen.getByRole('button', { name: new RegExp(t('settings.ambience.change')) });
    save(t);

    // Assert
    expect(sentOnChoosing).toBe(0);
    expect(adultsOnly).toHaveProperty('checked', true);
    expect(shown.textContent).toContain(t('ambience.spicy.name'));
    expect(send).toHaveBeenCalledWith({
      type: 'change-settings',
      changes: { adultsOnly: true, ambience: 'spicy' },
    });
  });

  it('should leave the room as it was when the host closes the settings after choosing an ambience', async () => {
    // Arrange
    const { t, send } = await openSettings();
    fireEvent.click(
      screen.getByRole('button', { name: new RegExp(t('settings.ambience.change')) }),
    );
    fireEvent.click(
      screen.getByRole('switch', { name: new RegExp(`^${t('ambience.noFilter.name')}`) }),
    );

    // Act
    fireEvent.click(screen.getByRole('button', { name: t('settings.close') }));

    // Assert
    expect(send).not.toHaveBeenCalled();
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('should show the settings as custom once a field moves away from the ambience', async () => {
    // Arrange
    const { t } = await openSettings();

    // Act
    fireEvent.click(screen.getByRole('radio', { name: t('settings.anonymous') }));

    // Assert
    const ambience = screen.getByRole('button', {
      name: new RegExp(t('settings.ambience.change')),
    });
    expect(ambience.textContent).toContain(t('ambience.custom.name'));
  });

  it('should keep dilemmas for adults when the switch without filters is turned on in a custom room for adults', async () => {
    // Arrange: a room for adults whose rounds are of no ambience.
    const { t } = await openSettings(
      aRoom({ ambience: 'custom', settings: { ...aRoom().settings, adultsOnly: true } }),
    );
    fireEvent.click(
      screen.getByRole('button', { name: new RegExp(t('settings.ambience.change')) }),
    );

    // Act
    fireEvent.click(
      screen.getByRole('switch', { name: new RegExp(`^${t('ambience.noFilter.name')}`) }),
    );

    // Assert
    const shown = screen.getByRole('button', { name: new RegExp(t('settings.ambience.change')) });
    expect(shown.textContent).toContain(t('ambience.spicy-no-filter.name'));
  });

  it('should not choose an ambience for adults with a minor in the room, but fill in Classic', async () => {
    // Arrange: an anonymous room, which is of no ambience.
    const { t, send } = await openSettings(
      aRoom({
        hasPlayerUnderEighteen: true,
        ambience: 'custom',
        settings: { ...aRoom().settings, variant: 'anonymous' },
      }),
    );
    fireEvent.click(
      screen.getByRole('button', { name: new RegExp(t('settings.ambience.change')) }),
    );
    const ambiences = screen.getByRole('radiogroup', { name: t('settings.ambience.label') });

    // Act
    const spicy = within(ambiences).getByRole('radio', {
      name: new RegExp(`^${t('ambience.spicy.name')}`),
    });
    const adultsOnly = switchCalled(t('settings.adultsOnly.label'));
    fireEvent.click(
      within(ambiences).getByRole('radio', { name: new RegExp(`^${t('ambience.classic.name')}`) }),
    );

    // Assert
    expect(spicy).toHaveProperty('disabled', true);
    expect(adultsOnly).toHaveProperty('disabled', true);
    expect(screen.getByRole('radio', { name: t('settings.nominal') })).toHaveProperty(
      'checked',
      true,
    );
    const shown = screen.getByRole('button', { name: new RegExp(t('settings.ambience.change')) });
    expect(shown.textContent).toContain(t('ambience.classic.name'));
    expect(send).not.toHaveBeenCalled();
  });

  it('should offer no language for the dilemmas, which each player reads in their own', async () => {
    // Act
    await openSettings();

    // Assert
    expect(screen.queryByRole('combobox')).toBeNull();
  });

  it('should leave the rounds to the lobby, saying what an ambience does with them', async () => {
    // Arrange
    const { t, sheet } = await openSettings();

    // Act
    fireEvent.click(
      screen.getByRole('button', { name: new RegExp(t('settings.ambience.change')) }),
    );

    // Assert
    expect(within(sheet).queryByRole('region', { name: /Rondas/ })).toBeNull();
    expect(within(sheet).getByText(t('settings.ambience.roomHint'))).toBeDefined();
  });

  it('should send nothing when the configuration did not change', async () => {
    // Arrange
    const { t, send } = await openSettings();

    // Act
    save(t);

    // Assert
    expect(send).not.toHaveBeenCalled();
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('should show the fewest players of each variant, and the ambience card follows the variant', async () => {
    // Arrange: a Spicy room.
    const { t } = await openSettings(
      aRoom({
        ambience: 'spicy',
        settings: { ...aRoom().settings, adultsOnly: true },
        rounds: AMBIENCES.spicy.rounds.map((round, index) => ({
          ...round,
          roundId: index + 1,
          withoutNewDilemmas: false,
        })),
      }),
    );
    const card = () =>
      screen.getByRole('button', { name: new RegExp(t('settings.ambience.change')) });
    const before = card().textContent;

    // Act
    fireEvent.click(screen.getByRole('radio', { name: t('settings.anonymous') }));

    // Assert
    expect(descriptionOf(screen.getByRole('radio', { name: t('settings.nominal') }))).toBe(
      t('badges.players', { minimum: 2 }),
    );
    expect(descriptionOf(screen.getByRole('radio', { name: t('settings.anonymous') }))).toBe(
      t('badges.players', { minimum: 3 }),
    );
    expect(before).toContain(t('ambience.spicy.name'));
    expect(before).toContain(t('badges.players', { minimum: 2 }));
    expect(before).not.toContain(t('badges.anonymous'));
    expect(card().textContent).toContain(t('ambience.custom.name'));
    expect(card().textContent).toContain(t('badges.players', { minimum: 3 }));
    expect(card().textContent).toContain(t('badges.anonymous'));
  });

  it('should show the badges of each tone the host can choose, and of the ambience chosen', async () => {
    // Arrange
    const { t, send } = await openSettings();
    fireEvent.click(
      screen.getByRole('button', { name: new RegExp(t('settings.ambience.change')) }),
    );
    const ambiences = screen.getByRole('radiogroup', { name: t('settings.ambience.label') });
    const option = (tone: 'classic' | 'spicy') =>
      within(ambiences)
        .getByRole('radio', { name: new RegExp(`^${t(`ambience.${tone}.name`)}`) })
        .closest('label')!.textContent;
    const before = option('spicy');

    // Act
    fireEvent.click(
      within(ambiences).getByRole('radio', { name: new RegExp(`^${t('ambience.spicy.name')}`) }),
    );
    fireEvent.click(
      screen.getByRole('switch', { name: new RegExp(`^${t('ambience.noFilter.name')}`) }),
    );
    const classic = option('classic');
    const card = screen.getByRole('button', {
      name: new RegExp(t('settings.ambience.change')),
    }).textContent;
    fireEvent.click(screen.getByRole('button', { name: t('settings.save') }));

    // Assert
    expect(before).toContain(t('badges.players', { minimum: 2 }));
    expect(before).toContain(t('badges.adults'));
    expect(classic).toContain(t('badges.players', { minimum: 3 }));
    expect(classic).not.toContain(t('badges.adults'));
    expect(card).toContain(t('ambience.spicy-no-filter.name'));
    expect(card).toContain(t('badges.anonymous'));
    expect(card).toContain(t('badges.adults'));
    expect(send).toHaveBeenCalledWith({
      type: 'change-settings',
      changes: expect.objectContaining({
        variant: 'anonymous',
        compromisingDilemmas: true,
        ambience: 'spicy-no-filter',
      }),
    });
  });
});
