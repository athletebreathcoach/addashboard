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

    const response = await notion.databases.query({
      database_id: DATABASE_ID,
      sorts: [
        {
          property: 'Last Message Time',
          direction: 'descending',
        },
      ],
    });

    const users = response.results.map((page: any) => ({
      id: page.id,
      username: page.properties.Username?.title?.[0]?.plain_text || '',
      fullName: page.properties['Full Name']?.rich_text?.[0]?.plain_text || '',
      profilePic: '', // Profile pic removed
      lastMessage: page.properties['Last Message']?.rich_text?.[0]?.plain_text || '',
      lastMessageTime: page.properties['Last Message Time']?.date?.start || '',
      messageCount: page.properties['Message Count']?.number || 0,
      status: page.properties.Status?.select?.name || 'active',
      tags: page.properties.Tags?.multi_select?.map((tag: any) => tag.name) || [],
      notes: page.properties.Notes?.rich_text?.[0]?.plain_text || '',
      funnel: page.properties.Funnel?.select?.name || '',
    }));

    const jsonResponse = NextResponse.json(users);
    
    // Add CORS headers for Chrome extension
    jsonResponse.headers.set('Access-Control-Allow-Origin', '*');
    jsonResponse.headers.set('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
    jsonResponse.headers.set('Access-Control-Allow-Headers', 'Content-Type');
    
    return jsonResponse;
  } catch (error) {
    console.error('Error fetching from Notion:', error);
    return NextResponse.json({ error: 'Failed to fetch data' }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    console.log('🔄 POST request received for Instagram DM user');
    
    if (!DATABASE_ID) {
      console.log('❌ No DATABASE_ID configured');
      return NextResponse.json({ error: 'Database ID not configured' }, { status: 500 });
    }

    const body = await request.json();
    const { username, fullName, lastMessage, messageCount, status, tags, notes, funnel } = body;
    
    console.log('📝 Saving user to Notion:', {
      username,
      fullName,
      status,
      tags,
      messageCount,
      funnel
    });
    
    // Debug funnel specifically
    console.log('🎯 API: Funnel value received:', funnel);
    console.log('🎯 API: Funnel type:', typeof funnel);
    console.log('🎯 API: Funnel trimmed:', funnel?.trim());
    console.log('🎯 API: Will save funnel?', !!(funnel && funnel.trim()));

    const response = await notion.pages.create({
      parent: { database_id: DATABASE_ID },
      properties: {
        'Username': {
          title: [
            {
              text: {
                content: username,
              },
            },
          ],
        },
        'Full Name': {
          rich_text: [
            {
              text: {
                content: fullName,
              },
            },
          ],
        },

        'Last Message': {
          rich_text: [
            {
              text: {
                content: lastMessage,
              },
            },
          ],
        },
        'Last Message Time': {
          date: {
            start: new Date().toISOString(),
          },
        },
        'Message Count': {
          number: messageCount,
        },
        'Status': {
          select: {
            name: status,
          },
        },
        'Tags': {
          multi_select: tags.map((tag: string) => ({ name: tag })),
        },
        'Notes': {
          rich_text: [
            {
              text: {
                content: notes,
              },
            },
          ],
        },
        ...(funnel && funnel.trim() ? {
          'Funnel': {
            select: {
              name: funnel.trim(),
            },
          },
        } : {}),
      },
    });

    console.log('✅ User saved successfully to Notion:', response.id);
    const jsonResponse = NextResponse.json({ id: response.id, success: true });
    
    // Add CORS headers for Chrome extension
    jsonResponse.headers.set('Access-Control-Allow-Origin', '*');
    jsonResponse.headers.set('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
    jsonResponse.headers.set('Access-Control-Allow-Headers', 'Content-Type');
    
    return jsonResponse;
  } catch (error) {
    console.error('❌ Error creating user in Notion:', error);
    console.error('❌ Error details:', error instanceof Error ? error.message : 'Unknown error');
    const errorResponse = NextResponse.json({ 
      error: 'Failed to create record', 
      details: error instanceof Error ? error.message : 'Unknown error' 
    }, { status: 500 });
    
    // Add CORS headers even for errors
    errorResponse.headers.set('Access-Control-Allow-Origin', '*');
    errorResponse.headers.set('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
    errorResponse.headers.set('Access-Control-Allow-Headers', 'Content-Type');
    
    return errorResponse;
  }
}

export async function PUT(request: NextRequest) {
  try {
    const body = await request.json();
    const { id, username, fullName, lastMessage, messageCount, status, tags, notes, funnel } = body;

    const response = await notion.pages.update({
      page_id: id,
      properties: {
        'Username': {
          title: [
            {
              text: {
                content: username,
              },
            },
          ],
        },
        'Full Name': {
          rich_text: [
            {
              text: {
                content: fullName,
              },
            },
          ],
        },

        'Last Message': {
          rich_text: [
            {
              text: {
                content: lastMessage,
              },
            },
          ],
        },
        'Message Count': {
          number: messageCount,
        },
        'Status': {
          select: {
            name: status,
          },
        },
        'Tags': {
          multi_select: tags.map((tag: string) => ({ name: tag })),
        },
        'Notes': {
          rich_text: [
            {
              text: {
                content: notes,
              },
            },
          ],
        },
        ...(funnel && funnel.trim() ? {
          'Funnel': {
            select: {
              name: funnel.trim(),
            },
          },
        } : {}),
      },
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Error updating in Notion:', error);
    return NextResponse.json({ error: 'Failed to update record' }, { status: 500 });
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get('id');

    if (!id) {
      return NextResponse.json({ error: 'ID is required' }, { status: 400 });
    }

    await notion.pages.update({
      page_id: id,
      archived: true,
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Error deleting from Notion:', error);
    return NextResponse.json({ error: 'Failed to delete record' }, { status: 500 });
  }
}

// Handle preflight requests for CORS
export async function OPTIONS() {
  return new Response(null, {
    status: 200,
    headers: {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type',
    },
  });
}
