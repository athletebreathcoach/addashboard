import { NextRequest, NextResponse } from 'next/server';
import { Client } from '@notionhq/client';

export const runtime = 'nodejs';

const notion = new Client({
  auth: process.env.NOTION_API_KEY,
});

const DATABASE_ID = process.env.NOTION_DATABASE_ID;

export async function GET() {
  try {
    if (!DATABASE_ID) {
      return NextResponse.json({ error: 'Database ID not configured' }, { status: 500 });
    }

    // Get all unique funnels from the database
    const response = await notion.databases.query({
      database_id: DATABASE_ID,
    });

    const funnels = new Set<string>();
    
    response.results.forEach((page: any) => {
      const funnel = page.properties.Funnel?.select?.name;
      if (funnel) {
        funnels.add(funnel);
      }
    });

    return NextResponse.json({ funnels: Array.from(funnels) });
  } catch (error) {
    console.error('Error fetching funnels from Notion:', error);
    return NextResponse.json({ error: 'Failed to fetch funnels' }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { funnel } = body;
    
    if (!funnel) {
      return NextResponse.json({ error: 'Funnel name is required' }, { status: 400 });
    }
    
    // Note: Notion select properties are created automatically when used
    // This endpoint mainly serves as validation and can be extended for funnel management
    
    return NextResponse.json({ funnel, success: true });
  } catch (error) {
    console.error('Error creating funnel:', error);
    return NextResponse.json({ error: 'Failed to create funnel' }, { status: 500 });
  }
}
