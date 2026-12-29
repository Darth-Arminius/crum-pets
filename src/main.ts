import * as Phaser from 'phaser';
import { AdoptionScene } from './scenes/AdoptionScene';
import { HomeScene } from './scenes/HomeScene';
import { ParkScene } from './scenes/ParkScene';
import { TransitionScene } from './scenes/TransitionScene';
import { WardrobeScene } from './scenes/WardrobeScene';
import { DecorateScene } from './scenes/DecorateScene';
import { BathroomScene } from './scenes/BathroomScene';
import { FitScene } from './scenes/FitScene';
import { HighStreetScene } from './scenes/HighStreetScene';
import { ShopInteriorScene } from './scenes/ShopInteriorScene';
import { ShoppingScene } from './scenes/ShoppingScene';
import { WorldMapScene } from './scenes/WorldMapScene';
import { setFavicon } from './game/favicon';
import { sfx } from './game/audio';
import { fitCamera } from './game/ui';

const config: Phaser.Types.Core.GameConfig = {
  type: Phaser.AUTO,
  parent: 'game',
  width: 480,
  height: 320,
  pixelArt: true,
  backgroundColor: '#2a1e2f',
  scale: {
    // RESIZE mode: the canvas backing store is always the window's native
    // pixel size, and fitCamera() (src/game/ui.ts) maps the fixed 480x320
    // world into it — crisp UI text on any screen, chunky pixel sprites,
    // perfectly centered on any aspect ratio.
    mode: Phaser.Scale.RESIZE,
    autoCenter: Phaser.Scale.NO_CENTER,
  },
  // The game boots into Adoption (or straight Home if a save exists).
  // #fit opens the dev-only clothing fitting grid (scenes/FitScene.ts),
  // #street the v4 downtown high street (scenes/HighStreetScene.ts), and
  // #map the v4 world map (scenes/WorldMapScene.ts). The travel routes carry
  // the scenes each destination loads so travelling from a dev entrance works.
  scene:
    window.location.hash === '#fit'
      ? [FitScene]
      : window.location.hash === '#street'
        ? [
            HighStreetScene,
            ShopInteriorScene,
            ShoppingScene,
            WardrobeScene,
            WorldMapScene,
            HomeScene,
            ParkScene,
            TransitionScene,
          ]
        : window.location.hash === '#map'
          ? [
              WorldMapScene,
              ShopInteriorScene,
              ShoppingScene,
              WardrobeScene,
              HomeScene,
              ParkScene,
              HighStreetScene,
              TransitionScene,
            ]
          : [
              AdoptionScene,
              HomeScene,
              ParkScene,
              TransitionScene,
              WardrobeScene,
              DecorateScene,
              BathroomScene,
              HighStreetScene,
              ShopInteriorScene,
              ShoppingScene,
              WorldMapScene,
            ],
};

// Exposed for debugging / dev tools (harmless in production).
declare global {
  interface Window {
    game?: Phaser.Game;
  }
}

// --- device-pixel backing store on high-dpi screens -----------------------
// Phaser's RESIZE mode sizes the canvas backing store from the parent's
// on-screen size, i.e. CSS pixels — on a dpr-3 phone the whole game is then
// upscaled by the browser and looks soft (UI text most of all). Instead we
// lay the #game div out at device pixels (body overflow clips the excess),
// let Phaser create a device-resolution backing store, and then shrink just
// the canvas's CSS box back to viewport size. Phaser's input math stays
// consistent because its displayScale (baseSize / canvas bounds) picks up
// the same dpr ratio. Skipped entirely on dpr < 2, where desktops already
// render 1:1.
const DPR_CAP = 3;
const gameDiv = document.getElementById('game') as HTMLElement;

const currentDpr = (): number => Math.min(window.devicePixelRatio || 1, DPR_CAP);

