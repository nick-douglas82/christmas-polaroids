import letteringUrl from '../assets/lettering.svg?inline';
import { CARD, PAPER_SIZES, DEFAULT_PAPER_SIZE, getPrintLayout, cardPosition, cropMarks, cropRectangle, defaultCrop, effectiveDpi, printPageCount, clamp, type PaperSize } from './layout';
import { drawCrop, loadPhoto, type Photo } from './photos';
import { createPrintPdf, downloadPdf } from './pdf';

function element<ElementType extends HTMLElement>(id: string): ElementType {
  const match = document.getElementById(id);
  if (!match) throw new Error(`Missing element: ${id}`);
  return match as ElementType;
}

const fileInput = element<HTMLInputElement>('file-input');
const dropZone = element<HTMLLabelElement>('drop-zone');
const list = element<HTMLDivElement>('photos');
const canvas = element<HTMLCanvasElement>('crop-canvas');
const emptyCrop = element<HTMLDivElement>('empty-crop');
const zoom = element<HTMLInputElement>('zoom');
const horizontal = element<HTMLInputElement>('horizontal');
const vertical = element<HTMLInputElement>('vertical');
const controls = element<HTMLFieldSetElement>('crop-controls');
const reset = element<HTMLButtonElement>('reset');
const exportButton = element<HTMLButtonElement>('export');
const previousPage = element<HTMLButtonElement>('previous-page');
const nextPage = element<HTMLButtonElement>('next-page');
const sheet = element<HTMLDivElement>('sheet');
const paperSelect = element<HTMLSelectElement>('paper-size');
const status = element<HTMLParagraphElement>('upload-status');
const quality = element<HTMLParagraphElement>('quality');

let photos: Photo[] = [];
let selectedId: string | null = null;
let pageIndex = 0;
let loading = false;
let exporting = false;
let layout = getPrintLayout(DEFAULT_PAPER_SIZE);

element<HTMLImageElement>('editor-lettering').src = letteringUrl;
for (const [size, paper] of Object.entries(PAPER_SIZES)) {
  paperSelect.add(new Option(paper.label, size));
}
paperSelect.value = DEFAULT_PAPER_SIZE;

function finishedSize() {
  const format = (millimetres: number) => Math.round(millimetres * 10) / 10;
  return String(format(layout.card.width)) + ' × ' + String(format(layout.card.height)) + ' mm';
}

function selectedPhoto() {
  return photos.find(photo => photo.id === selectedId);
}

function selectPhoto(photo: Photo) {
  selectedId = photo.id;
  pageIndex = Math.floor(photos.indexOf(photo) / layout.paper.cardsPerPage);
  render();
}

function removePhoto(photo: Photo) {
  const index = photos.indexOf(photo);
  URL.revokeObjectURL(photo.url);
  photos = photos.filter(item => item.id !== photo.id);
  if (selectedId === photo.id) {
    selectedId = photos[Math.min(index, photos.length - 1)]?.id ?? null;
  }
  pageIndex = clamp(pageIndex, 0, Math.max(0, printPageCount(layout, photos.length) - 1));
  render();
}

function reorderPhoto(photo: Photo, direction: -1 | 1) {
  const index = photos.indexOf(photo);
  const target = index + direction;
  const other = photos[target];
  if (!other || exporting) return;
  photos[index] = other;
  photos[target] = photo;
  if (selectedId === photo.id) pageIndex = Math.floor(target / layout.paper.cardsPerPage);
  render();
}

function actionButton(label: string, text: string, action: () => void, disabled = false) {
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'icon-button';
  button.textContent = text;
  button.setAttribute('aria-label', label);
  button.title = label;
  button.disabled = disabled || exporting;
  button.addEventListener('click', action);
  return button;
}

