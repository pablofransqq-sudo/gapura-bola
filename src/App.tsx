import { AnimatePresence, motion } from 'framer-motion'
import {
  Anchor, ArrowDownToLine, ArrowRight, Check, ChevronLeft, ChevronRight,
  Compass, Copy, ExternalLink, ImagePlus, Images, LoaderCircle, LockKeyhole,
  LogIn, LogOut, Menu, Plus, Search, Share2, ShipWheel, Sparkles, Trash2,
  UploadCloud, X,
} from 'lucide-react'
import JSZip from 'jszip'
import { useCallback, useEffect, useMemo, useRef, useState, type ChangeEvent, type DragEvent, type FormEvent, type ReactNode } from 'react'
import { Brand } from './components/Brand'
import { createSlug, formatBytes, formatDate } from './lib/format'
import { storageBucket, supabase, supabaseReady } from './lib/supabase'
import { absoluteAppHref, appHref, appPathname } from './lib/urls'
import type { Gallery, GalleryPayload, ImageRecord, Visibility } from './lib/types'
import './App.css'

const MAX_FILES = 100
const MAX_FILE_SIZE = 20 * 1024 * 1024
const ACCEPTED_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp'])
const initialPath = appPathname()
const sharedPath = initialPath.match(/^\/(gallery|image)\/([^/]+)/)

type User = { id: string; email?: string }
type QueueItem = { id: string; file: File; preview: string }

