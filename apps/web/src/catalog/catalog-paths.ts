/** «Catálogo»: the public dilemmas, each of them, and where a room starts with one. */
export const CATALOG_PATH = '/catalog';

export function catalogDilemmaPath(publicId: string): string {
  return `${CATALOG_PATH}/${encodeURIComponent(publicId)}`;
}

/** The new room whose first round is that dilemma of the catalog. */
export function catalogRoomPath(publicId: string): string {
  return `${catalogDilemmaPath(publicId)}/new`;
}

/** Where the dilemma of the catalog is voted alone. */
export function catalogVotePath(publicId: string): string {
  return `/vote/${encodeURIComponent(publicId)}?from=catalog`;
}
