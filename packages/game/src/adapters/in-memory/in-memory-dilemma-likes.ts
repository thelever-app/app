import type {
  DilemmaLike,
  DilemmaLikeCounts,
  DilemmaLikes,
} from '../../application/ports/dilemma-likes.port.ts';

/** Where a like was given: in the reveal of a game, or from the catalog. */
type GivenIn = 'game' | 'catalog';

/** Keeps the likes it gets, one per identity and dilemma, for tests and the simulated room. */
export class InMemoryDilemmaLikes implements DilemmaLikes {
  readonly #likes = new Map<string, DilemmaLike & { readonly givenIn: GivenIn }>();

  async like(like: DilemmaLike): Promise<void> {
    const key = keyOf(like.identity, like.dilemmaId);
    if (this.#likes.get(key)?.givenIn === 'game') return;
    this.#likes.set(key, { ...like, seal: { ...like.seal }, givenIn: 'game' });
  }

  async unlike(identity: string, dilemmaId: string): Promise<void> {
    this.#likes.delete(keyOf(identity, dilemmaId));
  }

  async likeFromCatalog(like: DilemmaLike): Promise<void> {
    const key = keyOf(like.identity, like.dilemmaId);
    if (this.#likes.has(key)) return;
    this.#likes.set(key, { ...like, seal: { ...like.seal }, givenIn: 'catalog' });
  }

  async unlikeFromCatalog(identity: string, dilemmaId: string): Promise<void> {
    const key = keyOf(identity, dilemmaId);
    if (this.#likes.get(key)?.givenIn === 'catalog') this.#likes.delete(key);
  }

  async hasLiked(identity: string, dilemmaId: string): Promise<boolean> {
    return this.#likes.has(keyOf(identity, dilemmaId));
  }

  async countsOf(dilemmaIds: readonly string[]): Promise<readonly DilemmaLikeCounts[]> {
    const counts = new Map<string, { game: number; catalog: number }>();
    for (const { dilemmaId, givenIn } of this.#likes.values()) {
      if (!dilemmaIds.includes(dilemmaId)) continue;
      const count = counts.get(dilemmaId) ?? { game: 0, catalog: 0 };
      count[givenIn] += 1;
      counts.set(dilemmaId, count);
    }
    return [...counts].map(([dilemmaId, count]) => ({ dilemmaId, ...count }));
  }

  async likesOf(
    identity: string,
  ): Promise<readonly (DilemmaLike & { readonly givenIn: GivenIn })[]> {
    return this.likes
      .filter((like) => like.identity === identity)
      .sort((a, b) => a.at.getTime() - b.at.getTime());
  }

  async forgetAllOf(identity: string): Promise<void> {
    for (const [key, like] of this.#likes) {
      if (like.identity === identity) this.#likes.delete(key);
    }
  }

  async moveAllOf(from: string, into: string): Promise<void> {
    for (const [key, like] of this.#likes) {
      if (like.identity !== from) continue;
      this.#likes.delete(key);
      const moved = keyOf(into, like.dilemmaId);
      if (!this.#likes.has(moved)) this.#likes.set(moved, { ...like, identity: into });
    }
  }

  /** How many likes a dilemma has, wherever they were given. */
  countOf(dilemmaId: string): number {
    return this.likes.filter((like) => like.dilemmaId === dilemmaId).length;
  }

  get likes(): readonly (DilemmaLike & { readonly givenIn: GivenIn })[] {
    return [...this.#likes.values()].map((like) => ({ ...like, seal: { ...like.seal } }));
  }
}

function keyOf(identity: string, dilemmaId: string): string {
  return `${identity}\u0000${dilemmaId}`;
}