function applyDevicePixelLayout(): void {
  const dpr = currentDpr();
  if (dpr <= 1) {
    gameDiv.style.width = '';
    gameDiv.style.height = '';
    return;
  }
  gameDiv.style.width = `${Math.round(window.innerWidth * dpr)}px`;
  gameDiv.style.height = `${Math.round(window.innerHeight * dpr)}px`;
}

function shrinkCanvasCss(): void {
  const dpr = currentDpr();
  if (dpr <= 1 || !window.game?.canvas) return;
  const canvas = window.game.canvas as HTMLCanvasElement;
  canvas.style.width = `${window.innerWidth}px`;
  canvas.style.height = `${window.innerHeight}px`;
}

applyDevicePixelLayout();
const game = new Phaser.Game(config);
window.game = game;
shrinkCanvasCss();

// Pixel-art favicon generated from the real dachshund sprite.
setFavicon();

// Browsers need a gesture before audio can start — then the lo-fi loop
// begins. Deliberately not once-only: on some phones the first gesture races
// the buffer decode and the music never starts until something retries. Every
// tap (and every tab-return) calls userGestured, which is idempotent: ensure
// the context, resume it, keep decoding, begin the requested track if ready.
window.addEventListener('pointerdown', () => sfx.userGestured());
// Some mobile shells (the installed PWA especially) can swallow the very
// first pointerdown before the page is live; touchend and keys get the same
// idempotent retry hook so there is always a second door in.
window.addEventListener('touchend', () => sfx.userGestured());
window.addEventListener('keydown', () => sfx.userGestured());
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'visible') sfx.userGestured();
});

// Window resizes (and phone rotations): re-lay the div at device pixels and
// make Phaser recompute before the canvas CSS box is shrunk back down.
const onViewportChange = (): void => {
  applyDevicePixelLayout();
  game.scale.refresh();
};
window.addEventListener('resize', onViewportChange);
// Dragging the window between monitors of different density, or a browser
// zoom change, swaps devicePixelRatio out from under us.
const dprQuery = window.matchMedia(`(resolution: ${window.devicePixelRatio || 1}dppx)`);
dprQuery.addEventListener('change', onViewportChange);

// Keep every scene's camera fitted to the 480x320 world on window resizes.
const refitAll = (): void => {
  for (const scene of game.scene.getScenes(true)) fitCamera(scene);
};
game.scale.on(Phaser.Scale.Events.RESIZE, () => {
  shrinkCanvasCss();
  refitAll();
});

// Phone rotation: mobile browsers fire resize mid-animation and often settle
// on different numbers afterwards, so refit again at each checkpoint — a
// canvas left at the old size is the "rotation borked the whole display" bug.
window.addEventListener('orientationchange', () => {
  for (const delay of [80, 250, 600]) setTimeout(onViewportChange, delay);
});

// --- touch devices: reclaim the screen -------------------------------------
// On phones the browser's own bars eat a huge slice of a landscape screen.
// Ask for fullscreen (and let the OS follow into landscape) on the first
// tap; browsers that refuse simply keep their chrome. The reliable route
// on Firefox is the PWA: "Add to Home screen" installs Crum Pets chromeless
// (see public/manifest.webmanifest + sw.js).
// An installed PWA runs in standalone display mode: already chromeless, so
// it never needs (and never gets) the hint.
const isStandalone =
  window.matchMedia('(display-mode: standalone)').matches ||
  (navigator as unknown as { standalone?: boolean }).standalone === true;

