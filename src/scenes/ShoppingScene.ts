import * as Phaser from 'phaser';
import { sfx } from '../game/audio';
import { shopkeeperFor } from '../game/shopkeepers';
import { bondProgress, loadSave, writeSave } from '../game/state';
import { ensureTownTextures, townWallTexture, TOWN_SHOPS, type TownShop } from '../game/town';
import {
  ensureWardrobeTextures,
  itemById,
  itemsForSlot,
  priceForLevel,
  textureFor,
  type Slot,
  type WardrobeItem,
} from '../game/wardrobe';
import { outfitPlacement } from '../game/outfit';
import {
  ensureAllTextures,
  ensurePetTexture,
  fitCamera,
  makeButton,
  uiText,
} from '../game/ui';
import {
  DOG_ORIGIN_Y,
  dogForSave,
  dogIdleKey,
  dogPackEnabled,
  dogScale,
  ensureDogAnims,
  preloadDogPack,
} from '../v3/dogpack';
import { preloadPortraits, portraitKey } from '../v3/portraits';

const FLOOR_Y = 208;
const PREV_X = 110; // dog preview centre
const PREV_Y = 250;
const PREV_SCALE = 5;
/** The dog's portrait, top left: his numbers stack centred beneath it. */
const PORTRAIT_X = 34;
const BOND_ROW_Y = 70;
const PURSE_ROW_Y = 86;

/**
 * The goods grid: three cells across on the right-hand side of the room,
 * the same grid pattern the wardrobe wears, so a big dog on the rug never
 * underlays the shelves. The cells are roomy (icon, wrapped name and price
 * each get their own band), and the whole grid scrolls when it outgrows
 * the window.
 */
const GRID_X0 = 240; // left edge of the first cell
const GRID_TOP = 58;
const GRID_BOT = 282;
const CELL_W = 56;
const CELL_H = 76;
const CELL_X0 = 268; // first cell's centre x
const CELL_DX = 64; // column pitch
const CELL_DY = 82; // row pitch
/** The scrollbar's slim track, in the margin right of the last column. */
const BAR_X = 433;
const BAR_W = 6;

/** Each high street shop sells one slot's worth of goods. */
const SLOT_BY_SHOP: Record<string, Slot> = {
  jumpers: 'jumper',
  collars: 'collar',
  hats: 'hat',
};

/**
 * The counter: the shopping scene the high street's shopkeepers open when
 * you click them. One shop, one slot of goods: pick a piece to try it on
 * the dog, then buy it with Crumpcoins. Bond gating is exactly the
 * wardrobe's: locked pieces show their rung and wait.
 */
export class ShoppingScene extends Phaser.Scene {
  private shop!: TownShop;
  private slot!: Slot;
  private shopId: string | null = null;
  private gridLayer!: Phaser.GameObjects.Layer;
  /** The purse row under the portrait, live as purchases land. */
  private purseCoin!: Phaser.GameObjects.Image;
  private purseText!: Phaser.GameObjects.Text;
  /** The Buy button, kept for its label refresh on selection changes. */
  private buyBtn!: Phaser.GameObjects.Container;
  /** The item currently tried on in the preview, if any. */
  private selected: WardrobeItem | null = null;
  private previews: Partial<Record<Slot, Phaser.GameObjects.Image>> = {};
  /** Vertical scroll of the goods grid, in pixels. */
  private scrollY = 0;
  /** A scrollbar thumb drag in progress: where it grabbed, and the scroll then. */
  private barDrag: { startY: number; startScroll: number } | null = null;

  // the preview dog and his equipped pieces, for the per-frame bob follow
  private previewDog: Phaser.GameObjects.Sprite | undefined;
  private previewItems: Partial<Record<Slot, WardrobeItem>> = {};
  private previewAnimated = false;
  private previewBreed = '';
  private previewScale = PREV_SCALE;

  constructor() {
    super('Shopping');
  }

  init(data?: { shop?: string }): void {
    this.shopId = data?.shop ?? null;
  }

