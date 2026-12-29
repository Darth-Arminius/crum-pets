import * as Phaser from 'phaser';
import { sfx } from '../game/audio';
import { loadSave } from '../game/state';
import { ensureAllTextures, fitCamera, uiText } from '../game/ui';
import { ensureTownTextures, TOWN_SHOPS, townAwningTexture, townShopTexture } from '../game/town';
import { addSprite } from '../pixelart/renderer';
import { mapPlaqueGrid, PALETTE } from '../pixelart/sprites';
import { dogForSave } from '../v3/dogpack';
import { preloadPortraits, portraitKey } from '../v3/portraits';

/** The three places the world map knows about. */
export type Place = 'Home' | 'Park' | 'Street';

interface PlaceMeta {
  /** Centre x of the location on the 480-wide map. */
  x: number;
  /** Label under the road. */
  label: string;
  /** The scene this place loads. */
  scene: string;
  /** Where the dog portrait hovers: just above the location's tallest point. */
  markerY: number;
  /** The y of the icon's top edge, where the hover globe lands. */
  topY: number;
}

/**
 * Where each place sits. The road runs along y=232..248 and every location
 * stands on its top edge (y=232); the beach band takes the top 40 pixels.
 * markerY leaves a small gap above the icon so the hovering portrait never
 * touches the roofline, and topY is where the hover globe pops in.
 */
const PLACES: Record<Place, PlaceMeta> = {
  Street: { x: 78, label: 'High Street', scene: 'Street', markerY: 149, topY: 177 },
  Home: { x: 240, label: 'Home', scene: 'Home', markerY: 139, topY: 167 },
  Park: { x: 402, label: 'Park', scene: 'Park', markerY: 152, topY: 180 },
};

/** The y the portrait slides along while travelling between places. */
const ROAD_Y = 240;

/** The shop row and the house are both drawn small so the street stays modest
 * and the two breathe apart, with the house holding the middle. */
const SHOP_SCALE = 0.65;
const HOUSE_SCALE = 2.25;

/** The hovering portrait is a tad smaller than the 48px source art. */
const PORTRAIT_SCALE = 0.85;

/**
 * The world map (v4): a cosy bird's-eye strip of countryside where the player
 * picks where to go. The beach and the sea take the north edge, the house sits
 * in the middle, the park to the right and the high street flush against the
 * left edge, all linked by one little road. The dog's portrait hovers and
 * bobs over wherever the player currently is; hovering a place pops a little
 * globe over it, and clicking sends the portrait travelling along the road,
 * with the destination's scene loading once it arrives. Clicking the place
 * you're already at is the "back" button and drops you straight back into
 * that scene.
 *
 * Opened by the house's front door, the park's signpost, and the high street's
 * bus stop. Reached in dev via the #map hash.
 */
export class WorldMapScene extends Phaser.Scene {
  private current: Place = 'Home';
  private breed = 'dachshund-1';
  private marker!: Phaser.GameObjects.Image;
  private globe!: Phaser.GameObjects.Image;
  private bob: Phaser.Tweens.Tween | null = null;
  private travelling = false;

  constructor() {
    super('World');
  }

  init(data?: { from?: Place }): void {
    this.current = data?.from ?? 'Home';
    this.travelling = false;
  }

  preload(): void {
    const loaded = loadSave();
    this.breed = loaded ? dogForSave(loaded.save.coat, loaded.save.dog) : 'dachshund-1';
    // the calm face: eyes open, the neutral every-day look, since the big
    // closed-eyed happy one is used all over the rest of the game
    preloadPortraits(this, [this.breed], ['calm']);
  }

