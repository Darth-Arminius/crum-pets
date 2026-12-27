import * as Phaser from 'phaser';
import { sfx } from '../game/audio';
import {
  DEFAULT_HOUSE,
  ensureHouseTextures,
  houseTexture,
  presetsForSlot,
  type HouseSlot,
} from '../game/house';
import { bondProgress, loadSave, writeSave } from '../game/state';
import { ensureAllTextures, fitCamera, makeButton, uiText } from '../game/ui';

const FLOOR_Y = 208;
const PET_HOME_X = 200;

/**
 * Decorate: pick the walls, floor and rug. Every finish is free from the
 * start — decorating the house is never gated behind bond. Changes apply
 * to the home immediately.
 */
export class DecorateScene extends Phaser.Scene {
  private wallTile!: Phaser.GameObjects.TileSprite;
  private floorTile!: Phaser.GameObjects.TileSprite;
  private rugImg!: Phaser.GameObjects.Image;
  private swatches: {
    slot: HouseSlot;
    id: string;
    bg: Phaser.GameObjects.Rectangle;
    lockText: Phaser.GameObjects.Text;
  }[] = [];

  constructor() {
    super('Decorate');
  }

  create(): void {
    const loaded = loadSave();
    if (!loaded) {
      this.scene.start('Adoption');
      return;
    }
    const save = loaded.save;
    const level = bondProgress(save.bondXp).level;

    // Reset per-visit state — scenes are singletons and these fields would
    // otherwise hold destroyed game objects from the previous visit.
    this.swatches = [];

    ensureAllTextures(this);
    ensureHouseTextures(this);

    // --- the room, dressed with the current picks ---
    this.wallTile = this.add
      .tileSprite(0, 0, 480, FLOOR_Y, houseTexture('wall', save.house.wall))
      .setOrigin(0, 0);
    // double scale so the tiles read big, matching the Home room
    this.floorTile = this.add
      .tileSprite(0, FLOOR_Y, 240, (320 - FLOOR_Y) / 2, houseTexture('floor', save.house.floor))
      .setOrigin(0, 0)
      .setScale(2);
    this.add.rectangle(0, FLOOR_Y - 4, 480, 4, 0xc98a5a).setOrigin(0, 0);
    this.add.tileSprite(0, 0, 480, 5, 'bunting').setOrigin(0, 0).setDepth(1);
    this.add.image(40, 58, 'window').setOrigin(0, 0).setScale(2);
    this.add.image(80, 176, 'fern').setOrigin(0.5, 1).setScale(1.5).setDepth(4);
    this.rugImg = this.add
      .image(PET_HOME_X, 276, houseTexture('rug', save.house.rug))
      .setScale(4)
      .setDepth(1);
    this.add.image(80, 224, 'chest').setOrigin(0.5, 1).setScale(2.5).setDepth(3);
    // the bathroom sign, same spot as in the home room
    this.add.image(30, 158, 'bath_sign').setScale(2).setDepth(2);
    this.add.image(396, 272, 'bed').setOrigin(0.5, 1).setScale(2).setDepth(2);
    this.add.image(440, 208, 'door').setOrigin(0.5, 1).setScale(3).setDepth(2);
    this.add.image(340, 290, 'pull_toy').setScale(2).setDepth(4);

    uiText(this, 240, 14, 'Decorate', {
      fontFamily: 'monospace',
      fontSize: '16px',
      color: '#5a4032',
      fontStyle: 'bold',
    })
      .setOrigin(0.5, 0)
      .setDepth(60);
    uiText(this, 240, 35, `All finishes are free, make it your home`, {
      fontFamily: 'monospace',
      fontSize: '9px',
      color: '#8a6a52',
    })
      .setOrigin(0.5, 0)
      .setDepth(60);

    // --- swatch card ---
    const dim = this.add
      .rectangle(240, 160, 480, 320, 0x2a1e2f, 0.35)
      .setDepth(50);
    const card = this.add
      .rectangle(240, 170, 440, 236, 0xfff7ef, 1)
      .setDepth(51);
    card.setStrokeStyle(3, 0xc9a06a);

    const rows: { slot: HouseSlot; label: string; y: number }[] = [
      { slot: 'wall', label: 'Walls', y: 96 },
      { slot: 'floor', label: 'Floor', y: 154 },
      { slot: 'rug', label: 'Rug', y: 212 },
    ];
    for (const row of rows) {
      uiText(this, 62, row.y, row.label, {
        fontFamily: 'monospace',
        fontSize: '11px',
        color: '#5a4032',
        fontStyle: 'bold',
      })
        .setOrigin(0.5)
        .setDepth(52);

      presetsForSlot(row.slot).forEach((preset, i) => {
        const cx = 140 + i * 56;
        const unlocked = level >= preset.level;
        const bg = this.add
          .rectangle(
            cx,
            row.y,
            40,
            40,
            Phaser.Display.Color.HexStringToColor(preset.swatch).color,
            1
          )
          .setStrokeStyle(2, 0xc9a06a)
          .setDepth(52)
          .setAlpha(unlocked ? 1 : 0.35)
          .setInteractive({ useHandCursor: true })
          .on('pointerdown', () => {
            if (!unlocked) {
              sfx.click();
              this.flashLock(preset.level);
              return;
            }
            sfx.click();
            const s = loadSave()!.save;
            s.house[row.slot] = preset.id;
            writeSave(s);
            this.applyPicks();
            this.refreshSwatches();
          });
        const lockText = uiText(
          this,
          cx,
          row.y + 26,
          unlocked ? '' : `Lv ${preset.level}`,
          {
            fontFamily: 'monospace',
            fontSize: '8px',
            color: '#5a4032',
          }
        )
          .setOrigin(0.5)
          .setDepth(53);
        this.swatches.push({ slot: row.slot, id: preset.id, bg, lockText });
      });
    }

    // bottom centre inside the swatch card, labelled Confirm (it saves):
    // card spans y 52..288; the rug row (with its Lv labels) ends at 238,
    // and the button (28px tall) is centred at 263 so the gap above it
    // (249..238) equals the gap below it (288..277): 11px each side.
    makeButton(
      this,
      240,
      263,
      84,
      28,
      { texture: 'icon_save', scale: 1 },
      'Confirm',
      () => {
        writeSave(loadSave()!.save);
        sfx.click();
        // explicit empty data clears any arrival flag left over from a
        // previous start (Phaser keeps the last data otherwise)
        this.scene.start('Home', {});
      }
    ).setDepth(60);

    this.refreshSwatches();
    fitCamera(this);
    void dim;
  }

  private applyPicks(): void {
    const h = loadSave()!.save.house ?? DEFAULT_HOUSE;
    this.wallTile.setTexture(houseTexture('wall', h.wall));
    this.floorTile.setTexture(houseTexture('floor', h.floor));
    this.rugImg.setTexture(houseTexture('rug', h.rug));
  }

  private refreshSwatches(): void {
    const save = loadSave()!.save;
    const level = bondProgress(save.bondXp).level;
    for (const s of this.swatches) {
      const preset = presetsForSlot(s.slot).find((p) => p.id === s.id)!;
      const unlocked = level >= preset.level;
      const equipped = save.house[s.slot] === s.id;
      s.bg.setStrokeStyle(2, equipped ? 0x7fc95f : 0xc9a06a);
      s.bg.setAlpha(unlocked ? 1 : 0.35);
      s.lockText.setText(unlocked ? '' : `Lv ${preset.level}`);
    }
  }

  private flashLock(level: number): void {
    const t = uiText(this, 240, 66, `Reach bond level ${level} to unlock!`, {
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
}
