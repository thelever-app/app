import type { FirstAccessResponseDto, ResearchStatusDto } from '@thelever-app/protocol';
import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ResearchConsentProvider } from '../../src/research/research-consent-context.tsx';
import { ResearchQuestion } from '../../src/research/research-question.tsx';
import { fakeRoomApi, FIRST_ACCESS_DONE, renderAtRoute } from '../support/routing.tsx';

const NEVER_ASKED: ResearchStatusDto = {
  given: [],
  answered: false,
  reminderDue: true,
  current: { research: 1, 'commercial-licence': 1 },
};

function given(...consents: ResearchStatusDto['given']): ResearchStatusDto {
  return { ...NEVER_ASKED, given: consents, answered: true, reminderDue: false };
}

function answeredWith(research: ResearchStatusDto): FirstAccessResponseDto {
  return { ...FIRST_ACCESS_DONE, research };
}

function sendGlobalPrivacyControl(): void {
  Object.defineProperty(navigator, 'globalPrivacyControl', { configurable: true, value: true });
}

describe('ResearchQuestion', () => {
  afterEach(() => {
    Reflect.deleteProperty(navigator, 'globalPrivacyControl');
  });

  it('should ask for the research consent alone, unchecked, until it is ticked', async () => {
    // Arrange
    const { t } = await renderAtRoute(
      <ResearchQuestion research={NEVER_ASKED} moment="app-open" onDone={vi.fn()} />,
    );
    const research = screen.getByRole('checkbox', { name: t('research.research.statement') });

    // Act & Assert: the commercial licence consent shows with the research one, unchecked too.
    expect(screen.getAllByRole('checkbox')).toEqual([research]);
    expect((research as HTMLInputElement).checked).toBe(false);
    fireEvent.click(research);
    const licence = screen.getByRole('checkbox', { name: t('research.licence.statement') });
    expect((licence as HTMLInputElement).checked).toBe(false);
    fireEvent.click(licence);
    fireEvent.click(research);
    expect(screen.getAllByRole('checkbox')).toEqual([research]);
    fireEvent.click(research);
    expect(
      (screen.getByRole('checkbox', { name: t('research.licence.statement') }) as HTMLInputElement)
        .checked,
    ).toBe(false);
  });

  it('should keep what the person ticked, tell the screens that show it and go on', async () => {
    // Arrange
    const answer = answeredWith(given('research', 'commercial-licence'));
    const answerResearchQuestion = vi.fn(async () => answer);
    const onChanged = vi.fn();
    const onDone = vi.fn();
    const { t } = await renderAtRoute(
      <ResearchConsentProvider research={NEVER_ASKED} onChanged={onChanged}>
        <ResearchQuestion research={NEVER_ASKED} moment="first-access" onDone={onDone} />
      </ResearchConsentProvider>,
      { api: fakeRoomApi({ answerResearchQuestion }) },
    );
    fireEvent.click(screen.getByRole('checkbox', { name: t('research.research.statement') }));
    fireEvent.click(screen.getByRole('checkbox', { name: t('research.licence.statement') }));

    // Act
    fireEvent.click(screen.getByRole('button', { name: t('firstAccess.continue') }));

    // Assert
    await waitFor(() => expect(onDone).toHaveBeenCalledOnce());
    expect(answerResearchQuestion).toHaveBeenCalledWith({
      research: true,
      commercialLicence: true,
      shownAsGiven: [],
      shown: { research: 1, 'commercial-licence': 1 },
      moment: 'first-access',
      language: 'es',
      globalPrivacyControl: false,
    });
    expect(onChanged).toHaveBeenCalledWith(answer);
  });

  it('should not let tick the commercial licence consent in a browser that sends Global Privacy Control', async () => {
    // Arrange
    sendGlobalPrivacyControl();
    const answerResearchQuestion = vi.fn(async () => answeredWith(given('research')));
    const { t } = await renderAtRoute(
      <ResearchQuestion research={NEVER_ASKED} moment="app-open" onDone={vi.fn()} />,
      { api: fakeRoomApi({ answerResearchQuestion }) },
    );
    fireEvent.click(screen.getByRole('checkbox', { name: t('research.research.statement') }));
    const licence = screen.getByRole('checkbox', { name: t('research.licence.statement') });

    // Act
    fireEvent.click(screen.getByRole('button', { name: t('firstAccess.continue') }));

    // Assert
    expect((licence as HTMLInputElement).disabled).toBe(true);
    expect(screen.getByText(t('research.licence.globalPrivacyControl'))).toBeDefined();
    await waitFor(() =>
      expect(answerResearchQuestion).toHaveBeenCalledWith(
        expect.objectContaining({
          research: true,
          commercialLicence: false,
          globalPrivacyControl: true,
        }),
      ),
    );
  });

  it('should tell all a consent means only on demand', async () => {
    // Arrange
    const { t } = await renderAtRoute(
      <ResearchQuestion research={NEVER_ASKED} moment="app-open" onDone={vi.fn()} />,
    );
    const sensitive = t('research.details.research.sensitive.text');

    // Act & Assert
    expect(screen.queryByText(sensitive, { exact: false })).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: t('research.details.open') }));
    expect(screen.getByText(sensitive, { exact: false })).toBeDefined();
    fireEvent.click(screen.getByRole('button', { name: t('research.details.close') }));
    expect(screen.queryByText(sensitive, { exact: false })).toBeNull();
  });

  it('should show how TheLever is funded without leaving the question', async () => {
    // Arrange
    const { t } = await renderAtRoute(
      <ResearchQuestion research={NEVER_ASKED} moment="app-open" onDone={vi.fn()} />,
    );

    // Act
    fireEvent.click(screen.getByRole('button', { name: t('firstAccess.consent.funding') }));

    // Assert
    expect(
      within(screen.getByRole('dialog')).getByText(t('firstAccess.funding.title')),
    ).toBeDefined();
  });

  it('should show what was given, and ask to confirm before withdrawing the research consent', async () => {
    // Arrange
    const answerResearchQuestion = vi.fn(async () => answeredWith(given()));
    const onDone = vi.fn();
    const { t } = await renderAtRoute(
      <ResearchQuestion
        research={given('research', 'commercial-licence')}
        moment="settings"
        onDone={onDone}
      />,
      { api: fakeRoomApi({ answerResearchQuestion }) },
    );
    const boxes = screen.getAllByRole('checkbox') as HTMLInputElement[];

    // Act & Assert: cancelling keeps it; confirming withdraws both.
    expect(boxes.map((box) => box.checked)).toEqual([true, true]);
    fireEvent.click(boxes[0]!);
    fireEvent.click(screen.getByRole('button', { name: t('firstAccess.continue') }));
    const sheet = await screen.findByRole('dialog', {
      name: t('research.withdraw.research.title'),
    });
    fireEvent.click(within(sheet).getByRole('button', { name: t('research.withdraw.cancel') }));
    expect(answerResearchQuestion).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole('button', { name: t('firstAccess.continue') }));
    fireEvent.click(
      within(await screen.findByRole('dialog')).getByRole('button', {
        name: t('research.withdraw.research.confirm'),
      }),
    );
    await waitFor(() => expect(onDone).toHaveBeenCalledOnce());
    expect(answerResearchQuestion).toHaveBeenCalledWith(
      expect.objectContaining({
        research: false,
        commercialLicence: false,
        shownAsGiven: ['research', 'commercial-licence'],
        moment: 'settings',
      }),
    );
  });

  it('should ask to confirm before withdrawing the commercial licence consent alone', async () => {
    // Arrange
    const answerResearchQuestion = vi.fn(async () => answeredWith(given('research')));
    const { t } = await renderAtRoute(
      <ResearchQuestion
        research={given('research', 'commercial-licence')}
        moment="settings"
        onDone={vi.fn()}
      />,
      { api: fakeRoomApi({ answerResearchQuestion }) },
    );

    // Act
    fireEvent.click(screen.getByRole('checkbox', { name: t('research.licence.statement') }));
    fireEvent.click(screen.getByRole('button', { name: t('firstAccess.continue') }));
    const sheet = await screen.findByRole('dialog', { name: t('research.withdraw.licence.title') });
    fireEvent.click(
      within(sheet).getByRole('button', { name: t('research.withdraw.licence.confirm') }),
    );

    // Assert
    await waitFor(() =>
      expect(answerResearchQuestion).toHaveBeenCalledWith(
        expect.objectContaining({ research: true, commercialLicence: false }),
      ),
    );
  });

  it('should not ask to confirm when giving more than was given', async () => {
    // Arrange
    const answerResearchQuestion = vi.fn(async () =>
      answeredWith(given('research', 'commercial-licence')),
    );
    const { t } = await renderAtRoute(
      <ResearchQuestion research={given('research')} moment="settings" onDone={vi.fn()} />,
      { api: fakeRoomApi({ answerResearchQuestion }) },
    );

    // Act
    fireEvent.click(screen.getByRole('checkbox', { name: t('research.licence.statement') }));
    fireEvent.click(screen.getByRole('button', { name: t('firstAccess.continue') }));

    // Assert
    await waitFor(() =>
      expect(answerResearchQuestion).toHaveBeenCalledWith(
        expect.objectContaining({ research: true, commercialLicence: true }),
      ),
    );
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('should stay on the question, saying so, when the answer is not kept', async () => {
    // Arrange
    const onDone = vi.fn();
    const api = fakeRoomApi({
      answerResearchQuestion: vi.fn(() => Promise.reject(new Error('no connection'))),
    });
    const { t } = await renderAtRoute(
      <ResearchQuestion research={NEVER_ASKED} moment="app-open" onDone={onDone} />,
      { api },
    );

    const box = screen.getByRole('checkbox', { name: t('research.research.statement') });
    fireEvent.click(box);

    // Act
    fireEvent.click(screen.getByRole('button', { name: t('firstAccess.continue') }));

    // Assert
    expect(await screen.findByText(t('roomErrors.unknown'))).toBeDefined();
    expect((box as HTMLInputElement).checked).toBe(true);
    expect(onDone).not.toHaveBeenCalled();
  });

  it('should show a commercial licence consent given before in a browser that sends Global Privacy Control, and let withdraw it', async () => {
    // Arrange
    sendGlobalPrivacyControl();
    const answerResearchQuestion = vi.fn(async () => answeredWith(given('research')));
    const { t } = await renderAtRoute(
      <ResearchQuestion
        research={given('research', 'commercial-licence')}
        moment="settings"
        onDone={vi.fn()}
      />,
      { api: fakeRoomApi({ answerResearchQuestion }) },
    );
    const licence = screen.getByRole<HTMLInputElement>('checkbox', {
      name: t('research.licence.statement'),
    });

    // Act & Assert
    expect(licence.checked).toBe(true);
    expect(licence.disabled).toBe(false);
    expect(screen.queryByText(t('research.licence.globalPrivacyControl'))).toBeNull();
    fireEvent.click(licence);
    fireEvent.click(screen.getByRole('button', { name: t('firstAccess.continue') }));
    fireEvent.click(
      await screen.findByRole('button', { name: t('research.withdraw.licence.confirm') }),
    );
    await waitFor(() =>
      expect(answerResearchQuestion).toHaveBeenCalledWith(
        expect.objectContaining({ research: true, commercialLicence: false }),
      ),
    );
  });
});
