'use client';

import { useEffect, useState } from 'react';
import { ProductType, BottleSize, SkuId } from '@/lib/types';
import { getTemplateConfig, getTemplatePath, formatDate, formatPrice } from '@/lib/template-config';

interface TemplateLabelPreviewProps {
  productType: ProductType;
  size: BottleSize;
  price: string;
  date: string;
  scale?: number;
}

/**
 * TemplateLabelPreview - Displays labels using local templates with text overlay
 * 
 * This renders EXACTLY what the PDF will look like:
 * - Uses template images from /public/templates/
 * - Overlays date and price text at the same coordinates as the PDF generator
 */
export default function TemplateLabelPreview({ 
  productType, 
  size, 
  price, 
  date, 
  scale = 1 
}: TemplateLabelPreviewProps) {
  const [imageLoaded, setImageLoaded] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const skuId: SkuId = `${productType}-${size}`;
  const templatePath = getTemplatePath(skuId, 'png');
  const config = getTemplateConfig(size);

  // Format the display values (same as PDF generator)
  const displayDate = formatDate(date);
  const displayPrice = formatPrice(price);

  useEffect(() => {
    // Check if template image exists
    const img = new Image();
    img.onload = () => {
      setImageLoaded(true);
      setError(null);
    };
    img.onerror = () => {
      setError('Template not synced');
      setImageLoaded(false);
    };
    img.src = templatePath;
  }, [templatePath]);

  if (error) {
    return (
      <div 
        className="bg-gray-50 border border-dashed border-gray-300 flex flex-col items-center justify-center"
        style={{ 
          width: config.width * scale, 
          height: config.height * scale 
        }}
      >
        <span className="text-xs text-gray-500 font-medium">{skuId}</span>
        <span className="text-xs text-gray-400 mt-1">Click &quot;Sync Templates&quot;</span>
      </div>
    );
  }

  if (!imageLoaded) {
    return (
      <div 
        className="bg-gray-100 animate-pulse flex items-center justify-center"
        style={{ 
          width: config.width * scale, 
          height: config.height * scale 
        }}
      >
        <span className="text-xs text-gray-400">Loading...</span>
      </div>
    );
  }

  return (
    <div 
      className="relative"
      style={{ 
        width: config.width * scale, 
        height: config.height * scale 
      }}
    >
      {/* Template image */}
      <img 
        src={templatePath}
        alt={`${productType} ${size}ml label`}
        className="absolute inset-0 w-full h-full object-contain"
        style={{ imageRendering: 'auto' }}
      />
      
      {/* Date overlay - positioned exactly like PDF generator */}
      <div
        className="absolute"
        style={{
          left: config.dateOverlay.x * scale,
          top: config.dateOverlay.y * scale,
          fontSize: config.dateOverlay.fontSize * scale,
          fontFamily: 'Manrope, sans-serif',
          fontWeight: 'bold',
          color: config.dateOverlay.color,
          lineHeight: 1,
        }}
      >
        {displayDate}
      </div>
      
      {/* Price overlay - positioned exactly like PDF generator */}
      <div
        className="absolute"
        style={{
          left: config.priceOverlay.x * scale,
          top: config.priceOverlay.y * scale,
          fontSize: config.priceOverlay.fontSize * scale,
          fontFamily: 'Manrope, sans-serif',
          fontWeight: 'bold',
          color: config.priceOverlay.color,
          lineHeight: 1,
        }}
      >
        {displayPrice}
      </div>
    </div>
  );
}
