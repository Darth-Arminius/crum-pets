import * as Phaser from 'phaser';
import { sfx } from '../game/audio';
import { growthScale, loadSave, type SaveData } from '../game/state';
import {
  ensureAllTextures,
  ensurePetTexture,
  fitCamera,
  PetController,
  uiText,
} from '../game/ui';
import {
  ensureTownTextures,
  TOWN_SHOPS,
  townDoorBigOpenTexture,
  townDoorBigTexture,
  townRugTexture,
  townWallTexture,
  townWindowTexture,
  type TownShop,
} from '../game/town';
import {
  dogForSave,
  dogIdleKey,
  dogPackEnabled,
  dogScale,
  ensureDogAnims,
} from '../v3/dogpack';

/** Where the wall meets the boards: the same floor line the house uses. */
const FLOOR_Y = 208;
/**
 * The door stands on the left, a little off the corner: entering the shop
 * flips the view, so the facade's right-hand door lives on this side inside.
 */
const DOOR_X = 54;
/** The wide window spans most of the wall, equal gaps to the door and the right wall. */
const WINDOW_X = 282;
/**
 * The counter's far end tucks up under the window sill: it starts a couple
 * of pixels above the sill's bottom edge and sits a depth below the window,
 * so the sill hides the join and the counter reads as running straight up
 * into the window. The near end stops short of the front of the room,
 * leaving a gap the shopkeeper can pass through.
 */
const COUNTER_Y = 182;
/** The dog's default spot: on the rug, a little in from the left wall. */
const DOG_X = 150;
const DOG_Y = 272;
/** The threshold: where the dog stands when the door is used. */
const THRESHOLD_X = DOOR_X;
const THRESHOLD_Y = 232;

/**
 * One skeleton shop interior, shared by all four storefronts for now. Each
 * shop launches its own instance ({ shop: id }) so they can be styled apart
 * later; today they differ only in colour: the wall is the house's panelling
 * tile in the shop's own wall colours, the rug wears the awning stripes, and
 * the door and window are the facade's own pixels, recoloured per shop.
 *
 * The choreography mirrors the house door: the street opens the shop door
 * (creak) and trots the dog to it, this scene picks up with the door still
 * open, the dog walks to his default spot, and the door clicks shut behind
 * him. Clicking the door opens it again (creak), the dog trots to the
 * threshold, and the high street loads with the door open behind him.
 */
export class ShopInteriorScene extends Phaser.Scene {
  private pet!: PetController;
  private shop!: TownShop;
  private save: SaveData | null = null;
  private shopId: string | null = null;
  /** Guards the arrival and exit walks: no door clicks mid-trot. */
  private busy = false;
  private doorImg!: Phaser.GameObjects.Image;
  private exitHint!: Phaser.GameObjects.Image;

  constructor() {
    super('ShopInterior');
  }

  init(data?: { shop?: string }): void {
    this.shopId = data?.shop ?? null;
    // the #street route is a dev entrance, so this copes with no save
    this.save = loadSave()?.save ?? null;
  }

