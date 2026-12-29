import * as Phaser from 'phaser';
import { sfx } from '../game/audio';
import { setFavicon } from '../game/favicon';
import { openSavePanel } from '../game/saveui';
import { ensureWardrobeTextures } from '../game/wardrobe';
import { ensureHouseTextures, houseTexture } from '../game/house';
import {
  care,
  DIRT_CLEAN,
  DIRT_VISIBLE,
  decayOnline,
  deleteSave,
  growthScale,
  loadSave,
  lowestNeed,
  NEED_FULL,
  treatReady,
  writeSave,
  type Needs,
  type SaveData,
} from '../game/state';
import {
  BondHearts,
  ButtonIcon,
  cuddleVisuals,
  ensureAllTextures,
  ensurePetSleepTexture,
  ensurePetTexture,
  fitCamera,
  giveTreat,
  makeButton,
  MuteToggle,
  NEED_ICONS,
  NeedBars,
  CoinsHud,
  PetController,
  uiText,
  uiTextRich,
} from '../game/ui';
import {
  addTutHighlight,
  drawTutDialog,
  nameParts,
  PARK_STEP_FROM,
  PARK_STEP_TO,
  TUT_STEPS,
} from '../game/tutorial';
import {
  dogForSave,
  dogIdleKey,
  dogPackEnabled,
  dogScale,
  ensureDogAnims,
  preloadDogPack,
} from '../v3/dogpack';
import { ensurePackFxAnims, fxBurst, packFxAnimKey, preloadPackFx } from '../v3/packfx';
import { preloadPortraits, portraitPop } from '../v3/portraits';

const FLOOR_Y = 208;
const PET_HOME_X = 200;
const PET_HOME_Y = 270;
const BED_X = 396; // bed centre
const BED_Y = 258; // feet level — nestled into the bed, not floating over it
// the wooden duck waits on the floor just left of the bed, and is the play
// action made flesh: click it and Crumpet comes over to fetch it
const DUCK_X = 340;
const DUCK_Y = 290;
// where Crumpet parks himself in front of the door before going out
const DOOR_X = 440;
const DOOR_WALK_Y = 232;
// and in front of the chest of drawers before the wardrobe opens
const CHEST_WALK_X = 128;
const CHEST_WALK_Y = 244;
// the bathroom sign hangs on the far-left wall, left of the chest: click it
// and Crumpet trots over to the edge before the washroom opens, and coming
// back from the bath he spawns at that same edge and walks home
const BATH_SIGN_X = 30;
const BATH_SIGN_Y = 158;
const BATH_WALK_X = 30;
const BATH_WALK_Y = 248;

/**
 * The cozy home: care for Crumpet — feed, water, wash, play, cuddle, sleep —
 * and head to the park for sniffing adventures.
 */
export class HomeScene extends Phaser.Scene {
  private save!: SaveData;
  private bars!: NeedBars;
  private coinsHud!: CoinsHud;
  private pet!: PetController;
  private nameText!: Phaser.GameObjects.Text;
  private hearts!: BondHearts;
  private bubble!: Phaser.GameObjects.Image;
  private foodBowl!: Phaser.GameObjects.Image;
  private waterBowl!: Phaser.GameObjects.Image;
  private bedImg!: Phaser.GameObjects.Image;
  private doorImg!: Phaser.GameObjects.Image;
  private bathSign!: Phaser.GameObjects.Image;
  private hintFood!: Phaser.GameObjects.Image;
  private hintWater!: Phaser.GameObjects.Image;
  private hintBed!: Phaser.GameObjects.Image;
  private hintDoor!: Phaser.GameObjects.Image;
  private hintDuck!: Phaser.GameObjects.Image;
  private hintShirt!: Phaser.GameObjects.Image;
  private hintBath!: Phaser.GameObjects.Image;
  private hintPet!: Phaser.GameObjects.Image;
  private fly: Phaser.GameObjects.Image | null = null;
  private saveBtn!: Phaser.GameObjects.Image;
  private paperBtn!: Phaser.GameObjects.Image;
  private decorBtn!: Phaser.GameObjects.Image;
  private treatBtn!: Phaser.GameObjects.Container;
  private duckImg!: Phaser.GameObjects.Image;
  private busy = false;
  private uiAccum = 0;
  /** Set once the player confirms a wipe: every autosave goes quiet. */
  private saveWiped = false;
  /** Objects of the start-fresh confirmation card (empty = not open). */
  private confirmObjs: Phaser.GameObjects.GameObject[] = [];
  // fetch: the ball pinned to Crumpet's mouth on the way home
  private carriedBall: Phaser.GameObjects.Image | null = null;
  // indoor play: the pull toy trailing behind him, joined to his jaws by
  // a thin string
  private pullToy: Phaser.GameObjects.Image | null = null;
  private pullString: Phaser.GameObjects.Line | null = null;
  /** True from the moment his jaws close on the string to the drop. */
  private toyHooked = false;
  private onVis = (): void => {
    if (document.visibilityState === 'hidden' && !this.saveWiped) writeSave(this.save);
  };

  constructor() {
    super('Home');
  }

  preload(): void {
    if (!dogPackEnabled()) return;
    // scope the load to just this save's dog: a full pack is 48 x 8 sheets
    const loaded = loadSave();
    const dogs = loaded ? [dogForSave(loaded.save.coat, loaded.save.dog)] : [];
    preloadDogPack(this, dogs);
    // the pack's effect strips and the dog's portrait ride along
    preloadPackFx(this);
    preloadPortraits(this, dogs, ['happy']);
  }

  /**
   * How Crumpet arrives in the room: through the door from the park, from
   * the chest after the wardrobe, or in at the far-left edge after the
   * washroom. Set from the scene data on every start, and cleared by any
   * start that passes its own (empty) data, because Phaser keeps the last
   * data when a start passes none.
   */
  private arrive: 'none' | 'door' | 'chest' | 'bath' = 'none';

  init(data?: { fromDoor?: boolean; fromChest?: boolean; fromBath?: boolean }): void {
    this.arrive = data?.fromDoor
      ? 'door'
      : data?.fromChest
        ? 'chest'
        : data?.fromBath
          ? 'bath'
          : 'none';
  }

