import * as Phaser from 'phaser';
import { sfx } from '../game/audio';
import { ensureHouseTextures, houseTexture } from '../game/house';
import { bondProgress, loadSave, writeSave } from '../game/state';
import {
  ensureWardrobeTextures,
  itemById,
  itemsForSlot,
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

/**
 * The wardrobe: a chest of drawers in the home opens this scene. Pick a
 * hat, jumper and collar — free to wear, but nicer things unlock as the
 * bond grows (currency comes in a later chapter).
 */
export class WardrobeScene extends Phaser.Scene {
  private slot: Slot = 'hat';
  private tabs: { slot: Slot; text: Phaser.GameObjects.Text }[] = [];
  private gridLayer!: Phaser.GameObjects.Layer;
  private previews: Partial<Record<Slot, Phaser.GameObjects.Image>> = {};
  /**
   * Where this visit came from: home (the usual), a shop's wardrobe chest,
   * or the counter after a purchase. It decides where Back takes the dog.
   */
  private fromShop: string | null = null;
  private fromChest = false;
  // the preview dog and his equipped pieces, for the per-frame bob follow
  private previewDog: Phaser.GameObjects.Sprite | undefined;
  private previewItems: Partial<Record<Slot, WardrobeItem>> = {};
  private previewAnimated = false;
  private previewBreed = '';
  private previewScale = PREV_SCALE;

  constructor() {
    super('Wardrobe');
  }

  init(data?: { fromShop?: string; fromChest?: boolean }): void {
    // explicit data every time: Phaser keeps a scene's last start data when
    // a start passes none, so an old visit must not leak into a new one
    this.fromShop = data?.fromShop ?? null;
    this.fromChest = data?.fromChest ?? false;
  }

  preload(): void {
    if (!dogPackEnabled()) return;
    // scope the load to just this save's dog: a full pack is 48 x 8 sheets
    const loaded = loadSave();
    const dogs = loaded ? [dogForSave(loaded.save.coat, loaded.save.dog)] : [];
    preloadDogPack(this, dogs);
    // the dog's happy portrait keeps him company in the corner
    preloadPortraits(this, dogs, ['happy']);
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
    this.slot = 'hat';
    this.tabs = [];
    this.previews = {};
    this.previewDog = undefined;
    this.previewItems = {};
    this.previewAnimated = false;

    ensureAllTextures(this);
    ensureWardrobeTextures(this);

    // --- cosy backdrop: the player's own house colours, same as Home ---
    ensureHouseTextures(this);
    const hh = loaded.save.house;
    this.add
      .tileSprite(0, 0, 480, FLOOR_Y, houseTexture('wall', hh.wall))
      .setOrigin(0, 0);
    // double scale, same big tiles as the Home room
    this.add
      .tileSprite(0, FLOOR_Y, 240, (320 - FLOOR_Y) / 2, houseTexture('floor', hh.floor))
      .setOrigin(0, 0)
      .setScale(2);
    this.add.rectangle(0, FLOOR_Y - 4, 480, 4, 0xc98a5a).setOrigin(0, 0);

    uiText(this, 240, 14, 'Wardrobe', {
      fontFamily: 'monospace',
      fontSize: '16px',
      color: '#5a4032',
      fontStyle: 'bold',
    })
      .setOrigin(0.5, 0)
      .setDepth(40);

    // --- the model: Crumpet, wearing whatever is equipped ---
    const save = loadSave()!.save;
    const usePack = dogPackEnabled();
    const breed = dogForSave(save.coat, save.dog);
    if (usePack) ensureDogAnims(this, [breed]);

    // a little portrait of the dog, tucked into the free top-left corner
    if (usePack) {
      this.add.image(34, 36, portraitKey(breed)).setDepth(40);
    }

    this.add
      .image(PREV_X, PREV_Y + 2, 'rug')
      .setScale(3)
      .setDepth(1);
    if (usePack) {
      // the pack dog is a side-view sprite with the same on-screen body
      // height as the old rig at PREV_SCALE; its clothing uses the pack
      // anchors (placementFor) since he is drawn in profile. He faces right,
      // the way he faces the shop counter too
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

    // --- slot tabs ---
    const slots: [Slot, string][] = [
      ['hat', 'Hats'],
      ['jumper', 'Jumpers'],
      ['collar', 'Collars'],
    ];
    // The tabs stack left-aligned to the grid's left edge (first cell
    // centred at 268, 56 wide) with even gaps between them. Fixed centre
    // spacing left ragged gaps, since the label widths differ.
    const gridLeft = 268 - 28;
    let tabLeft = gridLeft;
    slots.forEach(([s, label]) => {
      const text = uiText(this, 0, 62, label, {
        fontFamily: 'monospace',
        fontSize: '11px',
        color: '#5a4032',
        fontStyle: 'bold',
        backgroundColor: '#fff7ef',
        padding: { x: 7, y: 4 },
      })
        .setOrigin(0.5)
        .setDepth(40)
        .setInteractive({ useHandCursor: true });
      text.setX(tabLeft + text.width / 2);
      tabLeft += text.width + 8;
      text.on('pointerdown', () => {
        sfx.click();
        this.slot = s;
        this.refreshTabs();
        this.refreshCells();
      });
      this.tabs.push({ slot: s, text });
    });

    this.gridLayer = this.add.layer().setDepth(40);

    makeButton(
      this,
      45,
      300,
      70,
      30,
      { texture: 'icon_house', scale: 1 },
      'Back',
      () => {
        writeSave(loadSave()!.save);
        sfx.click();
        // explicit data: Phaser keeps a scene's last data when a start
        // passes none, so this must say where we are going out loud. A visit
        // from a shop's chest returns to that shop's counter; the home
        // wardrobe walks back through its own door.
        if (this.fromShop) {
          this.scene.start('ShopInterior', {
            shop: this.fromShop,
            fromChest: this.fromChest,
          });
        } else {
          this.scene.start('Home', { fromChest: true });
        }
      }
    );

    this.refreshTabs();
    this.refreshCells();
    this.refreshPreview();
    fitCamera(this);
  }

  private refreshTabs(): void {
    for (const t of this.tabs) {
      const active = t.slot === this.slot;
      t.text.setColor(active ? '#fff7ef' : '#5a4032');
      t.text.setBackgroundColor(active ? '#8a5a30' : '#fff7ef');
    }
  }

  private refreshCells(): void {
    this.gridLayer.removeAll(true);
    const save = loadSave()!.save;
    const level = bondProgress(save.bondXp).level;
    // the wardrobe only ever shows what has been bought: the high street's
    // shops are where the rest are found, priced by Bond rung
    const bought = save.bought ?? [];
    const items = itemsForSlot(this.slot).filter((i) => bought.includes(i.id));

    if (items.length === 0) {
      // the empty drawer: a kind word pointing at the high street, in the
      // same voice as the rest of the game. Centred over the grid's own
      // footprint (the cells span 240 to 452) and pushed right of the dog,
      // so a large breed standing on the rug never underlays the text
      const msg = uiText(
        this,
        332,
        150,
        'Nothing in this drawer yet.\nThe high street shops have lovely things\nwaiting to be bought!',
        {
          fontFamily: 'monospace',
          fontSize: '9px',
          color: '#8a6a52',
          align: 'center',
        }
      )
        .setOrigin(0.5)
        .setDepth(40);
      this.gridLayer.add(msg);
      return;
    }

    items.forEach((item: WardrobeItem, i: number) => {
      const col = i % 3;
      const row = Math.floor(i / 3);
      const cx = 268 + col * 64;
      const cy = 116 + row * 76;
      const unlocked = level >= item.level;
      const equipped = save.outfit[item.slot] === item.id;

      const bg = this.add
        .rectangle(cx, cy, 56, 64, equipped ? 0xd9ecc8 : 0xfff7ef, 1)
        .setStrokeStyle(2, equipped ? 0x7fc95f : 0xc9a06a)
        .setInteractive({ useHandCursor: true })
        .on('pointerdown', () => {
          if (!unlocked) {
            sfx.click();
            this.flashLock(item.level);
            return;
          }
          sfx.click();
          const s = loadSave()!.save;
          s.outfit[item.slot] = equipped ? null : item.id;
          writeSave(s);
          this.refreshCells();
          this.refreshPreview();
        });
      this.gridLayer.add(bg);

      // accessory icon, scaled to fit the cell. textureFor, not the raw id:
      // the jumpers shed their front-facing grids, so their icon is the
      // side-on pack art (a raw item.id lookup would hand back the missing
      // texture placeholder)
      const iconKey = textureFor(item, false);
      const src = this.textures
        .get(iconKey)
        .getSourceImage() as HTMLCanvasElement;
      const icon = this.add
        .image(cx, cy - 7, iconKey)
        .setScale(Math.min(40 / src.width, 30 / src.height))
        .setAlpha(unlocked ? 1 : 0.35);
      this.gridLayer.add(icon);

      // uiText, not add.text: high-res zoom-matched rasterisation like the
      // rest of the UI (raw text at 8px went blurry on desktop). Long names
      // wrap inside the cell so they never touch the frame. The wrap is done
      // by hand and every line gets its own centred Text: Phaser's wordWrap
      // align only centres lines within the longest line's width, which
      // reads as left-aligned. One line, one origin-0.5 Text, always centred.
      const color = unlocked ? '#5a4032' : '#b9a89a';
      const lines = this.wrapLabel(unlocked ? item.label : `Lv ${item.level}`, 52);
      lines.forEach((ln, i) => {
        const label = uiText(this, cx, cy + 10 + i * 10, ln, {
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
    });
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
    const t = uiText(this, 240, 86, `Reach bond level ${level} to unlock!`, {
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

  /** Re-dress the preview dog with the currently equipped pieces. */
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
      const item = itemById(save.outfit[slot]);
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
}
