"use client"

import { useState } from "react"
import { Card, CardContent } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { ThumbsUp, ThumbsDown, ExternalLink, Copy, Check } from "lucide-react"
import { QRCode } from "./qr-code"
import { formatDistanceToNow } from "date-fns"

interface LinkCardProps {
  id: string
  url: string
  createdAt: string
  likes: number
  dislikes: number
  userReaction?: "like" | "dislike" | null
  onReaction: (id: string, type: "like" | "dislike") => void
}

export function LinkCard({
  id,
  url,
  createdAt,
  likes,
  dislikes,
  userReaction,
  onReaction,
}: LinkCardProps) {
  const [copied, setCopied] = useState(false)
  const [isReacting, setIsReacting] = useState(false)

  const handleCopy = async () => {
    await navigator.clipboard.writeText(url)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  const handleReaction = async (type: "like" | "dislike") => {
    if (isReacting) return
    setIsReacting(true)
    await onReaction(id, type)
    setIsReacting(false)
  }

  // Truncate URL for display
  const displayUrl = url.length > 40 ? url.substring(0, 40) + "..." : url

  return (
    <Card className="overflow-hidden transition-all hover:shadow-lg hover:border-primary/20">
      <CardContent className="p-4">
        <div className="flex flex-col items-center gap-4">
          {/* QR Code */}
          <div className="bg-card p-2 rounded-lg border">
            <QRCode value={url} size={120} />
          </div>

          {/* Link */}
          <div className="w-full space-y-2">
            <a
              href={url}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-1 text-sm text-primary hover:underline break-all"
              title={url}
            >
              <ExternalLink className="h-3 w-3 shrink-0" />
              <span className="truncate">{displayUrl}</span>
            </a>

            {/* Copy button */}
            <Button
              variant="outline"
              size="sm"
              onClick={handleCopy}
              className="w-full text-xs"
            >
              {copied ? (
                <>
                  <Check className="h-3 w-3 mr-1" />
                  Copied
                </>
              ) : (
                <>
                  <Copy className="h-3 w-3 mr-1" />
                  Copy Link
                </>
              )}
            </Button>
          </div>

          {/* Date */}
          <p className="text-xs text-muted-foreground">
            Added {formatDistanceToNow(new Date(createdAt), { addSuffix: true })}
          </p>

          {/* Reactions */}
          <div className="flex items-center gap-2 w-full">
            <Button
              variant={userReaction === "like" ? "default" : "outline"}
              size="sm"
              onClick={() => handleReaction("like")}
              disabled={isReacting}
              className="flex-1"
            >
              <ThumbsUp className="h-4 w-4 mr-1" />
              <span>{likes}</span>
            </Button>
            <Button
              variant={userReaction === "dislike" ? "destructive" : "outline"}
              size="sm"
              onClick={() => handleReaction("dislike")}
              disabled={isReacting}
              className="flex-1"
            >
              <ThumbsDown className="h-4 w-4 mr-1" />
              <span>{dislikes}</span>
            </Button>
          </div>
        </div>
      </CardContent>
    </Card>
  )
}