  preload(): void {
    if (!dogPackEnabled()) return;
    // scope the load to just this save's dog and this shop's keeper: both
    // get a 48x48 portrait for the corners
    const loaded = loadSave();
    const dogs: string[] = [];
    if (loaded) dogs.push(dogForSave(loaded.save.coat, loaded.save.dog));
    const keeper = shopkeeperFor(this.shopId ?? '');
    if (keeper) dogs.push(keeper.dog);
    preloadDogPack(this, [...new Set(dogs)]);
    preloadPortraits(this, [...new Set(dogs)], ['happy']);
  }

  create(): void {
    const loaded = loadSave();
    if (!loaded) {
      this.scene.start('Adoption');
      return;
    }

    // Scenes are singletons: create() re-runs on every visit but class fields
    // only initialise once. Reset per-visit state or we'd be touching the
    // destroyed game objects left over from the previous visit (crash).
    this.shop = TOWN_SHOPS.find((s) => s.id === this.shopId) ?? TOWN_SHOPS[0];
    this.slot = SLOT_BY_SHOP[this.shop.id] ?? 'hat';
    this.selected = null;
    this.previews = {};
    this.previewDog = undefined;
    this.previewItems = {};
    this.previewAnimated = false;
    this.scrollY = 0;
    this.barDrag = null;

    ensureAllTextures(this);
    ensureWardrobeTextures(this);

    // --- cosy backdrop: the shop's own shell, the facade seen from inside ---
    // the same recoloured wall and oak floor the shop interior wears, so the
    // counter scene reads as the same room, seen head-on
    ensureTownTextures(this);
    this.add.tileSprite(0, 0, 480, FLOOR_Y, townWallTexture(this.shop.id)).setOrigin(0, 0);
    this.add
      .tileSprite(0, FLOOR_Y, 240, (320 - FLOOR_Y) / 2, 'floor')
      .setOrigin(0, 0)
      .setScale(2);
    this.add.rectangle(0, FLOOR_Y - 4, 480, 4, 0xc98a5a).setOrigin(0, 0);

    // --- the two of us, in the corners: the dog on the left, the keeper on
    // the right, the same 48x48 heads the wardrobe keeps company with ---
    const save = loaded.save;
    const usePack = dogPackEnabled();
    const breed = dogForSave(save.coat, save.dog);
    const keeper = shopkeeperFor(this.shop.id);
    if (keeper) {
      this.add.image(446, 36, portraitKey(keeper.dog)).setDepth(40);
    }
    if (usePack) {
      this.add.image(34, 36, portraitKey(breed)).setDepth(40);
    }

    // the dog's two numbers, stacked centred under his portrait: the bond
    // heart and level first, then the purse he is spending from. Both rows
    // centre on the portrait's middle so the column reads as one stack, on
    // his side of the counter where the money being spent lives
    const bondHeart = this.add.image(0, 0, 'heart').setScale(0.75).setDepth(40);
    // the bond number wears the same deep brown as the purse number, so
    // the two rows under the portrait read as one family of type
    const bondNum = uiText(this, 0, 0, String(bondProgress(save.bondXp).level), {
      fontFamily: 'monospace',
      fontSize: '10px',
      color: '#5a4032',
      fontStyle: 'bold',
    }).setOrigin(0, 0.5).setDepth(40);
    this.centreRow(bondHeart, bondNum, PORTRAIT_X, BOND_ROW_Y);

    this.purseCoin = this.add.image(0, 0, 'icon_coin').setScale(0.75).setDepth(40);
    this.purseText = uiText(this, 0, 0, String(save.coins ?? 0), {
      fontFamily: 'monospace',
      fontSize: '10px',
      color: '#5a4032',
      fontStyle: 'bold',
    }).setOrigin(0, 0.5).setDepth(40);
    this.centreRow(this.purseCoin, this.purseText, PORTRAIT_X, PURSE_ROW_Y);

    // the shop's name, high on the wall, in its sign colour
    uiText(this, 240, 14, this.shop.label, {
      fontFamily: 'monospace',
      fontSize: '16px',
      color: this.shop.sign,
      fontStyle: 'bold',
    })
      .setOrigin(0.5, 0)
      .setDepth(40);

    // the welcome, and the dog's bond with the player, heart and all,
    // centred under his portrait: the bond is between the two of them
    uiText(
      this,
      240,
      35,
      keeper ? `${keeper.name} welcomes you.` : 'Welcome!',
      {
        fontFamily: 'monospace',
        fontSize: '9px',
        color: '#8a6a52',
      }
    )
      .setOrigin(0.5, 0)
      .setDepth(40);
    // --- the model: the dog, wearing whatever is equipped ---
    if (usePack) ensureDogAnims(this, [breed]);
    this.add.image(PREV_X, PREV_Y + 2, 'rug').setScale(3).setDepth(1);
    if (usePack) {
      // the pack dog is a side-view sprite with the same on-screen body
      // height as the old rig at PREV_SCALE; its clothing uses the pack
      // anchors (placementFor) since he is drawn in profile. He faces right,
      // the way he faces the shopkeeper's side of the counter
      const sprite = this.add
        .sprite(PREV_X, PREV_Y, dogIdleKey(breed))
        .setOrigin(0.5, DOG_ORIGIN_Y)
        .setScale(dogScale(breed, PREV_SCALE / 4))
        .setFlipX(true)
        .setDepth(5);
      sprite.play(dogIdleKey(breed), true);
      this.previewDog = sprite;
      this.previewAnimated = true;
      this.previewBreed = breed;
      this.previewScale = dogScale(breed, PREV_SCALE / 4);
    } else {
      const petTex = ensurePetTexture(this, save.coat);
      this.add
        .image(PREV_X, PREV_Y, petTex)
        .setOrigin(0.5, 1)
        .setScale(PREV_SCALE)
        .setFlipX(true)
        .setDepth(5);
    }

    this.gridLayer = this.add.layer().setDepth(40);

    // the goods grid answers to the wheel while the pointer rests over it,
    // and to a dragged scrollbar thumb. The handlers are registered off-
    // then-on: the scene is a singleton and create() re-runs on every
    // visit, so leaving them stacked would scroll the grid several times
    // per notch
    this.input.off('wheel');
    this.input.off('pointermove');
    this.input.off('pointerup');
    this.input.on(
      'wheel',
      (
        pointer: Phaser.Input.Pointer,
        _over: Phaser.GameObjects.GameObject[],
        _dx: number,
        dy: number,
      ) => {
        if (
          pointer.x < GRID_X0 ||
          pointer.x > BAR_X + BAR_W ||
          pointer.y < GRID_TOP ||
          pointer.y > GRID_BOT
        ) {
          return;
        }
        // normalise the wheel's units: Firefox counts lines, everyone else
        // pixels; half a pixel per unit keeps the glide gentle
        const wheelEvent = pointer.event as WheelEvent | undefined;
        const unit = wheelEvent?.deltaMode === 1 ? 20 : 1;
        this.scrollY += dy * unit * 0.5;
        this.refreshCells();
      },
    );
    this.input.on('pointermove', (pointer: Phaser.Input.Pointer) => {
      if (!this.barDrag) return;
      this.scrollY = this.barDrag.startScroll + (pointer.y - this.barDrag.startY);
      this.refreshCells();
    });
    this.input.on('pointerup', () => {
      this.barDrag = null;
    });

    // --- the way back: the counter, and the shop behind it ---
    makeButton(this, 45, 300, 70, 30, { texture: 'icon_house', scale: 1 }, 'Back', () => {
      writeSave(loadSave()!.save);
      sfx.click();
      // explicit data: Phaser keeps a scene's last data when a start passes
      // none, so the shop id rides along, and the dog comes back through the
      // counter rather than the door
      this.scene.start('ShopInterior', { shop: this.shop.id, fromShopping: true });
    });

    // --- the Buy button: greyed out until a piece is picked, and honest
    // about the cost while it waits ---
    this.buyBtn = makeButton(this, 300, 300, 110, 30, { texture: 'icon_coin', scale: 0.75 }, 'Try something on!', () => {
      this.tryBuy();
    });

    this.refreshCells();
    this.refreshPreview();
    this.refreshBuyButton();
    fitCamera(this);
  }

