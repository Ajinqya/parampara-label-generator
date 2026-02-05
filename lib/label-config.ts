import { Product, ProductType, SizeConfig, BottleSize, SkuConfig, SkuId, PageLayout, LabelPosition } from './types';

// Product color schemes from Figma
export const PRODUCT_COLORS: Record<ProductType, { primary: string; secondary: string }> = {
  GNT: { primary: '#AF5A7D', secondary: '#8B2E51' },   // Mauve/Maroon
  MST: { primary: '#F9AE42', secondary: '#A4752A' },   // Golden/Dark Gold
  SSM: { primary: '#EC6534', secondary: '#B34D27' },   // Orange/Rust
  COCO: { primary: '#00B7B6', secondary: '#008283' },  // Teal/Dark Teal
  HAIR: { primary: '#B51815', secondary: '#8F1505' },  // Red/Maroon (from Figma)
  BLKSSM: { primary: '#1A1A1A', secondary: '#333333' }, // Black/Dark Gray
};

// Brand colors
export const BRAND_COLORS = {
  green: '#019147',
  darkGreen: '#026938',
  lightGreen: '#1F7F3D',
  brown: '#714822',
  orange: '#F49021',
  red: '#D22B28',
  gray: '#E4E5E5',
  darkGray: '#5A595C',
  black: '#000000',
  white: '#FFFFFF',
};

// Product definitions
export const PRODUCTS: Record<ProductType, Product> = {
  GNT: {
    type: 'GNT',
    name: 'Groundnut Oil',
    color: PRODUCT_COLORS.GNT.primary,
  },
  MST: {
    type: 'MST',
    name: 'Mustard Oil',
    color: PRODUCT_COLORS.MST.primary,
  },
  SSM: {
    type: 'SSM',
    name: 'Sesame Oil',
    color: PRODUCT_COLORS.SSM.primary,
  },
  COCO: {
    type: 'COCO',
    name: 'Coconut Oil',
    color: PRODUCT_COLORS.COCO.primary,
  },
  HAIR: {
    type: 'HAIR',
    name: 'Hair Oil',
    color: PRODUCT_COLORS.HAIR.primary,
  },
  BLKSSM: {
    type: 'BLKSSM',
    name: 'Black Sesame Oil',
    color: PRODUCT_COLORS.BLKSSM.primary,
  },
};

// Nutritional facts per 100g for each product type
export interface NutritionalFacts {
  energy: string;
  saturatedFat: string;
  monounsaturatedFat: string;
  polyunsaturatedFat: string;
  transFat: string;
  cholesterol: string;
  carbohydrates: string;
  protein: string;
}

export const NUTRITIONAL_FACTS: Record<ProductType, NutritionalFacts | null> = {
  GNT: {
    energy: '899',
    saturatedFat: '18.25',
    monounsaturatedFat: '59.95',
    polyunsaturatedFat: '21.67',
    transFat: '0',
    cholesterol: '0',
    carbohydrates: '0',
    protein: '<0.5',
  },
  MST: {
    energy: '899',
    saturatedFat: '12.95',
    monounsaturatedFat: '62.97',
    polyunsaturatedFat: '23.96',
    transFat: '0',
    cholesterol: '0',
    carbohydrates: '0',
    protein: '0',
  },
  SSM: {
    energy: '899',
    saturatedFat: '14.84',
    monounsaturatedFat: '39.95',
    polyunsaturatedFat: '41.92',
    transFat: '0',
    cholesterol: '0',
    carbohydrates: '0',
    protein: '0',
  },
  COCO: {
    energy: '900',
    saturatedFat: '86.9',
    monounsaturatedFat: '6.9',
    polyunsaturatedFat: '1.9',
    transFat: '0',
    cholesterol: '0',
    carbohydrates: '0',
    protein: '0',
  },
  HAIR: null, // Hair oil is not for consumption, no nutritional facts
  BLKSSM: {
    energy: '884',
    saturatedFat: '14.2',
    monounsaturatedFat: '39.7',
    polyunsaturatedFat: '41.7',
    transFat: '0',
    cholesterol: '0',
    carbohydrates: '0',
    protein: '0',
  },
};

// A4 page dimensions in mm
export const A4_WIDTH_MM = 210;
export const A4_HEIGHT_MM = 297;

