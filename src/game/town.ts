import { addSprite } from '../pixelart/renderer';
import { PALETTE, SPRITES, type Palette } from '../pixelart/sprites';

/**
 * The v4 downtown high street: shop fronts, awnings and street furniture.
 * The facade grid is drawn once and recoloured per shop (the house-presets
 * trick), so every storefront shares one silhouette and carries its own
 * colours. The awning stripes follow the same recolour language: a mid
 * colour per shop with white between.
 */

export interface TownShop {
  id: string;
  /** Sign text on the facade panel. */
  label: string;
  /** Centre x of the storefront on the 480-wide street. */
  x: number;
  /** Sign text colour. */
  sign: string;
  /** Facade palette override on top of the base PALETTE. */
  palette: Partial<Palette>;
  /** Awning palette override (F mid stripe, x shade). */
  awning: Partial<Palette>;
}

export const TOWN_SHOPS: TownShop[] = [
  {
    id: 'jumpers',
    label: 'Jolly Jumpers',
    x: 60,
    sign: '#7a5c49',
    palette: {},
    awning: { F: '#e05c5c', x: '#a83e3e' },
  },
  {
    id: 'collars',
    label: 'Crazy Collars',
    x: 180,
    sign: '#7a5c49',
    palette: { w: '#e3f2e6', d: '#c9e7d2' },
    awning: { F: '#5b8fd6', x: '#3f6ba8' },
  },
  {
    id: 'hats',
    label: 'Haughty Hats',
    x: 300,
    sign: '#7a5c49',
    palette: { w: '#f9edc8', d: '#e3cd96' },
    awning: { F: '#f0b429', x: '#c1841c' },
  },
  {
    id: 'pupcakes',
    label: 'Pupcakes',
    x: 420,
    sign: '#b05a6a',
    palette: { w: '#fbe7ee', d: '#eabfce' },
    awning: { F: '#d97a94', x: '#b05a6a' },
  },
];

export function townShopTexture(id: string): string {
  return `town_shop_${id}`;
}

export function townAwningTexture(id: string): string {
  return `town_awning_${id}`;
}

export function townDoorTexture(id: string): string {
  return `town_door_${id}`;
}

export function townDoorOpenTexture(id: string): string {
  return `town_door_open_${id}`;
}

export function townDoorBigTexture(id: string): string {
  return `town_door_big_${id}`;
}

export function townDoorBigOpenTexture(id: string): string {
  return `town_door_big_open_${id}`;
}

export function townWindowTexture(id: string): string {
  return `town_window_${id}`;
}

export function townWallTexture(id: string): string {
  return `town_wall_${id}`;
}

export function townRugTexture(id: string): string {
  return `town_rug_${id}`;
}

let ready = false;

/** Register every high-street texture (idempotent, global). */
export function ensureTownTextures(scene: Phaser.Scene): void {
  if (ready && scene.textures.exists(townShopTexture('pupcakes'))) return;
  for (const shop of TOWN_SHOPS) {
    addSprite(scene, townShopTexture(shop.id), SPRITES.town_shop, {
      ...PALETTE,
      ...shop.palette,
    } as Palette);
    addSprite(scene, townAwningTexture(shop.id), SPRITES.town_awning, {
      ...PALETTE,
      ...shop.awning,
    } as Palette);
    // the door and window wear the same recolour as the facade, so stepping
    // inside shows the shop's own colours on its own joinery
    addSprite(scene, townDoorTexture(shop.id), SPRITES.town_shop_door, {
      ...PALETTE,
      ...shop.palette,
    } as Palette);
    // the street's open-door overlay looks into the shop: the gap shows the
    // shop's own walls (w recolours per shop) over its floor, so the grass
    // characters (g/G) are recoloured to the floor tiles
    addSprite(scene, townDoorOpenTexture(shop.id), SPRITES.town_shop_door_open, {
      ...PALETTE,
      ...shop.palette,
      g: PALETTE.L,
      G: PALETTE.S,
    } as Palette);
    // the interior door is the big version (the house door's width), so the
    // dog fits through it. Closed, it wears the facade's recolour; ajar, the
    // gap looks out onto the high street, so the grass (g/G) becomes the
    // pavement instead.
    addSprite(scene, townDoorBigTexture(shop.id), SPRITES.town_shop_door_big, {
      ...PALETTE,
      ...shop.palette,
    } as Palette);
    addSprite(scene, townDoorBigOpenTexture(shop.id), SPRITES.town_shop_door_big_open, {
      ...PALETTE,
      ...shop.palette,
      g: PALETTE.p,
      G: PALETTE.n,
    } as Palette);
    addSprite(scene, townWindowTexture(shop.id), SPRITES.town_window, {
      ...PALETTE,
      ...shop.palette,
    } as Palette);
    // the interior wall is the house's panelling tile in the shop's own wall
    // colours, and the rug wears the awning's stripe colours, so the room
    // reads as the same shop seen from inside
    addSprite(scene, townWallTexture(shop.id), SPRITES.wall, {
      ...PALETTE,
      ...shop.palette,
    } as Palette);
    addSprite(scene, townRugTexture(shop.id), SPRITES.rug, {
      ...PALETTE,
      R: shop.awning.x,
      P: shop.awning.F,
    } as Palette);
  }
  // street furniture and the world-map art wear the base palette; the
  // recolour language lives in the shop fronts above
  for (const key of [
    'town_pavement',
    'town_lamp',
    'town_planter',
    'town_bench',
    'town_board',
    'town_road',
    'town_stop',
    'map_home',
    'map_park',
  ]) {
    addSprite(scene, key, SPRITES[key], PALETTE);
  }
  ready = true;
}