  /**
   * The goods grid: this shop's wares, priced and Bond-gated, laid out
   * three across on the right-hand side of the room, the same grid the
   * wardrobe wears. Every cell is roomy: the icon, the (wrapped) name and
   * the price each get their own band, so a two-line name never touches
   * the coin beneath it. When the shelves outgrow the window the grid
   * scrolls, wheel or little scrollbar.
   */
  private refreshCells(): void {
    this.gridLayer.removeAll(true);
    const save = loadSave()!.save;
    const level = bondProgress(save.bondXp).level;
    const bought = save.bought ?? [];
    const items = itemsForSlot(this.slot);

    // how far the grid can scroll, and the offset clamped into it
    const viewH = GRID_BOT - GRID_TOP;
    const contentH = Math.ceil(items.length / 3) * CELL_DY;
    const maxScroll = Math.max(0, contentH - viewH);
    this.scrollY = Phaser.Math.Clamp(this.scrollY, 0, maxScroll);

    items.forEach((item: WardrobeItem, i: number) => {
      const col = i % 3;
      const row = Math.floor(i / 3);
      const cx = CELL_X0 + col * CELL_DX;
      const cy = GRID_TOP + CELL_H / 2 + row * CELL_DY - this.scrollY;
      // anything outside the window is skipped whole: nothing drawn, and
      // nothing stray left to click off-screen
      if (cy + CELL_H / 2 < GRID_TOP || cy - CELL_H / 2 > GRID_BOT) return;
      const unlocked = level >= item.level;
      const owned = bought.includes(item.id);
      const isSelected = this.selected?.id === item.id;

      const bg = this.add
        .rectangle(cx, cy, CELL_W, CELL_H, isSelected ? 0xd9ecc8 : 0xfff7ef, 1)
        .setStrokeStyle(2, isSelected ? 0x7fc95f : 0xc9a06a)
        .setInteractive({ useHandCursor: true })
        .on('pointerdown', () => {
          if (!unlocked) {
            sfx.click();
            this.flashLock(item.level);
            return;
          }
          // trying something on is free: it previews on the dog and lights
          // the Buy button, and nothing is spent until the button is pressed
          sfx.click();
          this.selected = item;
          this.refreshCells();
          this.refreshPreview();
          this.refreshBuyButton();
        });
      this.gridLayer.add(bg);

      // accessory icon, scaled to fit the cell's top band. textureFor, not
      // the raw id: the jumpers shed their front-facing grids, so their icon
      // is the side-on pack art (a raw item.id lookup would hand back the
      // missing texture placeholder)
      const iconKey = textureFor(item, false);
      const src = this.textures.get(iconKey).getSourceImage() as HTMLCanvasElement;
      const icon = this.add
        .image(cx, cy - 19, iconKey)
        .setScale(Math.min(40 / src.width, 28 / src.height))
        .setAlpha(unlocked ? 1 : 0.35);
      this.gridLayer.add(icon);

      // the name band: uiText, not add.text, high-res zoom-matched like the
      // rest of the UI. Long names wrap inside the cell so they never touch
      // the frame; one line, one origin-0.5 Text, always centred. Locked
      // pieces skip the dry "Lv" text: a little heart and the rung they
      // unlock at, which reads cosier than any label could
      const color = unlocked ? '#5a4032' : '#b9a89a';
      if (unlocked) {
        const lines = this.wrapLabel(item.label, 50);
        lines.forEach((ln, i) => {
          const label = uiText(this, cx, cy - 2 + i * 10, ln, {
            fontFamily: 'monospace',
            fontSize: '8px',
            color,
            // breathing room under the glyphs: some browsers rasterise the
            // monospace 'j' descender past Phaser's text metrics, and without
            // this padding the bottom of the hook gets cropped
            padding: { bottom: 2 },
          }).setOrigin(0.5, 0);
          this.gridLayer.add(label);
        });
      } else {
        // the lock row: heart and rung, centred on the cell as one group
        const heart = this.add.image(0, 0, 'heart').setScale(0.5).setAlpha(0.6);
        const num = uiText(this, 0, 0, String(item.level), {
          fontFamily: 'monospace',
          fontSize: '8px',
          color,
        }).setOrigin(0, 0.5);
        this.centreRow(heart, num, cx, cy + 6);
        this.gridLayer.add([heart, num]);
      }

      // the price band: owned pieces say so, locked ones wait behind the
      // price, and unlocked ones carry the Crumpcoin cost. The cost rides
      // beside a little coin, the same way the purse widget tells it
      const priceY = cy + 22;
      if (owned) {
        this.gridLayer.add(
          uiText(this, cx, priceY, 'Owned', {
            fontFamily: 'monospace',
            fontSize: '8px',
            color: '#7fc95f',
          }).setOrigin(0.5, 0),
        );
      } else {
        const price = priceForLevel(item.level);
        const num = uiText(this, 0, 0, String(price), {
          fontFamily: 'monospace',
          fontSize: '8px',
          color: unlocked ? '#b05a6a' : '#b9a89a',
        }).setOrigin(0, 0.5);
        const coin = this.add.image(0, 0, 'icon_coin').setScale(0.5);
        const gap = 3;
        const coinW = coin.displayWidth;
        const left = cx - (coinW + gap + num.width) / 2;
        coin.setPosition(left + coinW / 2, priceY + 4);
        num.setPosition(left + coinW + gap, priceY + 4);
        this.gridLayer.add([coin, num]);
      }
    });

    this.refreshScrollBar(viewH, contentH, maxScroll);
  }