function App() {
  const [user, setUser] = useState<User | null>(null)
  const [authLoading, setAuthLoading] = useState(supabaseReady)
  const [mobileNav, setMobileNav] = useState(false)
  const [toast, setToast] = useState('')

  useEffect(() => {
    if (!supabase) return
    void supabase.auth.getSession().then(({ data }) => {
      setUser(data.session?.user ?? null)
      setAuthLoading(false)
    })
    const { data } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user ?? null)
    })
    return () => data.subscription.unsubscribe()
  }, [])

  const notify = useCallback((message: string) => {
    setToast(message)
    window.setTimeout(() => setToast(''), 3600)
  }, [])

  const signOut = async () => {
    if (!supabase) return
    const { error } = await supabase.auth.signOut()
    if (error) notify(error.message)
    else notify('Signed out. Fair winds!')
  }

  if (sharedPath) {
    return <SharedView kind={sharedPath[1] as 'gallery' | 'image'} identifier={sharedPath[2]} notify={notify} />
  }

  const isDashboard = initialPath === '/dashboard'
  const configured = supabaseReady

  return (
    <div className="app-shell">
      <header className="topbar">
        <Brand />
        <button className="mobile-menu icon-button" aria-label="Open menu" onClick={() => setMobileNav(!mobileNav)}>
          {mobileNav ? <X size={20} /> : <Menu size={20} />}
        </button>
        <nav className={`nav-links${mobileNav ? ' nav-open' : ''}`}>
          <a href={appHref('/#home')} onClick={() => setMobileNav(false)}>Home</a>
          <a href={appHref('/#upload')} onClick={() => setMobileNav(false)}>Upload</a>
          <a href={user ? appHref('/dashboard#gallery-list') : appHref('/#upload')} onClick={() => setMobileNav(false)}>Gallery</a>
          {user && <a href={appHref('/dashboard')} onClick={() => setMobileNav(false)}>Dashboard</a>}
          <a href={appHref('/#about')} onClick={() => setMobileNav(false)}>About</a>
        </nav>
        <div className="nav-actions">
          {user ? (
            <>
              <a className="user-chip" href={appHref('/dashboard')}><span className="online-dot" />{user.email?.split('@')[0] ?? 'Captain'}</a>
              <button className="icon-button signout" aria-label="Sign out" onClick={() => void signOut()}><LogOut size={17} /></button>
            </>
          ) : (
            <a className="button button-quiet button-small" href={appHref('/#upload')}><LogIn size={15} /> Sign in</a>
          )}
        </div>
      </header>

      {isDashboard ? (
        <main className="dashboard-page">
          <div className="dashboard-heading">
            <div><p className="eyebrow"><Compass size={14} /> CAPTAIN'S LOG</p><h1>Your treasure chest</h1><p className="muted">All your images and shareable galleries, in one place.</p></div>
            <a className="button button-gold" href={appHref('/#upload')}><Plus size={17} /> New upload</a>
          </div>
          {!configured ? <SetupNotice /> : authLoading ? <Loading /> : !user ? <AuthCard notify={notify} /> : <Dashboard user={user} notify={notify} />}
        </main>
      ) : (
        <main>
          <section className="hero" id="home">
            <div className="hero-stars" aria-hidden="true" />
            <div className="hero-copy">
              <p className="eyebrow"><Sparkles size={14} /> YOUR NEXT GREAT ADVENTURE STARTS HERE</p>
              <h1>YOUR IMAGES,<br /><em>ONE TREASURE LINK!</em></h1>
              <p className="hero-description">Upload, store, and share your images in one simple link.</p>
              <div className="hero-actions">
                <a className="button button-gold" href="#upload">Start uploading <ArrowRight size={17} /></a>
                <a className="text-link" href="#how"><span className="play-mark">▶</span> See how it works</a>
              </div>
              <div className="hero-proof"><span className="proof-avatars"><i>✦</i><i>☼</i><i>✧</i></span><span><b>One link. Every image.</b><br />Made for sharing the journey.</span></div>
            </div>
            <div className="hero-art" aria-label="Original illustrated pirate ship sailing beneath a golden compass">
              <div className="moon-glow" />
              <div className="hero-compass"><ShipWheel size={72} strokeWidth={0.75} /><span>✦</span></div>
              <div className="cloud cloud-one" /><div className="cloud cloud-two" />
              <svg className="hero-ship" viewBox="0 0 620 410" role="img" aria-label="A small pirate ship sailing toward a distant island">
                <defs>
                  <linearGradient id="sail" x1="0" x2="1" y1="0" y2="1"><stop stopColor="#f5e8c8"/><stop offset="1" stopColor="#cdb68b"/></linearGradient>
                  <linearGradient id="hull" x1="0" x2="0" y1="0" y2="1"><stop stopColor="#8d512f"/><stop offset="1" stopColor="#452c2b"/></linearGradient>
                  <filter id="glow"><feGaussianBlur stdDeviation="12"/></filter>
                </defs>
                <ellipse cx="322" cy="335" rx="170" ry="24" fill="#eeb961" opacity=".17" filter="url(#glow)" />
                <path d="M355 279c21-33 40-52 69-61 22-7 41-3 61 9-18 6-31 18-41 37l-17 32-91 1Z" fill="#112538"/>
                <path d="m338 301 91-19 58 29-23 13-119-1-25-11 18-11Z" fill="#192f3b"/>
                <path d="M144 316q157 37 344-5l-36 54q-124 36-267-4l-41-45Z" fill="url(#hull)" stroke="#d8a75b" strokeWidth="3"/>
                <path d="M169 325q142 32 300-5M190 344q123 24 260-5" fill="none" stroke="#c18349" strokeWidth="3" opacity=".7"/>
                <path d="M296 301V96" stroke="#d6b77f" strokeWidth="8" strokeLinecap="round"/>
                <path d="m300 112 127 50-127 13V112Z" fill="url(#sail)" stroke="#977e5d" strokeWidth="3"/>
                <path d="m290 126-100 47 100 8v-55Z" fill="#e8d8b6" stroke="#977e5d" strokeWidth="3"/>
                <path d="m309 191 96 37-96 11v-48Z" fill="#eee0c1" stroke="#977e5d" strokeWidth="3"/>
                <path d="M294 98q23 8 34 0l-17-31-17 31Z" fill="#dfb851"/>
                <path d="m314 96 22-1-3 11h-20" fill="#d3543f"/>
                <circle cx="347" cy="178" r="15" fill="#22344a" stroke="#a88753" strokeWidth="2"/>
                <path d="M341 178h12m-6-6v12" stroke="#edc779" strokeWidth="2"/>
                <path d="M162 375q80-16 129 5 58 25 131-1 42-14 85-4" fill="none" stroke="#6bc4c5" strokeWidth="4" strokeLinecap="round" opacity=".65"/>
                <path d="M184 391q64-12 107 6 62 22 124-3 47-18 80-5" fill="none" stroke="#74d1d0" strokeWidth="2" strokeLinecap="round" opacity=".45"/>
                <path d="m190 314-21 12 7 19m76-28-10 37m74-35 5 39m65-47 12 39m66-49 19 32" stroke="#302d34" strokeWidth="4"/>
                <path d="M257 244q13-8 27 0m43-19q8-6 17 0m-87 42q8-5 17 0" fill="none" stroke="#f1c871" strokeWidth="2" opacity=".7"/>
              </svg>
              <div className="art-caption"><span className="caption-dot" /> SOMEWHERE BEYOND THE HORIZON</div>
              <div className="sea-floor"><span /><span /><span /></div>
            </div>
            <div className="hero-bottom"><span>SCROLL TO EXPLORE</span><div className="scroll-line" /><span>01 — 03</span></div>
          </section>

          <section className="upload-section section-wrap" id="upload">
            <div className="section-intro">
              <p className="eyebrow"><Anchor size={14} /> SEND YOUR MEMORIES TO SEA</p>
              <h2>Gather your crew.</h2>
              <p>Drop your photos in the treasure chest. We’ll pack them into one gallery link, ready to share.</p>
            </div>
            {!configured ? <SetupNotice /> : authLoading ? <Loading /> : !user ? <AuthCard notify={notify} /> : <UploadWorkspace user={user} notify={notify} />}
          </section>

          <section className="steps-section" id="how">
            <div className="section-wrap">
              <p className="eyebrow"><Compass size={14} /> NO MAP REQUIRED</p>
              <h2>A little treasure in <em>three steps.</em></h2>
              <div className="step-grid">
                <StepCard number="01" icon={<ImagePlus />} title="Pick your photos" text="Choose up to 100 JPG, PNG, or WEBP images. Drag, drop, and arrange your haul." />
                <StepCard number="02" icon={<Sparkles />} title="Make a gallery" text="Give your collection a name, set who can see it, and let us bundle it up." />
                <StepCard number="03" icon={<Share2 />} title="Share the link" text="One tidy link opens your whole gallery. Friends can browse or download." />
              </div>
            </div>
          </section>
          <footer className="footer section-wrap" id="about"><Brand compact /><span>© 2026 Gapura Bola · A safe harbor for your memories.</span><a href="#home">Back to top ↑</a></footer>
        </main>
      )}
      <AnimatePresence>{toast && <motion.div className="toast" initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 14 }}><Check size={17} />{toast}</motion.div>}</AnimatePresence>
    </div>
  )
}

