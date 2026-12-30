import * as Phaser from 'phaser';
import { COATS, PALETTE, SPRITES } from '../pixelart/sprites';
import { addSprite, outlineGrid } from '../pixelart/renderer';
import {
  itemById,
  ensureWardrobeTextures,
  textureFor,
  type WardrobeItem,
} from './wardrobe';
import { outfitPlacement } from './outfit';
import { sfx } from './audio';
import { DOG_BODIES, DOG_FRAME, DOG_ORIGIN_Y } from '../v3/dogpack';
import { fxBurst, packFxAnimKey } from '../v3/packfx';
import {
  MAX_LEVEL,
  NEED_META,
  NEED_ORDER,
  bondProgress,
  eatTreat,
  writeSave,
  type NeedKey,
  type Needs,
  type Outfit,
  type SaveData,
} from './state';

/** The game's logical world size. Every scene is authored against this. */
export const VIEW_W = 480;
export const VIEW_H = 320;

/**
 * The game runs in Phaser's RESIZE scale mode: the canvas backing store is
 * always the window's native pixel size, and a fitted camera maps the
 * 480x320 world into it. UI text is rasterized at a resolution matched to
 * the camera zoom, so it stays crisp on any screen instead of being a
 * blurry (or blocky) stretched 480x320 pixel.
 */
let uiRes = 3;
const uiTexts = new Set<Phaser.GameObjects.Text>();

/** scene.add.text with high-resolution, zoom-matched rasterization. */
export function uiText(
  scene: Phaser.Scene,
  x: number,
  y: number,
  str: string,
  style: Phaser.Types.GameObjects.Text.TextStyle,
): Phaser.GameObjects.Text {
  const t = scene.add.text(x, y, str, { resolution: uiRes, ...style });
  uiTexts.add(t);
  t.once(Phaser.GameObjects.Events.DESTROY, () => uiTexts.delete(t));
  return t;
}

/** Re-rasterize every UI text at a new resolution (called on scale changes). */
export function setUiResolution(res: number): void {
  if (res === uiRes) return;
  uiRes = res;
  for (const t of uiTexts) t.setResolution(res);
}

/** One coloured slice of a rich text line. */
export interface RichPart {
  text: string;
  color: string;
  bold?: boolean;
}

/**
 * Multi-colour inline text, wrapped and centred on x. Phaser Text has no
 * inline colour spans, so when a line needs the pet's name highlighted in
 * its own colour we split it into coloured parts and lay the words out by
 * hand. Returns a container whose top edge sits at y; its height is the
 * wrapped block height, so callers can size boxes around it.
 */
export function uiTextRich(
  scene: Phaser.Scene,
  x: number,
  y: number,
  parts: RichPart[],
  opts: {
    fontSize: string;
    wrapWidth: number;
    lineSpacing?: number;
    align?: 'center' | 'left';
  },
): Phaser.GameObjects.Container {
  const size = parseFloat(opts.fontSize);
  const lineH = size * 1.3 + (opts.lineSpacing ?? 0);

  // measure word widths with a scratch text in the same style
  const probe = scene.add.text(0, 0, '', {
    resolution: uiRes,
    fontFamily: 'monospace',
    fontSize: opts.fontSize,
  });
  const spaceW = probe.setText(' ').width;
  type Tok = { word: string; w: number; part: RichPart };
  const toks: Tok[] = [];
  for (const part of parts) {
    for (const word of part.text.split(/\s+/).filter(Boolean)) {
      toks.push({ word, w: probe.setText(word).width, part });
    }
  }
  probe.destroy();

  // greedy word wrap
  const lines: Tok[][] = [[]];
  let lineWidth = 0;
  for (const tok of toks) {
    const cur = lines[lines.length - 1];
    const add = cur.length ? spaceW + tok.w : tok.w;
    if (cur.length && lineWidth + add > opts.wrapWidth) {
      lines.push([tok]);
      lineWidth = tok.w;
    } else {
      cur.push(tok);
      lineWidth += add;
    }
  }

  const cont = scene.add.container(x, y);
  let cy = 0;
  for (const line of lines) {
    const total = line.reduce((s, t, i) => s + t.w + (i ? spaceW : 0), 0);
    let cx = opts.align === 'left' ? 0 : -total / 2;
    for (const tok of line) {
      const t = uiText(scene, cx + tok.w / 2, cy + lineH / 2, tok.word, {
        fontFamily: 'monospace',
        fontSize: opts.fontSize,
        color: tok.part.color,
        fontStyle: tok.part.bold ? 'bold' : undefined,
      }).setOrigin(0.5);
      cont.add(t);
      cx += tok.w + spaceW;
    }
    cy += lineH;
  }
  cont.setSize(opts.wrapWidth, cy);
  return cont;
}

/**
 * Fit the 480x320 world into the canvas (RESIZE mode), letterboxed and
 * centered, and match UI text resolution to the resulting zoom.
 * Call from every scene's create() and on scale resize.
 */