  /**
   * The scrollbar: a slim track in the right margin with a thumb sized to
   * the visible share of the grid. It only appears once the shelves outgrow
   * the window; when everything fits there is nothing to scroll, so the
   * rail stays away rather than invite a drag over nothing. The thumb
   * drags, the track jumps, and the wheel (registered in create) glides.
   */
  private refreshScrollBar(viewH: number, contentH: number, maxScroll: number): void {
    if (maxScroll <= 0) return;
    const track = this.add
      .rectangle(BAR_X, GRID_TOP + viewH / 2, BAR_W, viewH, 0xe8d8c4, 0.9)
      .setInteractive();
    track.on('pointerdown', (pointer: Phaser.Input.Pointer) => {
      // jump: the clicked spot becomes the middle of the window
      this.scrollY += pointer.y - GRID_TOP - viewH / 2;
      this.refreshCells();
    });
    this.gridLayer.add(track);

    const thumbH = Math.max(26, (viewH / contentH) * viewH);
    const thumbY = GRID_TOP + (this.scrollY / maxScroll) * (viewH - thumbH);
    const thumb = this.add
      .rectangle(BAR_X, thumbY + thumbH / 2, BAR_W + 2, thumbH, 0xc9a06a, 1)
      .setInteractive({ useHandCursor: true });
    thumb.on(
      'pointerdown',
      (pointer: Phaser.Input.Pointer, _localX: number, _localY: number, event: Event) => {
        this.barDrag = { startY: pointer.y, startScroll: this.scrollY };
        event.stopPropagation();
      },
    );
    this.gridLayer.add(thumb);
  }

