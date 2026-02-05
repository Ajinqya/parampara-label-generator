// Product types for Parampara oils
export type ProductType = 'GNT' | 'MST' | 'SSM' | 'COCO' | 'HAIR' | 'BLKSSM';

// Available bottle sizes
export type BottleSize = '250' | '500' | '1000';

// SKU identifier combining product type and size
export type SkuId = `${ProductType}-${BottleSize}`;

// Product information
export interface Product {
  type: ProductType;
  name: string;
  color: string; // Theme color for the product
}

// Size configuration
export interface SizeConfig {
  size: BottleSize;
  displayName: string;
  labelsPerPage: number;
  labelWidth: number; // in mm
  labelHeight: number; // in mm
  layout: 'vertical' | 'grid';
  rotation: number; // degrees
}

// Individual SKU data entered by user
export interface SkuInput {
  skuId: SkuId;
  productType: ProductType;
  size: BottleSize;
  price: string;
  date: string;
  /** Number of A4 sheets to print for this SKU (space-optimized input mode) */
  sheets: number;
  /** Derived: sheets * labelsPerPage */
  quantity: number;
}

// Complete SKU configuration including static info
export interface SkuConfig {
  skuId: SkuId;
  productType: ProductType;
  size: BottleSize;
  productName: string;
  defaultPrice: string;
  defaultWeight: string;
  imagePath: string;
}

// State for the entire form
export interface FormState {
  skus: Record<SkuId, SkuInput>;
  globalDate: string;
}

// PDF generation options
export interface PdfGenerationOptions {
  skus: SkuInput[];
  pageSize: 'A4';
}

// Label position on a page
export interface LabelPosition {
  x: number; // mm from left
  y: number; // mm from top
  rotation: number; // degrees
}

// Page layout configuration
export interface PageLayout {
  size: BottleSize;
  positions: LabelPosition[];
}