function SetupNotice() {
  return <div className="setup-notice"><LockKeyhole size={20} /><div><b>Connect your Supabase project to set sail</b><p>Add your project URL and anon key in <code>.env</code>, then run the SQL and Edge Function in <code>supabase/</code>. See the README for setup.</p></div></div>
}

function Loading() {
  return <div className="loading-state"><LoaderCircle className="spin" size={22} />Checking the ship's log…</div>
}

function AuthCard({ notify }: { notify: (message: string) => void }) {
  const [mode, setMode] = useState<'signin' | 'signup'>('signin')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [busy, setBusy] = useState(false)

  async function submit(event: FormEvent) {
    event.preventDefault()
    if (!supabase) return
    setBusy(true)
    const result = mode === 'signup'
      ? await supabase.auth.signUp({ email, password })
      : await supabase.auth.signInWithPassword({ email, password })
    setBusy(false)
    if (result.error) notify(result.error.message)
    else if (mode === 'signup' && !result.data.session) notify('Check your email to confirm your account, then sign in.')
    else notify(mode === 'signup' ? 'Account created. Welcome aboard!' : 'Welcome back, captain!')
  }

  return (
    <div className="auth-card">
      <div className="auth-icon"><Anchor size={20} /></div>
      <div className="auth-copy"><b>Your own little corner of the sea</b><span>Sign in to upload photos and keep your galleries in one place.</span></div>
      <form className="auth-form" onSubmit={(event) => void submit(event)}>
        <label>Email<input type="email" autoComplete="email" required value={email} onChange={(event) => setEmail(event.target.value)} placeholder="you@example.com" /></label>
        <label>Password<input type="password" minLength={8} autoComplete={mode === 'signup' ? 'new-password' : 'current-password'} required value={password} onChange={(event) => setPassword(event.target.value)} placeholder="At least 8 characters" /></label>
        <button className="button button-gold" disabled={busy}>{busy ? <LoaderCircle className="spin" size={16} /> : <LogIn size={16} />}{mode === 'signup' ? 'Create account' : 'Sign in'}</button>
      </form>
      <button className="auth-switch" onClick={() => setMode(mode === 'signup' ? 'signin' : 'signup')}>
        {mode === 'signup' ? 'Already have an account? Sign in' : 'New to the crew? Create an account'}
      </button>
    </div>
  )
}

function StepCard({ number, icon, title, text }: { number: string; icon: ReactNode; title: string; text: string }) {
  return <article className="step-card"><div className="step-top"><span>{number}</span><i>{icon}</i></div><h3>{title}</h3><p>{text}</p></article>
}

