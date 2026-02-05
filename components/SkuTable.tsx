'use client';

import { useState, useMemo } from 'react';
import Image from 'next/image';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { SKU_CONFIGS, SIZE_CONFIGS, PRODUCTS, calculatePagesNeeded } from '@/lib/label-config';
import { SkuInput, SkuId, BottleSize, ProductType } from '@/lib/types';
import LabelPreview from './LabelPreview';

interface SkuTableProps {
  onGenerate: (skus: SkuInput[]) => void;
  isGenerating: boolean;
  showSuccess?: boolean;
}

interface PreviewState {
  isOpen: boolean;
  productType: ProductType | null;
  size: BottleSize | null;
  price: string;
  date: string;
}

interface PreviewAllState {
  isOpen: boolean;
}

// Get default "best before" month (1 year from now).
// Use local year/month (not UTC) to avoid timezone shifting the month.
function getDefaultDate(): string {
  const now = new Date();
  const year = now.getFullYear() + 1;
  const month = String(now.getMonth() + 1).padStart(2, '0');
  return `${year}-${month}-01`;
}

// Format date for display
function formatDateForLabel(dateString: string): string {
  const date = new Date(dateString);
  const months = ['January', 'February', 'March', 'April', 'May', 'June', 
                  'July', 'August', 'September', 'October', 'November', 'December'];
  return `${months[date.getMonth()]} ${date.getFullYear()}`;
}