  create(): void {
    const loaded = loadSave();
    if (!loaded) {
      this.scene.start('Adoption');
      return;
    }
    this.save = loaded.save;
    setFavicon();

    // Reset per-visit state — scenes are singletons; these arrays would
    // otherwise hold destroyed objects from the previous visit.
    this.poemObjs = [];
    this.toastObjs = [];

    sfx.startMusic('home');

    ensureAllTextures(this);
    // Ultimate Dog Pack rigs are the default; #legacy drops back to the
    // hand-built dog for comparison
    const usePack = dogPackEnabled();
    const breed = dogForSave(this.save.coat, this.save.dog);
    if (usePack) {
      ensureDogAnims(this, [breed]);
      ensurePackFxAnims(this);
    }
    const petTex = usePack ? dogIdleKey(breed) : ensurePetTexture(this, this.save.coat);
    this.petTexKey = petTex;

    // --- room ---
    ensureHouseTextures(this);
    const hh = this.save.house;
    this.add
      .tileSprite(0, 0, 480, FLOOR_Y, houseTexture('wall', hh.wall))
      .setOrigin(0, 0);
    // the floor tile is drawn at double scale so the tiles read big and
    // cosy, the way the pack's playroom floor does
    this.add
      .tileSprite(0, FLOOR_Y, 240, (320 - FLOOR_Y) / 2, houseTexture('floor', hh.floor))
      .setOrigin(0, 0)
      .setScale(2);
    this.add.rectangle(0, FLOOR_Y - 4, 480, 4, 0xc98a5a).setOrigin(0, 0);
    // a string of little flags across the top of the wall
    this.add.tileSprite(0, 0, 480, 5, 'bunting').setOrigin(0, 0).setDepth(1);
    this.add.image(40, 58, 'window').setOrigin(0, 0).setScale(2);
    // a little fern in a rose pot, perched on the chest of drawers so it soaks
    // up the light from the window above
    this.add.image(80, 176, 'fern').setOrigin(0.5, 1).setScale(1.5).setDepth(4);
    // the bathroom sign: a little plaque on the far-left wall, left of the
    // chest, pointing the way to the washroom. Clicking it is bath time.
    this.bathSign = this.add
      .image(BATH_SIGN_X, BATH_SIGN_Y, 'bath_sign')
      .setScale(2)
      .setDepth(2);
    this.bathSign.setInteractive({ useHandCursor: true });
    this.bathSign.on('pointerdown', () => this.goBath());
    // framed heart — well right of the bond hearts, and it has a secret…
    this.frameImg = this.add
      .image(352, 72, 'frame')
      .setOrigin(0, 0)
      .setScale(2)
      .setDepth(2);
    this.frameImg.setInteractive({ useHandCursor: true });
    this.frameImg.on('pointerdown', () => this.showPoem());
    // the door to the park, set into the wall at the far right with a gap
    // at the edge so the wall still breathes. Taller than the window, the
    // way a real door is. Clicking it is walkies.
    this.doorImg = this.add
      .image(440, 208, 'door')
      .setOrigin(0.5, 1)
      .setScale(3)
      .setDepth(2);
    this.doorImg.setInteractive({ useHandCursor: true });
    this.doorImg.on('pointerdown', () => this.goDoor());
    // coming back from the park, the door still stands open behind him; it
    // clicks shut once he has trod home to his corner (see the arrival walk)
    if (this.arrive === 'door') {
      this.doorImg.setTexture('door_open');
      sfx.doorOpen();
    }
    this.bedImg = this.add
      .image(396, 272, 'bed')
      .setOrigin(0.5, 1)
      .setScale(2)
      .setDepth(2);
    // the wooden duck lives in the room now, parked on the floor to the
    // left of the bed: it is the play action, no button required
    this.duckImg = this.add
      .image(DUCK_X, DUCK_Y, 'pull_toy')
      .setScale(2)
      .setDepth(4);
    this.duckImg.setInteractive({ useHandCursor: true });
    this.duckImg.on('pointerdown', () => this.play());
    this.add
      .image(PET_HOME_X, 276, houseTexture('rug', hh.rug))
      .setOrigin(0.5, 0.5)
      .setScale(4)
      .setDepth(1);
    // the chest of drawers — opens the wardrobe, tucked under the window with
    // the fern keeping it company on top
    ensureWardrobeTextures(this);
    this.chest = this.add
      .image(80, 224, 'chest')
      .setOrigin(0.5, 1)
      .setScale(2.5)
      .setDepth(3);
    this.chest.setInteractive({ useHandCursor: true });
    this.chest.on('pointerdown', () => {
      if (this.busy) return;
      // Crumpet trots over to the chest first, so opening the wardrobe
      // reads as him fetching the clothes, not a menu popping up
      void (async () => {
        this.busy = true;
        // the bottom drawer slides open with the same wooden creak as the
        // doors: the chest announces the wardrobe trip, and it stays open
        // while he is in there
        this.chest.setTexture('chest_open');
        sfx.doorOpen();
        await this.pet.walkTo(CHEST_WALK_X, CHEST_WALK_Y, 800);
        writeSave(this.save);
        sfx.click();
        // explicit empty data: Phaser keeps a scene's last start data when a
        // start passes none, so the home wardrobe has to clear any fromShop
        // a shop chest visit left behind, or its Back would return to that
        // shop instead of home
        this.scene.start('Wardrobe', {});
      })();
    });
    // back from the wardrobe: the bottom drawer still stands open, waiting
    // to be shut once Crumpet has trod back to his rug
    if (this.arrive === 'chest') {
      this.chest.setTexture('chest_open');
    }
    // Bowls start empty; Feed/Water fill them and Crumpet comes over.
    this.foodBowl = this.add
      .image(64, 262, 'bowl_food_empty')
      .setOrigin(0.5, 1)
      .setScale(2)
      .setDepth(6);
    this.waterBowl = this.add
      .image(116, 268, 'bowl_water_empty')
      .setOrigin(0.5, 1)
      .setScale(2)
      .setDepth(6);

    // The room is the control panel: click the bowls, the bed, the dog.
    this.foodBowl
      .setInteractive({ useHandCursor: true })
      .on('pointerdown', () => this.feed());
    this.waterBowl
      .setInteractive({ useHandCursor: true })
      .on('pointerdown', () => this.water());
    this.bedImg
      .setInteractive({ useHandCursor: true })
      .on('pointerdown', () => this.sleep());

    // The bowls carry no labels on purpose: the room is the control panel,
    // and the hover hints (plus Feed/Water memory) carry the meaning. Labeling
    // one prop would mean labeling every prop.

    // hover hints: a little icon pops over whatever you can poke
    this.hintFood = this.add
      .image(64, 230, 'icon_feed')
      .setScale(1)
      .setDepth(30)
      .setVisible(false);
    this.hintWater = this.add
      .image(116, 236, 'icon_water')
      .setScale(1)
      .setDepth(30)
      .setVisible(false);
    this.hintBed = this.add
      .image(396, 204, 'icon_sleep')
      .setScale(1)
      .setDepth(30)
      .setVisible(false);
    // the door pops the little globe on hover: it's a way out to the wider
    // world now, not just a walk to the park
    this.hintDoor = this.add
      .image(440, 90, 'globe')
      .setScale(1)
      .setDepth(30)
      .setVisible(false);
    // the duck pops the ball over its head on hover, the game's little
    // promise of play, the same one the old Play button carried
    this.hintDuck = this.add
      .image(DUCK_X, DUCK_Y - 26, 'ball')
      .setScale(1)
      .setDepth(30)
      .setVisible(false);
    // the chest opens the wardrobe: a rose t-shirt pops over it on hover,
    // tucked beside the chest so the fern on top never blocks it
    this.hintShirt = this.add
      .image(112, 194, 'icon_shirt')
      .setScale(1)
      .setDepth(30)
      .setVisible(false);
    // the sign pops the wash icon over it on hover, the same promise the
    // old Wash button carried
    this.hintBath = this.add
      .image(BATH_SIGN_X, BATH_SIGN_Y - 28, 'icon_wash')
      .setScale(1)
      .setDepth(30)
      .setVisible(false);
    this.hintPet = this.add
      .image(0, 0, 'heart')
      .setScale(1)
      .setDepth(30)
      .setVisible(false);
    const hover = (
      obj: Phaser.GameObjects.Image,
      hint: Phaser.GameObjects.Image
    ) => {
      obj.on('pointerover', () => hint.setVisible(true));
      obj.on('pointerout', () => hint.setVisible(false));
    };
    hover(this.foodBowl, this.hintFood);
    hover(this.waterBowl, this.hintWater);
    hover(this.bedImg, this.hintBed);
    hover(this.doorImg, this.hintDoor);
    hover(this.duckImg, this.hintDuck);
    hover(this.chest, this.hintShirt);
    hover(this.bathSign, this.hintBath);

    // --- Crumpet! ---
    // arrivals: coming back from the park he starts at the door, back from
    // the wardrobe at the chest, and back from the washroom at the far-left
    // edge, then trots to his corner, so every trip bookends with a walk
    const start =
      this.arrive === 'door'
        ? { x: DOOR_X, y: DOOR_WALK_Y }
        : this.arrive === 'chest'
          ? { x: CHEST_WALK_X, y: CHEST_WALK_Y }
          : this.arrive === 'bath'
            ? { x: BATH_WALK_X, y: BATH_WALK_Y }
            : { x: PET_HOME_X, y: PET_HOME_Y };
    this.pet = new PetController(
      this,
      start.x,
      start.y,
      petTex,
      usePack ? dogScale(breed, growthScale(this.save)) : 4 * growthScale(this.save),
      { animated: usePack, breed },
    );
    this.pet.setOutfit(this.save.outfit);
    if (this.arrive !== 'none') {
      this.busy = true;
      void this.pet
        .walkTo(PET_HOME_X, PET_HOME_Y, 1200)
        .then(() => {
          this.busy = false;
          // home and settled: ease the door shut behind him
          if (this.arrive === 'door') {
            this.doorImg.setTexture('door');
            sfx.doorClose();
          }
          // and the chest: the drawer clicks shut behind him too
          if (this.arrive === 'chest') {
            this.chest.setTexture('chest');
            sfx.doorClose();
          }
        });
    }
    this.pet.setBodyInteractive();
    this.pet.img.on('pointerdown', () => {
      this.cuddle();
    });
    this.pet.img.on('pointerover', () => this.hintPet.setVisible(true));
    this.pet.img.on('pointerout', () => this.hintPet.setVisible(false));

    // --- top UI ---
    this.bars = new NeedBars(this, 10, 8);
    // the purse tucks under the food end of the bar row
    this.coinsHud = new CoinsHud(this, 10, 22, '#5a4032');
    this.nameText = uiText(this, 240, 28, '', {
      fontFamily: 'monospace',
      fontSize: '13px',
      color: '#5a4032',
      fontStyle: 'bold',
    })
      .setOrigin(0.5, 0)
      .setDepth(40);
    this.hearts = new BondHearts(this, 240, 46, () => this.bondUp());

    // Touch screens get bigger icon targets, but the spacing keeps the same
    // desktop rhythm: a big gap pushed the decorate icon down onto the top
    // of the park door.
    const touch = window.matchMedia('(pointer: coarse)').matches;
    const uiScale = touch ? 2.6 : 2;
    const muteY = 13;
    const saveY = touch ? 40 : 34;
    const paperY = touch ? 67 : 55;
    const decorY = touch ? 94 : 76;

    // mute toggle: right end of the need-bar row, vertically centred on it
    new MuteToggle(this, 477, muteY, uiScale / 2);

    // save-code transfer panel (copy/paste, fully static). Pixel icon, not
    // emoji: Windows emoji glyphs overflow the text canvas and crop at high uiRes.
    this.saveBtn = this.add
      .image(477, saveY, 'icon_save')
      .setScale(uiScale / 2)
      .setOrigin(1, 0.5)
      .setDepth(40)
      .setInteractive({ useHandCursor: true });
    this.saveBtn.on('pointerdown', () => {
      sfx.click();
      openSavePanel(() => this.save);
    });
    // the same soft hover the mute toggle wears, so all three icons feel
    // alike under the pointer
    this.saveBtn.on('pointerover', () => this.saveBtn.setAlpha(0.7));
    this.saveBtn.on('pointerout', () => this.saveBtn.setAlpha(1));

    // decorate: walls, floors and rugs (pixel icon, see saveBtn note)
    this.decorBtn = this.add
      .image(477, decorY, 'icon_palette')
      .setScale(uiScale / 2)
      .setOrigin(1, 0.5)
      .setDepth(40)
      .setInteractive({ useHandCursor: true });
    this.decorBtn.on('pointerdown', () => {
      if (this.busy) return;
      writeSave(this.save);
      sfx.click();
      this.scene.start('Decorate');
    });
    // hover dims the icon, but only while the icon is live: the tutorial
    // gate dims it to 0.45 and disables input, and that dim must win
    this.decorBtn.on('pointerover', () => {
      if (this.decorBtn.input?.enabled) this.decorBtn.setAlpha(0.7);
    });
    this.decorBtn.on('pointerout', () => {
      if (this.decorBtn.input?.enabled) this.decorBtn.setAlpha(1);
    });

    // start fresh: the adoption-papers sheet sits under the save icon.
    // Clicking it raises the confirmation card; a Yes wipes the save and
    // heads to adoption for a brand new Crum Pet.
    this.paperBtn = this.add
      .image(477, paperY, 'icon_paper')
      .setScale(uiScale / 2)
      .setOrigin(1, 0.5)
      .setDepth(40)
      .setInteractive({ useHandCursor: true });
    this.paperBtn.on('pointerdown', () => {
      if (this.busy) return;
      sfx.click();
      this.confirmWipe();
    });
    this.paperBtn.on('pointerover', () => this.paperBtn.setAlpha(0.7));
    this.paperBtn.on('pointerout', () => this.paperBtn.setAlpha(1));

    // need reminder bubble + dirt fly (positioned every frame)
    this.bubble = this.add
      .image(0, 0, 'heart')
      .setScale(1)
      .setOrigin(0.5)
      .setDepth(30)
      .setVisible(false);

    // --- action buttons ---
    // Feed/Water/Cuddle/Sleep live in the room now (bowls, bed, the dog
    // himself), the park is the door on the right wall, play is the wooden
    // duck by the bed, and wash is the little sign on the far-left wall.
    // Only Treat stays as a button, centred on its own.
    const actions: [ButtonIcon, string, () => void][] = [
      [{ texture: 'icon_treat', scale: 1 }, 'Treat', () => this.treat()],
    ];
    actions.forEach(([icon, label, fn]) => {
      this.treatBtn = makeButton(this, 240, 300, 62, 32, icon, label, fn);
    });

    // --- persistence ---
    this.time.addEvent({
      delay: 10_000,
      loop: true,
      callback: () => {
        if (!this.saveWiped) writeSave(this.save);
      },
    });
    document.addEventListener('visibilitychange', this.onVis);
    this.events.once('shutdown', () => {
      document.removeEventListener('visibilitychange', this.onVis);
      if (!this.saveWiped) writeSave(this.save);
    });

    fitCamera(this);
    this.refreshUI();

    // first-time players get the two-minute intro; once done it's gone
    if (!this.save.tutorialDone) this.startTutorial();

    // welcome-back toast
    if (loaded.awayHours > 1) {
      const hrs =
        loaded.awayHours < 48 ? `${Math.round(loaded.awayHours)}h` : 'a while';
      this.showToast(`{name} missed you! (gone ${hrs})`);
      this.pet.hearts(2);
    }
  }