// Label dimensions in pixels (from Figma)
export const LABEL_DIMENSIONS_PX: Record<BottleSize, { width: number; height: number }> = {
  '1000': { width: 595, height: 280 },
  '500': { width: 482, height: 280 },
  '250': { width: 382, height: 227 },
};

// Size configurations with actual label dimensions
// Converting Figma pixels to points (1px = 1pt at 72 DPI)
export const SIZE_CONFIGS: Record<BottleSize, SizeConfig> = {
  '1000': {
    size: '1000',
    displayName: '1L',
    labelsPerPage: 3,
    labelWidth: 595, // in points (same as Figma pixels at 72dpi)
    labelHeight: 280,
    layout: 'vertical',
    rotation: 0,
  },
  '500': {
    size: '500',
    displayName: '500mL',
    labelsPerPage: 3,
    labelWidth: 482,
    labelHeight: 280,
    layout: 'vertical',
    rotation: 0,
  },
  '250': {
    size: '250',
    displayName: '250mL',
    labelsPerPage: 4,
    labelWidth: 382,
    labelHeight: 227,
    layout: 'grid',
    rotation: 90, // Rotated 90 degrees for 2x2 grid
  },
};

// Default prices for each size (in INR)
export const DEFAULT_PRICES: Record<BottleSize, Record<ProductType, string>> = {
  '1000': {
    GNT: '380',
    MST: '410',
    SSM: '560',
    COCO: '750',
    HAIR: '500',
    BLKSSM: '560', // Black Sesame - update with actual price
  },
  '500': {
    GNT: '200',
    MST: '215',
    SSM: '290',
    COCO: '380',
    HAIR: '280',
    BLKSSM: '290', // Black Sesame - update with actual price
  },
  '250': {
    GNT: '110',
    MST: '125',
    SSM: '150',
    COCO: '200',
    HAIR: '150',
    BLKSSM: '150', // Black Sesame - update with actual price
  },
};

// Default weights for each size (in grams)
export const DEFAULT_WEIGHTS: Record<BottleSize, Record<ProductType, string>> = {
  '1000': {
    GNT: '910',
    MST: '900',
    SSM: '916',
    COCO: '928',
    HAIR: '900',
    BLKSSM: '916', // Same as regular sesame
  },
  '500': {
    GNT: '455',
    MST: '452',
    SSM: '458',
    COCO: '455',
    HAIR: '450',
    BLKSSM: '458', // Same as regular sesame
  },
  '250': {
    GNT: '232',
    MST: '232',
    SSM: '230',
    COCO: '232',
    HAIR: '225',
    BLKSSM: '230', // Same as regular sesame
  },
};

// Asset paths
export const ASSETS = {
  logo: '/assets/logo.png',
  fssai: '/assets/fssai.png',
  veg: '/assets/veg.png',
  icons: {
    leaf: '/assets/icon-leaf.png',
    hdl: '/assets/icon-hdl.png',
    heart: '/assets/icon-heart.png',
  },
  products: {
    GNT: '/assets/gnt-product.png',
    MST: '/assets/mst-product.png',
    SSM: '/assets/ssm-product.png',
    COCO: '/assets/coco-product.png',
    HAIR: '/assets/hair-product.png',
    BLKSSM: '/assets/ssm-product.png', // Using SSM image for now
  },
};

// Font paths
export const FONTS = {
  regular: '/fonts/Manrope-Regular.ttf',
  medium: '/fonts/Manrope-Medium.ttf',
  semiBold: '/fonts/Manrope-SemiBold.ttf',
  bold: '/fonts/Manrope-Bold.ttf',
  extraBold: '/fonts/Manrope-ExtraBold.ttf',
};

// Static text content
export const STATIC_TEXT = {
  nutritionalFactsTitle: 'NUTRITIONAL FACTS',
  nutritionalFactsSubtitle: 'Approximate composition per 100gm',
  healthBenefits: [
    {
      icon: 'leaf',
      text: 'Wooden churned oil processed at 40°C - 50°C retains the original natural contents (Nutrients and Minerals)',
    },
    {
      icon: 'hdl',
      text: 'Human body needs high density lipoprotein (HDL) which is present in cold pressed oil.',
    },
    {
      icon: 'heart',
      text: 'Pure wooden churned oil reduces the risk of heart attack, blockages, kidney failure, arthritis, diabetes and brain damage.',
    },
  ],
  note: 'Note: As this oil is not filtered using any chemical solvents, oil seed particles might settle down at the bottom of the container which is completely natural and safe for consumption',
  caution: 'Caution: Do not transfer oil to a used or unclean container',
  natural: '100% NATURAL',
  bestBefore: 'BEST BEFORE 12 MONTHS FROM PACKING',
  chooseHealth: 'CHOOSE HEALTH OVER ANYTHING',
  manufacturer: {
    label: 'Manufactured by',
    company: 'Parampara Cold Pressed Oil Pvt. Ltd.',
    address: 'Bhopal 462026',
  },
  fssaiNumber: '21419010002490',
  phone: '+91 6261 867 936',
  website: 'paramparaoils.in',
  netWeight: 'Net Weight',
  bestToUseBy: 'Best to use by',
  mrp: 'Maximum Retail Price',
  mrpSubtext: '(Inclusive of all taxes)',
};

