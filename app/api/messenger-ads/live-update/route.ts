import { NextRequest, NextResponse } from 'next/server';
import { Client } from '@notionhq/client';

const notion = new Client({ auth: process.env.NOTION_API_KEY });
const DATABASE_ID = process.env.NOTION_MESSENGER_ADS_DB_ID!;

export async function POST(request: NextRequest) {
  try {
    const { metric, amount = 1, funnel } = await request.json();
    
    if (!metric) {
      return NextResponse.json({ success: false, error: 'Metric is required' }, { status: 400 });
    }

    // Get today's date in YYYY-MM-DD format
    const today = new Date().toISOString().slice(0, 10);
    
    // First, try to find today's entry
    const searchResponse = await notion.databases.query({
      database_id: DATABASE_ID,
      filter: {
        property: 'Date',
        date: {
          equals: today
        }
      }
    });

    let pageId: string;
    
    if (searchResponse.results.length > 0) {
      // Update existing entry
      pageId = searchResponse.results[0].id;
      
      // Get current value for the metric
      const currentPage = await notion.pages.retrieve({ page_id: pageId });
      
      // Map metric names to Notion property names (matching the existing API)
      const propertyMap: Record<string, string> = {
        'messages': 'Messages',
        'calls15Booked': '15 Calls Booked',
        'calls15Taken': '15 Calls Taken',
        'calls60Booked': '60 Calls Booked',
        'calls60Taken': '60 Calls Taken',
        'newClients': 'New Clients',
        'impressions': 'Impressions',
        'linkClicks': 'Link Clicks',
        'adSpend': 'Ad Spend (USD)',
        'totalAdSpend': 'Total Ad Spend',
        'contractedRevenue': 'Contracted Revenue',
        'collectedRevenue': 'Collected Revenue'
      };
      
      const notionProperty = propertyMap[metric] || metric;
      const currentValue = (currentPage as any).properties[notionProperty]?.number || 0;
      const newValue = currentValue + amount;
      
      await notion.pages.update({
        page_id: pageId,
        properties: {
          [notionProperty]: {
            number: newValue
          }
        }
      });
      
      console.log(`✅ Updated existing entry for ${today}: ${metric} ${currentValue} → ${newValue}`);
    } else {
      // Create new entry for today
      const propertyMap: Record<string, string> = {
        'messages': 'Messages',
        'calls15Booked': '15 Calls Booked',
        'calls15Taken': '15 Calls Taken',
        'calls60Booked': '60 Calls Booked',
        'calls60Taken': '60 Calls Taken',
        'newClients': 'New Clients',
        'impressions': 'Impressions',
        'linkClicks': 'Link Clicks',
        'adSpend': 'Ad Spend (USD)',
        'totalAdSpend': 'Total Ad Spend',
        'contractedRevenue': 'Contracted Revenue',
        'collectedRevenue': 'Collected Revenue'
      };
      
      const notionProperty = propertyMap[metric] || metric;
      
      const properties: any = {
        Name: { title: [{ text: { content: today } }] },
        Date: {
          date: {
            start: today
          }
        },
        [notionProperty]: {
          number: amount
        }
      };
      
      // Add funnel if provided
      if (funnel) {
        properties.Funnel = {
          select: { name: funnel }
        };
      }
      
      const newPage = await notion.pages.create({
        parent: { database_id: DATABASE_ID },
        properties
      });
      
      pageId = newPage.id;
      console.log(`✅ Created new entry for ${today}: ${metric} = ${amount}`);
    }

    return NextResponse.json({ 
      success: true, 
      message: `Updated ${metric} by ${amount} for ${today}`,
      pageId 
    });

  } catch (error) {
    console.error('Error updating live metric:', error);
    return NextResponse.json({ 
      success: false, 
      error: 'Failed to update metric' 
    }, { status: 500 });
  }
}
