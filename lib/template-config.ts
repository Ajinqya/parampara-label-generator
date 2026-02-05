/**
 * Label Template Configuration
 * 
 * This file defines the template structure for label generation using 
 * the "blank template + text overlay" approach (Option A).
 * 
 * Templates are SVG files exported from Figma with dynamic text fields hidden.
 * The app draws text (date, price) at defined coordinates on top of the template.
 */

import { SkuId, BottleSize } from './types';

// =============================================================================
// FIGMA NODE IDS - Templates with hidden dynamic text
// =============================================================================

/**
 * Node IDs for label templates (with date/price text hidden)
 * These are from the "Let's perfect this" frame in Figma
 */
export const TEMPLATE_NODE_IDS: Partial<Record<SkuId, string>> = {
  // 1000mL templates (595x280px)
  'GNT-1000': '1451:17711',
  'MST-1000': '1451:17857',
  'SSM-1000': '1451:17858',
  'COCO-1000': '1451:17859',
  
  // 500mL templates (482x280px)
  'GNT-500': '1454:18467',
  'MST-500': '1454:18468',
  'SSM-500': '1454:18469',
  'COCO-500': '1454:18470',
  
  // 250mL templates (382x227px)
  'GNT-250': '1454:19054',
  'MST-250': '1454:19055',
  'SSM-250': '1454:19056',
  'COCO-250': '1454:19057',
  
  // Black Sesame (BLKSSM) templates
  'BLKSSM-1000': '1460:19760',
  'BLKSSM-500': '1460:19761',
  'BLKSSM-250': '1460:20069',
  
  // Hair oil templates
  'HAIR-250': '1454:19058',
};

// =============================================================================
// TEXT OVERLAY CONFIGURATION
// =============================================================================

/**
 * Text overlay positions relative to label origin (top-left corner)
 * Coordinates are in pixels, matching Figma's coordinate system
 */
export interface TextOverlayConfig {
  x: number;           // X position from left edge
  y: number;           // Y position from top edge (Figma coordinates)
  fontSize: number;    // Font size in pixels
  fontFamily: string;  // Font family name
  fontWeight: string;  // Font weight (e.g., 'bold', '700')
  color: string;       // Hex color code
  textAlign: 'left' | 'center' | 'right';
}

/**
 * Template configuration for each label size
 */
export interface TemplateConfig {
  width: number;
  height: number;
  dateOverlay: TextOverlayConfig;
  priceOverlay: TextOverlayConfig;
}

/**
 * 1L Label Template Configuration
 * Label size: 595 x 280 pixels
 * 
 * Text positions provided by user:
 * - Date: (478, 56)
 * - MRP: (478, 95)
 */
export const TEMPLATE_CONFIG_1L: TemplateConfig = {
  width: 595,
  height: 280,
  dateOverlay: {
    x: 478,
    y: 56,
    fontSize: 9.05,
    fontFamily: 'Manrope',
    fontWeight: 'bold',
    color: '#000000',
    textAlign: 'left',
  },
  priceOverlay: {
    x: 478,
    y: 95,
    fontSize: 9.05,
    fontFamily: 'Manrope',
    fontWeight: 'bold',
    color: '#000000',
    textAlign: 'left',
  },
};

/**
 * 500mL Label Template Configuration (placeholder)
 * Label size: 482 x 280 pixels
 */
export const TEMPLATE_CONFIG_500ML: TemplateConfig = {
  width: 482,
  height: 280,
  dateOverlay: {
    x: 374, // Approximate - adjust after Figma measurement
    y: 56,
    fontSize: 9.05,
    fontFamily: 'Manrope',
    fontWeight: 'bold',
    color: '#000000',
    textAlign: 'left',
  },
  priceOverlay: {
    x: 374,
    y: 95,
    fontSize: 9.05,
    fontFamily: 'Manrope',
    fontWeight: 'bold',
    color: '#000000',
    textAlign: 'left',
  },
};