  create(): void {
    sfx.startMusic('park');
    ensureAllTextures(this);
    ensureTownTextures(this);

    // --- the countryside ---
    this.add.tileSprite(0, 0, 480, 320, 'grass').setOrigin(0, 0);
    // the beach and the sea along the north edge
    this.add.tileSprite(0, 0, 480, 40, 'map_beach').setOrigin(0, 0);
    // a starfish or two and a couple of shells scattered over the sand
    const dressing: [string, number, number][] = [
      ['map_star', 90, 32],
      ['map_shell', 210, 28],
      ['map_star', 350, 34],
      ['map_shell', 440, 26],
    ];
    for (const [tex, x, y] of dressing) {
      this.add.image(x, y, tex).setOrigin(0.5, 1).setDepth(1);
    }
    // the one road every place hangs off
    this.add.tileSprite(0, 232, 480, 16, 'town_road').setOrigin(0, 0).setDepth(1);

    // --- scenery scattered over the lawn, clear of the locations and road ---
    const decor: [string, number, number][] = [
      ['tree', 36, 122],
      ['tree', 322, 116],
      ['bush_bloom', 150, 118],
      ['bush', 452, 122],
      ['flower', 120, 70],
      ['flower', 250, 62],
      ['flower', 390, 68],
      ['flower', 60, 296],
      ['flower', 170, 286],
      ['flower', 300, 298],
      ['flower', 432, 288],
    ];
    for (const [tex, x, y] of decor) {
      this.add.image(x, y, tex).setOrigin(0.5, 1).setScale(2).setDepth(2);
    }

    // --- the three places ---
    this.buildStreet();
    this.buildHome();
    this.buildPark();
    for (const place of Object.keys(PLACES) as Place[]) {
      // each label sits on its own little plaque: a cream card in a rounded
      // wooden frame, the poem window's card dressed as map signage. The
      // grass texture fights the type, and the frame gives the name a place
      // of its own
      const label = uiText(this, PLACES[place].x, 260, PLACES[place].label, {
        fontFamily: 'monospace',
        fontSize: '10px',
        fontStyle: 'bold',
        color: '#5a4032',
      })
        .setOrigin(0.5)
        .setDepth(6);
      // the frame is baked to the label's own width at the map's 2x pixel
      // scale, so every plaque keeps the same chunky stroke
      const w = Math.max(12, Math.ceil((label.width + 18) / 2));
      const key = `map_plaque_${w}`;
      addSprite(this, key, mapPlaqueGrid(w), PALETTE);
      this.add.image(PLACES[place].x, 260, key).setScale(2).setDepth(5);
    }

    // --- the hover globe and the dog's portrait ---
    this.globe = this.add.image(0, 0, 'globe').setVisible(false).setDepth(25);
    const meta = PLACES[this.current];
    this.marker = this.add
      .image(meta.x, meta.markerY, portraitKey(this.breed, 'calm'))
      .setScale(PORTRAIT_SCALE)
      .setDepth(20);
    this.startBob();

    fitCamera(this);
  }

  /**
   * The high street: the whole shop row, each front keeping its own colours
   * exactly as it stands on the street itself, standing flush with the left
   * edge of the map. One invisible zone covers the row so the hover and the
   * click treat the street as a single place.
   */
  private buildStreet(): void {
    const top = 232 - 84 * SHOP_SCALE;
    TOWN_SHOPS.forEach((shop, i) => {
      // the first front starts hard against the left edge, the row marches on
      const cx = (i + 0.5) * 60 * SHOP_SCALE;
      this.add.image(cx, 232, townShopTexture(shop.id)).setOrigin(0.5, 1).setScale(SHOP_SCALE).setDepth(3);
      // the awning hangs from the facade's sign band, as it does in the scene
      this.add.image(cx, top + 32 * SHOP_SCALE, townAwningTexture(shop.id))
        .setOrigin(0.5, 0)
        .setScale(SHOP_SCALE)
        .setDepth(4);
    });
    // a little breathing room around the row for the hover and the click
    this.add
      .zone(PLACES.Street.x, (top + 232) / 2, 170, 232 - top + 10)
      .setInteractive({ useHandCursor: true })
      .on('pointerover', () => this.showGlobe('Street'))
      .on('pointerout', () => this.hideGlobe())
      .on('pointerdown', () => this.pick('Street'));
  }

