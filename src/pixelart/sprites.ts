/**
 * Pixel art definitions for Crum Pets.
 *
 * Every sprite is a grid of characters. Each character maps to a color in
 * PALETTE. '.' (and ' ') mean transparent. Sprites are rendered to textures
 * at runtime by pixelart/renderer.ts, so the whole game's art lives in this
 * one file and can be tweaked by editing pixels-as-text.
 */

export type Palette = Record<string, string>;
export type SpriteGrid = string[];

/**
 * Shared palette. Characters are chosen to be roughly mnemonic.
 *
 *  Pet:        B tan body, D dark tan (ears/shade), m cream, E eye, N nose,
 *              T tongue, P pink (cheeks/hearts), H light pink (heart shine),
 *              W white
 *  Room:       w wall, d wall dot, L floor plank, S floor seam, h floor sheen,
 *              f window frame, k sky, y sun, R rug rim, b bed rim,
 *              F food bowl, u water bowl, q water, K kibble
 */
export const PALETTE: Palette = {
  B: '#e8a35c', // dog body - warm tan
  D: '#a96a32', // dog ears - darker tan
  m: '#f9e7c8', // cream (muzzle, chest, paws, bed cushion)
  E: '#33221a', // eye
  N: '#33221a', // nose
  T: '#e86a8a', // tongue
  P: '#f29ab2', // pink (cheeks, hearts)
  H: '#ffd3e0', // heart highlight
  W: '#ffffff', // white (clouds, eye sparkle)

  w: '#fde8d7', // wall - soft peach
  d: '#f3d2ba', // wall polka dot
  L: '#dda46b', // floor plank
  S: '#b98049', // floor seam
  h: '#e8b57e', // floor sheen
  f: '#fff7ef', // window frame
  k: '#aee1f9', // sky
  y: '#ffd76e', // sun
  R: '#e79ab0', // rug rim
  b: '#e8737c', // bed rim - coral
  F: '#e05c5c', // food bowl
  u: '#5b8fd6', // water bowl
  q: '#9cc7ef', // water
  K: '#8a5a30', // kibble
  g: '#7fc95f', // plant leaf
  G: '#5aa843', // plant leaf shade
};

/**
 * Crumpet the dog. 22x17, sitting, front view, chibi proportions:
 * big head, floppy dark ears, cream muzzle/chest/paws, tongue out.
 * Two frames differ only by tail position (wag).
 */
const DOG_IDLE: SpriteGrid = [
  '......BBBBBBBBBB......', // 0  top of head
  '....BBBBBBBBBBBBBB....', // 1  head
  '...DBBBBBBBBBBBBBBD...', // 2  ear tips
  '..DDBBBBBBBBBBBBBBDD..', // 3  ears flop down
  '..DDBBBBBBBBBBBBBBDD..', // 4  ears
  '..DDBBBBWEBBWEBBBBDD..', // 5  eyes with sparkle (W)
  '..DDBBBBEEBBEEBBBBDD..', // 6  eyes
  '..DDBPBBmmmmmmBBPBDD..', // 7  cheeks + cream muzzle
  '..DDBPBBmmNNmmBBPBDD..', // 8  nose
  '..DDBPBBmmTTmmBBPBDD..', // 9  tongue
  '...DBBBBBBBBBBBBBBD...', // 10 ear tips end / chin
  '.....BBBBBBBBBBBBBBB..', // 11 body + tail (low)
  '.....BBBBmmmmBBBBBBBB.', // 12 chest cream + tail
  '.....BBBBmmmmBBBBBBB..', // 13 chest cream + tail
  '.....BBBmmmmmBBBBB....', // 14 chest narrows
  '.....BBBBBBBBBBBB.....', // 15 body bottom
  '.....BmmmBBBBmmmB.....', // 16 front paws
];

// Tail-wag variant: tail flicked up/out on the right side.
const DOG_WAG: SpriteGrid = [
  '......BBBBBBBBBB......',
  '....BBBBBBBBBBBBBB....',
  '...DBBBBBBBBBBBBBBD...',
  '..DDBBBBBBBBBBBBBBDD..',
  '..DDBBBBBBBBBBBBBBDD..',
  '..DDBBBBWEBBWEBBBBDD..',
  '..DDBBBBEEBBEEBBBBDD..',
  '..DDBPBBmmmmmmBBPBDD..',
  '..DDBPBBmmNNmmBBPBDD..',
  '..DDBPBBmmTTmmBBPBDD..',
  '...DBBBBBBBBBBBBBBD...',
  '.....BBBBBBBBBBBB.BBBB',
  '.....BBBBmmmmBBBB.BBB.',
  '.....BBBmmmmmBBBBB....',
  '.....BBBBBBBBBBBB.....',
  '.....BmmmBBBBmmmB.....',
];

/** Little pink heart with a shine pixel, for petting. 8x6 */
const HEART: SpriteGrid = [
  '.PP..PP.',
  'PHPPPPPP',
  'PPPPPPPP',
  '.PPPPPP.',
  '..PPPP..',
  '...PP...',
];

