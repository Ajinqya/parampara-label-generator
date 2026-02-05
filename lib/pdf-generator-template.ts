/**
 * Template-based PDF Generator
 * 
 * Generates print-ready PDFs using local SVG/PNG templates with dynamic text overlay.
 * This is the "Option A" approach - blank templates + text overlay.
 * 
 * Features:
 * - Uses locally stored templates (no Figma API calls during generation)
 * - Overlays dynamic text (date, price) at predefined coordinates
 * - Supports high-quality print output (300+ DPI)
 * - Fast generation - templates are pre-rendered
 */

import { PDFDocument, PDFFont, PDFPage, rgb, PDFImage, degrees } from 'pdf-lib';
import fontkit from '@pdf-lib/fontkit';
import { SkuInput, BottleSize, SkuId } from './types';
import { 
  getTemplateConfig, 
  getTemplatePath, 
  hasTemplate,
  formatDate,
  formatPrice,
  TemplateConfig,
  TextOverlayConfig,
} from './template-config';
import { 
  SIZE_CONFIGS, 
  SKU_CONFIGS_MAP, 
  A4_WIDTH_PT, 
  A4_HEIGHT_PT,
  getPageLayout,
  DEFAULT_PRICES,
} from './label-config';

// =============================================================================
// HELPERS
// =============================================================================

/**
 * Fetch binary data from a URL
 */
async function fetchBytes(url: string): Promise<Uint8Array> {
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`Failed to fetch ${url}: ${response.statusText}`);
  }
  const arrayBuffer = await response.arrayBuffer();
  return new Uint8Array(arrayBuffer);
}

/**
 * Convert hex color to RGB (0-1 range)
 */
function hexToRgb(hex: string): { r: number; g: number; b: number } {
  const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
  if (!result) return { r: 0, g: 0, b: 0 };
  return {
    r: parseInt(result[1], 16) / 255,
    g: parseInt(result[2], 16) / 255,
    b: parseInt(result[3], 16) / 255,
  };
}

// =============================================================================
// TEXT OVERLAY
// =============================================================================

/**
 * Draw text overlay on a label at the specified position.
 * Supports rotation (clockwise degrees, matching CSS preview).
 */
function drawTextOverlay(
  page: PDFPage,
  text: string,
  config: TextOverlayConfig,
  position: { x: number; y: number; rotation?: number },
  templateConfig: TemplateConfig,
  font: PDFFont,
): void {
  const color = hexToRgb(config.color);
  const rotationCw = position.rotation ?? 0; // clockwise degrees (matches preview)

  // Convert from Figma coordinates (origin top-left, Y down)
  // to label-local coordinates (origin bottom-left, Y up).
  const px = config.x;
  const py = templateConfig.height - config.y - config.fontSize;

  // No rotation (fast path)
  if (rotationCw % 360 === 0) {
    page.drawText(text, {
      x: position.x + px,
      y: position.y + py,
      size: config.fontSize,
      font,
      color: rgb(color.r, color.g, color.b),
    });
    return;
  }

  // Rotation support (currently used for 250mL = 90deg clockwise)
  if (rotationCw % 360 === 90 || rotationCw % 360 === -270) {
    // We rotate clockwise in preview, which is counter-clockwise negative in PDF coords.
    const pdfRotate = degrees(-90);

    // For a clockwise -90deg rotation around (drawX, drawY),
    // the unrotated label (w x h) ends up with bbox (h x w)
    // spanning y in [drawY - w, drawY]. So to place bbox bottom at position.y:
    // drawY = position.y + w.
    const drawX = position.x;
    const drawY = position.y + templateConfig.width; // w

    // Transform point (px, py) under -90deg rotation about origin:
    // (x', y') = (py, -px) then translate by (drawX, drawY)
    const x = drawX + py;
    const y = drawY - px;

    page.drawText(text, {
      x,
      y,
      size: config.fontSize,
      font,
      color: rgb(color.r, color.g, color.b),
      rotate: pdfRotate,
    });
    return;
  }

  // Fallback: draw without rotation to avoid silent failure
  page.drawText(text, {
    x: position.x + px,
    y: position.y + py,
    size: config.fontSize,
    font,
    color: rgb(color.r, color.g, color.b),
  });
}

