import { createAdminClient } from '@/lib/supabase/server'
import { NextResponse } from 'next/server'

const PROXY_LIST_URL = 'https://raw.githubusercontent.com/Grim1313/mtproto-for-telegram/master/all_proxies.txt'

export const dynamic = 'force-dynamic'
export const maxDuration = 60

export async function GET(request: Request) {
  // Verify cron secret for security (optional but recommended)
  const authHeader = request.headers.get('authorization')
  if (authHeader !== `Bearer ${process.env.CRON_SECRET}`) {
    // Allow manual triggers in development
    if (process.env.NODE_ENV === 'production' && process.env.CRON_SECRET) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }
  }

  try {
    // Fetch the proxy list from GitHub
    const response = await fetch(PROXY_LIST_URL, {
      cache: 'no-store',
    })
    
    if (!response.ok) {
      throw new Error(`Failed to fetch proxy list: ${response.status}`)
    }

    const text = await response.text()
    
    // Parse links - each line is a separate link
    const links = text
      .split('\n')
      .map(line => line.trim())
      .filter(line => line.length > 0 && (line.startsWith('http') || line.startsWith('tg://')))
    
    // Remove duplicates
    const uniqueLinks = [...new Set(links)]
    
    console.log(`[v0] Found ${uniqueLinks.length} unique links`)

    // Insert links into database
    const supabase = createAdminClient()
    const now = new Date().toISOString()
    
    // Upsert links - update fetched_at if already exists, insert if new
    const { data, error } = await supabase
      .from('proxy_links')
      .upsert(
        uniqueLinks.map(url => ({
          url,
          fetched_at: now,
        })),
        { 
          onConflict: 'url',
          ignoreDuplicates: false,
        }
      )
      .select()

    if (error) {
      console.error('[v0] Database error:', error)
      throw error
    }

    return NextResponse.json({
      success: true,
      message: `Processed ${uniqueLinks.length} unique links`,
      timestamp: now,
    })
  } catch (error) {
    console.error('[v0] Cron job error:', error)
    return NextResponse.json(
      { error: 'Failed to fetch and process links' },
      { status: 500 }
    )
  }
}
