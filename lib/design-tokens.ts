/**
 * Design Tokens for Label Generator
 * 
 * All spacing, sizing, and layout values in one place for quick iteration.
 * Values are in points/pixels at 72 DPI (1pt = 1px in Figma)
 * 
 * To iterate on design:
 * 1. Adjust values here
 * 2. See changes in real-time in the preview
 * 3. PDF will use the same values
 */

// ===========================================
// PAGE DIMENSIONS (A4 at 72 DPI)
// ===========================================
export const PAGE = {
  width: 595,      // A4 width in points
  height: 842,     // A4 height in points
  margin: 0,       // Page margin (set to 0 for edge-to-edge)
} as const;

// ===========================================
// 1L LABEL (595x280)
// ===========================================
export const LABEL_1L = {
  // Overall dimensions
  width: 595,
  height: 280,
  
  // Main padding
  paddingTop: 8,
  paddingBottom: 8,
  paddingLeft: 7,
  paddingRight: 0,
  
  // Left Section (Nutritional Facts)
  left: {
    width: 168.713,
    
    // Title styling
    titleFontSize: 11.885,
    titleLetterSpacing: 0.2377,
    subtitleFontSize: 5.943,
    titleToSubtitleGap: 2,
    subtitleToTableGap: 11,
    
    // Table styling
    tableCellFontSize: 6,
    tableCellPaddingX: 4,
    tableCellPaddingY: 2,
    tableValueColWidth: 42,
    tableBorderWidth: 0.2,
    
    // Health benefits
    iconSize: 13.161,
    benefitTextFontSize: 5,
    benefitLineHeight: 1.4,
    benefitIconToTextGap: 6,
    benefitRowGap: 3,
    tableTobenefitsGap: 11,
    
    // Note box
    noteBoxRadius: 4,
    noteBoxPaddingX: 6,
    noteBoxPaddingY: 4,
    noteFontSize: 5,
    benefitsToNoteGap: 12,
    
    // Caution bar
    cautionHeight: 'auto', // calculated from font + padding
    cautionPaddingY: 2,
    cautionFontSize: 5,
    noteToCautionGap: 12,
  },
  
  // Product Name Strip (vertical bar)
  productStrip: {
    width: 38,
    badgeHeight: 38,
    badgeFontSize: 18,
    nameFontSize: 22,
    nameLetterSpacing: 1.1,
  },
  
  // Center Section (Logo + Product Image)
  center: {
    vegIconSize: 10.874,
    
    logoWidth: 100, // Adjust for logo sizing
    logoHeight: 70,
    logoGap: 9,     // Gap below logo
    
    productImageWidth: 196.105,
    productImageHeight: 133.708,
    imageToNaturalGap: 14,
    
    naturalFontSize: 9.904,
  },
  
  // Divider Strip
  divider: {
    width: 14,
  },
  
  // Right Section (Details)
  right: {
    width: 117,
    padding: 8,
    
    // Detail box
    detailFontSize: 9.054,
    detailSmallFontSize: 6.724,
    detailLineGap: 4,
    detailBoxBorderWidth: 0.5,
    
    // Green banner
    bannerPaddingX: 4,
    bannerPaddingY: 2,
    bannerFontSize: 5.176,
    bannerLetterSpacing: 0.1553,
    
    // Manufacturer box
    mfgPadding: 4,
    mfgFontSize: 6.933,
    mfgLineGap: 6,
    mfgToFssaiGap: 14,
    
    // FSSAI
    fssaiWidth: 18.818,
    fssaiHeight: 8.985,
    fssaiNumFontSize: 5.489,
    
    // Contact
    contactFontSize: 8,
    contactLineGap: 4,
    
    // Section gaps (vertical spacing between boxes)
    sectionGap: 5.5,
  },
} as const;

// ===========================================
// 500mL LABEL (482x280)
// ===========================================
export const LABEL_500 = {
  width: 482,
  height: 280,
  // Scale factor from 1L
  scale: 482 / 595, // ~0.81
  // ... same structure as LABEL_1L with scaled values
} as const;

// ===========================================
// 250mL LABEL (382x227)
// ===========================================
export const LABEL_250 = {
  width: 382,
  height: 227,
  // Scale factor from 1L
  scale: 382 / 595, // ~0.64
  // ... same structure as LABEL_1L with scaled values
} as const;

// ===========================================
// PAGE LAYOUTS
// ===========================================
export const LAYOUTS = {
  // 1L: 3 labels stacked vertically, edge to edge
  '1000': {
    labelsPerPage: 3,
    startX: 0,
    startY: 0, // from top
    gapBetweenLabels: 0, // calculated: (842 - 280*3) / 2 = 1px gap
  },
  
  // 500mL: 3 labels stacked, centered horizontally
  '500': {
    labelsPerPage: 3,
    startX: (PAGE.width - 482) / 2, // ~56.5px from left
    startY: 0,
    gapBetweenLabels: 0,
  },
  
  // 250mL: 2x2 grid, rotated 90°
  '250': {
    labelsPerPage: 4,
    rotation: 90,
    // After rotation: 382 becomes height, 227 becomes width
    cols: 2,
    rows: 2,
    horizontalGap: (PAGE.width - 227 * 2) / 3,  // ~47px
    verticalGap: (PAGE.height - 382 * 2) / 3,   // ~26px
  },
} as const;

// ===========================================
// HELPER FUNCTIONS
// ===========================================

/**
 * Calculate how many labels fit on one page
 */
export function getLabelsPerPage(size: '1000' | '500' | '250'): number {
  return LAYOUTS[size].labelsPerPage;
}

/**
 * Get label dimensions for a size
 */
export function getLabelDimensions(size: '1000' | '500' | '250') {
  switch (size) {
    case '1000': return { width: LABEL_1L.width, height: LABEL_1L.height };
    case '500': return { width: LABEL_500.width, height: LABEL_500.height };
    case '250': return { width: LABEL_250.width, height: LABEL_250.height };
  }
}

/**
 * Check if labels fit on page (for validation)
 */
export function validateLayout(size: '1000' | '500' | '250'): { fits: boolean; overflow: number } {
  const dims = getLabelDimensions(size);
  const layout = LAYOUTS[size];
  
  if (size === '250') {
    // Rotated layout
    const totalWidth = 227 * 2; // rotated width
    const totalHeight = 382 * 2; // rotated height
    return {
      fits: totalWidth <= PAGE.width && totalHeight <= PAGE.height,
      overflow: Math.max(totalWidth - PAGE.width, totalHeight - PAGE.height, 0),
    };
  } else {
    // Vertical stack
    const totalHeight = dims.height * layout.labelsPerPage;
    return {
      fits: dims.width <= PAGE.width && totalHeight <= PAGE.height,
      overflow: Math.max(dims.width - PAGE.width, totalHeight - PAGE.height, 0),
    };
  }
}