export function fitCamera(scene: Phaser.Scene): void {
  const gs = scene.scale.gameSize;
  const z = Math.max(0.01, Math.min(gs.width / VIEW_W, gs.height / VIEW_H));
  setUiResolution(Math.min(8, Math.max(1, Math.ceil(z))));
  const cam = scene.cameras.main;
  // Clip rendering to the world rect: on wide screens the letterbox bars
  // (page purple) must never show game content — e.g. the transition dog
  // trotting on/off world. Viewport is in canvas pixels, hence the maths.
  const vw = VIEW_W * z;
  const vh = VIEW_H * z;
  cam.setViewport((gs.width - vw) / 2, (gs.height - vh) / 2, vw, vh);
  cam.setZoom(z);
  cam.centerOn(VIEW_W / 2, VIEW_H / 2);
}

/**
 * The room's furniture wears the same near-black sticker outline as the dog
 * and the clothes, so everything in the scene shares one drawing style. The
 * window and the framed heart are left out: both grids carry their own
 * hand-drawn borders, and the heart's mat must stay solid cream.
 */
const OUTLINED_FURNITURE = new Set([
  'bed',
  'bowl_food',
  'bowl_food_empty',
  'bowl_water',
  'bowl_water_empty',
  'chest',
  'chest_open',
  'fern',
  'shop_collar_stand',
  'shop_cupcake_case',
  'shop_hat_stand',
  'shop_jumper_rack',
  'shop_shelf',
  'shop_table',
  'town_counter',
  'town_counter_long',
]);

/** Register every base sprite texture (idempotent, global texture manager). */
export function ensureAllTextures(scene: Phaser.Scene): void {
  for (const [key, grid] of Object.entries(SPRITES)) {
    // The side-on (_pk) pieces are registered by ensureWardrobeTextures with
    // the dog's outline and per-item palette. Skip them here so this raw pass
    // does not win the idempotence race and flatten the outline away.
    if (key.endsWith('_pk')) continue;
    const art = OUTLINED_FURNITURE.has(key) ? outlineGrid(grid) : grid;
    addSprite(scene, key, art, PALETTE);
  }
  // dimmed copy of the heart for empty bond pips
  addSprite(scene, 'heart_empty', SPRITES.heart, { ...PALETTE, P: '#e3d9cf', H: '#f2ece6', C: '#c9bcae' });
  // golden heart: the social need and the park's Friends button
  addSprite(scene, 'heart_yellow', SPRITES.heart, { ...PALETTE, P: '#f0b429', H: '#ffe9a8', C: '#c98d1b' });
}

/** The player's dachshund in the chosen coat, with its sticker outline. */
export function ensurePetTexture(scene: Phaser.Scene, coat: string): string {
  const key = `dach_${coat}`;
  if (!scene.textures.exists(key)) {
    addSprite(scene, key, outlineGrid(SPRITES.dach_idle), { ...PALETTE, ...COATS[coat] });
  }
  return key;
}

/** Eyes-closed variant for naps and cuddles, same coat + outline. */
export function ensurePetSleepTexture(scene: Phaser.Scene, coat: string): string {
  const key = `dach_sleep_${coat}`;
  if (!scene.textures.exists(key)) {
    addSprite(scene, key, outlineGrid(SPRITES.dach_sleep), { ...PALETTE, ...COATS[coat] });
  }
  return key;
}

/**
 * Mute/unmute toggle: a pixel speaker icon, never an emoji. Windows emoji
 * glyphs overflow the text canvas and sit outside their own hit-area at high
 * uiRes, which is why clicks on the old emoji speaker button could miss. The
 * padded hit-area below is bigger than the icon itself, so it's easy to hit
 * on touch screens too.
 */
export class MuteToggle {
  private readonly img: Phaser.GameObjects.Image;

  constructor(scene: Phaser.Scene, x: number, y: number, scale = 1) {
    this.img = scene.add
      .image(x, y, sfx.muted ? 'icon_sound_off' : 'icon_sound_on')
      .setScale(scale)
      .setOrigin(1, 0.5)
      .setDepth(40);
    this.img.setInteractive({
      // frame-local rect with padding around the 16x16 icon; it scales with
      // the image, so touch screens get a proportionally bigger target
      hitArea: new Phaser.Geom.Rectangle(-12, -12, 40, 40),
      hitAreaCallback: Phaser.Geom.Rectangle.Contains,
      useHandCursor: true,
    });
    this.img.on('pointerover', () => this.img.setAlpha(0.7));
    this.img.on('pointerout', () => this.img.setAlpha(1));
    this.img.on('pointerdown', () => {
      sfx.setMuted(!sfx.muted);
      this.img.setTexture(sfx.muted ? 'icon_sound_off' : 'icon_sound_on');
      if (!sfx.muted) sfx.click();
    });
  }
}

const BAR_W = 52;
const BAR_H = 7;
const SLOT_W = 74;

/** Small pixel icon per need, used by the bars and the reminder bubble. */
export const NEED_ICONS: Record<NeedKey, string> = {
  hunger: 'icon_feed',
  thirst: 'icon_water',
  sleep: 'icon_sleep',
  play: 'ball',
  social: 'heart_yellow',
  love: 'heart',
};

