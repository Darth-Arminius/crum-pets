import * as Phaser from 'phaser';
import { sfx } from './audio';
import { uiText, uiTextRich, type RichPart } from './ui';

/**
 * The first-time intro: nineteen steps that walk a new player through
 * every corner of the game, from the need bars to a chase in the park and
 * back. Steps live in save.tutStep so the tour can survive scene switches
 * (home to park and home again); steps 9-13 happen in the park, the rest
 * at home.
 */

/** The pet's name is painted in this rose accent inside tutorial text. */
export const NAME_COLOR = '#b05a6a';

export interface TutStepDef {
  title: string;
  /** Body copy; the {name} token becomes the pet's highlighted name. */
  body: string;
  /** 'button': a Continue button advances. 'action': the world action does. */
  mode: 'button' | 'action';
  buttonLabel?: string;
}

export const TUT_STEPS: TutStepDef[] = [
  {
    title: 'Welcome home!',
    body: "Let's learn the basics of looking after {name}, your very own Crum Pet.",
    mode: 'button',
    buttonLabel: "Let's go!",
  },
  {
    title: '',
    body: "At the top of the screen you can see {name}'s needs. From left to right: Hunger, Thirst, Sleep, Fun, Social, and of course Love!",
    mode: 'button',
    buttonLabel: 'Next',
  },
  {
    title: '',
    body: 'First things first, {name} is hungry. Click the food bowl.',
    mode: 'action',
  },
  {
    title: '',
    body: "Yum! Now let's wash it down with some water. Click the water bowl.",
    mode: 'action',
  },
  {
    title: '',
    body: 'Now that {name} is all full up, time for cuddles! Click {name} for a cuddle.',
    mode: 'action',
  },
  {
    title: '',
    body: "{name} is such a good doggy! Let's give {name} a little treat for being so good. Click on the Treat button.",
    mode: 'action',
  },
  {
    title: '',
    body: "Notice the hearts filling up beneath {name}'s name? That's your Bond. Looking after {name} slowly raises it, and higher Bond levels unlock more clothing in the wardrobe!",
    mode: 'button',
    buttonLabel: 'Next',
  },
  {
    title: '',
    body: "Looks like {name} is excited to play! Click the duck to get the game going.",
    mode: 'action',
  },
  {
    title: '',
    body: "Time for walkies! Click the door to take {name} out to the park.",
    mode: 'action',
  },
  {
    title: '',
    body: "Fetch is a dog's favourite game! Click the ball in the grass to play fetch with {name}.",
    mode: 'action',
  },
  {
    title: '',
    body: "Don't forget a cuddle for being such a good dog! Click {name} for a cuddle.",
    mode: 'action',
  },
  {
    title: '',
    body: 'Looks like there are some friends in the park! Click the visiting dog to go and say hi.',
    mode: 'action',
  },
  {
    title: '',
    body: 'The other doggies want to play too! Click the other dogs for a game of chase.',
    mode: 'action',
  },
  {
    title: '',
    body: 'Time to head back home. Click the signpost by the walkway to get back home.',
    mode: 'action',
  },
  {
    title: '',
    body: 'Oh no! {name} has gotten all mucky from the park! Click the bathroom sign on the left wall and give {name} a proper scrub.',
    mode: 'action',
  },
  {
    title: '',
    body: "Aw, {name} has gotten sleepy from all the fun. Click the bed to let {name} get some rest.",
    mode: 'action',
  },
  {
    title: "You're a natural!",
    body: 'Keep looking after {name} and watch them grow big and strong. Don’t forget to check out the wardrobe for cool outfits to dress {name} up in, and the Palette icon on the top right to customise your house too!',
    mode: 'button',
    buttonLabel: 'Next',
  },
  {
    title: '',
    body: 'You can also save and load any Crum Pet on any device using the Save icon in the top right, that way you always have your little friend with you wherever you go!',
    mode: 'button',
    buttonLabel: 'Next',
  },
  {
    title: '',
    body: 'If you ever want to start over with a new Crum Pet, just click on the Paper icon in the top right. Be careful though as you will lose {name} forever if you choose to start over.',
    mode: 'button',
    buttonLabel: 'Got it!',
  },
];

/** Steps that live in the park scene (the tour crosses over and back). */
export const PARK_STEP_FROM = 9;
export const PARK_STEP_TO = 13;