  /** A bond level landed: hearts, confetti and a little portrait pop. */
  private bondUp(): void {
    const x = this.pet.img.x;
    const y = this.pet.img.y;
    fxBurst(this, 'heart-hop', x, y - 56, { count: 3, spread: 32 });
    fxBurst(this, 'confetti', x, y - 70, { count: 2, spread: 44 });
    portraitPop(this, dogForSave(this.save.coat, this.save.dog), x, y - 82);
    sfx.love();
  }

  private async sleep(): Promise<void> {
    if (this.busy) return;
    if (this.needResting('sleep', 15)) {
      this.showToast('{name} isn’t sleepy right now');
      return;
    }
    this.busy = true;
    sfx.sleep();
    await this.pet.walkTo(BED_X, BED_Y, 800);

    // A dozing loaf: eyes snuggly shut and the body squashed down onto the
    // bed, so he reads as lying down instead of standing at attention.
    // The animated rig has a proper dozing motion, so it just plays that.
    if (this.pet.isAnimated) {
      this.pet.setMotion('sleep');
    } else {
      this.pet.img.setTexture(ensurePetSleepTexture(this, this.save.coat));
      const lieS = this.pet.img.scaleX;
      this.pet.img.setScale(lieS, lieS * 0.72);
    }

    // A little dream strip drifts over the bed as he settles in
    fxBurst(this, 'dream', BED_X + 14, BED_Y - 72, { count: 2, spread: 16 });

    // A proper nap: the sleep bar refills while Zzz floats by and little
    // dream bubbles drift over the bed — long enough to matter, never
    // boring enough to tab away from.
    const NAP_MS = 8000;
    const gainPerTick = 50 / (NAP_MS / 250);
    // dream bubbles: what a dog dreams about, in pixel art
    const dreamTex = ['icon_feed', 'ball', 'heart', 'icon_bone', 'icon_treat', 'flower'];
    let dreamIdx = 0;

    const zzzTimer = this.time.addEvent({
      delay: 950,
      loop: true,
      callback: () => {
        const z = this.add
          .image(BED_X + 24, BED_Y - 86, 'zzz')
          .setScale(2)
          .setAlpha(0)
          .setDepth(30);
        this.tweens.add({
          targets: z,
          alpha: 1,
          y: z.y - 12,
          duration: 420,
          onComplete: () => {
            this.tweens.add({
              targets: z,
              alpha: 0,
              x: z.x + 8,
              duration: 350,
              delay: 300,
              onComplete: () => z.destroy(),
            });
          },
        });
      },
    });

    const dream = this.add
      .image(BED_X + 34, BED_Y - 70, dreamTex[0])
      // everything in the dream is 16x16 at native scale except the flower,
      // which is still a small 8x8 sprite
      .setScale(dreamTex[0] === 'flower' ? 2 : 1)
      .setAlpha(0)
      .setDepth(30);
    const dreamTimer = this.time.addEvent({
      delay: 1700,
      loop: true,
      callback: () => {
        dreamIdx = (dreamIdx + 1) % dreamTex.length;
        dream
          .setTexture(dreamTex[dreamIdx])
          .setScale(dreamTex[dreamIdx] === 'flower' ? 2 : 1)
          .setAlpha(0.95)
          .setY(BED_Y - 70);
        this.tweens.add({
          targets: dream,
          alpha: 0,
          y: dream.y - 14,
          duration: 1500,
        });
      },
    });

    // gentle breathing while he dozes (around the loaf squash, not upright)
    const s = this.pet.img.scaleX;
    const breathe = this.tweens.add({
      targets: this.pet.img,
      scaleY: this.pet.img.scaleY * 1.05,
      duration: 900,
      yoyo: true,
      repeat: Math.floor(NAP_MS / 1800),
      ease: 'Sine.easeInOut',
    });

    const fillTimer = this.time.addEvent({
      delay: 250,
      loop: true,
      callback: () => {
        this.save.needs.sleep = Math.min(
          100,
          this.save.needs.sleep + gainPerTick
        );
        this.bars.update(this.save.needs);
      },
    });

    await this.wait(NAP_MS);

    zzzTimer.remove();
    dreamTimer.remove();
    fillTimer.remove();
    breathe.remove();
    dream.destroy();

    // eyes open and the loaf unfolds back onto his legs
    if (this.pet.isAnimated) {
      this.pet.setMotion('idle');
    } else {
      this.pet.img.setTexture(this.petTexKey);
    }
    this.pet.img.setScale(s);

    // wake up with a stretch
    care(this.save, {}, 5); // a good nap earns bond XP
    sfx.click();
    this.tweens.add({
      targets: this.pet.img,
      scaleX: s * 1.12,
      scaleY: s * 0.9,
      duration: 130,
      yoyo: true,
      onComplete: () => this.pet.img.setScale(s),
    });
    this.pet.happy();
    this.refreshUI();
    await this.pet.walkTo(PET_HOME_X, PET_HOME_Y, 800);
    // intro step 16: the nap was the last care task to learn
    if (this.tutStep === 15) {
      this.tutStep = 16;
      this.showTutStep();
    }
    this.busy = false;
  }