/** The six need bars, top of the screen. Shared by home and park. */
export class NeedBars extends Phaser.GameObjects.Container {
  private fills: Partial<Record<NeedKey, Phaser.GameObjects.Rectangle>> = {};

  constructor(scene: Phaser.Scene, x: number, y: number) {
    super(scene, x, y);
    NEED_ORDER.forEach((k, i) => {
      const meta = NEED_META[k];
      const bx = i * SLOT_W;
      // the heart grids carry a few blank rows under the tip, so they sit a
      // pixel lower than the other icons to line up with the bar's centre
      const iconY =
        NEED_ICONS[k] === 'heart' || NEED_ICONS[k] === 'heart_yellow' ? 5 : 4;
      const icon = scene.add
        .image(bx + 6, iconY, NEED_ICONS[k])
        .setOrigin(0.5)
        // every need icon is a 16x16 grid now, halved to keep the old
        // 8x8-at-2x footprint
        .setScale(0.5);
      const bg = scene.add
        .rectangle(bx + 15, 1, BAR_W, BAR_H, 0x000000, 0.18)
        .setOrigin(0, 0)
        .setStrokeStyle(1, 0x7a5c49, 0.5);
      const fill = scene.add
        .rectangle(bx + 16, 2, BAR_W - 2, BAR_H - 2, meta.color)
        .setOrigin(0, 0);
      this.fills[k] = fill;
      this.add([icon, bg, fill]);
    });
    scene.add.existing(this);
    this.setDepth(40);
  }

  update(needs: Needs): void {
    for (const k of NEED_ORDER) {
      const fill = this.fills[k];
      if (fill) fill.width = Math.max(0, ((BAR_W - 2) * needs[k]) / 100);
    }
  }
}

/**
 * The Crumpcoin purse: the coin itself, and the amount owned just to its
 * right. It tucks in under the need-bar row, in the same little-pixel
 * family: the 16x16 coin rides at the need icons' halved scale.
 */
export class CoinsHud extends Phaser.GameObjects.Container {
  private text: Phaser.GameObjects.Text;

  constructor(scene: Phaser.Scene, x: number, y: number, textColor: string) {
    super(scene, x, y);
    const coin = scene.add.image(6, 4, 'icon_coin').setScale(0.5).setOrigin(0.5);
    this.text = uiText(scene, 12, 4, '0', {
      fontFamily: 'monospace',
      fontSize: '9px',
      color: textColor,
      fontStyle: 'bold',
    }).setOrigin(0, 0.5);
    this.add([coin, this.text]);
    scene.add.existing(this);
    this.setDepth(40);
  }

  update(coins: number): void {
    this.text.setText(String(Math.max(0, Math.floor(coins))));
  }
}

export type ButtonIcon = string | { texture: string; scale: number };

/**
 * The bond meter: ten little hearts, and full hearts equal the bond level
 * exactly. The next heart fills from the bottom as XP accumulates toward
 * that level, so ten full hearts land precisely at Bond level 10.
 */
export class BondHearts extends Phaser.GameObjects.Container {
  private fills: Phaser.GameObjects.Image[] = [];
  private lastLevel = -1;
  private onLevelUp?: (level: number) => void;

  constructor(
    scene: Phaser.Scene,
    x: number,
    y: number,
    onLevelUp?: (level: number) => void,
  ) {
    super(scene, x, y);
    this.onLevelUp = onLevelUp;
    for (let i = 0; i < MAX_LEVEL; i++) {
      const bx = (i - (MAX_LEVEL - 1) / 2) * 14;
      // the 16x16 heart wears 0.75 to keep the old 8x6-at-1.5 footprint
      const base = scene.add.image(bx, 0, 'heart_empty').setScale(0.75).setOrigin(0.5);
      const fill = scene.add.image(bx, 0, 'heart').setScale(0.75).setOrigin(0.5).setVisible(false);
      this.fills.push(fill);
      this.add([base, fill]);
    }
    scene.add.existing(this);
    this.setDepth(40);
  }

  update(xp: number): void {
    const bp = bondProgress(xp);
    this.fills.forEach((fill, i) => {
      const lvl = i + 1;
      if (lvl <= bp.level) {
        fill.setVisible(true).setCrop(0, 0, 16, 16);
      } else if (lvl === bp.level + 1 && bp.frac > 0) {
        const h = Math.max(1, Math.round(16 * bp.frac));
        fill.setVisible(true).setCrop(0, 16 - h, 16, h);
      } else {
        fill.setVisible(false);
      }
    });
    // a bond level landed? let the scene celebrate it
    if (this.lastLevel >= 0 && bp.level > this.lastLevel) {
      this.onLevelUp?.(bp.level);
    }
    this.lastLevel = bp.level;
  }
}

/**
 * A chunky rounded action button: icon + tiny label side by side, in the
 * same pill as the adoption scene's Adopt button: cream fill, 2px ink
 * border, rounded corners, and a soft butter-yellow hover.
 */
