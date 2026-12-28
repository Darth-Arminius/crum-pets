import * as Phaser from 'phaser';
import { outfitPlacement, MOTION_SHIFT } from '../game/outfit';
import {
  ensureWardrobeTextures,
  itemById,
  itemsForSlot,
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
  breedSize,
  dogScale,
  ensureDogAnims,
  preloadDogPack,
} from '../v3/dogpack';
import { BREED_FITS } from '../v3/clothing-fits';

/**
 * Dev-only clothing fitting page, opened with the #fit hash. Renders every
 * breed so the per-breed fits in v3/clothing-fits.ts can be eyeballed and
 * adjusted. Click a dog for a big close-up with anchor crosshairs and live
 * values. Not part of the game's scene list unless the hash asks for it, so
 * players never see it.
 *
 * The panel's wear rows toggle what each slot draws: one piece per slot,
 * just like play, and tapping the worn piece again takes it off.
 *
 * A small console API drives tuning without reloads:
 *   __fit.dump()                        the whole table as JSON
 *   __fit.set('husky', 'hat', -15, -36) move one fit (optional size arg)
 *   __fit.focus('husky')                open the close-up for a breed
 *   __fit.motion('sleep')               check the clothes against a pose
 *   __fit.wear('hat', 'acc_santa')      put a piece on, '' takes it off
 *
 * A DOM panel (built in buildPanel) sits beside the canvas: click a dog,
 * nudge each slot 1px per click with the arrow buttons, then copy the whole
 * table from the textarea and hand it over. The pose buttons switch between
 * idle and sleep, and the nudge buttons choose whether the arrows edit the
 * idle fit or the breed's sleep offset, so sleep tuning can never disturb
 * the idle positions.
 */

/** One representative piece per slot; fits are per slot, so any piece works. */
const PROBE_ITEMS: Record<Slot, string> = {
  hat: 'acc_santa',
  jumper: 'acc_jumper_red',
  collar: 'acc_collar_red',
};

