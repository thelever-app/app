import { screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { type RankingBadge, RankingRow, RankingRows } from '../../src/components/ranking-row.tsx';
import { renderWithProviders } from '../support/render.tsx';

const AVATAR = { face: 'face-01', hair: 'hair-01', color: 'turquoise' } as const;

const BADGES: readonly RankingBadge[] = [
  { key: 'el-mentalista', icon: 'psychology', label: 'El Mentalista' },
  { key: 'ojo-de-halcon', icon: 'visibility', label: 'Ojo de halcón' },
  { key: 'el-rayo', icon: 'bolt', label: 'El Rayo' },
  { key: 'enigma', icon: 'help', label: 'Enigma' },
];

async function renderRow(badges: readonly RankingBadge[], points = 150) {
  return renderWithProviders(
    <>
      <h2 id="test-ranking">TestRanking</h2>
      <RankingRows labelledBy="test-ranking">
        <RankingRow
          position={1}
          avatar={AVATAR}
          name="Luis (tú)"
          points={points}
          self
          badges={badges}
        />
      </RankingRows>
    </>,
  );
}

describe('RankingRow', () => {
  it('should say the position, the name and the points of the player, highlighted for themselves', async () => {
    // Act
    const { t } = await renderRow([]);

    // Assert
    const row = within(screen.getByRole('list', { name: 'TestRanking' })).getByRole('listitem');
    expect(row.textContent).toContain(t('ranking.position', { position: 1 }));
    expect(row.textContent).toContain('Luis (tú)');
    expect(row.textContent).toContain(t('ranking.points', { count: 150 }));
    expect(row.hasAttribute('data-self')).toBe(true);
  });

  it('should write a single point in the singular', async () => {
    // Act
    const { t } = await renderRow([], 1);

    // Assert
    expect(screen.getByRole('listitem').textContent).toContain(t('ranking.points', { count: 1 }));
    expect(t('ranking.points', { count: 1 })).not.toBe(t('ranking.points', { count: 2 }));
  });

  it('should show two badges and count the rest, every one of them still named', async () => {
    // Act
    await renderRow(BADGES);

    // Assert
    const row = screen.getByRole('listitem');
    expect(
      within(row)
        .getAllByRole('img')
        .map((badge) => badge.getAttribute('aria-label')),
    ).toEqual(BADGES.map(({ label }) => label));
    expect(row.textContent).toContain('+2');
  });
});
