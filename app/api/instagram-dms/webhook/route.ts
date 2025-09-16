import { NextRequest, NextResponse } from 'next/server';
import { Client } from '@notionhq/client';

export const runtime = 'nodejs';

const notion = new Client({
  auth: process.env.NOTION_API_KEY,
});

const DATABASE_ID = process.env.NOTION_DATABASE_ID;

interface WebhookPayload {
  contactId?: string;
  username?: string;
  message?: string;
  timestamp?: string;
  type?: 'reply' | 'message';
  source?: 'instagram' | 'whatsapp' | 'sms';
}

export async function POST(request: NextRequest) {
  try {
    console.log('🔄 Instagram DM webhook received');
    
    if (!DATABASE_ID) {
      console.log('❌ No DATABASE_ID configured');
      return NextResponse.json({ error: 'Database ID not configured' }, { status: 500 });
    }

    const body: WebhookPayload = await request.json();
    console.log('📨 Webhook payload:', body);

    const { username, message, timestamp, type = 'reply', source = 'instagram' } = body;

    if (!username) {
      console.log('❌ No username provided in webhook');
      return NextResponse.json({ error: 'Username is required' }, { status: 400 });
    }

    // Search for the user in Notion database by username
    const searchResponse = await notion.databases.query({
      database_id: DATABASE_ID,
      filter: {
        property: 'Username',
        title: {
          equals: username,
        },
      },
    });

    if (searchResponse.results.length === 0) {
      console.log(`❌ User ${username} not found in database`);
      return NextResponse.json({ error: 'User not found' }, { status: 404 });
    }

    const userPage = searchResponse.results[0] as any;
    const currentStatus = userPage.properties.Status?.select?.name || 'pending';
    const currentMessageCount = userPage.properties['Message Count']?.number || 0;
    const currentTags = userPage.properties.Tags?.multi_select?.map((tag: any) => tag.name) || [];

    // Update user with reply information
    const updateData: any = {
      'Last Message': {
        rich_text: [
          {
            text: {
              content: message || 'Replied to your message',
            },
          },
        ],
      },
      'Last Message Time': {
        date: {
          start: timestamp || new Date().toISOString(),
        },
      },
      'Message Count': {
        number: currentMessageCount + 1,
      },
    };

    // If this is a reply and user was pending, mark as active
    if (type === 'reply' && currentStatus === 'pending') {
      updateData.Status = {
        select: {
          name: 'active',
        },
      };
      
      // Add "replied" tag if not already present
      if (!currentTags.includes('replied')) {
        updateData.Tags = {
          multi_select: [
            ...currentTags.map((tag: string) => ({ name: tag })),
            { name: 'replied' },
          ],
        };
      }
    }

    // Update the user in Notion
    const response = await notion.pages.update({
      page_id: userPage.id,
      properties: updateData,
    });

    console.log(`✅ Updated user ${username} with reply data`);
    console.log(`📊 New status: ${updateData.Status?.select?.name || currentStatus}`);
    console.log(`📊 New message count: ${updateData['Message Count'].number}`);

    // Return success response
    const jsonResponse = NextResponse.json({ 
      success: true, 
      userId: userPage.id,
      username,
      status: updateData.Status?.select?.name || currentStatus,
      messageCount: updateData['Message Count'].number,
      tags: updateData.Tags?.multi_select?.map((tag: any) => tag.name) || currentTags
    });
    
    // Add CORS headers
    jsonResponse.headers.set('Access-Control-Allow-Origin', '*');
    jsonResponse.headers.set('Access-Control-Allow-Methods', 'POST, OPTIONS');
    jsonResponse.headers.set('Access-Control-Allow-Headers', 'Content-Type');
    
    return jsonResponse;

  } catch (error) {
    console.error('❌ Error processing webhook:', error);
    const errorResponse = NextResponse.json({ error: 'Failed to process webhook' }, { status: 500 });
    
    // Add CORS headers even for errors
    errorResponse.headers.set('Access-Control-Allow-Origin', '*');
    errorResponse.headers.set('Access-Control-Allow-Methods', 'POST, OPTIONS');
    errorResponse.headers.set('Access-Control-Allow-Headers', 'Content-Type');
    
    return errorResponse;
  }
}

// Handle preflight requests for CORS
export async function OPTIONS() {
  return new Response(null, {
    status: 200,
    headers: {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'POST, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type',
    },
  });
}