  create(): void {
    sfx.startMusic('park');

    // which shop on the high street sent us in; the first is the safe default
    this.shop = TOWN_SHOPS.find((s) => s.id === this.shopId) ?? TOWN_SHOPS[0];

    ensureAllTextures(this);
    ensureTownTextures(this);

    // --- the room: the house's own shell in the shop's colours ---
    // the wall is the house's panelling tile recoloured with the shop's wall
    // pair, so the room reads as the same shop seen from inside
    this.add.tileSprite(0, 0, 480, FLOOR_Y, townWallTexture(this.shop.id)).setOrigin(0, 0);
    // the floor is the playroom oak, drawn at double scale like the house
    this.add
      .tileSprite(0, FLOOR_Y, 240, (320 - FLOOR_Y) / 2, 'floor')
      .setOrigin(0, 0)
      .setScale(2);
    // the kick line where wall meets boards, the same warm wood the house wears
    this.add.rectangle(0, FLOOR_Y - 4, 480, 4, 0xc98a5a).setOrigin(0, 0);
    // a string of little flags across the top of the wall
    this.add.tileSprite(0, 0, 480, 5, 'bunting').setOrigin(0, 0).setDepth(1);

    // --- the facade, seen from inside ---
    // the big display window and the door are the facade's own pixels, so
    // stepping in is a continuation of the street, not a cut to another
    // room. The room is the facade seen up close, so both are drawn a scale
    // larger than the street: the window is widened until it takes most of
    // the wall, and the door carries the street door's tall transom. Tops
    // level at y=52, the door standing on the floor line.
    this.add
      .image(WINDOW_X, 52, townWindowTexture(this.shop.id))
      .setOrigin(0.5, 0)
      .setScale(3)
      .setDepth(2);
    // the door: the street left it open behind him, so it starts open and
    // only clicks shut once he has settled on his rug (see the arrival walk)
    this.doorImg = this.add
      .image(DOOR_X, FLOOR_Y, townDoorBigOpenTexture(this.shop.id))
      .setOrigin(0.5, 1)
      .setScale(3)
      .setDepth(2)
      .setInteractive({ useHandCursor: true })
      .on('pointerdown', () => void this.goDoor());
    // the little shops pop over the door on hover: it's the way back to the street
    this.exitHint = this.add.image(DOOR_X, 22, 'icon_shops').setScale(2).setDepth(30).setVisible(false);
    this.doorImg.on('pointerover', () => this.exitHint.setVisible(true));
    this.doorImg.on('pointerout', () => this.exitHint.setVisible(false));
    // the shop's name high on the wall above the door, in its sign colour
    uiText(this, DOOR_X, 48, this.shop.label, {
      fontFamily: 'monospace',
      fontSize: '10px',
      fontStyle: 'bold',
      color: this.shop.sign,
    })
      .setOrigin(0.5, 1)
      .setDepth(3);

    // --- the furniture ---
    // the rug wears the awning's stripe colours, stamped under the dog's spot
    this.add
      .image(DOG_X, 276, townRugTexture(this.shop.id))
      .setOrigin(0.5, 0.5)
      .setScale(4)
      .setDepth(1);
    // the counter divides the room: the dog's side on the left, the
    // shopkeeper's side on the right. It stands on the window's middle
    // mullion, tucked up just under the sill with a gap at the near end
    // to walk through. Pupcakes keeps its floor open.
    if (this.shop.id !== 'pupcakes') {
      // a depth below the window (2) so the sill draws over the counter's top
      // edge and the tuck reads as one clean join
      this.add.image(WINDOW_X, COUNTER_Y, 'town_counter_long').setOrigin(0.5, 0).setScale(2).setDepth(1);
    }

    // --- the dog ---
    const usePack = dogPackEnabled();
    const breed = this.save ? dogForSave(this.save.coat, this.save.dog) : 'dachshund-1';
    if (usePack) ensureDogAnims(this, [breed]);
    const petTex = usePack
      ? dogIdleKey(breed)
      : ensurePetTexture(this, this.save?.coat ?? 'golden');
    // he steps in at the threshold, the door still open behind him
    this.pet = new PetController(
      this,
      THRESHOLD_X,
      THRESHOLD_Y,
      petTex,
      usePack
        ? dogScale(breed, this.save ? growthScale(this.save) : 1)
        : 4 * (this.save ? growthScale(this.save) : 1),
      { animated: usePack, breed },
    );
    this.pet.setOutfit(this.save?.outfit ?? { hat: null, jumper: null, collar: null });

    // the arrival: he trots from the threshold to his rug, and only once he
    // has settled does the door click shut behind him. The creak already
    // sounded on the street, where the door swung open for him.
    this.busy = true;
    void this.pet
      .walkTo(DOG_X, DOG_Y, 1200)
      .then(() => {
        this.busy = false;
        this.doorImg.setTexture(townDoorBigTexture(this.shop.id));
        sfx.doorClose();
      });

    fitCamera(this);
  }

  /**
   * The way out: the door opens (creak), the dog trots to the threshold, and
   * the high street loads with the door still open behind him.
   */
  private async goDoor(): Promise<void> {
    if (this.busy) return;
    this.busy = true;
    this.exitHint.setVisible(false);
    sfx.doorOpen();
    this.doorImg.setTexture(townDoorBigOpenTexture(this.shop.id));
    await this.pet.walkTo(THRESHOLD_X, THRESHOLD_Y, 900);
    this.scene.start('Street', { fromShop: this.shop.id });
  }

  update(time: number): void {
    this.pet.update(time);
  }
}