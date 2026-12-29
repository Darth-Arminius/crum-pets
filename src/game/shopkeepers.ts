import type { Slot } from './wardrobe';

/**
 * The high street's shopkeepers: one named dog per shop (Pupcakes runs
 * itself), each a pack breed with their own pieces to wear. The roster is
 * pure data: the shop interior turns an entry into a rig, a name tag and a
 * little personality tick, so adding a shopkeeper is a row here and nothing
 * else.
 */
export interface Shopkeeper {
  /** Ultimate-pack dog id, e.g. 'collie-2'. The art faces left already. */
  dog: string;
  /** The name on the tag overhead. */
  name: string;
  /** Who they are, in one breath (for future dialogue and quirks). */
  note: string;
  /** Their pieces, by slot; anything absent stays bare. */
  outfit: Partial<Record<Slot, string>>;
  /**
   * Their personality tick, run on a randomised loop while the scene lives:
   * 'wag' shakes with joy now and then, 'hop' pops up with each new idea,
   * and anything else (Sir Reginald) simply stands regal and still.
   */
  tick?: 'wag' | 'hop';
}

export const SHOPKEEPERS: Record<string, Shopkeeper> = {
  jumpers: {
    dog: 'collie-2',
    name: 'Holly',
    note: 'A fun-loving gal who exudes joy.',
    outfit: { jumper: 'acc_jumper_rainbow' },
    tick: 'wag',
  },
  collars: {
    dog: 'corgi-1',
    name: 'Georgie',
    note: 'A funky business type, always coming up with new products.',
    outfit: { collar: 'acc_bowtie_polka' },
    tick: 'hop',
  },
  hats: {
    dog: 'beagle-1',
    name: 'Sir Reginald Deagle',
    note: 'A serious, regal gentleman who owns a fine establishment.',
    outfit: { hat: 'acc_top_hat' },
  },
};

/** The shopkeeper of a shop, if it has one (Pupcakes keeps its floor open). */
export function shopkeeperFor(shopId: string): Shopkeeper | undefined {
  return SHOPKEEPERS[shopId];
}