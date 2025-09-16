import { NextRequest, NextResponse } from 'next/server';
import { promises as fs } from 'fs';
import { join } from 'path';
import { getWritableDataDir } from '../../lib/serverPaths';
import { Client } from '@notionhq/client';

export const runtime = 'nodejs';

const DATA_DIR = getWritableDataDir();
const DATA_FILE = join(DATA_DIR, 'ad-tracker.json');

// Optional: Notion backend (preferred when env vars are configured)
const NOTION = new Client({ auth: process.env.NOTION_API_KEY });
const NOTION_AD_DB_ID = process.env.NOTION_AD_TRACKER_DB_ID; // Notion database ID for IG Ad Tracker (Daily)

type DailyAdMetrics = {
  date: string; // YYYY-MM-DD
  adspend?: number;
  profileViews?: number;
  followers?: number;
  messagesSent?: number;
  calls15Booked?: number;
  calls15Taken?: number;
  calls60Booked?: number;
  calls60Taken?: number;
  newClients?: number;
  contractedRevenue?: number; // dollars
  collectedRevenue?: number; // dollars
};

async function ensureDataFile(): Promise<void> {
  await fs.mkdir(DATA_DIR, { recursive: true });
  try {
    await fs.access(DATA_FILE);
  } catch {
    await fs.writeFile(DATA_FILE, JSON.stringify([], null, 2), 'utf-8');
  }
}

async function readAll(): Promise<DailyAdMetrics[]> {
  await ensureDataFile();
  const raw = await fs.readFile(DATA_FILE, 'utf-8');
  try {
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) return parsed as DailyAdMetrics[];
    return [];
  } catch {
    return [];
  }
}

async function writeAll(rows: DailyAdMetrics[]): Promise<void> {
  await fs.writeFile(DATA_FILE, JSON.stringify(rows, null, 2), 'utf-8');
}

// GET /api/ad-tracker?month=YYYY-MM
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const monthParam = searchParams.get('month'); // YYYY-MM
    // If Notion is configured, fetch from Notion, else fall back to local JSON
    if (NOTION_AD_DB_ID) {
      console.log('[AdTracker][GET] Using Notion backend', {
        monthParam,
        notionDbIdPresent: !!NOTION_AD_DB_ID,
      });

      // Helper mappers with fallbacks for alternate property names
      const mapNumber = (props: any, names: string[]): number => {
        for (const name of names) {
          const v = props?.[name]?.number;
          if (typeof v === 'number') return v;
        }
        return 0;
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

      // First attempt: filter by 'Date' in Notion query
      let response: any | undefined;
      let filteredInNotion = false;
      try {
        response = await NOTION.databases.query({
          database_id: NOTION_AD_DB_ID,
          page_size: 100,
          filter: monthParam
            ? {
                and: [
                  { property: 'Date', date: { on_or_after: `${monthParam}-01` } },
                  { property: 'Date', date: { before: `${monthParam}-32` } },
                ],
              }
            : undefined,
          sorts: [{ property: 'Date', direction: 'ascending' }],
        });
        filteredInNotion = !!monthParam;
      } catch (err: any) {
        console.warn('[AdTracker][GET] Notion filtered query failed, retrying unfiltered', {
          message: err?.message,
        });
        // Retry without filter/sort (works even when property names differ)
        response = await NOTION.databases.query({
          database_id: NOTION_AD_DB_ID,
          page_size: 100,
        });
      }

      const mappedAll = (response?.results || []).map((page: any) => {
        const props = page.properties || {};
        return {
          date: mapDate(props),
          adspend: mapNumber(props, ['Adspend (USD)', 'Ad Spend', 'Ad Spend (USD)']),
          profileViews: mapNumber(props, ['Profile Views', 'Profile views']),
          followers: mapNumber(props, ['Followers']),
          messagesSent: mapNumber(props, ['Messages Sent', 'Messages']),
          calls15Booked: mapNumber(props, ['15 Calls Booked', '15-min Calls Booked']),
          calls15Taken: mapNumber(props, ['15 Calls Taken', '15-min Calls Taken']),
          calls60Booked: mapNumber(props, ['60 Calls Booked', '60-min Calls Booked']),
          calls60Taken: mapNumber(props, ['60 Calls Taken', '60-min Calls Taken']),
          newClients: mapNumber(props, ['New Clients', 'New clients']),
          contractedRevenue: mapNumber(props, ['Contracted Revenue']),
          collectedRevenue: mapNumber(props, ['Collected Revenue']),
        } as DailyAdMetrics;
      });

      // If we couldn't filter in Notion (or if month is provided), filter client-side by month
      const mapped = monthParam && !filteredInNotion
        ? mappedAll.filter((r: DailyAdMetrics) => r.date?.startsWith(monthParam))
        : mappedAll;

      console.log('[AdTracker][GET] Notion results', { count: mapped.length });
      return NextResponse.json({ success: true, data: mapped });
    }
    console.log('[AdTracker][GET] Using local JSON fallback (NOTION_AD_TRACKER_DB_ID missing)');
    const data = await readAll();
    if (monthParam) {
      const filtered = data.filter((r: DailyAdMetrics) => r.date.startsWith(monthParam));
      return NextResponse.json({ success: true, data: filtered });
    }
    return NextResponse.json({ success: true, data });
  } catch (error) {
    console.error('[AdTracker][GET] Error:', error);
    return NextResponse.json({ success: false, error: 'Failed to load', details: (error as any)?.message ?? 'unknown' }, { status: 500 });
  }
}