  update(time: number, delta: number): void {
    this.pet.update(time);
    decayOnline(this.save, delta);

    // the ball rides along at Crumpet's mouth during a fetch: centred on
    // the face at mouth height, shrunk a little so it reads as held in
    // the jaws rather than balanced on the chest
    if (this.carriedBall) {
      if (this.pet.isAnimated) {
        // the pack dog is side-on: the muzzle sits ahead of the frame
        // centre and a little above the feet line, and it flips with him
        const s = this.pet.img.scaleX;
        const dir = this.pet.img.flipX ? 1 : -1;
        this.carriedBall.setPosition(this.pet.img.x + dir * 17 * s, this.pet.y - 20 * s);
      } else {
        const k = this.pet.img.scaleX / 4;
        this.carriedBall.setPosition(this.pet.img.x + 2 * k, this.pet.y - 50 * k);
      }
    }

    // the pull toy trails behind him on its string while he trots, with a
    // little rocking so the wheels read as rolling; before the hook it just
    // waits in front of him with the string taut from his jaws
    if (this.pullToy && this.pullString) {
      const s = this.pet.img.scaleX;
      const dir = this.pet.img.flipX ? 1 : -1;
      const trail = this.toyHooked
        ? this.pet.img.x - dir * 26 * (this.pet.isAnimated ? s : s / 2)
        : this.pullToy.x;
      const bob = this.toyHooked ? Math.sin(time / 90) * 2 : 0;
      if (this.toyHooked) this.pullToy.setPosition(trail, this.pet.y - 10 + bob);
      this.pullToy.setFlipX(this.toyHooked ? dir < 0 : dir > 0);
      // the string runs from his jaws down to the duck's back ring
      let mx: number;
      let my: number;
      if (this.pet.isAnimated) {
        mx = this.pet.img.x + dir * 17 * s;
        my = this.pet.y - 20 * s;
      } else {
        const k = s / 4;
        mx = this.pet.img.x + 2 * k;
        my = this.pet.y - 50 * k;
      }
      this.pullString.setTo(mx, my, trail + dir * 6, this.pullToy.y - 4 + bob);
    }

    // bubble + fly follow the pet
    const bx = this.pet.img.x;
    const by = this.pet.y - 104;
    this.bubble.setPosition(bx, by);
    // the cuddle hover-hint rides along beside his head
    this.hintPet.setPosition(bx + 52, this.pet.img.y - 64);
    // the tutorial's cuddle highlight follows him too
    if (this.tutHighlight?.follow) {
      this.tutHighlight.img.setPosition(bx + 52, this.pet.img.y - 64);
    }
    if (this.fly)
      this.fly.setPosition(bx + 30, by + 14 + Math.sin(time / 90) * 3);

    this.uiAccum += delta;
    if (this.uiAccum > 500) {
      this.uiAccum = 0;
      this.refreshUI();
    }
  }

