import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CARD, PAPER_SIZES, PRINT_MARGIN, cardPosition, cropMarks, cropRectangle, defaultCrop, effectiveDpi, getPrintLayout, millimetresToPoints, printPageCount, type PaperSize } from '../src/layout.ts';

test('seven photos occupy four portrait A4 sheets or seven photo-paper sheets', () => {
  const layout = getPrintLayout('a4');
  assert.equal(printPageCount(layout, 0), 0);
  assert.equal(printPageCount(layout, 1), 1);
  assert.equal(printPageCount(layout, 7), 4);
  assert.equal(printPageCount(layout, 8), 4);
  assert.equal(printPageCount(layout, 9), 5);
  for (const paperSize of ['7x5', '6x4'] as const) {
    const photoLayout = getPrintLayout(paperSize);
    assert.equal(printPageCount(photoLayout, 0), 0);
    assert.equal(printPageCount(photoLayout, 7), 7);
  }
});

test('A4 retains the original print layout and 7 × 5″ retains the original card', () => {
  const layout = getPrintLayout('a4');
  const first = cardPosition(layout, 0);
  const second = cardPosition(layout, 1);
  assert.deepEqual(layout.card, CARD);
  assert.deepEqual(first, { left: 54.5, top: 20.5 });
  assert.equal(second.top - first.top - CARD.height, 14);
  assert.deepEqual(getPrintLayout('7x5').card, CARD);
  assert.equal(millimetresToPoints(PAPER_SIZES['7x5'].width), 360);
  assert.ok(Math.abs(millimetresToPoints(PAPER_SIZES['7x5'].height) - 504) < 0.000001);
});

test('6 × 4″ scales the entire card proportionally and uses exact paper dimensions', () => {
  const { card, paper } = getPrintLayout('6x4');
  const scale = 83.6 / CARD.width;
  assert.ok(Math.abs(card.width - 83.6) < 0.000001);
  assert.ok(Math.abs(card.height - CARD.height * scale) < 0.000001);
  assert.ok(Math.abs(card.photoSize - CARD.photoSize * scale) < 0.000001);
  assert.ok(Math.abs(card.photoLeft - CARD.photoLeft * scale) < 0.000001);
  assert.ok(Math.abs(card.photoTop - CARD.photoTop * scale) < 0.000001);
  assert.ok(Math.abs(millimetresToPoints(paper.width) - 288) < 0.000001);
  assert.ok(Math.abs(millimetresToPoints(paper.height) - 432) < 0.000001);
});

test('every card and all eight crop marks fit inside the paper margins', () => {
  const tolerance = 0.000001;
  for (const paperSize of Object.keys(PAPER_SIZES) as PaperSize[]) {
    const layout = getPrintLayout(paperSize);
    const { paper, card } = layout;
    for (let slot = 0; slot < paper.cardsPerPage; slot += 1) {
      const position = cardPosition(layout, slot);
      assert.ok(position.left >= PRINT_MARGIN);
      assert.ok(position.top >= PRINT_MARGIN);
      assert.ok(position.left + card.width <= paper.width - PRINT_MARGIN);
      assert.ok(position.top + card.height <= paper.height - PRINT_MARGIN);
      const marks = cropMarks(layout, position.left, position.top);
      assert.equal(marks.length, 8);
      for (const mark of marks) {
        for (const endpoint of [mark.start, mark.end]) {
          assert.ok(endpoint.x >= PRINT_MARGIN - tolerance && endpoint.x <= paper.width - PRINT_MARGIN + tolerance);
          assert.ok(endpoint.y >= PRINT_MARGIN - tolerance && endpoint.y <= paper.height - PRINT_MARGIN + tolerance);
        }
      }
    }
  }
});

test('portrait and landscape images begin with a centred square crop', () => {
  assert.deepEqual(cropRectangle(1200, 1600, defaultCrop()), { left: 0, top: 200, width: 1200, height: 1200 });
  assert.deepEqual(cropRectangle(1600, 1200, defaultCrop()), { left: 200, top: 0, width: 1200, height: 1200 });
});

test('zoom and edge movement never crop outside the source', () => {
  assert.deepEqual(cropRectangle(1200, 1600, { zoom: 2, horizontal: 1, vertical: 1 }), { left: 600, top: 1000, width: 600, height: 600 });
  assert.deepEqual(cropRectangle(1200, 1600, { zoom: 2, horizontal: 0, vertical: 0 }), { left: 0, top: 0, width: 600, height: 600 });
});

test('print resolution reflects the physical photo size of the selected paper format', () => {
  const original = getPrintLayout('a4');
  const reduced = getPrintLayout('6x4');
  assert.equal(effectiveDpi(1200, 1600, defaultCrop(), original.card.photoSize), 376);
  assert.equal(effectiveDpi(1200, 1600, defaultCrop(), reduced.card.photoSize), 454);
});
