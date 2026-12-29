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
 *  Room:       w wall, d wall stripe, L floor tile, S floor grout, h floor
 *              sheen, o/j window wood, s mint shutter, i bunting string,
 *              k sky, y sun, R rug rim (and paw), b bed rim,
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
  C: '#d97a94', // heart shade (variants override this per heart colour)
  W: '#ffffff', // white (clouds, eye sparkle)

  w: '#fde8d7', // wall - soft peach
  d: '#f3d2ba', // wall stripe shade
  L: '#dda46b', // floor tile
  S: '#b98049', // floor grout
  h: '#e8b57e', // floor sheen
  o: '#c98a5a', // window wood frame
  j: '#a06a42', // window wood shade
  s: '#bcd8b6', // mint (window shutters, bunting flag)
  i: '#8a5a3b', // bunting string
  f: '#fff7ef', // window frame (legacy, kept for old grids)
  k: '#aee1f9', // sky
  y: '#ffd76e', // sun
  R: '#e79ab0', // rug rim and paw
  b: '#e8737c', // bed rim - coral
  F: '#e05c5c', // food bowl
  u: '#5b8fd6', // water bowl
  q: '#9cc7ef', // water
  K: '#8a5a30', // kibble
  g: '#7fc95f', // plant leaf
  G: '#5aa843', // plant leaf shade
  p: '#d8b088', // park path base
  n: '#c09468', // park path speckle
  t: '#96603c', // tree trunk
  v: '#4a9440', // tree canopy - deeper than the grass so it reads against it
  V: '#387433', // tree canopy shade
  Y: '#f0b429', // deep yellow (moon icon)
  c: '#cf5f6c', // coral shade (bed rim, plant pot)
  A: '#9b7ede', // lavender (cuddle arms - the player's cosy sleeves)
  a: '#c9b8f2', // lavender highlight (cuddle arm sleeve top)
  l: '#7a5cb8', // lavender shade (cuddle arm sleeve underside)
  z: '#e0c49c', // cream shade (cuddle arm hand)
  O: '#211b22', // near-black warm outline (pack-style clothing, dog eyes)
  x: '#a83e3e', // shade tone; per-item palette overrides set the real shade
  X: '#f2938f', // light coral (bowl rim, bed rim highlight)
  Z: '#b04a4a', // coral shade (empty food bowl interior)
  U: '#a7cdf2', // light blue (water bowl rim highlight)
  J: '#3e639e', // blue shade (empty water bowl interior)
  r: '#b05a6a', // rose (fern pot, t-shirt icon)
  Q: '#8a4150', // rose shade (fern pot, t-shirt icon)
  M: '#c1841c', // deep gold (moon and sparkle icon shading)
  e: '#6b4226', // dark brown (icon shading: tree trunk, fly body)
  I: '#a5d873', // meadow - lighter mown green (world map park field)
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

/**
 * Little pink heart 16x16 for petting and the bond row: pale-pink shine
 * down the upper left, a deeper rose shade hugging the right and the tip,
 * so it sits with the rest of the shaded icon set.
 */
const HEART: SpriteGrid = [
  '................',
  '...PPP....PPP...',
  '..PHHPPPPPPPCC..',
  '.HHPPPPPPPPPPCC.',
  '.HPPPPPPPPPPCCC.',
  '.PPPPPPPPPPPCCC.',
  '..PPPPPPPPPCCC..',
  '...PPPPPPPCCC...',
  '....PPPPPCCC....',
  '.....PPPCCC.....',
  '......PPCC......',
  '.......PC.......',
  '................',
  '................',
  '................',
  '................',
];

/** Wall tile 16x16: soft vertical panelling stripes, like the pack's room. */
const WALL: SpriteGrid = [
  'wwwwwwwdwwwwwwwd',
  'wwwwwwwdwwwwwwwd',
  'wwwwwwwdwwwwwwwd',
  'wwwwwwwdwwwwwwwd',
  'wwwwwwwdwwwwwwwd',
  'wwwwwwwdwwwwwwwd',
  'wwwwwwwdwwwwwwwd',
  'wwwwwwwdwwwwwwwd',
  'wwwwwwwdwwwwwwwd',
  'wwwwwwwdwwwwwwwd',
  'wwwwwwwdwwwwwwwd',
  'wwwwwwwdwwwwwwwd',
  'wwwwwwwdwwwwwwwd',
  'wwwwwwwdwwwwwwwd',
  'wwwwwwwdwwwwwwwd',
  'wwwwwwwdwwwwwwwd',
];

/**
 * Floor tile 16x8: long thin floorboards in a staggered joint, with the odd
 * sheen. Drawn at double scale in the rooms so the boards read long and
 * low, planks rather than chunky bricks.
 */
const FLOOR: SpriteGrid = [
  'LLLLLLLLSLLLLLLL',
  'LLLhLLLLSLLLLLLL',
  'LLLLLLLLSLLLLLLL',
  'SSSSSSSSSSSSSSSS',
  'SLLLLLLLLLLLLLLL',
  'SLLLLLLLhLLLLLLL',
  'SLLLLLLLLLLLLLLL',
  'SSSSSSSSSSSSSSSS',
];

/**
 * Window 40x32: warm wood frame with a bevelled edge, sun, cloud and
 * rolling hills beyond the mullions. Double resolution so it carries the same
 * shading as the rest of the furniture.
 */
const WINDOW: SpriteGrid = [
  'oooooooooooooooooooooooooooooooooooooooo',
  'ojjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjo',
  'ojkkkkkkkkkkkkkkkkkojkkkkkkkkkkkkkkkkkjo',
  'ojkkkkkkkkkkkkkkkkkojkkkkkkkkkkkkkkkkkjo',
  'ojkkkkWykkkkkkkkkkkojkkkkkkkkkkkkkkkkkjo',
  'ojkkkWyyykkkkkkkkkkojkkkkkkWWWkkkkkkkkjo',
  'ojkkyyyyyykkkkkkkkkojkkkkWWWWWWWkkkkkkjo',
  'ojkkyyyyyYkkkkkkkkkojkkkWWWWWWWWWWkkkkjo',
  'ojkkkyyyYkkkkkkkkkkojkkkkUUUUUUUUkkkkkjo',
  'ojkkkkyYkkkkkkkkkkkojkkkkkkkkkkkkkkkkkjo',
  'ojkkkkkkkkkkkkkkkkkojkkkkkkkkkkkkkkkkkjo',
  'ojkkkkkkkkkkkkkkkkkojkkkkkkkkkkkkkkkkkjo',
  'ojkkkkkkkkkkkkkkkkkojkkkkkkkkkkkkkkkkkjo',
  'ojkkkkkkkkkkkkkkkkkojkkkkkkkkkkkkkkkkkjo',
  'ojkkkkkkkkkkkkkkkkkojkkkkkkkkkkkkkkkkkjo',
  'ojoooooooooooooooooojooooooooooooooooojo',
  'ojjjjjjjjjjjjjjjjjjojjjjjjjjjjjjjjjjjjjo',
  'ojkkkkkkkkkkkkkkkkkojkkkkkkkkkkkkkkkkkjo',
  'ojkkkkkkkkkkkkkkkkkojkkkkkkkkkkkkkkkkkjo',
  'ojkkkkkkkkkkkkkkkkkojkkkkkkkkkkkkkkkkkjo',
  'ojkkkkkkkkkkkkkkkkkojkkkkkkkkkkkkkkkkkjo',
  'ojkkkkkkkkkkkkkkkkkojkkkkkkkkkkkkkkkkkjo',
  'ojkkkkkkkkkkkkkkkkkojkkkkkkkkkkkkkkkkkjo',
  'ojkkkkkkkgggkkkkkkkojkkkkkkkkkkkkkkkkkjo',
  'ojkkkkkggGGGggkkkkkojkkkkkggggkkkkkkkkjo',
  'ojkkkggGGGGGGGggkkkojkkkggGGGGggkkkkkkjo',
  'ojkggGGGGGGGGGGGggkojkggGGGGGGGGggkkkkjo',
  'ojgGGGGGGGGGGGGGGGgojgGGGGGGGGGGGGggggjo',
  'ojGGGGGGGGGGGGGGGGGojGGGGGGGGGGGGGGGGGjo',
  'ojGGGGGGGGGGGGGGGGGojGGGGGGGGGGGGGGGGGjo',
  'ojjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjo',
  'oooooooooooooooooooooooooooooooooooooooo',
];

/**
 * Rug 40x14: a big soft oval with a darker rim and a four-toe paw print
 * stamped in the middle, straight out of the pack's playroom.
 */
const RUG: SpriteGrid = [
  '............RRRRRRRRRRRRRRRR............',
  '........RRRRRRRRRRRRRRRRRRRRRRRR........',
  '.....RRPPPPPPPPPPPPPPPPPPPPPPPPPPRR.....',
  '...RPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPR...',
  '..RPPPPPPPPPPPPPRRPPPPRRPPPPPPPPPPPPPR..',
  '.RPPPPPPPPPPRRPPRRPPPPRRPPRRPPPPPPPPPPR.',
  '.RPPPPPPPPPPRRPPPPPPPPPPPPRRPPPPPPPPPPR.',
  '.RPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPR.',
  '.RPPPPPPPPPPPPPRRRRRRRRRRPPPPPPPPPPPPPR.',
  '.RPPPPPPPPPPPPRRRRRRRRRRRRPPPPPPPPPPPPR.',
  '..RPPPPPPPPPPPRRRRRRRRRRRRPPPPPPPPPPPR..',
  '...RPPPPPPPPPPPPRRRRRRRRPPPPPPPPPPPPR...',
  '.....RRPPPPPPPPPPPPPPPPPPPPPPPPPPRR.....',
  '........RRRRRRRRRRRRRRRRRRRRRRRR........',
];

/**
 * Bunting 48x5: a string of little triangle flags (yellow, rose, mint,
 * yellow) tiled across the top of the room, like the pack's playroom.
 */
const BUNTING: SpriteGrid = [
  'iiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiii',
  '..YYYYYYYY....PPPPPPPP....ssssssss....YYYYYYYY..',
  '...YYYYYY......PPPPPP......ssssss......YYYYYY...',
  '....YYYY........PPPP........ssss........YYYY....',
  '.....YY..........PP..........ss..........YY.....',
];

/** Dog bed 42x18: coral rim with a light top edge, cream fleece cushion
 * with a pink blanket fold, shaded white pillow. Double resolution, so the
 * outline reads fine next to the dog. */
const BED: SpriteGrid = [
  '.........XXXXXXXXXXXXXXXXXXXXXXXX.........',
  '....bbbbbXXXXXXXXXXXXXXXXXXXXXXXXbbbbb....',
  '....bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb....',
  '....bbWHHWWWWWWWmmmmmmmmmmmmmmmmmmmmbb....',
  '....bbWWWWWWWWWWmmmmmmmmmmmmmmmmmmmmbb....',
  '....bbWWWWWWWWWWmmmmmmmmmmmmmmmmmmmmbb....',
  '....bbmmWWWWWWmmmmmmmmmmmmmmmmmmmmmmbb....',
  '....bbPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPbb....',
  '....bbPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPbb....',
  '....bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb....',
  '....bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb....',
  '....bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb....',
  '....cccccccccccccccccccccccccccccccccc....',
  '.....cccccccccccccccccccccccccccccccc.....',
  '......cccccccccccccccccccccccccccccc......',
  '........cccccccccccccccccccccccccc........',
  '..........cccccccccccccccccccccc..........',
  '............cccccccccccccccccc............',
];

/**
 * Food bowl 20x8: red dish with a light rim, kibble filled to the brim. The
 * full and empty dishes share one silhouette (the kibble only recolours the
 * top row) so the bowl never appears to change size between states.
 */
const BOWL_FOOD: SpriteGrid = [
  '..KKKKnnKKKKnnKKKK..',
  '.XXXXXXXXXXXXXXXXXX.',
  '.XFFFFFFFFFFFFFFFFZ.',
  '.XXFFFFFFFFFFFFFFZZ.',
  '..XXFFFFFFFFFFFFZZ..',
  '...XFFFFFFFFFFFFZ...',
  '....FFFFFFFFFFFF....',
  '.....ZZZZZZZZZZ.....',
];

/** Same dish, freshly emptied: no kibble, just the shaded interior. */
const BOWL_FOOD_EMPTY: SpriteGrid = [
  '..ZZZZZZZZZZZZZZZZ..',
  '.XXXXXXXXXXXXXXXXXX.',
  '.XFFFFFFFFFFFFFFFFZ.',
  '.XXFFFFFFFFFFFFFFZZ.',
  '..XXFFFFFFFFFFFFZZ..',
  '...XFFFFFFFFFFFFZ...',
  '....FFFFFFFFFFFF....',
  '.....ZZZZZZZZZZ.....',
];

/** Water bowl 20x8: blue dish, water filled to the brim with two sparkles. */
const BOWL_WATER: SpriteGrid = [
  '..qqqWqqqqqqWqqqqq..',
  '.UUUUUUUUUUUUUUUUUU.',
  '.UuuuuuuuuuuuuuuuuJ.',
  '.UUuuuuuuuuuuuuuuJJ.',
  '..UUuuuuuuuuuuuuJJ..',
  '...UuuuuuuuuuuuuJ...',
  '....uuuuuuuuuuuu....',
  '.....JJJJJJJJJJ.....',
];

/** Same dish, drunk dry. */
const BOWL_WATER_EMPTY: SpriteGrid = [
  '..JJJJJJJJJJJJJJJJ..',
  '.UUUUUUUUUUUUUUUUUU.',
  '.UuuuuuuuuuuuuuuuuJ.',
  '.UUuuuuuuuuuuuuuuJJ.',
  '..UUuuuuuuuuuuuuJJ..',
  '...UuuuuuuuuuuuuJ...',
  '....uuuuuuuuuuuu....',
  '.....JJJJJJJJJJ.....',
];

/**
 * Framed heart picture 18x15: wood frame, cream mat, centred pink heart.
 * Hand-drawn border and no sticker outline: the heart sits on solid cream,
 * so nothing dark ever shows through the mat.
 */
const FRAME: SpriteGrid = [
  'oooooooooooooooooo',
  'ojjjjjjjjjjjjjjjjo',
  'ojmmmmmmmmmmmmmmjo',
  'ojmmmmmmmmmmmmmmjo',
  'ojmmmmPPmmPPmmmmjo',
  'ojmmmPHPPPPPPmmmjo',
  'ojmmmPPPPPPPPmmmjo',
  'ojmmmmPPPPPPmmmmjo',
  'ojmmmmmPPPPmmmmmjo',
  'ojmmmmmmPPmmmmmmjo',
  'ojmmmmmmmmmmmmmmjo',
  'ojmmmmmmmmmmmmmmjo',
  'ojmmmmmmmmmmmmmmjo',
  'ojjjjjjjjjjjjjjjjo',
  'oooooooooooooooooo',
];

/**
 * The door to the park 20x34: a rose door in a wooden frame, two recessed
 * panels (shaded along their top edges, lit along the bottom where the light
 * catches), and a gold knob. Rose body with an H highlight, r mid and Q
 * shade, the same three-tone language as the rest of the furniture. It
 * carries its own hand-drawn frame, so no sticker outline.
 */
const DOOR: SpriteGrid = [
  'oooooooooooooooooooo',
  'ojjjjjjjjjjjjjjjjjjo',
  'ojHHHHHHHHHHHHHHHHjo',
  'ojHrrrrrrrrrrrrrrQjo',
  'ojHrrrrrrrrrrrrrrQjo',
  'ojHrQQQQQQQQQQQQrQjo',
  'ojHrQrrrrrrrrrrQrQjo',
  'ojHrQrrrrrrrrrrQrQjo',
  'ojHrQrrrrrrrrrrQrQjo',
  'ojHrQrrrrrrrrrrQrQjo',
  'ojHrQrrrrrrrrrrQrQjo',
  'ojHrQrrrrrrrrrrQrQjo',
  'ojHrHHHHHHHHHHHHrQjo',
  'ojHrrrrrrrrrrrrrrQjo',
  'ojHrrrrrrrrrrrrrrQjo',
  'ojHrrrrrrrrrrrrYYQjo',
  'ojHrrrrrrrrrrrrMMQjo',
  'ojHrrrrrrrrrrrrrrQjo',
  'ojHrQQQQQQQQQQQQrQjo',
  'ojHrQrrrrrrrrrrQrQjo',
  'ojHrQrrrrrrrrrrQrQjo',
  'ojHrQrrrrrrrrrrQrQjo',
  'ojHrQrrrrrrrrrrQrQjo',
  'ojHrQrrrrrrrrrrQrQjo',
  'ojHrQrrrrrrrrrrQrQjo',
  'ojHrHHHHHHHHHHHHrQjo',
  'ojHrrrrrrrrrrrrrrQjo',
  'ojHrrrrrrrrrrrrrrQjo',
  'ojHrrrrrrrrrrrrrrQjo',
  'ojHrrrrrrrrrrrrrrQjo',
  'ojHrrrrrrrrrrrrrrQjo',
  'ojQQQQQQQQQQQQQQQQjo',
  'ojjjjjjjjjjjjjjjjjjo',
  'oooooooooooooooooooo',
];

/**
 * The same door, just ajar 20x34: the panel swings a little towards the
 * viewer, so it compresses towards its hinges on the left and a dark
 * edge (the door's own thickness) opens up on the knob side. Through the
 * gap, a two-pixel sliver of the outside: sky over grass, with one cloud
 * speck. Same frame, same threshold, same three-tone rose language.
 */
const DOOR_OPEN: SpriteGrid = [
  'oooooooooooooooooooo',
  'ojjjjjjjjjjjjjjjjjjo',
  'ojHHHHHHHHHHHHHekkjo',
  'ojHrrrrrrrrrrrQekkjo',
  'ojHrrrrrrrrrrrQekkjo',
  'ojHrQQQQQQQQQrQekkjo',
  'ojHrQrrrrrrrQrQekWjo',
  'ojHrQrrrrrrrQrQekkjo',
  'ojHrQrrrrrrrQrQekkjo',
  'ojHrQrrrrrrrQrQekkjo',
  'ojHrQrrrrrrrQrQekkjo',
  'ojHrQrrrrrrrQrQekkjo',
  'ojHrHHHHHHHHHrQekkjo',
  'ojHrrrrrrrrrrrQekkjo',
  'ojHrrrrrrrrrrrQekkjo',
  'ojHrrrrrrrrrrYYekkjo',
  'ojHrrrrrrrrrrMMekkjo',
  'ojHrrrrrrrrrrrQekkjo',
  'ojHrQQQQQQQQQrQeggjo',
  'ojHrQrrrrrrrQrQeggjo',
  'ojHrQrrrrrrrQrQeggjo',
  'ojHrQrrrrrrrQrQeggjo',
  'ojHrQrrrrrrrQrQeggjo',
  'ojHrQrrrrrrrQrQeggjo',
  'ojHrHHHHHHHHHrQeggjo',
  'ojHrrrrrrrrrrrQeggjo',
  'ojHrrrrrrrrrrrQeggjo',
  'ojHrrrrrrrrrrrQeggjo',
  'ojHrrrrrrrrrrrQeggjo',
  'ojHrrrrrrrrrrrQeggjo',
  'ojHrrrrrrrrrrrQeGGjo',
  'ojQQQQQQQQQQQQQeGGjo',
  'ojjjjjjjjjjjjjjjjjjo',
  'oooooooooooooooooooo',
];

