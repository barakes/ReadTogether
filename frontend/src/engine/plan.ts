// The server's plan: a weight for each skill (1.2 − mastery). A hard skill gets more rounds,
// and every skill keeps at least a few, so the child also gets things right.

export type Weights = Record<string, number>

/** A skill not practised yet counts as "not known" (mastery ½). */
export const UNKNOWN_WEIGHT = 0.7

export const weightOf = (weights: Weights | undefined, skill: string) => weights?.[skill] ?? UNKNOWN_WEIGHT

/**
 * Splits `total` rounds between skills in proportion to their weights, with at least `min` each.
 * Each gets its share of the total (rounded down, raised to `min`); then the counts are brought to exactly
 * `total`: extra rounds go to the largest remainders, and missing ones are taken from the skill with the most.
 * Ties go to the earlier skill.
 */
export function share(total: number, skills: string[], weights: Weights | undefined, min: number): Record<string, number> {
  const ws = skills.map((s) => Math.max(0, weightOf(weights, s)))
  const sum = ws.reduce((a, b) => a + b, 0) || 1
  const exact = ws.map((w) => (total * w) / sum)
  const counts = exact.map((x) => Math.max(min, Math.floor(x)))
  let diff = total - counts.reduce((a, b) => a + b, 0)
  const byRemainder = exact.map((x, i) => ({ i, r: x - Math.floor(x) })).sort((a, b) => b.r - a.r || a.i - b.i)
  for (let k = 0; diff > 0; k = (k + 1) % skills.length, diff--) counts[byRemainder[k].i]++
  while (diff < 0) {
    let most = -1
    counts.forEach((c, i) => {
      if (c > min && (most < 0 || c > counts[most])) most = i
    })
    if (most < 0) break // the minimums alone are more than the total
    counts[most]--
    diff++
  }
  return Object.fromEntries(skills.map((s, i) => [s, counts[i]]))
}
