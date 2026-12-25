import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, apikey, content-type',
  'Access-Control-Allow-Methods': 'GET, OPTIONS',
}

Deno.serve(async (request: Request) => {
  if (request.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders })
  if (request.method !== 'GET') return json({ error: 'Method not allowed.' }, 405)

  const projectUrl = Deno.env.get('SUPABASE_URL')
  const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')
  const anonKey = Deno.env.get('SUPABASE_ANON_KEY')
  if (!projectUrl || !serviceRoleKey || !anonKey) return json({ error: 'Gallery service is not configured.' }, 500)

  const admin = createClient(projectUrl, serviceRoleKey, { auth: { persistSession: false } })
  const requestUrl = new URL(request.url)
  const slug = requestUrl.searchParams.get('slug')
  const imageId = requestUrl.searchParams.get('image')
  if ((!slug && !imageId) || (slug && imageId)) return json({ error: 'Provide a gallery slug or image ID.' }, 400)

  let galleryQuery = admin.from('galleries').select('*')
  if (slug) galleryQuery = galleryQuery.eq('slug', slug)
  if (imageId) {
    const { data: image, error: imageError } = await admin.from('images')
      .select('gallery_id').eq('id', imageId).maybeSingle()
    if (imageError) return json({ error: 'Could not load this image.' }, 500)
    if (!image) return json({ error: 'This image could not be found.' }, 404)
    galleryQuery = galleryQuery.eq('id', image.gallery_id)
  }
  const { data: gallery, error: galleryError } = await galleryQuery.maybeSingle()
  if (galleryError) return json({ error: 'Could not load this gallery.' }, 500)
  if (!gallery) return json({ error: 'This gallery could not be found.' }, 404)

  const authorization = request.headers.get('Authorization') ?? ''
  const accessToken = authorization.startsWith('Bearer ') ? authorization.slice(7) : ''
  let userId: string | null = null
  if (accessToken && accessToken !== anonKey) {
    const { data, error } = await admin.auth.getUser(accessToken)
    if (!error) userId = data.user?.id ?? null
  }
  if (gallery.visibility === 'private' && gallery.owner_id !== userId) {
    return json({ error: 'This gallery is private. Sign in as its owner to view it.' }, 403)
  }

  let imagesQuery = admin.from('images')
    .select('id,gallery_id,name,size,mime_type,storage_path,created_at')
    .eq('gallery_id', gallery.id)
    .order('created_at', { ascending: true })
  if (imageId) imagesQuery = imagesQuery.eq('id', imageId)
  const { data: images, error: imagesError } = await imagesQuery
  if (imagesError) return json({ error: 'Could not load gallery images.' }, 500)

  const paths = (images ?? []).map((image) => image.storage_path)
  const { data: signed, error: signedError } = paths.length
    ? await admin.storage.from('treasure-images').createSignedUrls(paths, 3600)
    : { data: [], error: null }
  if (signedError || !signed) return json({ error: 'Could not prepare secure image links.' }, 500)
  const enrichedImages = images!.map((image, index) => {
    const signedImage = signed[index]
    return { ...image, url: signedImage?.signedUrl ?? null }
  })
  if (enrichedImages.some((image) => !image.url)) return json({ error: 'One or more images are unavailable.' }, 500)
  return json({ gallery, images: enrichedImages })
})

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, 'Content-Type': 'application/json', 'Cache-Control': 'no-store' },
  })
}
