import * as Phaser from 'phaser';
import { sfx } from '../game/audio';
import { COATS } from '../pixelart/sprites';
import {
  care,
  DIRT_AFTER_PARK,
  DIRT_PARK_PER_HOUR,
  decayOnline,
  growthScale,
  loadSave,
  lowestNeed,
  NEED_FULL,
  treatReady,
  writeSave,
  type SaveData,
} from '../game/state';
import {
  BondHearts,
  cuddleVisuals,
  ensureAllTextures,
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
} from '../game/ui';
import {
  addTutHighlight,
  drawTutDialog,
  PARK_STEP_FROM,
  PARK_STEP_TO,
  TUT_STEPS,
} from '../game/tutorial';
import {
  DOG_ORIGIN_Y,
  dogAnimKey,
  dogForSave,
  dogIdleKey,
  dogPackEnabled,
  dogScale,
  ensureDogAnims,
  packScaleFor,
  pickLocalNames,
  pickParkDogs,
  preloadDogPack,
} from '../v3/dogpack';
import { ensurePackFxAnims, fxBurst, preloadPackFx } from '../v3/packfx';
import { preloadPortraits, portraitPop } from '../v3/portraits';

const PET_X = 150;
const PET_Y = 262;
// the signpost stands at the left of the park, just above the walkway: it
// points the way home and doubles as the Home button
const SIGN_X = 30;
const SIGN_Y = 206;
// the fetch ball lives in the world too: it rests on the grass clear of his
// usual spot, and clicking it starts a game. Far enough right that even the
// big dogs' tails never overlap it
const BALL_X = 222;
const BALL_Y = PET_Y - 8;

/**
 * The park: fetch the ball, sniff-flowers with the neighbourhood scents,
 * cuddle in the grass. This is where the social need gets its walk.
 */
export class ParkScene extends Phaser.Scene {
  private save!: SaveData;
  private bars!: NeedBars;
  private coinsHud!: CoinsHud;
  private pet!: PetController;
  private nameText!: Phaser.GameObjects.Text;
  /** Our dog's own name tag, overhead in the park like the locals'. */
  private petTag!: Phaser.GameObjects.Text;
  private hearts!: BondHearts;
  private bubble!: Phaser.GameObjects.Image;
  private hintFriend!: Phaser.GameObjects.Image;
  private hintPlay!: Phaser.GameObjects.Image;
  private hintPet!: Phaser.GameObjects.Image;
  private hintBall!: Phaser.GameObjects.Image;
  private busy = false;
  private uiAccum = 0;
  private friends: {
    img: Phaser.GameObjects.Image;
    /** Pack breed for animated rigs ('' on the hand-built rig). */
    breed: string;
    /** The visitor's name, hovering over the head like a player tag. */
    name: string;
    tag: Phaser.GameObjects.Text;
    phase: number;
    baseY: number;
    homeX: number;
    homeY: number;
  }[] = [];
  /** This visit's three visitors, rolled in preload from the 48-dog pack. */
  private friendDogs: string[] = [];
  private carriedBall: Phaser.GameObjects.Image | null = null;
  /** The park leg of the intro tour (-1 = not running). */
  private tutStep = -1;
  private tutObjs: Phaser.GameObjects.GameObject[] = [];
  private tutHighlight: {
    img: Phaser.GameObjects.Image;
    follow: boolean;
    tween: Phaser.Tweens.Tween;
  } | null = null;
  /** The signpost by the walkway: the way home, and a control in its own right. */
  private sign!: Phaser.GameObjects.Image;
  private hintSign!: Phaser.GameObjects.Image;
  /** The fetch ball, resting in the world until it's clicked. */
  private ball!: Phaser.GameObjects.Image;
  private treatBtn!: Phaser.GameObjects.Container;
  private onVis = (): void => {
    if (document.visibilityState === 'hidden') writeSave(this.save);
  };

  constructor() {
    super('Park');
  }

  preload(): void {
    if (!dogPackEnabled()) return;
    // scope the load to just this save's dog plus this visit's visitors,
    // rolled fresh from the full 48-dog pack each time
    const loaded = loadSave();
    this.friendDogs = pickParkDogs();
    const dogs = loaded ? [dogForSave(loaded.save.coat, loaded.save.dog), ...this.friendDogs] : [];
    preloadDogPack(this, [...new Set(dogs)]);
    // the pack's effect strips and the dog's portrait ride along
    preloadPackFx(this);
    preloadPortraits(this, loaded ? [dogForSave(loaded.save.coat, loaded.save.dog)] : [], ['happy']);
  }

