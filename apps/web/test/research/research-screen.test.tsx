import type { ResearchStatusDto } from '@thelever-app/protocol';
import { fireEvent, screen, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { ResearchConsentProvider } from '../../src/research/research-consent-context.tsx';
import { ResearchScreen } from '../../src/research/research-screen.tsx';
import { fakeRoomApi, FIRST_ACCESS_DONE, renderAtRoute } from '../support/routing.tsx';

const GIVEN: ResearchStatusDto = { ...FIRST_ACCESS_DONE.research!, given: ['research'] };

describe('ResearchScreen', () => {
  it('should show the boxes as the person left them, and go back to the settings with the answer', async () => {
    // Arrange
    const answer = {
      ...FIRST_ACCESS_DONE,
      research: {
        ...GIVEN,
        given: ['research', 'commercial-licence'] as ResearchStatusDto['given'],
      },
    };
    const answerResearchQuestion = vi.fn(async () => answer);
    const onChanged = vi.fn();
    const { t, location } = await renderAtRoute(
      <ResearchConsentProvider research={GIVEN} onChanged={onChanged}>
        <ResearchScreen />
      </ResearchConsentProvider>,
      { api: fakeRoomApi({ answerResearchQuestion }), at: '/settings/research' },
    );
    const [research, licence] = screen.getAllByRole('checkbox') as HTMLInputElement[];

    // Act
    fireEvent.click(licence!);
    fireEvent.click(screen.getByRole('button', { name: t('firstAccess.continue') }));

    // Assert
    expect(research?.checked).toBe(true);
    await waitFor(() => expect(location()).toBe('/settings'));
    expect(answerResearchQuestion).toHaveBeenCalledWith(
      expect.objectContaining({ research: true, commercialLicence: true, moment: 'settings' }),
    );
    expect(onChanged).toHaveBeenCalledWith(answer);
  });

  it('should lead back to the settings from its header', async () => {
    // Arrange
    const { t } = await renderAtRoute(
      <ResearchConsentProvider research={GIVEN} onChanged={vi.fn()}>
        <ResearchScreen />
      </ResearchConsentProvider>,
      { at: '/settings/research' },
    );

    // Act
    const back = screen.getByRole('link', { name: t('appSettings.back') });

    // Assert
    expect(back.getAttribute('href')).toBe('/settings');
    expect(screen.getByRole('heading', { name: t('appSettings.research') })).toBeDefined();
  });

  it('should send who is under 18 back to the settings, with nothing to answer', async () => {
    // Act
    const { location } = await renderAtRoute(
      <ResearchConsentProvider research={null} onChanged={vi.fn()}>
        <ResearchScreen />
      </ResearchConsentProvider>,
      { at: '/settings/research' },
    );

    // Assert
    await waitFor(() => expect(location()).toBe('/settings'));
    expect(screen.queryByRole('checkbox')).toBeNull();
  });
});
