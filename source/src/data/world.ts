import type { Rect } from '../types';

/**
 * One large, hand-painted diorama: a modern loft room in the middle,
 * surrounded by a garden and two roads where the really big snacks live.
 */
export const WORLD = {
  width: 3300,
  height: 2600,
  /** Outer wall footprint of the room (walls included). */
  room: { x: 240, y: 260, w: 1880, h: 1280 } as Rect,
  /** Floor area inside the walls. */
  roomInner: { x: 276, y: 296, w: 1808, h: 1208 } as Rect,
  /** Area where room objects are allowed to appear. */
  spawnRoom: { x: 336, y: 366, w: 1684, h: 1034 } as Rect,
  /** Static L-shaped kitchen counter baked into the background. */
  kitchenCounter: { x: 1540, y: 298, w: 544, h: 146 } as Rect,
  kitchenCounterSide: { x: 1900, y: 444, w: 184, h: 330 } as Rect,
  /** Starting position of the black hole. */
  start: { x: 1080, y: 890 },
  desktop: {
    initial: { tiny: 12, small: 10, medium: 8, large: 7, massive: 4 },
    cap: 46,
  },
  mobile: {
    initial: { tiny: 10, small: 8, medium: 6, large: 5, massive: 3 },
    cap: 36,
  },
  zones: {
    rightGarden: { x: 2190, y: 30, w: 520, h: 1960 } as Rect,
    bottomGarden: { x: 40, y: 1602, w: 2130, h: 416 } as Rect,
    rightRoad: { x: 2880, y: 30, w: 380, h: 2530 } as Rect,
    bottomRoad: { x: 40, y: 2190, w: 2800, h: 368 } as Rect,
  },
  // Painted road / sidewalk bands (used by the background painter).
  paint: {
    rightGardenEnd: 2710,
    rightSidewalkEnd: 2820,
    bottomGardenEnd: 2030,
    bottomSidewalkEnd: 2140,
  },
} as const;

export const WORLD_IDS = {
  gardens: ['rightGarden', 'bottomGarden'] as const,
  massiveAny: ['rightGarden', 'bottomGarden', 'rightRoad', 'bottomRoad'] as const,
};
