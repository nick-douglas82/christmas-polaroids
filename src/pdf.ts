import { PDFDocument, rgb } from 'pdf-lib';
import letteringUrl from '../assets/lettering.pdf?inline';
import { cardPosition, cropMarks, millimetresToPoints as toPoints, type PrintLayout } from './layout';
import { photoBytes, type Photo } from './photos';

export async function createPrintPdf(photos: readonly Photo[], layout: PrintLayout): Promise<Uint8Array> {
  if (photos.length === 0) throw new Error('Add at least one photo.');
  const { paper, card } = layout;
  const document = await PDFDocument.create();
  document.setTitle('Christmas Polaroids');
  document.setCreator('Christmas Polaroids');
  const encodedTemplate = letteringUrl.split(',')[1];
  if (!encodedTemplate) throw new Error('Missing lettering template.');
  const template = await PDFDocument.load(Uint8Array.from(atob(encodedTemplate), character => character.charCodeAt(0)));
  const [lettering] = await document.embedPdf(template, [0]);
  if (!lettering) throw new Error('Missing lettering page.');
  for (let index = 0; index < photos.length; index += paper.cardsPerPage) {
    const page = document.addPage([toPoints(paper.width), toPoints(paper.height)]);
    for (let slot = 0; slot < paper.cardsPerPage; slot += 1) {
      const photo = photos[index + slot];
      if (!photo) break;
      const { left, top } = cardPosition(layout, slot);
      const photograph = await document.embedJpg(await photoBytes(photo));
      page.drawImage(photograph, {
        x: toPoints(left + card.photoLeft),
        y: toPoints(paper.height - top - card.photoTop - card.photoSize),
        width: toPoints(card.photoSize),
        height: toPoints(card.photoSize)
      });
      page.drawPage(lettering, {
        x: toPoints(left),
        y: toPoints(paper.height - top - card.height),
        width: toPoints(card.width),
        height: toPoints(card.height)
      });
      for (const mark of cropMarks(layout, left, top)) {
        page.drawLine({
          start: { x: toPoints(mark.start.x), y: toPoints(paper.height - mark.start.y) },
          end: { x: toPoints(mark.end.x), y: toPoints(paper.height - mark.end.y) },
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