export default function SkuTable({ onGenerate, isGenerating, showSuccess }: SkuTableProps) {
  const defaultDate = getDefaultDate();
  
  // Initialize state for all SKUs
  const [skuInputs, setSkuInputs] = useState<Record<SkuId, SkuInput>>(() => {
    const initial: Record<string, SkuInput> = {};
    SKU_CONFIGS.forEach(sku => {
      initial[sku.skuId] = {
        skuId: sku.skuId,
        productType: sku.productType,
        size: sku.size,
        price: sku.defaultPrice,
        date: defaultDate,
        sheets: 0,
        quantity: 0,
      };
    });
    return initial as Record<SkuId, SkuInput>;
  });

  // Global date state
  const [globalDate, setGlobalDate] = useState(defaultDate);

  // Preview state
  const [preview, setPreview] = useState<PreviewState>({
    isOpen: false,
    productType: null,
    size: null,
    price: '',
    date: '',
  });

  // Preview all state
  const [previewAll, setPreviewAll] = useState<PreviewAllState>({
    isOpen: false,
  });

  // Open preview for a specific SKU
  const openPreview = (productType: ProductType, size: BottleSize, price: string, date: string) => {
    setPreview({
      isOpen: true,
      productType,
      size,
      price,
      date,
    });
  };

  // Close preview
  const closePreview = () => {
    setPreview(prev => ({ ...prev, isOpen: false }));
  };

  // Open preview all modal
  const openPreviewAll = () => {
    const skusWithQuantity = Object.values(skuInputs).filter(sku => sku.quantity > 0);
    if (skusWithQuantity.length === 0) {
      alert('Please enter quantity for at least one SKU');
      return;
    }
    setPreviewAll({ isOpen: true });
  };

  // Close preview all modal
  const closePreviewAll = () => {
    setPreviewAll({ isOpen: false });
  };

  // Get active SKUs for preview
  const activeSkus = useMemo(() => {
    return Object.values(skuInputs).filter(sku => sku.quantity > 0);
  }, [skuInputs]);

  // Clear all quantities
  const clearAllQuantities = () => {
    setSkuInputs(prev => {
      const updated = { ...prev };
      Object.keys(updated).forEach(key => {
        updated[key as SkuId] = {
          ...updated[key as SkuId],
          quantity: 0,
        };
      });
      return updated;
    });
  };

  // Reset all to defaults
  const resetToDefaults = () => {
    const initial: Record<string, SkuInput> = {};
    SKU_CONFIGS.forEach(sku => {
      initial[sku.skuId] = {
        skuId: sku.skuId,
        productType: sku.productType,
        size: sku.size,
        price: sku.defaultPrice,
        date: defaultDate,
        sheets: 0,
        quantity: 0,
      };
    });
    setSkuInputs(initial as Record<SkuId, SkuInput>);
    setGlobalDate(defaultDate);
  };

  // Update a specific SKU field
  const updateSku = (skuId: SkuId, field: keyof SkuInput, value: string | number) => {
    setSkuInputs(prev => ({
      ...prev,
      [skuId]: {
        ...prev[skuId],
        [field]: value,
      },
    }));
  };

  // Apply global date to all SKUs
  const applyGlobalDate = () => {
    setSkuInputs(prev => {
      const updated = { ...prev };
      Object.keys(updated).forEach(key => {
        updated[key as SkuId] = {
          ...updated[key as SkuId],
          date: globalDate,
        };
      });
      return updated;
    });
  };

  // Calculate summary statistics
  const summary = useMemo(() => {
    let totalLabels = 0;
    let totalPages = 0;
    const pagesBySize: Record<BottleSize, number> = { '250': 0, '500': 0, '1000': 0 };

    Object.values(skuInputs).forEach(sku => {
      if (sku.quantity > 0) {
        totalLabels += sku.quantity;
        const pages = calculatePagesNeeded(sku.quantity, sku.size);
        totalPages += pages;
        pagesBySize[sku.size] += pages;
      }
    });

    return { totalLabels, totalPages, pagesBySize };
  }, [skuInputs]);

  // Handle generate button click
  const handleGenerate = () => {
    const skusWithQuantity = Object.values(skuInputs).filter(sku => sku.quantity > 0);
    if (skusWithQuantity.length === 0) {
      alert('Please enter quantity for at least one SKU');
      return;
    }
    onGenerate(skusWithQuantity);
  };

  // Group SKUs by product type for better organization
  const skusByProduct = useMemo(() => {
    const grouped: Record<string, typeof SKU_CONFIGS> = {};
    SKU_CONFIGS.forEach(sku => {
      if (!grouped[sku.productType]) {
        grouped[sku.productType] = [];
      }
      grouped[sku.productType].push(sku);
    });
    return grouped;
  }, []);

  return (
    <div className="space-y-6">
      {/* Single Label Preview Modal */}
      {preview.isOpen && preview.productType && preview.size && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50" onClick={closePreview}>
          <div className="bg-white rounded-lg shadow-xl max-w-4xl max-h-[90vh] overflow-auto p-6" onClick={e => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-xl font-semibold">Label Preview</h2>
              <button 
                onClick={closePreview}
                className="text-gray-500 hover:text-gray-700 p-1"
              >
                <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>
            <div className="flex justify-center">
              <LabelPreview
                productType={preview.productType}
                size={preview.size}
                price={preview.price}
                date={preview.date}
              />
            </div>
            <p className="text-center text-sm text-gray-500 mt-4">
              This is an approximate preview. The actual PDF may have slight differences in positioning.
            </p>
          </div>
        </div>
      )}

      {/* Preview All Labels Modal */}
      {previewAll.isOpen && activeSkus.length > 0 && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50" onClick={closePreviewAll}>
          <div className="bg-white rounded-lg shadow-xl max-w-6xl w-full mx-4 max-h-[90vh] overflow-auto" onClick={e => e.stopPropagation()}>
            <div className="sticky top-0 bg-white border-b px-6 py-4 flex items-center justify-between">
              <div>
                <h2 className="text-xl font-semibold">Preview All Labels</h2>
                <p className="text-sm text-gray-500">
                  {summary.totalLabels} labels across {summary.totalPages} pages
                </p>
              </div>
              <button 
                onClick={closePreviewAll}
                className="text-gray-500 hover:text-gray-700 p-1"
              >
                <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>
            <div className="p-6 space-y-8">
              {activeSkus.map((sku) => {
                const config = SKU_CONFIGS.find(c => c.skuId === sku.skuId);
                const sizeConfig = SIZE_CONFIGS[sku.size];
                return (
                  <div key={sku.skuId} className="space-y-3">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <div
                          className="w-3 h-3 rounded-full"
                          style={{ backgroundColor: PRODUCTS[sku.productType].color }}
                        />
                        <h3 className="font-semibold text-lg">
                          {config?.productName} - {sizeConfig.displayName}
                        </h3>
                      </div>
                      <div className="flex items-center gap-4 text-sm text-gray-600">
                        <span>Qty: <strong>{sku.quantity}</strong></span>
                        <span>Price: <strong>₹{sku.price}/-</strong></span>
                        <span>Best Before: <strong>{formatDateForLabel(sku.date)}</strong></span>
                      </div>
                    </div>
                    <div className="flex justify-center bg-gray-50 rounded-lg p-4">
                      <LabelPreview
                        productType={sku.productType}
                        size={sku.size}
                        price={sku.price}
                        date={sku.date}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
            <div className="sticky bottom-0 bg-white border-t px-6 py-4 flex items-center justify-between">
              <p className="text-sm text-gray-500">
                This is an approximate preview. The actual PDF may have slight differences in positioning.
              </p>
              <div className="flex gap-3">
                <Button variant="outline" onClick={closePreviewAll}>
                  Close
                </Button>
                <Button onClick={() => { closePreviewAll(); handleGenerate(); }}>
                  <svg className="mr-2 h-4 w-4" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M3 16.5v2.25A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75V16.5M16.5 12L12 16.5m0 0L7.5 12m4.5 4.5V3" />
                  </svg>
                  Generate PDF
                </Button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Success Message */}
      {showSuccess && (
        <div className="bg-green-50 border border-green-200 rounded-lg p-4 flex items-center gap-3">
          <svg className="h-5 w-5 text-green-600" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75L11.25 15 15 9.75M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
          <p className="text-green-800 font-medium">PDF downloaded successfully! Check your downloads folder.</p>
        </div>
      )}

      {/* Global Date Setting */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-lg">Global Settings</CardTitle>
          <CardDescription>Set the default date for all labels</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex flex-col sm:flex-row sm:items-center gap-4">
            <div className="flex items-center gap-2">
              <label className="text-sm font-medium whitespace-nowrap">Best Before:</label>
              <Input
                type="month"
                value={globalDate.substring(0, 7)}
                onChange={(e) => setGlobalDate(e.target.value + '-01')}
                className="w-40"
              />
            </div>
            <Button variant="outline" size="sm" onClick={applyGlobalDate}>
              Apply to All
            </Button>
            <span className="text-sm text-muted-foreground hidden sm:inline">
              Preview: {formatDateForLabel(globalDate)}
            </span>
            <div className="flex gap-2 sm:ml-auto">
              <Button variant="ghost" size="sm" onClick={clearAllQuantities}>
                Clear Quantities
              </Button>
              <Button variant="ghost" size="sm" onClick={resetToDefaults}>
                Reset All
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* SKU Table */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-lg">Label Quantities</CardTitle>
          <CardDescription>Enter the number of labels needed for each product</CardDescription>
        </CardHeader>
        <CardContent className="overflow-x-auto">
          <Table className="min-w-[700px]">
            <TableHeader>
              <TableRow>
                <TableHead className="w-20">Preview</TableHead>
                <TableHead>Product</TableHead>
                <TableHead className="w-24">Size</TableHead>
                <TableHead className="w-32">Price (₹)</TableHead>
                <TableHead className="w-40">Best Before</TableHead>
                <TableHead className="w-28">Quantity</TableHead>
                <TableHead className="w-24 text-right">Pages</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {Object.entries(skusByProduct).map(([productType, skus]) => (
                skus.map((sku, idx) => {
                  const input = skuInputs[sku.skuId];
                  const pages = input.quantity > 0 ? calculatePagesNeeded(input.quantity, sku.size) : 0;
                  const product = PRODUCTS[sku.productType];
                  const sizeConfig = SIZE_CONFIGS[sku.size];
                  
                  return (
                    <TableRow key={sku.skuId} className={idx === 0 ? 'border-t-2' : ''}>
                      <TableCell>
                        <button
                          onClick={() => openPreview(sku.productType, sku.size, input.price, input.date)}
                          className="w-16 h-12 relative rounded overflow-hidden bg-gray-100 hover:ring-2 hover:ring-blue-400 transition-all cursor-pointer group"
                          title="Click to preview label"
                        >
                          <Image
                            src={sku.imagePath}
                            alt={`${sku.productName} ${sizeConfig.displayName}`}
                            fill
                            className="object-cover"
                            sizes="64px"
                          />
                          <div className="absolute inset-0 bg-black/0 group-hover:bg-black/20 flex items-center justify-center transition-all">
                            <svg className="w-5 h-5 text-white opacity-0 group-hover:opacity-100 transition-opacity" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
                              <path strokeLinecap="round" strokeLinejoin="round" d="M2.036 12.322a1.012 1.012 0 010-.639C3.423 7.51 7.36 4.5 12 4.5c4.638 0 8.573 3.007 9.963 7.178.07.207.07.431 0 .639C20.577 16.49 16.64 19.5 12 19.5c-4.638 0-8.573-3.007-9.963-7.178z" />
                              <path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                            </svg>
                          </div>
                        </button>
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-2">
                          <div
                            className="w-3 h-3 rounded-full"
                            style={{ backgroundColor: product.color }}
                          />
                          <span className="font-medium">{sku.productName}</span>
                        </div>
                      </TableCell>
                      <TableCell>
                        <span className="px-2 py-1 bg-secondary rounded text-sm">
                          {sizeConfig.displayName}
                        </span>
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center">
                          <span className="text-muted-foreground mr-1">₹</span>
                          <Input
                            type="text"
                            value={input.price}
                            onChange={(e) => updateSku(sku.skuId, 'price', e.target.value)}
                            className="w-20 h-8"
                          />
                          <span className="text-muted-foreground ml-1">/-</span>
                        </div>
                      </TableCell>
                      <TableCell>
                        <Input
                          type="month"
                          value={input.date.substring(0, 7)}
                          onChange={(e) => updateSku(sku.skuId, 'date', e.target.value + '-01')}
                          className="w-36 h-8"
                        />
                      </TableCell>
                      <TableCell>
                        <Input
                          type="number"
                          min="0"
                          value={input.quantity || ''}
                          onChange={(e) => updateSku(sku.skuId, 'quantity', parseInt(e.target.value) || 0)}
                          placeholder="0"
                          className="w-20 h-8"
                        />
                      </TableCell>
                      <TableCell className="text-right">
                        {pages > 0 && (
                          <span className="text-sm text-muted-foreground">
                            {pages} {pages === 1 ? 'page' : 'pages'}
                          </span>
                        )}
                      </TableCell>
                    </TableRow>
                  );
                })
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      {/* Summary and Generate Button */}
      <Card className="bg-gradient-to-r from-gray-50 to-white">
        <CardContent className="pt-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex flex-wrap gap-4 sm:gap-6">
              <div className="flex flex-col">
                <span className="text-xs uppercase tracking-wide text-muted-foreground">Total Labels</span>
                <span className="text-2xl font-bold">{summary.totalLabels}</span>
              </div>
              <div className="flex flex-col">
                <span className="text-xs uppercase tracking-wide text-muted-foreground">Total Pages</span>
                <span className="text-2xl font-bold">{summary.totalPages}</span>
              </div>
              {summary.totalPages > 0 && (
                <div className="flex flex-col">
                  <span className="text-xs uppercase tracking-wide text-muted-foreground">Breakdown</span>
                  <span className="text-sm text-muted-foreground">
                    1L: {summary.pagesBySize['1000']} &bull; 500mL: {summary.pagesBySize['500']} &bull; 250mL: {summary.pagesBySize['250']}
                  </span>
                </div>
              )}
            </div>
            <div className="flex gap-3 w-full sm:w-auto">
              <Button 
                size="lg" 
                variant="outline"
                onClick={openPreviewAll}
                disabled={summary.totalLabels === 0 || isGenerating}
                className="w-full sm:w-auto"
              >
                <svg className="mr-2 h-4 w-4" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M2.036 12.322a1.012 1.012 0 010-.639C3.423 7.51 7.36 4.5 12 4.5c4.638 0 8.573 3.007 9.963 7.178.07.207.07.431 0 .639C20.577 16.49 16.64 19.5 12 19.5c-4.638 0-8.573-3.007-9.963-7.178z" />
                  <path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                </svg>
                Preview All
              </Button>
              <Button 
                size="lg" 
                onClick={handleGenerate}
                disabled={summary.totalLabels === 0 || isGenerating}
                className="w-full sm:w-auto"
              >
                {isGenerating ? (
                  <>
                    <svg className="animate-spin -ml-1 mr-2 h-4 w-4" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                    </svg>
                    Generating PDF...
                  </>
                ) : (
                  <>
                    <svg className="mr-2 h-4 w-4" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" d="M3 16.5v2.25A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75V16.5M16.5 12L12 16.5m0 0L7.5 12m4.5 4.5V3" />
                    </svg>
                    Generate PDF
                  </>
                )}
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
