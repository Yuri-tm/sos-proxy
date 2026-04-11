import { LinksGrid } from "@/components/links-grid"
import { Network } from "lucide-react"

export default function Home() {
  return (
    <main className="min-h-screen bg-background">
      {/* Header */}
      <header className="border-b bg-card">
        <div className="container mx-auto px-4 py-6">
          <div className="flex items-center gap-3">
            <div className="flex items-center justify-center w-10 h-10 rounded-lg bg-primary text-primary-foreground">
              <Network className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-xl font-semibold text-foreground">Proxy Links Hub</h1>
              <p className="text-sm text-muted-foreground">
                MTProto proxy links with QR codes - Updated weekly
              </p>
            </div>
          </div>
        </div>
      </header>

      {/* Info Banner */}
      <div className="bg-muted border-b">
        <div className="container mx-auto px-4 py-3">
          <p className="text-sm text-muted-foreground text-center">
            Links are automatically fetched weekly from the source. Scan QR codes or click to connect.
          </p>
        </div>
      </div>

      {/* Main Content */}
      <div className="container mx-auto px-4 py-8">
        <LinksGrid />
      </div>

      {/* Footer */}
      <footer className="border-t bg-card mt-auto">
        <div className="container mx-auto px-4 py-4">
          <p className="text-xs text-muted-foreground text-center">
            Data sourced from public repositories. Use responsibly.
          </p>
        </div>
      </footer>
    </main>
  )
}
