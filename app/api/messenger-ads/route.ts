import { NextRequest, NextResponse } from 'next/server';
import { promises as fs } from 'fs';
import { join } from 'path';
import { getWritableDataDir } from '../../lib/serverPaths';
import { Client } from '@notionhq/client';
import { DailyMessengerAdMetrics } from '../../utils/messengerAdTypes';

export const runtime = 'nodejs';

const DATA_DIR = getWritableDataDir();
const DATA_FILE = join(DATA_DIR, 'messenger-ads.json');

// Optional: Notion backend (preferred when env vars are configured)
const NOTION = new Client({ auth: process.env.NOTION_API_KEY });
const NOTION_MESSENGER_DB_ID = process.env.NOTION_MESSENGER_ADS_DB_ID; // Notion database ID for FB Messenger Ads

async function ensureDataFile(): Promise<void> {
  await fs.mkdir(DATA_DIR, { recursive: true });
  try {
    await fs.access(DATA_FILE);
  } catch {
    await fs.writeFile(DATA_FILE, JSON.stringify([], null, 2), 'utf-8');
  }
}

async function readAll(): Promise<DailyMessengerAdMetrics[]> {
  await ensureDataFile();
  const raw = await fs.readFile(DATA_FILE, 'utf-8');
  try {
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) return parsed as DailyMessengerAdMetrics[];
    return [];
  } catch {
    return [];
  }
}

async function writeAll(rows: DailyMessengerAdMetrics[]): Promise<void> {
  await fs.writeFile(DATA_FILE, JSON.stringify(rows, null, 2), 'utf-8');
}

// GET /api/messenger-ads?month=YYYY-MM&funnel=CampaignName
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const monthParam = searchParams.get('month'); // YYYY-MM
    const funnelParam = searchParams.get('funnel'); // Campaign/Funnel name
    
    // If Notion is configured, fetch from Notion, else fall back to local JSON
    if (NOTION_MESSENGER_DB_ID) {
      console.log('[MessengerAds][GET] Using Notion backend', {
        monthParam,
        funnelParam,
        notionDbIdPresent: !!NOTION_MESSENGER_DB_ID,
      });

      // Helper mappers with fallbacks for alternate property names
      const mapNumber = (props: any, names: string[]): number => {
        for (const name of names) {
          const v = props?.[name]?.number;
          if (typeof v === 'number') return v;
        }
        return 0;
      };
      
      const mapText = (props: any, names: string[]): string => {
        for (const name of names) {
          const richText = props?.[name]?.rich_text;
          if (Array.isArray(richText) && richText.length > 0) {
            return richText[0]?.plain_text || '';
          }
        }
        return '';
      };
      
      const mapSelect = (props: any, names: string[]): string => {
        for (const name of names) {
          const select = props?.[name]?.select;
          if (select?.name) {
            return select.name;
          }
        }
        return '';
      };
      
      const mapDate = (props: any): string | undefined => {
        // Prefer 'Date' but fallback to any date property present
        const direct = props?.Date?.date?.start;
        if (direct) return String(direct).slice(0, 10);
        for (const key of Object.keys(props || {})) {
          const p = (props as any)[key];
          if (p && p.type === 'date' && p.date?.start) {
            return String(p.date.start).slice(0, 10);
          }
        }
        return undefined;
      };

      // First attempt: filter by 'Date' and 'Funnel' in Notion query
      let response: any | undefined;
      let filteredInNotion = false;
      try {
        const filters: any[] = [];
        
        // Add month filter if provided
        if (monthParam) {
          filters.push(
            { property: 'Date', date: { on_or_after: `${monthParam}-01` } },
            { property: 'Date', date: { before: `${monthParam}-32` } }
          );
        }
        
        // Add funnel filter if provided
        if (funnelParam) {
          filters.push({ property: 'Funnel', select: { equals: funnelParam } });
        }
        
        response = await NOTION.databases.query({
          database_id: NOTION_MESSENGER_DB_ID,
          page_size: 100,
          filter: filters.length > 0 ? { and: filters } : undefined,
          sorts: [{ property: 'Date', direction: 'ascending' }],
        });
        filteredInNotion = !!(monthParam || funnelParam);
      } catch (err: any) {
        console.warn('[MessengerAds][GET] Notion filtered query failed, retrying unfiltered', {
          message: err?.message,
        });
        // Retry without filter/sort (works even when property names differ)
        response = await NOTION.databases.query({
          database_id: NOTION_MESSENGER_DB_ID,
          page_size: 100,
        });
      }

      const mappedAll = (response?.results || []).map((page: any) => {
        const props = page.properties || {};
        return {
          date: mapDate(props),
          adSpend: mapNumber(props, ['Ad Spend', 'Ad Spend (USD)', 'Adspend']),
          totalAdSpend: mapNumber(props, ['Total Ad Spend', 'Cumulative Ad Spend', 'Total Spend']),
          impressions: mapNumber(props, ['Impressions']),
          linkClicks: mapNumber(props, ['Link Clicks', 'Clicks']),
          messages: mapNumber(props, ['Messages', 'Messages Sent']),
          calls15Booked: mapNumber(props, ['15 Calls Booked', '15-min Calls Booked']),
          calls15Taken: mapNumber(props, ['15 Calls Taken', '15-min Calls Taken']),
          calls60Booked: mapNumber(props, ['60 Calls Booked', '60-min Calls Booked']),
          calls60Taken: mapNumber(props, ['60 Calls Taken', '60-min Calls Taken']),
          newClients: mapNumber(props, ['New Clients', 'New clients']),
          contractedRevenue: mapNumber(props, ['Contracted Revenue']),
          collectedRevenue: mapNumber(props, ['Collected Revenue']),
          keywords: mapText(props, ['Keywords', 'Keyword']),
          notes: mapText(props, ['Notes', 'Note']),
          funnel: mapSelect(props, ['Funnel', 'Campaign']),
        } as DailyMessengerAdMetrics;
      });

      // If we couldn't filter in Notion, filter client-side by month and funnel
      let mapped = mappedAll;
      if (!filteredInNotion) {
        if (monthParam) {
          mapped = mapped.filter((r: DailyMessengerAdMetrics) => r.date?.startsWith(monthParam));
        }
        if (funnelParam) {
          mapped = mapped.filter((r: DailyMessengerAdMetrics) => r.funnel === funnelParam);
        }
      }

      console.log('[MessengerAds][GET] Notion results', { count: mapped.length });
      return NextResponse.json({ success: true, data: mapped });
    }
    
    console.log('[MessengerAds][GET] Using local JSON fallback (NOTION_MESSENGER_ADS_DB_ID missing)');
    const data = await readAll();
    let filtered = data;
    
    if (monthParam) {
      filtered = filtered.filter((r: DailyMessengerAdMetrics) => r.date.startsWith(monthParam));
    }
    if (funnelParam) {
      filtered = filtered.filter((r: DailyMessengerAdMetrics) => r.funnel === funnelParam);
    }
    
    return NextResponse.json({ success: true, data: filtered });
  } catch (error) {
    console.error('[MessengerAds][GET] Error:', error);
    return NextResponse.json({ 
      success: false, 
      error: 'Failed to load', 
      details: (error as any)?.message ?? 'unknown' 
    }, { status: 500 });
  }
}

