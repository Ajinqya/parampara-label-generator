'use client';

import TemplateLabelPreview from './TemplateLabelPreview';
import { BottleSize, ProductType } from '@/lib/types';

interface LabelPreviewProps {
  productType: ProductType;
  size: BottleSize;
  price: string;
  date: string;
  scale?: number;
}

/**
 * Backwards-compatible alias for the old LabelPreview.
 * The app now uses template-based rendering to match the generated PDF.
 */
export default function LabelPreview(props: LabelPreviewProps) {
  return <TemplateLabelPreview {...props} />;
}

