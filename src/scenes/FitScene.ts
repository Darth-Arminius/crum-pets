import * as Phaser from 'phaser';
import { outfitPlacement, MOTION_SHIFT } from '../game/outfit';
import {
  ensureWardrobeTextures,
  itemById,
  placementFor,
  textureFor,
  type Slot,
  type WardrobeItem,
} from '../game/wardrobe';
import { fitCamera, uiText } from '../game/ui';
import {
  DOG_BODIES,
  DOG_BREED_IDS,
  DOG_ORIGIN_Y,
  breedOf,
  dogScale,
  ensureDogAnims,
  preloadDogPack,
} from '../v3/dogpack';
import { BREED_FITS } from '../v3/clothing-fits';

/**
 * Dev-only clothing fitting page, opened with the #fit hash. Renders every
 * breed with a hat, jumper and collar at once so the per-breed fits in
 * v3/clothing-fits.ts can be eyeballed and adjusted. Click a dog for a big
 * close-up with anchor crosshairs and live values. Not part of the game's
 * scene list unless the hash asks for it, so players never see it.
 *
 * A small console API drives tuning without reloads:
 *   __fit.dump()                        the whole table as JSON
 *   __fit.set('husky', 'hat', -15, -36) move one fit (optional size arg)
 *   __fit.focus('husky')                open the close-up for a breed
 *   __fit.motion('sleep')               check the clothes against a pose
 *
 * A DOM panel (built in buildPanel) sits beside the canvas: click a dog,
 * nudge each slot 1px per click with the arrow buttons, then copy the whole
 * table from the textarea and hand it over.
 */

/** One representative piece per slot; fits are per slot, so any piece works. */
const PROBE_ITEMS: Record<Slot, string> = {
  hat: 'acc_santa',
  jumper: 'acc_jumper_red',
  collar: 'acc_collar_red',
};

/**
 * Grid growth factor. Every grid dog is drawn through dogScale(), the same
 * normalisation the game uses, so all breeds share one on-screen body height
 * and the fits look exactly as they do in play, just smaller. A uniform
 * sprite scale instead made tall breeds loom and short ones shrink, which
 * threw every fit off by eye.
 */
const GRID_GROWTH = 0.55;
const FOCUS_GROWTH = 1.2;

interface FitCell {
  breed: string;
  dog: string;
  scale: number;
  sprite: Phaser.GameObjects.Sprite;
  items: Partial<Record<Slot, Phaser.GameObjects.Image>>;
}

export class FitScene extends Phaser.Scene {
  private motion = 'idle';
  private focusBreed = '';
  private cells: FitCell[] = [];
  private focusLayer!: Phaser.GameObjects.Layer;
  private crossLayer!: Phaser.GameObjects.Layer;
  private focusBg?: Phaser.GameObjects.Rectangle;
  private focusDog?: Phaser.GameObjects.Sprite;
  private focusItems: Partial<Record<Slot, Phaser.GameObjects.Image>> = {};
  private readout?: Phaser.GameObjects.Text;
  private panel?: HTMLDivElement;
  private panelBreed?: HTMLDivElement;
  private panelOut?: HTMLTextAreaElement;
  private panelValues: Partial<Record<Slot, HTMLSpanElement>> = {};

  constructor() {
    super('Fit');
  }

  preload(): void {
    // one variant per breed is enough; idle for tuning, sleep to check the
    // pose shifts (the collar hides while dozing, by design)
    preloadDogPack(this, DOG_BREED_IDS.map((b) => `${b}-1`), ['idle', 'sleep']);
  }

