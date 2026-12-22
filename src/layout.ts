export const millimetresToPoints = (millimetres: number) => millimetres * 72 / 25.4;

export const CARD = { width: 101, height: 121, photoLeft: 10, photoTop: 10, photoSize: 81 } as const;

export const PAPER_SIZES = {
  a4: { label: 'A4', width: 210, height: 297, cardsPerPage: 2 },
  '7x5': { label: '7 × 5″', width: 127, height: 177.8, cardsPerPage: 1 },
  '6x4': { label: '6 × 4″', width: 101.6, height: 152.4, cardsPerPage: 1 }
} as const;

export type PaperSize = keyof typeof PAPER_SIZES;
export const DEFAULT_PAPER_SIZE: PaperSize = 'a4';
export const MARK_GAP = 2;
export const MARK_LENGTH = 4;
export const PRINT_MARGIN = 3;
const CARD_GAP = 14;

export function getPrintLayout(paperSize: PaperSize) {
  const paper = PAPER_SIZES[paperSize];
  const clearance = PRINT_MARGIN + MARK_GAP + MARK_LENGTH;
  const scale = Math.min(
    1,
    (paper.width - 2 * clearance) / CARD.width,
    (paper.height - 2 * clearance - (paper.cardsPerPage - 1) * CARD_GAP) / (paper.cardsPerPage * CARD.height)
  );
  return {
    paper,
    card: {
      width: CARD.width * scale,
      height: CARD.height * scale,
      photoLeft: CARD.photoLeft * scale,
      photoTop: CARD.photoTop * scale,
      photoSize: CARD.photoSize * scale
    }
  };
}

export type PrintLayout = ReturnType<typeof getPrintLayout>;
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

export function cardPosition(layout: PrintLayout, index: number) {
  const { paper, card } = layout;
  const top = (paper.height - card.height * paper.cardsPerPage - CARD_GAP * (paper.cardsPerPage - 1)) / 2;
  return { left: (paper.width - card.width) / 2, top: top + index * (card.height + CARD_GAP) };
}

export function cropMarks(layout: PrintLayout, left: number, top: number): Line[] {
  const right = left + layout.card.width;
  const bottom = top + layout.card.height;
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

export const printPageCount = (layout: PrintLayout, photoCount: number) => Math.ceil(photoCount / layout.paper.cardsPerPage);

export function effectiveDpi(width: number, height: number, crop: Crop, photoSize: number) {
  return Math.floor(cropRectangle(width, height, crop).width / (photoSize / 25.4));
}
