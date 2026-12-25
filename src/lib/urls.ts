export function appHref(path: string) {
  return `${import.meta.env.BASE_URL}${path.replace(/^\/+/, '')}`
}

export function appPathname() {
  const pathname = window.location.pathname
  const base = import.meta.env.BASE_URL
  const relativePath = pathname.startsWith(base) ? pathname.slice(base.length) : pathname.replace(/^\/+/, '')
  return `/${relativePath}`.replace(/\/+$/, '') || '/'
}

export function absoluteAppHref(path: string) {
  return `${window.location.origin}${appHref(path)}`
}
