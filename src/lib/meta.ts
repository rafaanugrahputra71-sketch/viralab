import { useEffect } from 'react'

const SITE = 'https://viralab-wp9vzp.freebuff.site'

function upsert(attr: 'name' | 'property', key: string, content: string) {
  let tag = document.head.querySelector<HTMLMetaElement>(`meta[${attr}="${key}"]`)
  if (!tag) {
    tag = document.createElement('meta')
    tag.setAttribute(attr, key)
    document.head.appendChild(tag)
  }
  tag.setAttribute('content', content)
}

function canonical(path: string) {
  const url = `${SITE}${path.startsWith('/') ? path : `/${path}`}`
  let link = document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]')
  if (!link) {
    link = document.createElement('link')
    link.rel = 'canonical'
    document.head.appendChild(link)
  }
  link.href = url
  return url
}

/**
 * Judul, deskripsi, OG/Twitter, canonical, dan robots mengikuti rute yang dibuka.
 * Halaman privat (/app, /job, /review) dan 404 memakai noindex agar tidak masuk indeks.
 */
export function usePageMeta(
  title: string,
  description: string,
  path = window.location.pathname,
  noindex = false,
) {
  useEffect(() => {
    const url = canonical(path)
    document.title = title
    upsert('name', 'description', description)
    upsert('name', 'robots', noindex ? 'noindex, nofollow' : 'index, follow, max-image-preview:large')
    upsert('property', 'og:title', title)
    upsert('property', 'og:description', description)
    upsert('property', 'og:url', url)
    upsert('name', 'twitter:title', title)
    upsert('name', 'twitter:description', description)
  }, [title, description, path, noindex])
}