// =============================================================================
// LABEL ENTRY
// =============================================================================

interface LabelEntry {
  skuId: SkuId;
  size: BottleSize;
  date: string;      // Formatted date string (e.g., "March 2027")
  price: string;     // Formatted price string (e.g., "₹380/-")
}

/**
 * Expand SKU inputs into individual label entries
 */
function expandSkuInputs(inputs: SkuInput[]): LabelEntry[] {
  const entries: LabelEntry[] = [];

  for (const input of inputs) {
    if (input.quantity <= 0) continue;

    const config = SKU_CONFIGS_MAP[input.skuId];
    if (!config) continue;

    // Format date and price
    const formattedDate = formatDate(input.date);
    const formattedPrice = input.price 
      ? formatPrice(input.price) 
      : formatPrice(DEFAULT_PRICES[config.size][config.productType]);

    for (let i = 0; i < input.quantity; i++) {
      entries.push({
        skuId: input.skuId,
        size: config.size,
        date: formattedDate,
        price: formattedPrice,
      });
    }
  }

  return entries;
}

// =============================================================================
// MAIN PDF GENERATOR
// =============================================================================

export interface GeneratePdfOptions {
  /** Use PNG templates instead of SVG (better compatibility) */
  usePng?: boolean;
}

/**
 * Generate PDF using local templates with text overlay
 * 
 * @param inputs - Array of SKU inputs with quantities
 * @param options - Generation options
 * @returns PDF bytes
 */
