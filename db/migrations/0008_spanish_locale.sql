-- Lets Spanish visitors send trip requests and reviews.
ALTER TABLE leads DROP CONSTRAINT leads_locale_check;
ALTER TABLE leads ADD CONSTRAINT leads_locale_check CHECK (locale IN ('en', 'de', 'es'));
ALTER TABLE site_reviews DROP CONSTRAINT site_reviews_locale_check;
ALTER TABLE site_reviews ADD CONSTRAINT site_reviews_locale_check CHECK (locale IN ('en', 'de', 'es'));