function UploadWorkspace({ user, notify }: { user: User; notify: (message: string) => void }) {
  const [queue, setQueue] = useState<QueueItem[]>([])
  const [title, setTitle] = useState('')
  const [visibility, setVisibility] = useState<Visibility>('unlisted')
  const [busy, setBusy] = useState(false)
  const [progress, setProgress] = useState(0)
  const [result, setResult] = useState<Gallery | null>(null)
  const [selected, setSelected] = useState<Set<string>>(new Set())
  const inputRef = useRef<HTMLInputElement>(null)
  const queueRef = useRef(queue)
  const uploadQueue = queue.filter((item) => selected.has(item.id))
  const totalSize = uploadQueue.reduce((sum, item) => sum + item.file.size, 0)

  useEffect(() => { queueRef.current = queue }, [queue])
  useEffect(() => () => queueRef.current.forEach((item) => URL.revokeObjectURL(item.preview)), [])

  const addFiles = (files: FileList | File[]) => {
    const current = [...queue]
    const accepted: QueueItem[] = []
    const incoming = Array.from(files)
    if (current.length + incoming.length > MAX_FILES) notify(`A gallery can hold up to ${MAX_FILES} images.`)
    for (const file of incoming.slice(0, Math.max(0, MAX_FILES - current.length))) {
      if (!ACCEPTED_TYPES.has(file.type)) { notify(`${file.name}: choose JPG, PNG, or WEBP.`); continue }
      if (file.size > MAX_FILE_SIZE) { notify(`${file.name}: maximum file size is 20 MB.`); continue }
      accepted.push({ id: crypto.randomUUID(), file, preview: URL.createObjectURL(file) })
    }
    setQueue([...current, ...accepted])
    setSelected((items) => new Set([...items, ...accepted.map((item) => item.id)]))
    setResult(null)
  }

  const onChoose = (event: ChangeEvent<HTMLInputElement>) => {
    if (event.target.files) addFiles(event.target.files)
    event.target.value = ''
  }
  const onDrop = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault()
    event.currentTarget.classList.remove('is-dragging')
    if (event.dataTransfer.files) addFiles(event.dataTransfer.files)
  }

  const removeItem = (id: string) => {
    const removed = queue.find((item) => item.id === id)
    if (removed) URL.revokeObjectURL(removed.preview)
    setSelected((items) => {
      const next = new Set(items)
      next.delete(id)
      return next
    })
    setQueue((items) => {
      return items.filter((item) => item.id !== id)
    })
  }

  async function upload() {
    if (!supabase || !uploadQueue.length) return
    setBusy(true)
    setProgress(0)
    const totalBytes = uploadQueue.reduce((sum, item) => sum + item.file.size, 0)
    let completedBytes = 0
    const slug = createSlug()
    const galleryName = title.trim() || `Untitled voyage · ${new Date().toLocaleDateString()}`
    const paths: string[] = []
    const { data: gallery, error: galleryError } = await supabase.from('galleries').insert({
      slug, title: galleryName, visibility, owner_id: user.id,
    }).select().single()
    if (galleryError) {
      setBusy(false)
      notify(`Could not create gallery: ${galleryError.message}`)
      return
    }
    try {
      const { data: sessionData, error: sessionError } = await supabase.auth.getSession()
      if (sessionError || !sessionData.session) throw new Error(sessionError?.message ?? 'Your session expired. Sign in again.')
      for (let index = 0; index < uploadQueue.length; index += 1) {
        const item = uploadQueue[index]
        const cleanName = item.file.name.replace(/[^\w.-]+/g, '-').slice(-100) || 'image'
        const storagePath = `${user.id}/${gallery.id}/${crypto.randomUUID()}-${cleanName}`
        await uploadFileWithProgress(storagePath, item.file, sessionData.session.access_token, (loaded) => {
          setProgress(Math.min(99, Math.round(((completedBytes + loaded) / totalBytes) * 100)))
        })
        paths.push(storagePath)
        completedBytes += item.file.size
        const { error: rowError } = await supabase.from('images').insert({
          gallery_id: gallery.id, owner_id: user.id, name: item.file.name,
          size: item.file.size, mime_type: item.file.type, storage_path: storagePath,
        })
        if (rowError) throw new Error(`${item.file.name}: ${rowError.message}`)
        setProgress(Math.round((completedBytes / totalBytes) * 100))
      }
      setResult(gallery as Gallery)
      const uploadedIds = new Set(uploadQueue.map((item) => item.id))
      setQueue((items) => {
        items.filter((item) => uploadedIds.has(item.id)).forEach((item) => URL.revokeObjectURL(item.preview))
        return items.filter((item) => !uploadedIds.has(item.id))
      })
      setSelected((items) => new Set([...items].filter((id) => !uploadedIds.has(id))))
      setTitle('')
      notify(`${uploadQueue.length} ${uploadQueue.length === 1 ? 'image' : 'images'} safely stowed in your gallery.`)
    } catch (error) {
      if (paths.length) await supabase.storage.from(storageBucket).remove(paths)
      await supabase.from('galleries').delete().eq('id', gallery.id)
      notify(error instanceof Error ? `Upload stopped: ${error.message}` : 'Upload failed. Please try again.')
      setProgress(0)
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="upload-workspace">
      <div className="upload-card">
        <div className="upload-card-top"><div><span className="step-kicker">YOUR TREASURE CHEST</span><h3>Drop in your images</h3></div><span className="file-limit">JPG · PNG · WEBP <i>UP TO 20 MB EACH</i></span></div>
        <div className="drop-zone" onDragOver={(event) => { event.preventDefault(); event.currentTarget.classList.add('is-dragging') }} onDragLeave={(event) => event.currentTarget.classList.remove('is-dragging')} onDrop={onDrop}>
          <div className="drop-icon"><UploadCloud size={24} /></div><b>Drag your photos overboard</b><span>or choose them from your device</span>
          <button className="button button-outline" onClick={() => inputRef.current?.click()}><ImagePlus size={16} /> Choose images</button>
          <input ref={inputRef} className="visually-hidden" type="file" multiple accept="image/jpeg,image/png,image/webp,.jpg,.jpeg,.png,.webp" onChange={onChoose} />
          <small>Up to {MAX_FILES} images per gallery</small>
        </div>
        {queue.length > 0 && (
          <div className="queue-area">
            <div className="queue-heading"><div><b>{queue.length} {queue.length === 1 ? 'image' : 'images'} aboard</b><span>{uploadQueue.length} selected · {formatBytes(totalSize)}</span></div><div className="queue-tools"><button onClick={() => setSelected(selected.size === queue.length ? new Set() : new Set(queue.map((item) => item.id)))}>{selected.size === queue.length ? 'Deselect all' : 'Select all'}</button><button onClick={() => { queue.forEach((item) => URL.revokeObjectURL(item.preview)); setQueue([]); setSelected(new Set()) }}>Clear</button></div></div>
            <div className="preview-grid">{queue.map((item) => <div className={`preview-tile${selected.has(item.id) ? ' preview-selected' : ''}`} key={item.id} role="checkbox" aria-checked={selected.has(item.id)} tabIndex={0} onKeyDown={(event) => { if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); setSelected((items) => { const next = new Set(items); if (next.has(item.id)) next.delete(item.id); else next.add(item.id); return next }) } }} onClick={() => setSelected((items) => { const next = new Set(items); if (next.has(item.id)) next.delete(item.id); else next.add(item.id); return next })}>
              <img src={item.preview} alt={item.file.name} /><button className="remove-preview" aria-label={`Remove ${item.file.name}`} onClick={(event) => { event.stopPropagation(); removeItem(item.id) }}><X size={14} /></button>
              <div className="preview-meta"><span title={item.file.name}>{item.file.name}</span><small>{formatBytes(item.file.size)}</small></div>
            </div>)}</div>
          </div>
        )}
        <div className="upload-options">
          <label className="title-field">GALLERY NAME<input value={title} onChange={(event) => setTitle(event.target.value)} placeholder="A name for this voyage" maxLength={80} /></label>
          <label className="visibility-field">WHO CAN SEE IT<select value={visibility} onChange={(event) => setVisibility(event.target.value as Visibility)}><option value="unlisted">Unlisted · anyone with the link</option><option value="public">Public · shareable</option><option value="private">Private · only me</option></select></label>
        </div>
        {busy && <div className="progress-wrap"><div className="progress-copy"><span>Loading treasure aboard…</span><b>{progress}%</b></div><div className="progress-track"><i style={{ width: `${progress}%` }} /></div></div>}
        <button className="button button-gold upload-submit" disabled={busy || uploadQueue.length === 0} onClick={() => void upload()}>
          {busy ? <><LoaderCircle size={17} className="spin" /> Uploading {progress}%</> : <><Sparkles size={17} /> Create my treasure link</>}
        </button>
        {result && <div className="success-panel"><div className="success-icon">✦</div><div><b>Your treasure is ready!</b><span>Share the gallery with your crew.</span></div><div className="success-actions"><button className="button button-dark" onClick={() => void copyText(absoluteAppHref(`/gallery/${result.slug}`), notify)}><Copy size={15} /> Copy link</button><a className="button button-outline" href={appHref(`/gallery/${result.slug}`)}><ExternalLink size={15} /> View</a></div></div>}
        <p className="privacy-note"><LockKeyhole size={13} /> Images live in secure cloud storage. Only you can manage your uploads.</p>
      </div>
    </div>
  )
}

