import * as Phaser from 'phaser';
import { ensureAllTextures, fitCamera, uiText } from '../game/ui';
import { ensureHouseTextures, houseTexture } from '../game/house';
import {
  DOG_ORIGIN_Y,
  dogIdleKey,
  dogScale,
  ensureDogAnims,
  preloadDogPack,
} from '../v3/dogpack';

/**
 * Dev-only style preview page, opened with the #style hash. Shows what the
 * Ultimate Dog Pack's non-dog extras (room background, UI pieces, icons,
 * effects, portraits) would look like next to what the game draws today, so
 * the restyle direction can be picked before anything is integrated. Not
 * part of the normal scene list; players never see it.
 *
 * Tabs: Room, UI, Icons, FX, Faces. Arrow keys or number keys 1-5 switch.
 */

const BROWN = '#7a5c49';
const ROSE = '#b05a6a';
const CREAM = '#fff6ec';
const BASE = `${import.meta.env.BASE_URL}v3/pack`;

const TABS = ['Room', 'UI', 'Icons', 'FX', 'Faces'] as const;

const UI_PALETTES = ['honey-kennel', 'berry-leash'] as const;
const UI_PIECES = [
  'button',
  'dialog',
  'panel',
  'tab',
  'toggle-on',
  'slot',
  'bar-track',
  'bar-fill',
  'badge',
] as const;
const PACK_ICONS = [
  'bowl', 'bone', 'ball', 'bed', 'bell', 'brush', 'collar', 'heart',
  'house', 'leash', 'paw', 'sleep', 'spark', 'tag', 'treat', 'trophy',
  'whistle', 'check',
] as const;
const FX_ROSE = ['heart-hop', 'sparkle', 'confetti', 'treat-pop', 'happy-bounce', 'bark-pulse'] as const;
const FX_MINT = ['heart-hop', 'sparkle'] as const;
const FACES = ['calm', 'curious', 'excited', 'happy', 'sad', 'sleepy'] as const;
const CURRENT_ICONS = [
  'icon_feed', 'icon_water', 'icon_wash', 'icon_sleep', 'icon_tree',
  'icon_house', 'icon_save', 'icon_paper', 'icon_palette', 'icon_bone',
  'icon_sparkle', 'icon_sound_on', 'icon_fly',
] as const;

const slug = (s: string): string => s.replace(/-/g, '_');

export class StylePreviewScene extends Phaser.Scene {
  private tabViews: Phaser.GameObjects.Container[] = [];
  private tabTexts: Phaser.GameObjects.Text[] = [];
  private tabMarks: Phaser.GameObjects.Rectangle[] = [];
  private active = 0;

  constructor() {
    super('StylePreview');
  }

  preload(): void {
    // The pack's own room background and the dog we place in it.
    this.load.image('pk_playroom', `${BASE}/Playroom.png`);
    preloadDogPack(this, ['corgi-1'], ['idle']);
    // UI pieces and icons, two palettes to judge the colour range.
    for (const p of UI_PALETTES) {
      for (const piece of UI_PIECES) {
        this.load.image(`pk_ui_${slug(p)}_${slug(piece)}`, `${BASE}/UI/${p}/${piece}.png`);
      }
      for (const icon of PACK_ICONS) {
        this.load.image(`pk_icon_${slug(p)}_${icon}`, `${BASE}/UI/${p}/icon-${icon}.png`);
      }
    }
    // Animated effect strips, eight 32x32 frames each.
    for (const fx of FX_ROSE) {
      this.load.image(`pk_fx_rose_${slug(fx)}`, `${BASE}/Effects/rose/${fx}.png`);
    }
    for (const fx of FX_MINT) {
      this.load.image(`pk_fx_mint_${slug(fx)}`, `${BASE}/Effects/mint/${fx}.png`);
    }
    // Portraits: one dog's six expressions.
    for (const f of FACES) {
      this.load.image(`pk_face_${f}`, `${BASE}/Portraits/corgi-1/${f}.png`);
    }
  }

