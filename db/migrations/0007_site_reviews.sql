-- Traveler reviews sent from the website. Nothing is public until the owner approves it in the dashboard.
CREATE TABLE site_reviews (
  id           uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  author       text NOT NULL CHECK (char_length(author) BETWEEN 2 AND 60),
  -- Private: only for checking that the writer really traveled. Never shown on the site.
  email        text NOT NULL CHECK (char_length(email) BETWEEN 5 AND 254),
  country      char(2) NOT NULL,
  rating       smallint NOT NULL CHECK (rating BETWEEN 1 AND 5),
  body         text NOT NULL CHECK (char_length(body) BETWEEN 20 AND 600),
  locale       text NOT NULL CHECK (locale IN ('en', 'de')),
  status       text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected')),
  dedupe_hash  text NOT NULL UNIQUE,
  consented_at timestamptz NOT NULL DEFAULT now(),
  created_at   timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX site_reviews_status_idx ON site_reviews (status, created_at DESC);
ALTER TABLE site_reviews ENABLE ROW LEVEL SECURITY;