  create(): void {
    ensureWardrobeTextures(this);
    ensureDogAnims(this, DOG_BREED_IDS.map((b) => `${b}-1`), ['idle', 'sleep']);
    this.add.rectangle(0, 0, 480, 320, 0xf7e8f0).setOrigin(0, 0).setDepth(-10);

    // 4x4 grid of every breed, dressed in all three slots at once
    DOG_BREED_IDS.forEach((breed, i) => {
      const col = i % 4;
      const row = Math.floor(i / 4);
      const cx = 60 + col * 120;
      const feetY = 66 + row * 80;
      const dog = `${breed}-1`;
      const scale = dogScale(dog, GRID_GROWTH);
      const sprite = this.add
        .sprite(cx, feetY, `dog_${dog}_idle`)
        .setOrigin(0.5, DOG_ORIGIN_Y)
        .setScale(scale)
        .setDepth(5)
        .setInteractive({ useHandCursor: true });
      sprite.play(`dog_${dog}_idle`, true);
      const items: Partial<Record<Slot, Phaser.GameObjects.Image>> = {};
      for (const slot of ['hat', 'jumper', 'collar'] as const) {
        const item = itemById(PROBE_ITEMS[slot])!;
        items[slot] = this.add
          .image(cx, feetY, textureFor(item, true))
          .setOrigin(0.5, 1)
          .setDepth(6);
      }
      uiText(this, cx, feetY + 5, breed, {
        fontFamily: 'monospace',
        fontSize: '8px',
        color: '#8a6a52',
      })
        .setOrigin(0.5, 0)
        .setDepth(7);
      sprite.on('pointerdown', () => this.setFocus(breed));
      this.cells.push({ breed, dog, scale, sprite, items });
    });

    this.focusLayer = this.add.layer().setDepth(50);
    this.crossLayer = this.add.layer().setDepth(80);
    this.installApi();
    this.buildPanel();
    this.events.once('shutdown', () => this.panel?.remove());
    this.refresh();
    fitCamera(this);
  }

  /**
   * The manual tuning panel: one row per slot with 1px nudge buttons and a
   * live textarea holding the whole table in the paste-back format. DOM
   * rather than canvas text so the output is selectable and copyable.
   */
  private buildPanel(): void {
    const panel = document.createElement('div');
    panel.style.cssText =
      'position:fixed;top:8px;right:8px;z-index:10;width:270px;' +
      'background:#fff7ef;border:2px solid #8a5a30;border-radius:8px;' +
      'padding:8px 10px;font:11px monospace;color:#5a4032;';

    const title = document.createElement('div');
    title.textContent = 'clothing fits (dev)';
    title.style.cssText = 'font-weight:bold;margin-bottom:2px;';
    const hint = document.createElement('div');
    hint.textContent = 'click a dog, then nudge 1px per click';
    hint.style.cssText = 'color:#8a6a52;margin-bottom:6px;';
    this.panelBreed = document.createElement('div');
    this.panelBreed.textContent = 'no dog selected';
    this.panelBreed.style.cssText = 'font-weight:bold;margin-bottom:4px;';
    panel.append(title, hint, this.panelBreed);

    const btnCss = 'font:11px monospace;padding:1px 6px;cursor:pointer;';
    for (const slot of ['hat', 'jumper', 'collar'] as const) {
      const row = document.createElement('div');
      row.style.cssText = 'display:flex;align-items:center;gap:4px;margin-bottom:4px;';
      const label = document.createElement('span');
      label.textContent = slot;
      label.style.cssText = 'width:44px;';
      const value = document.createElement('span');
      value.style.cssText = 'width:92px;';
      this.panelValues[slot] = value;
      const nudge = (glyph: string, dx: number, dy: number): void => {
        const b = document.createElement('button');
        b.textContent = glyph;
        b.style.cssText = btnCss;
        b.addEventListener('click', () => this.nudge(this.focusBreed, slot, dx, dy));
        row.appendChild(b);
      };
      row.append(label, value);
      nudge('<', -1, 0);
      nudge('>', 1, 0);
      nudge('^', 0, -1);
      nudge('v', 0, 1);
      panel.appendChild(row);
    }

    this.panelOut = document.createElement('textarea');
    this.panelOut.readOnly = true;
    this.panelOut.rows = 17;
    this.panelOut.style.cssText =
      'width:100%;box-sizing:border-box;font:10px monospace;margin-top:4px;';
    const copy = document.createElement('button');
    copy.textContent = 'copy all fits';
    copy.style.cssText = `${btnCss}margin-top:4px;`;
    copy.addEventListener('click', () => {
      const text = this.fitsText();
      this.panelOut!.value = text;
      this.panelOut!.select();
      if (navigator.clipboard?.writeText) {
        navigator.clipboard.writeText(text).catch(() => document.execCommand('copy'));
      } else {
        document.execCommand('copy');
      }
      copy.textContent = 'copied!';
      window.setTimeout(() => (copy.textContent = 'copy all fits'), 1200);
    });
    panel.append(this.panelOut, copy);

    document.body.appendChild(panel);
    this.panel = panel;
    this.updatePanel();
  }

