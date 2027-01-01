/** Every rating someone can give, lowest first. */
export const RATING_STEPS = [0.5, 1, 1.5, 2, 2.5, 3, 3.5, 4, 4.5, 5] as const;

/** How many of `ratings` were given at each step, in the order of RATING_STEPS. */
export function countRatings(ratings: number[]): number[] {
  const counts = RATING_STEPS.map(() => 0);
  for (const rating of ratings) {
    const index = Math.round(rating * 2) - 1;
    counts[Math.min(counts.length - 1, Math.max(0, index))]++;
  }
  return counts;
}

export const averageRating = (ratings: number[]) =>
  ratings.length ? ratings.reduce((sum, rating) => sum + rating, 0) / ratings.length : null;