// POST /api/messenger-ads  Body: DailyMessengerAdMetrics -> upsert by date
export async function POST(request: NextRequest) {
  try {
    const body = (await request.json()) as DailyMessengerAdMetrics;
    if (!body?.date) {
      return NextResponse.json({ success: false, error: 'Missing date' }, { status: 400 });
    }
    
    if (NOTION_MESSENGER_DB_ID) {
      console.log('[MessengerAds][POST] Using Notion backend', { date: body.date });
      
      // Try to find an existing page for this date and update; if none, create
      let existing;
      try {
        existing = await NOTION.databases.query({
          database_id: NOTION_MESSENGER_DB_ID,
          filter: { property: 'Date', date: { equals: body.date } },
          page_size: 1,
        });
      } catch (err) {
        console.error('[MessengerAds][POST] Notion query error', err);
        return NextResponse.json({ 
          success: false, 
          error: 'Notion query failed', 
          details: (err as any)?.message ?? 'unknown' 
        }, { status: 500 });
      }
      
      const properties: any = {
        Name: { title: [{ text: { content: body.date } }] },
        Date: { date: { start: body.date } },
        'Ad Spend (USD)': { number: body.adSpend ?? 0 },
        'Total Ad Spend': { number: body.totalAdSpend ?? 0 },
        Impressions: { number: body.impressions ?? 0 },
        'Link Clicks': { number: body.linkClicks ?? 0 },
        Messages: { number: body.messages ?? 0 },
        '15 Calls Booked': { number: body.calls15Booked ?? 0 },
        '15 Calls Taken': { number: body.calls15Taken ?? 0 },
        '60 Calls Booked': { number: body.calls60Booked ?? 0 },
        '60 Calls Taken': { number: body.calls60Taken ?? 0 },
        'New Clients': { number: body.newClients ?? 0 },
        'Contracted Revenue': { number: body.contractedRevenue ?? 0 },
        'Collected Revenue': { number: body.collectedRevenue ?? 0 },
      };
      
      // Add text fields if provided
      if (body.keywords) {
        properties.Keywords = { rich_text: [{ text: { content: body.keywords } }] };
      }
      if (body.notes) {
        properties.Notes = { rich_text: [{ text: { content: body.notes } }] };
      }
      if (body.funnel) {
        properties.Funnel = { select: { name: body.funnel } };
      }
      
      if (existing.results[0]) {
        const pageId = (existing.results[0] as any).id;
        console.log('[MessengerAds][POST] Updating existing Notion page', { pageId });
        try {
          await NOTION.pages.update({ page_id: pageId, properties });
        } catch (err) {
          console.error('[MessengerAds][POST] Notion update error', err);
          return NextResponse.json({ 
            success: false, 
            error: 'Notion update failed', 
            details: (err as any)?.message ?? 'unknown' 
          }, { status: 500 });
        }
      } else {
        console.log('[MessengerAds][POST] Creating new Notion page');
        try {
          const created = await NOTION.pages.create({ 
            parent: { database_id: NOTION_MESSENGER_DB_ID }, 
            properties 
          });
          console.log('[MessengerAds][POST] Created Notion page', { pageId: (created as any).id });
        } catch (err) {
          console.error('[MessengerAds][POST] Notion create error', err);
          return NextResponse.json({ 
            success: false, 
            error: 'Notion create failed', 
            details: (err as any)?.message ?? 'unknown' 
          }, { status: 500 });
        }
      }
      return NextResponse.json({ success: true });
    }
    
    console.log('[MessengerAds][POST] Using local JSON fallback (NOTION_MESSENGER_ADS_DB_ID missing)');
    const all = await readAll();
    const index = all.findIndex((r) => r.date === body.date);
    if (index >= 0) {
      all[index] = { ...all[index], ...body };
    } else {
      all.push(body);
    }
    await writeAll(all);
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('[MessengerAds][POST] Error:', error);
    return NextResponse.json({ 
      success: false, 
      error: 'Failed to save', 
      details: (error as any)?.message ?? 'unknown' 
    }, { status: 500 });
  }
}