  /**
   * Move one fit by a whole pixel. A breed missing an entry for the slot is
   * seeded from the shared anchors first, so the first nudge starts from
   * wherever the piece currently sits rather than jumping to zero.
   */
  private nudge(breed: string, slot: Slot, dx: number, dy: number): void {
    if (!breed) return;
    const key = breedOf(breed);
    const row = (BREED_FITS[key] ??= {});
    let fit = row[slot];
    if (!fit) {
      const { anchor } = placementFor(itemById(PROBE_ITEMS[slot])!, true);
      const rigK = DOG_BODIES[`${key}-1`].h / 23;
      fit = row[slot] = {
        pos: [Math.round(anchor[0] * rigK * 10) / 10, Math.round(anchor[1] * rigK * 10) / 10],
      };
    }
    fit.pos[0] = Math.round((fit.pos[0] + dx) * 10) / 10;
    fit.pos[1] = Math.round((fit.pos[1] + dy) * 10) / 10;
    this.refresh();
    this.updatePanel();
  }

  /** The paste-back format: one line per breed, slot then [x,y] in frame px. */
  private fitsText(): string {
    return DOG_BREED_IDS.map((b) => {
      const row = BREED_FITS[b];
      const part = (slot: Slot): string => {
        const f = row?.[slot];
        const size = f?.size !== undefined ? ` size x${f.size}` : '';
        return f ? `${slot} [${f.pos[0]},${f.pos[1]}]${size}` : `${slot} -`;
      };
      return `${b}: ${part('hat')} ${part('jumper')} ${part('collar')}`;
    }).join('\n');
  }

  /** Sync the panel's labels and textarea with the current table. */
  private updatePanel(): void {
    if (!this.panel) return;
    const breed = this.focusBreed;
    this.panelBreed!.textContent = breed ? `dog: ${breed}` : 'no dog selected (click one)';
    for (const slot of ['hat', 'jumper', 'collar'] as const) {
      const span = this.panelValues[slot];
      if (!span) continue;
      const fit = breed ? BREED_FITS[breedOf(breed)]?.[slot] : undefined;
      span.textContent = fit ? `[${fit.pos[0]}, ${fit.pos[1]}]` : 'shared';
    }
    this.panelOut!.value = this.fitsText();
  }

  /** Re-place every overlay from the current fit table and pose state. */
  private refresh(): void {
    for (const cell of this.cells) this.placeCell(cell);
    if (this.focusBreed) this.placeFocus();
  }

  private placeCell(cell: FitCell): void {
    const hidden = !!this.focusBreed;
    cell.sprite.setVisible(!hidden);
    for (const img of Object.values(cell.items)) img?.setVisible(!hidden);
    if (hidden) return;
    this.placeItems(
      cell.dog,
      cell.sprite.x,
      cell.sprite.y,
      cell.scale,
      cell.items,
      5,
      Number(cell.sprite.frame.name) || 0,
    );
  }