/**
 * The bathroom sign 20x14: a little cream plaque on the home's left wall,
 * pointing the way to the washroom. A water-blue arrow (light on top, deep
 * shade beneath) drives left, with two soap bubbles trailing behind it.
 * Wood frame in the door's o/j tones, so it reads as furniture, not UI.
 */
const BATH_SIGN: SpriteGrid = [
  'oooooooooooooooooooo',
  'ohhhhhhhhhhhhhhhhhho',
  'offfffffffffffUUfffo',
  'offffffffffffUWWqffo',
  'offfffUUffffffJJfffo',
  'offffUqqfffffffffffo',
  'offfUqqqfffffffffffo',
  'offUqqqqqqqqfffffffo',
  'offfJqqqfffffffUfffo',
  'offffJqqffffffUqqffo',
  'offfffJJfffffffJfffo',
  'offffffffffffffffffo',
  'ojjjjjjjjjjjjjjjjjjo',
  'oooooooooooooooooooo',
];

/**
 * The map plaque: a cream card in a rounded wooden frame, the world map's
 * way of naming its places, the poem window's card dressed as signage. The
 * frame wears the house's wood tones: an 'o' outer ring, an 'h' lit rim
 * along the top and left, a 'j' shade hugging the bottom and right, and
 * the corners step in a pixel at a time so the edge curves. The width is
 * in grid pixels and the scene draws it at the map's 2x scale, so every
 * plaque keeps the same chunky stroke however long the label is.
 */
export function mapPlaqueGrid(w: number): SpriteGrid {
  const h = 13;
  const rows: string[] = [];
  for (let y = 0; y < h; y++) {
    let row = '';
    for (let x = 0; x < w; x++) {
      // the rounded corners: the very corner steps out on the edge rows,
      // and the next pixel in on the row below (and mirrored at the bottom)
      const topCut = y === 0 ? x < 2 || x >= w - 2 : y === 1 ? x < 1 || x >= w - 1 : false;
      const botCut = y === h - 1 ? x < 2 || x >= w - 2 : y === h - 2 ? x < 1 || x >= w - 1 : false;
      if (topCut || botCut) {
        row += '.';
      } else if (x === 0 || x === w - 1 || y === 0 || y === h - 1) {
        row += 'o';
      } else if (x === 1 || x === w - 2 || y === 1 || y === h - 2) {
        // light lands on the top and left, shade hugs the bottom and right
        row += y === 1 || x === 1 ? 'h' : 'j';
      } else {
        row += 'f';
      }
    }
    rows.push(row);
  }
  return rows;
}

/**
 * The shower cubicle 36x48: a blue-tiled alcove with a brass shower head
 * on a pipe from the ceiling, tile seams across the back, a puddle and a
 * drain at the base. The frame carries its own hand-drawn borders (like
 * the door), so it needs no sticker outline. Light U on the upper left,
 * mid q, deep J hugging the lower right.
 */
const SHOWER: SpriteGrid = [
  '.................MM.................',
  '.................MM.................',
  '.............YYYYYYYYYY.............',
  '............YWYYYYYYYYMM............',
  '............YYYYYYYYYYJJ............',
  '.............JJJJJJJJ...............',
  '.UUUUUUUUUUUUUUUUUqqqqqqqqqqqqqqqqJ.',
  '.UqkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkqJ.',
  '.UqkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkqJ.',
  '.UqkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkqJ.',
  '.UqkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkqJ.',
  '.UqkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkqJ.',
  '.UqkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkqJ.',
  '.UqUUUUUUUUUUUUUUUUUUUUUUUUUUUUUUqJ.',
  '.UqkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkqJ.',
  '.UqkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkqJ.',
  '.UqkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkqJ.',
  '.UqkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkqJ.',
  '.UqkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkqJ.',
  '.UqkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkqJ.',
  '.UqUUUUUUUUUUUUUUUUUUUUUUUUUUUUUUqJ.',
  '.UqkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkqJ.',
  '.UqkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkqJ.',
  '.UqkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkqJ.',
  '.UqkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkqJ.',
  '.UqkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkqJ.',
  '.UqkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkqJ.',
  '.UqUUUUUUUUUUUUUUUUUUUUUUUUUUUUUUqJ.',
  '.UqkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkqJ.',
  '.UqkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkqJ.',
  '.UqkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkqJ.',
  '.UqkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkqJ.',
  '.UqkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkqJ.',
  '.UqkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkqJ.',
  '.UqUUUUUUUUUUUUUUUUUUUUUUUUUUUUUUqJ.',
  '.UqkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkqJ.',
  '.UqkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkqJ.',
  '.UqkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkqJ.',
  '.UqkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkqJ.',
  '.UqkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkqJ.',
  '.UqkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkqJ.',
  '.UqkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkqJ.',
  '.UqkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkqJ.',
  '.UqkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkqJ.',
  '.qqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqJJ.',
  '............UUUUUUUUUUUU............',
  '................eeee................',
];

/**
 * The toilet 16x17: warm white ceramic in the game's three tones (a white
 * shine down the upper left, a cream mid body, and a cream shade hugging
 * the lower right), a brass flush handle on the tank, and a flared foot so
 * it stands on the tiles. Hand-drawn borders, like the shower and door.
 */
const TOILET: SpriteGrid = [
  '...WWWWWWWWWW...',
  '...WWWWWWWWYY...',
  '...WWffffffzz...',
  '...WWffffffzz...',
  '...ffffffffzz...',
  '...zzzzzzzzzz...',
  '..WWWWWWWWWWWW..',
  '.WWWWWWWWWWWWWW.',
  '.WWffffffffffzz.',
  '.Wfffffffffffzz.',
  '.Wfffffffffffzz.',
  '..ffffffffffzz..',
  '....ffffzz......',
  '....ffffzz......',
  '....ffffzz......',
  '....zzzzzz......',
  '...zzzzzzzz.....',
];

/**
 * The washbasin 16x15: a pedestal sink in the same warm white ceramic, a
 * little pool of water in the bowl, and a brass tap on the back rim. Same
 * three-tone shading and hand-drawn borders as the toilet.
 */
const WASHBASIN: SpriteGrid = [
  '.........YY.....',
  '.........YY.....',
  '........YYY.....',
  '..WWWWWWWWWWWW..',
  '.WWWWWWWWWWWWWW.',
  '.WUUffffffffffz.',
  '.Wffffqqqqfffzz.',
  '..ffffffffffzz..',
  '....ffffzz......',
  '....ffffzz......',
  '....ffffzz......',
  '....ffffzz......',
  '....ffffzz......',
  '....zzzzzz......',
  '...zzzzzzzz.....',
];

/**
 * The park signpost 20x26: an old-school fingerpost with two arrow boards,
 * one pointing each way, on a wooden post with a little cap. The boards are
 * cream in the usual three tones (sun-lit top, mid body, deep shade under)
 * with a grain speck or two, the post wears the window-wood pair, and
 * two-tone grass tufts ring the foot. Hand-drawn borders, no sticker outline.
 */
const SIGNPOST: SpriteGrid = [
  '........oooo........',
  '.........oj.........',
  '..oooooooooooo......',
  '..offfffffffffo.....',
  '..ommmmzmmmmmzmo....',
  '..ozzzzzzzzzzzo.....',
  '..oooooooooooo......',
  '.........oj.........',
  '.........oj.........',
  '......oooooooooooo..',
  '.....offfffffffffo..',
  '....ommmmzmmmmmzmo..',
  '.....ozzzzzzzzzzzo..',
  '......oooooooooooo..',
  '.........oj.........',
  '.........oj.........',
  '.........oj.........',
  '.........oj.........',
  '.........oj.........',
  '.........oj.........',
  '.........oj.........',
  '.........oj.........',
  '.........oj.........',
  '.........oj.........',
  '......gg.oj.gg......',
  '.....gGg.oj.gGg.....',
];

/** Potted plant 10x12: leafy bush in a shaded coral pot. */
const PLANT: SpriteGrid = [
  '...gggg...',
  '.gggggggg.',
  'gggGggGggg',
  '.ggGggGgg.',
  '....gg....',
  '....gg....',
  '.bbbbbbbb.',
  '.bbbbbbbb.',
  '..bccccb..',
  '..bccccb..',
  '..bbccbb..',
  '...bbbb...',
];

/**
 * Fern 20x24: a fountain of arcing fronds in a rose pot, for the wall
 * under the window. Double resolution, sticker-outlined like the rest.
 */
const FERN: SpriteGrid = [
  '....................',
  '....................',
  '.........gg.........',
  '.......gvvGgv.......',
  '......gGvvGgGgg.....',
  '.....ggGvvGgGvv.....',
  '....ggggvvGgvvvv....',
  '...gGGGGvvGgGGGGv...',
  '...gvvGvvvGggGgggg..',
  '...gggggvvGgvvvvv...',
  '..g.GGGgvvGgvGGG.v..',
  '.gggGGGvGggGgGGGvvv.',
  'ggGGGGGGGggGGGGGGGvv',
  '.gGvvvvvGggGgggggGg.',
  '.gvvvvvv.gg.gggggggg',
  '.....KKKvgggKKK.....',
  '.rrrrrrrrrrrrrrrrrr.',
  '.PPPrrrrrrrrrrrrQQQ.',
  '..PrrrrrrrrrrrrrQQ..',
  '..PrrrrrrrrrrrrrQQ..',
  '...PrrrrrrrrrrrQQ...',
  '...PrrrrrrrrrrrQQ...',
  '....PrrrrrrrrrQQ....',
  '.....PrrrrrrrQQ.....',
];

/**
 * Miu the cat. 22x17: pointy ears, whisker pads, curled tail.
 * Body/ear colors come from the B/D palette keys so coat colors recolor it.
 */
const CAT_IDLE: SpriteGrid = [
  '.....B..........B.....',
  '....BB..........BB....',
  '...BBBBBBBBBBBBBBBB...',
  '...BBBBBBBBBBBBBBBB...',
  '...BBBBBBBBBBBBBBBB...',
  '...BBBBBWEBBWEBBBBB...',
  '...BBBBBEEBBEEBBBBB...',
  '...BBBPBmmmmmmBPBBB...',
  '...BBBPBmmNNmmBPBBB...',
  '....BBBmmTTTTmmBBB....',
  '.....BBBBBBBBBBBB.....',
  '.....BBBBBBBBBBBB.BB..',
  '.....BBBmmmmmmBBBB.B..',
  '.....BBBmmmmmmBBBB.B..',
  '.....BBBBBBBBBBBB.BB..',
  '.....BBBBBBBBBBBB.....',
  '.....BmmmBBBBmmmB.....',
];

const CAT_WAG: SpriteGrid = [
  '.....B..........B.....',
  '....BB..........BB....',
  '...BBBBBBBBBBBBBBBB...',
  '...BBBBBBBBBBBBBBBB...',
  '...BBBBBBBBBBBBBBBB...',
  '...BBBBBWEBBWEBBBBB...',
  '...BBBBBEEBBEEBBBBB...',
  '...BBBPBmmmmmmBPBBB...',
  '...BBBPBmmNNmmBPBBB...',
  '....BBBmmTTTTmmBBB....',
  '.....BBBBBBBBBBBB..B..',
  '.....BBBBBBBBBBBB..B..',
  '.....BBBmmmmmmBBB..B..',
  '.....BBBmmmmmmBBBB....',
  '.....BBBBBBBBBBBB.....',
  '.....BBBBBBBBBBBB.....',
  '.....BmmmBBBBmmmB.....',
];

/**
 * Pip the bunny. 22x19: long upright ears, round body, cotton tail.
 */
const BUN_IDLE: SpriteGrid = [
  '...BB........BB.....',
  '...BB........BB.....',
  '...BmB......BmB.....',
  '...BmB......BmB.....',
  '...BmB......BmB.....',
  '...BBBBBBBBBBBB.....',
  '..BBBBBBBBBBBBBB....',
  '..BBBBBBBBBBBBBB....',
  '..BBBBWEBBBWEBBB....',
  '..BBBBEEBBEEBBBB....',
  '..BBBPBmmmmmmBPBB...',
  '..BBBPBmmNNmmBPBB...',
  '...BBBmmTTTTmmBBB...',
  '....BBBBBBBBBBBB....',
  '...BBBBBBBBBBBBBBBW.',
  '...BBBmmmmmmBBBBBW..',
  '...BBBmmmmmmBBBB....',
  '....BBBBBBBBBBBB....',
  '....BmmmBBBBmmmB....',
];

const BUN_WAG: SpriteGrid = [
  '...BB........BB.....',
  '...BB........BB.....',
  '...BmB......BmB.....',
  '...BmB......BmB.....',
  '...BmB......BmB.....',
  '...BBBBBBBBBBBB.....',
  '..BBBBBBBBBBBBBB....',
  '..BBBBBBBBBBBBBB....',
  '..BBBBWEBBBWEBBB....',
  '..BBBBEEBBEEBBBB....',
  '..BBBPBmmmmmmBPBB...',
  '..BBBPBmmNNmmBPBB...',
  '...BBBmmTTTTmmBBB...',
  '....BBBBBBBBBBBB....',
  '...BBBBBBBBBBBBBBB..',
  '...BBBmmmmmmBBBBBB..',
  '...BBBmmmmmmBBBB....',
  '....BBBBBBBBBBBB....',
  '....BmmmBBBBmmmB....',
];

/**
 * Grass tile 16x16 for the park: a soft green base with scattered blades,
 * a few dew-bright specks and small deeper-green ground patches, so the
 * lawn reads as hand-tended turf rather than a flat fill.
 */
const GRASS: SpriteGrid = [
  'gggggggggggggggg',
  'gggGgggggggggggg',
  'ggggggggggGggggg',
  'ggggggsggggggggg',
  'ggggggggggggggGg',
  'ggvVgggggggggggg',
  'gggggggggvVggggg',
  'gggggggggggggggg',
  'gggggGggggggggsg',
  'gggggggggggggggg',
  'ggsggggggvVggggg',
  'gggggggggggggggg',
  'ggggGgggggggGggg',
  'gggggggggggggggg',
  'gggggggggggggggg',
  'gGggggggsggggggg',
];

/**
 * Dirt path tile 16x8 for park walks: the worn tan base with pale sheen
 * specks, deeper shade grit and the odd pebble, so the walk reads trodden
 * and lived-in.
 */
const PATH: SpriteGrid = [
  'pppppppppppppppp',
  'pphppppnnpppphpn',
  'ppppnnppppppnnpp',
  'pppppppppphppppp',
  'ppnppppjppppppnp',
  'pppppppppppppppp',
  'ppphppnnppppjppp',
  'pppppppppppppppp',
];

/**
 * Park tree 20x16: a round canopy with a sun-lit leaf highlight on the
 * upper left, a deep-green shade hugging the lower right, and a trunk with
 * a shaded side and a flared root, so it stands with the rest of the
 * shaded set.
 */
const TREE: SpriteGrid = [
  '.......vvvvvv.......',
  '.....vvggvvvvvv.....',
  '....vvgggvVVvvvv....',
  '...vggggvVVVVvvv....',
  '...vgggvvVVVVVVv....',
  '...vggvvvVVVVVVv....',
  '....vvvvvVVVVVVv....',
  '.....vvvvvVVVVv.....',
  '.......vvVVvv.......',
  '........tttte.......',
  '........tttte.......',
  '........tttte.......',
  '........tttte.......',
  '......ttttte........',
  '.....tttttte........',
  '....ttttttttee......',
];

/**
 * Flower 8x8: a little daisy with a pale shine on the upper-left petals,
 * a deeper rose shade on the lower-right, a gold centre with its own
 * shaded pixel, and a two-tone stem with a leaf.
 */
const FLOWER: SpriteGrid = [
  '..PP....',
  '.HyYC...',
  '.HyMC...',
  '..CCg...',
  '...gg...',
  '..gG....',
  '...g....',
  '...G....',
];

/**
 * Sun 16x16: a warm gold disc with a white glint on the upper left and a
 * deep-gold rim hugging the lower right, drawn in the same shaded language
 * as the rest of the sky furniture.
 */
const SUN: SpriteGrid = [
  '.....yyyyyy.....',
  '...yyyyyyyyyy...',
  '..yWWyyyyyyyyy..',
  '.yWWyyyyyyyyyyy.',
  '.yyyyyyyyyyyyyM.',
  'yyyyyyyyyyyyyyMM',
  'yyyyyyyyyyyyyyyM',
  'yyyyyyyyyyyyyyyy',
  'yyyyyyyyyyyyyyyy',
  'yyyyyyyyyyyyyyyy',
  '.yyyyyyyyyyyyyM.',
  '.yyyyyyyyyyyyMM.',
  '..yyyyyyyyyMMM..',
  '...yyyyyyyMM....',
  '.....yyyyy......',
  '................',
];

/**
 * Cloud 24x7: a billowy white top with a soft blue-grey underside, so the
 * park sky keeps its cosiness without a single flat ellipse.
 */
const CLOUD: SpriteGrid = [
  '.........WWWWWW.........',
  '.....WWWWWWWW..WW.......',
  '....WWWWWWWWWWWWWWWW....',
  '..WWWWWWWWWWWWWWWWWWWW..',
  'WWWWWWWWWWWWWWWWWWWWWWWW',
  '.qqqqqqqqqqqqqqqqqqqqqq.',
  '...qqqqqqqqqqqqqqqqqq...',
];

/**
 * Bush 16x9: a little round shrub in the same shaded language as the tree,
 * with a sun-lit rim on the upper left, the tree's mid-green body and a
 * deep shade hugging the lower right, so it reads against the lawn.
 */
