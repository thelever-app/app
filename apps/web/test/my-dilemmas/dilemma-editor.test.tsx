import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import type {
  MyDilemmaResponseDto,
  MyDilemmasResponseDto,
  PreviewDilemmaResponseDto,
  SaveDilemmaResponseDto,
} from '@thelever-app/protocol';
import { describe, expect, it, vi } from 'vitest';
import { EditDilemmaScreen, NewDilemmaScreen } from '../../src/my-dilemmas/my-dilemmas-screen.tsx';
import { HOME_PATH } from '../../src/home-path.ts';
import { RoomApiError } from '../../src/room/room-api.ts';
import { fakeRoomApi, renderAtRoute } from '../support/routing.tsx';

/** What the filter makes of a dilemma about honesty that it lets through. */
const APPROVED: PreviewDilemmaResponseDto = {
  verdict: 'approved',
  reasons: [],
  classification: {
    category: 'honesty',
    tags: ['dinero', 'calle'],
    language: 'es',
    minimumAge: 16,
    compromising: false,
    scale: 'everyday',
    type: 'standard',
    fixedOrder: false,
  },
  corrected: null,
  adultsOnlyForAMinor: false,
};

const SAVED: SaveDilemmaResponseDto = {
  result: 'saved',
  dilemmaId: 'test-created',
  changed: true,
  status: 'approved',
  changesInReview: false,
};

/** «La cartera», a private dilemma of the player, played in 4 games. */
const WALLET: MyDilemmaResponseDto = {
  dilemmaId: 'test-wallet',
  visibility: 'private',
  language: 'es',
  status: 'private',
  category: 'honesty',
  tags: ['dinero'],
  minimumAge: 16,
  compromising: false,
  scale: 'everyday',
  type: 'standard',
  fixedOrder: false,
  version: 1,
  text: '¿Devuelves la cartera?',
  options: [
    { id: 'test-yes', text: 'Sí' },
    { id: 'test-no', text: 'No' },
  ],
  changesInReview: null,
  canBePublished: false,
  translations: [],
  exploration: null,
  rejection: null,
  statistics: { games: 4, answers: 19, topReactions: [], voteSplit: null, byLanguage: [] },
};

/** The form of a new dilemma, with the routes of the room server the test gives. */
async function renderNew(api = fakeRoomApi()) {
  return renderAtRoute(<NewDilemmaScreen />, {
    api,
    at: '/my-dilemmas/new',
    path: '/my-dilemmas/new',
  });
}

/** Writes the question and each option, in order. */
function write(
  t: Awaited<ReturnType<typeof renderNew>>['t'],
  question: string,
  ...options: string[]
) {
  fireEvent.change(screen.getByLabelText(t('myDilemmas.editor.question')), {
    target: { value: question },
  });
  options.forEach((option, index) => {
    fireEvent.change(screen.getByRole('textbox', { name: `Opción ${index + 1}` }), {
      target: { value: option },
    });
  });
}

