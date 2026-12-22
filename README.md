# Christmas Polaroids

100% vibe coded!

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

- Select A4 (210 × 297 mm), 7 × 5″ (127 × 177.8 mm), or 6 × 4″ (101.6 × 152.4 mm) portrait paper.
- A4 fits two original 101 × 121 mm cards per sheet; 7 × 5″ fits one at the original size.
- 6 × 4″ fits one proportionally reduced card (83.6 × 100.2 mm), leaving room for crop marks and a 3 mm paper margin.
- Seven photos produce four A4 pages or seven pages on either photo-paper size.
- The selected paper size applies to the live preview, print resolution estimate and exported PDF.
- Individual crop marks, original vector lettering, RGB images.
- Choose Actual Size / 100% in the PDF viewer and disable Fit to Page.
- Select the matching paper size in the printer settings. Print a test sheet to confirm your printer can reproduce the crop marks before printing the whole batch.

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

The unit tests cover crop geometry, paper fitting, proportional scaling, crop
marks, DPI and pagination for all three paper formats. The production build
was also tested offline in Chromium with seven synthetic photos, switching
formats without losing the crop, downloading each PDF, reordering and removing
photos. The exported PDFs were reopened and rendered to verify page dimensions,
image dimensions, page counts and cutting marks for each format.