const BUSH: SpriteGrid = [
  '.....ggvv.......',
  '....gvvvvvvv....',
  '...gvvvvvvVvv...',
  '..gvvvvvvVVvv...',
  '..vvvvvvvVVvv...',
  '..vvvvvvvVVvv...',
  '...vvvvvvVVv....',
  '....vvvvvVV.....',
  '.....vvvV.......',
];

/** Bush with a couple of rose blooms, for a little colour on the lawn. */
const BUSH_BLOOM: SpriteGrid = [
  '.....ggvv.......',
  '....gvvvvvvv....',
  '...gvvvvvvVvv...',
  '..gvPvvvvVVvv...',
  '..vvvvPvvVVvv...',
  '..vvvvvvvVVvv...',
  '...vvvvvvVVv....',
  '....vvvvvVV.....',
  '.....vvvV.......',
];

/** Ball 8x8 for fetch play. */
/**
 * Ball 16x16 for fetch play: a shaded rubber toy with a specular
 * highlight, a light-coral seam and a shadowed lower-right rim.
 */
const BALL: SpriteGrid = [
  '.......FF.......',
  '....FFFFFFFF....',
  '...FHHFFFFFFF...',
  '..FHHWHFFFXFFF..',
  '.FFHWWWHFFXFFFF.',
  '.FFHWWHHFFFXFFF.',
  '.FFHHHHFFFFXFFZ.',
  'FFFFFFFFFFFXFFZZ',
  'FFFFFFFFFFFXFFZx',
  '.FFFFFFFFFFXFFZ.',
  '.FFFFFFFFFFXFFx.',
  '.FFFFFFFFFXFFZx.',
  '..FFFFFFFFXFZx..',
  '...FFFFFFFFZx...',
  '....FFZZZZxx....',
  '.......Zx.......',
];

/** Wash sponge 8x6: sunny yellow with squeeze holes and a sudsy base. */
const SPONGE: SpriteGrid = [
  '.yyyyyy.',
  'yyKyyyKy',
  'yyyyyyyy',
  'yKyyyyKy',
  'yyyyyyyy',
  '.WWWWWW.',
];

/**
 * Cuddle arm 20x8: a lavender cosy sleeve with a cream hand at the right
 * end. The sleeve carries a light-lavender shine along the top and a
 * deeper lavender shade hugging the underside, and the hand gets a white
 * glint and a cream shade on its shaded side, so it sits with the rest of
 * the shaded icon set. Slides in from the screen edge to wrap around
 * Crumpet. The right-side arm is the same texture mirrored.
 */
const ARM: SpriteGrid = [
  '....aaaaaaaaaaaa....',
  '...aaaaaaaaaaaaaa...',
  '.AAAAAAAAAAAAAAWmmm.',
  'AAAAAAAAAAAAAAAmmmmz',
  'AAAAAAAAAAAAAAAmmmzz',
  '.AAAAAAAAAAAAllmmmzz',
  '..llllllllllllllll..',
  '....llllllllllll....',
];

/* ------------------------- wardrobe accessories ------------------------- */
/* All drawn to sit on the 34x23 dachshund; anchors live in game/wardrobe.ts */

/** Santa hat: red cone, white trim, pompom on top. 10x5 */
const ACC_SANTA: SpriteGrid = [
  '....WW....',
  '...FFFF...',
  '..FFFFFF..',
  '.FFFFFFFF.',
  'WWWWWWWWWW',
];

/** Winter beanie: lavender with a cream pompom and band. 10x5 */
const ACC_BEANIE: SpriteGrid = [
  '....mm....',
  '...AAAA...',
  '..AAAAAA..',
  '.AAAAAAAA.',
  'mmmmmmmmmm',
];

/** Party hat: sunny cone with sprinkles and a pink pompom. 9x7 */
const ACC_PARTY: SpriteGrid = [
  '....P....',
  '...yyy...',
  '..yyyyy..',
  '..yKyyy..',
  '.yyyyyyy.',
  '.yyyyyKy.',
  'yyyyyyyyy',
];

/** Flower crown: three blossoms on a leafy vine. 12x3 */
const ACC_CROWN: SpriteGrid = ['..P...y...P.', '.PPP.yyy.PPP', 'gggggggggggg'];

/** Straw sun hat: bright dome, coral ribbon, wide brim. 10x5 */
const ACC_SUNHAT: SpriteGrid = [
  '...yyyy...',
  '..yyyyyy..',
  '.yyyyyyyy.',
  '.FFFFFFFF.',
  'hhhhhhhhhh',
];

/** Black top hat: tall crown, gold band, wide flat brim. 12x8 */
const ACC_TOP_HAT: SpriteGrid = [
  '..OOOOOOOO..',
  '..OOOOOOOO..',
  '..OOOOOOOO..',
  '..OOOOOOOO..',
  '..OOOOOOOO..',
  '..OOOOOOOO..',
  '.YYYYYYYYYY.',
  'OOOOOOOOOOOO',
];

/** Red collar with a golden tag. 12x3 */
const ACC_COLLAR_RED: SpriteGrid = [
  'FFFFFFFFFFFF',
  'FFFFFFyFFFFF',
  '.....y......',
];

/** Blue collar with a white bone tag. 12x3 */
const ACC_COLLAR_BLUE: SpriteGrid = [
  'uuuuuuuuuuuu',
  'uuuuuuWuuuuu',
  '.....W......',
];

/** Pink bow tie with a cream knot. 10x5 */
const ACC_BOWTIE: SpriteGrid = [
  'PP......PP',
  'PPP....PPP',
  'PPPPmmPPPP',
  'PPP....PPP',
  'PP......PP',
];

/** Red bow tie scattered with white polka dots and a cream knot. 10x5 */
const ACC_BOWTIE_POLKA: SpriteGrid = [
  'FF......FF',
  'FWF....FWF',
  'FFWFmmFWFF',
  'FWF....FWF',
  'FF......FF',
];

/* ----------------- pack-style (side-on) wardrobe shapes ------------------ */
/*
 * The Ultimate-pack dog is drawn side-on, so the worn pieces get their own
 * silhouettes and shading: jumpers are torso barrels that wrap over the
 * back, collars are a neck band seen from the side with the tag dangling
 * under the throat, and every piece carries a darker shade row (x) plus the
 * pack's near-black outline, applied at register time via outlineGrid so the
 * clothes sit in the same art family as the dogs. Hats and the bow tie read
 * fine from the side and keep their front-view silhouettes, shaded the same
 * way.
 */

/** Side-on jumper: torso barrel over the back, cream stripes, shaded belly.
 *  20x17: one pixel wider each side so it wraps the body, and two rows
 *  longer through the hem so it drapes rather than sits like a panel. The
 *  stripes sit three rows below the top with a two-row gap, the same ruling
 *  as the fitted per-breed silhouettes. */
export const ACC_JUMPER_RED_PK: SpriteGrid = [
  '...FFFFFFFFFFFFFF...',
  '..FFFFFFFFFFFFFFFF..',
  '..FFFFFFFFFFFFFFFF..',
  '..WWWWWWWWWWWWWWWW..',
  '..FFFFFFFFFFFFFFFF..',
  '..FFFFFFFFFFFFFFFF..',
  '..WWWWWWWWWWWWWWWW..',
  '..FFFFFFFFFFFFFFFF..',
  '..FFFFFFFFFFFFFFFF..',
  '..FFFFFFFFFFFFFFFF..',
  '..FFFFFFFFFFFFFFFF..',
  '..FFFFFFFFFFFFFFFF..',
  '..xxxxxxxxxxxxxxxx..',
  '..xxxxxxxxxxxxxxxx..',
  '..xxxxxxxxxxxxxxxx..',
  '..xxxxxxxxxxxxxxxx..',
  '..xxxxxxxxxxxxxxxx..',
  '...xxxxxxxxxxxxxx...',
];

/** Side-on Christmas jumper: forest barrel, cream trim, holly berries and
 *  snow dots. 20x17, wider and longer like the red barrel. */
export const ACC_JUMPER_XMAS_PK: SpriteGrid = [
  '...gggggggggggggg...',
  '..gggggggggggggggg..',
  '..mmmmmmmmmmmmmmmm..',
  '..gggWggFggWggFggg..',
  '..gggggggggggggggg..',
  '..gggFggWggFggWggg..',
  '..gggggggggggggggg..',
  '..gggWggFggWggFggg..',
  '..gggggggggggggggg..',
  '..gggFggWggFggWggg..',
  '..gggggggggggggggg..',
  '..xxxxxxxxxxxxxxxx..',
  '..xxxxxxxxxxxxxxxx..',
  '..xxxxxxxxxxxxxxxx..',
  '..xxxxxxxxxxxxxxxx..',
  '..xxxxxxxxxxxxxxxx..',
  '...xxxxxxxxxxxxxx...',
];

/**
 * Fitted jumper redesign: per-breed silhouettes traced from each dog's own
 * idle frame, drawn at 1:1 pack-frame resolution (the breed's jumper fit
 * carries size 4/3, which cancels the 0.75 pack size so the pixels land
 * exactly on the dog's). Characters follow the recolour language: F body,
 * W stripe, x shade; the xmas piece remaps F/W onto its own g/m at register
 * time. Only breeds listed here wear a fitted jumper; the rest keep the
 * shared barrel.
 */