  private refreshUI(): void {
    this.bars.update(this.save.needs);
    this.coinsHud.update(this.save.coins ?? 0);
    this.nameText.setText(this.save.name);
    this.hearts.update(this.save.bondXp);

    const low = lowestNeed(this.save.needs);
    if (low) {
      const tex = NEED_ICONS[low.key];
      // every need icon is 16x16 now, so they all sit at native scale
      this.bubble.setTexture(tex).setScale(1).setVisible(true);
    } else {
      this.bubble.setVisible(false);
    }

    const dirty = this.save.dirt > DIRT_VISIBLE;
    if (dirty && !this.fly) {
      // the fly is a 10x8 grid now: 1.5x keeps its old on-screen size
      this.fly = this.add.image(0, 0, 'icon_fly').setScale(1.5).setDepth(30);
    } else if (!dirty && this.fly) {
      this.fly.destroy();
      this.fly = null;
    }

    // the bathroom sign dims and sleeps once the mud is gone, and wakes
    // again as soon as there is something to scrub
    this.setGate(this.bathSign, this.washBlocked());
    // the treat stays locked and dim until the intro's treat step or,
    // once the tour is done, enough care actions have landed since the
    // last one
    this.setGate(this.treatBtn, this.treatBlocked());
  }

  /**
   * Easter egg: clicking the framed heart unfolds a little love note.
   * The card is sized for the four-line note at 9px with wrapping, so the
   * longest line wraps inside the frame instead of crossing it.
   */
  private showPoem(): void {
    if (this.poemObjs.length > 0) {
      for (const o of this.poemObjs) o.destroy();
      this.poemObjs = [];
      return;
    }
    sfx.love();
    const dim = this.add
      .rectangle(240, 160, 480, 320, 0x2a1e2f, 0.45)
      .setDepth(80);
    const card = this.add
      .rectangle(240, 160, 320, 196, 0xfff7ef, 1)
      .setDepth(81);
    card.setStrokeStyle(3, 0xc9a06a);
    const title = uiText(this, 240, 88, '~ For Princess ~', {
      fontFamily: 'monospace',
      fontSize: '13px',
      color: '#b05a6a',
      fontStyle: 'bold',
    })
      .setOrigin(0.5)
      .setDepth(82);
    const body = uiText(
      this,
      240,
      158,
      "A note which travels from digital to real\nJust like our love, endless and unbound\nEven in this place it's something I can feel\nI see nothing but you my love, radiant and all around.",
      {
        fontFamily: 'monospace',
        fontSize: '9px',
        color: '#5a4032',
        align: 'center',
        lineSpacing: 4,
        wordWrap: { width: 272 },
      }
    )
      .setOrigin(0.5)
      .setDepth(82);
    const hint = uiText(this, 240, 240, '(tap anywhere to close)', {
      fontFamily: 'monospace',
      fontSize: '8px',
      color: '#b9a89a',
    })
      .setOrigin(0.5)
      .setDepth(82);
    this.poemObjs = [dim, card, title, body, hint];

    const close = (): void => {
      this.input.off('pointerdown', close);
      for (const o of this.poemObjs) {
        this.tweens.add({
          targets: o,
          alpha: 0,
          duration: 180,
          onComplete: () => o.destroy(),
        });
      }
      this.poemObjs = [];
    };
    this.time.delayedCall(250, () => this.input.once('pointerdown', close));
  }

  /**
   * The start-fresh confirmation: a dimmed card asking whether to delete
   * the save. No backs out to the game as normal; Yes wipes the save in
   * localStorage (after quieting the autosaves first) and heads to the
   * adoption scene for a brand new Crum Pet.
   */
  private confirmWipe(): void {
    if (this.confirmObjs.length > 0) return;
    const dim = this.add
      .rectangle(240, 160, 480, 320, 0x2a1e2f, 0.45)
      .setDepth(80)
      // swallow taps so nothing behind the card can be poked
      .setInteractive();
    const body = uiTextRich(
      this,
      240,
      0,
      nameParts(
        'Do you want to delete this save and start fresh? If you haven’t made a copy of the code then {name} will be lost forever!',
        this.save.name,
      ),
      {
        fontSize: '9px',
        wrapWidth: 280,
        lineSpacing: 4,
        align: 'center',
      },
    );
    // the card is sized to the wrapped body, so the name length never
    // overflows the box
    const bodyH = body.height;
    const cardH = 16 + bodyH + 26 + 14;
    const cardTop = 160 - cardH / 2;
    const card = this.add
      .rectangle(240, 160, 320, cardH, 0xfff7ef, 1)
      .setDepth(81);
    card.setStrokeStyle(3, 0xc9a06a);
    body.setPosition(240, cardTop + 16);
    body.setDepth(82);
    this.confirmObjs.push(dim, card, body);

    const by = cardTop + cardH - 24;
    const mkBtn = (
      x: number,
      label: string,
      fill: number,
      stroke: number,
      fn: () => void,
    ): void => {
      const bg = this.add
        .rectangle(x, by, 88, 22, fill, 1)
        .setDepth(82)
        .setStrokeStyle(2, stroke)
        .setInteractive({ useHandCursor: true });
      const tx = uiText(this, x, by, label, {
        fontFamily: 'monospace',
        fontSize: '9px',
        color: '#fff7ef',
      })
        .setOrigin(0.5)
        .setDepth(83);
      bg.on('pointerdown', () => {
        sfx.click();
        fn();
      });
      this.confirmObjs.push(bg, tx);
    };
    mkBtn(240 - 52, 'No', 0x8a5a30, 0x5a4032, () => this.closeConfirm());
    // Yes wears the rose accent: a gentle but clear this-means-it tone
    mkBtn(240 + 52, 'Yes', 0xb05a6a, 0x8a4150, () => this.wipeAndAdopt());
  }

