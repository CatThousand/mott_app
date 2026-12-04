export function firstMissingIndex(ids: readonly string[], recorded: ReadonlySet<string>): number {
  const index = ids.findIndex((id) => !recorded.has(id));
  return index < 0 ? 0 : index;
}

/** Next word without a clip, after `from`, wrapping once. Stays put when every word is done. */
export function nextMissingIndex(ids: readonly string[], recorded: ReadonlySet<string>, from: number): number {
  const count = ids.length;
  if (count === 0) {
    return 0;
  }
  for (let step = 1; step <= count; step += 1) {
    const index = (from + step) % count;
    const id = ids[index];
    if (id && !recorded.has(id)) {
      return index;
    }
  }
  return from;
}

export function manifestIds(words: readonly { id: string }[], recorded: ReadonlySet<string>): string[] {
  return words.filter((word) => recorded.has(word.id)).map((word) => word.id);
}

export function parseManifest(data: unknown): string[] {
  if (typeof data !== 'object' || data === null || !('ids' in data)) {
    return [];
  }
  const ids = data.ids;
  if (!Array.isArray(ids)) {
    return [];
  }
  return ids.filter((id): id is string => typeof id === 'string' && id.length > 0);
}

export function sameIds(left: readonly string[], right: readonly string[]): boolean {
  return left.length === right.length && left.every((id, index) => id === right[index]);
}