export function makeButton(
  scene: Phaser.Scene,
  x: number,
  y: number,
  w: number,
  h: number,
  icon: ButtonIcon,
  label: string,
  onClick: () => void,
): Phaser.GameObjects.Container {
  const bg = scene.add.graphics();
  const draw = (fill: number): void => {
    bg.clear();
    bg.fillStyle(fill, 1);
    bg.fillRoundedRect(-w / 2, -h / 2, w, h, 8);
    bg.lineStyle(2, 0x7a5c49, 1);
    bg.strokeRoundedRect(-w / 2, -h / 2, w, h, 8);
  };
  draw(0xfffaf2);
  // icon and label sit side by side, centred as a pair like the Adopt pill
  let iconObj: Phaser.GameObjects.Text | Phaser.GameObjects.Image;
  let iconW: number;
  if (typeof icon === 'string') {
    const t = uiText(scene, 0, 0, icon, { fontSize: '12px' }).setOrigin(0.5);
    iconObj = t;
    iconW = t.width;
  } else {
    const img = scene.add.image(0, 0, icon.texture).setScale(icon.scale);
    iconObj = img;
    iconW = img.displayWidth;
  }
  const lb = uiText(scene, 0, 0, label, {
    fontFamily: 'monospace',
    fontSize: '10px',
    color: '#7a5c49',
  }).setOrigin(0.5);
  const gap = 5;
  const left = -(iconW + gap + lb.width) / 2;
  iconObj.setPosition(left + iconW / 2, 0);
  lb.setPosition(left + iconW + gap + lb.width / 2, 0);
  const c = scene.add.container(x, y, [bg, iconObj, lb]);
  c.setSize(w, h);
  c.setInteractive({ useHandCursor: true });
  // note: no hit-area nudge here. Phaser already centres a container's
  // default hit area, because pointWithinHitArea adds the container's
  // displayOrigin (half its width/height) to the pointer before testing
  c.setDepth(40);
  c.on('pointerover', () => draw(0xfff0d4));
  c.on('pointerout', () => draw(0xfffaf2));
  c.on('pointerdown', () => onClick());
  return c;
}

/**
 * The treat moment, shared by home and park: the biscuit pops up to the
 * muzzle, takes a couple of happy nibbles and crumbles away, and the
 * little bonus bond XP lands with the counter reset (inside eatTreat).
 * Callers gate the button, so this only ever runs when a treat is earned.
 */
export async function giveTreat(
  scene: Phaser.Scene,
  pet: PetController,
  save: SaveData,
): Promise<void> {
  eatTreat(save);
  writeSave(save);
  // the muzzle sits ahead of the frame centre on the pack rigs and high on
  // the hand-made one; same maths as the fetch ball carry
  let tx: number;
  let ty: number;
  if (pet.isAnimated) {
    const s = pet.img.scaleX;
    const dir = pet.img.flipX ? 1 : -1;
    tx = pet.img.x + dir * 17 * s;
    ty = pet.y - 20 * s;
  } else {
    const k = pet.img.scaleX / 4;
    tx = pet.img.x + 2 * k;
    ty = pet.y - 50 * k;
  }
  const treat = scene.add.image(tx, ty, 'icon_treat').setScale(1.5).setDepth(9);
  // two quick nibbles: the biscuit rocks in the jaws, then goes
  for (let i = 0; i < 2; i++) {
    sfx.eat();
    await new Promise<void>((resolve) => {
      scene.tweens.add({
        targets: treat,
        angle: i === 0 ? -14 : 14,
        duration: 130,
        yoyo: true,
        ease: 'Quad.easeOut',
        onComplete: () => resolve(),
      });
    });
  }
  pet.happy();
  // bond-colour hearts: the treat is a bond bonus
  pet.hearts(2, 'heart_yellow');
  scene.tweens.add({
    targets: treat,
    scaleX: 0.4,
    scaleY: 0.4,
    alpha: 0,
    y: ty + 8,
    duration: 260,
    ease: 'Quad.easeIn',
    onComplete: () => treat.destroy(),
  });
}

/**
 * Crumpet himself: idle bobbing, happy squashes, hearts, sparkles and
 * gentle walking between spots. Scale and position tweens use fixed base
 * values so spam-clicking can never compound into a giant dog.
 */
/** How much slower the everyday stroll is compared with the brisk pace. */
const STROLL_FACTOR = 1.5;

/**
 * How fast a spinning piece turns, in degrees per millisecond: one whole
 * revolution every 1.8 seconds, a steady clownish pace.
 */
const SPIN_DEG_PER_MS = 0.2;

export interface PetRigOpts {
  /** Animated Ultimate-pack rig: sprite + motions instead of one static grid. */
  animated?: boolean;
  /** Breed dir for the animated rig (drives anim keys and body maths). */
  breed?: string;
  /**
   * Extra lift on the clothes' baked-bob correction, as a multiplier. The
   * dog himself keeps his own bob whatever the scene; this only keeps the
   * overlays reading as a bob where the dog is drawn small (the high street
   * halves him against the facades, which halves the bob too).
   */
  outfitBobK?: number;
}