// Generate all SKU configurations
export function generateSkuConfigs(): SkuConfig[] {
  const skus: SkuConfig[] = [];
  const productTypes: ProductType[] = ['GNT', 'MST', 'SSM', 'COCO', 'HAIR', 'BLKSSM'];
  const sizes: BottleSize[] = ['1000', '500', '250'];

  for (const productType of productTypes) {
    for (const size of sizes) {
      const skuId: SkuId = `${productType}-${size}`;
      skus.push({
        skuId,
        productType,
        size,
        productName: PRODUCTS[productType].name,
        defaultPrice: DEFAULT_PRICES[size][productType],
        defaultWeight: DEFAULT_WEIGHTS[size][productType],
        imagePath: `/labels/${productType}-${size}.png`, // Keep for fallback
      });
    }
  }

  return skus;
}

// A4 dimensions in points (72 points per inch, A4 is 8.27 x 11.69 inches)
export const A4_WIDTH_PT = 595.28;
export const A4_HEIGHT_PT = 841.89;

// Get page layouts for each size (positions in points)
export function getPageLayout(size: BottleSize): PageLayout {
  const config = SIZE_CONFIGS[size];
  const positions: LabelPosition[] = [];

  if (size === '1000') {
    // 3 labels stacked vertically, full width
    const labelHeight = config.labelHeight;
    for (let i = 0; i < 3; i++) {
      positions.push({
        x: 0,
        y: A4_HEIGHT_PT - (i + 1) * labelHeight, // PDF y is from bottom
        rotation: 0,
      });
    }
  } else if (size === '500') {
    // 3 labels stacked vertically, centered horizontally
    const labelHeight = config.labelHeight;
    const startX = (A4_WIDTH_PT - config.labelWidth) / 2;
    for (let i = 0; i < 3; i++) {
      positions.push({
        x: startX,
        y: A4_HEIGHT_PT - (i + 1) * labelHeight,
        rotation: 0,
      });
    }
  } else if (size === '250') {
    // 2x2 grid with 90 degree rotation
    // After rotation: width becomes height (382 -> height), height becomes width (227 -> width)
    const rotatedWidth = config.labelHeight; // 227
    const rotatedHeight = config.labelWidth; // 382
    
    // Calculate gaps for centering
    const hGap = (A4_WIDTH_PT - 2 * rotatedWidth) / 3;
    const vGap = (A4_HEIGHT_PT - 2 * rotatedHeight) / 3;
    
    // Top row (PDF coordinates: higher y values are at top when viewing)
    positions.push({ x: hGap, y: A4_HEIGHT_PT - vGap - rotatedHeight, rotation: 90 });
    positions.push({ x: 2 * hGap + rotatedWidth, y: A4_HEIGHT_PT - vGap - rotatedHeight, rotation: 90 });
    // Bottom row
    positions.push({ x: hGap, y: vGap, rotation: 90 });
    positions.push({ x: 2 * hGap + rotatedWidth, y: vGap, rotation: 90 });
  }

  return { size, positions };
}

// Calculate total pages needed for a given quantity and size
export function calculatePagesNeeded(quantity: number, size: BottleSize): number {
  const config = SIZE_CONFIGS[size];
  return Math.ceil(quantity / config.labelsPerPage);
}

// Get all SKU configs as a lookup object
export const SKU_CONFIGS = generateSkuConfigs();
export const SKU_CONFIGS_MAP: Record<SkuId, SkuConfig> = Object.fromEntries(
  SKU_CONFIGS.map(sku => [sku.skuId, sku])
) as Record<SkuId, SkuConfig>;
