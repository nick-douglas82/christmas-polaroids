# Christmas Polaroids

A small, private, client-side photo-to-PDF tool. The original Christmas Polaroid
design was recovered from the provided print PDF. No original family photograph
or font file is included: the greeting is embedded as vector outlines.

## Use it

Open `dist/index.html` in a recent browser (Chrome, Brave, Safari or Firefox).
It is a self-contained HTML file, and it can run offline.

Add the photos, select each to zoom and reposition, then download the PDF.
The order in the photo list is the order in the final PDF. Use the up/down
buttons to change it. Images stay in browser memory and are not uploaded or
saved automatically. Keep the downloaded PDF before closing the page.

Use JPEG or PNG if your browser cannot decode an image such as an HEIC photo.

## Print

- Portrait A4: 210 × 297 mm.
- Finished cards: 101 × 121 mm, with an 81 × 81 mm photograph.
- Two cards per page; a batch of seven creates four pages.
- Individual crop marks, original vector lettering, RGB images.
- Choose Actual Size / 100% in the PDF viewer and disable Fit to Page.
- Print a test sheet and measure the cut marks before printing the whole batch.

## Develop or deploy

The project uses vanilla TypeScript, Vite, and pdf-lib, with no server.

Requires Node.js 22.13+ (Node.js 24 recommended).

```sh
npm ci
npm test
npm run dev
npm run build
```

The build produces a single self-contained `dist/index.html`. For Cloudflare
Pages, use `npm run build` as the build command and `dist` as the output directory.
There is no backend, database, API key, account or external service.

## Tests

The unit tests cover crop geometry, paper fitting, crop marks, DPI and batch
pagination. The production build was also tested offline in Chromium with
seven synthetic photos: import, zoom, drag, reset, reorder, preview pagination,
PDF download and deletion. The downloaded PDF was reopened and rendered to
verify four A4 pages, their 81 mm RGB images and all cutting marks.
# christmas-polaroids
