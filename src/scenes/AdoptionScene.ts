import * as Phaser from 'phaser';
import { sfx } from '../game/audio';
import { loadSave, newSave, writeSave } from '../game/state';
import { ensureAllTextures, fitCamera, makeButton, uiText } from '../game/ui';
import {
  ALL_DOG_IDS,
  DOG_BODIES,
  DOG_BREED_IDS,
  DOG_META,
  DOG_ORIGIN_Y,
  coatForVariant,
  dogIdleKey,
  dogScale,
  ensureDogAnims,
  preloadDogPack,
} from '../v3/dogpack';

const INK = '#5a4032';
const ROSE = '#b05a6a';

// layout constants (world is 480x320)
// the name row sits at the bottom: input left of centre, Adopt right
const NAME_X = 154;
const NAME_Y = 294;
const NAME_W = 112;
const ADOPT_X = 328;
const ADOPT_Y = 294;
const PREV_Y = 134;
const LABEL_Y = 146;
const COAT_Y = 184;
const BREED_ROWS = [216, 252];
const BREED_PITCH = 52;

/**
 * First run: pick a breed, a coat and a name, then adopt! The whole
 * Ultimate Dog Pack is on offer: 16 breeds x 3 coats, each previewed with
 * its idle animation. If a save already exists this scene immediately
 * hands over to Home.
 */
export class AdoptionScene extends Phaser.Scene {
  private dog = ALL_DOG_IDS[0];
  private nameInput: HTMLInputElement | null = null;
  private preview: Phaser.GameObjects.Sprite | null = null;
  private label!: Phaser.GameObjects.Text;
  private breedRing!: Phaser.GameObjects.Rectangle;
  private coatRing!: Phaser.GameObjects.Rectangle;
  private breedChips: { id: string; img: Phaser.GameObjects.Image }[] = [];
  private coatChips: { img: Phaser.GameObjects.Image }[] = [];

  constructor() {
    super('Adoption');
  }

  preload(): void {
    if (loadSave()) return; // skipping straight home; no need for the art
    // idle strips only: the whole pack is 48 dogs, motions come later
    preloadDogPack(this, ALL_DOG_IDS, ['idle']);
  }

  create(): void {
    // Already have a pet? Skip straight home.
    if (loadSave()) {
      this.scene.start('Home');
      return;
    }

    ensureAllTextures(this);
    ensureDogAnims(this, [...ALL_DOG_IDS], ['idle']);
    this.add.rectangle(0, 0, 480, 320, 0xf7e8f0).setOrigin(0, 0).setDepth(-10);

    uiText(this, 240, 20, 'A new friend awaits!', {
      fontFamily: 'monospace',
      fontSize: '20px',
      color: INK,
      fontStyle: 'bold',
    }).setOrigin(0.5);

    // --- the name, a real DOM input over the canvas (mobile keyboard) ---
    uiText(this, NAME_X - NAME_W / 2 - 24, NAME_Y, 'name:', {
      fontFamily: 'monospace',
      fontSize: '12px',
      color: INK,
    }).setOrigin(0.5);
    this.mountNameInput();

    // --- the big animated preview ---
    this.label = uiText(this, 240, LABEL_Y, '', {
      fontFamily: 'monospace',
      fontSize: '11px',
      color: ROSE,
      fontStyle: 'bold',
    }).setOrigin(0.5);

    // --- coat chips: the three variants of the chosen breed ---
    for (let i = 0; i < 3; i++) {
      const x = 240 + (i - 1) * 64;
      const img = this.add.image(x, COAT_Y, dogIdleKey(this.dog), 0)
        .setOrigin(0.5, DOG_ORIGIN_Y)
        .setScale(0.62)
        .setDepth(2);
      img.setInteractive({ useHandCursor: true });
      img.on('pointerdown', () => this.pickDog(`${this.breedOf()}-${i + 1}`));
      this.coatChips.push({ img });
    }
    this.coatRing = this.add
      .rectangle(0, 0, 10, 10)
      .setStrokeStyle(3, 0xe8737c)
      .setDepth(-5);

    // --- breed chips: two rows of eight ---
    DOG_BREED_IDS.forEach((breed, i) => {
      const row = Math.floor(i / 8);
      const col = i % 8;
      const x = 240 - ((DOG_BREED_IDS.length / 2 - 1) * BREED_PITCH) / 2 + col * BREED_PITCH;
      const y = BREED_ROWS[row];
      const id = `${breed}-1`;
      const img = this.add.image(x, y, dogIdleKey(id), 0)
        .setOrigin(0.5, DOG_ORIGIN_Y)
        .setScale(0.5)
        .setDepth(2);
      img.setInteractive({ useHandCursor: true });
      img.on('pointerdown', () => this.pickDog(id));
      this.breedChips.push({ id, img });
    });
    this.breedRing = this.add
      .rectangle(0, 0, 10, 10)
      .setStrokeStyle(3, 0xe8737c)
      .setDepth(-5);

    // --- adopt! ---
    makeButton(
      this,
      ADOPT_X,
      ADOPT_Y,
      150,
      38,
      { texture: 'icon_house', scale: 2 },
      'Adopt!',
      () => this.adopt()
    );

    fitCamera(this);
    this.positionNameInput();
    this.input.once('pointerdown', () => sfx.click());
    this.refresh();
  }

