import { createClient } from '@/lib/supabase/server'
import { NextResponse } from 'next/server'

export const dynamic = 'force-dynamic'

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url)
    const userIdentifier = searchParams.get('userIdentifier')
    
    if (!userIdentifier) {
      return NextResponse.json([])
    }

    const supabase = await createClient()
    const { data, error } = await supabase
      .from("link_reactions")
      .select("link_id, reaction_type")
      .eq("user_identifier", userIdentifier)

    if (error) {
      console.error('[v0] Supabase error:', error.message)
      return NextResponse.json({ error: error.message }, { status: 500 })
    }

    return NextResponse.json(data)
  } catch (error) {
    console.error('[v0] API error:', error)
    return NextResponse.json({ error: 'Failed to fetch reactions' }, { status: 500 })
  }
}