describe('DilemmaEditor', () => {
  it('should not go on until the question and every option are written', async () => {
    // Arrange
    const { t } = await renderNew();

    // Act
    write(t, '¿Devuelves la cartera?', 'Sí');

    // Assert
    expect(screen.getByRole('button', { name: t('myDilemmas.editor.incomplete') })).toHaveProperty(
      'disabled',
      true,
    );
  });

  it('should take from 2 to 4 options', async () => {
    // Arrange
    const { t } = await renderNew();
    const add = () => screen.queryByRole('button', { name: t('myDilemmas.editor.addOption') });

    // Act
    fireEvent.click(add()!);
    fireEvent.click(add()!);
    const withFour = screen.getAllByRole('textbox').length - 1;
    const addAtFour = add();
    fireEvent.click(
      screen.getByRole('button', { name: t('myDilemmas.editor.removeOption', { number: 4 }) }),
    );
    fireEvent.click(
      screen.getByRole('button', { name: t('myDilemmas.editor.removeOption', { number: 3 }) }),
    );

    // Assert
    expect(withFour).toBe(4);
    expect(addAtFour).toBeNull();
    expect(screen.queryByRole('button', { name: /Quitar la opción/ })).toBeNull();
  });

  it('should insert «alguien del grupo» where the player writes, and send it as the gap', async () => {
    // Arrange
    const previewMyDilemma = vi.fn(async () => APPROVED);
    const { t } = await renderNew(fakeRoomApi({ previewMyDilemma }));
    write(t, '¿Le mientes a ?', 'Sí', 'No');
    const question = screen.getByLabelText<HTMLTextAreaElement>(t('myDilemmas.editor.question'));
    question.setSelectionRange(14, 14);

    // Act
    fireEvent.click(
      screen.getByRole('button', {
        name: t('myDilemmas.editor.insertGap', { someone: t('pickDilemmas.someone') }),
      }),
    );
    fireEvent.click(screen.getByRole('button', { name: t('myDilemmas.editor.preview') }));

    // Assert
    expect(question.value).toBe(`¿Le mientes a {${t('pickDilemmas.someone')}}?`);
    await waitFor(() =>
      expect(previewMyDilemma).toHaveBeenCalledWith({
        text: '¿Le mientes a {gap}?',
        options: ['Sí', 'No'],
        language: 'es',
      }),
    );
    expect(
      await screen.findByText(t('myDilemmas.preview.gapNote', { name: 'Marta' })),
    ).toBeDefined();
  });

  it('should preview what the app made of the dilemma, and save it into «Mis dilemas»', async () => {
    // Arrange
    const createMyDilemma = vi.fn(async () => SAVED);
    const { t, location } = await renderNew(
      fakeRoomApi({ previewMyDilemma: vi.fn(async () => APPROVED), createMyDilemma }),
    );
    write(t, '¿Devuelves la cartera?', 'Sí', 'No');

    // Act
    fireEvent.click(screen.getByRole('button', { name: t('myDilemmas.editor.preview') }));
    const preview = await screen.findByRole('heading', { name: t('myDilemmas.preview.title') });
    const shown = document.body.textContent;
    fireEvent.click(screen.getByRole('button', { name: t('myDilemmas.preview.save') }));

    // Assert
    expect(preview).toBeDefined();
    expect(shown).toContain('Honestidad · #dinero #calle');
    expect(shown).toContain(t('myDilemmas.preview.from16'));
    expect(shown).toContain(t('myDilemmas.preview.language', { language: 'español' }));
    expect(shown).toContain(t('myDilemmas.preview.saveCreate'));
    expect(shown).not.toContain(t('myDilemmas.preview.compromising'));
    await waitFor(() => expect(location()).toBe('/my-dilemmas/test-created'));
    expect(createMyDilemma).toHaveBeenCalledWith({
      text: '¿Devuelves la cartera?',
      options: [{ text: 'Sí' }, { text: 'No' }],
      language: 'es',
    });
  });

  it.each([
    [
      'corrected',
      0,
      { text: '¿Devuelves la cartera?', options: [{ text: 'Sí.' }, { text: 'No.' }] },
    ],
    [
      'as the player wrote it',
      1,
      { text: 'devuelves la cartera', options: [{ text: 'si' }, { text: 'No.' }] },
    ],
    [
      'corrected again',
      2,
      { text: '¿Devuelves la cartera?', options: [{ text: 'Sí.' }, { text: 'No.' }] },
    ],
  ])(
    'should preview the dilemma with its spelling corrected, and save it %s',
    async (_case, undos, saved) => {
      // Arrange
      const createMyDilemma = vi.fn(async () => SAVED);
      const corrected = { text: '¿Devuelves la cartera?', options: ['Sí.', 'No.'] };
      const { t } = await renderNew(
        fakeRoomApi({
          previewMyDilemma: vi.fn(async () => ({ ...APPROVED, corrected })),
          createMyDilemma,
        }),
      );
      write(t, 'devuelves la cartera', 'si', 'No.');
      fireEvent.click(screen.getByRole('button', { name: t('myDilemmas.editor.preview') }));
      await screen.findByText(t('myDilemmas.preview.spellingCorrected'));
      const shown = document.body.textContent;

      // Act
      for (let undo = 0; undo < undos; undo += 1) {
        fireEvent.click(
          screen.getByRole('button', {
            name:
              undo % 2 === 0
                ? t('myDilemmas.preview.spellingUndo')
                : t('myDilemmas.preview.spellingRedo'),
          }),
        );
      }
      fireEvent.click(screen.getByRole('button', { name: t('myDilemmas.preview.save') }));

      // Assert
      expect(shown).toContain('¿Devuelves la cartera?');
      await waitFor(() =>
        expect(createMyDilemma).toHaveBeenCalledWith({ ...saved, language: 'es' }),
      );
    },
  );

  it('should say the spelling is not corrected once undone, and edit what the preview shows', async () => {
    // Arrange
    const corrected = { text: '¿Devuelves la cartera?', options: ['Sí.', 'No.'] };
    const { t } = await renderNew(
      fakeRoomApi({ previewMyDilemma: vi.fn(async () => ({ ...APPROVED, corrected })) }),
    );
    write(t, 'devuelves la cartera', 'si', 'No.');
    fireEvent.click(screen.getByRole('button', { name: t('myDilemmas.editor.preview') }));
    fireEvent.click(
      await screen.findByRole('button', { name: t('myDilemmas.preview.spellingUndo') }),
    );
    const undone = screen.queryByText(t('myDilemmas.preview.spellingUndone'));

    // Act
    fireEvent.click(screen.getByRole('button', { name: t('myDilemmas.preview.edit') }));

    // Assert
    expect(undone).not.toBeNull();
    expect(screen.getByLabelText(t('myDilemmas.editor.question'))).toHaveProperty(
      'value',
      'devuelves la cartera',
    );
  });

  it('should say nothing of the spelling when the filter corrected nothing', async () => {
    // Arrange
    const { t } = await renderNew(fakeRoomApi({ previewMyDilemma: vi.fn(async () => APPROVED) }));
    write(t, '¿Devuelves la cartera?', 'Sí', 'No');

    // Act
    fireEvent.click(screen.getByRole('button', { name: t('myDilemmas.editor.preview') }));
    await screen.findByRole('heading', { name: t('myDilemmas.preview.title') });

    // Assert
    expect(screen.queryByText(t('myDilemmas.preview.spellingCorrected'))).toBeNull();
  });

  it('should let the keyboard scroll the preview, which has nothing else to focus', async () => {
    // Arrange
    const { t } = await renderNew(fakeRoomApi({ previewMyDilemma: vi.fn(async () => APPROVED) }));
    write(t, '¿Devuelves la cartera?', 'Sí', 'No');

    // Act
    fireEvent.click(screen.getByRole('button', { name: t('myDilemmas.editor.preview') }));
    await screen.findByRole('heading', { name: t('myDilemmas.preview.title') });

    // Assert
    expect(screen.getByRole('main').getAttribute('tabindex')).toBe('0');
  });

  it('should say the filter has doubts, and that the team reviews it once saved', async () => {
    // Arrange
    const previewMyDilemma = vi.fn(async () => ({ ...APPROVED, verdict: 'doubtful' as const }));
    const { t } = await renderNew(fakeRoomApi({ previewMyDilemma }));
    write(t, '¿Devuelves la cartera?', 'Sí', 'No');

    // Act
    fireEvent.click(screen.getByRole('button', { name: t('myDilemmas.editor.preview') }));

    // Assert
    const doubts = await screen.findByText(t('myDilemmas.preview.doubtful'));
    expect(doubts.closest('[role="status"]')).not.toBeNull();
    expect(screen.getByRole('button', { name: t('myDilemmas.preview.save') })).toBeDefined();
  });

  it('should come back to the form with the reason the filter rejected it, and its statement', async () => {
    // Arrange
    const previewMyDilemma = vi.fn(async () => ({
      ...APPROVED,
      verdict: 'rejected' as const,
      reasons: [
        {
          rule: 'identifiable-real-person' as const,
          facts: 'TestFacts',
          termsSection: '4.2',
        },
      ],
    }));
    const { t } = await renderNew(fakeRoomApi({ previewMyDilemma }));
    write(t, '¿Le mientes a Pedro Sánchez?', 'Sí', 'No');

    // Act
    fireEvent.click(screen.getByRole('button', { name: t('myDilemmas.editor.preview') }));
    const alert = (await screen.findByRole('alert')).textContent;
    fireEvent.click(screen.getByRole('button', { name: t('myDilemmas.editor.reasonsLink') }));

    // Assert
    expect(alert).toContain(t('myDilemmas.editor.rejectedTitle'));
    expect(alert).toContain(t('myDilemmas.reasons.rules.identifiable-real-person'));
    const statement = screen.getByRole('dialog', { name: t('myDilemmas.reasons.title') });
    expect(statement.textContent).toContain('TestFacts');
    expect(statement.textContent).toContain(t('moderationNotice.ruleValue', { rule: '4.2' }));
    expect(statement.textContent).toContain(t('myDilemmas.reasons.whoAutomatic'));
    expect(statement.textContent).toContain(t('moderationNotice.appeal'));
  });

  it('should offer «alguien del grupo» in place of the person the filter found named', async () => {
    // Arrange
    const previewMyDilemma = vi.fn(async () => ({
      ...APPROVED,
      verdict: 'rejected' as const,
      reasons: [
        {
          rule: 'identifiable-real-person' as const,
          facts: 'TestFacts',
          termsSection: '4.2',
          named: 'Marta',
        },
      ],
    }));
    const { t } = await renderNew(fakeRoomApi({ previewMyDilemma }));
    const someone = t('pickDilemmas.someone');
    write(t, '¿Le guardas un secreto a Marta?', 'Contárselo a Marta', 'Callar');

    // Act
    fireEvent.click(screen.getByRole('button', { name: t('myDilemmas.editor.preview') }));
    const offer = await screen.findByText(
      t('myDilemmas.editor.named', { named: 'Marta', someone }),
    );
    const alerts = screen.queryAllByRole('alert');
    fireEvent.click(
      screen.getByRole('button', { name: t('myDilemmas.editor.useGap', { someone }) }),
    );

    // Assert
    expect(offer.closest('[role="status"]')).not.toBeNull();
    expect(alerts).toEqual([]);
    expect(screen.getByLabelText<HTMLTextAreaElement>(t('myDilemmas.editor.question')).value).toBe(
      `¿Le guardas un secreto a {${someone}}?`,
    );
    expect(screen.getByRole<HTMLInputElement>('textbox', { name: 'Opción 1' }).value).toBe(
      `Contárselo a {${someone}}`,
    );
    expect(
      screen.queryByText(t('myDilemmas.editor.named', { named: 'Marta', someone })),
    ).toBeNull();
  });

  it('should tell a minor they cannot create a dilemma for adults yet', async () => {
    // Arrange
    const previewMyDilemma = vi.fn(async () => ({ ...APPROVED, adultsOnlyForAMinor: true }));
    const { t } = await renderNew(fakeRoomApi({ previewMyDilemma }));
    write(t, '¿Devuelves la cartera?', 'Sí', 'No');

    // Act
    fireEvent.click(screen.getByRole('button', { name: t('myDilemmas.editor.preview') }));

    // Assert
    expect((await screen.findByRole('alert')).textContent).toBe(t('myDilemmas.editor.minor'));
  });

  it.each([
    ['daily-limit', 'myDilemmas.editor.dailyLimit'],
    ['review-unavailable', 'myDilemmas.editor.unavailable'],
    ['too-many-requests', 'myDilemmas.editor.failed'],
  ] as const)(
    'should say why the room server did not review it (%s), keeping what the player wrote',
    async (code, text) => {
      // Arrange
      const previewMyDilemma = vi.fn(async (): Promise<PreviewDilemmaResponseDto> => {
        throw new RoomApiError(code);
      });
      const { t } = await renderNew(fakeRoomApi({ previewMyDilemma }));
      write(t, '¿Devuelves la cartera?', 'Sí', 'No');

      // Act
      fireEvent.click(screen.getByRole('button', { name: t('myDilemmas.editor.preview') }));

      // Assert
      expect((await screen.findByRole('alert')).textContent).toBe(t(text));
      expect(
        screen.getByLabelText<HTMLTextAreaElement>(t('myDilemmas.editor.question')).value,
      ).toBe('¿Devuelves la cartera?');
    },
  );

  it.each([
    ['daily-limit', 'myDilemmas.editor.dailyLimit'],
    ['review-unavailable', 'myDilemmas.editor.unavailable'],
    [undefined, 'myDilemmas.preview.saveFailed'],
  ] as const)(
    'should say in the preview why the room server did not save it (%s)',
    async (code, text) => {
      // Arrange
      const createMyDilemma = vi.fn(async (): Promise<SaveDilemmaResponseDto> => {
        throw new RoomApiError(code);
      });
      const { t } = await renderNew(
        fakeRoomApi({ previewMyDilemma: vi.fn(async () => APPROVED), createMyDilemma }),
      );
      write(t, '¿Devuelves la cartera?', 'Sí', 'No');
      fireEvent.click(screen.getByRole('button', { name: t('myDilemmas.editor.preview') }));
      await screen.findByRole('heading', { name: t('myDilemmas.preview.title') });

      // Act
      fireEvent.click(screen.getByRole('button', { name: t('myDilemmas.preview.save') }));

      // Assert
      expect((await screen.findByRole('alert')).textContent).toBe(t(text));
    },
  );

  it('should ask before leaving what the player wrote', async () => {
    // Arrange
    const { t, location } = await renderNew();
    write(t, '¿Devuelves la cartera?');

    // Act
    fireEvent.click(screen.getByRole('button', { name: t('myDilemmas.back') }));
    fireEvent.click(screen.getByRole('button', { name: t('myDilemmas.editor.discardConfirm') }));

    // Assert
    expect(location()).toBe('/my-dilemmas');
  });

  describe('editing', () => {
    async function renderEdit(api = fakeRoomApi({ myDilemma: vi.fn(async () => WALLET) })) {
      const rendered = await renderAtRoute(<EditDilemmaScreen />, {
        api,
        at: '/my-dilemmas/test-wallet/edit',
        path: '/my-dilemmas/:dilemmaId/edit',
      });
      await screen.findByDisplayValue('¿Devuelves la cartera?');
      return rendered;
    }

    it('should not go on without changes, and say games already played do not change', async () => {
      // Act
      const { t } = await renderEdit();

      // Assert
      expect(screen.getByRole('button', { name: t('myDilemmas.editor.unchanged') })).toHaveProperty(
        'disabled',
        true,
      );
      expect(
        screen.getByText(`${t('myDilemmas.editor.editInfo')} ${t('myDilemmas.editor.editPlayed')}`),
      ).toBeDefined();
    });

    it('should save the changes keeping the options it had, and mark what changes', async () => {
      // Arrange
      const changeMyDilemma = vi.fn(async () => SAVED);
      const previewMyDilemma = vi.fn(async () => ({
        ...APPROVED,
        classification: { ...APPROVED.classification, minimumAge: 18 as const },
      }));
      const { t, location } = await renderEdit(
        fakeRoomApi({ myDilemma: vi.fn(async () => WALLET), previewMyDilemma, changeMyDilemma }),
      );
      fireEvent.change(screen.getByRole('textbox', { name: 'Opción 2' }), {
        target: { value: 'Me la quedo' },
      });

      // Act
      fireEvent.click(screen.getByRole('button', { name: t('myDilemmas.editor.preview') }));
      const changes = await screen.findAllByText(t('myDilemmas.preview.changes'));
      fireEvent.click(screen.getByRole('button', { name: t('myDilemmas.preview.saveChanges') }));

      // Assert
      expect(changes).toHaveLength(2);
      expect(screen.getByText(t('myDilemmas.preview.saveEdit'))).toBeDefined();
      await waitFor(() => expect(location()).toBe('/my-dilemmas/test-wallet'));
      expect(changeMyDilemma).toHaveBeenCalledWith('test-wallet', {
        text: '¿Devuelves la cartera?',
        options: [
          { id: 'test-yes', text: 'Sí' },
          { id: 'test-no', text: 'Me la quedo' },
        ],
        language: 'es',
      });
    });

    it('should ask before saving the changes of a public dilemma, which leaves the catalog', async () => {
      // Arrange
      const PUBLIC = { ...WALLET, visibility: 'public' as const, status: 'in-catalog' as const };
      const changeMyDilemma = vi.fn(async () => ({
        ...SAVED,
        dilemmaId: 'test-wallet',
        status: 'in-exploration' as const,
      }));
      const { t, location } = await renderEdit(
        fakeRoomApi({
          myDilemma: vi.fn(async () => PUBLIC),
          previewMyDilemma: vi.fn(async () => APPROVED),
          changeMyDilemma,
        }),
      );
      fireEvent.change(screen.getByRole('textbox', { name: 'Opción 2' }), {
        target: { value: 'Me la quedo' },
      });
      fireEvent.click(screen.getByRole('button', { name: t('myDilemmas.editor.preview') }));
      fireEvent.click(
        await screen.findByRole('button', { name: t('myDilemmas.preview.saveChanges') }),
      );

      // Act
      const sheet = screen.getByRole('dialog', { name: t('myDilemmas.editor.publicTitle') });
      const savedBefore = changeMyDilemma.mock.calls.length;
      fireEvent.click(
        within(sheet).getByRole('button', { name: t('myDilemmas.preview.saveChanges') }),
      );

      // Assert
      expect(within(sheet).getByText(t('myDilemmas.editor.publicText'))).toBeDefined();
      expect(savedBefore).toBe(0);
      await waitFor(() => expect(location()).toBe('/my-dilemmas/test-wallet'));
      expect(changeMyDilemma).toHaveBeenCalledOnce();
    });
  });
});