async function copyText(text: string, notify: (message: string) => void) {
  try {
    await navigator.clipboard.writeText(text)
    notify('Link copied to your clipboard.')
  } catch {
    notify('Could not copy automatically. Select and copy the link manually.')
  }
}

function uploadFileWithProgress(
  path: string,
  file: File,
  accessToken: string,
  onProgress: (loadedBytes: number) => void,
) {
  return new Promise<void>((resolve, reject) => {
    const url = import.meta.env.VITE_SUPABASE_URL
    const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY
    const objectPath = path.split('/').map(encodeURIComponent).join('/')
    const request = new XMLHttpRequest()
    request.open('POST', `${url}/storage/v1/object/${storageBucket}/${objectPath}`)
    request.setRequestHeader('apikey', anonKey)
    request.setRequestHeader('Authorization', `Bearer ${accessToken}`)
    request.setRequestHeader('Content-Type', file.type)
    request.setRequestHeader('cache-control', 'max-age=3600')
    request.setRequestHeader('x-upsert', 'false')
    request.upload.onprogress = (event) => {
      if (event.lengthComputable) onProgress(event.loaded)
    }
    request.onerror = () => reject(new Error(`${file.name}: connection to image storage failed.`))
    request.ontimeout = () => reject(new Error(`${file.name}: upload timed out.`))
    request.timeout = 120_000
    request.onload = () => {
      if (request.status >= 200 && request.status < 300) {
        onProgress(file.size)
        resolve()
        return
      }
      let message = request.statusText || `Storage returned HTTP ${request.status}.`
      try {
        const response = JSON.parse(request.responseText) as { message?: string; error?: string }
        message = response.message ?? response.error ?? message
      } catch {
        // Keep the HTTP status text when the storage service does not return JSON.
      }
      reject(new Error(`${file.name}: ${message}`))
    }
    request.send(file)
  })
}

