import type { CountedDilemma } from '../../application/ports/dilemma-play-queries.port.ts';
import type {
  DilemmaLike,
  DilemmaLikeCounts,
  DilemmaLikes,
} from '../../application/ports/dilemma-likes.port.ts';
import { isCounted } from './in-memory-dilemma-plays.ts';

/** Where a like was given: in the reveal of a game, or from the catalog. */
type GivenIn = 'game' | 'catalog';

/** Keeps the likes it gets, one per identity and dilemma, for tests and the simulated room. */
export class InMemoryDilemmaLikes implements DilemmaLikes {
  readonly #likes = new Map<string, DilemmaLike & { readonly givenIn: GivenIn }>();
  readonly #isCurated: (dilemmaId: string) => boolean;

  /** `isCurated`: whether a dilemma is of the curated catalog; none unless told. */
  constructor(isCurated: (dilemmaId: string) => boolean = () => false) {
    this.#isCurated = isCurated;
  }

  async like(like: DilemmaLike): Promise<void> {
    const key = keyOf(like.identity, like.dilemmaId);
    const kept = this.#likes.get(key);
    const replaces =
      !kept ||
      like.version > kept.version ||
      (like.version === kept.version && kept.givenIn === 'catalog');
    if (!replaces) return;
    this.#likes.set(key, { ...like, seal: { ...like.seal }, givenIn: 'game' });
  }

  async unlike(identity: string, dilemmaId: string): Promise<void> {
    this.#likes.delete(keyOf(identity, dilemmaId));
  }

  async likeFromCatalog(like: DilemmaLike): Promise<void> {
    const key = keyOf(like.identity, like.dilemmaId);
    if (like.version <= (this.#likes.get(key)?.version ?? 0)) return;
    this.#likes.set(key, { ...like, seal: { ...like.seal }, givenIn: 'catalog' });
  }

  async unlikeFromCatalog(identity: string, dilemmaId: string): Promise<void> {
    const key = keyOf(identity, dilemmaId);
    if (this.#likes.get(key)?.givenIn === 'catalog') this.#likes.delete(key);
  }

  async hasLiked(identity: string, dilemmaId: string, version: number): Promise<boolean> {
    const like = this.#likes.get(keyOf(identity, dilemmaId));
    return like !== undefined && (like.version >= version || this.#isCurated(dilemmaId));
  }

  async countsOf(dilemmas: readonly CountedDilemma[]): Promise<readonly DilemmaLikeCounts[]> {
    const counts = new Map<string, { game: number; catalog: number }>();
    for (const like of this.#likes.values()) {
      if (!isCounted(like, dilemmas)) continue;
      const { dilemmaId, givenIn } = like;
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
      if (like.version > (this.#likes.get(moved)?.version ?? 0)) {
        this.#likes.set(moved, { ...like, identity: into });
      }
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
