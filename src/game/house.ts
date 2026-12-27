import { addSprite } from '../pixelart/renderer';
import { PALETTE, SPRITES, type Palette } from '../pixelart/sprites';

/**
 * House customisation: preset walls, floors and rugs, mix-and-matched.
 * Five per slot (the default plus four recolours), all free from the very
 * start — decorating the house is never gated behind bond. Variants are
 * palette recolours of the base tiles — no extra art to keep in sync.
 */

export type HouseSlot = 'wall' | 'floor' | 'rug';

export interface HousePreset {
  id: string;
  slot: HouseSlot;
  label: string;
  /** Bond level required. */
  level: number;
  /** Representative colour for the swatch button. */
  swatch: string;
  /** Palette overrides applied on top of the base palette. */
  palette: Partial<Palette>;
}

export const HOUSE_PRESETS: HousePreset[] = [
  // --- walls: all free from the start ---
  { id: 'peach', slot: 'wall', label: 'Peach', level: 1, swatch: '#fde8d7', palette: { w: '#fde8d7', d: '#f3d2ba' } },
  { id: 'mint', slot: 'wall', label: 'Mint', level: 1, swatch: '#e3f2e6', palette: { w: '#e3f2e6', d: '#c9e7d2' } },
  { id: 'lavender', slot: 'wall', label: 'Lavender', level: 1, swatch: '#ece5f6', palette: { w: '#ece5f6', d: '#d8caec' } },
  { id: 'rose', slot: 'wall', label: 'Rose', level: 1, swatch: '#fde4ea', palette: { w: '#fde4ea', d: '#f5c9d6' } },
  { id: 'sky', slot: 'wall', label: 'Sky', level: 1, swatch: '#e2f0f9', palette: { w: '#e2f0f9', d: '#c6e0f0' } },
  // --- floors ---
  { id: 'oak', slot: 'floor', label: 'Oak', level: 1, swatch: '#dda46b', palette: { L: '#dda46b', S: '#b98049', h: '#e8b57e' } },
  { id: 'pine', slot: 'floor', label: 'Pine', level: 1, swatch: '#eac491', palette: { L: '#eac491', S: '#c79c66', h: '#f4d8ab' } },
  { id: 'cherry', slot: 'floor', label: 'Cherry', level: 1, swatch: '#cd8f6d', palette: { L: '#cd8f6d', S: '#a2603f', h: '#e2a988' } },
  { id: 'slate', slot: 'floor', label: 'Slate', level: 1, swatch: '#aaa49b', palette: { L: '#aaa49b', S: '#837d73', h: '#c5bfb5' } },
  { id: 'cocoa', slot: 'floor', label: 'Cocoa', level: 1, swatch: '#96603a', palette: { L: '#96603a', S: '#6f4527', h: '#b07c50' } },
  // --- rugs: the rim tone also stamps the paw, so it stays a shade or two
  // deeper than the body in every palette ---
  { id: 'blush', slot: 'rug', label: 'Blush', level: 1, swatch: '#f29ab2', palette: { R: '#d97f9b', P: '#f29ab2' } },
  { id: 'sage', slot: 'rug', label: 'Sage', level: 1, swatch: '#bcd8b6', palette: { R: '#86a87e', P: '#bcd8b6' } },
  { id: 'frost', slot: 'rug', label: 'Frost', level: 1, swatch: '#bcd9ef', palette: { R: '#7fa9cc', P: '#bcd9ef' } },
  { id: 'butter', slot: 'rug', label: 'Butter', level: 1, swatch: '#f2dfa8', palette: { R: '#d4ac52', P: '#f2dfa8' } },
  { id: 'grape', slot: 'rug', label: 'Grape', level: 1, swatch: '#d3bcea', palette: { R: '#9c7cc4', P: '#d3bcea' } },
];

export const DEFAULT_HOUSE = { wall: 'peach', floor: 'oak', rug: 'blush' };

export function houseTexture(slot: HouseSlot, id: string): string {
  return `house_${slot}_${id}`;
}

export function presetsForSlot(slot: HouseSlot): HousePreset[] {
  return HOUSE_PRESETS.filter((p) => p.slot === slot);
}

export function presetById(slot: HouseSlot, id: string): HousePreset | undefined {
  return HOUSE_PRESETS.find((p) => p.slot === slot && p.id === id);
}

let ready = false;

/** Register every wall/floor/rug variant texture (idempotent, global). */
export function ensureHouseTextures(scene: Phaser.Scene): void {
  if (ready && scene.textures.exists('house_wall_mint')) return;
  const grids = { wall: SPRITES.wall, floor: SPRITES.floor, rug: SPRITES.rug };
  for (const p of HOUSE_PRESETS) {
    addSprite(scene, houseTexture(p.slot, p.id), grids[p.slot], { ...PALETTE, ...p.palette } as Palette);
  }
  ready = true;
}