  /** Backing out of the start-fresh confirmation: game as normal. */
  private closeConfirm(): void {
    for (const o of this.confirmObjs) o.destroy();
    this.confirmObjs = [];
  }

  /** Confirmed: autosaves go quiet, the save is wiped, a new pup awaits. */
  private wipeAndAdopt(): void {
    this.saveWiped = true;
    deleteSave();
    // Restart the whole page rather than switch scenes: with the save gone
    // the boot lands on the adoption screen, and every texture, timer and
    // listener starts fresh. A mid-session switch would stream the entire
    // dog pack in on top of the live home scene, leaving the old scene's
    // frame lingering; the reload cannot. The save panel's load handler
    // uses the same trick for the same reason.
    window.setTimeout(() => window.location.reload(), 350);
  }

  private toastObjs: Phaser.GameObjects.GameObject[] = [];

  private showToast(msg: string): void {
    // one toast at a time — a new message replaces the old one
    for (const o of this.toastObjs) {
      this.tweens.killTweensOf(o);
      o.destroy();
    }
    this.toastObjs = [];

    // a cream card like the tutorial's, so {name} can sit in the rose
    // accent the rest of the game uses for the pet
    const parts = nameParts(msg, this.save.name);
    const tx = uiTextRich(this, 240, 0, parts, {
      fontSize: '12px',
      wrapWidth: 300,
      align: 'center',
    });
    // during the tutorial the dialog card owns the top of the screen, so the
    // toast drops below the card instead of covering the instructions
    const cy =
      this.tutCardBottom >= 0 ? this.tutCardBottom + 10 + (tx.height + 14) / 2 : 80;
    tx.y = cy - tx.height / 2;
    const bg = this.add
      .rectangle(240, cy, 320, tx.height + 14, 0xfff7ef, 0.97)
      .setStrokeStyle(2, 0xc9a06a)
      .setDepth(70);
    tx.setDepth(71);
    this.toastObjs = [bg, tx];
    this.tweens.add({
      targets: [bg, tx],
      alpha: 0,
      delay: 3200,
      duration: 500,
      onComplete: () => {
        bg.destroy();
        tx.destroy();
        this.toastObjs = [];
      },
    });
  }

  // --- care actions ---

  /**
   * The feed/water shared bit: plop the food (or water) into the bowl,
   * Crumpet trots over, tucks his head in and eats until it's gone.
   */
  private async meal(
    bowl: Phaser.GameObjects.Image,
    fillTex: string,
    emptyTex: string,
    standX: number,
    standY: number,
    changes: Partial<Needs>,
    sparkle: string,
    sound: () => void,
    plopColor: number
  ): Promise<void> {
    if (this.busy) return;
    this.busy = true;

    // plop, plop, plop — it lands in the bowl
    bowl.setTexture(fillTex);
    for (let i = 0; i < 5; i++) {
      const p = this.add
        .circle(
          bowl.x + Phaser.Math.Between(-12, 12),
          bowl.y - 46,
          2.5,
          plopColor
        )
        .setDepth(7);
      this.tweens.add({
        targets: p,
        y: bowl.y - 8,
        duration: 240,
        delay: 120 + i * 110,
        ease: 'Quad.easeIn',
        onComplete: () => p.destroy(),
      });
    }
    sfx.click();

    await this.pet.walkTo(standX, standY, 900);
    this.pet.setDepth(3); // tucked in behind the bowl
    this.pet.setEating(-1);

    for (let i = 0; i < 5; i++) {
      await this.wait(340);
      sound();
    }

    this.pet.setEating(0);
    bowl.setTexture(emptyTex);
    care(this.save, changes, 1);
    this.pet.happy();
    // The pack's strips carry the meal moment: a treat pop for food, a mint
    // splash for water, played over the dog's head so it reads as the dog
    // being fed rather than the bowl; the hand-made sparkles stay as the
    // fallback
    if (sparkle === 'icon_feed' && this.anims.exists(packFxAnimKey('rose', 'treat-pop'))) {
      fxBurst(this, 'treat-pop', this.pet.x, this.pet.y - 44, { count: 2, spread: 12 });
    } else if (sparkle === 'icon_water' && this.anims.exists(packFxAnimKey('mint', 'splash'))) {
      fxBurst(this, 'splash', this.pet.x, this.pet.y - 40, { count: 2, spread: 12, pal: 'mint' });
    } else {
      this.pet.sparkles(3, sparkle);
    }
    this.refreshUI();
    await this.pet.walkTo(PET_HOME_X, PET_HOME_Y, 900);
    this.pet.setDepth(5);
    this.busy = false;
  }

  private feed(): void {
    if (this.needResting('hunger', 2)) {
      this.showToast('{name} isn’t hungry right now');
      return;
    }
    const wasBusy = this.busy;
    this.save.dirt = Math.min(100, this.save.dirt + 1);
    // the tour waits for the whole meal, bowls licked clean and all, before
    // it moves the story on to water
    void this.meal(
      this.foodBowl,
      'bowl_food',
      'bowl_food_empty',
      95,
      262,
      { hunger: 30 },
      'icon_feed',
      () => sfx.eat(),
      0x8a5a30
    ).then(() => {
      if (!wasBusy && this.tutStep === 2) {
        this.tutStep = 3;
        this.showTutStep();
      }
    });
  }

  private water(): void {
    if (this.needResting('thirst', 3)) {
      this.showToast('{name} isn’t thirsty right now');
      return;
    }
    const wasBusy = this.busy;
    // same deal as food: the next step only lands once he has finished his
    // drink and trotted back to his spot
    void this.meal(
      this.waterBowl,
      'bowl_water',
      'bowl_water_empty',
      147,
      268,
      { thirst: 30 },
      'icon_water',
      () => sfx.drink(),
      0x9cc7ef
    ).then(() => {
      if (!wasBusy && this.tutStep === 3) {
        this.tutStep = 4;
        this.showTutStep();
      }
    });
  }