describe('A player the curation team blocked', () => {
  const BLOCKED = {
    blocked: { facts: 'Señala a personas reales.', rule: '4.2', decidedAt: '2026-12-20T10:00:00Z' },
    dilemmas: [],
  };

  it('should be told why instead of the form, and how to appeal', async () => {
    // Act
    const { t, location } = await renderNew(
      fakeRoomApi({ myDilemmas: vi.fn(async () => BLOCKED) }),
    );

    // Assert
    expect(
      await screen.findByRole('heading', { name: t('myDilemmas.blocked.title') }),
    ).toBeDefined();
    expect(screen.getByText('Señala a personas reales.')).toBeDefined();
    expect(screen.getByText(t('moderationNotice.appeal'))).toBeDefined();
    expect(screen.queryByLabelText(t('myDilemmas.editor.question'))).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: t('myDilemmas.blocked.home') }));
    expect(location()).toBe(HOME_PATH);
  });

  it('should be told why when they are blocked while they write', async () => {
    // Arrange
    const myDilemmas = vi
      .fn(async () => BLOCKED as MyDilemmasResponseDto)
      .mockResolvedValueOnce({ blocked: null, dilemmas: [] });
    const previewMyDilemma = vi.fn(async () => {
      throw new RoomApiError('creator-blocked');
    });
    const { t } = await renderNew(fakeRoomApi({ myDilemmas, previewMyDilemma }));
    write(t, '¿Devuelves la cartera?', 'Sí', 'No');

    // Act
    fireEvent.click(screen.getByRole('button', { name: t('myDilemmas.editor.preview') }));

    // Assert
    expect(
      await screen.findByRole('heading', { name: t('myDilemmas.blocked.title') }),
    ).toBeDefined();
  });
});