  /** Word-wrap a label to at most maxW pixels, breaking between words. */
  private wrapLabel(text: string, maxW: number): string[] {
    const probe = uiText(this, -999, -999, '', {
      fontFamily: 'monospace',
      fontSize: '8px',
    });
    const lines: string[] = [];
    let line = '';
    for (const word of text.split(' ')) {
      const next = line ? `${line} ${word}` : word;
      if (line && probe.setText(next).width > maxW) {
        lines.push(line);
        line = word;
      } else {
        line = next;
      }
    }
    if (line) lines.push(line);
    probe.destroy();
    return lines;
  }

  private flashLock(level: number): void {
    this.flashMessage(`Reach bond level ${level} to unlock!`);
  }

  /**
   * Lays an icon and its number out as one row centred on (x, y): icon
   * first, a small gap, then the number, the pair hanging off the middle so
   * the stack under the portrait reads evenly.
   */
  private centreRow(
    icon: Phaser.GameObjects.Image,
    num: Phaser.GameObjects.Text,
    x: number,
    y: number,
  ): void {
    const gap = 3;
    const total = icon.displayWidth + gap + num.width;
    icon.setPosition(x - total / 2 + icon.displayWidth / 2, y);
    num.setPosition(x - total / 2 + icon.displayWidth + gap, y);
  }