/** Split a body string on {name} into coloured parts for uiTextRich. */
export function nameParts(body: string, name: string): RichPart[] {
  const chunks = body.split('{name}');
  const parts: RichPart[] = [];
  for (let i = 0; i < chunks.length; i++) {
    if (chunks[i]) parts.push({ text: chunks[i], color: '#5a4032' });
    if (i < chunks.length - 1) {
      // punctuation or a possessive glued to the name (a period, an
      // apostrophe-s) belongs to it: the word wrapper would otherwise
      // squeeze a space in and read "Biscuit ." or "Biscuit 's"
      const m = /^([.,!?;:)]+|['’]\w*)/.exec(chunks[i + 1]);
      if (m) {
        parts.push({ text: name + m[1], color: NAME_COLOR, bold: true });
        chunks[i + 1] = chunks[i + 1].slice(m[1].length);
      } else {
        parts.push({ text: name, color: NAME_COLOR, bold: true });
      }
    }
  }
  return parts;
}

export interface TutDialogHooks {
  onContinue: () => void;
  onSkip: () => void;
}

/**
 * Draw the tutorial dialog: cream card, optional title, the rich body with
 * the pet's name highlighted, a Continue button on info steps and a quiet
 * skip on action steps. The card is sized to the wrapped body, so long
 * lines grow the box instead of overflowing it. Returns the created objects
 * so the owning scene can track and destroy them.
 */
export function drawTutDialog(
  scene: Phaser.Scene,
  step: number,
  name: string,
  hooks: TutDialogHooks,
): Phaser.GameObjects.GameObject[] {
  const def = TUT_STEPS[step];
  const objs: Phaser.GameObjects.GameObject[] = [];
  // clears the Bond hearts row (centred at y 46, the 16x16 heart at 0.75,
  // so their feet reach ~52) with a couple of pixels of breathing room
  const top = 56;
  const titleH = def.title ? 18 : 0;

  const body = uiTextRich(scene, 240, 0, nameParts(def.body, name), {
    fontSize: '9px',
    wrapWidth: 292,
    lineSpacing: 3,
  });
  const bodyH = body.height;
  body.setDepth(71);

  const btnH = def.mode === 'button' ? 26 : 8;
  const cardH = 8 + titleH + bodyH + btnH + 8;
  const card = scene.add
    .rectangle(240, top + cardH / 2, 320, cardH, 0xfff7ef, 0.97)
    .setStrokeStyle(2, 0xc9a06a)
    .setDepth(70);
  objs.push(card, body);

  const bodyTop = top + 8 + titleH;
  body.setPosition(240, bodyTop);

  if (def.title) {
    objs.push(
      uiText(scene, 240, top + 8 + 8, def.title, {
        fontFamily: 'monospace',
        fontSize: '11px',
        color: NAME_COLOR,
        fontStyle: 'bold',
      })
        .setOrigin(0.5)
        .setDepth(71),
    );
  }

  if (def.mode === 'button') {
    const by = bodyTop + bodyH + 13;
    const bg = scene.add
      .rectangle(240, by, 92, 18, 0x8a5a30, 1)
      .setStrokeStyle(2, 0x5a4032)
      .setDepth(71)
      .setInteractive({ useHandCursor: true });
    const label = uiText(scene, 240, by, def.buttonLabel ?? 'Next', {
      fontFamily: 'monospace',
      fontSize: '9px',
      color: '#fff7ef',
    })
      .setOrigin(0.5)
      .setDepth(72);
    bg.on('pointerdown', () => {
      sfx.click();
      hooks.onContinue();
    });
    objs.push(bg, label);
  } else {
    // a quiet way out, in case the intro ever feels long; perched above
    // the card's corner so it never lands on the body text
    const skip = uiText(scene, 398, top - 7, 'skip', {
      fontFamily: 'monospace',
      fontSize: '8px',
      color: '#b9a89a',
    })
      .setOrigin(1, 0.5)
      .setDepth(72)
      .setInteractive({ useHandCursor: true });
    skip.on('pointerdown', () => {
      sfx.click();
      hooks.onSkip();
    });
    objs.push(skip);
  }

  return objs;
}

/** The pulsing icon that points at whatever the current step asks for. */
export function addTutHighlight(
  scene: Phaser.Scene,
  target: { tex: string; x: number; y: number; follow: boolean; scale?: number },
): {
  img: Phaser.GameObjects.Image;
  follow: boolean;
  tween: Phaser.Tweens.Tween;
} {
  // the 16x16 icons and the ball ask for 1x to land at the old footprint;
  // the little hearts (8x8) still wear the 2x default
  const s = target.scale ?? 2;
  const img = scene.add.image(target.x, target.y, target.tex).setScale(s).setDepth(60);
  const tween = scene.tweens.add({
    targets: img,
    scale: s * 1.25,
    duration: 420,
    yoyo: true,
    repeat: -1,
    ease: 'Sine.easeInOut',
  });
  return { img, follow: target.follow, tween };
}