  /** Position one dog's pieces via the game's shared placement maths. */
  private placeItems(
    dog: string,
    dogX: number,
    dogY: number,
    scale: number,
    items: Partial<Record<Slot, Phaser.GameObjects.Image>>,
    baseDepth: number,
    frameIndex: number,
  ): void {
    const layer = { jumper: 1, collar: 2, hat: 3 } as const;
    for (const slot of ['hat', 'jumper', 'collar'] as const) {
      const img = items[slot];
      const item = itemById(PROBE_ITEMS[slot])!;
      if (!img) continue;
      const p = this.place(dog, dogX, dogY, scale, item, frameIndex);
      img
        .setPosition(p.x, p.y)
        .setScale(p.scaleX, p.scaleY)
        .setDepth(baseDepth + layer[slot])
        .setVisible(p.visible);
    }
  }

  private place(
    dog: string,
    dogX: number,
    dogY: number,
    scale: number,
    item: WardrobeItem,
    frameIndex: number,
  ) {
    return outfitPlacement({
      breed: dog,
      item,
      animated: true,
      motion: this.motion,
      frameIndex,
      dogX,
      dogY,
      sx: scale,
      sy: scale,
      angleDeg: 0,
      flip: false,
    });
  }

  private setFocus(breed: string): void {
    this.focusBreed = breed;
    this.focusLayer.removeAll(true);
    this.crossLayer.removeAll(true);
    for (const img of Object.values(this.focusItems)) img?.destroy();
    this.focusItems = {};
    this.focusDog?.destroy();
    this.focusDog = undefined;
    this.focusBg?.destroy();
    this.focusBg = undefined;
    this.readout?.destroy();
    this.readout = undefined;

    if (!breed) {
      this.refresh();
      this.updatePanel();
      return;
    }

    // dim the grid behind the close-up so the eye goes straight to the dog
    this.focusBg = this.add.rectangle(0, 0, 480, 320, 0xf7e8f0, 1).setOrigin(0, 0);
    this.focusLayer.add(this.focusBg);

    const dog = `${breed}-1`;
    const scale = (23 * 4 * FOCUS_GROWTH) / DOG_BODIES[dog].h;
    // parked left of centre: the DOM tuning panel sits over the right side
    this.focusDog = this.add
      .sprite(160, 224, `dog_${dog}_${this.motion}`)
      .setOrigin(0.5, DOG_ORIGIN_Y)
      .setScale(scale);
    this.focusDog.play(`dog_${dog}_${this.motion}`, true);
    this.focusLayer.add(this.focusDog);

    for (const slot of ['hat', 'jumper', 'collar'] as const) {
      const item = itemById(PROBE_ITEMS[slot])!;
      this.focusItems[slot] = this.add
        .image(160, 224, textureFor(item, true))
        .setOrigin(0.5, 1);
      this.focusLayer.add(this.focusItems[slot]);
    }

    const title = uiText(this, 240, 10, `${breed}: fit close-up`, {
      fontFamily: 'monospace',
      fontSize: '12px',
      color: '#5a4032',
      fontStyle: 'bold',
    }).setOrigin(0.5, 0);
    const back = uiText(this, 240, 304, 'back to the grid', {
      fontFamily: 'monospace',
      fontSize: '10px',
      color: '#fff7ef',
      backgroundColor: '#8a5a30',
      padding: { x: 8, y: 4 },
    })
      .setOrigin(0.5, 0.5)
      .setInteractive({ useHandCursor: true });
    back.on('pointerdown', () => this.setFocus(''));
    this.readout = uiText(this, 10, 250, '', {
      fontFamily: 'monospace',
      fontSize: '9px',
      color: '#5a4032',
      align: 'left',
    }).setOrigin(0, 0);
    this.focusLayer.add([title, back, this.readout]);

    this.refresh();
    this.updatePanel();
  }

