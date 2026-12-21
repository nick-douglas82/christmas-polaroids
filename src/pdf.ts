import { PDFDocument, rgb } from 'pdf-lib';
import letteringUrl from '../assets/lettering.pdf?inline';
import { CARD, PAPER, CARDS_PER_PAGE, cardPosition, cropMarks, millimetresToPoints as toPoints } from './layout';
import { photoBytes, type Photo } from './photos';

export async function createPrintPdf(photos: readonly Photo[]): Promise<Uint8Array> {
  if (photos.length === 0) throw new Error('Add at least one photo.');
  const document = await PDFDocument.create();
  document.setTitle('Christmas Polaroids');
  document.setCreator('Christmas Polaroids');
  const encodedTemplate = letteringUrl.split(',')[1];
  if (!encodedTemplate) throw new Error('Missing lettering template.');
  const template = await PDFDocument.load(Uint8Array.from(atob(encodedTemplate), character => character.charCodeAt(0)));
  const [lettering] = await document.embedPdf(template, [0]);
  if (!lettering) throw new Error('Missing lettering page.');
  for (let index = 0; index < photos.length; index += CARDS_PER_PAGE) {
    const page = document.addPage([toPoints(PAPER.width), toPoints(PAPER.height)]);
    for (let slot = 0; slot < CARDS_PER_PAGE; slot += 1) {
      const photo = photos[index + slot];
      if (!photo) break;
      const { left, top } = cardPosition(slot);
      const photograph = await document.embedJpg(await photoBytes(photo));
      page.drawImage(photograph, {
        x: toPoints(left + CARD.photoLeft),
        y: toPoints(PAPER.height - top - CARD.photoTop - CARD.photoSize),
        width: toPoints(CARD.photoSize),
        height: toPoints(CARD.photoSize)
      });
      page.drawPage(lettering, {
        x: toPoints(left),
        y: toPoints(PAPER.height - top - CARD.height),
        width: toPoints(CARD.width),
        height: toPoints(CARD.height)
      });
      for (const mark of cropMarks(left, top)) {
        page.drawLine({
          start: { x: toPoints(mark.start.x), y: toPoints(PAPER.height - mark.start.y) },
          end: { x: toPoints(mark.end.x), y: toPoints(PAPER.height - mark.end.y) },
          color: rgb(0, 0, 0),
          thickness: 0.5
        });
      }
    }
  }
  return document.save();
}

export function downloadPdf(bytes: Uint8Array) {
  const blob = new Blob([new Uint8Array(bytes)], { type: 'application/pdf' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `Christmas-Polaroids-${new Date().getFullYear()}.pdf`;
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 60_000);
}