  private async play(): Promise<void> {
    if (this.busy) return;
    this.busy = true;
    this.save.dirt = Math.min(100, this.save.dirt + 4);
    sfx.play();

    // the duck waits by the bed. Crumpet trots over from his corner, hooks
    // the string in his jaws… and they are off.
    const duck = this.duckImg;
    const toyY = duck.y;
    // the trot plays out across the room (depth 6): the dog and his clothes
    // go to 8/9-11, the duck to 8, and the string to 12 so it stays visible
    // over his jaws. Feeding keeps the old tucked-behind layering.
    this.pet.setDepth(8);
    duck.setDepth(8);
    // he comes at the duck from the left, so the pull heads for the open
    // floor instead of the wall
    await this.pet.walkTo(DUCK_X - 32, toyY + 4, 900);
    this.pullToy = duck;
    this.pullString = this.add
      .line(0, 0, 0, 0, 0, 0, 0x8a5a3b)
      // above the dog and his clothes, so the string reads as coming from
      // his jaws rather than his backside
      .setDepth(12)
      .setLineWidth(1);

    await this.wait(340);
    // …a pleased yip, then off they go: out to one end of the room, then
    // back the other way, before winding down
    this.toyHooked = true;
    const outX = Phaser.Math.Clamp(
      this.pet.x - Phaser.Math.Between(110, 160),
      44,
      436
    );
    const backX = Phaser.Math.Clamp(
      this.pet.x + Phaser.Math.Between(90, 140),
      44,
      436
    );
    sfx.yip();
    await this.pet.walkTo(outX, toyY + 4, 1250);
    sfx.pant(2); // a little winded at the far end
    await this.pet.walkTo(backX, toyY + 4, 1150);
    sfx.pant(3); // winded but delighted
    this.pet.happy();

    // let the string go: it goes slack and fades, the duck rocks to a stop,
    // and then the duck trundles home to its spot by the bed on its own.
    // All of this happens before his walk home, so nothing is left hovering
    // in mid air while he trots back to his corner.
    this.toyHooked = false;
    const str = this.pullString;
    this.pullToy = null;
    this.pullString = null;
    this.tweens.add({
      targets: duck,
      angle: 0,
      duration: 300,
      ease: 'Sine.easeOut',
    });
    this.tweens.add({
      targets: str,
      alpha: 0,
      duration: 250,
      onComplete: () => str?.destroy(),
    });
    await this.wait(350);
    await new Promise<void>((resolve) => {
      this.tweens.add({
        targets: duck,
        x: DUCK_X,
        y: DUCK_Y,
        duration: 600,
        ease: 'Sine.easeInOut',
        onComplete: () => resolve(),
      });
    });
    duck.setFlipX(false);
    duck.setAngle(0);

    // and a trot back to his cosy corner, where the whole game ends
    await this.pet.walkTo(PET_HOME_X, PET_HOME_Y, 950);
    this.pet.setDepth(5); // back to his default layer, bowls in front
    duck.setDepth(4);

    // bond only when he's genuinely up for more play: a topped-up play
    // bar still gets the game, just no xp from it
    care(this.save, { play: 25, love: 5 }, this.save.needs.play < NEED_FULL ? 5 : 0);
    this.pet.hearts(2);
    this.refreshUI();
    this.busy = false;
    // intro step 8: a game with the pull toy was the task
    if (this.tutStep === 7) {
      this.tutStep = 8;
      this.showTutStep();
    }
  }

  /**
   * A treat, earned not handed out: the button only wakes after enough
   * care actions, and the moment itself lives in the shared giveTreat so
   * home and park play it the same way. The tutorial's treat step (5) is
   * the one intro moment where the button wakes early, right after the
   * three care actions have naturally landed.
   */
  private async treat(): Promise<void> {
    if (this.busy) return;
    if (this.treatBlocked()) return;
    this.busy = true;
    await giveTreat(this, this.pet, this.save);
    this.refreshUI();
    await this.wait(300);
    this.busy = false;
    // intro step 6: the treat was the task
    if (this.tutStep === 5) {
      this.tutStep = 6;
      this.showTutStep();
    }
  }

  /**
   * When the Treat button may be clicked: outside the intro it is the
   * usual earned gate (enough care actions since the last treat); during
   * the intro it wakes only for the treat step itself.
   */
  private treatBlocked(): boolean {
    if (this.save.tutorialDone) return !treatReady(this.save);
    return this.tutStep !== 5;
  }

  private petTexKey!: string;
  private chest!: Phaser.GameObjects.Image;
  private frameImg!: Phaser.GameObjects.Image;
  private poemObjs: Phaser.GameObjects.GameObject[] = [];
  /** The full intro tour (-1 = not running). */
  private tutStep = -1;
  private tutObjs: Phaser.GameObjects.GameObject[] = [];
  /** Where the tutorial card ends, so toasts can sit below it (-1 = none). */
  private tutCardBottom = -1;
  private tutHighlight: {
    img: Phaser.GameObjects.Image;
    follow: boolean;
    tween: Phaser.Tweens.Tween;
  } | null = null;

  /* --------------------------- first-time intro --------------------------- */

  /** The full tour: every need, every action, the park and back home. */
  private startTutorial(): void {
    this.tutStep = this.save.tutStep;
    // the tour can be interrupted mid-park-leg (reload, crash): pick the
    // tour back up where it left off instead of stranding the player here
    // with the door gated and no dialog to skip from
    if (this.tutStep >= PARK_STEP_FROM && this.tutStep <= PARK_STEP_TO) {
      this.scene.start('Transition', { to: 'Park' });
      return;
    }
    this.showTutStep();
  }

  private clearTut(): void {
    this.tutHighlight?.tween.remove();
    this.tutHighlight?.img.destroy();
    this.tutHighlight = null;
    for (const o of this.tutObjs) o.destroy();
    this.tutObjs = [];
    this.tutCardBottom = -1;
  }

  private finishTutorial(): void {
    this.save.tutorialDone = true;
    this.save.tutStep = TUT_STEPS.length;
    writeSave(this.save);
    this.tutStep = -1;
    this.clearTut();
    this.applyTutGating();
  }

  /**
   * While the tour runs, everything it hasn't reached yet stays dimmed and
   * unclickable: no skipping ahead to the park before step 9, no washing
   * before step 15. Mute and save stay live throughout.
   */
  private tutBlocked(
    what: 'feed' | 'water' | 'wash' | 'play' | 'park' | 'bed' | 'side',
  ): boolean {
    if (this.save.tutorialDone || this.tutStep < 0) return false;
    const s = this.tutStep;
    switch (what) {
      case 'feed':
        return s < 2;
      case 'water':
        return s < 3;
      case 'wash':
        return s < 14;
      case 'play':
        return s < 7;
      case 'park':
        return s < 8 || (s >= PARK_STEP_FROM && s <= PARK_STEP_TO);
      case 'bed':
        return s < 15;
      case 'side':
        return true;
    }
  }

  private setGate(obj: Phaser.GameObjects.GameObject, blocked: boolean): void {
    // every gated object is an Image or a makeButton Container: both carry
    // the alpha and input components this needs
    const g = obj as Phaser.GameObjects.GameObject & {
      setAlpha(value: number): void;
      disableInteractive(): void;
      setInteractive(config?: Record<string, unknown>): void;
    };
    g.setAlpha(blocked ? 0.45 : 1);
    if (blocked) g.disableInteractive();
    else g.setInteractive({ useHandCursor: true });
  }

