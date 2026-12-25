# Gapura Bola

An original pirate-adventure themed image host. Signed-in users can upload up to 100 JPG, PNG, or WEBP images (20 MB each), keep them in private Supabase Storage, and share individual image links or a gallery link. Galleries support public, unlisted, and private visibility. The browser requests short-lived signed image URLs from a Supabase Edge Function; storage is never public.

## Stack

- React, TypeScript, Vite
- Supabase Auth, Postgres with Row Level Security, and private Storage
- Supabase Edge Function for access-controlled gallery links
- JSZip for client-side gallery downloads

## Run locally

1. Create a Supabase project at [supabase.com](https://supabase.com/).
2. Copy `.env.example` to `.env` and set `VITE_SUPABASE_URL` and the project's public anon/publishable key. These public values are safe for the browser; never put the service-role key in a `VITE_` variable.
3. In the Supabase SQL Editor, run [`supabase/schema.sql`](supabase/schema.sql). This creates the metadata tables, RLS rules, and private `treasure-images` bucket.
4. Install the Supabase CLI, authenticate with `supabase login`, then link and deploy:

   ```sh
   supabase link --project-ref YOUR_PROJECT_REF
   supabase functions deploy shared-gallery
   ```

   The function is intentionally deployed without platform JWT verification (`supabase/config.toml`); it checks Supabase user tokens itself and only returns images for public/unlisted galleries or to the owner of a private gallery. Supabase supplies its service-role credential to deployed functions. Do not expose or copy that credential to the frontend.

5. In Supabase **Authentication → URL Configuration**, add your local and deployed app URLs to the allowed redirect URLs. Configure email confirmation or disable it for a private test project.
6. Start the frontend:

   ```sh
   npm install
   npm run dev
   ```

## Deployment

The repository includes a GitHub Pages workflow. Add repository Actions **variables** named `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`, then run **Actions → Deploy Gapura Bola → Run workflow**. The anon/publishable key is designed to be public; never add the service-role key to these variables. The workflow builds the static app and publishes `dist/`; a `404.html` fallback preserves `/gallery/*`, `/image/*`, and `/dashboard` routes.

Run the SQL schema in the Supabase SQL Editor and deploy the `shared-gallery` Edge Function before using uploads and share links. The optional **Deploy Supabase gallery function** workflow can publish the function after adding `SUPABASE_PROJECT_REF` as a repository Actions variable and `SUPABASE_ACCESS_TOKEN` as a repository Actions secret. Do not paste the access token or service-role key into source files or chat. Add `https://pablofransqq-sudo.github.io/gapura-bola/` to Supabase Auth's allowed redirect URLs.

The links are stable app routes; image delivery URLs expire after one hour and are renewed when a viewer opens the share link. Gallery metadata for public galleries is readable through the database policy; this app does not provide a public gallery-discovery page. Unlisted galleries are intended for anyone with the link (the slug is a random 40-bit identifier). Private galleries require the owner's authenticated session.

## Limits and operational notes

- Uploads require an account and an active Supabase project. Anonymous temporary uploads are not implemented.
- Each image is limited to 20 MB; a gallery accepts up to 100 images. Storage quota, bandwidth, database, and Edge Function use are subject to your Supabase plan and project limits. Check the current plan details before publishing.
- ZIP files are assembled in the visitor's browser, so large galleries use that device's memory and bandwidth.
- Gallery views/statistics, QR codes, social network integrations, billing, and server-side rate limiting are not included.
- Deleting a gallery removes its stored files before deleting metadata. If storage deletion fails, the gallery remains intact and the error is shown.
- Image previews are served from private Storage with short-lived signed URLs. The share routes do not expose the service-role key or permanent public bucket URLs.
