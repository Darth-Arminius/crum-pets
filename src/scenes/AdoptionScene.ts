import * as Phaser from 'phaser';
import { COATS } from '../pixelart/sprites';
import { sfx } from '../game/audio';
import { loadSave, newSave, writeSave } from '../game/state';
import {
  ensureAllTextures,
  ensurePetTexture,
  fitCamera,
  makeButton,
  uiText,
} from '../game/ui';

const INK = '#5a4032';

/**
 * First run: choose a coat, give Crumpet a name, adopt!
 * If a save already exists this scene immediately hands over to Home.
 */
export class AdoptionScene extends Phaser.Scene {
  private selected = 'golden';
  private nameInput: HTMLInputElement | null = null;
  private ring!: Phaser.GameObjects.Rectangle;
  private chips: {
    coat: string;
    img: Phaser.GameObjects.Image;
    label: Phaser.GameObjects.Text;
  }[] = [];

  constructor() {
    super('Adoption');
  }

  create(): void {
    // Already have a pet? Skip straight home.
    if (loadSave()) {
      this.scene.start('Home');
      return;
    }

    ensureAllTextures(this);
    this.add.rectangle(0, 0, 480, 320, 0xf7e8f0).setOrigin(0, 0);

    uiText(this, 240, 26, 'A new friend awaits!', {
      fontFamily: 'monospace',
      fontSize: '20px',
      color: INK,
      fontStyle: 'bold',
    }).setOrigin(0.5);
    uiText(this, 240, 50, 'Pick a coat for your very own Crum Pet', {
      fontFamily: 'monospace',
      fontSize: '11px',
      color: '#9a7b66',
    }).setOrigin(0.5);

    // --- coat chips ---
    const coats = Object.keys(COATS);
    const startX = 240 - ((coats.length - 1) * 88) / 2;
    coats.forEach((coat, i) => {
      ensurePetTexture(this, coat);
      const x = startX + i * 88;
      const img = this.add.image(x, 128, `dach_${coat}`).setScale(2);
      img.setInteractive({ useHandCursor: true });
      img.on('pointerdown', () => {
        this.selected = coat;
        sfx.click();
        this.refreshChips();
      });
      const label = uiText(this, x, 162, coat, {
        fontFamily: 'monospace',
        fontSize: '10px',
        color: INK,
      }).setOrigin(0.5);
      this.chips.push({ coat, img, label });
    });

    // selection ring behind the chosen chip
    this.ring = this.add
      .rectangle(startX, 138, 76, 92)
      .setStrokeStyle(3, 0xe8737c);
    this.ring.setDepth(-1);
    this.refreshChips();

    // --- name input: a real DOM input positioned over the canvas myself,
    // so the mobile keyboard works and placement survives any scale mode ---
    uiText(this, 240, 196, 'name:', {
      fontFamily: 'monospace',
      fontSize: '12px',
      color: INK,
    }).setOrigin(0.5);
    this.mountNameInput();

    // --- adopt! ---
    makeButton(
      this,
      240,
      278,
      150,
      38,
      { texture: 'icon_house', scale: 2 },
      'Adopt!',
      () => this.adopt()
    );

    fitCamera(this);
    this.positionNameInput();
    this.input.once('pointerdown', () => sfx.click());
  }

  private refreshChips(): void {
    const idx = Object.keys(COATS).indexOf(this.selected);
    const startX = 240 - ((Object.keys(COATS).length - 1) * 88) / 2;
    this.ring.x = startX + idx * 88;
    for (const c of this.chips) {
      const on = c.coat === this.selected;
      c.img.setAlpha(on ? 1 : 0.75);
      c.label.setColor(on ? '#c2506b' : INK);
      c.label.setFontStyle(on ? 'bold' : '');
    }
  }

  /** Fixed-position input layered over the canvas, re-placed on resize. */
  private mountNameInput(): void {
    const input = document.createElement('input');
    input.type = 'text';
    input.value = 'Crumpet';
    input.maxLength = 12;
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

  private onResize = (): void => {
    // Let Phaser finish its own resize handling before re-measuring.
    requestAnimationFrame(() => this.positionNameInput());
  };

  private positionNameInput(): void {
    const input = this.nameInput;
    if (!input) return;
    const rect = this.game.canvas.getBoundingClientRect();
    // The fitted camera keeps the 480x320 world centered on (240, 160), so
    // a world point maps to page coords as: canvas center + (world - center) * zoom.
    const zoom = this.cameras.main.zoom;
    const w = 170 * zoom;
    const h = 30 * zoom;
    const sx = rect.left + rect.width / 2;
    const sy = rect.top + rect.height / 2 + (224 - 160) * zoom;
    input.style.width = `${w}px`;
    input.style.height = `${h}px`;
    input.style.fontSize = `${Math.max(11, Math.round(15 * zoom))}px`;
    input.style.left = `${sx - w / 2}px`;
    input.style.top = `${sy - h / 2}px`;
  }

  private adopt(): void {
    const name = (this.nameInput?.value ?? '').trim() || 'Crumpet';
    const save = newSave(name, this.selected);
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