export async function generatePdfWithTemplates(
  inputs: SkuInput[],
  options: GeneratePdfOptions = {}
): Promise<Uint8Array> {
  const { usePng = true } = options; // Default to PNG for better compatibility

  // Filter active inputs and enforce stable ordering (improves cutting)
  const sizeOrder: Record<BottleSize, number> = { '1000': 0, '500': 1, '250': 2 };
  const activeInputs = inputs
    .filter(input => input.quantity > 0)
    .slice()
    .sort((a, b) => {
      const sd = sizeOrder[a.size] - sizeOrder[b.size];
      if (sd !== 0) return sd;
      return a.skuId.localeCompare(b.skuId);
    });
  
  if (activeInputs.length === 0) {
    throw new Error('No labels to generate');
  }

  // Check which templates are available
  const uniqueSkuIds = [...new Set(activeInputs.map(i => i.skuId))];
  const missingTemplates = uniqueSkuIds.filter(id => !hasTemplate(id));
  
  if (missingTemplates.length > 0) {
    throw new Error(
      `Templates not available for: ${missingTemplates.join(', ')}. ` +
      `Please sync templates first using the "Sync Templates" button.`
    );
  }

  // Create PDF document
  const pdfDoc = await PDFDocument.create();
  pdfDoc.registerFontkit(fontkit);

  // Load Manrope Bold font for text overlays
  let boldFont: PDFFont;
  try {
    const fontBytes = await fetchBytes('/fonts/Manrope-Bold.ttf');
    boldFont = await pdfDoc.embedFont(fontBytes);
  } catch (error) {
    console.error('Failed to load Manrope Bold font:', error);
    throw new Error('Failed to load font. Make sure Manrope-Bold.ttf is in /public/fonts/');
  }

  // Load and embed all required templates
  const format = usePng ? 'png' : 'svg';
  const templateImages: Record<SkuId, PDFImage> = {} as Record<SkuId, PDFImage>;

  for (const skuId of uniqueSkuIds) {
    const templatePath = getTemplatePath(skuId, format);
    try {
      const templateBytes = await fetchBytes(templatePath);
      
      if (format === 'png') {
        templateImages[skuId] = await pdfDoc.embedPng(templateBytes);
      } else {
        // SVG needs to be converted - for now, throw an error
        // In the future, we could use svg2pdf or canvas conversion
        throw new Error('SVG templates not yet supported. Please use PNG format.');
      }
    } catch (error) {
      console.error(`Failed to load template for ${skuId}:`, error);
      throw new Error(
        `Failed to load template for ${skuId}. ` +
        `Please run template sync first.`
      );
    }
  }

  // Expand inputs to individual labels
  const allLabels = expandSkuInputs(activeInputs);

  // Group labels by size for efficient page layout
  const labelsBySize: Record<BottleSize, LabelEntry[]> = {
    '1000': [],
    '500': [],
    '250': [],
  };

  for (const label of allLabels) {
    labelsBySize[label.size].push(label);
  }

  // Generate pages for each size
  for (const size of ['1000', '500', '250'] as BottleSize[]) {
    const labels = labelsBySize[size];
    if (labels.length === 0) continue;

    const sizeConfig = SIZE_CONFIGS[size];
    const templateConfig = getTemplateConfig(size);
    const layout = getPageLayout(size);
    const labelsPerPage = sizeConfig.labelsPerPage;

    // Process labels in batches (one page at a time)
    for (let i = 0; i < labels.length; i += labelsPerPage) {
      const page = pdfDoc.addPage([A4_WIDTH_PT, A4_HEIGHT_PT]);
      const batch = labels.slice(i, i + labelsPerPage);

      for (let j = 0; j < batch.length; j++) {
        const label = batch[j];
        const position = layout.positions[j];
        if (!position) continue;

        const templateImage = templateImages[label.skuId];
        if (!templateImage) continue;

        // Draw the template image (apply rotation to match preview)
        const rotationCw = position.rotation ?? 0; // clockwise degrees (matches preview)
        if (rotationCw % 360 === 90 || rotationCw % 360 === -270) {
          // Preview uses clockwise rotation; PDF uses CCW-positive, so rotate -90.
          // Place the rotated bbox bottom-left at (position.x, position.y).
          page.drawImage(templateImage, {
            x: position.x,
            y: position.y + templateConfig.width, // translate to keep bbox in place
            width: templateConfig.width,
            height: templateConfig.height,
            rotate: degrees(-90),
          });
        } else {
          page.drawImage(templateImage, {
            x: position.x,
            y: position.y,
            width: templateConfig.width,
            height: templateConfig.height,
          });
        }

        // Draw date overlay
        if (label.date) {
          drawTextOverlay(
            page,
            label.date,
            templateConfig.dateOverlay,
            position,
            templateConfig,
            boldFont,
          );
        }

        // Draw price overlay
        if (label.price) {
          drawTextOverlay(
            page,
            label.price,
            templateConfig.priceOverlay,
            position,
            templateConfig,
            boldFont,
          );
        }
      }
    }
  }

  // Save and return PDF bytes
  return pdfDoc.save();
}

/**
 * Check if all required templates are available locally
 */
export async function checkTemplatesAvailable(skuIds: SkuId[]): Promise<{
  available: boolean;
  missing: SkuId[];
}> {
  const missing: SkuId[] = [];

  for (const skuId of skuIds) {
    if (!hasTemplate(skuId)) {
      missing.push(skuId);
      continue;
    }

    // Check if file actually exists
    const templatePath = getTemplatePath(skuId, 'png');
    try {
      const response = await fetch(templatePath, { method: 'HEAD' });
      if (!response.ok) {
        missing.push(skuId);
      }
    } catch {
      missing.push(skuId);
    }
  }

  return {
    available: missing.length === 0,
    missing,
  };
}

/**
 * Download PDF utility
 */
export function downloadPdf(pdfBytes: Uint8Array, filename: string): void {
  // Make a copy to ensure an ArrayBuffer-backed Uint8Array (fixes TS/DOM BlobPart typing)
  const bytes = new Uint8Array(pdfBytes);
  const blob = new Blob([bytes], { type: 'application/pdf' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
