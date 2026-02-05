'use client';

import { useSearchParams } from 'next/navigation';
import { Suspense } from 'react';
import TemplateLabelPreview from '@/components/TemplateLabelPreview';
import { SIZE_CONFIGS } from '@/lib/label-config';
import { BottleSize, ProductType } from '@/lib/types';

interface LabelData {
  productType: ProductType;
  size: BottleSize;
  price: string;
  date: string;
  quantity: number;
}

// A4 dimensions in pixels at 72 DPI (matches PDF points and Figma design)
// This ensures 1L labels (595px wide) span the full page width
const A4_WIDTH_PX = 595;
const A4_HEIGHT_PX = 842;

function PrintContent() {
  const searchParams = useSearchParams();
  const dataParam = searchParams.get('data');
  
  if (!dataParam) {
    return (
      <div className="p-8 text-center">
        <p className="text-red-500">No label data provided</p>
      </div>
    );
  }

  let labels: LabelData[] = [];
  try {
    labels = JSON.parse(decodeURIComponent(dataParam));
  } catch {
    return (
      <div className="p-8 text-center">
        <p className="text-red-500">Invalid label data</p>
      </div>
    );
  }

  // Expand labels into individual entries and group by size
  interface ExpandedLabel {
    productType: ProductType;
    size: BottleSize;
    price: string;
    date: string;
  }

  const expandedLabels: ExpandedLabel[] = [];
  labels.forEach(label => {
    for (let i = 0; i < label.quantity; i++) {
      expandedLabels.push({
        productType: label.productType,
        size: label.size,
        price: label.price,
        date: label.date,
      });
    }
  });

  // Group by size
  const labelsBySize: Record<BottleSize, ExpandedLabel[]> = {
    '1000': [],
    '500': [],
    '250': [],
  };

  expandedLabels.forEach(label => {
    labelsBySize[label.size].push(label);
  });

  // Generate pages
  const pages: React.ReactNode[] = [];

  // Process each size - 1L and 500mL first (3 per page, stacked vertically)
  (['1000', '500'] as BottleSize[]).forEach(size => {
    const sizeLabels = labelsBySize[size];
    if (sizeLabels.length === 0) return;

    const config = SIZE_CONFIGS[size];
    const labelsPerPage = config.labelsPerPage;

    for (let i = 0; i < sizeLabels.length; i += labelsPerPage) {
      const pageLabels = sizeLabels.slice(i, i + labelsPerPage);
      
      // For 1L labels, align to left (they fill full width)
      // For 500mL labels, center them
      const alignItems = size === '1000' ? 'flex-start' : 'center';
      
      pages.push(
        <div
          key={`${size}-page-${Math.floor(i / labelsPerPage)}`}
          className="page bg-white"
          style={{
            width: `${A4_WIDTH_PX}px`,
            height: `${A4_HEIGHT_PX}px`,
            pageBreakAfter: 'always',
            display: 'flex',
            flexDirection: 'column',
            alignItems: alignItems,
            justifyContent: 'flex-start',
            overflow: 'hidden',
          }}
        >
          {pageLabels.map((label, idx) => (
            <div key={idx}>
              <TemplateLabelPreview
                productType={label.productType}
                size={label.size}
                price={label.price}
                date={label.date}
                scale={1}
              />
            </div>
          ))}
        </div>
      );
    }
  });

  // Process 250mL labels (4 per page, 2x2 grid with rotation)
  const size250Labels = labelsBySize['250'];
  if (size250Labels.length > 0) {
    const labelsPerPage = 4;

    for (let i = 0; i < size250Labels.length; i += labelsPerPage) {
      const pageLabels = size250Labels.slice(i, i + labelsPerPage);
      
      pages.push(
        <div
          key={`250-page-${Math.floor(i / labelsPerPage)}`}
          className="page bg-white"
          style={{
            width: `${A4_WIDTH_PX}px`,
            height: `${A4_HEIGHT_PX}px`,
            pageBreakAfter: 'always',
            display: 'grid',
            gridTemplateColumns: 'repeat(2, 1fr)',
            gridTemplateRows: 'repeat(2, 1fr)',
            gap: '10px',
            padding: '20px',
            overflow: 'hidden',
          }}
        >
          {pageLabels.map((label, idx) => (
            <div 
              key={idx}
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <div
                style={{
                  transform: 'rotate(90deg)',
                  transformOrigin: 'center center',
                }}
              >
                <TemplateLabelPreview
                  productType={label.productType}
                  size={label.size}
                  price={label.price}
                  date={label.date}
                  scale={1}
                />
              </div>
            </div>
          ))}
        </div>
      );
    }
  }

  return (
    <div 
      id="print-container"
      style={{ 
        // No padding, no gap - pages render edge to edge for PDF
        backgroundColor: 'white',
        margin: 0,
        padding: 0,
      }}
    >
      {pages}
    </div>
  );
}

export default function PrintPage() {
  return (
    <Suspense fallback={<div className="p-8 text-center">Loading...</div>}>
      <PrintContent />
    </Suspense>
  );
}