if (window.matchMedia('(pointer: coarse)').matches && !isStandalone) {
  // Chrome/Edge fire this when a PWA install is available; stash it so the
  // hint toast can offer a real Install button. Firefox never fires it — for
  // Firefox the toast just explains the menu route.
  let deferredInstall: { prompt: () => Promise<void> } | null = null;
  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    deferredInstall = e as unknown as { prompt: () => Promise<void> };
  });

  window.addEventListener(
    'pointerdown',
    () => {
      const el = document.documentElement as HTMLElement & {
        requestFullscreen?: (opts?: { navigationUI?: string }) => Promise<void>;
      };
      try {
        void el.requestFullscreen?.({ navigationUI: 'hide' })?.catch?.(() => undefined);
        const orient = screen.orientation as ScreenOrientation & {
          lock?: (o: string) => Promise<void>;
        };
        void orient?.lock?.('landscape')?.catch?.(() => undefined);
      } catch {
        // fullscreen refused: the game just keeps the browser's bars
      }
    },
    { once: true },
  );

  // If we're still not fullscreen after the first tap the browser refuses
  // element fullscreen (Firefox for Android does) — point at the install
  // route instead of leaving the bars unexplained. Once ever: the flag lives
  // in localStorage, so dismissing it (or being shown it) sticks across
  // sessions instead of nagging every single launch.
  window.addEventListener(
    'pointerdown',
    () => {
      window.setTimeout(() => {
        if (document.fullscreenElement || localStorage.getItem('crum-pets-install-hint') === '1') {
          return;
        }
        localStorage.setItem('crum-pets-install-hint', '1');
        showInstallToast(Boolean(deferredInstall), () => {
          void deferredInstall?.prompt();
        });
      }, 1500);
    },
    { once: true },
  );
}

/** Small dismissible pill at the bottom explaining the install/fullscreen route. */
function showInstallToast(canInstall: boolean, onInstall: () => void): void {
  const box = document.createElement('div');
  box.style.cssText =
    'position:fixed;left:50%;bottom:14px;transform:translateX(-50%);z-index:30;' +
    'display:flex;align-items:center;gap:10px;max-width:92vw;box-sizing:border-box;' +
    'background:#2a1e2f;color:#fff7ef;border:1px solid #5a4a5f;border-radius:10px;' +
    'padding:9px 12px;font:12px monospace;line-height:1.4;';
  const msg = document.createElement('span');
  msg.textContent = canInstall
    ? 'Play fullscreen, without browser bars?'
    : 'Fullscreen: open your browser menu and choose "Install" or "Add to Home screen".';
  box.append(msg);
  if (canInstall) {
    const install = document.createElement('button');
    install.type = 'button';
    install.textContent = 'Install';
    install.style.cssText =
      'font:12px monospace;color:#2a1e2f;background:#e8a35c;border:none;' +
      'border-radius:6px;padding:5px 10px;cursor:pointer;';
    install.addEventListener('click', () => {
      onInstall();
      box.remove();
    });
    box.append(install);
  }
  const close = document.createElement('button');
  close.type = 'button';
  close.textContent = '×';
  close.setAttribute('aria-label', 'dismiss');
  close.style.cssText =
    'font:14px monospace;color:#b9a89a;background:none;border:none;cursor:pointer;';
  close.addEventListener('click', () => box.remove());
  box.append(close);
  document.body.append(box);
}

// Offline play: the game is fully client-side, so a tiny cache-first service
// worker means one online visit is enough for the bus ride. Production only:
// in dev the worker would cache Vite's module graph and serve stale code.
if ('serviceWorker' in navigator && import.meta.env.PROD) {
  window.addEventListener('load', () => {
    void navigator.serviceWorker.register('./sw.js').catch(() => undefined);
  });
}

// --- portrait prompt -------------------------------------------------------
// A 480x320 world on a portrait phone renders at ~0.8x — everything tiny.
// Cozily suggest landscape instead, but never trap anyone who prefers portrait.
const hint = document.getElementById('rotate-hint');
if (hint) {
  let portraitChosen = false;
  const update = (): void => {
    const portrait = window.innerHeight > window.innerWidth;
    (hint as HTMLElement).hidden = !(portrait && !portraitChosen);
  };
  document.getElementById('rotate-dismiss')?.addEventListener('click', () => {
    portraitChosen = true;
    update();
  });
  window.addEventListener('resize', update);
  window.addEventListener('orientationchange', update);
  update();
}