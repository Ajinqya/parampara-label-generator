'use client';

import { useState, useEffect, useMemo } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import A4PagePreview from '@/components/A4PagePreview';
import { SKU_CONFIGS, SIZE_CONFIGS, PRODUCTS, calculatePagesNeeded } from '@/lib/label-config';
import { SkuInput, SkuId, BottleSize, ProductType } from '@/lib/types';
import { generatePdfWithTemplates, downloadPdf } from '@/lib/pdf-generator-template';
import { hasTemplate, getAvailableTemplates } from '@/lib/template-config';

// Get default "best before" month (1 year from now).
// Use local year/month (not UTC) to avoid timezone shifting the month.
function getDefaultDate(): string {
  const now = new Date();
  const year = now.getFullYear() + 1;
  const month = String(now.getMonth() + 1).padStart(2, '0');
  return `${year}-${month}-01`;
}

interface LabelData {
  productType: ProductType;
  size: BottleSize;
  price: string;
  date: string;
}

export default function Home() {
  const [isGenerating, setIsGenerating] = useState(false);
  const [isSyncing, setIsSyncing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showSuccess, setShowSuccess] = useState(false);
  const [templatesSynced, setTemplatesSynced] = useState(false);
  const [syncStatus, setSyncStatus] = useState<{
    lastSync?: Date;
    syncedCount?: number;
  }>({});
  const defaultDate = getDefaultDate();

  // Mobile responsiveness helpers
  const [activePanel, setActivePanel] = useState<'inputs' | 'preview'>('inputs');
  const [viewportWidth, setViewportWidth] = useState<number | null>(null);
  const MOBILE_SHEETS_MAX = 5;

  // Get available SKUs (only those with templates synced)
  const availableSkuConfigs = useMemo(() => 
    SKU_CONFIGS.filter(sku => hasTemplate(sku.skuId)),
    []
  );

  // Group available SKUs by size for compact display and stable ordering
  const skusBySize = useMemo(() => {
    const grouped: Record<BottleSize, typeof SKU_CONFIGS> = {
      '1000': [],
      '500': [],
      '250': [],
    };
    availableSkuConfigs.forEach(sku => {
      grouped[sku.size].push(sku);
    });
    return grouped;
  }, [availableSkuConfigs]);

  // Initialize state for available SKUs only
  const [skuInputs, setSkuInputs] = useState<Record<SkuId, SkuInput>>(() => {
    const initial: Record<string, SkuInput> = {};
    availableSkuConfigs.forEach(sku => {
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

  // Check if templates exist on mount
  useEffect(() => {
    const checkTemplates = async () => {
      try {
        // Check if a 1L template exists
        const response = await fetch('/templates/GNT-1000.png', { method: 'HEAD' });
        setTemplatesSynced(response.ok);
      } catch {
        setTemplatesSynced(false);
      }
    };
    checkTemplates();
  }, []);

  // Track viewport for responsive preview scaling
  useEffect(() => {
    const update = () => setViewportWidth(window.innerWidth);
    update();
    window.addEventListener('resize', update);
    return () => window.removeEventListener('resize', update);
  }, []);

  // Auto-hide success message
  useEffect(() => {
    if (showSuccess) {
      const timer = setTimeout(() => setShowSuccess(false), 5000);
      return () => clearTimeout(timer);
    }
  }, [showSuccess]);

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

  // Sheets-first input: quantity is always derived from sheets * labelsPerPage
  const updateSkuSheets = (skuId: SkuId, sheets: number) => {
    const safeSheets = Number.isFinite(sheets) ? Math.max(0, Math.floor(sheets)) : 0;
    const size = skuInputs[skuId]?.size;
    const perSheet = size ? SIZE_CONFIGS[size].labelsPerPage : 0;
    const quantity = safeSheets * perSheet;

    setSkuInputs(prev => ({
      ...prev,
      [skuId]: {
        ...prev[skuId],
        sheets: safeSheets,
        quantity,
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

  // Clear all quantities
  const clearAll = () => {
    setSkuInputs(prev => {
      const updated = { ...prev };
      Object.keys(updated).forEach(key => {
        updated[key as SkuId] = {
          ...updated[key as SkuId],
          sheets: 0,
          quantity: 0,
        };
      });
      return updated;
    });
  };

  // Calculate summary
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

  // Generate expanded labels for preview
  const expandedLabels = useMemo((): LabelData[] => {
    const labels: LabelData[] = [];
    
    // Process in size order: 1000, 500, 250
    (['1000', '500', '250'] as BottleSize[]).forEach(size => {
      // Stable ordering by SKU improves cutting and ensures sheets aren't mixed.
      skusBySize[size].forEach(skuConfig => {
        const sku = skuInputs[skuConfig.skuId];
        if (!sku || sku.quantity <= 0) return;
        for (let i = 0; i < sku.quantity; i++) {
          labels.push({
            productType: sku.productType,
            size: sku.size,
            price: sku.price,
            date: sku.date,
          });
        }
      });
    });

    return labels;
  }, [skuInputs, skusBySize]);

  // Handle syncing templates from Figma
  const handleSyncFromFigma = async () => {
    setIsSyncing(true);
    setError(null);

    try {
      // Sync all available templates dynamically from config
      const allSkuIds = getAvailableTemplates();
      
      const response = await fetch('/api/sync-templates', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          skuIds: allSkuIds,
          format: 'png',
          scale: 4,
        }),
      });

      const result = await response.json();

      if (result.summary?.successful > 0) {
        setSyncStatus({
          lastSync: new Date(),
          syncedCount: result.summary.successful,
        });
        setTemplatesSynced(true);
        
        if (result.summary.failed > 0) {
          const failedSkus = result.results
            .filter((r: { success: boolean }) => !r.success)
            .map((r: { skuId: string }) => r.skuId)
            .join(', ');
          setError(`Synced ${result.summary.successful} templates. Failed: ${failedSkus}`);
        }
      } else {
        setError('Sync failed. Make sure FIGMA_ACCESS_TOKEN is set in .env.local');
      }
    } catch (err) {
      console.error('Template sync failed:', err);
      setError(err instanceof Error ? err.message : 'Failed to sync templates');
    } finally {
      setIsSyncing(false);
    }
  };

  // Handle PDF generation - always uses templates
  const handleGenerate = async () => {
    // Stable ordering by size then SKU improves cutting
    const skusWithQuantity: SkuInput[] = [];
    (['1000', '500', '250'] as BottleSize[]).forEach(size => {
      skusBySize[size].forEach(skuConfig => {
        const sku = skuInputs[skuConfig.skuId];
        if (sku && sku.quantity > 0) skusWithQuantity.push(sku);
      });
    });
    if (skusWithQuantity.length === 0) return;

    if (!templatesSynced) {
      setError('Please sync templates from Figma first');
      return;
    }

    setIsGenerating(true);
    setError(null);
    setShowSuccess(false);

    try {
      // Always use template-based PDF generator
      const pdfBytes = await generatePdfWithTemplates(skusWithQuantity, { usePng: true });
      
      const timestamp = new Date().toISOString().split('T')[0];
      const filename = `parampara-labels-${timestamp}.pdf`;
      
      downloadPdf(pdfBytes, filename);
      
      setShowSuccess(true);
    } catch (err) {
      console.error('PDF generation failed:', err);
      setError(err instanceof Error ? err.message : 'Failed to generate PDF');
    } finally {
      setIsGenerating(false);
    }
  };

  // State for selected page in preview
  const [selectedPage, setSelectedPage] = useState(0);

  // Generate pages for preview
  const previewPages = useMemo(() => {
    const pages: { size: BottleSize; labels: LabelData[] }[] = [];
    
    (['1000', '500', '250'] as BottleSize[]).forEach(size => {
      const sizeLabels = expandedLabels.filter(l => l.size === size);
      if (sizeLabels.length === 0) return;
      
      const labelsPerPage = SIZE_CONFIGS[size].labelsPerPage;
      for (let i = 0; i < sizeLabels.length; i += labelsPerPage) {
        pages.push({
          size,
          labels: sizeLabels.slice(i, i + labelsPerPage),
        });
      }
    });
    
    return pages;
  }, [expandedLabels]);

  // Reset selected page when pages change
  useEffect(() => {
    if (selectedPage >= previewPages.length) {
      setSelectedPage(Math.max(0, previewPages.length - 1));
    }
  }, [previewPages.length, selectedPage]);

  const isDesktop = (viewportWidth ?? 1024) >= 1024; // Tailwind's lg breakpoint
  const previewScale = useMemo(() => {
    // Keep the existing scale on desktop for consistency
    if (isDesktop) return 0.7;
    // Fit A4 width into mobile viewport with padding, but don't exceed desktop scale
    const availableWidth = Math.max(0, (viewportWidth ?? 390) - 32); // ~px-4 * 2
    return Math.min(0.7, availableWidth / 595);
  }, [isDesktop, viewportWidth]);

  return (
    <main className="min-h-[100dvh] lg:h-screen flex flex-col bg-white lg:overflow-hidden">
      {/* Minimal Header */}
      <header className="bg-white border-b px-4 sm:px-6 py-4 flex-shrink-0">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <img src="/assets/logo.png" alt="Parampara" className="h-10 w-auto" />
            <h1 className="text-lg sm:text-xl font-semibold text-gray-900 truncate">Parampara Label Generator</h1>
          </div>
          
          {/* Figma Sync Section */}
          <div className="flex flex-wrap items-center gap-3">
            {syncStatus.lastSync && (
              <span className="text-xs text-gray-500">
                Synced {syncStatus.syncedCount} templates
              </span>
            )}
            <Button
              variant="outline"
              size="sm"
              onClick={handleSyncFromFigma}
              disabled={isSyncing}
              className="gap-2"
            >
              {isSyncing ? (
                <>
                  <svg className="animate-spin h-4 w-4" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                  </svg>
                  Syncing...
                </>
              ) : (
                <>
                  <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <path d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                  Sync Templates
                </>
              )}
            </Button>
            {templatesSynced && (
              <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-green-100 text-green-800">
                Templates Ready
              </span>
            )}
          </div>
        </div>
      </header>

      {/* Mobile panel switcher */}
      <div className="lg:hidden px-4 sm:px-6 py-3 border-b bg-white flex-shrink-0">
        <div className="inline-flex w-full rounded-lg bg-gray-100 p-1">
          <button
            type="button"
            onClick={() => setActivePanel('inputs')}
            aria-pressed={activePanel === 'inputs'}
            className={`flex-1 h-10 rounded-md text-sm font-medium transition ${
              activePanel === 'inputs'
                ? 'bg-white shadow-sm text-gray-900'
                : 'text-gray-600'
            }`}
          >
            Inputs
          </button>
          <button
            type="button"
            onClick={() => setActivePanel('preview')}
            aria-pressed={activePanel === 'preview'}
            className={`flex-1 h-10 rounded-md text-sm font-medium transition ${
              activePanel === 'preview'
                ? 'bg-white shadow-sm text-gray-900'
                : 'text-gray-600'
            }`}
          >
            Preview
          </button>
        </div>
      </div>

      {/* Messages */}
      {(error || showSuccess) && (
        <div className="px-4 sm:px-6 pt-4 flex-shrink-0">
          {error && (
            <div className="bg-red-50 border border-red-200 rounded-lg p-3 mb-2">
              <p className="text-red-800 text-sm"><strong>Error:</strong> {error}</p>
            </div>
          )}
          {showSuccess && (
            <div className="bg-green-50 border border-green-200 rounded-lg p-3 flex items-center gap-2">
              <svg className="h-5 w-5 text-green-600" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75L11.25 15 15 9.75M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
              <p className="text-green-800 text-sm font-medium">PDF downloaded successfully!</p>
            </div>
          )}
        </div>
      )}

      {/* Main Content - Full Height Split Layout */}
      <div className="flex-1 flex flex-col lg:flex-row min-h-0">
        {/* Left Panel - Input Section */}
        <div className={`w-full lg:w-[480px] lg:flex-shrink-0 border-r flex-col ${activePanel === 'inputs' ? 'flex' : 'hidden'} lg:flex`}>
          {/* Scrollable Input Area */}
          <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-6">
            {/* Product Inputs by Size */}
            {(['1000', '500', '250'] as BottleSize[]).map(size => (
              <div key={size}>
                <h3 className="text-sm font-semibold text-gray-900 mb-3">
                  {SIZE_CONFIGS[size].displayName} • {SIZE_CONFIGS[size].labelsPerPage} labels / sheet
                </h3>
                <div className="space-y-2">
                  {skusBySize[size].map(sku => {
                    const input = skuInputs[sku.skuId];
                    const product = PRODUCTS[sku.productType];
                    const sheets = input?.sheets ?? 0;
                    const isPrinting = sheets > 0;
                    
                    return (
                      <div key={sku.skuId} className="flex items-center gap-3 flex-wrap sm:flex-nowrap">
                        {/* Product name with color indicator */}
                        <div className="flex items-center gap-2 flex-1 min-w-[180px]">
                          <div
                            className="w-2.5 h-2.5 rounded-full flex-shrink-0"
                            style={{ backgroundColor: product.color, opacity: isPrinting ? 1 : 0.35 }}
                          />
                          <span
                            className={`text-sm truncate ${isPrinting ? 'text-gray-700' : 'text-gray-400'}`}
                            title={sku.productName}
                          >
                            {sku.productName}
                          </span>
                        </div>
                        
                        {/* Price */}
                        <div className="flex items-center gap-1 w-20">
                          <span className="text-xs text-gray-400">₹</span>
                          <Input
                            type="text"
                            value={input.price}
                            onChange={(e) => updateSku(sku.skuId, 'price', e.target.value)}
                            inputMode="numeric"
                            className="h-10 md:h-8 text-base md:text-sm px-2 w-14 text-center bg-gray-50"
                          />
                        </div>
                        
                        {/* Sheets */}
                        <div className="flex items-center justify-end">
                          {/* Mobile: stepper 0..5 */}
                          <div className="md:hidden flex items-center gap-2">
                            <Button
                              type="button"
                              variant="outline"
                              size="icon-lg"
                              aria-label={`Decrease sheets for ${sku.productName}`}
                              disabled={sheets <= 0}
                              onClick={() => updateSkuSheets(sku.skuId, sheets - 1)}
                            >
                              <span className="text-lg leading-none">−</span>
                            </Button>
                            <div
                              className={`w-10 text-center text-sm font-medium tabular-nums ${isPrinting ? 'text-gray-900' : 'text-gray-400'}`}
                              aria-label={`Sheets: ${sheets}`}
                            >
                              {sheets}
                            </div>
                            <Button
                              type="button"
                              variant="outline"
                              size="icon-lg"
                              aria-label={`Increase sheets for ${sku.productName}`}
                              disabled={sheets >= MOBILE_SHEETS_MAX}
                              onClick={() => updateSkuSheets(sku.skuId, sheets + 1)}
                            >
                              <span className="text-lg leading-none">+</span>
                            </Button>
                          </div>

                          {/* Desktop: numeric input for any value */}
                          <Input
                            type="number"
                            min="0"
                            step="1"
                            value={sheets}
                            onChange={(e) => updateSkuSheets(sku.skuId, parseInt(e.target.value) || 0)}
                            placeholder="0"
                            inputMode="numeric"
                            className={`hidden md:block h-8 w-16 text-sm text-center bg-gray-50 ${isPrinting ? 'text-gray-900' : 'text-gray-400'}`}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            ))}

            {/* Clear button */}
            <Button variant="ghost" size="sm" className="w-full text-gray-500" onClick={clearAll}>
              Clear All Sheets
            </Button>
          </div>

          {/* Sticky Bottom - Date & Actions */}
          <div className="sticky bottom-0 z-20 border-t bg-gray-50/95 backdrop-blur supports-[backdrop-filter]:bg-gray-50/80 p-4 pb-[calc(1rem+env(safe-area-inset-bottom))] flex-shrink-0 lg:static lg:bg-gray-50 lg:backdrop-blur-none">
            <div className="flex items-center gap-3 mb-4">
              <Input
                type="month"
                value={globalDate.substring(0, 7)}
                onChange={(e) => setGlobalDate(e.target.value + '-01')}
                className="flex-1 h-10 bg-white"
              />
              <Button variant="outline" size="sm" onClick={applyGlobalDate} className="h-10 px-4">
                Apply All
              </Button>
            </div>
            
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-6 text-sm">
                <div>
                  <span className="text-gray-500">Labels</span>
                  <span className="font-semibold text-gray-900 ml-2">{summary.totalLabels}</span>
                </div>
                <div>
                  <span className="text-gray-500">Sheets</span>
                  <span className="font-semibold text-gray-900 ml-2">{summary.totalPages}</span>
                </div>
              </div>
              <Button 
                onClick={handleGenerate}
                disabled={summary.totalPages === 0 || isGenerating || !templatesSynced}
                className="h-10 px-6"
              >
                {isGenerating ? (
                  <>
                    <svg className="animate-spin -ml-1 mr-2 h-4 w-4" fill="none" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                    </svg>
                    Generating...
                  </>
                ) : (
                  <>
                    <svg className="mr-2 h-4 w-4" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" d="M3 16.5v2.25A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75V16.5M16.5 12L12 16.5m0 0L7.5 12m4.5 4.5V3" />
                    </svg>
                    Download PDF
                  </>
                )}
              </Button>
            </div>
          </div>
        </div>

        {/* Right Panel - macOS-style PDF Preview */}
        <div className={`flex-1 min-h-0 bg-gray-100 ${activePanel === 'preview' ? 'flex' : 'hidden'} lg:flex`}>
          {/* Thumbnail Sidebar */}
          <div className="hidden lg:flex w-[140px] border-r bg-gray-200/50 flex-col">
            <div className="flex-1 overflow-y-auto p-3 space-y-3">
              {previewPages.length === 0 ? (
                <div className="aspect-[595/842] bg-white border border-gray-300 rounded flex items-center justify-center">
                  <span className="text-xs text-gray-400">Empty</span>
                </div>
              ) : (
                previewPages.map((page, idx) => (
                  <button
                    key={idx}
                    onClick={() => setSelectedPage(idx)}
                    className={`w-full aspect-[595/842] bg-white rounded border-2 transition-all overflow-hidden relative ${
                      selectedPage === idx 
                        ? 'border-blue-500 ring-2 ring-blue-200' 
                        : 'border-gray-300 hover:border-gray-400'
                    }`}
                  >
                    <div className="absolute inset-0 flex items-center justify-center">
                      <span className="text-xs text-gray-500">{idx + 1}</span>
                    </div>
                  </button>
                ))
              )}
            </div>
          </div>

          {/* Main Preview Area */}
          <div className="flex-1 overflow-y-auto pdf-preview-container">
            {/* Mobile page controls (thumbnails are hidden) */}
            <div className="lg:hidden sticky top-0 z-10 bg-gray-100/90 backdrop-blur border-b border-gray-200 px-4 py-3 flex items-center justify-between">
              <span className="text-sm text-gray-700">
                {previewPages.length === 0 ? 'Preview' : `Page ${selectedPage + 1} of ${previewPages.length}`}
              </span>
              <div className="flex items-center gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  disabled={previewPages.length === 0 || selectedPage === 0}
                  onClick={() => setSelectedPage(p => Math.max(0, p - 1))}
                >
                  Prev
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  disabled={previewPages.length === 0 || selectedPage >= previewPages.length - 1}
                  onClick={() => setSelectedPage(p => Math.min(previewPages.length - 1, p + 1))}
                >
                  Next
                </Button>
              </div>
            </div>

            <div className="min-h-full p-4 sm:p-8 flex flex-col items-center">
              {previewPages.length === 0 ? (
                <div 
                  className="bg-white border border-gray-300 rounded-lg shadow-lg flex flex-col items-center justify-center text-gray-400"
                  style={{ width: 595 * 0.7, height: 842 * 0.7 }}
                >
                  <svg className="w-16 h-16 mb-4 opacity-50" fill="none" viewBox="0 0 24 24" strokeWidth={1} stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 14.25v-2.625a3.375 3.375 0 00-3.375-3.375h-1.5A1.125 1.125 0 0113.5 7.125v-1.5a3.375 3.375 0 00-3.375-3.375H8.25m2.25 0H5.625c-.621 0-1.125.504-1.125 1.125v17.25c0 .621.504 1.125 1.125 1.125h12.75c.621 0 1.125-.504 1.125-1.125V11.25a9 9 0 00-9-9z" />
                  </svg>
                  <p className="text-sm font-medium">No labels to preview</p>
                  <p className="text-xs mt-1">Enter quantities to see the A4 page layout</p>
                </div>
              ) : (
                <A4PagePreview 
                  labels={previewPages[selectedPage]?.labels || []} 
                  scale={previewScale}
                  showPageNumbers={false}
                  singlePageMode={true}
                  pageSize={previewPages[selectedPage]?.size}
                />
              )}
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}
