import { act, render, waitFor } from '@testing-library/react';
import { StrictMode } from 'react';
import { createMemoryRouter, RouterProvider } from 'react-router';
import { describe, expect, it, vi } from 'vitest';
import { useCatalogOpened } from '../../src/catalog/use-catalog-opened.ts';
import { RoomApiProvider } from '../../src/room/room-api-context.tsx';
import { fakeRoomApi } from '../support/routing.tsx';

function Catalog() {
  useCatalogOpened();
  return null;
}

/** The app on the home, with the catalog and a dilemma of it one step away. */
function onTheHome() {
  const catalogOpened = vi.fn(async () => {});
  const router = createMemoryRouter(
    [
      { path: '/app', element: null },
      { path: '/catalog', element: <Catalog /> },
      { path: '/catalog/:publicId', element: null },
    ],
    { initialEntries: ['/app'] },
  );
  render(
    <StrictMode>
      <RoomApiProvider api={fakeRoomApi({ catalogOpened })}>
        <RouterProvider router={router} />
      </RoomApiProvider>
    </StrictMode>,
  );
  const go = (to: string | number, options?: { readonly replace: boolean }) =>
    act(async () => {
      await (typeof to === 'number' ? router.navigate(to) : router.navigate(to, options));
    });
  return { catalogOpened, go };
}

describe('useCatalogOpened', () => {
  it('should tell once that the player opened the catalog', async () => {
    // Arrange
    const { catalogOpened, go } = onTheHome();

    // Act
    await go('/catalog');

    // Assert
    await waitFor(() => expect(catalogOpened).toHaveBeenCalledOnce());
  });

  it('should tell nothing when the player goes back to it from a dilemma', async () => {
    // Arrange
    const { catalogOpened, go } = onTheHome();
    await go('/catalog');

    // Act
    await go('/catalog/test-public-1');
    await go(-1);

    // Assert
    expect(catalogOpened).toHaveBeenCalledOnce();
  });

  it('should tell nothing when going back to it after its entry of the history changed', async () => {
    // Arrange
    const { catalogOpened, go } = onTheHome();
    await go('/catalog');
    await go('/catalog', { replace: true });

    // Act
    await go('/catalog/test-public-1');
    await go(-1);

    // Assert
    expect(catalogOpened).toHaveBeenCalledOnce();
  });

  it('should tell it again when the player opens the catalog again from the home', async () => {
    // Arrange
    const { catalogOpened, go } = onTheHome();
    await go('/catalog');

    // Act
    await go(-1);
    await go('/catalog');

    // Assert
    expect(catalogOpened).toHaveBeenCalledTimes(2);
  });
});