  create(): void {
    const loaded = loadSave();
    if (!loaded) {
      this.scene.start('Adoption');
      return;
    }
    this.save = loaded.save;

    // Reset per-visit state — scenes are singletons; without this, `friends`
    // would accumulate destroyed images from previous visits.
    this.friends = [];
    this.tutObjs = [];
    this.tutHighlight = null;

    sfx.startMusic('park');

    ensureAllTextures(this);
    // Ultimate Dog Pack rigs are the default; #legacy drops back to the
    // hand-built dog for comparison
    const usePack = dogPackEnabled();
    const breed = dogForSave(this.save.coat, this.save.dog);
    if (usePack) {
      ensureDogAnims(this, [breed, ...this.friendDogs]);
      ensurePackFxAnims(this);
    }
    const petTex = usePack ? dogIdleKey(breed) : ensurePetTexture(this, this.save.coat);

    // --- park: sky, sun, clouds, field, path, horizon trees ---
    this.add.rectangle(0, 0, 480, 96, 0xaee1f9).setOrigin(0, 0);
    // the sun and the clouds are pixel sprites now, shaded like everything
    // else in the set rather than flat circles and ellipses
    this.add.image(430, 34, 'sun').setScale(2);
    this.add.image(120, 42, 'cloud').setScale(2.5);
    this.add.image(172, 52, 'cloud').setScale(2);
    this.add.image(320, 36, 'cloud').setScale(2.5);
    this.add.tileSprite(0, 96, 480, 224, 'grass').setOrigin(0, 0);
    this.add.tileSprite(0, 206, 480, 16, 'path').setOrigin(0, 0);
    // trees stand along the horizon so their canopies read against the sky
    this.add.image(64, 150, 'tree').setOrigin(0.5, 1).setScale(5).setDepth(2);
    this.add.image(416, 142, 'tree').setOrigin(0.5, 1).setScale(4).setDepth(2);
    this.add.image(238, 232, 'flower').setOrigin(0.5, 1).setScale(3).setDepth(2);
    this.add.image(330, 268, 'flower').setOrigin(0.5, 1).setScale(3).setDepth(3);
    this.add.image(96, 284, 'flower').setOrigin(0.5, 1).setScale(3).setDepth(3);
    // bushes dot the lawn at scattered, hand-picked spots: small ones along
    // the horizon, bigger ones framing the lower field, two with rose
    // blooms. They stand clear of the path, the buttons and the friends.
    const bushes: [number, number, number, string][] = [
      [36, 128, 2, 'bush'],
      [108, 136, 3, 'bush_bloom'],
      [218, 120, 2, 'bush'],
      [298, 124, 2, 'bush'],
      [452, 190, 2, 'bush'],
      [52, 252, 3, 'bush'],
      [430, 246, 3, 'bush_bloom'],
    ];
    bushes.forEach(([bx, by, bs, tex]) => {
      this.add.image(bx, by, tex).setOrigin(0.5, 1).setScale(bs).setDepth(1);
    });
    // the signpost stands just above the walkway on the left: it points the
    // way home, and clicking it is how he heads back (he trots over first)
    this.sign = this.add
      .image(SIGN_X, SIGN_Y, 'signpost')
      .setOrigin(0.5, 1)
      .setScale(3)
      .setDepth(3);
    this.sign.setInteractive({ useHandCursor: true });
    this.sign.on('pointerdown', () => void this.goHomeSign());
    // Neighbourhood friends idling along the horizon, gently bobbing.
    // Each visit rolls a fresh trio out of the 48-dog pack, and each gets
    // a name from the shared list, hovering overhead like a player tag.
    const otherCoats = Object.keys(COATS).filter((c) => c !== this.save.coat);
    const visitorNames = pickLocalNames();
    const spots: [number, number, number][] = [
      [188, 158, 1.5],
      [262, 170, 1.7],
      [352, 156, 1.5],
    ];
    spots.forEach(([fx, fy, fs], i) => {
      let img: Phaser.GameObjects.Image;
      if (usePack) {
        // the neighbours are real pack breeds now, idling in place; the
        // animation carries the bob, so no sine offset needed
        const fb = this.friendDogs[i];
        const sprite = this.add
          .sprite(fx, fy, dogIdleKey(fb))
          .setOrigin(0.5, DOG_ORIGIN_Y)
          .setScale(dogScale(fb, fs / 4))
          .setDepth(1);
        sprite.play(dogIdleKey(fb), true);
        img = sprite;
      } else {
        const key = ensurePetTexture(this, otherCoats[i % otherCoats.length]);
        img = this.add
          .image(fx, fy, key)
          .setOrigin(0.5, 1)
          .setScale(fs)
          .setDepth(1)
          .setTint(0xe4e4e4);
      }
      // the visitor's name tag: plain text, no box, riding just above the
      // head so the friends read as named locals rather than props
      const tag = uiText(this, fx, fy, visitorNames[i] ?? 'Friend', {
        fontFamily: 'monospace',
        fontSize: '9px',
        color: '#ffffff',
        stroke: '#4a3428',
        strokeThickness: 2,
      })
        .setOrigin(0.5, 1)
        .setDepth(28);
      // The neighbours are the controls now: the top-left dog is the one to
      // go visiting, the others up for a game of chase. (Home-style: the
      // room/park is the control panel, not a row of buttons.)
      img.setInteractive({ useHandCursor: true });
      img.on('pointerdown', () => {
        if (i === 0) void this.playFriends();
        else void this.play();
      });
      this.friends.push({
        img,
        breed: usePack ? this.friendDogs[i] : '',
        name: visitorNames[i] ?? 'Friend',
        tag,
        phase: i * 2.1,
        baseY: fy,
        homeX: fx,
        homeY: fy,
      });
    });

    // hover hints: a heart over the visiting dog and over Crumpet himself,
    // a bone over the playmates
    this.hintFriend = this.add.image(188, 116, 'heart_yellow').setScale(1).setDepth(30).setVisible(false);
    this.hintPlay = this.add.image(0, 0, 'icon_bone').setScale(1).setDepth(30).setVisible(false);
    this.hintPet = this.add.image(0, 0, 'heart').setScale(1).setDepth(30).setVisible(false);
    const hover = (img: Phaser.GameObjects.Image, hint: Phaser.GameObjects.Image, hx: number, hy: number) => {
      img.on('pointerover', () => {
        hint.setPosition(hx, hy).setVisible(true);
      });
      img.on('pointerout', () => hint.setVisible(false));
    };
    hover(this.friends[0].img, this.hintFriend, 188, 116);
    hover(this.friends[1].img, this.hintPlay, 262, 128);
    hover(this.friends[2].img, this.hintPlay, 352, 114);
    // the signpost keeps the same promise: a little house over its board
    // while the pointer rests on it
    // the signpost pops the little globe on hover: it opens the world map
    this.hintSign = this.add.image(0, 0, 'globe').setScale(1).setDepth(30).setVisible(false);
    hover(this.sign, this.hintSign, SIGN_X, SIGN_Y - 90);

    // --- the fetch ball ---
    // it lives in the world now: resting on the grass a little right of his
    // usual spot, clickable to start a game. At the end of a fetch it comes
    // back to rest here again, ready for the next round.
    // a touch smaller than the old 16px: the ball read huge cradled in the
    // small breeds' jaws, so it now rests at three-quarters size
    this.ball = this.add.image(BALL_X, BALL_Y, 'ball').setScale(0.75).setDepth(4);
    // a padded frame-local hit box keeps the tap target comfortable even
    // though the ball itself is small; the rect scales with the image, so it
    // stays a generous ~33px on screen for mouse and glass alike
    this.ball.setInteractive({
      useHandCursor: true,
      hitArea: new Phaser.Geom.Rectangle(-14, -14, 44, 44),
      hitAreaCallback: Phaser.Geom.Rectangle.Contains,
    });
    this.ball.on('pointerdown', () => void this.fetch());
    // the same hover promise as everywhere else: a little ball bobbing over
    // it while the pointer rests on it, a touch smaller than the ball itself
    this.hintBall = this.add.image(0, 0, 'ball').setScale(0.5).setDepth(30).setVisible(false);
    hover(this.ball, this.hintBall, BALL_X, BALL_Y - 22);

    // --- Crumpet! ---
    // arriving at the park: he starts just off the left edge and trots in to
    // his usual spot on the grass, the same welcome every visit
    this.pet = new PetController(
      this,
      -24,
      PET_Y,
      petTex,
      usePack ? dogScale(breed, growthScale(this.save)) : 4 * growthScale(this.save),
      { animated: usePack, breed },
    );
    this.pet.setOutfit(this.save.outfit);
    // the pack art faces left by default; in the park every friend is off
    // to his right, so he faces the field, not the fence
    if (usePack) this.pet.setFacing(1);
    void this.pet.walkTo(PET_X, PET_Y, 1300);
    this.pet.setBodyInteractive();
    this.pet.img.on('pointerdown', () => this.cuddle());
    // same cue as home: a heart pops over him while the pointer rests on him
    this.pet.img.on('pointerover', () => this.hintPet.setVisible(true));
    this.pet.img.on('pointerout', () => this.hintPet.setVisible(false));
    // our own dog wears the same tag as the locals: it would read oddly if
    // every visitor had a name overhead and he alone didn't
    this.petTag = uiText(this, PET_X, PET_Y, this.save.name, {
      fontFamily: 'monospace',
      fontSize: '9px',
      color: '#ffffff',
      stroke: '#4a3428',
      strokeThickness: 2,
    })
      .setOrigin(0.5, 1)
      .setDepth(28);

    // --- top UI ---
    this.bars = new NeedBars(this, 10, 8);
    // the purse tucks under the food end of the bar row
    this.coinsHud = new CoinsHud(this, 10, 22, '#3f5a33');
    this.nameText = uiText(this, 240, 28, '', {
      fontFamily: 'monospace',
      fontSize: '13px',
      color: '#3f5a33',
      fontStyle: 'bold',
    })
      .setOrigin(0.5, 0)
      .setDepth(40);
    this.hearts = new BondHearts(this, 240, 46, () => this.bondUp());
    // mute toggle: right end of the need-bar row, vertically centred on it
    const touch = window.matchMedia('(pointer: coarse)').matches;
    // same footprint as home: the 16x16 icon at 1x, or 1.3x on touch screens
    new MuteToggle(this, 477, 13, touch ? 1.3 : 1);
    this.bubble = this.add
      .image(0, 0, 'heart')
      .setScale(1)
      .setOrigin(0.5)
      .setDepth(30)
      .setVisible(false);

    // --- actions ---
    // Friends and Play moved into the world: click a neighbour dog (hover
    // shows a heart or a bone). Fetch moved too: the ball rests in the grass
    // and clicking it starts a game. Home lives on the signpost by the
    // walkway. Treat is the only button left, so it sits centred on its own.
    this.treatBtn = makeButton(
      this,
      240,
      300,
      70,
      32,
      { texture: 'icon_treat', scale: 1 },
      'Treat',
      () => this.treat(),
    );

    // --- persistence ---
    this.time.addEvent({ delay: 10_000, loop: true, callback: () => writeSave(this.save) });
    document.addEventListener('visibilitychange', this.onVis);
    this.events.once('shutdown', () => {
      document.removeEventListener('visibilitychange', this.onVis);
      writeSave(this.save);
    });

    fitCamera(this);
    this.refreshUI();

    // the park leg of the intro tour resumes here if we left off in it
    if (!this.save.tutorialDone && this.save.tutStep >= PARK_STEP_FROM && this.save.tutStep <= PARK_STEP_TO) {
      this.tutStep = this.save.tutStep;
      this.showTutStep();
    }
  }