// POST /api/ad-tracker  Body: DailyAdMetrics -> upsert by date
export async function POST(request: NextRequest) {
  try {
    const body = (await request.json()) as DailyAdMetrics;
    if (!body?.date) {
      return NextResponse.json({ success: false, error: 'Missing date' }, { status: 400 });
    }
    if (NOTION_AD_DB_ID) {
      console.log('[AdTracker][POST] Using Notion backend', { date: body.date });
      // Try to find an existing page for this date and update; if none, create
      let existing;
      try {
        existing = await NOTION.databases.query({
          database_id: NOTION_AD_DB_ID,
          filter: { property: 'Date', date: { equals: body.date } },
          page_size: 1,
        });
      } catch (err) {
        console.error('[AdTracker][POST] Notion query error', err);
        return NextResponse.json({ success: false, error: 'Notion query failed', details: (err as any)?.message ?? 'unknown' }, { status: 500 });
      }
      const properties: any = {
        Name: { title: [{ text: { content: body.date } }] },
        Date: { date: { start: body.date } },
        'Adspend (USD)': { number: body.adspend ?? 0 },
        'Profile Views': { number: body.profileViews ?? 0 },
        Followers: { number: body.followers ?? 0 },
        'Messages Sent': { number: body.messagesSent ?? 0 },
        '15 Calls Booked': { number: body.calls15Booked ?? 0 },
        '15 Calls Taken': { number: body.calls15Taken ?? 0 },
        '60 Calls Booked': { number: body.calls60Booked ?? 0 },
        '60 Calls Taken': { number: body.calls60Taken ?? 0 },
        'New Clients': { number: body.newClients ?? 0 },
        'Contracted Revenue': { number: body.contractedRevenue ?? 0 },
        'Collected Revenue': { number: body.collectedRevenue ?? 0 },
      };
      if (existing.results[0]) {
        const pageId = (existing.results[0] as any).id;
        console.log('[AdTracker][POST] Updating existing Notion page', { pageId });
        try {
          await NOTION.pages.update({ page_id: pageId, properties });
        } catch (err) {
          console.error('[AdTracker][POST] Notion update error', err);
          return NextResponse.json({ success: false, error: 'Notion update failed', details: (err as any)?.message ?? 'unknown' }, { status: 500 });
        }
      } else {
        console.log('[AdTracker][POST] Creating new Notion page');
        try {
          const created = await NOTION.pages.create({ parent: { database_id: NOTION_AD_DB_ID }, properties });
          console.log('[AdTracker][POST] Created Notion page', { pageId: (created as any).id });
        } catch (err) {
          console.error('[AdTracker][POST] Notion create error', err);
          return NextResponse.json({ success: false, error: 'Notion create failed', details: (err as any)?.message ?? 'unknown' }, { status: 500 });
        }
      }
      return NextResponse.json({ success: true });
    }
    console.log('[AdTracker][POST] Using local JSON fallback (NOTION_AD_TRACKER_DB_ID missing)');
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
    console.error('[AdTracker][POST] Error:', error);
    return NextResponse.json({ success: false, error: 'Failed to save', details: (error as any)?.message ?? 'unknown' }, { status: 500 });
  }
}