  private flashMessage(text: string): void {
    const t = uiText(this, 240, 86, text, {
      fontFamily: 'monospace',
      fontSize: '10px',
      color: '#b05a6a',
      backgroundColor: '#fff7ef',
      padding: { x: 8, y: 4 },
    })
      .setOrigin(0.5)
      .setDepth(60);
    this.tweens.add({
      targets: t,
      alpha: 0,
      delay: 1400,
      duration: 400,
      onComplete: () => t.destroy(),
    });
  }

  /** Re-dress the preview dog: his own pieces, plus the tried-on one. */
  private refreshPreview(): void {
    const save = loadSave()!.save;
    const animated = this.previewAnimated;
    const breed = this.previewBreed;
    const s = this.previewScale;
    // he faces right, so the pieces mirror with him: outfitPlacement flips
    // the horizontal offsets, and each piece flips itself to match
    const flip = this.previewDog?.flipX ?? false;
    this.previewItems = {};
    for (const slot of ['hat', 'jumper', 'collar'] as const) {
      this.previews[slot]?.destroy();
      delete this.previews[slot];
      // the tried-on piece wins over whatever he already wears in that slot
      const id =
        this.selected && this.selected.slot === slot ? this.selected.id : save.outfit[slot];
      const item = itemById(id);
      if (!item) continue;
      this.previewItems[slot] = item;
      // the same placement maths the home rig uses, at the preview's own
      // scale; update() glues each piece to the dog's live pose every frame
      // so the clothes ride the idle bob instead of hovering still
      const p = outfitPlacement({
        breed: animated ? breed : '',
        item,
        animated,
        motion: 'idle',
        frameIndex: 0,
        dogX: PREV_X,
        dogY: PREV_Y,
        sx: s,
        sy: s,
        angleDeg: 0,
        flip,
      });
      const layer = { jumper: 1, collar: 2, hat: 3 } as const;
      this.previews[slot] = this.add
        .image(p.x, p.y, textureFor(item, animated, breed))
        .setOrigin(0.5, 1)
        .setScale(p.scaleX, p.scaleY)
        .setFlipX(flip)
        .setVisible(p.visible)
        .setDepth(5 + layer[slot]);
    }
  }

  /**
   * Keep the preview clothes glued to the dog: the pack idle bakes a 1px
   * rise into every other frame, and the piece offsets ride that bob
   * (outfitPlacement's BOB table), exactly like the home rig and the #fit
   * page preview do. Without this the pieces hang in the air while he
   * breathes.
   */
  update(): void {
    if (!this.previewDog) return;
    const dog = this.previewDog;
    const frameIndex = Number(dog.frame.name) || 0;
    for (const slot of ['hat', 'jumper', 'collar'] as const) {
      const img = this.previews[slot];
      const item = this.previewItems[slot];
      if (!img || !item) continue;
      const p = outfitPlacement({
        breed: this.previewBreed,
        item,
        animated: true,
        motion: 'idle',
        frameIndex,
        dogX: dog.x,
        dogY: dog.y,
        sx: dog.scaleX,
        sy: dog.scaleY,
        angleDeg: dog.angle,
        flip: dog.flipX,
      });
      img
        .setPosition(p.x, p.y)
        .setScale(p.scaleX, p.scaleY)
        .setFlipX(dog.flipX)
        .setVisible(p.visible);
    }
  }