  update(time: number, delta: number): void {
    this.pet.update(time);
    decayOnline(this.save, delta, DIRT_PARK_PER_HOUR);

    // the ball rides along at Crumpet's muzzle during a fetch: centred on
    // the face at mouth height, and shrunk a little so it reads as held in
    // the jaws rather than balanced on the chest
    if (this.carriedBall) {
      if (this.pet.isAnimated) {
        // the pack dog is side-on: the muzzle sits ahead of the frame
        // centre and a little above the feet line, and it flips with him
        const s = this.pet.img.scaleX;
        const dir = this.pet.img.flipX ? 1 : -1;
        this.carriedBall.setPosition(this.pet.img.x + dir * 17 * s, this.pet.y - 20 * s);
      } else {
        // the park rig is the 25-row dachshund: muzzle and nose sit ~12.5
        // rows above the feet, so that is where the ball rides
        const k = this.pet.img.scaleX / 4;
        this.carriedBall.setPosition(this.pet.img.x + 2 * k, this.pet.y - 50 * k);
      }
    }

    // neighbourhood friends idle-bob, just like Crumpet does; the pack
    // sprites' idle animation carries the motion, so they only track
    // their formation y (the chase tweens baseY, not the sprite)
    for (const f of this.friends) {
      f.img.y = dogPackEnabled()
        ? f.baseY
        : f.baseY + Math.sin(time / 320 + f.phase) * 1.5;
      // the name tag rides just above the head, wherever the friend is:
      // idling, chasing in the laps, or trotting home
      f.tag.setPosition(
        f.img.x,
        f.img.y - f.img.originY * f.img.displayHeight - 3,
      );
    }

    this.bubble.setPosition(this.pet.img.x, this.pet.y - 104);
    // his tag rides above the head too, through fetches, cuddles and laps
    this.petTag.setPosition(
      this.pet.img.x,
      this.pet.img.y - this.pet.img.originY * this.pet.img.displayHeight - 3,
    );
    // the cuddle hint rides along with him while the pointer rests on him
    if (this.hintPet.visible) {
      this.hintPet.setPosition(this.pet.img.x + 52, this.pet.img.y - 64);
    }
    // the tutorial's cuddle highlight follows him too
    if (this.tutHighlight?.follow) {
      this.tutHighlight.img.setPosition(this.pet.img.x + 52, this.pet.img.y - 64);
    }

    this.uiAccum += delta;
    if (this.uiAccum > 500) {
      this.uiAccum = 0;
      this.refreshUI();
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

  private refreshUI(): void {
    this.bars.update(this.save.needs);
    this.coinsHud.update(this.save.coins ?? 0);
    this.nameText.setText(this.save.name);
    this.petTag.setText(this.save.name);
    this.hearts.update(this.save.bondXp);
    // the treat stays locked and dim until the intro is done and enough
    // care actions have landed since the last one
    const treatLocked = !this.save.tutorialDone || !treatReady(this.save);
    this.treatBtn.setAlpha(treatLocked ? 0.45 : 1);
    if (treatLocked) this.treatBtn.disableInteractive();
    else this.treatBtn.setInteractive({ useHandCursor: true });
    const low = lowestNeed(this.save.needs);
    if (low) {
      const tex = NEED_ICONS[low.key];
      // the ball is a 16x16 grid: it halved so it sits with the 8x8 icons
      this.bubble.setTexture(tex).setScale(1).setVisible(true);
    } else {
      this.bubble.setVisible(false);
    }
  }

  // --- park actions ---

  /**
   * Big open-field fetch: the ball shoots out from its spot in the grass,
   * Crumpet chases it down, brings it back and drops it at its spot again,
   * ready for the next round.
   */
  private async fetch(): Promise<void> {
    if (this.busy) return;
    this.busy = true;
    this.save.dirt = Math.min(100, this.save.dirt + 8);
    sfx.play();

    // the ball launches from where it rests, away from the middle of the park
    const ball = this.ball;
    const dir = ball.x > 240 ? -1 : 1;
    const landX = Phaser.Math.Clamp(ball.x + dir * Phaser.Math.Between(140, 210), 36, 444);
    const landY = Phaser.Math.Clamp(BALL_Y + Phaser.Math.Between(-26, 14), 130, 290);
    // depth 9: above the pet (5) and every clothing layer (up to 8), so a
    // collar or hat never paints over the ball mid-carry
    ball.setDepth(9);
    const x0 = ball.x;
    const y0 = ball.y;
    const arc = 70 + Math.abs(landX - x0) * 0.25;
    const t = { v: 0 };
    this.tweens.add({
      targets: t,
      v: 1,
      duration: 900,
      ease: 'Sine.easeInOut',
      onUpdate: () => {
        ball.x = Phaser.Math.Linear(x0, landX, t.v);
        ball.y = Phaser.Math.Linear(y0, landY, t.v) - Math.sin(Math.PI * t.v) * arc;
        ball.setRotation(t.v * 8);
      },
      onComplete: () => {
        this.tweens.add({ targets: ball, y: landY - 16, duration: 180, yoyo: true, ease: 'Quad.easeOut' });
      },
    });

    await this.wait(650);
    // fetch keeps the old brisk pace
    await this.pet.walkTo(Phaser.Math.Clamp(landX - 18, 30, 450), landY + 4, 1200, 0, true);
    sfx.yip();
    // lift the ball from the grass up to his mouth first, so the pickup
    // reads as jaws closing round it rather than a paw-carry teleport
    const k = this.pet.img.scaleX / 4;
    await new Promise<void>((resolve) => {
      this.tweens.add({
        targets: ball,
        x: this.pet.img.x + 2 * k,
        y: this.pet.y - 50 * k,
        duration: 180,
        ease: 'Quad.easeOut',
        onComplete: () => resolve(),
      });
    });
    this.carriedBall = ball;
    this.pet.happy();
    await this.pet.walkTo(PET_X, PET_Y, 1200, 0, true);
    sfx.pant(3);

    this.carriedBall = null;
    // back to its spot: the ball drops to the grass at his side, bounces to
    // a stop, and stays there for the next game
    await new Promise<void>((resolve) => {
      this.tweens.add({
        targets: ball,
        x: BALL_X,
        y: BALL_Y,
        angle: 120,
        duration: 260,
        ease: 'Bounce.easeOut',
        onComplete: () => {
          ball.setRotation(0);
          ball.setDepth(4);
          resolve();
        },
      });
    });

    // same rule as home: fetch earns bond only while he wants more play
    care(this.save, { play: 25, love: 5 }, this.save.needs.play < NEED_FULL ? 5 : 0);
    this.pet.hearts(2);
    this.refreshUI();
    this.busy = false;
    // back at his spot after the carry: face the field again
    if (dogPackEnabled()) this.pet.setFacing(1);
    // intro step 10: fetch was the task
    if (this.tutStep === 9) {
      this.tutStep = 10;
      this.showTutStep();
    }
  }

  /**
   * Play with Friends: trot over to the nearest neighbour, nose boops all
   * round, tail wags for everyone. This is the social need's new home.
   */
  private async playFriends(): Promise<void> {
    if (this.busy) return;
    this.busy = true;
    const usePack = dogPackEnabled();
    this.save.dirt = Math.min(100, this.save.dirt + 5);

    // nearest friend by x distance
    const f = this.friends.reduce((best, cur) =>
      Math.abs(cur.img.x - this.pet.x) < Math.abs(best.img.x - this.pet.x) ? cur : best,
    );
    sfx.sniff();
    // friends live further off on the horizon and read smaller — shrink *as*
    // he trots over, so it reads as covering distance, not shrinking in place
    // (walkTo tweens the base position; the scale tween runs alongside it)
    // the face hint keeps him looking at the friend even when the walk is
    // mostly vertical
    void this.pet.walkTo(
      f.img.x - 40,
      f.baseY + 10,
      1200,
      Math.sign(f.img.x - this.pet.x) || 1,
    );
    await this.pet.setScaleUniform(f.img.scaleX, 1200);
    sfx.bark();

    // excited wags all round
    this.pet.setWiggle(true);
    this.tweens.add({
      targets: f.img,
      angle: { from: -6, to: 6 },
      duration: 160,
      yoyo: true,
      repeat: 9,
      onComplete: () => f.img.setAngle(0),
    });
    // social fulfilment gets the yellow hearts, not the pink love hearts
    this.pet.hearts(2, 'heart_yellow');
    await this.wait(800);
    sfx.bark();
    this.pet.sparkles(4, 'heart_yellow');
    sfx.play();
    await this.wait(800);

    this.pet.setWiggle(false);
    // a full social bar still gets the welcome, just no xp from it
    care(this.save, { social: 25, love: 5 }, this.save.needs.social < NEED_FULL ? 5 : 0);
    this.refreshUI();
    // and grow back *as* he trots home — same trick, reversed
    void this.pet.walkTo(PET_X, PET_Y, 1200);
    await this.pet.restoreScale(1200);
    // back at his spot: face the field again, not the way he came
    if (usePack) this.pet.setFacing(1);
    this.busy = false;
    // intro step 12: saying hello was the task
    if (this.tutStep === 11) {
      this.tutStep = 12;
      this.showTutStep();
    }
  }

  /**
   * Play: the whole pack loops the field in a chase-train — Crumpet leading,
   * the three neighbours bunched behind him at a quarter-turn each — for two
   * and a half laps, then everyone trots back to their spots. (No doubles:
   * it's the real friends doing the running.)
   */
  private async play(): Promise<void> {
    if (this.busy) return;
    this.busy = true;
    const usePack = dogPackEnabled();
    const breed = dogForSave(this.save.coat, this.save.dog);
    this.save.dirt = Math.min(100, this.save.dirt + 6);
    sfx.bark(); // "hey!" — and off they go

    const cx = 240;
    const cy = 196;
    const rx = 118;
    const ry = 26;
    // join the pack on the move: trot to the head of the formation while
    // shrinking to pack size, the neighbours trotting to their spots in the
    // same window — the same trick as meeting a friend, so there is no giant
    // shrinking in place before the run begins
    const join = 700;
    // the chase keeps the brisk pace, join and trot home alike
    void this.pet.walkTo(cx + rx, cy, join, 0, true);
    await this.pet.setScaleUniform(usePack ? packScaleFor(breed, 1.6) : 1.6, join);
    if (usePack) {
      // off they go: everyone on the run animation for the laps
      this.pet.setMotion('run');
      for (const f of this.friends) {
        (f.img as Phaser.GameObjects.Sprite).play(dogAnimKey(f.breed, 'run'), true);
      }
    }
    await Promise.all(
      this.friends.map((f, i) => {
        const a = -(i + 1) * (Math.PI / 2);
        return new Promise<void>((resolve) => {
          this.tweens.add({
            targets: f.img,
            x: cx + rx * Math.cos(a),
            duration: join,
            ease: 'Sine.easeInOut',
          });
          this.tweens.add({
            targets: f,
            baseY: cy + ry * Math.sin(a),
            duration: join,
            ease: 'Sine.easeInOut',
            onComplete: () => resolve(),
          });
        });
      }),
    );
    const LAPS = 2.5;
    const t = { a: 0 };
    // i = 0 is Crumpet, then the friends trailing a quarter-turn behind
    const put = (i: number): void => {
      const a = t.a - i * (Math.PI / 2);
      const x = cx + rx * Math.cos(a);
      const y = cy + ry * Math.sin(a);
      const depth = 3 + Math.round((y - (cy - ry)) / 8);
      if (i === 0) {
        // face the way the lap carries him (pack art faces left by default)
        if (usePack && Math.abs(x - this.pet.img.x) > 0.01) {
          this.pet.setFacing(x - this.pet.img.x);
        }
        this.pet.setBase(x, y);
        this.pet.setDepth(depth); // keeps his shadow with him
      } else {
        const f = this.friends[i - 1];
        if (usePack && Math.abs(x - f.img.x) > 0.01) f.img.setFlipX(x > f.img.x);
        f.img.setPosition(x, y);
        f.baseY = y;
        f.img.setDepth(depth);
      }
    };
    this.tweens.add({
      targets: t,
      a: LAPS * Math.PI * 2,
      duration: 6500,
      ease: 'Sine.easeInOut',
      onUpdate: () => {
        for (let i = 0; i <= this.friends.length; i++) put(i);
      },
    });
    await this.wait(6800);
    sfx.pant(5); // very tired, very happy

    // settle back to the spots they started from
    this.pet.setDepth(5);
    for (const f of this.friends) f.img.setDepth(1);
    if (usePack) {
      // the trot home: walk cycles until everyone is back at their spot
      for (const f of this.friends) {
        (f.img as Phaser.GameObjects.Sprite).play(dogAnimKey(f.breed, 'walk'), true);
      }
    }
    await Promise.all([
      // …and back to his own size while walking home
      (async () => {
        void this.pet.walkTo(PET_X, PET_Y, 1000, 0, true);
        await this.pet.restoreScale(1000);
      })(),
      ...this.friends.map(
        (f) =>
          new Promise<void>((resolve) => {
            this.tweens.add({ targets: f.img, x: f.homeX, duration: 700, ease: 'Sine.easeInOut' });
            this.tweens.add({ targets: f, baseY: f.homeY, duration: 700, ease: 'Sine.easeInOut' });
            this.time.delayedCall(720, resolve);
          }),
      ),
    ]);

    if (usePack) {
      for (const f of this.friends) {
        (f.img as Phaser.GameObjects.Sprite).play(dogAnimKey(f.breed, 'idle'), true);
      }
      // home at his spot: facing the field, as ever
      this.pet.setFacing(1);
    }

    care(this.save, { social: 25, play: 15 }, this.save.needs.social < NEED_FULL ? 5 : 0);
    this.pet.sparkles(4, 'icon_puff', 0xd8cfc4);
    // social fulfilment gets the yellow hearts, matching the bar's colour
    this.pet.hearts(2, 'heart_yellow');
    this.pet.happy();
    this.refreshUI();
    this.busy = false;
    // intro step 13: the chase was the task
    if (this.tutStep === 12) {
      this.tutStep = 13;
      this.showTutStep();
    }
  }

  private async cuddle(): Promise<void> {
    if (this.busy) return;
    this.busy = true;
    // the same cosy-sleeve cuddle as home, not a lonely boop
    await cuddleVisuals(this, this.pet, this.save.coat, (ms) => this.wait(ms));
    care(this.save, { love: 25 }, this.save.needs.love < NEED_FULL ? 5 : 0);
    this.pet.happy();
    this.refreshUI();
    await this.wait(340);
    this.busy = false;
    // intro step 11: the park cuddle was the task, and the tour waits for
    // the sleeves to finish their wrap before it moves on
    if (this.tutStep === 10) {
      this.tutStep = 11;
      this.showTutStep();
    }
  }

  /**
   * A treat, earned not handed out: the button only wakes after enough
   * care actions, and the moment itself lives in the shared giveTreat so
   * home and park play it the same way.
   */
  private async treat(): Promise<void> {
    if (this.busy) return;
    if (!this.save.tutorialDone || !treatReady(this.save)) return;
    this.busy = true;
    await giveTreat(this, this.pet, this.save);
    this.refreshUI();
    await this.wait(300);
    this.busy = false;
  }

  /**
   * The signpost is the Home button: Crumpet trots over to it first, stands
   * by the board a moment, and then off home.
   */
  private async goHomeSign(): Promise<void> {
    if (this.busy) return;
    this.busy = true;
    const dir = Math.sign(SIGN_X - this.pet.x) || -1;
    await this.pet.walkTo(SIGN_X + 28, SIGN_Y, 1000, dir);
    this.busy = false;
    this.goHome();
  }

  private goHome(): void {
    if (this.busy) return;
    // intro step 14: the tour continues back home
    if (this.tutStep === 13) {
      this.save.tutStep = 14;
    }
    // the muddy goodbye: the park is mud country, so he always comes home
    // visibly dirty and the wash is basically owed
    this.save.dirt = Math.max(this.save.dirt, DIRT_AFTER_PARK);
    writeSave(this.save);
    sfx.click();
    // the signpost now opens the world map rather than walking straight home:
    // the player picks where to go next
    this.scene.start('World', { from: 'Park' });
  }

  /* --------------------- the park leg of the intro tour --------------------- */

  private clearTut(): void {
    this.tutHighlight?.tween.remove();
    this.tutHighlight?.img.destroy();
    this.tutHighlight = null;
    for (const o of this.tutObjs) o.destroy();
    this.tutObjs = [];
  }

  private finishTut(): void {
    this.save.tutorialDone = true;
    this.save.tutStep = TUT_STEPS.length;
    writeSave(this.save);
    this.tutStep = -1;
    this.clearTut();
    this.applyTutGate();
  }

  /**
   * The tutorial gate: the signpost stays dimmed and unclickable until step
   * 13 asks for it, the visiting dog waits for step 11 and the chase pair
   * for step 12, so the whole park wakes up one step at a time.
   */
  private applyTutGate(): void {
    const inTour =
      !this.save.tutorialDone && this.tutStep >= PARK_STEP_FROM && this.tutStep <= PARK_STEP_TO;
    const signBlocked = inTour && this.tutStep <= 12;
    this.sign.setAlpha(signBlocked ? 0.45 : 1);
    if (signBlocked) this.sign.disableInteractive();
    else this.sign.setInteractive({ useHandCursor: true });
    const visitOn = !inTour || this.tutStep >= 11;
    const chaseOn = !inTour || this.tutStep >= 12;
    this.friends.forEach((f, i) => {
      const on = i === 0 ? visitOn : chaseOn;
      f.img.setAlpha(on ? 1 : 0.45);
      f.tag.setAlpha(on ? 1 : 0.45);
      if (on) f.img.setInteractive({ useHandCursor: true });
      else f.img.disableInteractive();
    });
  }

  private showTutStep(): void {
    this.clearTut();
    const step = this.tutStep;
    if (step < PARK_STEP_FROM || step > PARK_STEP_TO) return;
    this.save.tutStep = step;

    for (const o of drawTutDialog(this, step, this.save.name, {
      onContinue: () => undefined,
      onSkip: () => this.finishTut(),
    })) {
      this.tutObjs.push(o);
    }

    const targets: Record<
      number,
      { tex: string; x: number; y: number; follow: boolean; scale?: number }
    > = {
      9: { tex: 'ball', x: BALL_X, y: BALL_Y, follow: false, scale: 1 },
      10: { tex: 'heart', x: 0, y: 0, follow: true, scale: 1 },
      11: { tex: 'heart_yellow', x: 188, y: 116, follow: false, scale: 1 },
      12: { tex: 'icon_bone', x: 262, y: 128, follow: false, scale: 1 },
      13: { tex: 'icon_house', x: SIGN_X, y: SIGN_Y - 90, follow: false, scale: 1 },
    };
    const t = targets[step];
    if (t) this.tutHighlight = addTutHighlight(this, t);

    this.applyTutGate();
  }

  private wait(ms: number): Promise<void> {
    return new Promise((resolve) => this.time.delayedCall(ms, () => resolve()));
  }
}