  create(): void {
    fitCamera(this);
    this.add.rectangle(0, 0, 480, 320, Phaser.Display.Color.HexStringToColor(CREAM).color).setOrigin(0, 0);
    ensureAllTextures(this);
    ensureHouseTextures(this);

    this.buildTabs();
    this.tabViews = [
      this.buildRoom(),
      this.buildUi(),
      this.buildIcons(),
      this.buildFx(),
      this.buildFaces(),
    ];
    this.showTab(0);

    // One generic listener: Phaser's per-key event names for digits are not
    // intuitive, and the native event's key is unambiguous.
    this.input.keyboard?.on('keydown', (ev: KeyboardEvent) => {
      if (ev.key >= '1' && ev.key <= '5') this.showTab(Number(ev.key) - 1);
      else if (ev.key === 'ArrowLeft') this.showTab((this.active + TABS.length - 1) % TABS.length);
      else if (ev.key === 'ArrowRight') this.showTab((this.active + 1) % TABS.length);
    });
  }

  /** The tab strip along the top: click, arrows or 1-5 to switch. */
  private buildTabs(): void {
    TABS.forEach((name, i) => {
      const x = (480 / TABS.length) * (i + 0.5);
      const t = uiText(this, x, 12, name, {
        fontFamily: 'monospace',
        fontSize: '11px',
        color: BROWN,
      }).setOrigin(0.5);
      const mark = this.add.rectangle(x, 21, 34, 2, Phaser.Display.Color.HexStringToColor(ROSE).color).setVisible(false);
      const zone = this.add.zone(x, 12, 90, 22).setInteractive({ useHandCursor: true });
      zone.on('pointerdown', () => this.showTab(i));
      this.tabTexts.push(t);
      this.tabMarks.push(mark);
    });
  }

  private showTab(i: number): void {
    this.active = i;
    this.tabViews.forEach((v, k) => v.setVisible(k === i));
    this.tabTexts.forEach((t, k) => t.setColor(k === i ? ROSE : BROWN));
    this.tabMarks.forEach((m, k) => m.setVisible(k === i));
  }

  /** Small caption helper, consistent across tabs. */
  private caption(x: number, y: number, str: string, color = BROWN): Phaser.GameObjects.Text {
    return uiText(this, x, y, str, { fontFamily: 'monospace', fontSize: '8px', color });
  }

  // --- ROOM ----------------------------------------------------------------

  private buildRoom(): Phaser.GameObjects.Container {
    const c = this.add.container(0, 0);
    // The pack's room background at native size, centred under the tabs.
    c.add(this.add.image(240, 136, 'pk_playroom'));
    // Biscuit, placed on the rug at puppy-ish scale.
    const dog = this.add
      .sprite(150, 240, dogIdleKey('corgi-1'))
      .setOrigin(0.5, DOG_ORIGIN_Y)
      .setScale(dogScale('corgi-1', 0.45));
    // only the idle strip is preloaded here, so only idle gets an anim
    ensureDogAnims(this, ['corgi-1'], ['idle']);
    dog.play(dogIdleKey('corgi-1'));
    c.add(dog);
    c.add(this.caption(10, 252, "The pack's Playroom room with Biscuit in it: one fixed image,"));
    c.add(this.caption(10, 262, 'so wall/floor/rug customisation would have to stay ours.'));
    // What the game draws today, for the palette comparison.
    const strip: [string, number, number][] = [
      [houseTexture('wall', 'peach'), 40, 2],
      [houseTexture('floor', 'oak'), 120, 2],
      [houseTexture('rug', 'blush'), 200, 2],
      ['window', 280, 2],
      ['bed', 360, 2],
    ];
    for (const [tex, x, s] of strip) {
      c.add(this.add.image(x, 292, tex).setScale(s).setOrigin(0.5));
    }
    c.add(this.caption(10, 312, 'Today: tiled wall, floor and rug plus props, all customisable.'));
    return c;
  }

  // --- UI ------------------------------------------------------------------