async function downloadImage(image: ImageRecord, notify: (message: string) => void) {
  if (!image.url) {
    notify('Image download link is not ready. Reload the gallery and try again.')
    return
  }
  try {
    const response = await fetch(image.url)
    if (!response.ok) throw new Error(`Download failed for ${image.name}.`)
    const objectUrl = URL.createObjectURL(await response.blob())
    const anchor = document.createElement('a')
    anchor.href = objectUrl
    anchor.download = image.name
    anchor.click()
    window.setTimeout(() => URL.revokeObjectURL(objectUrl), 1000)
  } catch (error) {
    notify(error instanceof Error ? error.message : 'Could not download this image.')
  }
}

function Dashboard({ user, notify }: { user: User; notify: (message: string) => void }) {
  const [galleries, setGalleries] = useState<Gallery[]>([])
  const [images, setImages] = useState<ImageRecord[]>([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [dateFilter, setDateFilter] = useState('')
  const [tab, setTab] = useState<'galleries' | 'images'>('galleries')

  const refresh = useCallback(async () => {
    const client = supabase
    if (!client) return
    const [galleryResponse, imageResponse] = await Promise.all([
      client.from('galleries').select('*').eq('owner_id', user.id).order('created_at', { ascending: false }),
      client.from('images').select('*').eq('owner_id', user.id).order('created_at', { ascending: false }),
    ])
    const loadError = galleryResponse.error ?? imageResponse.error
    if (loadError) {
      notify(`Could not load your log: ${loadError.message}`)
      setLoading(false)
      return
    }
    setGalleries((galleryResponse.data ?? []) as Gallery[])
    const imageRows = (imageResponse.data ?? []) as ImageRecord[]
    const signedRows = await Promise.all(imageRows.map(async (image) => {
      const { data, error } = await client.storage.from(storageBucket).createSignedUrl(image.storage_path, 3600)
      if (error) {
        notify(`Could not prepare preview for ${image.name}: ${error.message}`)
        return image
      }
      return { ...image, url: data.signedUrl }
    }))
    setImages(signedRows)
    setLoading(false)
  }, [user.id, notify])

  // Dashboard contents are remote data and are loaded when the signed-in user opens this view.
  // oxlint-disable-next-line react/set-state-in-effect
  useEffect(() => { void refresh() }, [refresh])
  const filteredImages = useMemo(() => images.filter((image) =>
    image.name.toLowerCase().includes(search.toLowerCase()) &&
    (!dateFilter || image.created_at.slice(0, 10) === dateFilter)), [images, search, dateFilter])
  const filteredGalleries = useMemo(() => galleries.filter((gallery) =>
    gallery.title.toLowerCase().includes(search.toLowerCase()) &&
    (!dateFilter || gallery.created_at.slice(0, 10) === dateFilter)), [galleries, search, dateFilter])

  async function deleteGallery(gallery: Gallery) {
    if (!supabase || !window.confirm(`Delete "${gallery.title}" and all its images? This cannot be undone.`)) return
    const paths = images.filter((image) => image.gallery_id === gallery.id).map((image) => image.storage_path)
    if (paths.length) {
      const { error } = await supabase.storage.from(storageBucket).remove(paths)
      if (error) { notify(`Could not delete stored images: ${error.message}`); return }
    }
    const { error } = await supabase.from('galleries').delete().eq('id', gallery.id)
    if (error) notify(`Could not delete gallery: ${error.message}`)
    else { notify('Gallery and its images deleted.'); void refresh() }
  }

  async function deleteImage(image: ImageRecord) {
    if (!supabase || !window.confirm(`Delete ${image.name}?`)) return
    const { error: storageError } = await supabase.storage.from(storageBucket).remove([image.storage_path])
    if (storageError) { notify(`Could not delete image: ${storageError.message}`); return }
    const { error } = await supabase.from('images').delete().eq('id', image.id)
    if (error) notify(error.message)
    else { notify('Image deleted.'); void refresh() }
  }

  return (
    <div className="dashboard-content">
      <div className="stat-row">
        <div className="stat-card"><span>IMAGES STOWED</span><b>{images.length}</b><i><Images size={16} /></i></div>
        <div className="stat-card"><span>GALLERIES MADE</span><b>{galleries.length}</b><i><Compass size={16} /></i></div>
        <div className="stat-card"><span>SPACE USED</span><b>{formatBytes(images.reduce((sum, image) => sum + image.size, 0))}</b><i><Sparkles size={16} /></i></div>
      </div>
      <div className="list-panel" id="gallery-list">
        <div className="list-panel-head"><div className="tab-switch"><button className={tab === 'galleries' ? 'active' : ''} onClick={() => setTab('galleries')}>Galleries <span>{galleries.length}</span></button><button className={tab === 'images' ? 'active' : ''} onClick={() => setTab('images')}>Images <span>{images.length}</span></button></div>
          <div className="filters"><label className="search-box"><Search size={16} /><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder={tab === 'images' ? 'Search filenames…' : 'Search galleries…'} /></label><input aria-label="Filter by date" className="date-input" type="date" value={dateFilter} onChange={(event) => setDateFilter(event.target.value)} /></div>
        </div>
        {loading ? <Loading /> : tab === 'galleries' ? (
          filteredGalleries.length ? <div className="gallery-list">{filteredGalleries.map((gallery) => {
            const count = images.filter((image) => image.gallery_id === gallery.id).length
            return <div className="gallery-row" key={gallery.id}><div className="gallery-thumb"><Compass size={20} /></div><div className="gallery-row-info"><b>{gallery.title}</b><span>{count} {count === 1 ? 'image' : 'images'} · {formatDate(gallery.created_at)} · <i>{gallery.visibility}</i></span></div><a className="row-link" href={appHref(`/gallery/${gallery.slug}`)}>Open <ArrowRight size={14} /></a><button className="row-icon" aria-label="Copy gallery link" onClick={() => void copyText(absoluteAppHref(`/gallery/${gallery.slug}`), notify)}><Copy size={16} /></button><button className="row-icon danger" aria-label="Delete gallery" onClick={() => void deleteGallery(gallery)}><Trash2 size={16} /></button></div>
          })}</div> : <EmptyState text="No galleries match your search. Upload a few images and set sail." />
        ) : filteredImages.length ? <div className="image-list">{filteredImages.map((image) => <div className="image-row" key={image.id}><img src={image.url} alt="" /><div className="image-row-info"><b title={image.name}>{image.name}</b><span>{formatBytes(image.size)} · {formatDate(image.created_at)}</span></div><a className="row-icon" href={appHref(`/image/${image.id}`)} title="Preview image"><ExternalLink size={16} /></a><button className="row-icon" aria-label="Copy image link" onClick={() => void copyText(absoluteAppHref(`/image/${image.id}`), notify)}><Copy size={16} /></button><button className="row-icon danger" aria-label="Delete image" onClick={() => void deleteImage(image)}><Trash2 size={16} /></button></div>)}</div> : <EmptyState text="No images match your search." />
        }
      </div>
    </div>
  )
}

function EmptyState({ text }: { text: string }) {
  return <div className="empty-state"><div><ShipWheel size={26} /></div><p>{text}</p><a href={appHref('/#upload')}>Upload images <ArrowRight size={14} /></a></div>
}

function SharedView({ kind, identifier, notify }: { kind: 'gallery' | 'image'; identifier: string; notify: (message: string) => void }) {
  const [payload, setPayload] = useState<GalleryPayload | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [selected, setSelected] = useState(0)
  const [zoom, setZoom] = useState(false)

  useEffect(() => {
    async function load() {
      if (!supabase) { setError('This gallery needs a connected storage service.'); setLoading(false); return }
      const session = await supabase.auth.getSession()
      const token = session.data.session?.access_token ?? import.meta.env.VITE_SUPABASE_ANON_KEY
      const query = kind === 'gallery' ? `slug=${encodeURIComponent(identifier)}` : `image=${encodeURIComponent(identifier)}`
      try {
        const response = await fetch(`${import.meta.env.VITE_SUPABASE_URL}/functions/v1/shared-gallery?${query}`, {
          headers: { apikey: import.meta.env.VITE_SUPABASE_ANON_KEY, Authorization: `Bearer ${token}` },
        })
        const body = await response.json()
        if (!response.ok) throw new Error(body.error ?? 'This treasure could not be found.')
        setPayload(body as GalleryPayload)
        if (kind === 'image') setSelected(body.images.findIndex((image: ImageRecord) => image.id === identifier))
      } catch (cause) {
        setError(cause instanceof Error ? cause.message : 'Could not load this gallery.')
      } finally {
        setLoading(false)
      }
    }
    void load()
  }, [identifier, kind])

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (!payload || kind === 'image') return
      if (event.key === 'ArrowRight') setSelected((index) => (index + 1) % payload.images.length)
      if (event.key === 'ArrowLeft') setSelected((index) => (index - 1 + payload.images.length) % payload.images.length)
      if (event.key === 'Escape') setZoom(false)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [kind, payload])

  const downloadAll = async () => {
    if (!payload) return
    try {
      const zip = new JSZip()
      await Promise.all(payload.images.map(async (image, index) => {
        const response = await fetch(image.url!)
        if (!response.ok) throw new Error(`Could not download ${image.name}.`)
        zip.file(`${String(index + 1).padStart(3, '0')}-${image.name}`, await response.blob())
      }))
      const blob = await zip.generateAsync({ type: 'blob' })
      const link = document.createElement('a')
      link.href = URL.createObjectURL(blob)
      link.download = `${payload.gallery.title.replace(/[^\w-]+/g, '-') || 'gallery'}.zip`
      link.click()
      window.setTimeout(() => URL.revokeObjectURL(link.href), 1000)
      notify('Your gallery ZIP is ready.')
    } catch (cause) {
      notify(cause instanceof Error ? cause.message : 'Could not prepare the ZIP.')
    }
  }

  if (loading) return <div className="shared-page"><Brand /><Loading /></div>
  if (error || !payload || !payload.images.length) return <div className="shared-page"><Brand /><div className="shared-error"><Compass size={38} /><h1>Lost at sea</h1><p>{error || 'This gallery has no images.'}</p><a className="button button-gold" href={appHref('/')}>Return home</a></div></div>
  const current = payload.images[selected]

  return (
    <div className="shared-page">
      <header className="shared-header"><Brand compact /><div className="shared-title"><h1>{payload.gallery.title}</h1><span>{payload.images.length} images · Shared treasure</span></div><div className="shared-tools"><button className="button button-outline" onClick={() => void copyText(window.location.href, notify)}><Share2 size={15} /> Share</button><button className="button button-gold" onClick={() => void downloadAll()}><ArrowDownToLine size={16} /> Download all</button></div></header>
      <main className="shared-content">
        <div className={`featured-image${zoom ? ' zoomed' : ''}`} onClick={() => setZoom(!zoom)}><img src={current.url} alt={current.name} /><button className="featured-prev" aria-label="Previous image" onClick={(event) => { event.stopPropagation(); setZoom(false); setSelected((selected - 1 + payload.images.length) % payload.images.length) }}><ChevronLeft /></button><button className="featured-next" aria-label="Next image" onClick={(event) => { event.stopPropagation(); setZoom(false); setSelected((selected + 1) % payload.images.length) }}><ChevronRight /></button><div className="featured-caption"><span>{current.name}</span><button className="download-link" onClick={(event) => { event.stopPropagation(); void downloadImage(current, notify) }}><ArrowDownToLine size={15} /> Download</button><small>{selected + 1} / {payload.images.length}</small></div></div>
        <div className="shared-grid">{payload.images.map((image, index) => <button className={`shared-thumb${selected === index ? ' selected' : ''}`} key={image.id} onClick={() => setSelected(index)}><img src={image.url} alt={image.name} loading="lazy" /><span>{image.name}</span></button>)}</div>
      </main>
      <footer className="shared-footer"><span>Shared from Gapura Bola</span><a href={appHref('/')}>Make your own gallery <ArrowRight size={14} /></a></footer>
    </div>
  )
}

export default App