export class PetController {
  readonly img: Phaser.GameObjects.Image;
  private readonly scene: Phaser.Scene;
  private readonly baseScale: number;
  private readonly homeY: number;
  private shadow: Phaser.GameObjects.Ellipse;
  private baseX: number;
  private baseY: number;
  private readonly animated: boolean;
  private readonly breed: string;
  /** Multiplier on the clothes' baked-bob lift, see PetRigOpts. */
  private readonly outfitBobK: number;
  private lastX: number;
  private hopping = false;
  private walking = false;
  /** Facing override for the current walk (0 = follow movement). */
  private faceHint = 0;
  private eating = 0; // 0 = not eating, otherwise -1 (left) / 1 (right) lean
  private wiggling = false; // happy head-bounce during cuddles
  /** Current pack motion, for pose-aware clothing anchors. */
  private motion = 'idle';
  private lastDust = 0;
  /** Wardrobe overlays (hat/jumper/collar), re-anchored every frame. */
  private outfit: Outfit = { hat: null, jumper: null, collar: null };
  private outfitImgs: Partial<Record<'hat' | 'jumper' | 'collar', Phaser.GameObjects.Image>> = {};

  constructor(
    scene: Phaser.Scene,
    x: number,
    y: number,
    textureKey: string,
    scale = 4,
    opts: PetRigOpts = {},
  ) {
    this.scene = scene;
    this.baseX = x;
    this.baseY = y;
    this.homeY = y;
    this.baseScale = scale;
    this.lastX = x;
    this.animated = !!opts.animated;
    this.breed = opts.breed ?? '';
    this.outfitBobK = opts.outfitBobK ?? 1;
    if (this.animated) {
      // The pack art faces left with its feet on row 50 of a 56px frame, so
      // the origin moves up off the bottom edge; the shadow is sized from
      // the measured body box so it stays as wide as the old 34px dog.
      const body = DOG_BODIES[this.breed];
      this.shadow = scene.add
        .ellipse(x, y + 2, ((30 / 34) * body.w * scale), 11, 0x000000, 0.12)
        .setDepth(4);
      this.img = scene.add
        .sprite(x, y, textureKey)
        .setOrigin(0.5, DOG_ORIGIN_Y)
        .setScale(scale)
        .setDepth(5);
      (this.img as Phaser.GameObjects.Sprite).play(textureKey, true);
    } else {
      this.shadow = scene.add.ellipse(x, y + 2, 30 * scale, 11, 0x000000, 0.12).setDepth(4);
      this.img = scene.add.image(x, y, textureKey).setOrigin(0.5, 1).setScale(scale).setDepth(5);
    }
  }

  /** True when this pet is an animated Ultimate-pack sprite. */
  get isAnimated(): boolean {
    return this.animated;
  }

  /**
   * Make him clickable with a hit box that hugs the body. The 56px pack
   * frame is mostly transparent margin, so a full-frame hit box steals
   * clicks meant for whatever rests nearby, the fetch ball in particular.
   */
  setBodyInteractive(): void {
    if (!this.animated) {
      this.img.setInteractive({ useHandCursor: true });
      return;
    }
    // hit areas are frame-local: the 56x56 frame runs 0..56 both ways, his
    // feet sit on row 50 and the measured body box is centred on it, so
    // the body spans (56-w)/2..(56+w)/2 across and 50-h..50 down. A few
    // pixels of slack keep him easy to boop.
    const body = DOG_BODIES[this.breed];
    const pad = 4;
    this.img.setInteractive({
      useHandCursor: true,
      hitArea: new Phaser.Geom.Rectangle(
        (DOG_FRAME - body.w) / 2 - pad,
        50 - body.h - pad,
        body.w + pad * 2,
        body.h + pad * 2,
      ),
      hitAreaCallback: Phaser.Geom.Rectangle.Contains,
    });
  }

  /** Switch motion (animated rigs only); one-shots replay from frame 0. */
  setMotion(motion: string): void {
    if (!this.animated) return;
    this.motion = motion;
    const key = `dog_${this.breed}_${motion}`;
    const current = (this.img as Phaser.GameObjects.Sprite).anims.currentAnim?.key;
    if (current !== key) (this.img as Phaser.GameObjects.Sprite).play(key, true);
  }

  /** Face a walking direction; the pack art faces left, so right flips it. */
  setFacing(dir: number): void {
    if (!this.animated) return;
    this.img.setFlipX(dir > 0);
  }

  /** Current growth factor, for shared visuals like the cuddle sleeves. */
  growth(): number {
    if (!this.animated) return this.img.scaleX / 4;
    return (this.img.scaleX * DOG_BODIES[this.breed].h) / (23 * 4);
  }

  /** On-screen half width of the body, for anything wrapping around him. */
  halfWidth(): number {
    const w = this.animated ? DOG_BODIES[this.breed].w : 34;
    return (w * this.img.scaleX) / 2;
  }

  get x(): number {
    return this.baseX;
  }

  /** Direct base placement for group choreography (the circle-train). */
  setBase(x: number, y: number): void {
    this.baseX = x;
    this.baseY = y;
  }