export const JUMPER_SHAPES: Record<string, SpriteGrid> = {
  dachshund: [
    '................FFFFFFFFFFFFFFF....',
    '................FFFFFFFFFFFFFFF....',
    '................FFFFFFFFFFFFFFFF...',
    '...............WWWWWWWWWWWWWWWWW...',
    '..............FFFFFFFFFFFFFFFFFFFF.',
    '.............FFFFFFFFFFFFFFFFFFFFF.',
    '.......WWWWWWWWWWWWWWWWWWWWWWWWWWW.',
    '..FFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFF.',
    '..FFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFF.',
    '..FFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFF.',
    '..FFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFF.',
    '..FFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFF.',
    '..FFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFF.',
    '....xxxxxxxxxxxxxxxxxxxxxxxxxxxxx..',
    '......xxxxxxxxxxxxxxxxxxxxxxxxxxx..',
    '........xxxxxxx............xxxxx...',
  ],
  beagle: [
    '.................FFFFFFFF................',
    '................FFFFFFFFFF...............',
    '...............FFFFFFFFFFFF..............',
    '.............WWWWWWWWWWWWWW..............',
    '...........FFFFFFFFFFFFFFFFFF............',
    '.........FFFFFFFFFFFFFFFFFFFF............',
    '.........WWWWWWWWWWWWWWWWWWWWW...........',
    '.FFFFFFFFFFFFFFFFFFFFFFFFFFFFF...........',
    '.FFFFFFFFFFFFFFFFFFFFFFFFFFFFF...........',
    '.FFFFFFFFFFFFFFFFFFFFFFFFFFFFF...........',
    '.FFFFFFFFFFFFFFFFFFFFFFFFFFFFF...........',
    '.FFFFFFFFFFFFFFFFFFFFFFFFFFFFF...........',
    '.FFFFFFFFFFFFFFFFFFFFFFFFFFFFF...........',
    '.xxxxxxxxxxxxxxxxxxxxxxxxxxxx............',
    '...xxxxxxxxxxxxxxxxxxxxxxxxxx............',
    '.....xxxxxxxxxx.........xxxx.............',
  ],
  chihuahua: [
    '..............FFFFFFFFFF.................',
    '............FFFFFFFFFFFF.................',
    '..........FFFFFFFFFFFFFFFF...............',
    '.........WWWWWWWWWWWWWWWWW...............',
    '.......FFFFFFFFFFFFFFFFFFF...............',
    '..FFFFFFFFFFFFFFFFFFFFFFFF...............',
    '..WWWWWWWWWWWWWWWWWWWWWWWW...............',
    '..FFFFFFFFFFFFFFFFFFFFFFFF...............',
    '..FFFFFFFFFFFFFFFFFFFFFFFF...............',
    '..FFFFFFFFFFFFFFFFFFFFFFFF...............',
    '..FFFFFFFFFFFFFFFFFFFFFFFF...............',
    '..FFFFFFFFFFFFFFFFFFFFFFF................',
    '..xxxxxxxxxxxxxxxxxxxxxxx................',
    '..xxxxxxxxxxxxxxxxxxxxxxx................',
    '...xxxxxxxxxxxxxxxxxxxxx.................',
    '.....xxxxxxxxx......xxxx.................',
  ],
  collie: [
    '................FFFFFFFFFF...............',
    '................FFFFFFFFFFFFF............',
    '................FFFFFFFFFFFFFF...........',
    '...............WWWWWWWWWWWWWWW...........',
    '.............FFFFFFFFFFFFFFFFF...........',
    '...........FFFFFFFFFFFFFFFFFFFF..........',
    '........WWWWWWWWWWWWWWWWWWWWWWW..........',
    '.......FFFFFFFFFFFFFFFFFFFFFFFF..........',
    '..FFFFFFFFFFFFFFFFFFFFFFFFFFFFF..........',
    '..FFFFFFFFFFFFFFFFFFFFFFFFFFFFF..........',
    '..FFFFFFFFFFFFFFFFFFFFFFFFFFFFF..........',
    '..FFFFFFFFFFFFFFFFFFFFFFFFFFFFF..........',
    '..FFFFFFFFFFFFFFFFFFFFFFFFFFFFF..........',
    '..xxxxxxxxxxxxxxxxxxxxxxxxxxxx...........',
    '...xxxxxxxxxxxxxxxxxxxxxxxxxxx...........',
    '.....xxxxxxxxxxx........xxxxx............',
  ],
  corgi: [
    '...............FFFFFFFFFFFF..............',
    '...............FFFFFFFFFFFFFF............',
    '..............FFFFFFFFFFFFFFF............',
    '.............WWWWWWWWWWWWWWWWW...........',
    '.............FFFFFFFFFFFFFFFFF...........',
    '...........FFFFFFFFFFFFFFFFFFF...........',
    '.........WWWWWWWWWWWWWWWWWWWWW...........',
    '..FFFFFFFFFFFFFFFFFFFFFFFFFFFFF..........',
    '..FFFFFFFFFFFFFFFFFFFFFFFFFFFFFF.........',
    '..FFFFFFFFFFFFFFFFFFFFFFFFFFFFFF.........',
    '..FFFFFFFFFFFFFFFFFFFFFFFFFFFFFF.........',
    '..FFFFFFFFFFFFFFFFFFFFFFFFFFFFFF.........',
    '..FFFFFFFFFFFFFFFFFFFFFFFFFFFFFF.........',
    '..xxxxxxxxxxxxxxxxxxxxxxxxxxxxx..........',
    '...xxxxxxxxxxxxxxxxxxxxxxxxxxxx..........',
    '.....xxxxxxxxxxx.......xxxxxxx...........',
  ],
  dalmatian: [
    '................FFFFFFFFFF...............',
    '...............FFFFFFFFFFFF..............',
    '...............FFFFFFFFFFFFF.............',
    '..............WWWWWWWWWWWWWWW............',
    '..............FFFFFFFFFFFFFFF............',
    '.............FFFFFFFFFFFFFFFF............',
    '...........WWWWWWWWWWWWWWWWWWW............',
    '.........FFFFFFFFFFFFFFFFFFFFF...........',
    '.......FFFFFFFFFFFFFFFFFFFFFFFF..........',
    '..FFFFFFFFFFFFFFFFFFFFFFFFFFFFF..........',
    '..FFFFFFFFFFFFFFFFFFFFFFFFFFFFF..........',
    '..FFFFFFFFFFFFFFFFFFFFFFFFFFFFF..........',
    '..FFFFFFFFFFFFFFFFFFFFFFFFFFFFF..........',
    '..FFFFFFFFFFFFFFFFFFFFFFFFFFFF...........',
    '..xxxxxxxxxxxxxxxxxxxxxxxxxxxx...........',
    '...xxxxxxxxxxxxxxxxxxxxxxxxxxx...........',
    '.....xxxxxxxxxx........xxxxxx............',
  ],
  doberman: [
    '..............FFFFFFFFFFF................',
    '..............FFFFFFFFFFFF...............',
    '..............FFFFFFFFFFFFF..............',
    '.............WWWWWWWWWWWWWW..............',
    '............FFFFFFFFFFFFFFF..............',
    '............FFFFFFFFFFFFFFF..............',
    '...........WWWWWWWWWWWWWWWWW.............',
    '..........FFFFFFFFFFFFFFFFFF.............',
    '.........FFFFFFFFFFFFFFFFFFF.............',
    '..FFFFFFFFFFFFFFFFFFFFFFFFFFF............',
    '..FFFFFFFFFFFFFFFFFFFFFFFFFFF............',
    '..FFFFFFFFFFFFFFFFFFFFFFFFFFF............',
    '..FFFFFFFFFFFFFFFFFFFFFFFFFFF............',
    '..FFFFFFFFFFFFFFFFFFFFFFFFFFF............',
    '..FFFFFFFFFFFFFFFFFFFFFFFFFFF............',
    '..xxxxxxxxxxxxxxxxxxxxxxxxxxx............',
    '...xxxxxxxxxxxxxxxxxxxxxxxxxx............',
    '.....xxxxxxxxxxx.......xxxxx.............',
  ],
  husky: [
    '...............FFFFFFFFFFF...............',
    '...............FFFFFFFFFFF...............',
    '..............FFFFFFFFFFFFF..............',
    '.............WWWWWWWWWWWWWW..............',
    '............FFFFFFFFFFFFFFFF.............',
    '..........FFFFFFFFFFFFFFFFFFF............',
    '.........WWWWWWWWWWWWWWWWWWWWW...........',
    '........FFFFFFFFFFFFFFFFFFFFFF...........',
    '..FFFFFFFFFFFFFFFFFFFFFFFFFFFF...........',
    '..FFFFFFFFFFFFFFFFFFFFFFFFFFFF...........',
    '..FFFFFFFFFFFFFFFFFFFFFFFFFFFF...........',
    '..FFFFFFFFFFFFFFFFFFFFFFFFFFFF...........',
    '..FFFFFFFFFFFFFFFFFFFFFFFFFFFF...........',
    '..FFFFFFFFFFFFFFFFFFFFFFFFFFFF...........',
    '..FFFFFFFFFFFFFFFFFFFFFFFFFFFF...........',
    '..xxxxxxxxxxxxxxxxxxxxxxxxxxxx...........',
    '...xxxxxxxxxxxxxxxxxxxxxxxxxx............',
    '.....xxxxxxxxxxxx......xxxxxx............',
  ],
  poodle: [
    '.........................................',
    '.................FFFFFFFF................',
    '.................FFFFFFFFF...............',
    '.................FFFFFFFFFF..............',
    '................WWWWWWWWWWW..............',
    '...............FFFFFFFFFFFFF.............',
    '...............FFFFFFFFFFFFF.............',
    '..............WWWWWWWWWWWWWWW............',
    '..............FFFFFFFFFFFFFFF............',
    '..FFFFFFFFFFFFFFFFFFFFFFFFFFF............',
    '..FFFFFFFFFFFFFFFFFFFFFFFFFFF............',
    '..FFFFFFFFFFFFFFFFFFFFFFFFFFF............',
    '..FFFFFFFFFFFFFFFFFFFFFFFFFFF............',
    '..FFFFFFFFFFFFFFFFFFFFFFFFFF.............',
    '..FFFFFFFFFFFFFFFFFFFFFFFFFF.............',
    '..xxxxxxxxxxxxxxxxxxxxxxxxxx.............',
    '...xxxxxxxxxxxxxxxxxxxxxxxx..............',
    '.....xxxxxxxxxxx......xxxxx..............',
  ],
  pug: [
    '..............FFFFFFFFF..................',
    '..............FFFFFFFFF..................',
    '..............FFFFFFFFFFF................',
    '.............WWWWWWWWWWWWWW..............',
    '...........FFFFFFFFFFFFFFFFF.............',
    '..FFFFFFFFFFFFFFFFFFFFFFFFFF.............',
    '.WWWWWWWWWWWWWWWWWWWWWWWWWWW.............',
    '.FFFFFFFFFFFFFFFFFFFFFFFFFFF.............',
    '.FFFFFFFFFFFFFFFFFFFFFFFFFFF.............',
    '.FFFFFFFFFFFFFFFFFFFFFFFFFFF.............',
    '.FFFFFFFFFFFFFFFFFFFFFFFFFFF.............',
    '.FFFFFFFFFFFFFFFFFFFFFFFFFF..............',
    '.FFFFFFFFFFFFFFFFFFFFFFFFFF..............',
    '.FFFFFFFFFFFFFFFFFFFFFFFFFF..............',
    '..xxxxxxxxxxxxxxxxxxxxxxxxx..............',
    '...xxxxxxxxxxxxxxxxxxxxxxx...............',
    '.....xxxxxxxxxx......xxxxx...............',
  ],
  retriever: [
    '................FFFFFFFFFF...............',
    '...............FFFFFFFFFFFF..............',
    '...............FFFFFFFFFFFF..............',
    '.............WWWWWWWWWWWWWWW.............',
    '...........FFFFFFFFFFFFFFFFFF............',
    '.........FFFFFFFFFFFFFFFFFFFFF...........',
    '........WWWWWWWWWWWWWWWWWWWWWWW..........',
    '........FFFFFFFFFFFFFFFFFFFFFFFF.........',
    '.FFFFFFFFFFFFFFFFFFFFFFFFFFFFFFF........',
    '.FFFFFFFFFFFFFFFFFFFFFFFFFFFFFFF........',
    '.FFFFFFFFFFFFFFFFFFFFFFFFFFFFFFF........',
    '.FFFFFFFFFFFFFFFFFFFFFFFFFFFFFF.........',
    '.FFFFFFFFFFFFFFFFFFFFFFFFFFFFFF.........',
    '.FFFFFFFFFFFFFFFFFFFFFFFFFFFFF..........',
    '.FFFFFFFFFFFFFFFFFFFFFFFFFFFFF..........',
    '.xxxxxxxxxxxxxxxxxxxxxxxxxxxxx..........',
    '...xxxxxxxxxxxxxxxxxxxxxxxxxxx...........',
    '.....xxxxxxxxxxx.......xxxxxxx...........',
  ],
  samoyed: [
    '..................FFFFFFFF...............',
    '.................FFFFFFFFFF..............',
    '................FFFFFFFFFFFF.............',
    '................WWWWWWWWWWWW.............',
    '............FFFFFFFFFFFFFFFFF............',
    '...........FFFFFFFFFFFFFFFFFF............',
    '..........WWWWWWWWWWWWWWWWWWWW...........',
    '........FFFFFFFFFFFFFFFFFFFFFFF..........',
    '.FFFFFFFFFFFFFFFFFFFFFFFFFFFFFFF.........',
    '.FFFFFFFFFFFFFFFFFFFFFFFFFFFFFFF.........',
    '.FFFFFFFFFFFFFFFFFFFFFFFFFFFFFFF.........',
    '.FFFFFFFFFFFFFFFFFFFFFFFFFFFFFFF.........',
    '.FFFFFFFFFFFFFFFFFFFFFFFFFFFFFFF.........',
    '.FFFFFFFFFFFFFFFFFFFFFFFFFFFFFF..........',
    '.FFFFFFFFFFFFFFFFFFFFFFFFFFFFFF..........',
    '.xxxxxxxxxxxxxxxxxxxxxxxxxxxxxx..........',
    '...xxxxxxxxxxxxxxxxxxxxxxxxxxx...........',
    '.....xxxxxxxxxxxx.......xxxxxx...........',
  ],
  shepherd: [
    '...............FFFFFFFFFFFF..............',
    '..............FFFFFFFFFFFFFFF............',
    '.............FFFFFFFFFFFFFFFFF...........',
    '............WWWWWWWWWWWWWWWWWWW..........',
    '...........FFFFFFFFFFFFFFFFFFFFF.........',
    '..........FFFFFFFFFFFFFFFFFFFFFFF........',
    '.........WWWWWWWWWWWWWWWWWWWWWWWW........',
    '........FFFFFFFFFFFFFFFFFFFFFFFFF........',
    '.FFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFF........',
    '.FFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFF........',
    '.FFFFFFFFFFFFFFFFFFFFFFFFFFFFFFF.........',
    '.FFFFFFFFFFFFFFFFFFFFFFFFFFFFFFF.........',
    '.FFFFFFFFFFFFFFFFFFFFFFFFFFFFFF..........',
    '.FFFFFFFFFFFFFFFFFFFFFFFFFFFFFF..........',
    '.xxxxxxxxxxxxxxxxxxxxxxxxxxxxxx..........',
    '.xxxxxxxxxxxxxxxxxxxxxxxxxxxxxx..........',
    '..xxxxxxxxxxxxxx........xxxxxxx..........',
    '.........................................',
    '.........................................',
    '.........................................',
  ],
  shiba: [
    '...............FFFFFFFFF.................',
    '..............FFFFFFFFFFF................',
    '.............FFFFFFFFFFFFFF..............',
    '...........WWWWWWWWWWWWWWWWW.............',
    '..........FFFFFFFFFFFFFFFFFFF............',
    '.........FFFFFFFFFFFFFFFFFFFFF...........',
    '.WWWWWWWWWWWWWWWWWWWWWWWWWWWWW...........',
    '.FFFFFFFFFFFFFFFFFFFFFFFFFFFFF...........',
    '.FFFFFFFFFFFFFFFFFFFFFFFFFFFFF...........',
    '.FFFFFFFFFFFFFFFFFFFFFFFFFFFFF...........',
    '.FFFFFFFFFFFFFFFFFFFFFFFFFFFFF...........',
    '.FFFFFFFFFFFFFFFFFFFFFFFFFFFF............',
    '.FFFFFFFFFFFFFFFFFFFFFFFFFFFF............',
    '.xxxxxxxxxxxxxxxxxxxxxxxxxxxx............',
    '...xxxxxxxxxxxxxxxxxxxxxxxxx.............',
    '.....xxxxxxxxxxxx....xxxxxxx.............',
  ],
  spaniel: [
    '.........................................',
    '................FFFFFFFFFF...............',
    '................FFFFFFFFFFF..............',
    '...............FFFFFFFFFFFFF.............',
    '..............WWWWWWWWWWWWWWW............',
    '.............FFFFFFFFFFFFFFFF............',
    '............FFFFFFFFFFFFFFFFF............',
    '...........WWWWWWWWWWWWWWWWWW............',
    '..FFFFFFFFFFFFFFFFFFFFFFFFFFF............',
    '.FFFFFFFFFFFFFFFFFFFFFFFFFFFF............',
    '.FFFFFFFFFFFFFFFFFFFFFFFFFFFF............',
    '.FFFFFFFFFFFFFFFFFFFFFFFFFFFF............',
    '.FFFFFFFFFFFFFFFFFFFFFFFFFFFF............',
    '.FFFFFFFFFFFFFFFFFFFFFFFFFFFF............',
    '.FFFFFFFFFFFFFFFFFFFFFFFFFFFF............',
    '.FFFFFFFFFFFFFFFFFFFFFFFFFFFF............',
    '.xxxxxxxxxxxxxxxxxxxxxxxxxxxx............',
    '...xxxxxxxxxxxxxxxxxxxxxxxxx.............',
    '.....xxxxxxxxxxxx....xxxxxx..............',
  ],
  terrier: [
    '.........................................',
    '................FFFFFFFFF................',
    '................FFFFFFFFFF...............',
    '..............FFFFFFFFFFFFF..............',
    '.............WWWWWWWWWWWWWW..............',
    '............FFFFFFFFFFFFFFF..............',
    '..........FFFFFFFFFFFFFFFFF..............',
    '........WWWWWWWWWWWWWWWWWWWW.............',
    '..FFFFFFFFFFFFFFFFFFFFFFFFFF.............',
    '.FFFFFFFFFFFFFFFFFFFFFFFFFFFF............',
    '.FFFFFFFFFFFFFFFFFFFFFFFFFFFF............',
    '.FFFFFFFFFFFFFFFFFFFFFFFFFFFF............',
    '.FFFFFFFFFFFFFFFFFFFFFFFFFFFF............',
    '.FFFFFFFFFFFFFFFFFFFFFFFFFFF.............',
    '.FFFFFFFFFFFFFFFFFFFFFFFFFFF.............',
    '.FFFFFFFFFFFFFFFFFFFFFFFFFFF.............',
    '.FFFFFFFFFFFFFFFFFFFFFFFFFFF.............',
    '.xxxxxxxxxxxxxxxxxxxxxxxxxxx.............',
    '...xxxxxxxxxxxxxxxxxxxxxxxx..............',
    '.........xxxxxxxx.....xxxxx..............',
  ],
};

/**
 * Side-on collar drawn as a thin ribbon so it reads as wrapping round the
 * throat rather than dangling off it: a single-pixel band across the neck
 * whose ends flick up the sides (going round behind), with a small tag
 * hanging from the centre. Wide, shallow and light. The tips stop a pixel
 * short of the ears so they never collide with them. 11x3
 */
export const ACC_COLLAR_RED_PK: SpriteGrid = [
  'FF.......FF',
  '.FFFFFFFFF.',
  '.....y.....',
];

/** Side-on blue collar: same thin ribbon band, white bone tag. 11x3 */
export const ACC_COLLAR_BLUE_PK: SpriteGrid = [
  'uu.......uu',
  '.uuuuuuuuu.',
  '.....W.....',
];

/** Side-on Santa hat: cone with shaded underside, trim and pompom. 10x5 */
export const ACC_SANTA_PK: SpriteGrid = [
  '....WW....',
  '...FFFF...',
  '..FFFFFF..',
  '.FFxxxxFF.',
  'WWWWWWWWWW',
];

/** Side-on beanie: lavender crown, shaded under the band, cream trim. 10x5 */
export const ACC_BEANIE_PK: SpriteGrid = [
  '....mm....',
  '...AAAA...',
  '..AAAAAA..',
  '.AAxxxxAA.',
  'mmmmmmmmmm',
];

/** Side-on party hat: sunny cone with sprinkles and shaded side. 9x7 */
export const ACC_PARTY_PK: SpriteGrid = [
  '....P....',
  '...yyy...',
  '..yyyyy..',
  '..yKyyy..',
  '.yyyxyyy.',
  '.yyyyyKy.',
  'yyyyyyyyy',
];

/** Side-on flower crown: blossoms on a leafy vine with shaded underside. 12x4 */
export const ACC_CROWN_PK: SpriteGrid = [
  '..P...y...P.',
  '.PPP.yyy.PPP',
  'gggggggggggg',
  'xxggxxggxxgg',
];

/** Side-on sun hat: straw dome with shaded side, coral ribbon, brim. 10x5 */
export const ACC_SUNHAT_PK: SpriteGrid = [
  '...yyyy...',
  '..yyyyyy..',
  '.yyyxxyyy.',
  '.FFFFFFFF.',
  'hhhhhhhhhh',
];

/** Side-on top hat: the same tall silhouette, with a faint sheen down the
 *  lit left edge of the crown (a black hat's only highlight) and the gold
 *  band and brim unchanged. 12x8 */
export const ACC_TOP_HAT_PK: SpriteGrid = [
  '..ONOOOOOO..',
  '..ONOOOOOO..',
  '..ONOOOOOO..',
  '..ONOOOOOO..',
  '..ONOOOOOO..',
  '..ONOOOOOO..',
  '.YYYYYYYYYY.',
  'OOOOOOOOOOOO',
];

/** Chest of drawers 15x18: three knobs, opens the wardrobe. */
const CHEST: SpriteGrid = [
  'ooooooooooooooo',
  'ohLLLLLiLLLLLjo',
  'ohLLLLLLLLLLLjo',
  'ohLLLLLLLLLLLjo',
  'ohLLLLLLLLLLLjo',
  'ojjjjjjjjjjjjjo',
  'ohLLLLLiLLLLLjo',
  'ohLLLLLLLLLLLjo',
  'ohLLLLLLLLLLLjo',
  'ohLLLLLLLLLLLjo',
  'ojjjjjjjjjjjjjo',
  'ohLLLLLiLLLLLjo',
  'ohLLLLLLLLLLLjo',
  'ohLLLLLLLLLLLjo',
  'ohLLLLLLLLLLLjo',
  'ojjjjjjjjjjjjjo',
  '.jj.........jj.',
  '.jj.........jj.',
];

/**
 * The chest with its bottom drawer pulled open 15x18: the drawer front
 * hangs a row lower than the closed chest, knob and all, and above it the
 * cavity is piled with folded laundry two deep: a rose shirt, something
 * green, a cream something and a blue one, each with its shaded underside
 * and a dark fold between. Same silhouette, so the sticker outline lands
 * exactly where the closed chest wears it.
 */
const CHEST_OPEN: SpriteGrid = [
  'ooooooooooooooo',
  'ohLLLLLiLLLLLjo',
  'ohLLLLLLLLLLLjo',
  'ohLLLLLLLLLLLjo',
  'ohLLLLLLLLLLLjo',
  'ojjjjjjjjjjjjjo',
  'ohLLLLLiLLLLLjo',
  'ohLLLLLLLLLLLjo',
  'ohLLLLLLLLLLLjo',
  'ohLLLLLLLLLLLjo',
  'ojjjjjjjjjjjjjo',
  'oHPegGemmequeeo',
  'oCPeGvezzeJueeo',
  'ohLLLLLiLLLLLjo',
  'ohLLLLLLLLLLLjo',
  'ohLLLLLLLLLLLjo',
  '.jj.........jj.',
  '.jj.........jj.',
];

/** Dirt splat overlay 10x6, shown when the pet needs a wash. */
const DIRT: SpriteGrid = [
  '..K..K....',
  '.KKK.KK.K.',
  '..K.KKKK..',
  '.KK..K..K.',
  '..K..KK...',
  '..........',
];

/** Zzz overlay 12x10, shown while sleeping. */
const ZZZ: SpriteGrid = [
  'kkkk......',
  '..k.......',
  '.k........',
  'kkk.......',
  '.......kkk',
  '.........k',
  '........k.',
  '.......kkk',
];

/* ------------------------------------------------------------------ */
/* Chunky 16x16 action icons — one uniform icon language for all the    */
/* buttons, drawn with the same highlights and shadows as the rest of   */
/* the art, then halved on screen to keep the old 8x8-at-2x footprint.  */
/* ------------------------------------------------------------------ */

/**
 * Feed 16x16: a shaded red bowl (light rim, shadowed lower-right, like the
 * room's own bowls) with kibble mounded over the rim and a few pieces
 * still falling in.
 */
const ICON_FEED: SpriteGrid = [
  '................',
  '................',
  '................',
  '....KK....KK....',
  '....KK....KK....',
  '.....KK..KK.....',
  '................',
  '..KKDKKKKKKDKK..',
  '.XXXXXXXXXXXXXX.',
  '.XFFFFFFFFFFFFZ.',
  '..XFFFFFFFFFFFZ.',
  '...XFFFFFFFFZ...',
  '....XFFFFFFZ....',
  '....ZZZZZZZZ....',
  '................',
  '................',
];

/**
 * Water 16x16: a fat droplet with a pale shine streak down the left,
 * a white glint and a deep-blue shadowed right rim.
 */
const ICON_WATER: SpriteGrid = [
  '................',
  '.......uu.......',
  '.......uu.......',
  '......uUuu......',
  '......uUuu......',
  '.....uWUuuu.....',
  '....uUUuuuuu....',
  '....uUUuuuuuJ...',
  '...uUUuuuuuuJ...',
  '...uUUuuuuuuuJ..',
  '...uUUuuuuuuuJ..',
  '...uUUuuuuuuJJ..',
  '....uuuuuuuJJJ..',
  '.....uuuuuJJJ...',
  '......uuuJJ.....',
  '................',
];

/**
 * Wash 16x16: three soap bubbles of different sizes, each with a white
 * glint and a shadowed underside, drifting up and to the right.
 */
const ICON_WASH: SpriteGrid = [
  '................',
  '................',
  '................',
  '...........qqq..',
  '..........qqqqq.',
  '..........qWqqq.',
  '....qqq...qqqqJ.',
  '...qqqqq...qqq..',
  '..qWWqqqq.......',
  '..qWqqqqq.......',
  '.qqqqqqqqq......',
  '..qqqqqqJ.q.....',
  '..qqqqqJJqqq....',
  '...qqqqJ..q.....',
  '....qqq.........',
  '................',
];

/**
 * Sleep 16x16: a fat crescent moon, gold with a pale shine on the upper
 * left, a deep-gold shadow curling under the right, and two tiny stars.
 */
const ICON_SLEEP: SpriteGrid = [
  '................',
  '................',
  '......YYYY......',
  '....YYYYYY..W...',
  '...yYYYY..W.W...',
  '..yYYYY...W.....',
  '..yYYY..........',
  '.yYYY...........',
  '.YYYYY..........',
  '.YYYY...........',
  '..YYYM.....W....',
  '..YYYMM..W.W....',
  '...YYYMM...W....',
  '....YYYYMM......',
  '......YYYY......',
  '................',
];

