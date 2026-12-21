import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CARD, PAPER, cardPosition, cropMarks, cropRectangle, defaultCrop, effectiveDpi, printPageCount } from '../src/layout.ts';

test('seven photos occupy four portrait A4 sheets', () => {
  assert.equal(printPageCount(0), 0);
  assert.equal(printPageCount(1), 1);
  assert.equal(printPageCount(7), 4);
  assert.equal(printPageCount(8), 4);
  assert.equal(printPageCount(9), 5);
});

test('both cards and all crop marks fit on the paper', () => {
  const first = cardPosition(0);
  const second = cardPosition(1);
  assert.equal(first.left, 54.5);
  assert.equal(second.top - first.top - CARD.height, 14);
  for (const position of [first, second]) {
    const marks = cropMarks(position.left, position.top);
    assert.equal(marks.length, 8);
    for (const mark of marks) {
      for (const endpoint of [mark.start, mark.end]) {
        assert.ok(endpoint.x >= 10 && endpoint.x <= PAPER.width - 10);
        assert.ok(endpoint.y >= 10 && endpoint.y <= PAPER.height - 10);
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
  assert.equal(effectiveDpi(1200, 1600, defaultCrop()), 376);
});
