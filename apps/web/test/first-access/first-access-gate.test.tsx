import type { FirstAccessResponseDto } from '@thelever-app/protocol';
import { fireEvent, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { useEffect } from 'react';
import { useAccount } from '../../src/account/account-context.tsx';
import { FirstAccessGate } from '../../src/first-access/first-access-gate.tsx';
import { RoomApiError } from '../../src/room/room-api.ts';
import { FIRST_ACCESS_DONE, fakeRoomApi, renderAtRoute } from '../support/routing.tsx';
import { fakeSession } from '../support/account.tsx';

const ASKS_FOR_THE_AGE: FirstAccessResponseDto = {
  ...FIRST_ACCESS_DONE,
  step: 'age',
  pending: ['terms-of-use', 'game-consent'],
  underEighteen: true,
};
const ASKS_FOR_THE_DOCUMENTS: FirstAccessResponseDto = {
  ...ASKS_FOR_THE_AGE,
  step: 'documents',
  underEighteen: false,
};

afterEach(() => {
  localStorage.clear();
  delete (HTMLElement.prototype as Partial<HTMLElement>).scrollIntoView;
});

function gate() {
  return (
    <FirstAccessGate adsenseClient={undefined}>
      <h1>The app</h1>
    </FirstAccessGate>
  );
}

describe('FirstAccessGate', () => {
  it('should open the app at once on a device that finished the first access', async () => {
    // Act
    await renderAtRoute(gate(), { api: fakeRoomApi() });

    // Assert
    expect(await screen.findByRole('heading', { name: 'The app' })).toBeDefined();
  });

  it('should give the new identity what the account it signed out of accepted before opening the app', async () => {
    // Arrange
    const calls: string[] = [];
    const session = fakeSession({
      finishSigningOut: vi.fn(async () => void calls.push('finishSigningOut')),
    });
    const openApp = vi.fn(async () => {
      calls.push('openApp');
      return FIRST_ACCESS_DONE;
    });

    // Act
    await renderAtRoute(gate(), { api: fakeRoomApi({ openApp }), account: { session } });

    // Assert
    await screen.findByRole('heading', { name: 'The app' });
    expect(calls).toEqual(['finishSigningOut', 'openApp']);
  });

  it('should not open the app while the new identity cannot get what the account accepted', async () => {
    // Arrange
    const session = fakeSession({
      finishSigningOut: vi.fn(() => Promise.reject(new Error('offline'))),
    });
    const openApp = vi.fn(async () => ASKS_FOR_THE_AGE);

    // Act
    await renderAtRoute(gate(), { api: fakeRoomApi({ openApp }), account: { session } });

    // Assert
    await waitFor(() => expect(session.finishSigningOut).toHaveBeenCalled());
    expect(openApp).not.toHaveBeenCalled();
    expect(screen.queryByRole('heading', { name: 'The app' })).toBeNull();
  });

  it('should tell where the visit came from on opening the link to play a dilemma with the group', async () => {
    // Arrange
    const openApp = vi.fn(async () => FIRST_ACCESS_DONE);
    const search = '?lang=es&utm_source=cartel&utm_campaign=bares-madrid&utm_content=medico';

    // Act
    await renderAtRoute(gate(), {
      api: fakeRoomApi({ openApp }),
      at: `/new/TestPublicId${search}`,
    });

    // Assert
    await screen.findByRole('heading', { name: 'The app' });
    expect(openApp).toHaveBeenCalledWith(search);
  });

  it('should welcome whoever opens the link of a sent game with who sent it', async () => {
    // Arrange
    const openApp = vi.fn(async () => ASKS_FOR_THE_AGE);
    const previewSentGame = vi.fn(async () => ({
      sender: {
        nickname: 'Ana',
        avatar: { face: 'face-01', hair: 'hair-01', color: 'turquoise' } as const,
      },
    }));

    // Act
    await renderAtRoute(gate(), {
      api: fakeRoomApi({ openApp, previewSentGame }),
      at: '/sent/test-sent-game-id',
    });

    // Assert
    expect(await screen.findByText('Ana te invita a jugar')).toBeDefined();
    expect(previewSentGame).toHaveBeenCalledWith('test-sent-game-id');
    expect(openApp).toHaveBeenCalledWith('?ref=sent-game');
  });

  it('should ask for the year of birth with no year chosen and no minimum age', async () => {
    // Arrange
    const api = fakeRoomApi({ openApp: vi.fn(async () => ASKS_FOR_THE_AGE) });
    const { t } = await renderAtRoute(gate(), { api });

    // Act
    fireEvent.click(await screen.findByRole('button', { name: t('firstAccess.welcome.start') }));

    // Assert
    const year = screen.getByRole('combobox', { name: t('firstAccess.age.year') });
    expect((year as HTMLSelectElement).value).toBe('');
    // The years of the list aside, nothing on the screen says an age.
    const page = document.body.cloneNode(true) as HTMLElement;
    for (const list of page.querySelectorAll('select')) list.remove();
    expect(page.textContent).not.toMatch(/\b1[68]\b|edad mínima/);
  });

  it('should go back from the age to the welcome', async () => {
    // Arrange
    const api = fakeRoomApi({ openApp: vi.fn(async () => ASKS_FOR_THE_AGE) });
    const { t } = await renderAtRoute(gate(), { api });
    fireEvent.click(await screen.findByRole('button', { name: t('firstAccess.welcome.start') }));

    // Act
    fireEvent.click(screen.getByRole('button', { name: t('appSettings.back') }));

    // Assert
    expect(screen.getByRole('button', { name: t('firstAccess.welcome.start') })).toBeDefined();
    expect(screen.queryByRole('combobox', { name: t('firstAccess.age.year') })).toBeNull();
  });

  it('should count the consent as the second step only after the age, in the same visit', async () => {
    // Arrange
    const declareAge = vi.fn(async () => ASKS_FOR_THE_DOCUMENTS);
    const api = fakeRoomApi({ openApp: vi.fn(async () => ASKS_FOR_THE_AGE), declareAge });
    const { t } = await renderAtRoute(gate(), { api });
    fireEvent.click(await screen.findByRole('button', { name: t('firstAccess.welcome.start') }));
    fireEvent.change(screen.getByRole('combobox', { name: t('firstAccess.age.year') }), {
      target: { value: '1990' },
    });

    // Act
    fireEvent.click(screen.getByRole('button', { name: t('firstAccess.continue') }));

    // Assert
    await screen.findByRole('heading', { name: t('firstAccess.consent.title') });
    expect(screen.getByText(t('firstAccess.stepOf', { step: 2, total: 2 }))).toBeDefined();
  });

  it('should not count steps when the consent is asked for again, as after withdrawing it', async () => {
    // Arrange
    const api = fakeRoomApi({ openApp: vi.fn(async () => ASKS_FOR_THE_DOCUMENTS) });
    const { t } = await renderAtRoute(gate(), { api });

    // Act
    await screen.findByRole('heading', { name: t('firstAccess.consent.title') });

    // Assert
    expect(screen.queryByText(t('firstAccess.stepOf', { step: 2, total: 2 }))).toBeNull();
  });

  it('should credit DB-IP, whose countries tell the region the age is asked for', async () => {
    // Arrange
    const api = fakeRoomApi({ openApp: vi.fn(async () => ASKS_FOR_THE_AGE) });
    const { t } = await renderAtRoute(gate(), { api });

    // Act
    fireEvent.click(await screen.findByRole('button', { name: t('firstAccess.welcome.start') }));

    // Assert
    const credit = screen.getByRole('link', {
      name: t('appSettings.outside', { name: t('credits.country.link') }),
    });
    expect(credit.getAttribute('href')).toBe('https://db-ip.com');
  });

  it('should ask for the month as soon as the year chosen is of who may be under 18', async () => {
    // Arrange
    const declareAge = vi.fn(async () => ASKS_FOR_THE_DOCUMENTS);
    const api = fakeRoomApi({ openApp: vi.fn(async () => ASKS_FOR_THE_AGE), declareAge });
    const { t } = await renderAtRoute(gate(), { api });
    fireEvent.click(await screen.findByRole('button', { name: t('firstAccess.welcome.start') }));

    // Act
    fireEvent.change(screen.getByRole('combobox', { name: t('firstAccess.age.year') }), {
      target: { value: '2008' },
    });

    // Assert
    const month = screen.getByRole('combobox', { name: t('firstAccess.age.month') });
    expect((month as HTMLSelectElement).value).toBe('');
    const next = screen.getByRole('button', { name: t('firstAccess.age.chooseMonth') });
    expect((next as HTMLButtonElement).disabled).toBe(true);
    fireEvent.change(month, { target: { value: '3' } });
    fireEvent.click(screen.getByRole('button', { name: t('firstAccess.continue') }));
    await waitFor(() => expect(declareAge).toHaveBeenLastCalledWith(2008, 3));
  });

  it('should not ask for the month of an adult, even after choosing the year of a minor', async () => {
    // Arrange
    const declareAge = vi.fn(async () => ASKS_FOR_THE_DOCUMENTS);
    const api = fakeRoomApi({ openApp: vi.fn(async () => ASKS_FOR_THE_AGE), declareAge });
    const { t } = await renderAtRoute(gate(), { api });
    fireEvent.click(await screen.findByRole('button', { name: t('firstAccess.welcome.start') }));
    const year = screen.getByRole('combobox', { name: t('firstAccess.age.year') });
    fireEvent.change(year, { target: { value: '2010' } });

    // Act
    fireEvent.change(year, { target: { value: '2007' } });

    // Assert
    expect(screen.queryByRole('combobox', { name: t('firstAccess.age.month') })).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: t('firstAccess.continue') }));
    await waitFor(() => expect(declareAge).toHaveBeenLastCalledWith(2007, undefined));
  });

  it('should ask for the month when the room server still asks for it', async () => {
    // Arrange: the year turned between opening the app and sending the age.
    const declareAge = vi
      .fn()
      .mockRejectedValueOnce(new RoomApiError('month-of-birth-needed'))
      .mockResolvedValueOnce(ASKS_FOR_THE_DOCUMENTS);
    const api = fakeRoomApi({ openApp: vi.fn(async () => ASKS_FOR_THE_AGE), declareAge });
    const { t } = await renderAtRoute(gate(), { api });
    fireEvent.click(await screen.findByRole('button', { name: t('firstAccess.welcome.start') }));
    fireEvent.change(screen.getByRole('combobox', { name: t('firstAccess.age.year') }), {
      target: { value: '2007' },
    });
    fireEvent.click(screen.getByRole('button', { name: t('firstAccess.continue') }));

    // Act
    const month = await screen.findByRole('combobox', { name: t('firstAccess.age.month') });
    fireEvent.change(month, { target: { value: '3' } });
    fireEvent.click(screen.getByRole('button', { name: t('firstAccess.continue') }));

    // Assert
    await waitFor(() => expect(declareAge).toHaveBeenLastCalledWith(2007, 3));
    expect(
      await screen.findByRole('heading', { name: t('firstAccess.consent.title') }),
    ).toBeDefined();
  });

  it('should go on from where the first access is when the age was declared elsewhere', async () => {
    // Arrange: another tab of the device declared it while this one stayed on the age.
    const openApp = vi
      .fn()
      .mockResolvedValueOnce(ASKS_FOR_THE_AGE)
      .mockResolvedValueOnce(ASKS_FOR_THE_DOCUMENTS);
    const declareAge = vi.fn().mockRejectedValue(new RoomApiError('age-already-declared'));
    const api = fakeRoomApi({ openApp, declareAge });
    const { t } = await renderAtRoute(gate(), { api });
    fireEvent.click(await screen.findByRole('button', { name: t('firstAccess.welcome.start') }));
    fireEvent.change(screen.getByRole('combobox', { name: t('firstAccess.age.year') }), {
      target: { value: '1990' },
    });

    // Act
    fireEvent.click(screen.getByRole('button', { name: t('firstAccess.continue') }));

    // Assert
    expect(
      await screen.findByRole('heading', { name: t('firstAccess.consent.title') }),
    ).toBeDefined();
  });

  it('should keep the documents apart, unchecked, and accept them in their order', async () => {
    // Arrange
    const acceptDocument = vi
      .fn()
      .mockResolvedValueOnce({ ...ASKS_FOR_THE_DOCUMENTS, pending: ['game-consent'] })
      .mockResolvedValueOnce(FIRST_ACCESS_DONE);
    const api = fakeRoomApi({ openApp: vi.fn(async () => ASKS_FOR_THE_DOCUMENTS), acceptDocument });
    const { t } = await renderAtRoute(gate(), { api });
    const boxes = await screen.findAllByRole('checkbox');
    const continueButton = screen.getByRole('button', { name: t('firstAccess.consent.checkBoth') });

    // Act & Assert: nothing checked, and nothing goes on with only the terms.
    expect(boxes.map((box) => (box as HTMLInputElement).checked)).toEqual([false, false]);
    fireEvent.click(continueButton);
    fireEvent.click(boxes[0]!);
    fireEvent.click(screen.getByRole('button', { name: t('firstAccess.consent.checkOne') }));
    expect(acceptDocument).not.toHaveBeenCalled();
    fireEvent.click(boxes[1]!);
    fireEvent.click(screen.getByRole('button', { name: t('firstAccess.continue') }));
    await waitFor(() => expect(acceptDocument).toHaveBeenCalledTimes(2));
    expect(acceptDocument.mock.calls).toEqual([
      ['terms-of-use', 1],
      ['game-consent', 1],
    ]);
    expect(await screen.findByRole('heading', { name: 'The app' })).toBeDefined();
  });

  it('should lead to the boxes, and to the first one still to tick, while one is missing', async () => {
    // Arrange
    const scrollIntoView = vi.fn();
    // The test browser lays nothing out, and has no scrolling of its own.
    Object.defineProperty(HTMLElement.prototype, 'scrollIntoView', {
      configurable: true,
      value: scrollIntoView,
    });
    const api = fakeRoomApi({ openApp: vi.fn(async () => ASKS_FOR_THE_DOCUMENTS) });
    const { t } = await renderAtRoute(gate(), { api });
    const [terms, consent] = await screen.findAllByRole('checkbox');
    fireEvent.click(terms!);

    // Act
    fireEvent.click(screen.getByRole('button', { name: t('firstAccess.consent.checkOne') }));

    // Assert
    expect(scrollIntoView).toHaveBeenCalledOnce();
    expect((scrollIntoView.mock.contexts[0] as HTMLElement).contains(consent!)).toBe(true);
    expect(document.activeElement).toBe(consent);
  });

  it('should sum up the game consent in a line a point, and tell it whole on demand', async () => {
    // Arrange
    const api = fakeRoomApi({ openApp: vi.fn(async () => ASKS_FOR_THE_DOCUMENTS) });
    const { t } = await renderAtRoute(gate(), { api });
    const whole = t('firstAccess.consent.points.deleted.text');
    const summedUp = t('firstAccess.consent.summary.deleted').replace(/<\/?strong>/g, '');
    await screen.findAllByRole('checkbox');

    // Act & Assert: summed up, with the boxes in sight; whole, with why it is asked for apart.
    expect(document.querySelector('[data-point="deleted"]')?.textContent).toBe(summedUp);
    expect(screen.queryByText(whole, { exact: false })).toBeNull();
    expect(screen.queryByTestId('consent-why')).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: t('firstAccess.consent.readAll') }));
    expect(screen.getByText(whole, { exact: false })).toBeDefined();
    expect(screen.getByTestId('consent-why')).toBeDefined();
    fireEvent.click(screen.getByRole('button', { name: t('firstAccess.consent.readLess') }));
    expect(screen.queryByText(whole, { exact: false })).toBeNull();
  });

  it('should keep the boxes ticked when what was accepted is not kept', async () => {
    // Arrange
    const api = fakeRoomApi({
      openApp: async () => ASKS_FOR_THE_DOCUMENTS,
      acceptDocument: vi.fn(() => Promise.reject(new Error('no connection'))),
    });
    const { t } = await renderAtRoute(gate(), { api });
    await screen.findByRole('heading', { name: t('firstAccess.consent.title') });
    const boxes = screen.getAllByRole<HTMLInputElement>('checkbox');
    for (const box of boxes) fireEvent.click(box);

    // Act
    fireEvent.click(screen.getByRole('button', { name: t('firstAccess.continue') }));

    // Assert
    expect(await screen.findByText(t('roomErrors.unknown'))).toBeDefined();
    expect(boxes.map(({ checked }) => checked)).toEqual([true, true]);
  });

  it('should lead who had given the research consent to it, to withdraw it, and only them', async () => {
    // Arrange
    const withdrawn: FirstAccessResponseDto = {
      ...ASKS_FOR_THE_DOCUMENTS,
      pending: ['game-consent'],
    };
    const given = { ...withdrawn, research: { ...withdrawn.research!, given: ['research'] } };
    const answerResearchQuestion = vi.fn(async () => withdrawn);
    const api = fakeRoomApi({
      openApp: async () => given as FirstAccessResponseDto,
      answerResearchQuestion,
    });
    const { t } = await renderAtRoute(gate(), { api });

    // Act
    fireEvent.click(await screen.findByRole('button', { name: t('appSettings.research') }));
    fireEvent.click(screen.getByRole('checkbox', { name: t('research.research.statement') }));
    fireEvent.click(screen.getByRole('button', { name: t('firstAccess.continue') }));
    fireEvent.click(
      await screen.findByRole('button', { name: t('research.withdraw.research.confirm') }),
    );

    // Assert
    await screen.findByRole('heading', { name: t('firstAccess.consent.title') });
    expect(answerResearchQuestion).toHaveBeenCalledWith(
      expect.objectContaining({ research: false, moment: 'settings' }),
    );
    expect(screen.queryByRole('button', { name: t('appSettings.research') })).toBeNull();
  });

  it('should stay on the documents of who does not accept them, saying why', async () => {
    // Arrange
    const api = fakeRoomApi({ openApp: vi.fn(async () => ASKS_FOR_THE_DOCUMENTS) });
    const { t } = await renderAtRoute(gate(), { api });

    // Act
    fireEvent.click(await screen.findByRole('button', { name: t('firstAccess.decline') }));

    // Assert
    const said = screen.getAllByRole('status').map(({ textContent }) => textContent);
    expect(said).toContain(t('firstAccess.consent.declined').replace(/<\/?strong>/g, ''));
    expect(screen.queryByRole('heading', { name: 'The app' })).toBeNull();
  });

  it('should bring into view why it stays, for who scrolled down to decline', async () => {
    // Arrange
    const scrollIntoView = vi.fn();
    // The test browser lays nothing out, and has no scrolling of its own.
    Object.defineProperty(HTMLElement.prototype, 'scrollIntoView', {
      configurable: true,
      value: scrollIntoView,
    });
    const api = fakeRoomApi({ openApp: vi.fn(async () => ASKS_FOR_THE_DOCUMENTS) });
    const { t } = await renderAtRoute(gate(), { api });

    // Act
    fireEvent.click(await screen.findByRole('button', { name: t('firstAccess.decline') }));

    // Assert
    expect(scrollIntoView).toHaveBeenCalledOnce();
    expect((scrollIntoView.mock.contexts[0] as HTMLElement).textContent).toBe(
      t('firstAccess.consent.declined').replace(/<\/?strong>/g, ''),
    );
  });

  it('should ask for the new terms on a screen of their own', async () => {
    // Arrange
    const changed: FirstAccessResponseDto = {
      ...ASKS_FOR_THE_DOCUMENTS,
      pending: ['terms-of-use'],
      changed: ['terms-of-use'],
    };
    const api = fakeRoomApi({ openApp: vi.fn(async () => changed) });
    const { t } = await renderAtRoute(gate(), { api });

    // Act & Assert
    expect(
      await screen.findByRole('heading', { name: t('firstAccess.newTerms.title') }),
    ).toBeDefined();
    expect(screen.getAllByRole('checkbox')).toHaveLength(1);
  });

  it('should stop for good under the minimum age', async () => {
    // Arrange
    const api = fakeRoomApi({
      openApp: vi.fn(async () => ({ ...ASKS_FOR_THE_AGE, step: 'under-minimum-age' as const })),
    });
    const { t } = await renderAtRoute(gate(), { api });

    // Act
    const title = await screen.findByRole('heading', { name: t('firstAccess.underage.title') });

    // Assert
    expect(title).toBeDefined();
    expect(screen.queryByRole('button')).toBeNull();
    // The minimum age is the one of the region DB-IP tells.
    const credit = screen.getByRole('link', {
      name: t('appSettings.outside', { name: t('credits.country.link') }),
    });
    expect(credit.getAttribute('href')).toBe('https://db-ip.com');
  });

  it('should say that TheLever is not available in a blocked country', async () => {
    // Arrange
    const api = fakeRoomApi({
      openApp: vi.fn(async () => ({
        ...ASKS_FOR_THE_AGE,
        region: 'blocked' as const,
        step: 'blocked-country' as const,
      })),
    });
    const { t } = await renderAtRoute(gate(), { api });

    // Act
    const title = await screen.findByRole('heading', { name: t('firstAccess.country.title') });

    // Assert
    expect(title).toBeDefined();
    const credit = screen.getByRole('link', {
      name: t('appSettings.outside', { name: t('credits.country.link') }),
    });
    expect(credit.getAttribute('href')).toBe('https://db-ip.com');
  });
});