/**
 * Park 16x16: a round little tree, deep-green canopy with a leaf-green
 * shine on the upper left and a shaded lower-right, on a dark-brown
 * trunk with splayed roots.
 */
const ICON_TREE: SpriteGrid = [
  '................',
  '.....vvvvvv.....',
  '...vggvvvvvvv...',
  '..vggvvvvvvvvv..',
  '..vggvvvvvvvvv..',
  '..vvvvvvvvvvvV..',
  '..vvvvvvvvvvVV..',
  '...vvvvvvvvVV...',
  '....vvvvvvVV....',
  '.....vvvvvv.....',
  '.......tt.......',
  '.......tt.......',
  '.......te.......',
  '.......te.......',
  '......tttt......',
  '................',
];

/**
 * Adopt / home 16x16: a little house, red roof with a pale shine on the
 * left slope and a shadowed right, tan walls, a red door with a white
 * knob, standing on a soft ground shadow.
 */
const ICON_HOUSE: SpriteGrid = [
  '................',
  '.......FF.......',
  '......FFFF......',
  '.....XFFFFF.....',
  '....XXFFFFFF....',
  '...XXFFFFFFFZ...',
  '..XXFFFFFFFFZZ..',
  '...LLLLLLLLSS...',
  '...LLLLLLLLSS...',
  '...LLLFFFFLSS...',
  '...LLLFFFWLSS...',
  '...LLLFFFFLSS...',
  '...LLLFFFFLSS...',
  '...LLLFFFFLSS...',
  '..SSSSSSSSSSSS..',
  '................',
];

/**
 * Save 16x16: a floppy disk, blue body with a pale left edge and a shaded
 * right, the notched top-right corner, a dark shutter up top and a white
 * label with two lines of writing.
 */
const ICON_SAVE: SpriteGrid = [
  '................',
  '.uuuEEEEEEEu....',
  '.uuuEEEEEEuuu...',
  '.uuuEEEEEEuuuuu.',
  '.UuuuuuuuuuuuuJ.',
  '.UuuuuuuuuuuuuJ.',
  '.UuuuuuuuuuuuuJ.',
  '.UuuuuuuuuuuuuJ.',
  '.UuuWWWWWWWWuuJ.',
  '.UuuWWWWWWWWuuJ.',
  '.UuuWSSSSSSWuuJ.',
  '.UuuWWWWWWWWuuJ.',
  '.UuuWSSSSSSWuuJ.',
  '.UuuWWWWWWWWuuJ.',
  '.UuuuuuuuuuuuuJ.',
  '................',
];

/**
 * New game 16x16: a sheet of adoption papers. White page with the sun-lit
 * left edge, a shaded right edge and a deep-shade bottom, three cartoon
 * lines of writing and a little rose heart stamp, so it reads as the paper
 * that started it all.
 */
const ICON_PAPER: SpriteGrid = [
  '................',
  '................',
  '...WWWWWWWWWW...',
  '...WeeeeeeWWz...',
  '...WWWWWWWWWz...',
  '...WeeeeWWWWz...',
  '...WWWWWWWWWz...',
  '...WeeeeeWWWz...',
  '...WWWWWWWWWz...',
  '...WWWWPPWWWz...',
  '...WWWWWPCWWz...',
  '...WWWWWWWWWz...',
  '...zzzzzzzzzz...',
  '................',
  '................',
  '................',
];

/**
 * Decorate 16x16: an artist's palette, warm tan with a pale shine on the
 * left and a shaded right, four paint blobs and a thumb hole.
 */
const ICON_PALETTE: SpriteGrid = [
  '................',
  '................',
  '...nnnnnnnnnn...',
  '..nnnnnnnnnnnn..',
  '.nnnFFnuunggnn..',
  '.nnnFFnuunggnn..',
  '.nnnnnnnnnnnnnn.',
  '.nhnnnnnnnnnnnn.',
  '.nhnnnnnnnnnnSS.',
  '.nhnnn....nnnSS.',
  '.nhnnn....nnSS..',
  '.nnnnn....nnSS..',
  '..nnnnnnnnnSS...',
  '...nnnnnnnSS....',
  '................',
  '................',
];

/**
 * Play 16x16: a dog bone, warm tan with a bright specular top edge and a
 * shaded underside, so it reads on the cream buttons.
 */
const ICON_BONE: SpriteGrid = [
  '................',
  '................',
  '................',
  '................',
  '................',
  '.BBB........BBB.',
  '.BBBBBBBBBBBBBB.',
  '...DDDDDDDDDD...',
  '...DDDDDDDDDD...',
  '.DDDDDDDDDDDDDD.',
  '.ttt........ttt.',
  '................',
  '................',
  '................',
  '................',
  '................',
];

/**
 * Pull toy 16x12: a cosy wooden duck-on-wheels for the indoor play. Honey
 * body with a sun-lit back and deep-gold belly shade, two dark wheels, a
 * rose bow at the neck.
 */
const PULL_TOY: SpriteGrid = [
  '................',
  '..........yyyy..',
  '.........yyEyy..',
  '.........yMMyy..',
  '....RyyyyyYYYy..',
  '..yyyRRYYYYYYy..',
  '.yyYYYYYYYYYYy..',
  '.yYYYYYYYYYMM...',
  '..yYYYYYYYMM....',
  '...e......e.....',
  '..eee....eee....',
  '..eEe....eEe....',
];

/**
 * Treat 16x16: a golden bone biscuit, pale shine along the top knobs,
 * deep-gold shade under the bar and two dark-brown chips, so it reads as
 * a bakery treat rather than the plain bone icon.
 */
const ICON_TREAT: SpriteGrid = [
  '................',
  '................',
  '................',
  '................',
  '................',
  '.yyy........yyy.',
  '.yYYYYYYYYYYYYy.',
  '...YYYYYYYYYY...',
  '...YYeYYYYeYY...',
  '..YYYYYYYYYYYM..',
  '.MMM........MMM.',
  '................',
  '................',
  '................',
  '................',
  '................',
];

/**
 * Sound on 16x16: a little near-black speaker with a warm highlight on its
 * box, sending out two pale-blue sound-wave arcs.
 */
const ICON_SOUND_ON: SpriteGrid = [
  '................',
  '................',
  '................',
  '.......EE.......',
  '......EEE.......',
  '.....EEEE...u...',
  '..jEEEEEE.u..u..',
  '..jEEEEEE..u.u..',
  '..jEEEEEE..u.u..',
  '..jEEEEEE.u..u..',
  '.....EEEE...u...',
  '......EEE.......',
  '.......EE.......',
  '................',
  '................',
  '................',
];

/** Sound off: the same speaker, waves crossed out with a red X. */
const ICON_SOUND_OFF: SpriteGrid = [
  '................',
  '................',
  '................',
  '.......EE.......',
  '......EEE.......',
  '.....EEEE..F..F.',
  '..jEEEEEE.F.F...',
  '..jEEEEEE...F...',
  '..jEEEEEE...F...',
  '..jEEEEEE.F.F...',
  '.....EEEE..F..F.',
  '......EEE.......',
  '.......EE.......',
  '................',
  '................',
  '................',
];

/**
 * Four-point sparkle 16x16: clean, happy, freshly washed. Sunny-gold arms
 * with a white core, a deep-gold shadow under the lower-right arm, plus a
 * couple of stray glints.
 */
const ICON_SPARKLE: SpriteGrid = [
  '................',
  '.......yy.......',
  '..y....yy.......',
  '......yyyy......',
  '......yyyy......',
  '.....yyWWyy.....',
  '....yyWWWWyy....',
  '.yyWWWWWWWWWWyy.',
  '.yyWWWWWWWWWWyy.',
  '....yyWWWWMM....',
  '.....yyWWMM.....',
  '......yyyy......',
  '......yyyy..W...',
  '.......yy.......',
  '.......yy.......',
  '................',
];

/**
 * A tiny fly 10x8: the dirt reminder. White wings up, kibble-brown body
 * with a dark-brown underside.
 */
const ICON_FLY: SpriteGrid = [
  '.W......W.',
  '.WW....WW.',
  '...KKKK...',
  '..KKKKKK..',
  '..KKeeKK..',
  '...eeee...',
  '..........',
  '..........',
];

/**
 * Dust puff 12x8: kicked up by trotting paws. Cream-tinged at the call
 * site, with a slightly deeper belly so the puff keeps its volume.
 */
const ICON_PUFF: SpriteGrid = [
  '...WW.WW....',
  '..WWWWWWWW..',
  '.WWWWWWWWWW.',
  'WWWWWWWWWWWW',
  'WWWWWWWWWWWW',
  '.WWmmmmmmWW.',
  '..mmmmmmmm..',
  '............',
];

/**
 * Wardrobe 16x16: a rose t-shirt, the hover hint over the chest of
 * drawers — pale shine on the left, shaded right and hem, tiny collar.
 */
const ICON_SHIRT: SpriteGrid = [
  '................',
  '....rrrQQrrr....',
  '..rrrrrrrrrrrr..',
  '.rrrrrrrrrrrrrr.',
  '.rrQQrrrrrrrrQQ.',
  '....PrrrrrrQ....',
  '....PrrrrrrQ....',
  '....PrrrrrrQ....',
  '....PrrrrrrQ....',
  '....PrrrrrrQ....',
  '....PrrrrrrQ....',
  '....PrrrrrQQ....',
  '....QQQQQQQQ....',
  '................',
  '................',
  '................',
];

/**
 * Fluffy miniature dachshund, front sitting view, 34x23.
 * Big-head chibi proportions (like the reference): head ~55% of height,
 * huge floppy dark ears, big 3x3 sparkle eyes, wide cream cheeks,
 * small stocky body with a round chest patch and two front paws.
 * Multi-tone fur (B base, S shade, H highlight), blush (P), tongue (T).
 */
// Rows are built with repeat() so widths are computed, not typed. Every row = 34.
const DACH_IDLE: SpriteGrid = [
  // --- head: rounded dome, highlight tuft on top ---
  '.'.repeat(14) + 'HHHHHH' + '.'.repeat(14),
  '.'.repeat(12) + 'H' + 'B'.repeat(8) + 'H' + '.'.repeat(12),
  '.'.repeat(10) + 'H' + 'B'.repeat(12) + 'H' + '.'.repeat(10),
  // ears sprout at the top sides, 5 wide, hanging down past the cheeks
  '.'.repeat(3) +
    'DDDDD' +
    'H' +
    'B'.repeat(16) +
    'H' +
    'DDDDD' +
    '.'.repeat(3),
  '.'.repeat(3) + 'DDDDD' + 'B'.repeat(18) + 'DDDDD' + '.'.repeat(3),
  '.'.repeat(3) + 'DDDDD' + 'B'.repeat(18) + 'DDDDD' + '.'.repeat(3),
  // eyes: big 3x3, white sparkle top-left of each, set close together
  '.'.repeat(3) +
    'DDDDD' +
    'BB' +
    'WEE' +
    'B'.repeat(8) +
    'WEE' +
    'BB' +
    'DDDDD' +
    '.'.repeat(3),
  '.'.repeat(3) +
    'DDDDD' +
    'BB' +
    'EEE' +
    'B'.repeat(8) +
    'EEE' +
    'BB' +
    'DDDDD' +
    '.'.repeat(3),
  '.'.repeat(3) +
    'DDDDD' +
    'BB' +
    'EEE' +
    'B'.repeat(8) +
    'EEE' +
    'BB' +
    'DDDDD' +
    '.'.repeat(3),
  // narrower muzzle (12 wide) + blush at the cheek edges
  '.'.repeat(3) +
    'DDDDD' +
    'BBP' +
    'm'.repeat(12) +
    'PBB' +
    'DDDDD' +
    '.'.repeat(3),
  // chunky nose
  '.'.repeat(3) +
    'DDDDD' +
    'BBB' +
    'm'.repeat(4) +
    'NNNN' +
    'm'.repeat(4) +
    'BBB' +
    'DDDDD' +
    '.'.repeat(3),
  // tiny tongue + tapered ear tips
  '.'.repeat(4) +
    'DDD' +
    '.' +
    'BBB' +
    'm'.repeat(5) +
    'TT' +
    'm'.repeat(5) +
    'BBB' +
    '.' +
    'DDD' +
    '.'.repeat(4),
  // cream chin extends the snout so it reads longer
  '.'.repeat(8) +
    'S' +
    'B'.repeat(4) +
    'm'.repeat(8) +
    'B'.repeat(4) +
    'S' +
    '.'.repeat(8),
  // jaw
  '.'.repeat(8) + 'S' + 'B'.repeat(16) + 'S' + '.'.repeat(8),
  // --- body: slim and straight-sided, small tail tuft on the right ---
  '.'.repeat(9) + 'B'.repeat(16) + 'HH' + '.'.repeat(7),
  '.'.repeat(9) +
    'S' +
    'B'.repeat(5) +
    'm'.repeat(4) +
    'B'.repeat(5) +
    'S' +
    'HH' +
    '.'.repeat(7),
  '.'.repeat(9) +
    'S' +
    'B'.repeat(4) +
    'm'.repeat(6) +
    'B'.repeat(4) +
    'S' +
    'H' +
    '.'.repeat(8),
  '.'.repeat(8) +
    'S' +
    'B'.repeat(5) +
    'm'.repeat(6) +
    'B'.repeat(5) +
    'S' +
    '.'.repeat(8),
  '.'.repeat(7) +
    'S' +
    'B'.repeat(7) +
    'm'.repeat(4) +
    'B'.repeat(7) +
    'S' +
    '.'.repeat(7),
  '.'.repeat(7) + 'S' + 'B'.repeat(18) + 'S' + '.'.repeat(7),
  // two front paws with toe separations
  '.'.repeat(7) +
    'S' +
    'B'.repeat(3) +
    'mmmmm' +
    'B'.repeat(2) +
    'mmmmm' +
    'B'.repeat(3) +
    'S' +
    '.'.repeat(7),
  '.'.repeat(7) +
    'S' +
    'B'.repeat(3) +
    'mmSmm' +
    'B'.repeat(2) +
    'mmSmm' +
    'B'.repeat(3) +
    'S' +
    '.'.repeat(7),
  '.'.repeat(7) +
    'S' +
    'B'.repeat(3) +
    'mmSmm' +
    'B'.repeat(2) +
    'mmSmm' +
    'B'.repeat(3) +
    'S' +
    '.'.repeat(7),
];

/**
 * Same dachshund, eyes contentedly closed and tongue put away —
 * used for naps and big cuddles. Identical dimensions to DACH_IDLE.
 */
const DACH_SLEEP: SpriteGrid = DACH_IDLE.map((row, i) => {
  if (i === 6) {
    // sparkle-eye row → blank fur (lids down)
    return (
      '.'.repeat(3) +
      'DDDDD' +
      'BB' +
      'BBB' +
      'B'.repeat(8) +
      'BBB' +
      'BB' +
      'DDDDD' +
      '.'.repeat(3)
    );
  }
  if (i === 7) {
    // single serene closed-eye line
    return (
      '.'.repeat(3) +
      'DDDDD' +
      'BB' +
      'EEE' +
      'B'.repeat(8) +
      'EEE' +
      'BB' +
      'DDDDD' +
      '.'.repeat(3)
    );
  }
  if (i === 8) {
    return (
      '.'.repeat(3) +
      'DDDDD' +
      'BB' +
      'BBB' +
      'B'.repeat(8) +
      'BBB' +
      'BB' +
      'DDDDD' +
      '.'.repeat(3)
    );
  }
  if (i === 11) {
    // tongue rests
    return (
      '.'.repeat(4) +
      'DDD' +
      '.' +
      'BBB' +
      'm'.repeat(5) +
      'mm' +
      'm'.repeat(5) +
      'BBB' +
      '.' +
      'DDD' +
      '.'.repeat(4)
    );
  }
  return row;
});

/**
 * Fluffy cockapoo, same pose, 26x22: curly tufted silhouette (alternating
 * B/H curls), speckled coat, big pom-pom tail.
 */
const COCKAPOO_IDLE: SpriteGrid = [
  '.........H.H.H............',
  '........HBBHHHBBH.........',
  '.......HBBHBBBHBBH........',
  '......HBBHHBBBHBBH........',
  '....DDBHBBBHBBBBBBHBDD....',
  '....DDBBBHBBBBHBHBBBDD....',
  '....DDBBBBHHBBBBBBBHDD....',
  '....DDBBBWEBBBWEBBBBDD....',
  '....DDBBBEEBBBEEBBBBDD....',
  '....DDBBPBmmmmmmBPBBDD....',
  '....DDBBPBmmNNmmBPBBDD....',
  '....DDBBPBmmTTmmBPBBDD....',
  '....DDBBSSmmTTmmSSBBDD....',
  '.......BBBSSSSSSBBBHHH....',
  '.......BBHSSSSSSBBBHHHHB..',
  '.......BBBHmmmmmmBBBHHHHB.',
  '.......BBBmmmmmmmBB.BHHB..',
  '.......BBBmmmmmmSSB.......',
  '.......BBBmmmmmmSSB.......',
  '.......BBSSSSSSSSB........',
  '.......BBmmmBBmmmB........',
  '.......BBmmmBBmmmB........',
];

/**
 * Coat colors pickable at adoption. Multi-tone: B base, S shade, H highlight,
 * D ears/patch, m cream markings, O soft outline tint.
 */
export const COATS: Record<
  string,
  { B: string; S: string; H: string; D: string; m: string; O: string }
> = {
  golden: {
    B: '#e8a35c',
    S: '#c9853f',
    H: '#f6c88a',
    D: '#a96a32',
    m: '#f9e7c8',
    O: '#6b4632',
  },
  cream: {
    B: '#f3e3c9',
    S: '#d9bd97',
    H: '#fdf6e8',
    D: '#cfa87e',
    m: '#ffffff',
    O: '#8a7050',
  },
  choco: {
    B: '#96603c',
    S: '#74482a',
    H: '#b07a50',
    D: '#6b4226',
    m: '#e8d8c0',
    O: '#4a2c1a',
  },
  shadow: {
    B: '#6a5a4e',
    S: '#4a3d34',
    H: '#8a7a6a',
    D: '#3a2f28',
    m: '#d8cfc4',
    O: '#2e2620',
  },
  berry: {
    B: '#f0b7c4',
    S: '#d78ba0',
    H: '#fbd8e0',
    D: '#c77b90',
    m: '#fff0f4',
    O: '#8a4a5a',
  },
};

