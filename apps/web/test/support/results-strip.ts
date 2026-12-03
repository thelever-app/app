import { fireEvent, screen, within } from '@testing-library/react';
import type { TFunction } from 'i18next';

/** The player goes straight to the screen of the results with that name, from the strip. */
export function goInTheStrip(t: TFunction, name: string): void {
  const strip = within(screen.getByRole('navigation', { name: t('results.strip.label') }));
  fireEvent.click(strip.getByRole('button', { name }));
}
