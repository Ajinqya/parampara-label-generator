'use client';

import { useMemo } from 'react';
import TemplateLabelPreview from './TemplateLabelPreview';
import { SIZE_CONFIGS, getPageLayout, A4_WIDTH_PT, A4_HEIGHT_PT } from '@/lib/label-config';
import { getTemplateConfig } from '@/lib/template-config';
import { BottleSize, ProductType } from '@/lib/types';

// A4 dimensions in PDF points (also used by PDF generator)
const A4_WIDTH = A4_WIDTH_PT;
const A4_HEIGHT = A4_HEIGHT_PT;

interface LabelData {
  productType: ProductType;
  size: BottleSize;
  price: string;
  date: string;
}

interface A4PagePreviewProps {
  labels: LabelData[];
  scale?: number;
  showPageNumbers?: boolean;
  className?: string;
  singlePageMode?: boolean;
  pageSize?: BottleSize;
}

interface ExpandedLabel extends LabelData {
  id: string;
}

interface Page {
  pageNumber: number;
  size: BottleSize;
  labels: ExpandedLabel[];
}

export default function A4PagePreview({ 
  labels, 
  scale = 0.6, 
  showPageNumbers = true,
  className = '',
  singlePageMode = false,
  pageSize,
}: A4PagePreviewProps) {
  // Generate pages from labels
  const pages = useMemo(() => {
    // If singlePageMode, create a single page with the provided labels
    if (singlePageMode && pageSize) {
      const expandedLabels: ExpandedLabel[] = labels.map((label, idx) => ({
        ...label,
        id: `${label.productType}-${label.size}-${idx}`,
      }));
      return [{
        pageNumber: 1,
        size: pageSize,
        labels: expandedLabels,
      }];
    }

    // Group labels by size
    const labelsBySize: Record<BottleSize, ExpandedLabel[]> = {
      '1000': [],
      '500': [],
      '250': [],
    };

    labels.forEach((label, idx) => {
      labelsBySize[label.size].push({
        ...label,
        id: `${label.productType}-${label.size}-${idx}`,
      });
    });

    const allPages: Page[] = [];
    let pageNum = 1;

    // Process each size
    (['1000', '500', '250'] as BottleSize[]).forEach(size => {
      const sizeLabels = labelsBySize[size];
      if (sizeLabels.length === 0) return;

      const config = SIZE_CONFIGS[size];
      const labelsPerPage = config.labelsPerPage;

      for (let i = 0; i < sizeLabels.length; i += labelsPerPage) {
        allPages.push({
          pageNumber: pageNum++,
          size,
          labels: sizeLabels.slice(i, i + labelsPerPage),
        });
      }
    });

    return allPages;
  }, [labels, singlePageMode, pageSize]);

  if (labels.length === 0) {
    return (
      <div className={`flex flex-col items-center justify-center p-8 ${className}`}>
        <div 
          className="bg-white border-2 border-dashed border-gray-300 rounded-lg flex flex-col items-center justify-center text-gray-400"
          style={{
            width: A4_WIDTH * scale,
            height: A4_HEIGHT * scale,
          }}
        >
          <svg className="w-16 h-16 mb-4 opacity-50" fill="none" viewBox="0 0 24 24" strokeWidth={1} stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 14.25v-2.625a3.375 3.375 0 00-3.375-3.375h-1.5A1.125 1.125 0 0113.5 7.125v-1.5a3.375 3.375 0 00-3.375-3.375H8.25m2.25 0H5.625c-.621 0-1.125.504-1.125 1.125v17.25c0 .621.504 1.125 1.125 1.125h12.75c.621 0 1.125-.504 1.125-1.125V11.25a9 9 0 00-9-9z" />
          </svg>
          <p className="text-sm font-medium">No labels to preview</p>
          <p className="text-xs mt-1">Enter quantities to see the A4 page layout</p>
        </div>
      </div>
    );
  }

  // Render a single page
  const renderPage = (page: Page, showNumber: boolean, totalPages: number) => (
    <div key={page.pageNumber} className="relative">
      {/* Page number badge */}
      {showNumber && (
        <div className="absolute -top-3 left-1/2 -translate-x-1/2 bg-gray-800 text-white text-xs px-3 py-1 rounded-full z-10">
          Page {page.pageNumber} of {totalPages}
        </div>
      )}
      
      {/* A4 Page - scale the entire page uniformly */}
      <div
        className="bg-white rounded shadow-2xl relative"
        style={{
          width: A4_WIDTH * scale,
          height: A4_HEIGHT * scale,
          boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.25), 0 0 0 1px rgba(0, 0, 0, 0.05)',
        }}
      >
        {/* Inner container at full A4 size, then scaled down */}
        <div 
          className="origin-top-left relative"
          style={{ 
            width: A4_WIDTH, 
            height: A4_HEIGHT,
            transform: `scale(${scale})`,
          }}
        >
          {(() => {
            const layout = getPageLayout(page.size);
            const templateConfig = getTemplateConfig(page.size);

            return page.labels.map((label, idx) => {
              const position = layout.positions[idx];
              if (!position) return null;

              const rotation = position.rotation ?? 0; // clockwise degrees (matches CSS)
              const isRotated = Math.abs(rotation) % 180 !== 0;
              const placedWidth = isRotated ? templateConfig.height : templateConfig.width;
              const placedHeight = isRotated ? templateConfig.width : templateConfig.height;

              // Layout positions are in PDF coordinates (origin bottom-left).
              // Convert to DOM coordinates (origin top-left).
              const left = position.x;
              const top = A4_HEIGHT - position.y - placedHeight;

              return (
                <div
                  key={label.id}
                  style={{
                    position: 'absolute',
                    left,
                    top,
                    width: placedWidth,
                    height: placedHeight,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    overflow: 'hidden',
                  }}
                >
                  <div style={{ transform: `rotate(${rotation}deg)` }}>
                    <TemplateLabelPreview
                      productType={label.productType}
                      size={label.size}
                      price={label.price}
                      date={label.date}
                      scale={1}
                    />
                  </div>
                </div>
              );
            });
          })()}
        </div>
      </div>
      
      {/* Size indicator */}
      {!singlePageMode && (
        <div className="text-center mt-2 text-xs text-gray-500">
          {SIZE_CONFIGS[page.size].displayName} labels • {page.labels.length} of {SIZE_CONFIGS[page.size].labelsPerPage} slots used
        </div>
      )}
    </div>
  );

  return (
    <div className={`flex flex-col items-center gap-6 ${className}`}>
      {pages.map((page) => renderPage(page, showPageNumbers, pages.length))}
    </div>
  );
}