describe('FirstAccessGate with an account', () => {
  it('should offer whoever has an account to sign in instead of declaring the age', async () => {
    // Arrange
    const { t, location } = await renderAtRoute(gate(), {
      api: fakeRoomApi({ openApp: vi.fn(async () => ASKS_FOR_THE_AGE) }),
      at: '/join/ABC123',
    });

    // Act
    fireEvent.click(await screen.findByRole('link', { name: t('account.haveAccount') }));

    // Assert
    expect(location()).toBe('/sign-in');
  });

  it('should open the sign-in before the age, the documents and the cookies', async () => {
    // Arrange
    for (const status of [ASKS_FOR_THE_AGE, ASKS_FOR_THE_DOCUMENTS]) {
      // Act
      const { unmount } = await renderAtRoute(gate(), {
        api: fakeRoomApi({ openApp: vi.fn(async () => status) }),
        at: '/sign-in/link?oobCode=test-code',
      });

      // Assert
      expect(await screen.findByRole('heading', { name: 'The app' })).toBeDefined();
      unmount();
    }
  });

  it('should not open the sign-in in a blocked country', async () => {
    // Act
    const { t } = await renderAtRoute(gate(), {
      api: fakeRoomApi({
        openApp: vi.fn(async () => ({
          ...ASKS_FOR_THE_AGE,
          region: 'blocked' as const,
          step: 'blocked-country' as const,
        })),
      }),
      at: '/sign-in',
    });

    // Assert
    expect(
      await screen.findByRole('heading', { name: t('firstAccess.country.title') }),
    ).toBeDefined();
    expect(screen.queryByRole('heading', { name: 'The app' })).toBeNull();
  });

  it('should keep the sign-in drawn while the device moves on to the end of the first access', async () => {
    // Arrange
    let mounts = 0;
    function SignIn() {
      const { changed } = useAccount();
      useEffect(() => {
        mounts += 1;
      }, []);
      return (
        <button type="button" onClick={changed}>
          Entrar
        </button>
      );
    }
    const openApp = vi
      .fn<() => Promise<FirstAccessResponseDto>>()
      .mockResolvedValueOnce(ASKS_FOR_THE_AGE)
      .mockResolvedValue(FIRST_ACCESS_DONE);
    await renderAtRoute(
      <FirstAccessGate adsenseClient={undefined}>
        <SignIn />
      </FirstAccessGate>,
      { api: fakeRoomApi({ openApp }), at: '/sign-in/link?oobCode=test-code' },
    );

    // Act
    fireEvent.click(await screen.findByRole('button', { name: 'Entrar' }));

    // Assert
    await waitFor(() => expect(openApp).toHaveBeenCalledTimes(2));
    expect(screen.getByRole('button', { name: 'Entrar' })).toBeDefined();
    expect(mounts).toBe(1);
  });
});

