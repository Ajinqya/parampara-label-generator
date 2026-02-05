/**
 * Template Sync API
 * 
 * Exports label templates from Figma as SVG and stores them locally.
 * This only needs to be run when the Figma designs change.
 * 
 * POST /api/sync-templates
 * Body: { skuIds?: string[], format?: 'svg' | 'png' }
 */

import { NextRequest, NextResponse } from 'next/server';
import { writeFile, mkdir, readFile, stat } from 'fs/promises';
import path from 'path';
import { 
  TEMPLATE_NODE_IDS, 
  FIGMA_FILE_KEY, 
  getAvailableTemplates 
} from '@/lib/template-config';
import { SkuId } from '@/lib/types';

// Figma API base URL
const FIGMA_API_BASE = 'https://api.figma.com/v1';

// Local templates directory
const TEMPLATES_DIR = path.join(process.cwd(), 'public', 'templates');

interface FigmaImagesResponse {
  err: string | null;
  images: Record<string, string>;
}

interface SyncResult {
  skuId: string;
  success: boolean;
  path?: string;
  error?: string;
}

/**
 * GET /api/sync-templates
 * Returns the status of locally stored templates
 */
export async function GET() {
  const templates = getAvailableTemplates();
  const status: Record<string, { exists: boolean; path: string; modifiedAt?: string }> = {};

  for (const skuId of templates) {
    const svgPath = path.join(TEMPLATES_DIR, `${skuId}.svg`);
    const pngPath = path.join(TEMPLATES_DIR, `${skuId}.png`);
    
    try {
      const svgStat = await stat(svgPath);
      status[skuId] = {
        exists: true,
        path: `/templates/${skuId}.svg`,
        modifiedAt: svgStat.mtime.toISOString(),
      };
    } catch {
      try {
        const pngStat = await stat(pngPath);
        status[skuId] = {
          exists: true,
          path: `/templates/${skuId}.png`,
          modifiedAt: pngStat.mtime.toISOString(),
        };
      } catch {
        status[skuId] = {
          exists: false,
          path: `/templates/${skuId}.svg`,
        };
      }
    }
  }

  return NextResponse.json({
    templates: status,
    availableSkus: templates,
  });
}

/**
 * POST /api/sync-templates
 * Syncs templates from Figma and stores them locally
 */
export async function POST(request: NextRequest) {
  const body = await request.json().catch(() => ({}));
  const requestedSkus: SkuId[] = body.skuIds || getAvailableTemplates();
  const format: 'svg' | 'png' = body.format || 'svg';
  const scale: number = body.scale || (format === 'png' ? 4 : 1);

  const token = process.env.FIGMA_ACCESS_TOKEN;
  if (!token) {
    return NextResponse.json({
      error: 'FIGMA_ACCESS_TOKEN not configured',
      hint: 'Add FIGMA_ACCESS_TOKEN to your .env.local file'
    }, { status: 500 });
  }

  // Filter to only valid SKUs with templates
  const validSkus = requestedSkus.filter(skuId => skuId in TEMPLATE_NODE_IDS);
  
  if (validSkus.length === 0) {
    return NextResponse.json({
      error: 'No valid SKUs provided',
      availableSkus: getAvailableTemplates(),
    }, { status: 400 });
  }

  const results: SyncResult[] = [];

  // Ensure templates directory exists
  await mkdir(TEMPLATES_DIR, { recursive: true });

  // Batch fetch from Figma (up to 10 at a time to avoid rate limits)
  const batchSize = 10;
  for (let i = 0; i < validSkus.length; i += batchSize) {
    const batch = validSkus.slice(i, i + batchSize);
    const nodeIds = batch.map(skuId => TEMPLATE_NODE_IDS[skuId]).filter(Boolean);
    
    try {
      // Request images from Figma API
      const figmaUrl = `${FIGMA_API_BASE}/images/${FIGMA_FILE_KEY}?ids=${nodeIds.join(',')}&format=${format}&scale=${scale}`;
      
      console.log(`Fetching from Figma: ${figmaUrl}`);
      
      const figmaResponse = await fetch(figmaUrl, {
        headers: { 'X-Figma-Token': token },
      });

      if (!figmaResponse.ok) {
        const errorText = await figmaResponse.text();
        console.error('Figma API error:', errorText);
        
        for (const skuId of batch) {
          results.push({
            skuId,
            success: false,
            error: `Figma API error: ${figmaResponse.status}`,
          });
        }
        continue;
      }

      const figmaData: FigmaImagesResponse = await figmaResponse.json();
      
      if (figmaData.err) {
        console.error('Figma returned error:', figmaData.err);
        for (const skuId of batch) {
          results.push({
            skuId,
            success: false,
            error: figmaData.err,
          });
        }
        continue;
      }

      // Download and save each template
      for (const skuId of batch) {
        const nodeId = TEMPLATE_NODE_IDS[skuId];
        if (!nodeId) continue;

        const imageUrl = figmaData.images[nodeId];
        if (!imageUrl) {
          results.push({
            skuId,
            success: false,
            error: 'No image URL returned from Figma',
          });
          continue;
        }

        try {
          // Download the file
          const imageResponse = await fetch(imageUrl);
          if (!imageResponse.ok) {
            throw new Error(`Download failed: ${imageResponse.status}`);
          }

          const contentType = imageResponse.headers.get('content-type') || '';
          const buffer = await imageResponse.arrayBuffer();

          // Determine file extension from content type
          let extension = format;
          if (contentType.includes('svg')) extension = 'svg';
          else if (contentType.includes('png')) extension = 'png';

          const filePath = path.join(TEMPLATES_DIR, `${skuId}.${extension}`);
          await writeFile(filePath, Buffer.from(buffer));

          console.log(`Saved template: ${filePath}`);

          results.push({
            skuId,
            success: true,
            path: `/templates/${skuId}.${extension}`,
          });
        } catch (downloadError) {
          console.error(`Error downloading ${skuId}:`, downloadError);
          results.push({
            skuId,
            success: false,
            error: downloadError instanceof Error ? downloadError.message : 'Download failed',
          });
        }
      }
    } catch (batchError) {
      console.error('Batch error:', batchError);
      for (const skuId of batch) {
        results.push({
          skuId,
          success: false,
          error: batchError instanceof Error ? batchError.message : 'Batch processing failed',
        });
      }
    }
  }

  const successful = results.filter(r => r.success);
  const failed = results.filter(r => !r.success);

  return NextResponse.json({
    summary: {
      total: results.length,
      successful: successful.length,
      failed: failed.length,
    },
    results,
    format,
    scale,
  });
}
