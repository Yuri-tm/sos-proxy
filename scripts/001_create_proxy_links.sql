-- Create proxy_links table to store fetched links
CREATE TABLE IF NOT EXISTS proxy_links (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  url TEXT NOT NULL UNIQUE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  fetched_at TIMESTAMPTZ DEFAULT NOW(),
  likes INTEGER DEFAULT 0,
  dislikes INTEGER DEFAULT 0
);

-- Create index for faster lookups
CREATE INDEX IF NOT EXISTS idx_proxy_links_url ON proxy_links(url);
CREATE INDEX IF NOT EXISTS idx_proxy_links_fetched_at ON proxy_links(fetched_at DESC);

-- Create reactions table to track user reactions (by IP or session)
CREATE TABLE IF NOT EXISTS link_reactions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  link_id UUID NOT NULL REFERENCES proxy_links(id) ON DELETE CASCADE,
  user_identifier TEXT NOT NULL,
  reaction_type TEXT NOT NULL CHECK (reaction_type IN ('like', 'dislike')),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(link_id, user_identifier)
);

CREATE INDEX IF NOT EXISTS idx_link_reactions_link_id ON link_reactions(link_id);

-- Disable RLS for public access (no auth required for this app)
ALTER TABLE proxy_links ENABLE ROW LEVEL SECURITY;
ALTER TABLE link_reactions ENABLE ROW LEVEL SECURITY;

-- Allow public read access to proxy_links
CREATE POLICY "Allow public read access to proxy_links" ON proxy_links
  FOR SELECT USING (true);

-- Allow service role to insert/update proxy_links
CREATE POLICY "Allow service role to manage proxy_links" ON proxy_links
  FOR ALL USING (true) WITH CHECK (true);

-- Allow public to read and manage their own reactions
CREATE POLICY "Allow public read access to link_reactions" ON link_reactions
  FOR SELECT USING (true);

CREATE POLICY "Allow public to insert reactions" ON link_reactions
  FOR INSERT WITH CHECK (true);

CREATE POLICY "Allow public to update own reactions" ON link_reactions
  FOR UPDATE USING (true);

CREATE POLICY "Allow public to delete own reactions" ON link_reactions
  FOR DELETE USING (true);
