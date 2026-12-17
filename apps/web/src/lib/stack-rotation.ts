/**
 * What the landing page's "One consent layer for your stack" illustration shows on each turn:
 * the consent category the gate grants, two frameworks on the left, three tools that fire and
 * two that stay held on the right.
 *
 * The picks stay true to the SDK: the tools that fire all wait for the granted category, and
 * the held ones wait for another. Only a category with enough tools to fill the three firing
 * slots can be granted.
 *
 * This file imports nothing at runtime: the unit tests load it straight from source, where
 * extensionless sibling imports do not resolve. The pools are passed in for the same reason.
 */

/** Firing slots in the illustration, one per green wire. */
export const FIRING_SLOTS = 3;
/** Held slots in the illustration, one per dashed wire. */
export const HELD_SLOTS = 2;
/** Framework slots on the illustration's left. */
export const FRAMEWORK_SLOTS = 2;

/** One turn of the illustration. Tools are catalog slugs. */
export interface Stack<F extends string, C extends string> {
  readonly granted: C;
  readonly frameworks: readonly F[];
  readonly fires: readonly string[];
  readonly held: readonly string[];
}

/** Everything a turn can pick from: the frameworks, and the tool slugs under each category. */
export interface StackPools<F extends string, C extends string> {
  readonly frameworks: readonly F[];
  readonly byCategory: Readonly<Partial<Record<C, readonly string[]>>>;
}

/** The categories that have enough tools to fill every firing slot, in pool order. */
export function grantableCategories<C extends string>(
  byCategory: Readonly<Partial<Record<C, readonly string[]>>>,
): C[] {
  return (Object.keys(byCategory) as C[]).filter(
    (category) => (byCategory[category]?.length ?? 0) >= FIRING_SLOTS,
  );
}

/**
 * `count` distinct items from `pool`. When `avoid` holds the same set, one item is swapped for
 * one outside it, so the turn always changes what the reader sees.
 */
function pickDistinct<T>(
  pool: readonly T[],
  count: number,
  random: () => number,
  avoid: readonly T[],
): T[] {
  const rest = [...pool];
  const picked: T[] = [];
  for (let i = 0; i < count; i++) {
    picked.push(...rest.splice(Math.floor(random() * rest.length), 1));
  }
  const unchanged = picked.length === avoid.length && picked.every((item) => avoid.includes(item));
  if (unchanged && rest.length > 0) {
    picked[Math.floor(random() * picked.length)] = rest[Math.floor(random() * rest.length)] as T;
  }
  return picked;
}

/**
 * The next turn after `previous`. The granted category moves on whenever another one can be
 * granted, and each group shows a different set from the turn before. If the pools cannot
 * fill the slots, `previous` comes back unchanged rather than a half-empty illustration.
 */
export function pickStack<F extends string, C extends string>(
  pools: StackPools<F, C>,
  previous: Stack<F, C>,
  random: () => number = Math.random,
): Stack<F, C> {
  const grantable = grantableCategories(pools.byCategory);
  const choices =
    grantable.length > 1 ? grantable.filter((c) => c !== previous.granted) : grantable;
  const granted = choices[Math.floor(random() * choices.length)];
  if (granted === undefined) return previous;

  const heldPool = (Object.keys(pools.byCategory) as C[])
    .filter((category) => category !== granted)
    .flatMap((category) => pools.byCategory[category] ?? []);
  if (heldPool.length < HELD_SLOTS || pools.frameworks.length < FRAMEWORK_SLOTS) return previous;

  return {
    granted,
    frameworks: pickDistinct(pools.frameworks, FRAMEWORK_SLOTS, random, previous.frameworks),
    fires: pickDistinct(pools.byCategory[granted] ?? [], FIRING_SLOTS, random, previous.fires),
    held: pickDistinct(heldPool, HELD_SLOTS, random, previous.held),
  };
}