function renderList() {
  list.replaceChildren();
  for (const [index, photo] of photos.entries()) {
    const row = document.createElement('div');
    row.className = 'photo-row';
    row.classList.toggle('selected', selectedId === photo.id);
    const select = document.createElement('button');
    select.type = 'button';
    select.className = 'select-photo';
    select.setAttribute('aria-pressed', String(selectedId === photo.id));
    select.disabled = exporting;
    const thumbnail = document.createElement('img');
    thumbnail.src = photo.url;
    thumbnail.alt = '';
    const description = document.createElement('span');
    const name = document.createElement('strong');
    name.textContent = photo.name;
    name.title = photo.name;
    const order = document.createElement('small');
    order.textContent = `Photo ${index + 1}`;
    description.append(name, order);
    select.append(thumbnail, description);
    select.addEventListener('click', () => selectPhoto(photo));
    const actions = document.createElement('div');
    actions.className = 'row-actions';
    actions.append(
      actionButton(`Move ${photo.name} up`, '↑', () => reorderPhoto(photo, -1), index === 0),
      actionButton(`Move ${photo.name} down`, '↓', () => reorderPhoto(photo, 1), index === photos.length - 1),
      actionButton(`Remove ${photo.name}`, '×', () => removePhoto(photo))
    );
    row.append(select, actions);
    list.append(row);
  }
  element('photo-count').textContent = String(photos.length);
  element('empty-list').hidden = photos.length > 0;
}

function renderEditor() {
  const photo = selectedPhoto();
  canvas.hidden = !photo;
  emptyCrop.hidden = Boolean(photo);
  controls.disabled = !photo || exporting;
  reset.disabled = !photo || exporting;
  element('active-name').textContent = photo?.name ?? 'Select a photo to begin.';
  if (!photo) {
    quality.textContent = 'Finished size: ' + finishedSize();
    quality.classList.remove('low-quality');
    return;
  }
  drawCrop(canvas, photo);
  zoom.value = String(photo.crop.zoom);
  horizontal.value = String(photo.crop.horizontal);
  vertical.value = String(photo.crop.vertical);
  element('zoom-value').textContent = `${Math.round(photo.crop.zoom * 100)}%`;
  const dpi = effectiveDpi(photo.source.naturalWidth, photo.source.naturalHeight, photo.crop, layout.card.photoSize);
  const exportDpi = Math.min(dpi, Math.floor(1600 / (layout.card.photoSize / 25.4)));
  quality.textContent = dpi < 300 ? `Low print resolution: ~${dpi} DPI. Try zooming out or using a larger photo.` : `Print resolution: ~${exportDpi} DPI`;
  quality.classList.toggle('low-quality', dpi < 300);
}

function renderSheet() {
  sheet.replaceChildren();
  const { paper, card: dimensions } = layout;
  sheet.style.aspectRatio = String(paper.width) + ' / ' + String(paper.height);
  sheet.setAttribute('aria-label', paper.label + ' print preview');
  const total = Math.max(1, printPageCount(layout, photos.length));
  pageIndex = clamp(pageIndex, 0, total - 1);
  for (let slot = 0; slot < layout.paper.cardsPerPage; slot += 1) {
    const photo = photos[pageIndex * layout.paper.cardsPerPage + slot];
    if (!photo && photos.length > 0) continue;
    const position = cardPosition(layout, slot);
    const card = document.createElement('div');
    card.className = 'polaroid miniature';
    card.style.left = `${position.left / paper.width * 100}%`;
    card.style.top = `${position.top / paper.height * 100}%`;
    card.style.width = `${dimensions.width / paper.width * 100}%`;
    const window = document.createElement('div');
    window.className = 'photo-window';
    if (photo) {
      const thumbnail = document.createElement('canvas');
      thumbnail.width = thumbnail.height = 180;
      drawCrop(thumbnail, photo);
      window.append(thumbnail);
    } else {
      window.classList.add('miniature-placeholder');
    }
    const lettering = document.createElement('img');
    lettering.src = letteringUrl;
    lettering.className = 'lettering';
    lettering.alt = '';
    card.append(window, lettering);
    sheet.append(card);
    for (const mark of cropMarks(layout, position.left, position.top)) {
      const line = document.createElement('span');
      line.className = 'crop-mark';
      line.style.left = `${Math.min(mark.start.x, mark.end.x) / paper.width * 100}%`;
      line.style.top = `${Math.min(mark.start.y, mark.end.y) / paper.height * 100}%`;
      if (mark.start.y === mark.end.y) {
        line.style.width = `${Math.abs(mark.end.x - mark.start.x) / paper.width * 100}%`;
        line.style.height = '1px';
      } else {
        line.style.height = `${Math.abs(mark.end.y - mark.start.y) / paper.height * 100}%`;
        line.style.width = '1px';
      }
      sheet.append(line);
    }
  }
  element('page-label').textContent = `Sheet ${pageIndex + 1} of ${total}`;
  previousPage.disabled = pageIndex === 0;
  nextPage.disabled = pageIndex >= total - 1;
}

