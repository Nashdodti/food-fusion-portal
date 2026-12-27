/**
 * Counts events per visitor in memory. Vercel may run more than one copy of the
 * server, so this slows abuse down rather than capping it exactly.
 */
export const createLimiter = (max: number, minutes: number) => {
  const seen = new Map<string, { count: number; until: number }>();

  const current = (visitor: string) => {
    const entry = seen.get(visitor);
    return entry && entry.until > Date.now() ? entry : undefined;
  };

  return {
    isBlocked: (visitor: string) => (current(visitor)?.count ?? 0) >= max,
    count: (visitor: string) => {
      const entry = current(visitor);
      if (entry) {
        entry.count++;
        return;
      }
      if (seen.size > 5000) seen.clear();
      seen.set(visitor, { count: 1, until: Date.now() + minutes * 60_000 });
    },
    reset: (visitor: string) => seen.delete(visitor),
  };
};