  private buildHome(): void {
    this.add
      .image(PLACES.Home.x, 232, 'map_home')
      .setOrigin(0.5, 1)
      .setScale(HOUSE_SCALE)
      .setDepth(3)
      .setInteractive({ useHandCursor: true })
      .on('pointerover', () => this.showGlobe('Home'))
      .on('pointerout', () => this.hideGlobe())
      .on('pointerdown', () => this.pick('Home'));
  }

  private buildPark(): void {
    this.add
      .image(PLACES.Park.x, 232, 'map_park')
      .setOrigin(0.5, 1)
      .setScale(2)
      .setDepth(3)
      .setInteractive({ useHandCursor: true })
      .on('pointerover', () => this.showGlobe('Park'))
      .on('pointerout', () => this.hideGlobe())
      .on('pointerdown', () => this.pick('Park'));
  }

  /** The gentle hover the portrait keeps while the player decides. */
  private startBob(): void {
    this.bob = this.tweens.add({
      targets: this.marker,
      y: PLACES[this.current].markerY - 4,
      duration: 900,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut',
    });
  }

  /** The little globe pops in over a place while the pointer rests on it. */
  private showGlobe(place: Place): void {
    const meta = PLACES[place];
    // over the icon normally, but over the portrait when that place is where
    // the player already is, so the two never overlap
    const y = place === this.current ? meta.markerY - 40 : meta.topY - 12;
    this.tweens.killTweensOf(this.globe);
    this.globe.setPosition(meta.x, y).setVisible(true).setScale(0);
    this.tweens.add({ targets: this.globe, scale: 1, duration: 160, ease: 'Back.easeOut' });
  }

  private hideGlobe(): void {
    this.tweens.killTweensOf(this.globe);
    this.globe.setVisible(false);
  }

  /**
   * A place was clicked: if it's where the player already is, that's the back
   * button and we drop straight into the scene; otherwise the portrait sets
   * off along the road.
   */
  private pick(dest: Place): void {
    if (this.travelling) return;
    sfx.click();
    this.hideGlobe();
    if (dest === this.current) {
      this.scene.start(PLACES[dest].scene);
      return;
    }
    this.travel(dest);
  }

  /**
   * The portrait hops down to the road, glides across and hops back up, then
   * rests a beat before the destination loads. The eases are kept soft and
   * the whole leg is slow: this is the journey the player just asked for.
   */
  private travel(dest: Place): void {
    this.travelling = true;
    this.bob?.remove();
    this.bob = null;
    const from = PLACES[this.current];
    const to = PLACES[dest];
    const dist = Math.abs(to.x - from.x);
    this.tweens.add({
      targets: this.marker,
      y: ROAD_Y,
      duration: 420,
      ease: 'Sine.easeIn',
      onComplete: () => {
        this.tweens.add({
          targets: this.marker,
          x: to.x,
          duration: 600 + dist * 2.2,
          ease: 'Sine.easeInOut',
          onComplete: () => {
            this.tweens.add({
              targets: this.marker,
              y: to.markerY,
              duration: 420,
              ease: 'Sine.easeOut',
              onComplete: () => this.time.delayedCall(350, () => this.arrive(dest)),
            });
          },
        });
      },
    });
  }

  /** The portrait has arrived: load the destination's scene. */
  private arrive(dest: Place): void {
    if (dest === 'Home') this.scene.start('Home', { fromDoor: true });
    else if (dest === 'Park') this.scene.start('Park');
    // an explicit empty object: Phaser keeps the last start data when a
    // start passes none, so this clears any stale arrival flag Street would
    // otherwise replay (e.g. a fromShop from a shop exit)
    else this.scene.start('Street', {});
  }
}