function render() {
  renderList();
  renderEditor();
  renderSheet();
  const { paper } = layout;
  const pageCount = printPageCount(layout, photos.length);
  element('finished-size').textContent = finishedSize();
  element('paper-description').textContent = paper.label + ' portrait';
  element('layout-description').textContent = paper.cardsPerPage === 2
    ? 'Two Polaroids per sheet, ready to cut out.'
    : layout.card.width < CARD.width
      ? 'One Polaroid per sheet, scaled to fit with crop marks.'
      : 'One Polaroid per sheet, ready to cut out.';
  element('printing-instructions').textContent = 'Choose Actual size (100%) and ' + paper.label + " photo paper in your PDF viewer. Don't select Fit to page.";
  paperSelect.disabled = exporting;
  element('header-summary').textContent = photos.length
    ? `${photos.length} ${photos.length === 1 ? 'photo' : 'photos'} · ${pageCount} ${paper.label} ${pageCount === 1 ? 'sheet' : 'sheets'}`
    : 'No photos yet';
  exportButton.disabled = photos.length === 0 || loading || exporting;
  exportButton.textContent = exporting ? 'Preparing PDF…' : 'Download PDF ↓';
  fileInput.disabled = loading || exporting;
  dropZone.classList.toggle('disabled', loading || exporting);
}

async function addPhotos(files: File[]) {
  if (loading || exporting || files.length === 0) return;
  loading = true;
  status.textContent = `Loading ${files.length} ${files.length === 1 ? 'photo' : 'photos'}…`;
  render();
  const failed: string[] = [];
  let firstNewPhoto: Photo | undefined;
  try {
    for (const file of files) {
      try {
        const photo = await loadPhoto(file);
        photos.push(photo);
        firstNewPhoto ??= photo;
      } catch {
        failed.push(file.name);
      }
    }
    if (firstNewPhoto && !selectedId) {
      selectedId = firstNewPhoto.id;
      pageIndex = Math.floor(photos.indexOf(firstNewPhoto) / layout.paper.cardsPerPage);
    }
    status.textContent = failed.length ? `Couldn't open ${failed.join(', ')}. Convert to JPG or PNG first.` : '';
  } finally {
    loading = false;
    fileInput.value = '';
    render();
  }
}

fileInput.addEventListener('change', () => void addPhotos(Array.from(fileInput.files ?? [])));
dropZone.addEventListener('keydown', event => {
  if (event.key === 'Enter' || event.key === ' ') {
    event.preventDefault();
    fileInput.click();
  }
});
dropZone.addEventListener('dragover', event => { event.preventDefault(); dropZone.classList.add('drag-over'); });
dropZone.addEventListener('dragleave', () => dropZone.classList.remove('drag-over'));
dropZone.addEventListener('drop', event => {
  event.preventDefault();
  dropZone.classList.remove('drag-over');
  void addPhotos(Array.from(event.dataTransfer?.files ?? []));
});