  /* --- the Buy button: one label, three moods ------------------------- */

  /**
   * The button's word for the moment. Nothing picked invites a try-on (and
   * carries no coin: there is no price to speak of yet); an owned piece says
   * so plainly (again, no coin: it is already paid for); anything else
   * carries the plain number, since the coin beside it says Crumpcoins.
   */
  private buyLabel(): string {
    const save = loadSave()!.save;
    if (!this.selected) return 'Try something on!';
    const owned = (save.bought ?? []).includes(this.selected.id);
    if (owned) return 'Already yours';
    return `Buy ${priceForLevel(this.selected.level)}`;
  }

  /** Rebuild the button's label; greyed while nothing is picked or affordable. */
  private refreshBuyButton(): void {
    const save = loadSave()!.save;
    const affordable = !!this.selected && (save.coins ?? 0) >= priceForLevel(this.selected.level);
    // makeButton has no disabled state, so the mood rides the container:
    // dimmed, and its own click path answers with a kind word
    this.buyBtn.setAlpha(affordable || !this.selected ? 1 : 0.55);
    this.buyBtn.removeAll(true);
    const w = 110;
    const h = 30;
    const bg = this.add.graphics();
    bg.fillStyle(0xfffaf2, 1);
    bg.fillRoundedRect(-w / 2, -h / 2, w, h, 8);
    bg.lineStyle(2, 0x7a5c49, 1);
    bg.strokeRoundedRect(-w / 2, -h / 2, w, h, 8);
    const lb = uiText(this, 0, 0, this.buyLabel(), {
      fontFamily: 'monospace',
      fontSize: '10px',
      color: '#7a5c49',
    }).setOrigin(0.5);
    // the coin only rides along when there is a price on the label: a try-on
    // invitation or an owned piece has nothing to pay, so no money in sight
    const showCoin = !!this.selected && !(save.bought ?? []).includes(this.selected.id);
    if (showCoin) {
      const icon = this.add.image(0, 0, 'icon_coin').setScale(0.75);
      const gap = 5;
      const left = -(icon.displayWidth + gap + lb.width) / 2;
      icon.setPosition(left + icon.displayWidth / 2, 0);
      lb.setPosition(left + icon.displayWidth + gap + lb.width / 2, 0);
      this.buyBtn.add([bg, icon, lb]);
    } else {
      this.buyBtn.add([bg, lb]);
    }
    this.buyBtn.removeAllListeners('pointerdown');
    this.buyBtn.on('pointerdown', () => this.tryBuy());
  }

  /** Spend the Crumpcoins: the piece joins the bought list and goes straight on. */
  private tryBuy(): void {
    const save = loadSave()!.save;
    if (!this.selected) {
      this.flashMessage('Try something on first!');
      return;
    }
    if ((save.bought ?? []).includes(this.selected.id)) {
      this.flashMessage('Already yours. It is in the wardrobe at home!');
      return;
    }
    const price = priceForLevel(this.selected.level);
    if ((save.coins ?? 0) < price) {
      this.flashMessage('Not enough Crumpcoins yet');
      return;
    }
    // bought, debited, and dressed in one go: the piece goes straight on so
    // the purchase lands with a little flourish, and the scene stays open
    save.coins = (save.coins ?? 0) - price;
    save.bought = [...(save.bought ?? []), this.selected.id];
    save.outfit[this.slot] = this.selected.id;
    writeSave(save);
    sfx.coin();
    // the purse row live-updates, and re-centres: the number may have
    // gained or lost a digit, and the stack stays centred on the portrait
    this.purseText.setText(String(save.coins));
    this.centreRow(this.purseCoin, this.purseText, PORTRAIT_X, PURSE_ROW_Y);
    this.refreshCells();
    this.refreshPreview();
    this.refreshBuyButton();
  }
}