  private placeFocus(): void {
    if (!this.focusDog || !this.focusBreed) return;
    const scale = (23 * 4 * FOCUS_GROWTH) / DOG_BODIES[`${this.focusBreed}-1`].h;
    const frameIndex = Number(this.focusDog.frame.name) || 0;
    const layer = { jumper: 1, collar: 2, hat: 3 } as const;
    this.crossLayer.removeAll(true);
    for (const slot of ['hat', 'jumper', 'collar'] as const) {
      const img = this.focusItems[slot];
      const item = itemById(PROBE_ITEMS[slot])!;
      if (!img) continue;
      const p = this.place(this.focusBreed, this.focusDog.x, this.focusDog.y, scale, item, frameIndex);
      img
        .setPosition(p.x, p.y)
        .setScale(p.scaleX, p.scaleY)
        .setDepth(56 + layer[slot])
        .setVisible(p.visible);
      if (!p.visible) continue;
      // magenta cross at the piece's anchor (bottom-centre origin)
      const h = this.add.rectangle(p.x, p.y, 7, 1, 0xff00d4);
      const v = this.add.rectangle(p.x, p.y, 1, 7, 0xff00d4);
      this.crossLayer.add([h, v]);
    }
    if (this.readout) {
      const lines = (['hat', 'jumper', 'collar'] as const).map((slot) => {
        const fit = BREED_FITS[breedOf(this.focusBreed)]?.[slot];
        const pos = fit ? `[${fit.pos[0]}, ${fit.pos[1]}]` : 'shared anchors';
        const size = fit?.size !== undefined ? `  size x${fit.size}` : '';
        return `${slot.padEnd(6)} ${pos}${size}`;
      });
      this.readout.setText(lines.join('\n'));
    }
  }

  /**
   * The clothes must live-bob with the dog, frame for frame, exactly like
   * the home rig does: the pack bakes a 1px rise into alternating idle and
   * walk frames, and a tuning page that froze them on frame 0 would judge
   * every fit against a body the player never sees.
   */
  update(): void {
    this.refresh();
  }

  /** Console API for live tuning; harmless outside the #fit page. */
  private installApi(): void {
    const api = {
      breeds: [...DOG_BREED_IDS],
      dump: (): string => JSON.stringify(BREED_FITS, null, 2),
      get: (): typeof BREED_FITS => BREED_FITS,
      set: (breed: string, slot: Slot, x: number, y: number, size?: number): void => {
        const row = (BREED_FITS[breed] ??= {});
        row[slot] = size !== undefined ? { pos: [x, y], size } : { pos: [x, y] };
        this.refresh();
      },
      focus: (breed = ''): void => this.setFocus(breed),
      /** Live snapshot of the close-up dog's frame and piece positions. */
      probe: (): unknown => ({
        motion: this.motion,
        dogFrame: this.focusDog?.frame.name ?? null,
        items: Object.fromEntries(
          (['hat', 'jumper', 'collar'] as const).map((slot) => {
            const img = this.focusItems[slot];
            return [slot, img ? [Math.round(img.x * 100) / 100, Math.round(img.y * 100) / 100] : null];
          }),
        ),
      }),
      shifts: (): typeof MOTION_SHIFT => MOTION_SHIFT,
      setShift: (motion: string, slot: Slot, v: number): void => {
        const row = (MOTION_SHIFT[motion] ??= {});
        row[slot] = v;
        this.refresh();
      },
      motion: (m: string): void => {
        this.motion = m;
        for (const cell of this.cells) {
          cell.sprite.setTexture(`dog_${cell.dog}_${m}`);
          cell.sprite.play(`dog_${cell.dog}_${m}`, true);
        }
        if (this.focusBreed && this.focusDog) {
          const key = `dog_${this.focusBreed}-1_${m}`;
          this.focusDog.setTexture(key);
          this.focusDog.play(key, true);
        }
        this.refresh();
      },
    };
    (window as unknown as Record<string, unknown>).__fit = api;
  }
}