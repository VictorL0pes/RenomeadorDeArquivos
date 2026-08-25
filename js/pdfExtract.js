import * as pdfjsLib from 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/6.2.108/pdf.min.mjs';

pdfjsLib.GlobalWorkerOptions.workerSrc =
  'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/6.2.108/pdf.worker.min.mjs';

const MAX_PAGES_TO_SCAN = 3;
const THUMBNAIL_WIDTH = 160;
const OCR_RASTER_SCALE = 2;

export async function loadPdf(file) {
  const buffer = await file.arrayBuffer();
  const loadingTask = pdfjsLib.getDocument({ data: buffer });
  return loadingTask.promise;
}

export async function extractText(pdfDocument) {
  const pageCount = Math.min(pdfDocument.numPages, MAX_PAGES_TO_SCAN);
  const pageTexts = [];

  for (let pageNum = 1; pageNum <= pageCount; pageNum++) {
    const page = await pdfDocument.getPage(pageNum);
    const content = await page.getTextContent();
    const pageText = content.items.map((item) => item.str).join(' ');
    pageTexts.push(pageText);
  }

  return pageTexts.join('\n');
}

async function renderPageAtWidth(pdfDocument, pageNum, targetWidth) {
  const page = await pdfDocument.getPage(pageNum);
  const baseViewport = page.getViewport({ scale: 1 });
  const scale = targetWidth / baseViewport.width;
  const viewport = page.getViewport({ scale });

  const canvas = document.createElement('canvas');
  canvas.width = viewport.width;
  canvas.height = viewport.height;
  const context = canvas.getContext('2d');

  await page.render({ canvasContext: context, viewport }).promise;
  return canvas;
}

export async function renderThumbnail(pdfDocument) {
  const canvas = await renderPageAtWidth(pdfDocument, 1, THUMBNAIL_WIDTH);
  return canvas.toDataURL('image/png');
}

export async function renderPageForOcr(pdfDocument, pageNum) {
  const page = await pdfDocument.getPage(pageNum);
  const baseWidth = page.getViewport({ scale: 1 }).width;
  return renderPageAtWidth(pdfDocument, pageNum, baseWidth * OCR_RASTER_SCALE);
}

export function hasEmbeddedText(text) {
  return text.trim().length >= 20;
}