  /**
   * The bathroom sign rests when there is no mud to scrub off: washing a
   * clean dog was a bond xp farm that looked like nothing happened. The one
   * exception is the tutorial's wash step, which accepts a quick trip to the
   * washroom on a clean dog so the intro can always finish.
   */
  private washBlocked(): boolean {
    if (this.tutBlocked('wash')) return true;
    return this.save.dirt < DIRT_CLEAN && this.tutStep !== 14;
  }

  /**
   * A need at or above NEED_FULL reads as "already looked after": feeding,
   * watering or napping then wastes a moment and farms bond xp, so the
   * action rests and a little toast says why. Play and cuddles stay
   * unlimited — a dog is always up for those — but they only earn bond
   * while the matching need is below NEED_FULL. The tutorial's matching
   * step is exempt so the intro can always finish.
   */
  private needResting(
    key: 'hunger' | 'thirst' | 'sleep',
    step: number
  ): boolean {
    return this.save.needs[key] >= NEED_FULL && this.tutStep !== step;
  }

  private applyTutGating(): void {
    this.setGate(this.bathSign, this.washBlocked());
    this.setGate(this.duckImg, this.tutBlocked('play'));
    this.setGate(this.treatBtn, this.treatBlocked());
    this.setGate(this.doorImg, this.tutBlocked('park'));
    this.setGate(this.bedImg, this.tutBlocked('bed'));
    this.setGate(this.chest, this.tutBlocked('side'));
    this.setGate(this.decorBtn, this.tutBlocked('side'));
    // the bowls follow the tour too: the food bowl wakes at its step, the
    // water bowl only when the tour asks for water
    this.setGate(this.foodBowl, this.tutBlocked('feed'));
    this.setGate(this.waterBowl, this.tutBlocked('water'));
  }

  private showTutStep(): void {
    this.clearTut();
    const step = this.tutStep;
    if (step < 0 || step >= TUT_STEPS.length) return;
    this.save.tutStep = step;

    // steps 8-12 are the park leg: the dialog lives in ParkScene instead
    if (!(step >= PARK_STEP_FROM && step <= PARK_STEP_TO)) {
      for (const o of drawTutDialog(this, step, this.save.name, {
        onContinue: () => {
          if (step + 1 >= TUT_STEPS.length) this.finishTutorial();
          else {
            this.tutStep = step + 1;
            this.showTutStep();
          }
        },
        onSkip: () => this.finishTutorial(),
      })) {
        this.tutObjs.push(o);
      }
      // Remember where the card ends so a toast can sit below it instead of
      // covering the tutorial's instructions.
      const card = this.tutObjs.find(
        (o) =>
          o.type === 'Rectangle' &&
          (o as Phaser.GameObjects.Rectangle).width === 320,
      ) as Phaser.GameObjects.Rectangle | undefined;
      this.tutCardBottom = card ? card.y + card.height / 2 : -1;
    }

    // a pulsing icon over whatever the step asks for. The treat icon sits
    // over its button (now centred at 240), the park step points at the
    // door, the play step shows the ball over the duck by the bed (the
    // ball is what the Fun need bar wears), and the wash step at the
    // bathroom sign on the far-left wall
    const targets: Record<
      number,
      { tex: string; x: number; y: number; follow: boolean; scale?: number }
    > = {
      2: { tex: 'icon_feed', x: 64, y: 230, follow: false, scale: 1 },
      3: { tex: 'icon_water', x: 116, y: 236, follow: false, scale: 1 },
      4: { tex: 'heart', x: 0, y: 0, follow: true, scale: 1 },
      5: { tex: 'icon_treat', x: 240, y: 272, follow: false, scale: 1 },
      7: { tex: 'ball', x: DUCK_X, y: DUCK_Y - 26, follow: false, scale: 1 },
      8: { tex: 'icon_tree', x: 440, y: 150, follow: false, scale: 1 },
      14: { tex: 'icon_wash', x: BATH_SIGN_X, y: BATH_SIGN_Y - 28, follow: false, scale: 1 },
      15: { tex: 'icon_sleep', x: 396, y: 204, follow: false, scale: 1 },
    };
    const t = targets[step];
    if (t) this.tutHighlight = addTutHighlight(this, t);

    this.applyTutGating();
  }

  /**
   * The big one: eyes snuggly shut, cosy sleeves slide in from both sides
   * of the screen and wrap around Crumpet while his head bounces.
   */
  private async cuddle(): Promise<void> {
    if (this.busy) return;
    this.busy = true;
    await cuddleVisuals(this, this.pet, this.save.coat, (ms) => this.wait(ms));
    // a full love bar means a cuddle is still lovely, just not rewarding
    care(this.save, { love: 25 }, this.save.needs.love < NEED_FULL ? 5 : 0);
    this.pet.happy();
    this.refreshUI();
    await this.wait(340);
    this.busy = false;
    // intro step 5: the cuddle was the task, and the tour waits for the
    // sleeves to finish their wrap before it moves on
    if (this.tutStep === 4) {
      this.tutStep = 5;
      this.showTutStep();
    }
  }

  /**
   * The door is the park button, but clicking it is not a menu press:
   * Crumpet trots over and stands in front of it first, so going out
   * reads as an event in the room rather than a scene change.
   */
  private async goDoor(): Promise<void> {
    if (this.busy) return;
    this.busy = true;
    // the door opens on the click itself: the creak announces that he is
    // coming, before he has even reached it
    this.doorImg.setTexture('door_open');
    sfx.doorOpen();
    await this.pet.walkTo(DOOR_X, DOOR_WALK_Y, 1000);
    this.busy = false;
    this.goPark();
  }

  /**
   * The sign is the washroom door, but clicking it is not a menu press:
   * Crumpet trots over to the far-left wall first, so the bath reads as him
   * heading out of the room rather than a scene change.
   */
  private async goBath(): Promise<void> {
    if (this.busy) return;
    this.busy = true;
    await this.pet.walkTo(BATH_WALK_X, BATH_WALK_Y, 900);
    writeSave(this.save);
    sfx.click();
    this.scene.start('Bathroom');
  }

  private goPark(): void {
    if (this.busy) return;
    // intro step 9: the tour continues in ParkScene (the world map stands in
    // for the direct walk until the tour is rebuilt for v4)
    if (this.tutStep === 8) {
      this.save.tutStep = 9;
      writeSave(this.save);
    }
    writeSave(this.save);
    // the door clicks shut behind him as the walk begins; it stands as the
    // only feedback, no separate blip on top
    sfx.doorClose();
    // the door now opens the world map rather than walking straight to the
    // park: the player picks where to go next
    this.scene.start('World', { from: 'Home' });
  }

  private wait(ms: number): Promise<void> {
    return new Promise((resolve) => this.time.delayedCall(ms, () => resolve()));
  }
}