  /** The breed part of the current dog id. */
  private breedOf(): string {
    return this.dog.split('-')[0];
  }

  private pickDog(id: string): void {
    if (id === this.dog) return;
    this.dog = id;
    sfx.click();
    this.refresh();
  }

  /** Rebuild the preview and re-mark the selection rings and chips. */
  private refresh(): void {
    const meta = DOG_META[this.dog];
    this.label.setText(`${meta.name} · ${meta.variant}`);

    // the big preview: a fresh sprite each time, so the idle always restarts
    this.preview?.destroy();
    this.preview = this.add
      .sprite(240, PREV_Y, dogIdleKey(this.dog))
      .setOrigin(0.5, DOG_ORIGIN_Y)
      .setScale(dogScale(this.dog, 1))
      .play(dogIdleKey(this.dog), true);

    // coat chips follow the chosen breed; variant 1 sits left of centre
    const breed = this.breedOf();
    this.coatChips.forEach((c, i) => {
      const id = `${breed}-${i + 1}`;
      c.img.setTexture(dogIdleKey(id), 0);
      c.img.setAlpha(id === this.dog ? 1 : 0.7);
    });
    const variant = Number(this.dog.split('-')[1]);
    this.ringAround(this.coatRing, this.dog, 240 + (variant - 2) * 64, COAT_Y, 0.62);

    // breed ring sits under the chosen breed's first-variant chip
    const chip = this.breedChips.find((c) => c.id.startsWith(`${breed}-`));
    if (chip) {
      const i = this.breedChips.indexOf(chip);
      const row = Math.floor(i / 8);
      const col = i % 8;
      const x = 240 - ((DOG_BREED_IDS.length / 2 - 1) * BREED_PITCH) / 2 + col * BREED_PITCH;
      this.ringAround(this.breedRing, chip.id, x, BREED_ROWS[row], 0.5);
    }
    for (const c of this.breedChips) {
      c.img.setAlpha(c.id.startsWith(`${breed}-`) ? 1 : 0.7);
    }
  }

  /**
   * Size and centre a selection ring around the dog drawn at (x, y) with
   * scale s: the feet sit on y and the body grows upwards, so the ring
   * hugs the measured body box instead of guessing one size for all.
   */
  private ringAround(
    ring: Phaser.GameObjects.Rectangle,
    dogId: string,
    x: number,
    y: number,
    s: number
  ): void {
    const body = DOG_BODIES[dogId];
    const pad = 4;
    ring
      .setSize(body.w * s + pad * 2, body.h * s + pad * 2)
      .setPosition(x, y - (body.h * s) / 2);
  }