/** Every slot the page can draw; what a slot wears is a panel toggle. */
const ALL_SLOTS: readonly Slot[] = ['hat', 'jumper', 'collar'];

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
  /** Which position the arrow buttons edit: idle fit or sleep offset. */
  private nudgeMode: 'idle' | 'sleep' = 'idle';
  private poseBtns: HTMLButtonElement[] = [];
  private nudgeBtns: HTMLButtonElement[] = [];
  /** What each slot wears on the page; absent or '' means bare. */
  private worn: Partial<Record<Slot, string>> = { jumper: 'acc_jumper_red' };
  private wearChips: HTMLButtonElement[] = [];

  constructor() {
    super('Fit');
  }

  preload(): void {
    // one variant per breed is enough; idle for tuning, sleep and run to
    // check the pose shifts (the collar hides while dozing, by design)
    preloadDogPack(this, DOG_BREED_IDS.map((b) => `${b}-1`), ['idle', 'sleep', 'run']);
  }

  create(): void {
    ensureWardrobeTextures(this);
    ensureDogAnims(this, DOG_BREED_IDS.map((b) => `${b}-1`), ['idle', 'sleep', 'run']);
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
      for (const slot of ALL_SLOTS) {
        // one image per slot; the wear toggles swap its texture and show it
        const item = itemById(this.worn[slot] ?? PROBE_ITEMS[slot])!;
        items[slot] = this.add
          .image(cx, feetY, textureFor(item, true, breed, this.motion))
          .setOrigin(0.5, 1)
          .setDepth(6)
          .setVisible(!!this.worn[slot]);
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

    // pose switch: what the close-up (and grid) draws, idle or sleep
    const poseRow = document.createElement('div');
    poseRow.style.cssText = 'display:flex;align-items:center;gap:4px;margin-bottom:4px;';
    const poseLabel = document.createElement('span');
    poseLabel.textContent = 'pose';
    poseLabel.style.cssText = 'width:44px;';
    poseRow.appendChild(poseLabel);
    for (const m of ['idle', 'sleep', 'run'] as const) {
      const b = document.createElement('button');
      b.textContent = m;
      b.style.cssText = btnCss;
      b.addEventListener('click', () => this.setMotion(m));
      this.poseBtns.push(b);
      poseRow.appendChild(b);
    }
    panel.appendChild(poseRow);

    // nudge target: the arrows edit the idle fit or the sleep offset
    const modeRow = document.createElement('div');
    modeRow.style.cssText = 'display:flex;align-items:center;gap:4px;margin-bottom:6px;';
    const modeLabel = document.createElement('span');
    modeLabel.textContent = 'nudge';
    modeLabel.style.cssText = 'width:44px;';
    modeRow.appendChild(modeLabel);
    for (const mode of ['idle', 'sleep'] as const) {
      const b = document.createElement('button');
      b.textContent = mode === 'idle' ? 'idle pos' : 'sleep offset';
      b.style.cssText = btnCss;
      b.dataset.mode = mode;
      b.addEventListener('click', () => {
        this.nudgeMode = mode;
        this.updatePanel();
      });
      this.nudgeBtns.push(b);
      modeRow.appendChild(b);
    }
    panel.appendChild(modeRow);

    // wear toggles: one chip per piece, one piece per slot like play, and
    // tapping the worn chip again takes it off
    const wearTitle = document.createElement('div');
    wearTitle.textContent = 'wear (tap to toggle)';
    wearTitle.style.cssText = 'font-weight:bold;margin-bottom:2px;';
    panel.appendChild(wearTitle);
    for (const slot of ALL_SLOTS) {
      const row = document.createElement('div');
      row.style.cssText = 'display:flex;flex-wrap:wrap;gap:3px;align-items:center;margin-bottom:3px;';
      const label = document.createElement('span');
      label.textContent = slot;
      label.style.cssText = 'width:44px;';
      row.appendChild(label);
      for (const item of itemsForSlot(slot)) {
        const b = document.createElement('button');
        b.textContent = item.label;
        b.style.cssText = `${btnCss}font-size:10px;`;
        b.dataset.slot = slot;
        b.dataset.id = item.id;
        b.addEventListener('click', () => this.setWear(slot, this.worn[slot] === item.id ? '' : item.id));
        this.wearChips.push(b);
        row.appendChild(b);
      }
      panel.appendChild(row);
    }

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
   * Move the selected position by a whole pixel. In idle mode this edits the
   * breed's fit; in sleep mode it edits (or creates) the sleep offset, so
   * idle fits are never touched by sleep tuning. A breed missing the target
   * is seeded from wherever the piece currently sits, so the first nudge
   * never makes it jump.
   */
  private nudge(breed: string, slot: Slot, dx: number, dy: number): void {
    if (!breed) return;
    const key = breedOf(breed);
    const row = (BREED_FITS[key] ??= {});
    let fit = row[slot];
    const rigK = DOG_BODIES[`${key}-1`].h / 23;
    if (!fit) {
      const { anchor } = placementFor(itemById(PROBE_ITEMS[slot])!, true);
      fit = row[slot] = {
        pos: [Math.round(anchor[0] * rigK * 10) / 10, Math.round(anchor[1] * rigK * 10) / 10],
      };
    }
    if (this.nudgeMode === 'sleep') {
      if (!fit.sleep) {
        // start from the global shift the sleep pose currently applies, so
        // the first nudge only moves the piece, never re-seats it
        fit.sleep = [0, Math.round((MOTION_SHIFT.sleep?.[slot] ?? 0) * rigK * 10) / 10];
      }
      fit.sleep[0] = Math.round((fit.sleep[0] + dx) * 10) / 10;
      fit.sleep[1] = Math.round((fit.sleep[1] + dy) * 10) / 10;
    } else {
      fit.pos[0] = Math.round((fit.pos[0] + dx) * 10) / 10;
      fit.pos[1] = Math.round((fit.pos[1] + dy) * 10) / 10;
    }
    this.refresh();
    this.updatePanel();
  }

  /**
   * Swap what a slot wears across the whole page; '' means bare. A slot
   * only ever wears one piece at a time, exactly like play, so setting one
   * replaces whatever else the slot had on.
   */
  private setWear(slot: Slot, id: string): void {
    this.worn[slot] = id;
    this.syncTextures();
    this.refresh();
    this.updatePanel();
  }

  /** Retexture and show/hide every slot image to match the wear state. */
  private syncTextures(): void {
    const apply = (slot: Slot, img: Phaser.GameObjects.Image | undefined, breed: string): void => {
      if (!img) return;
      const id = this.worn[slot];
      const item = itemById(id ?? PROBE_ITEMS[slot])!;
      img.setTexture(textureFor(item, true, breed, this.motion)).setVisible(!!id);
    };
    for (const cell of this.cells) {
      for (const slot of ALL_SLOTS) apply(slot, cell.items[slot], cell.breed);
    }
    for (const slot of ALL_SLOTS) apply(slot, this.focusItems[slot], this.focusBreed);
  }

  /** The paste-back format: one line per breed, slot then [x,y] in frame px. */
  private fitsText(): string {
    return DOG_BREED_IDS.map((b) => {
      const row = BREED_FITS[b];
      const part = (slot: Slot): string => {
        const f = row?.[slot];
        if (!f) return `${slot} -`;
        const size = f.size !== undefined ? ` size x${f.size}` : '';
        const sleep = f.sleep ? ` s[${f.sleep[0]},${f.sleep[1]}]` : '';
        return `${slot} [${f.pos[0]},${f.pos[1]}]${size}${sleep}`;
      };
      return `${b}: ${part('hat')} ${part('jumper')} ${part('collar')}`;
    }).join('\n');
  }

  /** Sync the panel's labels and textarea with the current table. */
  private updatePanel(): void {
    if (!this.panel) return;
    const breed = this.focusBreed;
    this.panelBreed!.textContent = breed ? `dog: ${breed}` : 'no dog selected (click one)';
    for (const b of this.poseBtns) {
      const on = b.textContent === this.motion;
      b.style.background = on ? '#8a5a30' : '';
      b.style.color = on ? '#fff7ef' : '';
    }
    for (const b of this.nudgeBtns) {
      const on = b.dataset.mode === this.nudgeMode;
      b.style.background = on ? '#8a5a30' : '';
      b.style.color = on ? '#fff7ef' : '';
    }
    for (const b of this.wearChips) {
      const on = this.worn[b.dataset.slot as Slot] === b.dataset.id;
      b.style.background = on ? '#8a5a30' : '';
      b.style.color = on ? '#fff7ef' : '';
    }
    for (const slot of ['hat', 'jumper', 'collar'] as const) {
      const span = this.panelValues[slot];
      if (!span) continue;
      const fit = breed ? BREED_FITS[breedOf(breed)]?.[slot] : undefined;
      if (this.nudgeMode === 'sleep') {
        span.textContent = fit?.sleep ? `[${fit.sleep[0]}, ${fit.sleep[1]}]` : 'global';
      } else {
        span.textContent = fit ? `[${fit.pos[0]}, ${fit.pos[1]}]` : 'shared';
      }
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
    for (const slot of ALL_SLOTS) {
      const img = items[slot];
      if (!img) continue;
      const id = this.worn[slot];
      if (!id) {
        img.setVisible(false);
        continue;
      }
      const item = itemById(id)!;
      const p = this.place(dog, dogX, dogY, scale, item, frameIndex);
      // the pose can change without a wear toggle (the pose buttons), and
      // sleep swaps jumpers back to the barrel, so the texture follows too;
      // the dog id ('corgi-1') is narrowed to the bare breed for the lookup
      img.setTexture(textureFor(item, true, breedOf(dog), this.motion));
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
    const scale = ((23 * 4 * FOCUS_GROWTH) / DOG_BODIES[dog].h) * breedSize(dog);
    // parked left of centre: the DOM tuning panel sits over the right side
    this.focusDog = this.add
      .sprite(160, 224, `dog_${dog}_${this.motion}`)
      .setOrigin(0.5, DOG_ORIGIN_Y)
      .setScale(scale);
    this.focusDog.play(`dog_${dog}_${this.motion}`, true);
    this.focusLayer.add(this.focusDog);

    for (const slot of ALL_SLOTS) {
      const item = itemById(this.worn[slot] ?? PROBE_ITEMS[slot])!;
      this.focusItems[slot] = this.add
        .image(160, 224, textureFor(item, true, breed))
        .setOrigin(0.5, 1)
        .setVisible(!!this.worn[slot]);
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
    const scale = ((23 * 4 * FOCUS_GROWTH) / DOG_BODIES[`${this.focusBreed}-1`].h) * breedSize(`${this.focusBreed}-1`);
    const frameIndex = Number(this.focusDog.frame.name) || 0;
    const layer = { jumper: 1, collar: 2, hat: 3 } as const;
    this.crossLayer.removeAll(true);
    for (const slot of ALL_SLOTS) {
      const img = this.focusItems[slot];
      if (!img) continue;
      const id = this.worn[slot];
      if (!id) {
        img.setVisible(false);
        continue;
      }
      const item = itemById(id)!;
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
        const sleep =
          this.motion === 'sleep' && fit?.sleep ? `  sleep [${fit.sleep[0]}, ${fit.sleep[1]}]` : '';
        return `${slot.padEnd(6)} ${pos}${size}${sleep}`;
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

  /** Switch the whole page between poses and re-dress everyone. */
  private setMotion(m: string): void {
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
    this.updatePanel();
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
      /** Put a piece on a slot ('' takes the slot off), like the chips do. */
      wear: (slot: Slot, id: string): void => this.setWear(slot, id),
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
      setSleep: (breed: string, slot: Slot, dx: number, dy: number): void => {
        const row = (BREED_FITS[breed] ??= {});
        const fit = (row[slot] ??= { pos: [0, 0] });
        fit.sleep = [dx, dy];
        this.refresh();
        this.updatePanel();
      },
      motion: (m: string): void => this.setMotion(m),
    };
    (window as unknown as Record<string, unknown>).__fit = api;
  }
}