function updateCrop() {
  renderEditor();
  renderSheet();
}

for (const input of [zoom, horizontal, vertical]) {
  input.addEventListener('input', () => {
    const photo = selectedPhoto();
    if (!photo || exporting) return;
    photo.crop = { zoom: Number(zoom.value), horizontal: Number(horizontal.value), vertical: Number(vertical.value) };
    updateCrop();
  });
}

reset.addEventListener('click', () => {
  const photo = selectedPhoto();
  if (!photo) return;
  photo.crop = defaultCrop();
  updateCrop();
});

let drag: { pointerId: number; x: number; y: number; left: number; top: number } | null = null;

canvas.addEventListener('pointerdown', event => {
  const photo = selectedPhoto();
  if (!photo || exporting || event.button !== 0) return;
  const crop = cropRectangle(photo.source.naturalWidth, photo.source.naturalHeight, photo.crop);
  drag = { pointerId: event.pointerId, x: event.clientX, y: event.clientY, left: crop.left, top: crop.top };
  canvas.setPointerCapture(event.pointerId);
  canvas.classList.add('dragging');
});
canvas.addEventListener('pointermove', event => {
  const photo = selectedPhoto();
  if (!drag || !photo || drag.pointerId !== event.pointerId) return;
  const width = photo.source.naturalWidth;
  const height = photo.source.naturalHeight;
  const crop = cropRectangle(width, height, photo.crop);
  const scale = crop.width / canvas.getBoundingClientRect().width;
  if (width > crop.width) photo.crop.horizontal = clamp((drag.left - (event.clientX - drag.x) * scale) / (width - crop.width), 0, 1);
  if (height > crop.height) photo.crop.vertical = clamp((drag.top - (event.clientY - drag.y) * scale) / (height - crop.height), 0, 1);
  updateCrop();
});
for (const eventName of ['pointerup', 'pointercancel', 'lostpointercapture'] as const) {
  canvas.addEventListener(eventName, () => { drag = null; canvas.classList.remove('dragging'); });
}
canvas.addEventListener('keydown', event => {
  const photo = selectedPhoto();
  if (!photo || exporting || !['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(event.key)) return;
  event.preventDefault();
  const amount = event.shiftKey ? 0.1 : 0.02;
  if (event.key === 'ArrowLeft') photo.crop.horizontal = clamp(photo.crop.horizontal + amount, 0, 1);
  if (event.key === 'ArrowRight') photo.crop.horizontal = clamp(photo.crop.horizontal - amount, 0, 1);
  if (event.key === 'ArrowUp') photo.crop.vertical = clamp(photo.crop.vertical + amount, 0, 1);
  if (event.key === 'ArrowDown') photo.crop.vertical = clamp(photo.crop.vertical - amount, 0, 1);
  updateCrop();
});

paperSelect.addEventListener('change', () => {
  const size = paperSelect.value;
  if (exporting || !Object.hasOwn(PAPER_SIZES, size)) return;
  layout = getPrintLayout(size as PaperSize);
  const photo = selectedPhoto();
  pageIndex = photo ? Math.floor(photos.indexOf(photo) / layout.paper.cardsPerPage) : 0;
  render();
});

previousPage.addEventListener('click', () => { pageIndex -= 1; renderSheet(); });
nextPage.addEventListener('click', () => { pageIndex += 1; renderSheet(); });

exportButton.addEventListener('click', async () => {
  if (!photos.length || exporting || loading) return;
  exporting = true;
  status.textContent = '';
  render();
  try {
    downloadPdf(await createPrintPdf(photos, layout));
    status.textContent = 'Your print-ready PDF is ready.';
  } catch (error) {
    status.textContent = error instanceof Error ? error.message : 'PDF export failed. Please try again.';
  } finally {
    exporting = false;
    render();
  }
});

render();
