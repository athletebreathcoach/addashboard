import { NextRequest, NextResponse } from 'next/server';
import { promises as fs } from 'fs';
import { join } from 'path';
import { getWritableDataDir } from '../../../lib/serverPaths';

// File-based storage for active funnel (persists across server restarts)
const FUNNEL_FILE = join(getWritableDataDir(), 'messenger-ads-active-funnel.json');

export const runtime = 'nodejs';

// Ensure data directory exists
async function ensureDataDir() {
  try {
    await fs.mkdir(getWritableDataDir(), { recursive: true });
  } catch (error) {
    // Directory might already exist, that's fine
  }
}

// Get active funnel from file
async function getActiveFunnel(): Promise<string> {
  try {
    await ensureDataDir();
    const data = await fs.readFile(FUNNEL_FILE, 'utf8');
    const parsed = JSON.parse(data);
    return parsed.activeFunnel || '';
  } catch (error) {
    // File doesn't exist or is invalid, return empty string
    console.log('📁 No active funnel file found for messenger ads, using empty funnel');
    return '';
  }
}

// Save active funnel to file
async function saveActiveFunnel(funnel: string): Promise<void> {
  try {
    await ensureDataDir();
    await fs.writeFile(FUNNEL_FILE, JSON.stringify({ activeFunnel: funnel }, null, 2));
    console.log('💾 Active funnel saved to file for messenger ads:', funnel);
  } catch (error) {
    console.error('❌ Failed to save active funnel to file for messenger ads:', error);
    throw error;
  }
}

export async function GET() {
  try {
    const activeFunnel = await getActiveFunnel();
    console.log('🔄 API: Getting active funnel from file for messenger ads:', activeFunnel);
    const jsonResponse = NextResponse.json({ activeFunnel });
    
    // Add CORS headers for Chrome extension
    jsonResponse.headers.set('Access-Control-Allow-Origin', '*');
    jsonResponse.headers.set('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
    jsonResponse.headers.set('Access-Control-Allow-Headers', 'Content-Type');
    
    return jsonResponse;
  } catch (error) {
    console.error('Error getting active funnel for messenger ads:', error);
    const errorResponse = NextResponse.json({ error: 'Failed to get active funnel' }, { status: 500 });
    
    // Add CORS headers even for errors
    errorResponse.headers.set('Access-Control-Allow-Origin', '*');
    errorResponse.headers.set('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
    errorResponse.headers.set('Access-Control-Allow-Headers', 'Content-Type');
    
    return errorResponse;
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { funnel } = body;
    
    const activeFunnel = funnel || '';
    await saveActiveFunnel(activeFunnel);
    console.log('✅ API: Active funnel set in file for messenger ads:', activeFunnel);
    
    const jsonResponse = NextResponse.json({ activeFunnel, success: true });
    
    // Add CORS headers for Chrome extension
    jsonResponse.headers.set('Access-Control-Allow-Origin', '*');
    jsonResponse.headers.set('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
    jsonResponse.headers.set('Access-Control-Allow-Headers', 'Content-Type');
    
    return jsonResponse;
  } catch (error) {
    console.error('Error setting active funnel for messenger ads:', error);
    const errorResponse = NextResponse.json({ error: 'Failed to set active funnel' }, { status: 500 });
    
    // Add CORS headers even for errors
    errorResponse.headers.set('Access-Control-Allow-Origin', '*');
    errorResponse.headers.set('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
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
      'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type',
    },
  });
}