  /** Fixed-position input layered over the canvas, re-placed on resize. */
  private mountNameInput(): void {
    const input = document.createElement('input');
    input.type = 'text';
    // empty by default: the grey italic placeholder invites typing
    input.value = '';
    input.placeholder = 'Crumpet';
    input.maxLength = 12;
    input.className = 'crum-name';
    // letters (any script), spaces, hyphens and apostrophes only: names
    // stay creative, but nothing here can break the game's text rendering
    input.addEventListener('input', () => {
      input.value = input.value.replace(/[^\p{L} \-'’]/gu, '');
    });
    this.injectPlaceholderStyle();
    input.style.cssText = [
      'position:fixed',
      'z-index:50',
      'box-sizing:border-box',
      'font-family:monospace',
      'text-align:center',
      'border:2px solid #7a5c49',
      'border-radius:8px',
      'background:#fffaf2',
      `color:${INK}`,
      'outline:none',
      'pointer-events:auto',
    ].join(';');
    document.body.appendChild(input);
    this.nameInput = input;
    this.positionNameInput();
    window.addEventListener('resize', this.onResize);
    this.events.once('shutdown', () => {
      window.removeEventListener('resize', this.onResize);
      input.remove();
    });
  }

  /** One-off stylesheet so the placeholder reads grey and italic. */
  private injectPlaceholderStyle(): void {
    if (document.getElementById('crum-name-style')) return;
    const style = document.createElement('style');
    style.id = 'crum-name-style';
    style.textContent =
      '.crum-name::placeholder { color: #c3b2a4; font-style: italic; }';
    document.head.appendChild(style);
  }

  private onResize = (): void => {
    // Let Phaser finish its own resize handling before re-measuring.
    requestAnimationFrame(() => this.positionNameInput());
  };

  private positionNameInput(): void {
    const input = this.nameInput;
    if (!input) return;
    const rect = this.game.canvas.getBoundingClientRect();
    // The fitted camera keeps the 480x320 world centered on (240, 160), so
    // a world point maps to page coords as: canvas center + (world - center)
    // * zoom. The canvas can also be CSS-scaled against the game size, so
    // the zoom is corrected by the rect-to-game-size ratio.
    const zoom = this.cameras.main.zoom * (rect.width / this.scale.width);
    if (!isFinite(zoom) || zoom <= 0) return;
    const w = NAME_W * zoom;
    const h = 30 * zoom;
    const sx = rect.left + rect.width / 2 + (NAME_X - 240) * zoom;
    const sy = rect.top + rect.height / 2 + (NAME_Y - 160) * zoom;
    input.style.width = `${w}px`;
    input.style.height = `${h}px`;
    input.style.fontSize = `${Math.max(11, Math.round(15 * zoom))}px`;
    input.style.left = `${sx - w / 2}px`;
    input.style.top = `${sy - h / 2}px`;
  }

  private adopt(): void {
    const name = (this.nameInput?.value ?? '').trim() || 'Crumpet';
    // the coat is kept for the favicon and the hand-built renderer
    const save = newSave(name, coatForVariant(this.dog), this.dog);
    writeSave(save);
    sfx.adopt();

    // heart confetti, then home we go
    for (let i = 0; i < 10; i++) {
      const h = this.add
        .image(
          Phaser.Math.Between(20, 460),
          Phaser.Math.Between(40, 280),
          'heart'
        )
        .setScale(Phaser.Math.Between(2, 4))
        .setAlpha(0)
        .setDepth(60);
      this.tweens.add({
        targets: h,
        alpha: 1,
        y: h.y - 30,
        duration: 500,
        delay: i * 60,
        onComplete: () => {
          this.tweens.add({
            targets: h,
            alpha: 0,
            duration: 350,
            onComplete: () => {
              if (this.nameInput) this.nameInput.blur();
              this.scene.start('Home');
            },
          });
        },
      });
    }
  }
}