/** Wall tile 16x16: soft peach with subtle polka dots. */
const WALL: SpriteGrid = [
  'wwwwwwwwwwwwwwww',
  'wwwwwwwwwwwwwwww',
  'wwwdwwwwwwwwwwww',
  'wwwwwwwwwwwwwwww',
  'wwwwwwwwwwwwwwww',
  'wwwwwwwwwwwdwwww',
  'wwwwwwwwwwwwwwww',
  'wwwwwwwwwwwwwwww',
  'wwwwwwwwwwwwwwww',
  'wwwwwwdwwwwwwwww',
  'wwwwwwwwwwwwwwww',
  'wwwwwwwwwwwwwwww',
  'wwwwwwwwwwwwwwwd',
  'wwdwwwwwwwwwwwww',
  'wwwwwwwwwwwwwwww',
  'wwwwwwwwwdwwwwww',
];

/** Floor tile 16x4: warm wood planks with seams and a sheen. */
const FLOOR: SpriteGrid = [
  'SSSSSSSSSSSSSSSS',
  'LLLDLLLLLLLLLLLL',
  'LLLLLLLLLDLLLLLL',
  'LLhLLLLLLLLhLLLL',
];

/** Window 20x16: white frame, two panes, sun and a cloud. */
const WINDOW: SpriteGrid = [
  'ffffffffffffffffffff',
  'fkkkkkkkkffkkkkkkkkf',
  'fkyykkkkkffkkkkkkkkf',
  'fkyykkkkkffkkkkkkkkf',
  'fkkkkkkkkffkWWWWkkkf',
  'fkkkkkkkkffWWWWWWWkf',
  'fkkkkkkkkffkWWWWWkkf',
  'fkkkkkkkkkkkkkkkkkkf',
  'ffffffffffffffffffff',
  'fkkkkkkkkffkkkkkkkkf',
  'fkkkkkkkkffkkkkkkkkf',
  'fkkkkkkkkffkkkkkkkkf',
  'fkkkkkkkkffkkkkkkkkf',
  'fkkkkkkkkffkkkkkkkkf',
  'fkkkkkkkkffkkkkkkkkf',
  'ffffffffffffffffffff',
];

/** Rug 28x9: pink oval with a darker rim. */
const RUG: SpriteGrid = [
  '........RRRRRRRRRRRR........',
  '.....RPPPPPPPPPPPPPPPPR.....',
  '...RPPPPPPPPPPPPPPPPPPPPR...',
  '..RPPPPPPPPPPPPPPPPPPPPPPR..',
  '..RPPPPPPPPPPPPPPPPPPPPPPR..',
  '..RPPPPPPPPPPPPPPPPPPPPPPR..',
  '...RPPPPPPPPPPPPPPPPPPPPR...',
  '.....RPPPPPPPPPPPPPPPPR.....',
  '........RRRRRRRRRRRR........',
];

/** Dog bed 28x13: coral rim with a pink cushion and white pillow. */
const BED: SpriteGrid = [
  '......bbbbbbbbbbbbbbbb......',
  '...bbbbbbbbbbbbbbbbbbbbbb...',
  '..bbPPPPPPPPPPPPPPPPPPPPbb..',
  '..bbPWWWWWPPPPPPPPPPPPPPbb..',
  '..bbPPPPPPPPPPPPPPPPPPPPbb..',
  '..bbPPPPPPPPPPPPPPPPPPPPbb..',
  '..bbbbbbbbbbbbbbbbbbbbbbbb..',
  '..bbbbbbbbbbbbbbbbbbbbbbbb..',
  '..bbbbbbbbbbbbbbbbbbbbbbbb..',
  '..bbbbbbbbbbbbbbbbbbbbbbbb..',
  '..bbbbbbbbbbbbbbbbbbbbbbbb..',
  '...bbbbbbbbbbbbbbbbbbbbbb...',
  '......bbbbbbbbbbbbbbbb......',
];

/** Food bowl 12x4: stubby red dish with kibble heaped on top. */
const BOWL_FOOD: SpriteGrid = [
  '..KKKKKKKK..',
  '.FFFFFFFFFF.',
  '.FFFFFFFFFF.',
  '..FFFFFFFF..',
];

/** Water bowl 12x4: stubby blue dish with water. */
const BOWL_WATER: SpriteGrid = [
  '..qqqqqqqq..',
  '.uuuuuuuuuu.',
  '.uuuuuuuuuu.',
  '..uuuuuuuu..',
];

/** Framed heart picture 12x10: wood frame, cream mat, pink heart. */
const FRAME: SpriteGrid = [
  'SSSSSSSSSSSS',
  'SmmmmmmmmmmS',
  'SmmmmmmmmmmS',
  'SmmmPPmPPmmS',
  'SmmmPPPPPmmS',
  'SmmmmPPPmmmS',
  'SmmmmmPmmmmS',
  'SmmmmmmmmmmS',
  'SmmmmmmmmmmS',
  'SSSSSSSSSSSS',
];

/** Potted plant 10x12: leafy bush in a coral pot. */
const PLANT: SpriteGrid = [
  '...gggg...',
  '.gggggggg.',
  'gggGggGggg',
  '.gggggggg.',
  '....gg....',
  '....gg....',
  '.bbbbbbbb.',
  '.bbbbbbbb.',
  '..bbbbbb..',
  '..bbbbbb..',
  '..bbbbbb..',
  '...bbbb...',
];

export const SPRITES: Record<string, SpriteGrid> = {
  dog_idle: DOG_IDLE,
  dog_wag: DOG_WAG,
  heart: HEART,
  wall: WALL,
  floor: FLOOR,
  window: WINDOW,
  rug: RUG,
  bed: BED,
  bowl_food: BOWL_FOOD,
  bowl_water: BOWL_WATER,
  frame: FRAME,
  plant: PLANT,
};