  /**
   * Even out his size — e.g. shrinking to a friend's scale before trotting
   * over to say hello. The shadow is baked at baseScale, so it counter-
   * scales to match.
   */
  setScaleUniform(s: number, dur = 450): Promise<void> {
    const k = s / this.baseScale;
    return new Promise((resolve) => {
      this.scene.tweens.add({
        targets: this.img,
        scaleX: s,
        scaleY: s,
        duration: dur,
        ease: 'Sine.easeInOut',
        onComplete: () => resolve(),
      });
      this.scene.tweens.add({
        targets: this.shadow,
        scaleX: k,
        scaleY: k,
        duration: dur,
        ease: 'Sine.easeInOut',
      });
    });
  }

  /** Back to his own grown size after meeting smaller friends. */
  restoreScale(dur = 600): Promise<void> {
    return this.setScaleUniform(this.baseScale, dur);
  }

  get y(): number {
    return this.baseY;
  }

  /**
   * Stroll a little somewhere. Most walks are unhurried: the tween stretches
   * and the walk cycle slows to match, so the little legs never look like
   * they're sliding under a sprinting body. Chase and fetch pass `brisk` to
   * keep the old quick pace.
   */
  walkTo(x: number, y: number, dur = 700, face = 0, brisk = false): Promise<void> {
    this.walking = true;
    // an explicit facing hint beats the movement-derived one: a greeting
    // walk can be almost pure vertical, and dx alone would leave the dog
    // facing whichever way it last drifted
    this.faceHint = face;
    const factor = brisk ? 1 : STROLL_FACTOR;
    if (this.animated) {
      (this.img as Phaser.GameObjects.Sprite).anims.timeScale = 1 / factor;
    }
    return new Promise((resolve) => {
      this.scene.tweens.add({
        targets: this,
        baseX: x,
        baseY: y,
        duration: dur * factor,
        ease: 'Sine.easeInOut',
        onComplete: () => {
          this.walking = false;
          this.faceHint = 0;
          this.img.setAngle(0);
          if (this.animated) {
            (this.img as Phaser.GameObjects.Sprite).anims.timeScale = 1;
          }
          resolve();
        },
      });
    });
  }

  /** Head-down munching/lapping in place; `dir` leans toward the bowl. */
  setEating(dir: number): void {
    this.eating = dir;
  }

  /** Happy side-to-side head bounce (cuddles). */
  setWiggle(on: boolean): void {
    this.wiggling = on;
  }

  /** Equip/unequip wardrobe pieces; overlays follow him everywhere. */
  setOutfit(outfit: Outfit): void {
    this.outfit = { ...outfit };
    ensureWardrobeTextures(this.scene);
    for (const slot of ['hat', 'jumper', 'collar'] as const) {
      const item = itemById(this.outfit[slot]);
      const existing = this.outfitImgs[slot];
      if (!item) {
        existing?.destroy();
        delete this.outfitImgs[slot];
        continue;
      }
      if (existing) {
        existing.setTexture(textureFor(item, this.animated, this.breed, this.motion));
      } else {
        this.outfitImgs[slot] = this.scene.add
          .image(this.baseX, this.baseY, textureFor(item, this.animated, this.breed, this.motion))
          .setOrigin(0.5, 1)
          .setDepth(6);
      }
    }
    this.positionOutfit();
  }

  /**
   * Glue the overlays to the dog's *current* rendered pose (bobbing, walking
   * hops, eating lean, wiggle), not the static base position — otherwise the
   * clothes hover fixed while he moves. Offsets are rotated by his tilt so
   * pieces stay stuck to him when he leans. Explicit depths keep the layering
   * sane (jumper under collar under hat) regardless of equip order.
   */
  private positionOutfit(): void {
    // follow the dog's live pose, squash included (a dozing loaf squashes
    // scaleY, so the hat has to squash with him or it floats off his head);
    // the maths itself lives in game/outfit.ts so the wardrobe preview and
    // the #fit tuning page place pieces identically
    const sx = this.img.scaleX;
    const sy = this.img.scaleY;
    const layer = { jumper: 1, collar: 2, hat: 3 } as const;
    const frameIndex = this.animated
      ? Number((this.img as Phaser.GameObjects.Sprite).frame.name)
      : 0;
    for (const slot of ['hat', 'jumper', 'collar'] as const) {
      const img = this.outfitImgs[slot];
      const item: WardrobeItem | undefined = itemById(this.outfit[slot]);
      if (!img || !item) continue;
      // the pose can change without a re-equip (bedtime swaps to the sleep
      // loaf), so the texture follows the motion every frame
      const key = textureFor(item, this.animated, this.breed, this.motion);
      if (img.texture.key !== key) img.setTexture(key);
      const p = outfitPlacement({
        breed: this.breed,
        item,
        animated: this.animated,
        motion: this.motion,
        frameIndex,
        dogX: this.img.x,
        dogY: this.img.y,
        sx,
        sy,
        angleDeg: this.img.angle,
        flip: this.img.flipX,
        bobK: this.outfitBobK,
      });
      img
        .setScale(p.scaleX, p.scaleY)
        .setVisible(p.visible)
        .setFlipX(this.img.flipX);
      if (item.spins) {
        // a clown piece (Georgie's polka bow tie): it pivots on its knot at
        // the centre rather than hanging from its feet, and keeps turning at
        // a steady clownish pace wherever the dog goes
        img
          .setOrigin(0.5, 0.5)
          .setPosition(p.x, p.y - img.displayHeight / 2)
          .setAngle((this.scene.time.now * SPIN_DEG_PER_MS) % 360);
      } else {
        img.setOrigin(0.5, 1).setPosition(p.x, p.y).setAngle(this.img.angle);
      }
      img.setDepth(this.img.depth + layer[slot]);
    }
  }