/**
 * Downtown storefront facade, 60x84, drawn once and recoloured per shop
 * (the house-presets trick): cream parapet cap, a sign panel for the shop's
 * name, a glazed display window with a mullion and glass shine, a panelled
 * door with a brass knob, and a plinth with a step. The awning is a separate
 * sprite so each shop can stripe it in its own colours.
 */
const TOWN_SHOP: SpriteGrid = [
  'mmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmm',
  'wwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwww',
  'dddddddddddddddddddddddddddddddddddddddddddddddddddddddddddd',
  'wwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwww',
  'wwwwwddddddddddddddddddddddddddddddddddddddddddddddddddwwwww',
  'wwwwwdmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmdwwwww',
  'wwwwwdmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmdwwwww',
  'wwwwwdmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmdwwwww',
  'wwwwwdmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmdwwwww',
  'wwwwwdmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmdwwwww',
  'wwwwwdmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmdwwwww',
  'wwwwwdmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmdwwwww',
  'wwwwwdmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmdwwwww',
  'wwwwwddddddddddddddddddddddddddddddddddddddddddddddddddwwwww',
  'wwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwww',
  'wwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwww',
  'wwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwww',
  'wwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwww',
  'wwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwww',
  'wwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwww',
  'wwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwww',
  'wwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwww',
  'wwwwoooooooooooooooooooooooooooooooooowwwwooooooooooooooowww',
  'wwwwoooooooooooooooooooooooooooooooooowwwwookkkkkkkkkkkoowww',
  'wwwwookkkkkkkkkkkkkkjjkkkkkkkkkkkkkkoowwwwookkkkkkkkkkkoowww',
  'wwwwookkkkkkkkkkkkkkjjkkkkkkkkkkkkkkoowwwwookkkkkkkkkkkoowww',
  'wwwwookkkkkkkkkkkkkkjjkkkkkkkkkkkkkkoowwwwookkkkkkkkkkkoowww',
  'wwwwookkkkkkkkkkkkkkjjkkkkkkkkkkkkkkoowwwwookkkkkkkkkkkoowww',
  'wwwwookkkkkkkkkkkkkkjjkkkkkkkkkkkkkkoowwwwookkkWkkkkkkkoowww',
  'wwwwookkkkkkkkkkkkkkjjkkkkkkkkkkkkkkoowwwwookkkkWkkkkkkoowww',
  'wwwwookkkkkkWkkkkkkkjjkkkkkkkkkkkkkkoowwwwookkkkkWkkkkkoowww',
  'wwwwookkkkkkkWkkkkkkjjkkkkkkkkkkkkkkoowwwwookkkkkkkkkkkoowww',
  'wwwwookkkkkkkkWkkkkkjjkkkkkkkkkkkkkkoowwwwookkkkkkkkkkkoowww',
  'wwwwookkkkkkkkkkkkkkjjkkkkkkkkkkkkkkoowwwwookkkkkkkkkkkoowww',
  'wwwwookkkkkkkkkkkkkkjjkkkkWkkkkkkkkkoowwwwookkkkkkkkkkkoowww',
  'wwwwookkkkkkkkkkkkkkjjkkkkkWkkkkkkkkoowwwwookkkkkkkkkkkoowww',
  'wwwwookkkkkkkkkkkkkkjjkkkkkkWkkkkkkkoowwwwookkkkkkkkkkkoowww',
  'wwwwookkkkkkkkkkkkkkjjkkkkkkkkkkkkkkoowwwwookkkkkkkkkkkoowww',
  'wwwwookkkkkkkkkkkkkkjjkkkkkkkkkkkkkkoowwwwookkkkkkkkkkkoowww',
  'wwwwookkkkkkkkkkkkkkjjkkkkkkkkkkkkkkoowwwwookkkkkkkkkkkoowww',
  'wwwwookkkkkkkkkkkkkkjjkkkkkkkkkkkkkkoowwwwookkkkkkkkkkkoowww',
  'wwwwookkkkkkkkkkkkkkjjkkkkkkkkkkkkkkoowwwwookkkkkkkkkkkoowww',
  'wwwwookkkkkkkkkkkkkkjjkkkkkkkkkkkkkkoowwwwookkkkkkkkkkkoowww',
  'wwwwookkkkkkkkkkkkkkjjkkkkkkkkkkkkkkoowwwwooooooooooooooowww',
  'wwwwookkkkkkkkkkkkkkjjkkkkkkkkkkkkkkoowwwwoowwwwwwwwwwwoowww',
  'wwwwookkkkkkkkkkkkkkjjkkkkkkkkkkkkkkoowwwwoowwwwwwwwwwwoowww',
  'wwwwookkkkkkkkkkkkkkjjkkkkkkkkkkkkkkoowwwwoowwwwwwwwwwwoowww',
  'wwwwookkkkkkkkkkkkkkjjkkkkkkkkkkkkkkoowwwwoommdddddddmmoowww',
  'wwwwookkkkkkkkkkkkkkjjkkkkkkkkkkkkkkoowwwwoommdwwwwwdmmoowww',
  'wwwwookkkkkkkkkkkkkkjjkkkkkkkkkkkkkkoowwwwoommdwwwwwdmmoowww',
  'wwwwookkkkkkkkkkkkkkjjkkkkkkkkkkkkkkoowwwwoommdwwwwwdmmoowww',
  'wwwwookkkkkkkkkkkkkkjjkkkkkkkkkkkkkkoowwwwoommdwwwwwdmmoowww',
  'wwwwookkkkkkkkkkkkkkjjkkkkkkkkkkkkkkoowwwwoomydwwwwwdmmoowww',
  'wwwwookkkkkkkkkkkkkkjjkkkkkkkkkkkkkkoowwwwoomMdwwwwwdmmoowww',
  'wwwwookkkkkkkkkkkkkkjjkkkkkkkkkkkkkkoowwwwoommdwwwwwdmmoowww',
  'wwwwookkkkkkkkkkkkkkjjkkkkkkkkkkkkkkoowwwwoommdwwwwwdmmoowww',
  'wwwwookkkkkkkkkkkkkkjjkkkkkkkkkkkkkkoowwwwoommdwwwwwdmmoowww',
  'wwwwookkkkkkkkkkkkkkjjkkkkkkkkkkkkkkoowwwwoommdwwwwwdmmoowww',
  'wwwwookkkkkkkkkkkkkkjjkkkkkkkkkkkkkkoowwwwoommdwwwwwdmmoowww',
  'wwwwookkkkkkkkkkkkkkjjkkkkkkkkkkkkkkoowwwwoommdwwwwwdmmoowww',
  'wwwwookkkkkkkkkkkkkkjjkkkkkkkkkkkkkkoowwwwoommdwwwwwdmmoowww',
  'wwwwookkkkkkkkkkkkkkjjkkkkkkkkkkkkkkoowwwwoommdwwwwwdmmoowww',
  'wwwwookkkkkkkkkkkkkkjjkkkkkkkkkkkkkkoowwwwoommdwwwwwdmmoowww',
  'wwwwoooooooooooooooooooooooooooooooooowwwwookkkkkkkkkkkoowww',
  'wwwoooooooooooooooooooooooooooooooooooowwwookkkkkkkkkkkoowww',
  'wwwjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjwwwookkkkkkkkkkkoowww',
  'wwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwoommdwwwwwdmmoowww',
  'wwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwoommdwwwwwdmmoowww',
  'wwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwoommdwwwwwdmmoowww',
  'wwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwoommdwwwwwdmmoowww',
  'wwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwoommdwwwwwdmmoowww',
  'wwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwoommdwwwwwdmmoowww',
  'wwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwoommdddddddmmoowww',
  'wwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwoowwwwwwwwwwwoowww',
  'wwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwoowwwwwwwwwwwoowww',
  'wwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwoowwwwwwwwwwwoowww',
  'wwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwooooooooooooooowww',
  'wwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwooooooooooooooowww',
  'dddddddddddddddddddddddddddddddddddddddddmmmmmmmmmmmmmmmmmdd',
  'dddddddddddddddddddddddddddddddddddddddddmmmmmmmmmmmmmmmmmdd',
  'dddddddddddddddddddddddddddddddddddddddddzzzzzzzzzzzzzzzzzdd',
  'dddddddddddddddddddddddddddddddddddddddddddddddddddddddddddd',
  'dddddddddddddddddddddddddddddddddddddddddddddddddddddddddddd',
  'jjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjj',
];

/**
 * Scalloped shop awning, 60x14: shadow line where it meets the wall, five-
 * pixel stripes (mid colour per shop, white between), a shade under the
 * canvas, and scalloped tabs with one-pixel tips along the hem.
 */
const TOWN_AWNING: SpriteGrid = [
  'xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx',
  'FFFFFWWWWWFFFFFWWWWWFFFFFWWWWWFFFFFWWWWWFFFFFWWWWWFFFFFWWWWW',
  'FFFFFWWWWWFFFFFWWWWWFFFFFWWWWWFFFFFWWWWWFFFFFWWWWWFFFFFWWWWW',
  'FFFFFWWWWWFFFFFWWWWWFFFFFWWWWWFFFFFWWWWWFFFFFWWWWWFFFFFWWWWW',
  'FFFFFWWWWWFFFFFWWWWWFFFFFWWWWWFFFFFWWWWWFFFFFWWWWWFFFFFWWWWW',
  'FFFFFWWWWWFFFFFWWWWWFFFFFWWWWWFFFFFWWWWWFFFFFWWWWWFFFFFWWWWW',
  'FFFFFWWWWWFFFFFWWWWWFFFFFWWWWWFFFFFWWWWWFFFFFWWWWWFFFFFWWWWW',
  'FFFFFWWWWWFFFFFWWWWWFFFFFWWWWWFFFFFWWWWWFFFFFWWWWWFFFFFWWWWW',
  'FFFFFWWWWWFFFFFWWWWWFFFFFWWWWWFFFFFWWWWWFFFFFWWWWWFFFFFWWWWW',
  'FFFFFWWWWWFFFFFWWWWWFFFFFWWWWWFFFFFWWWWWFFFFFWWWWWFFFFFWWWWW',
  'xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx',
  'FFFFFWWWWWFFFFFWWWWWFFFFFWWWWWFFFFFWWWWWFFFFFWWWWWFFFFFWWWWW',
  '.FFF..WWW..FFF..WWW..FFF..WWW..FFF..WWW..FFF..WWW..FFF..WWW.',
  '..F....W....F....W....F....W....F....W....F....W....F....W..',
];

/**
 * The shop's display window, 116x44: the facade's big window lifted off the
 * wall and widened up close, so it takes up most of the interior wall the
 * way the facade's own takes most of its wall. Two panes of sky-blue glass divided by a
 * wood mullion, a diagonal shine on each, and the sill flaring out beneath.
 * The outer columns are transparent, so the recoloured wall shows through.
 */
const TOWN_WINDOW: SpriteGrid = [
  '.oooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooo.',
  '.oooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooo.',
  '.ookkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkjjkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkoo.',
  '.ookkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkjjkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkoo.',
  '.ookkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkjjkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkoo.',
  '.ookkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkjjkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkoo.',
  '.ookkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkjjkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkoo.',
  '.ookkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkjjkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkoo.',
  '.ookkkkkWkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkjjkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkoo.',
  '.ookkkkkkWkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkjjkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkoo.',
  '.ookkkkkkkWkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkjjkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkoo.',
  '.ookkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkjjkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkoo.',
  '.ookkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkjjkkkkkWkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkoo.',
  '.ookkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkjjkkkkkkWkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkoo.',
  '.ookkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkjjkkkkkkkWkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkoo.',
  '.ookkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkjjkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkoo.',
  '.ookkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkjjkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkoo.',
  '.ookkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkjjkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkoo.',
  '.ookkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkjjkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkoo.',
  '.ookkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkjjkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkoo.',
  '.ookkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkjjkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkoo.',
  '.ookkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkjjkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkoo.',
  '.ookkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkjjkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkoo.',
  '.ookkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkjjkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkoo.',
  '.ookkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkjjkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkoo.',
  '.ookkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkjjkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkoo.',
  '.ookkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkjjkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkoo.',
  '.ookkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkjjkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkoo.',
  '.ookkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkjjkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkoo.',
  '.ookkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkjjkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkoo.',
  '.ookkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkjjkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkoo.',
  '.ookkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkjjkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkoo.',
  '.ookkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkjjkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkoo.',
  '.ookkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkjjkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkoo.',
  '.ookkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkjjkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkoo.',
  '.ookkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkjjkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkoo.',
  '.ookkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkjjkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkoo.',
  '.ookkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkjjkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkoo.',
  '.ookkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkjjkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkoo.',
  '.ookkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkjjkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkoo.',
  '.ookkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkjjkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkoo.',
  '.ookkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkjjkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkoo.',
  '.oooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooo.',
  'jjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjj',
];

/**
 * The shop's front door, 15x56: the facade's own door lifted off the wall
 * for the interior scene. A tall top of sky glass with a diagonal shine,
 * a crossbar, a cream inset band, the panelled body with its brass knob on
 * the left, a second glass band, and the frame in the facade o tone. The
 * wall-coloured insets recolour with each shop, exactly as the facade does.
 */
const TOWN_SHOP_DOOR: SpriteGrid = [
  'ooooooooooooooo',
  'ookkkkkkkkkkkoo',
  'ookkkkkkkkkkkoo',
  'ookkkkkkkkkkkoo',
  'ookkkkkkkkkkkoo',
  'ookkkkkkkkkkkoo',
  'ookkkWkkkkkkkoo',
  'ookkkkWkkkkkkoo',
  'ookkkkkWkkkkkoo',
  'ookkkkkkkkkkkoo',
  'ookkkkkkkkkkkoo',
  'ookkkkkkkkkkkoo',
  'ookkkkkkkkkkkoo',
  'ookkkkkkkkkkkoo',
  'ookkkkkkkkkkkoo',
  'ookkkkkkkkkkkoo',
  'ookkkkkkkkkkkoo',
  'ookkkkkkkkkkkoo',
  'ookkkkkkkkkkkoo',
  'ookkkkkkkkkkkoo',
  'ookkkkkkkkkkkoo',
  'ooooooooooooooo',
  'oowwwwwwwwwwwoo',
  'oowwwwwwwwwwwoo',
  'oowwwwwwwwwwwoo',
  'oommdddddddmmoo',
  'oommdwwwwwdmmoo',
  'oommdwwwwwdmmoo',
  'oommdwwwwwdmmoo',
  'oommdwwwwwdmmoo',
  'oomydwwwwwdmmoo',
  'oomMdwwwwwdmmoo',
  'oommdwwwwwdmmoo',
  'oommdwwwwwdmmoo',
  'oommdwwwwwdmmoo',
  'oommdwwwwwdmmoo',
  'oommdwwwwwdmmoo',
  'oommdwwwwwdmmoo',
  'oommdwwwwwdmmoo',
  'oommdwwwwwdmmoo',
  'oommdwwwwwdmmoo',
  'ookkkkkkkkkkkoo',
  'ookkkkkkkkkkkoo',
  'ookkkkkkkkkkkoo',
  'oommdwwwwwdmmoo',
  'oommdwwwwwdmmoo',
  'oommdwwwwwdmmoo',
  'oommdwwwwwdmmoo',
  'oommdwwwwwdmmoo',
  'oommdwwwwwdmmoo',
  'oommdddddddmmoo',
  'oowwwwwwwwwwwoo',
  'oowwwwwwwwwwwoo',
  'oowwwwwwwwwwwoo',
  'ooooooooooooooo',
  'ooooooooooooooo',
];

/**
 * The same door, just ajar 15x56: the panel swings towards its hinges on
 * the right, so it compresses and a dark edge (the door's own thickness)
 * opens up on the knob side. The transom above stays exactly as the closed
 * door draws it. Through the gap, a sliver of the shop interior: the
 * shop's own walls (w, which recolours with each shop) over floor tiles
 * (g and G, recoloured to the floor in town.ts). Same frame, same
 * threshold, the same language as the home door.
 */
const TOWN_SHOP_DOOR_OPEN: SpriteGrid = [
  'ooooooooooooooo',
  'ookkkkkkkkkkkoo',
  'ookkkkkkkkkkkoo',
  'ookkkkkkkkkkkoo',
  'ookkkkkkkkkkkoo',
  'ookkkkkkkkkkkoo',
  'ookkkWkkkkkkkoo',
  'ookkkkWkkkkkkoo',
  'ookkkkkWkkkkkoo',
  'ookkkkkkkkkkkoo',
  'ookkkkkkkkkkkoo',
  'ookkkkkkkkkkkoo',
  'ookkkkkkkkkkkoo',
  'ookkkkkkkkkkkoo',
  'ookkkkkkkkkkkoo',
  'ookkkkkkkkkkkoo',
  'ookkkkkkkkkkkoo',
  'ookkkkkkkkkkkoo',
  'ookkkkkkkkkkkoo',
  'ookkkkkkkkkkkoo',
  'ookkkkkkkkkkkoo',
  'ooooooooooooooo',
  'oowwewwwwwwwwoo',
  'oowwewwwwwwwwoo',
  'oowwewwwwwwwwoo',
  'oowweddddddmmoo',
  'oowwewwwwwdmmoo',
  'oowwewwwwwdmmoo',
  'ooggewwwwwdmmoo',
  'ooggewwwwwdmmoo',
  'ooggeywwwwdmmoo',
  'ooggeMwwwwdmmoo',
  'ooggewwwwwdmmoo',
  'ooggewwwwwdmmoo',
  'ooggewwwwwdmmoo',
  'ooggewwwwwdmmoo',
  'ooggewwwwwdmmoo',
  'ooggewwwwwdmmoo',
  'ooggewwwwwdmmoo',
  'ooggewwwwwdmmoo',
  'ooggewwwwwdmmoo',
  'ooggekkkkkkkkoo',
  'ooggekkkkkkkkoo',
  'ooggekkkkkkkkoo',
  'ooggewwwwwdmmoo',
  'ooggewwwwwdmmoo',
  'ooggewwwwwdmmoo',
  'ooggewwwwwdmmoo',
  'ooggewwwwwdmmoo',
  'ooggewwwwwdmmoo',
  'ooggeddddddmmoo',
  'ooggewwwwwwwwoo',
  'ooggewwwwwwwwoo',
  'oogGewwwwwwwwoo',
  'ooooooooooooooo',
  'ooooooooooooooo',
];

/**
 * The shop door from the inside, the big version 20x52: the street door's
 * cream and wood language at the house door's width, so the dog fits
 * through it. A tall transom of glass on top, as the street door wears,
 * then the panelled body:
 * cream walls, wall-coloured insets that recolour with each shop, a
 * three-pixel glass band, and the brass knob on the left. The frame and
 * threshold match the street door.
 */
