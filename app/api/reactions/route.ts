import { createAdminClient } from '@/lib/supabase/server'
import { NextResponse } from 'next/server'
import { headers } from 'next/headers'

export async function POST(request: Request) {
  try {
    const { linkId, reactionType } = await request.json()
    
    if (!linkId || !['like', 'dislike'].includes(reactionType)) {
      return NextResponse.json({ error: 'Invalid request' }, { status: 400 })
    }

    // Get user identifier from IP or forwarded header
    const headersList = await headers()
    const forwarded = headersList.get('x-forwarded-for')
    const ip = forwarded?.split(',')[0] || 'anonymous'
    const userIdentifier = `ip:${ip}`

    const supabase = createAdminClient()

    // Check if user already reacted to this link
    const { data: existingReaction } = await supabase
      .from('link_reactions')
      .select('*')
      .eq('link_id', linkId)
      .eq('user_identifier', userIdentifier)
      .single()

    if (existingReaction) {
      if (existingReaction.reaction_type === reactionType) {
        // Remove reaction (toggle off)
        await supabase
          .from('link_reactions')
          .delete()
          .eq('id', existingReaction.id)

        // Decrement count
        const column = reactionType === 'like' ? 'likes' : 'dislikes'
        await supabase.rpc('decrement_reaction', { 
          link_uuid: linkId, 
          column_name: column 
        })

        return NextResponse.json({ action: 'removed', reactionType })
      } else {
        // Change reaction type
        await supabase
          .from('link_reactions')
          .update({ reaction_type: reactionType })
          .eq('id', existingReaction.id)

        // Update counts - increment new, decrement old
        const oldColumn = existingReaction.reaction_type === 'like' ? 'likes' : 'dislikes'
        const newColumn = reactionType === 'like' ? 'likes' : 'dislikes'
        
        await supabase.rpc('decrement_reaction', { 
          link_uuid: linkId, 
          column_name: oldColumn 
        })
        await supabase.rpc('increment_reaction', { 
          link_uuid: linkId, 
          column_name: newColumn 
        })

        return NextResponse.json({ action: 'changed', reactionType })
      }
    } else {
      // Insert new reaction
      await supabase
        .from('link_reactions')
        .insert({
          link_id: linkId,
          user_identifier: userIdentifier,
          reaction_type: reactionType,
        })

      // Increment count
      const column = reactionType === 'like' ? 'likes' : 'dislikes'
      await supabase.rpc('increment_reaction', { 
        link_uuid: linkId, 
        column_name: column 
      })

      return NextResponse.json({ action: 'added', reactionType })
    }
  } catch (error) {
    console.error('[v0] Reaction error:', error)
    return NextResponse.json({ error: 'Failed to process reaction' }, { status: 500 })
  }
}

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url)
  const linkId = searchParams.get('linkId')

  if (!linkId) {
    return NextResponse.json({ error: 'Link ID required' }, { status: 400 })
  }

  const headersList = await headers()
  const forwarded = headersList.get('x-forwarded-for')
  const ip = forwarded?.split(',')[0] || 'anonymous'
  const userIdentifier = `ip:${ip}`

  const supabase = createAdminClient()

  const { data: reaction } = await supabase
    .from('link_reactions')
    .select('reaction_type')
    .eq('link_id', linkId)
    .eq('user_identifier', userIdentifier)
    .single()

  return NextResponse.json({ userReaction: reaction?.reaction_type || null })
}
