export type NewsArticle = {
  id: string
  title: string
  link: string
  description: string
  image: string
  source: string
  category: string
  date: string
}

export type NewsFeed = { name: string; url: string; category: string }

export type NewsPreferences = {
  bookmarks: string[]
  customFeeds: NewsFeed[]
  homeTopics: string[]
}

export type NewsSnapshot = {
  articles: NewsArticle[]
  errors: string[]
  updatedAt: number
}

export const NEWS_STORAGE_KEY = 'daymark.news.v1'
export const NEWS_CACHE_KEY = 'daymark.news.cache.v1'
export const NEWS_UPDATE_EVENT = 'daymark-news-updated'
export const NEWS_CATEGORIES = ['Thời sự', 'Giáo dục', 'Công nghệ', 'Thế giới', 'Khoa học']
export const DEFAULT_HOME_TOPICS = ['Giáo dục']

export const PRESET_FEEDS: NewsFeed[] = [
  { name: 'VnExpress', url: 'https://vnexpress.net/rss/tin-moi-nhat.rss', category: 'Thời sự' },
  { name: 'Tuổi Trẻ', url: 'https://tuoitre.vn/rss/tin-moi-nhat.rss', category: 'Thời sự' },
  { name: 'Thanh Niên', url: 'https://thanhnien.vn/rss/home.rss', category: 'Thời sự' },
  { name: 'VnExpress – Giáo dục', url: 'https://vnexpress.net/rss/giao-duc.rss', category: 'Giáo dục' },
  { name: 'VnExpress – Công nghệ', url: 'https://vnexpress.net/rss/so-hoa.rss', category: 'Công nghệ' },
]

const emptyPreferences = (): NewsPreferences => ({ bookmarks: [], customFeeds: [], homeTopics: [...DEFAULT_HOME_TOPICS] })
const emptySnapshot = (): NewsSnapshot => ({ articles: [], errors: [], updatedAt: 0 })

export function loadNewsPreferences(): NewsPreferences {
  try {
    const parsed = JSON.parse(localStorage.getItem(NEWS_STORAGE_KEY) || '{}') as Partial<NewsPreferences>
    return {
      bookmarks: Array.isArray(parsed.bookmarks) ? parsed.bookmarks.filter((item): item is string => typeof item === 'string') : [],
      customFeeds: Array.isArray(parsed.customFeeds) ? parsed.customFeeds.filter(isFeed) : [],
      homeTopics: Array.isArray(parsed.homeTopics)
        ? parsed.homeTopics.filter((item): item is string => NEWS_CATEGORIES.includes(item))
        : [...DEFAULT_HOME_TOPICS],
    }
  } catch {
    return emptyPreferences()
  }
}

export function saveNewsPreferences(preferences: NewsPreferences) {
  localStorage.setItem(NEWS_STORAGE_KEY, JSON.stringify(preferences))
}

export function loadNewsSnapshot(): NewsSnapshot {
  try {
    const parsed = JSON.parse(localStorage.getItem(NEWS_CACHE_KEY) || '{}') as Partial<NewsSnapshot>
    return {
      articles: Array.isArray(parsed.articles) ? parsed.articles.filter(isArticle) : [],
      errors: Array.isArray(parsed.errors) ? parsed.errors.filter((item): item is string => typeof item === 'string') : [],
      updatedAt: typeof parsed.updatedAt === 'number' ? parsed.updatedAt : 0,
    }
  } catch {
    return emptySnapshot()
  }
}

export function publishNewsSnapshot(snapshot: NewsSnapshot) {
  localStorage.setItem(NEWS_CACHE_KEY, JSON.stringify(snapshot))
  window.dispatchEvent(new CustomEvent(NEWS_UPDATE_EVENT, { detail: snapshot }))
}

export async function fetchNewsArticles(feeds: NewsFeed[]): Promise<Pick<NewsSnapshot, 'articles' | 'errors'>> {
  const results = await Promise.all(feeds.map(async (feed) => {
    try {
      const endpoint = `https://api.rss2json.com/v1/api.json?rss_url=${encodeURIComponent(feed.url)}`
      const response = await fetch(endpoint)
      if (!response.ok) throw new Error(`${response.status}`)
      const data = await response.json() as { status?: string; message?: string; items?: unknown[] }
      if (data.status !== 'ok') throw new Error(data.message || 'Feed không hợp lệ')
      const items = Array.isArray(data.items) ? data.items : []
      return items.slice(0, 18).map((raw, index): NewsArticle => {
        const item = isRecord(raw) ? raw : {}
        const enclosure = isRecord(item.enclosure) ? item.enclosure : {}
        const idPart = textValue(item.guid) || textValue(item.link) || String(index)
        return {
          id: `${feed.url}|${idPart}`,
          title: cleanText(textValue(item.title)),
          link: textValue(item.link),
          description: cleanText(textValue(item.description) || textValue(item.content)).slice(0, 280),
          image: textValue(item.thumbnail) || textValue(enclosure.link) || textValue(item.media_thumbnail),
          source: feed.name,
          category: feed.category,
          date: textValue(item.pubDate),
        }
      })
    } catch (error) {
      return { error: `${feed.name}: ${error instanceof Error ? error.message : 'Không thể tải feed'}` }
    }
  }))

  const articles: NewsArticle[] = []
  const errors: string[] = []
  for (const result of results) {
    if (Array.isArray(result)) articles.push(...result)
    else if (result && 'error' in result) errors.push(result.error)
  }

  const unique = Array.from(new Map(articles.filter(article => article.title && article.link).map(article => [article.link, article])).values())
  unique.sort((a, b) => dateValue(b.date) - dateValue(a.date))
  return { articles: unique, errors }
}

function isFeed(value: unknown): value is NewsFeed {
  if (!isRecord(value)) return false
  return typeof value.name === 'string' && typeof value.url === 'string' && typeof value.category === 'string'
}

function isArticle(value: unknown): value is NewsArticle {
  if (!isRecord(value)) return false
  return ['id', 'title', 'link', 'description', 'image', 'source', 'category', 'date'].every(key => typeof value[key] === 'string')
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null
}

function textValue(value: unknown): string {
  return typeof value === 'string' ? value : ''
}

function cleanText(value: string): string {
  const element = document.createElement('div')
  element.innerHTML = value
  return (element.textContent || element.innerText || '').replace(/\s+/g, ' ').trim()
}

function dateValue(value: string): number {
  const parsed = new Date(value).getTime()
  return Number.isNaN(parsed) ? 0 : parsed
}
