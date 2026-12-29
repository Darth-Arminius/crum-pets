import * as Phaser from 'phaser';
import { sfx } from '../game/audio';
import { loadSave } from '../game/state';
import { ensureAllTextures, fitCamera, uiText } from '../game/ui';
import {
  ensureTownTextures,
  townAwningTexture,
  townShopTexture,
} from '../game/town';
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
}

/**
 * Where each place sits. The road runs along y=232..248; every location stands
 * on its top edge (y=232). markerY leaves a small gap above the icon so the
 * hovering portrait never touches the roofline.
 */
const PLACES: Record<Place, PlaceMeta> = {
  Street: { x: 78, label: 'High Street', scene: 'Street', markerY: 116 },
  Home: { x: 240, label: 'Home', scene: 'Home', markerY: 113 },
  Park: { x: 402, label: 'Park', scene: 'Park', markerY: 148 },
};

/** The y the portrait slides along while travelling between places. */
const ROAD_Y = 240;

/**
 * The world map (v4): a cosy bird's-eye strip of countryside where the player
 * picks where to go. The house sits in the middle, the park to the right, the
 * high street to the left, all linked by one little road. The dog's portrait
 * hovers and bobs over wherever the player currently is; clicking another
 * place sends the portrait travelling along the road, and the destination's
 * scene loads once it arrives. Clicking the place you're already at is the
 * "back" button and drops you straight back into that scene.
 *
 * Opened by the house's front door, the park's signpost, and the high street's
 * bus stop. Reached in dev via the #map hash.
 */
export class WorldMapScene extends Phaser.Scene {
  private current: Place = 'Home';
  private breed = 'dachshund-1';
  private marker!: Phaser.GameObjects.Image;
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
    preloadPortraits(this, [this.breed], ['happy']);
  }

  create(): void {
    sfx.startMusic('park');
    ensureAllTextures(this);
    ensureTownTextures(this);

    // --- the countryside ---
    this.add.tileSprite(0, 0, 480, 320, 'grass').setOrigin(0, 0);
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
      uiText(this, PLACES[place].x, 260, PLACES[place].label, {
        fontFamily: 'monospace',
        fontSize: '10px',
        fontStyle: 'bold',
        color: '#5a4032',
      })
        .setOrigin(0.5)
        .setDepth(5);
    }

    // --- the dog's portrait, hovering over wherever the player is ---
    const meta = PLACES[this.current];
    this.marker = this.add.image(meta.x, meta.markerY, portraitKey(this.breed)).setDepth(20);
    this.startBob();

    fitCamera(this);
  }

  /** The high street: the peach and red jumper shop from the street scene. */
  private buildStreet(): void {
    const { x } = PLACES.Street;
    this.add
      .image(x, 232, townShopTexture('jumpers'))
      .setOrigin(0.5, 1)
      .setScale(1)
      .setDepth(3)
      .setInteractive({ useHandCursor: true })
      .on('pointerdown', () => this.pick('Street'));
    // the awning hangs from the facade's sign band (rows 16-30 at scale 1)
    this.add.image(x, 180, townAwningTexture('jumpers')).setOrigin(0.5, 0).setScale(1).setDepth(4);
  }

  private buildHome(): void {
    // scale 3: the house is the map's centrepiece, so it stands a head
    // taller than the shop front next to it
    this.add
      .image(PLACES.Home.x, 232, 'map_home')
      .setOrigin(0.5, 1)
      .setScale(3)
      .setDepth(3)
      .setInteractive({ useHandCursor: true })
      .on('pointerdown', () => this.pick('Home'));
  }

  private buildPark(): void {
    this.add
      .image(PLACES.Park.x, 232, 'map_park')
      .setOrigin(0.5, 1)
      .setScale(2)
      .setDepth(3)
      .setInteractive({ useHandCursor: true })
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

  /**
   * A place was clicked: if it's where the player already is, that's the back
   * button and we drop straight into the scene; otherwise the portrait sets
   * off along the road.
   */
  private pick(dest: Place): void {
    if (this.travelling) return;
    sfx.click();
    if (dest === this.current) {
      this.scene.start(PLACES[dest].scene);
      return;
    }
    this.travel(dest);
  }

  /** The portrait hops down to the road, slides across, and hops back up. */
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
      duration: 220,
      ease: 'Quad.easeIn',
      onComplete: () => {
        this.tweens.add({
          targets: this.marker,
          x: to.x,
          duration: 300 + dist * 2,
          ease: 'Sine.easeInOut',
          onComplete: () => {
            this.tweens.add({
              targets: this.marker,
              y: to.markerY,
              duration: 220,
              ease: 'Quad.easeOut',
              onComplete: () => this.arrive(dest),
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
    else this.scene.start('Street');
  }
}