const TOWN_SHOP_DOOR_BIG: SpriteGrid = [
  'oooooooooooooooooooo',
  'ookkkkkkkkkkkkkkkkoo',
  'ookkkkkkkkkkkkkkkkoo',
  'ookkkkkkkkkkkkkkkkoo',
  'ookkkkkkkkkkkkkkkkoo',
  'ookkkkkkkkkkkkkkkkoo',
  'ookkkWkkkkkkkkkkkkoo',
  'ookkkkWkkkkkkkkkkkoo',
  'ookkkkkWkkkkkkkkkkoo',
  'ookkkkkkkWkkkkkkkkoo',
  'ookkkkkkkkkkkkkkkkoo',
  'ookkkkkkkkkkkkkkkkoo',
  'ookkkkkkkkkkkkkkkkoo',
  'ookkkkkkkkkkkkkkkkoo',
  'ookkkkkkkkkkkkkkkkoo',
  'ookkkkkkkkkkkkkkkkoo',
  'ookkkkkkkkkkkkkkkkoo',
  'oooooooooooooooooooo',
  'oowwwwwwwwwwwwwwwwoo',
  'oowwwwwwwwwwwwwwwwoo',
  'oowwwwwwwwwwwwwwwwoo',
  'oommddddddddddddmmoo',
  'oommdwwwwwwwwwwdmmoo',
  'oommdwwwwwwwwwwdmmoo',
  'oommdwwwwwwwwwwdmmoo',
  'oommdwwwwwwwwwwdmmoo',
  'oomydwwwwwwwwwwdmmoo',
  'oomMdwwwwwwwwwwdmmoo',
  'oommdwwwwwwwwwwdmmoo',
  'oommdwwwwwwwwwwdmmoo',
  'oommdwwwwwwwwwwdmmoo',
  'oommdwwwwwwwwwwdmmoo',
  'oommdwwwwwwwwwwdmmoo',
  'oommdwwwwwwwwwwdmmoo',
  'oommdwwwwwwwwwwdmmoo',
  'oommdwwwwwwwwwwdmmoo',
  'oommdwwwwwwwwwwdmmoo',
  'ookkkkkkkkkkkkkkkkoo',
  'ookkkkkkkkkkkkkkkkoo',
  'ookkkkkkkkkkkkkkkkoo',
  'oommdwwwwwwwwwwdmmoo',
  'oommdwwwwwwwwwwdmmoo',
  'oommdwwwwwwwwwwdmmoo',
  'oommdwwwwwwwwwwdmmoo',
  'oommdwwwwwwwwwwdmmoo',
  'oommdwwwwwwwwwwdmmoo',
  'oommddddddddddddmmoo',
  'oowwwwwwwwwwwwwwwwoo',
  'oowwwwwwwwwwwwwwwwoo',
  'oowwwwwwwwwwwwwwwwoo',
  'oooooooooooooooooooo',
  'oooooooooooooooooooo',
];

/**
 * The big door from the inside, just ajar 20x52: the panel swings towards
 * its hinges on the right and the transom stays put. Through the gap, the
 * high street beyond: sky over pavement (g and G recoloured to the path in
 * town.ts). The knob rides the leaf's compressed edge, the same language
 * as the street door's open version.
 */
const TOWN_SHOP_DOOR_BIG_OPEN: SpriteGrid = [
  'oooooooooooooooooooo',
  'ookkkkkkkkkkkkkkkkoo',
  'ookkkkkkkkkkkkkkkkoo',
  'ookkkkkkkkkkkkkkkkoo',
  'ookkkkkkkkkkkkkkkkoo',
  'ookkkkkkkkkkkkkkkkoo',
  'ookkkWkkkkkkkkkkkkoo',
  'ookkkkWkkkkkkkkkkkoo',
  'ookkkkkWkkkkkkkkkkoo',
  'ookkkkkkkWkkkkkkkkoo',
  'ookkkkkkkkkkkkkkkkoo',
  'ookkkkkkkkkkkkkkkkoo',
  'ookkkkkkkkkkkkkkkkoo',
  'ookkkkkkkkkkkkkkkkoo',
  'ookkkkkkkkkkkkkkkkoo',
  'ookkkkkkkkkkkkkkkkoo',
  'ookkkkkkkkkkkkkkkkoo',
  'oooooooooooooooooooo',
  'ookkewwwwwwwwwwwwwoo',
  'ookkewwwwwwwwwwwwwoo',
  'ookkewwwwwwwwwwwwwoo',
  'ookkedddddddddddmmoo',
  'ookkewwwwwwwwwwdmmoo',
  'ookkewwwwwwwwwwdmmoo',
  'ooggewwwwwwwwwwdmmoo',
  'ooggewwwwwwwwwwdmmoo',
  'ooggeywwwwwwwwwdmmoo',
  'ooggeMwwwwwwwwwdmmoo',
  'ooggewwwwwwwwwwdmmoo',
  'ooggewwwwwwwwwwdmmoo',
  'ooggewwwwwwwwwwdmmoo',
  'ooggewwwwwwwwwwdmmoo',
  'ooggewwwwwwwwwwdmmoo',
  'ooggewwwwwwwwwwdmmoo',
  'ooggewwwwwwwwwwdmmoo',
  'ooggewwwwwwwwwwdmmoo',
  'ooggewwwwwwwwwwdmmoo',
  'ooggekkkkkkkkkkkkkoo',
  'ooggekkkkkkkkkkkkkoo',
  'ooggekkkkkkkkkkkkkoo',
  'ooggewwwwwwwwwwdmmoo',
  'ooggewwwwwwwwwwdmmoo',
  'ooggewwwwwwwwwwdmmoo',
  'ooggewwwwwwwwwwdmmoo',
  'ooggewwwwwwwwwwdmmoo',
  'ooggewwwwwwwwwwdmmoo',
  'ooggedddddddddddmmoo',
  'ooggewwwwwwwwwwwwwoo',
  'ooggewwwwwwwwwwwwwoo',
  'oogGewwwwwwwwwwwwwoo',
  'oooooooooooooooooooo',
  'oooooooooooooooooooo',
];

/**
 * The shop's counter, 40x22: a warm wooden counter for the high-street
 * shops, drawn in the same furniture language as the chest. A cream slab
 * top with a sun-lit glint on the left and a shade creeping in from the
 * right, three panelled sections in the floor oak tones (lit edge, body,
 * deep shade), and two little feet. It waits on the right of the room for
 * shop stock, which the later v4 passes will pile onto it.
 */
const SHOP_COUNTER: SpriteGrid = [
  'oooooooooooooooooooooooooooooooooooooooo',
  'oWmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmo',
  'ommmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmzo',
  'ozzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzo',
  'ojjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjo',
  'ohLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLjo',
  'ohLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLjo',
  'ohLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLjo',
  'ohLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLjo',
  'ojjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjo',
  'ohLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLjo',
  'ohLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLjo',
  'ohLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLjo',
  'ohLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLjo',
  'ojjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjo',
  'ohLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLjo',
  'ohLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLjo',
  'ohLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLjo',
  'ohLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLjo',
  'ojjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjo',
  '.jj..................................jj.',
  '.jj..................................jj.',
];
/**
 * The shop counter that divides the room, 16x57: a long counter running from
 * the back wall towards the viewer, drawn in the furniture language as a lit
 * left rim, a cream slab top with a few grain speckles and a shaded right
 * rim. The far end is left plain so the window sill hides the join and the
 * counter tucks up under the window. The near end turns side-on: a slab edge
 * with a shade line, then a wood frame with cream cupboard panels and brass
 * knobs, so it reads in the same perspective as the room and stands out
 * from the floor. An old-school brass cash register sits on the slab near the
 * back, dome, number window, keys and drawer and all. It splits the floor
 * into the dog's side and the shopkeeper's side.
 */
const SHOP_COUNTER_LONG: SpriteGrid = [
  'hommmmmmmmmmmmoj',
  'hommmmmmmmmmmmoj',
  'hommmmmmmmmmmmoj',
  'hommmmmmmmmmmmoj',
  'hommmyYYYYymmmoj',
  'hommYyyyyyyYmmoj',
  'hommYyMMMMyYmmoj',
  'hommYYyyyyYYmmoj',
  'hommYmWmWmWYmmoj',
  'hommYmWmWmWYmmoj',
  'hommYYyyyyYYmmoj',
  'hommYeYYYYeYmmoj',
  'hommYyyyyyyYmmoj',
  'homMYYYYYYYYMmoj',
  'hommmmmmmmmmmmoj',
  'hommmmmmmmmmmmoj',
  'hommmmmmmmmmmmoj',
  'hommmmmmmmmmmmoj',
  'hommmmmmmmmmmmoj',
  'hommmmmmmmmmmmoj',
  'homzmmmmmmmmmzoj',
  'hommmmmmmmmmmmoj',
  'hommmmmmmmmmmmoj',
  'hommmmmmmmmmmmoj',
  'hommmmmmmmmmmmoj',
  'hommmmmmmmmmmmoj',
  'hommmmmmmmmmmmoj',
  'hommmmmmmmmmmmoj',
  'hommmmmmmmmmmmoj',
  'hommmmmmmmmmmmoj',
  'hozmmmmmmmmmmzoj',
  'hommmmmmmmmmmmoj',
  'hommmmmmmmmmmmoj',
  'hommmmmmmmmmmmoj',
  'hommmmmmmmmmmmoj',
  'hommmmmmmmmmmmoj',
  'hommmmmmmmmmmmoj',
  'hommmmmmmmmmmmoj',
  'homzmmmmmmmmmzoj',
  'hommmmmmmmmmmmoj',
  'hommmmmmmmmmmmoj',
  'hommmmmmmmmmmmoj',
  'hommmmmmmmmmmmoj',
  'hommmmmmmmmmmmoj',
  'hommmmmmmmmmmmoj',
  'hommmmmmmmmmmmoj',
  'hommmmmmmmmmmmoj',
  'hmmmmmmmmmmmmmmj',
  'hmmmmmmmmmmmmmzj',
  'hzzzzzzzzzzzzzzj',
  'hjjjjjjjjjjjjjjj',
  'hjmmmmmmjmmmmmmj',
  'hjmmmmmyjymmmmmj',
  'hjmmmmmmjmmmmmmj',
  'hjjjjjjjjjjjjjjj',
  'hooooooooooooooj',
  'hjjjjjjjjjjjjjjj',
];

/**
 * Pavement slab tile, 16x16, for the high street: warm stone slabs in running
 * bond with grout lines, worn specks and the odd pale sheen, so the street
 * reads trodden and lived-in like the park path.
 */
const TOWN_PAVEMENT: SpriteGrid = [
  'pppppppppppjppnp',
  'ppnppppppppjpppp',
  'pppppppppppjpphp',
  'ppppnnpppppjpppp',
  'pppppppppppjpppp',
  'pnpppppppppjpppp',
  'ppppppnppppjpphn',
  'jjjjjjjjjjjjjjjj',
  'pppjpppppppppppp',
  'pppjppnpnppppppp',
  'pppjpppppphppppp',
  'nppjppppppppppnp',
  'pppjpppppppppppp',
  'pppjppppppnppphn',
  'pppjpnpppppppppp',
  'jjjjjjjjjjjjjjjj',
];

/**
 * Street lamp, 10x40: a lit lantern (glass with a white sparkle on the lit
 * side) on a pole shaded down its right edge, flaring to a base with a ground
 * shadow.
 */
const TOWN_LAMP: SpriteGrid = [
  '....OO....',
  '...OOOO...',
  '...OyWO...',
  '...OyyO...',
  '...OyyO...',
  '...OyyO...',
  '...OyyO...',
  '...OyyO...',
  '...OOOO...',
  '....eO....',
  '....eO....',
  '....eO....',
  '....eO....',
  '....eO....',
  '....eO....',
  '....eO....',
  '....eO....',
  '....eO....',
  '....eO....',
  '....eO....',
  '....eO....',
  '....eO....',
  '....eO....',
  '....eO....',
  '....eO....',
  '....eO....',
  '....eO....',
  '....eO....',
  '....eO....',
  '....eO....',
  '....eO....',
  '....eO....',
  '....eO....',
  '....eO....',
  '....eO....',
  '....eO....',
  '...OOOO...',
  '..eOOOOe..',
  '..eOOOOe..',
  '.eeeeeeee.',
];

/**
 * Flower planter box, 18x12: a plank wooden box with a shaded foot, two
 * two-tone blooms with gold centres rising from a leafy mound.
 */
const TOWN_PLANTER: SpriteGrid = [
  '...P........P.....',
  '..PPP......PPP....',
  '..PyP......PyP....',
  '..gg...gggg...gg..',
  '.gGg..gGgg..gGg...',
  '.jjjjjjjjjjjjjjj..',
  '.oooojooojooojooo.',
  '.oooojooojooojooo.',
  '.oooojooojooojooo.',
  '.oooojooojooojooo.',
  '.oooojooojooojooo.',
  '..jjjjjjjjjjjjjj..',
];

/**
 * Street bench, 26x14: two slatted backrest rails, a seat with its shaded
 * underside, arm posts and four legs, all in the park's wood tones.
 */
const TOWN_BENCH: SpriteGrid = [
  '..oooooooooooooooooooooo..',
  '..jjjjjjjjjjjjjjjjjjjjjj..',
  '..oooooooooooooooooooooo..',
  '..jjjjjjjjjjjjjjjjjjjjjj..',
  '.e......................e.',
  'oooooooooooooooooooooooooo',
  'jjjjjjjjjjjjjjjjjjjjjjjjjj',
  '.ee....................ee.',
  '..eO..................eO..',
  '..eO..................eO..',
  '..eO..................eO..',
  '..eO..................eO..',
  '..eO..................eO..',
  '..ee..................ee..',
];

/**
 * A-frame sandwich board, 14x16: the bakery's pavement sign, a cream panel
 * framed in wood with a little cupcake painted on it, standing on splayed
 * legs.
 */
const TOWN_BOARD: SpriteGrid = [
  '...jjjjjjjj...',
  '..oooooooooo..',
  '..ommmmmmmdo..',
  '..ommmFmmmdo..',
  '..omHPmmmmdo..',
  '..omPPPPmmdo..',
  '..omBBBBBmdo..',
  '..omBBBBDmdo..',
  '..ommBBDmmdo..',
  '..ommmmmmmdo..',
  '..ommmmmmmdo..',
  '..ommmmmmmdo..',
  '..oooooooooo..',
  '...j......j...',
  '..j........j..',
  '..j........j..',
];

/**
 * World map home, 34x29: a cosy little house with a red roof, a capped brick
 * chimney, a sun-lit left slope and shaded right, peach walls with a shaded
 * right edge, two glazed windows with a white sheen, a red door with a white
 * knob, a cream step, and a contact shadow so it sits on the grass.
 */
const MAP_HOME: SpriteGrid = [
  '......................FFFFFF......',
  '.......................FFFx.......',
  '.......................FFFx.......',
  '................ZZ.....FFFx.......',
  '...............XXZZ....FFFx.......',
  '.............XXFFFFZZ..FFFx.......',
  '............XXFFFFFFZZ.FFFx.......',
  '...........XXFFFFFFFFZZFFFx.......',
  '.........XXFFFFFFFFFFFFZZFx.......',
  '........XXFFFFFFFFFFFFFFZZx.......',
  '.......XXFFFFFFFFFFFFFFFFZZ.......',
  '.....XXFFFFFFFFFFFFFFFFFFFFZZ.....',
  '....XXFFFFFFFFFFFFFFFFFFFFFFZZ....',
  '.....dddddddddddddddddddddddd.....',
  '.....wwwwwwwwwwwwwwwwwwwwwwdd.....',
  '.....wwwwwwwwwwwwwwwwwwwwwwdd.....',
  '.....wwwwwwwwoooooooowwwwwwdd.....',
  '.....wwoooowwoFFFFFxowwoooodd.....',
  '.....wwoWkowwoFFFFFxowwoWkodd.....',
  '.....wwokkowwoFFFFFxowwokkodd.....',
  '.....wwokkowwoFFFFFxowwokkodd.....',
  '.....wwoooowwoFFFFFxowwoooodd.....',
  '.....wwwwwwwwoFFFFWxowwwwwwdd.....',
  '.....wwwwwwwwoFFFFFxowwwwwwdd.....',
  '.....wwwwwwwwoFFFFFxowwwwwwdd.....',
  '.....wwwwwwwwoFFFFFxowwwwwwdd.....',
  '.....wwwwwwwwoFFFFFxowwwwwwdd.....',
  '.....wwwwwwwwoFFFFFxowwwwwwdd.....',
  '....jjjjjjjjjzzzzzzzzjjjjjjjjj....',
];

/**
 * World map park, 40x26: a rounded meadow in lighter mown green with a deep
 * green rim, scattered tufts, grit and two little daisies, and a round
 * canopied tree with a sun-lit rim, a deep shade hugging the lower right
 * and a flared trunk standing in the middle of it.
 */
const MAP_PARK: SpriteGrid = [
  '................vvvvvvvv................',
  '..............vgvvvvvvvvvv..............',
  '.............vgvgvvvvvvvvvv.............',
  '............vgvvvvvvvvvvvvvv............',
  '............vvvvvvvvvvvvvvvv............',
  '............vvvvvvvvvvvvvvVV............',
  '.............vvvvvvvvvvvVVV.............',
  '..............vvvvvvvvVVVV..............',
  '................vvvVVVVV................',
  '................VVVVVV..................',
  '..................ttte..................',
  '..................ttte..................',
  '..................ttte..................',
  '..................ttte..................',
  '........GGGGGGGGGGttteGGGGGGGGGG........',
  '.....GIIIIIIIIIIIttttteIIIIIIIIIIIG.....',
  '....GIIIIIIIIIIIIttttteIIIIIIIIIIIIG....',
  '..GIIIIIIIIIvVIIIIIIIIIIIIIIIIIIIIIIIG..',
  '..GIIIIIIIIIIIIIIGIIIIIIIIIIIIIIIvVIGG..',
  '..GIIIIIvvPIIIIIIIIIIIIIIIIIIIIGIIIIGG..',
  '..GIIIIIIPYPIIIIIIIIIIIIIGIIIIPIIIIIGG..',
  '..GIIIGIIIGIIIIIIIIIIIIIIIIIvPYPIIIIGG..',
  '..GIIIIIIIIIIIIvVIIIIIIIIIIIIIGIIIIIGG..',
  '....GIIIIIGGGGGGGGGGGGGGGGGGGGGGGGGG....',
  '......GGGGGGGGGGGGGGGGGGGGGGGGGGGG......',
  '........................................',
];