  /** Draw behind foreground props (bowls) while eating. */
  setDepth(d: number): void {
    this.img.setDepth(d);
    this.shadow.setDepth(d - 1);
  }

  private dust(): void {
    const p = this.scene.add
      .circle(this.baseX + Phaser.Math.Between(-12, 12), this.baseY + 2, 2, 0xd8cfc4, 0.55)
      .setDepth(4);
    this.scene.tweens.add({
      targets: p,
      alpha: 0,
      y: p.y - 5,
      scale: 1.8,
      duration: 320,
      onComplete: () => p.destroy(),
    });
  }

  update(time: number): void {
    // the shadow stays glued to his feet wherever he wanders
    this.shadow.y = this.baseY + 2;
    if (this.wiggling) {
      // blissful little head bounces while being cuddled
      this.img.x = this.baseX + Math.sin(time / 240) * 2;
      this.img.y = this.baseY - Math.abs(Math.sin(time / 190)) * 2;
      this.img.setAngle(Math.sin(time / 240) * 2.5);
      this.shadow.x = this.img.x;
    } else if (this.eating !== 0) {
      // munching: the whole body tips down over the bowl with quick little
      // bobs — a lean into the food, not a side-to-side kick over it
      const b = Math.abs(Math.sin(time / 95));
      this.img.x = this.baseX + this.eating * (1 + b * 3);
      this.img.y = this.baseY + b * 1;
      this.img.setAngle(this.eating * (12 + b * 10));
      this.shadow.x = this.img.x;
    } else if (this.walking) {
      if (this.animated) {
        // the walk cycle carries the motion now: face the way he is heading
        // (or the explicit hint, when there is one) and let the sprite trot
        const dx = this.baseX - this.lastX;
        if (this.faceHint !== 0) this.setFacing(this.faceHint);
        else if (Math.abs(dx) > 0.01) this.setFacing(dx);
        this.setMotion('walk');
        this.img.x = this.baseX;
        this.img.y = this.baseY;
        this.img.setAngle(0);
        this.shadow.x = this.img.x;
        if (time - this.lastDust > 240) {
          this.lastDust = time;
          this.dust();
        }
      } else {
        // a trot, not a glide: quick little hops, side-to-side sway, a
        // waddle tilt and dust puffs so it reads as walking on tiny legs
        this.img.x = this.baseX + Math.sin(time / 70) * 1.5;
        this.img.y = this.baseY - Math.abs(Math.sin(time / 90)) * 3;
        this.img.setAngle(Math.sin(time / 90) * 2.5);
        this.shadow.x = this.img.x;
        if (time - this.lastDust > 180) {
          this.lastDust = time;
          this.dust();
        }
      }
    } else {
      this.img.setAngle(0);
      this.img.x = this.baseX;
      this.img.y = this.baseY + (this.animated ? 0 : Math.sin(time / 320) * 2);
      // never let the idle bob fight a held motion (sleep, play bow)
      if (this.animated) {
        const cur = (this.img as Phaser.GameObjects.Sprite).anims.currentAnim?.key;
        if (cur === `dog_${this.breed}_walk`) this.setMotion('idle');
      }
      this.shadow.x = this.img.x;
    }
    this.lastX = this.baseX;
    this.positionOutfit();
  }

  happy(): void {
    // Reset to the fixed base scale first — a squashed tween mid-flight
    // must not become the starting point of the next one.
    this.scene.tweens.killTweensOf(this.img);
    this.img.setScale(this.baseScale);
    const s = this.baseScale;
    this.scene.tweens.add({
      targets: this.img,
      scaleX: s * 1.12,
      scaleY: s * 0.88,
      duration: 90,
      yoyo: true,
      ease: 'Quad.easeOut',
      onComplete: () => this.img.setScale(s),
    });
  }

  hop(): void {
    if (this.hopping) return;
    this.hopping = true;
    this.baseY = this.homeY;
    this.scene.tweens.add({
      targets: this,
      baseY: this.homeY - 14,
      duration: 130,
      yoyo: true,
      ease: 'Quad.easeOut',
      onComplete: () => {
        this.baseY = this.homeY;
        this.hopping = false;
      },
    });
  }