const ASKS_THE_RESEARCH_QUESTION: FirstAccessResponseDto = {
  ...FIRST_ACCESS_DONE,
  research: { ...FIRST_ACCESS_DONE.research!, answered: false, reminderDue: true },
};

describe('FirstAccessGate with the research question', () => {
  it('should ask an adult who has not answered it before the home, and go on without anything given', async () => {
    // Arrange
    const answerResearchQuestion = vi.fn(async () => FIRST_ACCESS_DONE);
    const api = fakeRoomApi({
      openApp: vi.fn(async () => ASKS_THE_RESEARCH_QUESTION),
      answerResearchQuestion,
    });
    const { t } = await renderAtRoute(gate(), { api, at: '/app' });
    const boxes = await screen.findAllByRole('checkbox');

    // Act
    fireEvent.click(screen.getByRole('button', { name: t('firstAccess.continue') }));

    // Assert: one box, unchecked, and the app once the answer is kept.
    expect(boxes.map((box) => (box as HTMLInputElement).checked)).toEqual([false]);
    expect(await screen.findByRole('heading', { name: 'The app' })).toBeDefined();
    expect(answerResearchQuestion).toHaveBeenCalledWith({
      research: false,
      commercialLicence: false,
      shownAsGiven: [],
      shown: { research: 1, 'commercial-licence': 1 },
      moment: 'app-open',
      language: 'es',
      globalPrivacyControl: false,
    });
  });

  it.each(['/join/ABCD', '/sent/sent-game-1', '/league/league-1', '/rooms/room-1'])(
    'should not ask it on the way to the group, at %s',
    async (at) => {
      // Arrange
      const api = fakeRoomApi({ openApp: vi.fn(async () => ASKS_THE_RESEARCH_QUESTION) });

      // Act
      await renderAtRoute(gate(), { api, at });

      // Assert
      expect(await screen.findByRole('heading', { name: 'The app' })).toBeDefined();
      expect(screen.queryByRole('checkbox')).toBeNull();
    },
  );

  it('should not ask who is under 18', async () => {
    // Arrange
    const api = fakeRoomApi({
      openApp: vi.fn(async () => ({ ...FIRST_ACCESS_DONE, underEighteen: true, research: null })),
    });

    // Act
    await renderAtRoute(gate(), { api, at: '/app' });

    // Assert
    expect(await screen.findByRole('heading', { name: 'The app' })).toBeDefined();
  });

  it('should count as the first access the question that follows it in the same visit', async () => {
    // Arrange: a newcomer opens the home, declares the age and accepts the documents.
    const answerResearchQuestion = vi.fn(async () => FIRST_ACCESS_DONE);
    const api = fakeRoomApi({
      openApp: vi.fn(async () => ASKS_FOR_THE_AGE),
      declareAge: vi.fn(async () => ASKS_FOR_THE_DOCUMENTS),
      acceptDocument: vi.fn(async () => ASKS_THE_RESEARCH_QUESTION),
      answerResearchQuestion,
    });
    const { t } = await renderAtRoute(gate(), { api, at: '/app' });
    fireEvent.click(await screen.findByRole('button', { name: t('firstAccess.welcome.start') }));
    fireEvent.change(screen.getByLabelText(t('firstAccess.age.year')), {
      target: { value: '1990' },
    });
    fireEvent.click(screen.getByRole('button', { name: t('firstAccess.continue') }));
    for (const box of await screen.findAllByRole('checkbox')) fireEvent.click(box);
    fireEvent.click(screen.getByRole('button', { name: t('firstAccess.continue') }));
    await screen.findByRole('heading', { name: t('research.title') });

    // Act
    fireEvent.click(screen.getByRole('checkbox'));
    fireEvent.click(screen.getByRole('button', { name: t('firstAccess.continue') }));

    // Assert
    await waitFor(() =>
      expect(answerResearchQuestion).toHaveBeenCalledWith(
        expect.objectContaining({ research: true, moment: 'first-access' }),
      ),
    );
  });
});
