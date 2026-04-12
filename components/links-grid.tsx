"use client"

import { useCallback, useState } from "react"
import useSWR, { mutate } from "swr"
import { LinkCard } from "./link-card"
import { Spinner } from "@/components/ui/spinner"
import { Button } from "@/components/ui/button"
import { RefreshCw } from "lucide-react"

interface ProxyLink {
  id: string
  url: string
  created_at: string
  likes: number
  dislikes: number
}

interface UserReaction {
  link_id: string
  reaction_type: "like" | "dislike"
}

// Generate a unique identifier for the user (stored in localStorage)
function getUserIdentifier(): string {
  if (typeof window === "undefined") return ""
  
  let identifier = localStorage.getItem("user_identifier")
  if (!identifier) {
    identifier = `user_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`
    localStorage.setItem("user_identifier", identifier)
  }
  return identifier
}

const fetcher = async (url: string) => {
  const response = await fetch(url)
  if (!response.ok) {
    throw new Error('Failed to fetch links')
  }
  return response.json() as Promise<ProxyLink[]>
}

const fetchUserReactions = async (url: string) => {
  const userIdentifier = getUserIdentifier()
  if (!userIdentifier) return []

  const response = await fetch(`${url}?userIdentifier=${encodeURIComponent(userIdentifier)}`)
  if (!response.ok) {
    throw new Error('Failed to fetch reactions')
  }
  return response.json() as Promise<UserReaction[]>
}

export function LinksGrid() {
  const { data: links, error, isLoading } = useSWR<ProxyLink[]>("/api/links", fetcher)
  const { data: userReactions } = useSWR<UserReaction[]>("/api/user-reactions", fetchUserReactions)
  const [isFetching, setIsFetching] = useState(false)

  const handleRefresh = async () => {
    setIsFetching(true)
    try {
      const response = await fetch("/api/cron/fetch-links", {
        method: "GET",
        headers: {
          "x-manual-trigger": "true",
        },
      })
      if (response.ok) {
        await mutate("/api/links")
      }
    } catch (err) {
      console.error("Failed to refresh links:", err)
    } finally {
      setIsFetching(false)
    }
  }

  const handleReaction = useCallback(async (linkId: string, type: "like" | "dislike") => {
    const userIdentifier = getUserIdentifier()
    if (!userIdentifier) return

    try {
      const response = await fetch("/api/reactions", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          linkId,
          reactionType: type,
          userIdentifier,
        }),
      })

      if (response.ok) {
        await mutate("/api/links")
        await mutate("/api/user-reactions")
      }
    } catch (err) {
      console.error("Failed to react:", err)
    }
  }, [])

  const getUserReaction = (linkId: string): "like" | "dislike" | null => {
    const reaction = userReactions?.find((r) => r.link_id === linkId)
    return reaction?.reaction_type ?? null
  }

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-20">
        <Spinner className="h-8 w-8" />
      </div>
    )
  }

  if (error) {
    return (
      <div className="flex flex-col items-center justify-center py-20 gap-4">
        <p className="text-destructive">Failed to load links</p>
        <Button onClick={() => mutate("/api/links")} variant="outline">
          Try Again
        </Button>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <p className="text-sm text-muted-foreground">
          {links?.length ?? 0} links available
        </p>
        <Button
          onClick={handleRefresh}
          disabled={isFetching}
          variant="outline"
          size="sm"
        >
          <RefreshCw className={`h-4 w-4 mr-2 ${isFetching ? "animate-spin" : ""}`} />
          {isFetching ? "Fetching..." : "Refresh Links"}
        </Button>
      </div>

      {links && links.length > 0 ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
          {links.map((link) => (
            <LinkCard
              key={link.id}
              id={link.id}
              url={link.url}
              createdAt={link.created_at}
              likes={link.likes}
              dislikes={link.dislikes}
              userReaction={getUserReaction(link.id)}
              onReaction={handleReaction}
            />
          ))}
        </div>
      ) : (
        <div className="flex flex-col items-center justify-center py-20 gap-4 text-center">
          <p className="text-muted-foreground">No links available yet</p>
          <p className="text-sm text-muted-foreground">
            Click the refresh button to fetch links from the source
          </p>
          <Button onClick={handleRefresh} disabled={isFetching}>
            <RefreshCw className={`h-4 w-4 mr-2 ${isFetching ? "animate-spin" : ""}`} />
            Fetch Links Now
          </Button>
        </div>
      )}
    </div>
  )
}
