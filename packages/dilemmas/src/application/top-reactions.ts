/** How many reactions the statistics show, the most sent first. */
const TOP_REACTIONS = 3;

/** The reactions the statistics show: the three most sent, and by emoji when as many were sent. */
export function topReactionsOf(
  reactions: readonly { readonly reaction: string; readonly count: number }[],
): readonly { readonly reaction: string; readonly count: number }[] {
  return [...reactions]
    .sort((a, b) => b.count - a.count || a.reaction.localeCompare(b.reaction))
    .slice(0, TOP_REACTIONS);
}