  /** Pixel hearts, in whichever colour suits the moment. */
  hearts(n = 3, tex = 'heart'): void {
    // The pack's heart-hop carries this moment when its strips are loaded;
    // the amber strip stands in for the yellow hearts
    const pal = tex === 'heart_yellow' ? 'amber' : 'rose';
    if (this.scene.anims.exists(packFxAnimKey(pal, 'heart-hop'))) {
      fxBurst(this.scene, 'heart-hop', this.baseX, this.baseY - 52, {
        count: n,
        pal,
        spread: 28,
        scale: 2,
      });
      return;
    }
    for (let i = 0; i < n; i++) {
      const heart = this.scene.add
        .image(this.baseX + Phaser.Math.Between(-26, 26), this.baseY - 60 - i * 10, tex)
        // the 16x16 heart at 1.5 keeps the old 8x6-at-3 size
        .setScale(1.5)
        .setDepth(30)
        .setAlpha(0);
      this.scene.tweens.add({
        targets: heart,
        alpha: 1,
        y: heart.y - 36,
        duration: 480,
        delay: i * 110,
        ease: 'Quad.easeOut',
        onComplete: () => {
          this.scene.tweens.add({
            targets: heart,
            alpha: 0,
            y: heart.y - 18,
            duration: 380,
            delay: 150,
            onComplete: () => heart.destroy(),
          });
        },
      });
    }
  }

  /** Pixel sparkles over the pet: texture key plus an optional tint. */
  sparkles(n = 5, tex = 'icon_sparkle', tint?: number): void {
    // The pack's sparkle strip replaces the hand-staged ones by default
    if (tex === 'icon_sparkle' && this.scene.anims.exists(packFxAnimKey('rose', 'sparkle'))) {
      fxBurst(this.scene, 'sparkle', this.baseX, this.baseY - 44, {
        count: n,
        spread: 32,
        scale: 2,
      });
      return;
    }
    for (let i = 0; i < n; i++) {
      const s = this.scene.add
        .image(
          this.baseX + Phaser.Math.Between(-34, 34),
          this.baseY - Phaser.Math.Between(10, 70),
          tex,
        )
        // the sparkle/puff/fallback icons are 16x16-ish now: native scale
        .setScale(1)
        .setDepth(30)
        .setAlpha(0);
      if (tint !== undefined) s.setTint(tint);
      this.scene.tweens.add({
        targets: s,
        alpha: 1,
        y: s.y - 14,
        duration: 350,
        delay: i * 80,
        onComplete: () => {
          this.scene.tweens.add({
            targets: s,
            alpha: 0,
            duration: 300,
            delay: 120,
            onComplete: () => s.destroy(),
          });
        },
      });
    }
  }
}

/**
 * The big cuddle: eyes snuggly shut, cosy sleeves slide in from both sides
 * of the screen and wrap around the pet while his head wiggles. Shared by
 * the home and park scenes so a cuddle feels exactly the same anywhere.
 * The caller keeps its own busy flag and care maths; this is the show.
 */
export async function cuddleVisuals(
  scene: Phaser.Scene,
  pet: PetController,
  coat: string,
  wait: (ms: number) => Promise<void>,
): Promise<void> {
  sfx.love();

  const px = pet.x;
  const py = pet.y;
  // growth factor: 0.55 puppy → 1 adult, read off whichever rig is live
  const gs = pet.growth();
  const dogHalfW = pet.halfWidth();
  // the 20x8 arm wears half the old 10x4 scale so the on-screen sleeve is
  // unchanged
  const armScale = 2.1 * gs;
  const armW = 20 * armScale;
  const armY = py - 24 * gs;

  // eyes snuggly shut (the animated rig swaps to a wag instead of a
  // texture change, so the sprite never loses its frames)
  if (pet.isAnimated) pet.setMotion('wag');
  else pet.img.setTexture(ensurePetSleepTexture(scene, coat));

  // sleeves slide in from off-screen and wrap around him
  const armL = scene.add
    .image(-40, armY, 'arm')
    .setScale(armScale)
    .setDepth(6)
    .setAngle(-9);
  const armR = scene.add
    .image(520, armY, 'arm')
    .setScale(-armScale, armScale)
    .setDepth(6)
    .setAngle(9);
  scene.tweens.add({
    targets: armL,
    x: px - dogHalfW - armW / 2 + 16 * gs,
    duration: 380,
    ease: 'Back.easeOut',
  });
  scene.tweens.add({
    targets: armR,
    x: px + dogHalfW + armW / 2 - 16 * gs,
    duration: 380,
    ease: 'Back.easeOut',
  });

  await wait(430);
  pet.setWiggle(true);
  pet.hearts(2);
  sfx.cuddle();
  await wait(1150);
  pet.hearts(2);
  sfx.love();
  sfx.cuddle();
  await wait(1150);

  // let go — eyes open, sleeves withdraw
  pet.setWiggle(false);
  if (pet.isAnimated) pet.setMotion('idle');
  else pet.img.setTexture(ensurePetTexture(scene, coat));
  scene.tweens.add({
    targets: armL,
    x: -50,
    duration: 320,
    ease: 'Sine.easeIn',
  });
  scene.tweens.add({
    targets: armR,
    x: 530,
    duration: 320,
    ease: 'Sine.easeIn',
    onComplete: () => {
      armL.destroy();
      armR.destroy();
    },
  });
}