/**
 * Road tile 16x16 for the world map: the worn tan base with pale sheen
 * specks and deeper shade grit, bounded top and bottom by a kerb row so a
 * strip of it reads as a little country road.
 */
const TOWN_ROAD: SpriteGrid = [
  'nnnjnnnnnnnnjnnn',
  'pppppppppppppppp',
  'pphppppnnpppphpn',
  'ppppnnppppppnnpp',
  'pppppppppphppppp',
  'ppnppppjppppppnp',
  'pppppppppppppppp',
  'ppphppnnppppjppp',
  'pppppppppppppppp',
  'pphppppnnpppphpn',
  'ppppnnppppppnnpp',
  'pppppppppphppppp',
  'ppnppppjppppppnp',
  'ppphppnnppppjppp',
  'pppppppppppppppp',
  'nnnnjnnnnnnnjnnn',
];

/**
 * Bus stop sign 16x30, the high street's way out to the wider world: a
 * rounded white board with a shaded underside carrying a rose paw print, on
 * a two-tone wooden post with a foot and a ground shadow.
 */
const TOWN_STOP: SpriteGrid = [
  '...WWWWWWWWWW...',
  '..WWWWWWWWWWWW..',
  '.WWWWWWWWWWWWWd.',
  '.WWWWrWrWrWWWWd.',
  '.WWWWrWrWrWWWWd.',
  '.WWWWWrrrWWWWWd.',
  '.WWWWWrrrWWWWWd.',
  '.WWWWWWWWWWWWWd.',
  '..WWWWWWWWWWWW..',
  '...dddddddddd...',
  '.......oj.......',
  '.......oj.......',
  '.......oj.......',
  '.......oj.......',
  '.......oj.......',
  '.......oj.......',
  '.......oj.......',
  '.......oj.......',
  '.......oj.......',
  '.......oj.......',
  '.......oj.......',
  '.......oj.......',
  '.......oj.......',
  '.......oj.......',
  '.......oj.......',
  '.......oj.......',
  '.......oj.......',
  '.......oj.......',
  '.....jjjjjj.....',
  '....eeeeeeee....',
];

/**
 * Hover icon globe, 15x16: a little Earth for the places you can travel to.
 * Light sea with two big green continents and a southern isle, each land
 * lit on its upper left and shaded on its lower right, plus a white sheen
 * on the sea's upper left rim and a deep blue shade hugging the lower
 * right, so it carries the same three-tone language as the rest of the
 * scenery.
 */
const GLOBE: SpriteGrid = [
  '.....WqqqqJ....',
  '...WWqqqqqqqJ..',
  '..qWqqqqqqqqqJ.',
  '..WqqggvvqqqJJ.',
  '.qWggvvvqqqqqJJ',
  '.qgggvvvvqgvqJJ',
  '.qggvvvvvgvvvJJ',
  '.qggvvvvqgvvvJJ',
  '.qgvvvvvqqvvGJJ',
  '.qgvvvvvqqvGGJJ',
  '.qJJgvvJJJJJJJJ',
  '..qJJgvGJJJJJJ.',
  '..qJJJJJJJJJJJ.',
  '...qJJJJJJJJJ..',
  '.....qJJJJJ....',
  '...............',
];

/**
 * High-street exit icon 16x10: two shop fronts joined together, for the
 * way back to the street from a shop interior. The pair shares one red and
 * white striped awning with a shaded valance and a cream sign panel, then
 * each wears its own glazed window with a sheen and a wood door with a
 * brass knob, all in the shared three-tone language.
 */
const ICON_SHOPS: SpriteGrid = [
  '................',
  '.FWFWFWFWFWFWFW.',
  '.xxxxxxxxxxxxxx.',
  '.mmmmmmmmmmmmmm.',
  '.wwwwwwwwwwwwww.',
  '.wWkwoywwWkwoyw.',
  '.wkkwojwwkkwojw.',
  '.wwwwwwwwwwwwww.',
  '.dddddddddddddd.',
  '................',
];

/**
 * The Crumpcoin, 16x16: the game's gold, seen top down like a coin lying
 * flat on a table. A ridged edge runs all the way round, the light ticks
 * catching the sun on the top left and the deep gold taking the shade on
 * the right and bottom. The face carries a paw print in relief, a glint on
 * each toe, and a pale sheen with one white sparkle keeps it shiny.
 */
const ICON_COIN: SpriteGrid = [
  '.....yMyMyM.....',
  '...yYYYYYYYYM...',
  '..MyWYYYYYYYYM..',
  '.yyyyYYYYYYYYYM.',
  '.MYYyMyMyMyMYYM.',
  'yYYYMMYMMYMMYYYM',
  'MYYYYYYYYYYYYYYM',
  'yYYYYMMMMMMYYYYM',
  'MYYYMMMMMMMMYYYM',
  'yYYYMMMMMMMMYYYM',
  'MYYYYMMMMMMYYYYM',
  '.MYYYYYYYYYYYYM.',
  '.MMMMMMMMMMMMMM.',
  '..MMMMMMMMMMMM..',
  '...MMMMMMMMMM...',
  '.....MMMMMM.....',
];

/**
 * Shore band 16x40 for the north of the world map: light sea with two bands
 * of deeper wave dashes and a sparkle, a broken foam line, then pale sand
 * with scattered grit. Tiles across the top of the map as the beach.
 */
const MAP_BEACH: SpriteGrid = [
  'qqqqqqqqqqqqqqqq',
  'qqqqqqqqqqqqWqqq',
  'qqqqqqqqqqqqqqqq',
  'quuqqqqqqqqqqqqq',
  'qqqqqqqqquuqqqqq',
  'qqqqqqqqqqqqqqqq',
  'qqqqWqqqqqqqqqqq',
  'qqqqqqqqqqqqqqqq',
  'qqqqqqqqqqqqqqqq',
  'qqqqquuqqqqqqqqq',
  'uqqqqqqqqqqqquqq',
  'qqqqqqqqqqqqqqqq',
  'qqqqqqqqqqquuqqq',
  'qqqqqqqqWqqqqqqq',
  'qqqqqqqqqqqqqqqq',
  'qqqqqqqqqqqqqqqq',
  'WqWqWqWqWqWqWqWq',
  'WW....WW....WW..',
  'zzzzzzzzzzzzzzzz',
  'zzzzzzzzpzzzzzzz',
  'zzzzzzzzzzzzzzzz',
  'zzpzzzzzzzzzzzzz',
  'zzzzzzzzzzzzzzzz',
  'zzzzzzzzzzzzzpzz',
  'zzzzzzzzzzzzzzzz',
  'zzzzzzzzzpzzzzzz',
  'zzzzzzzzzzzzzzzz',
  'zzzzzzzzzzzzzzzz',
  'zzzpzzzzzzzzzzzz',
  'zzzzzzzzzzzzzzzz',
  'zzzzzzzzzzzzzzpz',
  'zzzzzzpzzzzzzzzz',
  'zzzzzzzzzzzzzzzz',
  'zzzzzzzzzzzzzzzz',
  'zzzzzpzzzzzzzzzz',
  'zzzzzzzzzzzzzzzz',
  'zzzzzzzzzzzzzzzz',
  'zpzzzzzzzzzzzzzz',
  'zzzzzzzzzzzpzzzz',
  'zzzzzzzzzzzzzzzz',
];

/**
 * Scallop shell 8x6 for the beach: a white fan with ridge lines and a
 * shaded right and bottom edge.
 */
const MAP_SHELL: SpriteGrid = [
  '..WWWW..',
  '.WWdWWW.',
  'WWWdWWdW',
  'WWWdWWdd',
  '.WWWWWW.',
  '..dddd..',
];

/**
 * Starfish 7x7 for the beach: a rose five-armed star with a deep rose
 * shade on the lower right arms and a pale fleck on the upper left.
 */
const MAP_STAR: SpriteGrid = [
  '...r...',
  '..rrr..',
  'rrHrrrr',
  'rrrrrQQ',
  '.rrrQQ.',
  '..rrQ..',
  '...Q...',
];

/**
 * The Jumpers shop's signature piece: a clothing rack 24x22. A wood rail
 * on two posts with two jumpers hanging from little string hooks, each in
 * the three-tone knit language: a pale lit shoulder, a mid body and a deep
 * shaded hem. One coral jumper, one blue, so the rack reads as a rail of
 * stock rather than a single garment.
 */
const SHOP_JUMPER_RACK: SpriteGrid = [
  'oooooooooooooooooooooooo',
  'ojjjjjjjjjjjjjjjjjjjjjjo',
  '.j....i........i......j.',
  '.j..FFFFF....uuuuu....j.',
  '.j..XFFFF....quuuu....j.',
  '.j..XFFFF....quuuu....j.',
  '.j..XFFFF....quuuu....j.',
  '.j..xxxxx....JJJJJ....j.',
  '.j....................j.',
  '.j....................j.',
  '.j....................j.',
  '.j....................j.',
  '.j....................j.',
  '.j....................j.',
  '.j....................j.',
  '.j....................j.',
  '.j....................j.',
  '.j....................j.',
  '.j....................j.',
  '.j....................j.',
  '.jj..................jj.',
  '.jj..................jj.',
];

/**
 * The Collars shop's signature piece: a collar stand 16x19. A T-bar on a
 * single post with two collars draped over it, each a three-tone strip (a lit
 * left edge, a mid body, a deep shaded hem) with its little tag hanging below:
 * a gold tag on the red collar, a white one on the blue, the same pairing the
 * worn collars carry.
 */
const SHOP_COLLAR_STAND: SpriteGrid = [
  '....oooooooo....',
  '....ojjjjjjo....',
  '...XFx.oo.UJu...',
  '...XFx.oo.UJu...',
  '...XFx.oo.UJu...',
  '...XFx.oo.UJu...',
  '...XFx.oo.UJu...',
  '...xxx.oo.JJJ...',
  '....y..oo..W....',
  '.......oo.......',
  '.......oo.......',
  '.......oo.......',
  '.......oo.......',
  '.......oo.......',
  '.......oo.......',
  '.......oo.......',
  '.......oo.......',
  '.....oooooo.....',
  '....ojjjjjjo....',
];

/**
 * The Hats shop's signature piece: a hat stand 16x18. A tall top hat with a
 * gold band perched on a pedestal post, flanked by two smaller hats on side
 * pegs: a lavender beanie and a blue one, each three-tone (a lit crown, a mid
 * body, a deep shaded brim). Sir Reginald's top hat leads, the pair keeps it
 * a shop of many hats.
 */
const SHOP_HAT_STAND: SpriteGrid = [
  '....OOOOOOOO....',
  '....OOOOOOOO....',
  '....yyyyyyyy....',
  '..OOOOOOOOOOOO..',
  '.......oo.......',
  '.......oo.......',
  '..aaa..oo..UUU..',
  '.AAAAA.oo.uuuuu.',
  '.lllll.oo.JJJJJ.',
  '.......oo.......',
  '.......oo.......',
  '.......oo.......',
  '.......oo.......',
  '.......oo.......',
  '.......oo.......',
  '.......oo.......',
  '.....oooooo.....',
  '....ojjjjjjo....',
];

/**
 * Pupcakes' signature piece: a two-tier cupcake case 18x15. A wood-framed
 * glass cabinet, sky-blue panes with a white sparkle on each, holding two
 * shelves of cupcakes: a rose cherry on a pink frosting cap over a cream
 * case, repeated down both tiers.
 */
const SHOP_CUPCAKE_CASE: SpriteGrid = [
  'oooooooooooooooooo',
  'ojkkkkkkkkkkkkkkjo',
  'ojkWkkkWkkkWkkkWjo',
  'ojkkkkkkkkkkkkkkjo',
  'ojk.F.kF.kF.kF.kjo',
  'ojkPPPPPPPPPPPPkjo',
  'ojkmmmmmmmmmmmmkjo',
  'ojjjjjjjjjjjjjjjjo',
  'ojkkkkkkkkkkkkkkjo',
  'ojk.F.kF.kF.kF.kjo',
  'ojkPPPPPPPPPPPPkjo',
  'ojkmmmmmmmmmmmmkjo',
  'ojjjjjjjjjjjjjjjjo',
  'oooooooooooooooooo',
  '.jj............jj.',
];

/**
 * The shared display table 16x13: a cream-topped wood table with a stack of
 * three folded jumpers on it, lavender over blue over coral, each fold a lit
 * body with its shaded underside. Every shop wears one; the folded stack is
 * the same garment language the racks hang.
 */
const SHOP_TABLE: SpriteGrid = [
  '.....AAAAA......',
  '.....lllll......',
  '.....uuuuu......',
  '.....JJJJJ......',
  '.....FFFFF......',
  '.....xxxxx......',
  '.mmmmmmmmmmmmmm.',
  '.jjjjjjjjjjjjjj.',
  '..oo........oo..',
  '..oo........oo..',
  '..oo........oo..',
  '..oo........oo..',
  '..jj........jj..',
];

/**
 * The shared wall shelf 18x5: a wood board on two brackets holding three
 * little folded pieces, red, blue and lavender, each with its shaded
 * underside. Hangs on the keeper's-side wall; the same stock language as
 * the table's stack, one shelf higher.
 */
const SHOP_SHELF: SpriteGrid = [
  '..FFF..uuu..AAA...',
  '..xxx..JJJ..lll...',
  '.oooooooooooooooo.',
  '.jjjjjjjjjjjjjjjj.',
  '.jj..........jj...',
];

export const SPRITES: Record<string, SpriteGrid> = {
  dach_idle: DACH_IDLE,
  cockapoo_idle: COCKAPOO_IDLE,
  cat_idle: CAT_IDLE,
  cat_wag: CAT_WAG,
  bun_idle: BUN_IDLE,
  bun_wag: BUN_WAG,
  grass: GRASS,
  path: PATH,
  tree: TREE,
  flower: FLOWER,
  sun: SUN,
  cloud: CLOUD,
  bush: BUSH,
  bush_bloom: BUSH_BLOOM,
  ball: BALL,
  sponge: SPONGE,
  arm: ARM,
  dach_sleep: DACH_SLEEP,
  acc_santa: ACC_SANTA,
  acc_sunhat: ACC_SUNHAT,
  acc_top_hat: ACC_TOP_HAT,
  acc_beanie: ACC_BEANIE,
  acc_party: ACC_PARTY,
  acc_crown: ACC_CROWN,

  acc_collar_red: ACC_COLLAR_RED,
  acc_collar_blue: ACC_COLLAR_BLUE,
  acc_bowtie: ACC_BOWTIE,
  acc_bowtie_polka: ACC_BOWTIE_POLKA,
  acc_jumper_red_pk: ACC_JUMPER_RED_PK,
  acc_jumper_xmas_pk: ACC_JUMPER_XMAS_PK,
  acc_collar_red_pk: ACC_COLLAR_RED_PK,
  acc_collar_blue_pk: ACC_COLLAR_BLUE_PK,
  acc_santa_pk: ACC_SANTA_PK,
  acc_beanie_pk: ACC_BEANIE_PK,
  acc_party_pk: ACC_PARTY_PK,
  acc_crown_pk: ACC_CROWN_PK,
  acc_sunhat_pk: ACC_SUNHAT_PK,
  acc_top_hat_pk: ACC_TOP_HAT_PK,
  chest: CHEST,
  chest_open: CHEST_OPEN,
  icon_feed: ICON_FEED,
  icon_water: ICON_WATER,
  icon_wash: ICON_WASH,
  icon_sleep: ICON_SLEEP,
  icon_tree: ICON_TREE,
  icon_house: ICON_HOUSE,
  icon_shops: ICON_SHOPS,
  icon_coin: ICON_COIN,
  icon_save: ICON_SAVE,
  icon_paper: ICON_PAPER,
  icon_palette: ICON_PALETTE,
  icon_bone: ICON_BONE,
  icon_treat: ICON_TREAT,
  pull_toy: PULL_TOY,
  icon_sound_on: ICON_SOUND_ON,
  icon_sound_off: ICON_SOUND_OFF,
  icon_sparkle: ICON_SPARKLE,
  icon_fly: ICON_FLY,
  icon_puff: ICON_PUFF,
  icon_shirt: ICON_SHIRT,
  dirt: DIRT,
  zzz: ZZZ,
  dog_idle: DOG_IDLE,
  dog_wag: DOG_WAG,
  heart: HEART,
  wall: WALL,
  floor: FLOOR,
  window: WINDOW,
  bunting: BUNTING,
  rug: RUG,
  bed: BED,
  bowl_food: BOWL_FOOD,
  bowl_food_empty: BOWL_FOOD_EMPTY,
  bowl_water: BOWL_WATER,
  bowl_water_empty: BOWL_WATER_EMPTY,
  frame: FRAME,
  door: DOOR,
  door_open: DOOR_OPEN,
  bath_sign: BATH_SIGN,
  shower: SHOWER,
  toilet: TOILET,
  washbasin: WASHBASIN,
  signpost: SIGNPOST,
  plant: PLANT,
  fern: FERN,
  town_shop: TOWN_SHOP,
  town_awning: TOWN_AWNING,
  town_window: TOWN_WINDOW,
  town_shop_door: TOWN_SHOP_DOOR,
  town_shop_door_open: TOWN_SHOP_DOOR_OPEN,
  town_shop_door_big: TOWN_SHOP_DOOR_BIG,
  town_shop_door_big_open: TOWN_SHOP_DOOR_BIG_OPEN,
  town_counter: SHOP_COUNTER,
  town_counter_long: SHOP_COUNTER_LONG,
  town_pavement: TOWN_PAVEMENT,
  town_lamp: TOWN_LAMP,
  town_planter: TOWN_PLANTER,
  town_bench: TOWN_BENCH,
  town_board: TOWN_BOARD,
  globe: GLOBE,
  map_beach: MAP_BEACH,
  map_shell: MAP_SHELL,
  map_star: MAP_STAR,
  map_home: MAP_HOME,
  map_park: MAP_PARK,
  town_road: TOWN_ROAD,
  town_stop: TOWN_STOP,
  shop_jumper_rack: SHOP_JUMPER_RACK,
  shop_collar_stand: SHOP_COLLAR_STAND,
  shop_hat_stand: SHOP_HAT_STAND,
  shop_cupcake_case: SHOP_CUPCAKE_CASE,
  shop_table: SHOP_TABLE,
  shop_shelf: SHOP_SHELF,
};
