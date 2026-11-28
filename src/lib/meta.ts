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
  let link = document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]')
  if (!link) {
    link = document.createElement('link')
    link.rel = 'canonical'
    document.head.appendChild(link)
  }
  link.href = `${SITE}${path === '/' ? '/' : path}`
}

/** Judul, deskripsi, OG/Twitter, dan canonical mengikuti rute yang sedang dibuka. */
export function usePageMeta(title: string, description: string, path = '/') {
  useEffect(() => {
    document.title = title
    upsert('name', 'description', description)
    upsert('property', 'og:title', title)
    upsert('property', 'og:description', description)
    upsert('name', 'twitter:title', title)
    upsert('name', 'twitter:description', description)
    canonical(path)
  }, [title, description, path])
}