/**
 * 250mL Label Template Configuration (placeholder)
 * Label size: 382 x 227 pixels
 */
export const TEMPLATE_CONFIG_250ML: TemplateConfig = {
  width: 382,
  height: 227,
  dateOverlay: {
    x: 294, // Approximate - adjust after Figma measurement
    y: 50,
    fontSize: 8,
    fontFamily: 'Manrope',
    fontWeight: 'bold',
    color: '#000000',
    textAlign: 'left',
  },
  priceOverlay: {
    x: 294,
    y: 88,
    fontSize: 8,
    fontFamily: 'Manrope',
    fontWeight: 'bold',
    color: '#000000',
    textAlign: 'left',
  },
};

/**
 * Get template configuration for a given bottle size
 */
export function getTemplateConfig(size: BottleSize): TemplateConfig {
  switch (size) {
    case '1000':
      return TEMPLATE_CONFIG_1L;
    case '500':
      return TEMPLATE_CONFIG_500ML;
    case '250':
      return TEMPLATE_CONFIG_250ML;
    default:
      return TEMPLATE_CONFIG_1L;
  }
}

// =============================================================================
// TEMPLATE FILE PATHS
// =============================================================================

/**
 * Get the local file path for a template
 * Templates are stored in /public/templates/
 */
export function getTemplatePath(skuId: SkuId, format: 'svg' | 'png' = 'svg'): string {
  return `/templates/${skuId}.${format}`;
}

/**
 * Get all available template SKU IDs
 */
export function getAvailableTemplates(): SkuId[] {
  return Object.keys(TEMPLATE_NODE_IDS) as SkuId[];
}

/**
 * Check if a template exists for a given SKU
 */
export function hasTemplate(skuId: SkuId): boolean {
  return skuId in TEMPLATE_NODE_IDS;
}

// =============================================================================
// FIGMA CONFIGURATION
// =============================================================================

export const FIGMA_FILE_KEY = 'MyITe5gBERBAdRC5f1b709';
export const FIGMA_FILE_NAME = 'Parampara-Assets';

/**
 * Build Figma API URL for exporting a node
 */
export function buildFigmaExportUrl(
  nodeId: string, 
  format: 'svg' | 'png' = 'svg',
  scale: number = 1
): string {
  return `https://api.figma.com/v1/images/${FIGMA_FILE_KEY}?ids=${nodeId}&format=${format}&scale=${scale}`;
}

// =============================================================================
// PRICE CONFIGURATION
// =============================================================================

/**
 * Default prices for each SKU (used when no custom price provided)
 */
export const DEFAULT_PRICES: Record<SkuId, string> = {
  'GNT-1000': '₹380/-',
  'MST-1000': '₹410/-',
  'SSM-1000': '₹560/-',
  'COCO-1000': '₹750/-',
  'GNT-500': '₹200/-',
  'MST-500': '₹215/-',
  'SSM-500': '₹290/-',
  'COCO-500': '₹380/-',
  'GNT-250': '₹110/-',
  'MST-250': '₹125/-',
  'SSM-250': '₹150/-',
  'COCO-250': '₹200/-',
  'HAIR-250': '₹150/-',
  // Add more as needed
} as Record<SkuId, string>;

/**
 * Format price string for label display
 */
export function formatPrice(price: string | number): string {
  const numPrice = typeof price === 'string' ? parseInt(price.replace(/[^\d]/g, ''), 10) : price;
  return `₹${numPrice}/-`;
}

/**
 * Format date string for label display (e.g., "March 2027")
 */
export function formatDate(dateString: string): string {
  if (!dateString) return '';
  
  // Handle YYYY-MM format
  const [year, month] = dateString.split('-');
  const monthNames = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December'
  ];
  const monthIndex = parseInt(month, 10) - 1;
  
  if (monthIndex >= 0 && monthIndex < 12) {
    return `${monthNames[monthIndex]} ${year}`;
  }
  
  return dateString;
}