  private buildUi(): Phaser.GameObjects.Container {
    const c = this.add.container(0, 0);
    // Left: what the game draws today, chunky rects and 16x16 icons.
    c.add(this.caption(10, 30, 'Today:', ROSE));
    const bg = this.add.rectangle(75, 66, 62, 32, 0xfffaf2, 0.95).setStrokeStyle(2, 0x7a5c49);
    c.add(bg);
    c.add(this.add.image(75, 60, 'icon_house').setScale(1));
    c.add(this.caption(75, 76, 'Home').setOrigin(0.5, 0.5));
    // A need bar, approximate but same shapes as NeedBars in game/ui.ts.
    c.add(this.add.image(24, 108, 'icon_feed').setScale(1));
    c.add(this.add.rectangle(70, 108, 44, 8, 0xe8ddd0).setStrokeStyle(1, 0x7a5c49));
    c.add(this.add.rectangle(50, 108, 28, 6, 0xb05a6a).setOrigin(0, 0.5));
    // Bond hearts, same textures as BondHearts.
    for (let i = 0; i < 5; i++) {
      c.add(this.add.image(24 + i * 16, 136, 'heart_empty').setScale(0.75));
      if (i < 3) c.add(this.add.image(24 + i * 16, 136, 'heart').setScale(0.75));
    }
    c.add(this.caption(10, 156, 'Rect buttons, drawn bars,'));
    c.add(this.caption(10, 166, '16x16 pixel icons.'));
    // Right: the pack's UI pieces at native size, two palettes.
    UI_PALETTES.forEach((p, row) => {
      const y0 = 30 + row * 138;
      c.add(this.caption(170, y0, p, ROSE));
      const px = 170;
      c.add(this.add.image(px, y0 + 12, `pk_ui_${slug(p)}_button`).setOrigin(0, 0));
      c.add(this.add.image(px + 72, y0 + 12, `pk_ui_${slug(p)}_dialog`).setOrigin(0, 0));
      c.add(uiText(this, px + 104, y0 + 32, 'Woof!', {
        fontFamily: 'monospace', fontSize: '8px', color: BROWN,
      }).setOrigin(0.5));
      c.add(this.add.image(px + 144, y0 + 12, `pk_ui_${slug(p)}_panel`).setOrigin(0, 0));
      c.add(this.add.image(px + 200, y0 + 12, `pk_ui_${slug(p)}_tab`).setOrigin(0, 0));
      c.add(this.add.image(px + 200, y0 + 40, `pk_ui_${slug(p)}_toggle_on`).setOrigin(0, 0));
      c.add(this.add.image(px + 240, y0 + 34, `pk_ui_${slug(p)}_slot`).setOrigin(0, 0));
      c.add(this.add.image(px + 276, y0 + 36, `pk_ui_${slug(p)}_badge`).setOrigin(0, 0));
      c.add(this.add.image(px, y0 + 48, `pk_ui_${slug(p)}_bar_track`).setOrigin(0, 0));
      c.add(this.add.image(px + 2, y0 + 50, `pk_ui_${slug(p)}_bar_fill`).setOrigin(0, 0));
      // A row of the palette's icons.
      for (let i = 0; i < 6; i++) {
        c.add(this.add.image(px + 12 + i * 30, y0 + 88, `pk_icon_${slug(p)}_${PACK_ICONS[i]}`));
      }
    });
    c.add(this.caption(10, 310, 'Pack UI at native size. Dialogs are 64x40: real text needs a 9-slice or a redraw.'));
    return c;
  }

  // --- ICONS ---------------------------------------------------------------

