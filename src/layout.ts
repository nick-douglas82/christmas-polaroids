export const millimetresToPoints = (millimetres: number) => millimetres * 72 / 25.4;

export const CARD = { width: 101, height: 121, photoLeft: 10, photoTop: 10, photoSize: 81 } as const;
export const PAPER = { width: 210, height: 297 } as const;
export const MARK_GAP = 2;
export const MARK_LENGTH = 4;
export const CARDS_PER_PAGE = 2;

export type Crop = { zoom: number; horizontal: number; vertical: number };
export type Rectangle = { left: number; top: number; width: number; height: number };
export type Line = { start: { x: number; y: number }; end: { x: number; y: number } };

export const defaultCrop = (): Crop => ({ zoom: 1, horizontal: 0.5, vertical: 0.5 });
export const clamp = (value: number, minimum: number, maximum: number) =>
  Math.min(maximum, Math.max(minimum, value));

export function cropRectangle(width: number, height: number, crop: Crop): Rectangle {
  const size = Math.min(width, height) / clamp(crop.zoom, 1, 4);
  return {
    left: (width - size) * clamp(crop.horizontal, 0, 1),
    top: (height - size) * clamp(crop.vertical, 0, 1),
    width: size,
    height: size
  };
}

export function cardPosition(index: number) {
  const gap = 14;
  const top = (PAPER.height - CARD.height * CARDS_PER_PAGE - gap) / 2;
  return { left: (PAPER.width - CARD.width) / 2, top: top + index * (CARD.height + gap) };
}

export function cropMarks(left: number, top: number): Line[] {
  const right = left + CARD.width;
  const bottom = top + CARD.height;
  const marks: Line[] = [];
  for (const x of [left, right]) {
    const direction = x === left ? -1 : 1;
    for (const y of [top, bottom]) {
      marks.push({ start: { x: x + direction * MARK_GAP, y }, end: { x: x + direction * (MARK_GAP + MARK_LENGTH), y } });
    }
  }
  for (const y of [top, bottom]) {
    const direction = y === top ? -1 : 1;
    for (const x of [left, right]) {
      marks.push({ start: { x, y: y + direction * MARK_GAP }, end: { x, y: y + direction * (MARK_GAP + MARK_LENGTH) } });
    }
  }
  return marks;
}

export const printPageCount = (photoCount: number) => Math.ceil(photoCount / CARDS_PER_PAGE);

export function effectiveDpi(width: number, height: number, crop: Crop) {
  return Math.floor(cropRectangle(width, height, crop).width / (CARD.photoSize / 25.4));
}