  private buildIcons(): Phaser.GameObjects.Container {
    const c = this.add.container(0, 0);
    c.add(this.caption(10, 30, 'Today: 16x16, shaded (2x):', ROSE));
    CURRENT_ICONS.forEach((tex, i) => {
      c.add(this.add.image(20 + i * 38, 52, tex).setScale(2));
    });
    c.add(this.caption(10, 84, 'Pack: 24x24, honey-kennel (1x):', ROSE));
    PACK_ICONS.forEach((icon, i) => {
      c.add(this.add.image(22 + i * 26, 106, `pk_icon_honey_kennel_${icon}`));
    });
    c.add(this.caption(10, 138, 'Pack at 2x, berry-leash (the rose-est palette):', ROSE));
    const big = ['bowl', 'heart', 'house', 'paw', 'spark', 'treat', 'bone', 'ball'];
    big.forEach((icon, i) => {
      c.add(this.add.image(34 + i * 56, 168, `pk_icon_berry_leash_${icon}`).setScale(2));
    });
    c.add(this.caption(10, 216, 'The pack has no water, tree, save, palette or sound icon,'));
    c.add(this.caption(10, 226, 'so a swap means redrawing those in its style, or keeping'));
    c.add(this.caption(10, 236, 'our 16x16 set and borrowing only where it overlaps.'));
    c.add(this.caption(10, 252, 'Overlap today: house, sleep, bone, spark(sparkle),', ROSE));
    c.add(this.caption(10, 262, 'wash(brush), feed(bowl/treat).', ROSE));
    return c;
  }

  // --- FX ------------------------------------------------------------------

  private buildFx(): Phaser.GameObjects.Container {
    const c = this.add.container(0, 0);
    // Slice each strip into frames and animate it, 2x for a fair look.
    const playFx = (key: string, x: number, y: number, scale = 2): void => {
      const tex = this.textures.get(key);
      const frames: Phaser.Types.Animations.AnimationFrame[] = [];
      for (let i = 0; i < 8; i++) {
        const fk = `${key}_${i}`;
        if (!tex.has(fk)) tex.add(fk, 0, i * 32, 0, 32, 32);
        frames.push({ key, frame: fk });
      }
      const anim = `pk_anim_${key}`;
      if (!this.anims.exists(anim)) {
        this.anims.create({ key: anim, frames, frameRate: 10, repeat: -1 });
      }
      const s = this.add.sprite(x, y, key).setScale(scale).play(anim);
      c.add(s);
    };
    c.add(this.caption(10, 30, 'Pack effects, rose palette (2x):', ROSE));
    FX_ROSE.forEach((fx, i) => {
      playFx(`pk_fx_rose_${slug(fx)}`, 30 + i * 78, 66);
      c.add(this.caption(30 + i * 78 - 24, 102, fx));
    });
    c.add(this.caption(10, 126, 'Mint palette, and what we draw today (heart, sparkle):', ROSE));
    playFx('pk_fx_mint_heart_hop', 30, 162);
    playFx('pk_fx_mint_sparkle', 108, 162);
    c.add(this.add.image(180, 162, 'icon_sparkle').setScale(2));
    c.add(this.add.image(216, 162, 'heart').setScale(1));
    c.add(this.caption(168, 186, 'sparkle'));
    c.add(this.caption(208, 186, 'heart'));
    c.add(this.caption(10, 216, '64 effects across four palettes; rose matches our accent.'));
    c.add(this.caption(10, 226, 'These would replace the hand-made sparkles and hearts,'));
    c.add(this.caption(10, 236, 'and could carry bond-up, feed and sleep moments.'));
    return c;
  }

  // --- FACES ---------------------------------------------------------------

  private buildFaces(): Phaser.GameObjects.Container {
    const c = this.add.container(0, 0);
    c.add(this.caption(10, 30, 'Portraits: 48x48, six expressions per dog (1.5x):', ROSE));
    FACES.forEach((f, i) => {
      const x = 46 + i * 78;
      c.add(this.add.image(x, 84, `pk_face_${f}`).setScale(1.5));
      c.add(this.caption(x - 12, 122, f));
    });
    c.add(this.caption(10, 156, '288 across the 48 dogs; only the adopted one would load.'));
    c.add(this.caption(10, 166, 'Could front the adoption card, bond-up pops and the'));
    c.add(this.caption(10, 176, 'wardrobe header, giving faces to moments that are'));
    c.add(this.caption(10, 186, 'text-only today.'));
    return c;
  }
}