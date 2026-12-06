import { useEffect, useMemo, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { Bookmark, BookmarkCheck, ExternalLink, Feather, Filter, Plus, RefreshCw, Rss, Search, SlidersHorizontal, Trash2 } from 'lucide-react'

type Article = { id: string; title: string; link: string; description: string; image: string; source: string; category: string; date: string }
type Feed = { name: string; url: string; category: string }
const STORAGE = 'daymark.news.v1'
const PRESETS: Feed[] = [
  { name: 'VnExpress', url: 'https://vnexpress.net/rss/tin-moi-nhat.rss', category: 'Thời sự' },
  { name: 'Tuổi Trẻ', url: 'https://tuoitre.vn/rss/tin-moi-nhat.rss', category: 'Thời sự' },
  { name: 'Thanh Niên', url: 'https://thanhnien.vn/rss/home.rss', category: 'Thời sự' },
  { name: 'VnExpress – Giáo dục', url: 'https://vnexpress.net/rss/giao-duc.rss', category: 'Giáo dục' },
  { name: 'VnExpress – Công nghệ', url: 'https://vnexpress.net/rss/so-hoa.rss', category: 'Công nghệ' },
]
const categories = ['Tất cả', 'Thời sự', 'Giáo dục', 'Công nghệ', 'Thế giới', 'Khoa học', 'Đã lưu']
function cleanText(value = '') { const el = document.createElement('div'); el.innerHTML = value; return (el.textContent || el.innerText || '').replace(/\s+/g, ' ').trim() }
function imageFrom(item: any) { return item.thumbnail || item.enclosure?.link || item.media_thumbnail || '' }
function loadSaved(): { bookmarks: string[]; customFeeds: Feed[] } { try { return JSON.parse(localStorage.getItem(STORAGE) || '{"bookmarks":[],"customFeeds":[]}') } catch { return { bookmarks: [], customFeeds: [] } } }
export default function NewsPage() {
  const [saved, setSaved] = useState(loadSaved)
  const [articles, setArticles] = useState<Article[]>([])
  const [selected, setSelected] = useState('Tất cả')
  const [query, setQuery] = useState('')
  const [loading, setLoading] = useState(false)
  const [errors, setErrors] = useState<string[]>([])
  const [showAdd, setShowAdd] = useState(false)
  const [feedName, setFeedName] = useState('')
  const [feedUrl, setFeedUrl] = useState('')
  const [feedCategory, setFeedCategory] = useState('Thời sự')
  const feeds = useMemo(() => [...PRESETS, ...saved.customFeeds], [saved.customFeeds])
  useEffect(() => { localStorage.setItem(STORAGE, JSON.stringify(saved)) }, [saved])
  const refresh = async () => {
    setLoading(true); setErrors([])
    const results = await Promise.all(feeds.map(async feed => {
      try {
        const endpoint = `https://api.rss2json.com/v1/api.json?rss_url=${encodeURIComponent(feed.url)}`
        const response = await fetch(endpoint)
        if (!response.ok) throw new Error(`${response.status}`)
        const data = await response.json()
        if (data.status !== 'ok') throw new Error(data.message || 'Feed không hợp lệ')
        return (data.items || []).slice(0, 18).map((item: any, index: number): Article => ({
          id: `${feed.url}|${item.guid || item.link || index}`, title: cleanText(item.title), link: item.link, description: cleanText(item.description || item.content).slice(0, 280), image: imageFrom(item), source: feed.name, category: feed.category, date: item.pubDate || '',
        }))
      } catch (error) { return { error: `${feed.name}: ${error instanceof Error ? error.message : 'Không thể tải feed'}` } as any }
    }))
    const next: Article[] = []; const failed: string[] = []
    results.forEach(result => { if (Array.isArray(result)) next.push(...result); else failed.push(result.error) })
    const unique = Array.from(new Map(next.filter(a => a.title && a.link).map(a => [a.link, a])).values())
    unique.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
    setArticles(unique); setErrors(failed); setLoading(false)
  }
  useEffect(() => { void refresh() // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [feeds.length])
  const visible = useMemo(() => articles.filter(article => {
    const categoryMatch = selected === 'Tất cả' || (selected === 'Đã lưu' ? saved.bookmarks.includes(article.id) : article.category === selected)
    const textMatch = `${article.title} ${article.description} ${article.source}`.toLocaleLowerCase('vi').includes(query.toLocaleLowerCase('vi'))
    return categoryMatch && textMatch
  }), [articles, selected, query, saved.bookmarks])
  const toggleBookmark = (id: string) => setSaved(prev => ({ ...prev, bookmarks: prev.bookmarks.includes(id) ? prev.bookmarks.filter(x => x !== id) : [id, ...prev.bookmarks] }))
  const addFeed = () => {
    if (!feedName.trim() || !/^https?:\/\//i.test(feedUrl)) return
    setSaved(prev => ({ ...prev, customFeeds: [...prev.customFeeds, { name: feedName.trim(), url: feedUrl.trim(), category: feedCategory }] }))
    setFeedName(''); setFeedUrl(''); setShowAdd(false)
    window.setTimeout(() => void refresh(), 0)
  }
  const formatDate = (date: string) => { const parsed = new Date(date); return Number.isNaN(parsed.getTime()) ? 'Mới cập nhật' : new Intl.DateTimeFormat('vi-VN', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' }).format(parsed) }
  return <div className="news-page">
    <header className="news-heading"><div><div className="eyebrow"><span className="eyebrow-line"/> THE READING ROOM</div><h1>Stories worth<br/><em>your attention.</em></h1><p>Một góc đọc cá nhân để theo dõi những nguồn tin bạn quan tâm, không bị cuốn vào dòng tin vô tận.</p></div><div className="news-heading-mark"><Feather size={39}/></div></header>
    <section className="news-toolbar glass-surface"><div className="news-search"><Search size={17}/><input value={query} onChange={e => setQuery(e.target.value)} placeholder="Tìm tiêu đề, nội dung hoặc nguồn tin..." aria-label="Tìm tin tức"/></div><div className="news-toolbar-actions"><button className="news-action" onClick={() => setShowAdd(v => !v)}><Plus size={15}/> Thêm RSS</button><button className="news-action" onClick={() => void refresh()} disabled={loading}><RefreshCw size={15} className={loading ? 'news-spin' : ''}/> {loading ? 'Đang tải' : 'Làm mới'}</button></div></section>
    <AnimatePresence>{showAdd && <motion.section className="news-add-feed glass-surface" initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }}><div className="news-add-heading"><div><span className="eyebrow">YOUR SOURCES</span><h2>Thêm nguồn tin.</h2></div><button className="news-action" onClick={() => setShowAdd(false)}>Đóng</button></div><div className="news-feed-form"><input value={feedName} onChange={e => setFeedName(e.target.value)} placeholder="Tên nguồn, ví dụ: Báo địa phương"/><input value={feedUrl} onChange={e => setFeedUrl(e.target.value)} placeholder="https://example.com/rss.xml"/><select value={feedCategory} onChange={e => setFeedCategory(e.target.value)}>{categories.filter(c => c !== 'Tất cả' && c !== 'Đã lưu').map(c => <option key={c}>{c}</option>)}</select><button className="primary-button" onClick={addFeed} disabled={!feedName.trim() || !/^https?:\/\//i.test(feedUrl)}>Lưu nguồn <Plus size={14}/></button></div><p className="news-helper">Chỉ hỗ trợ địa chỉ RSS/Atom công khai. Việc tải feed đi qua dịch vụ chuyển đổi RSS bên ngoài để xử lý giới hạn CORS của trình duyệt.</p></motion.section>}</AnimatePresence>
    <div className="news-section-bar"><div className="news-categories" role="tablist" aria-label="Danh mục tin tức">{categories.map(category => <button key={category} role="tab" aria-selected={selected === category} className={selected === category ? 'selected' : ''} onClick={() => setSelected(category)}>{category === 'Đã lưu' ? <Bookmark size={13}/> : null}{category}</button>)}</div><span className="news-result-count"><SlidersHorizontal size={13}/> {visible.length} bài viết</span></div>
    {errors.length > 0 && <div className="news-warning"><Rss size={16}/><div><strong>Một số nguồn chưa tải được.</strong><span>{errors.slice(0, 3).join(' · ')}{errors.length > 3 ? ` · và ${errors.length - 3} nguồn khác` : ''}</span></div></div>}
    {loading && articles.length === 0 ? <div className="news-empty glass-surface"><RefreshCw className="news-spin" size={25}/><strong>Đang tìm những câu chuyện mới...</strong><span>Đang lấy dữ liệu từ các nguồn RSS đã chọn.</span></div> : visible.length ? <div className="news-grid">{visible.map((article, index) => <motion.article className={`news-article glass-surface ${index === 0 ? 'news-article-featured' : ''}`} key={article.id} layout initial={{ opacity: 0, y: 9 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: .24, delay: Math.min(index * .025, .2) }}>
      {article.image ? <a className="news-article-image" href={article.link} target="_blank" rel="noreferrer"><img src={article.image} alt="" loading="lazy" onError={e => { e.currentTarget.style.display = 'none' }}/></a> : <div className="news-article-art"><span>{article.category.toUpperCase()}</span><Feather size={28}/><i>DAYMARK<br/>JOURNAL</i></div>}
      <div className="news-article-copy"><div className="news-article-meta"><span>{article.source}</span><i/> <time>{formatDate(article.date)}</time></div><h2><a href={article.link} target="_blank" rel="noreferrer">{article.title}</a></h2><p>{article.description || 'Mở bài viết gốc để đọc toàn bộ nội dung.'}</p><div className="news-article-bottom"><span className="news-category-tag">{article.category}</span><div><button className="news-icon-action" onClick={() => toggleBookmark(article.id)} aria-label={saved.bookmarks.includes(article.id) ? 'Bỏ lưu bài viết' : 'Lưu bài viết'} title={saved.bookmarks.includes(article.id) ? 'Đã lưu' : 'Lưu bài viết'}>{saved.bookmarks.includes(article.id) ? <BookmarkCheck size={16}/> : <Bookmark size={16}/>}</button><a className="news-icon-action" href={article.link} target="_blank" rel="noreferrer" aria-label="Đọc bài gốc"><ExternalLink size={16}/></a></div></div></div>
    </motion.article>)}</div> : <div className="news-empty glass-surface"><Filter size={25}/><strong>{selected === 'Đã lưu' ? 'Chưa có bài viết được lưu.' : 'Không tìm thấy bài viết phù hợp.'}</strong><span>{selected === 'Đã lưu' ? 'Nhấn biểu tượng đánh dấu trên bài viết để lưu lại.' : 'Thử đổi từ khóa hoặc danh mục, hoặc làm mới nguồn tin.'}</span><button className="news-action" onClick={() => { setSelected('Tất cả'); setQuery('') }}>Xóa bộ lọc</button></div>}
    <footer className="news-footnote"><span><Rss size={13}/> {feeds.length} NGUỒN RSS</span><span><Bookmark size={13}/> {saved.bookmarks.length} BÀI ĐÃ LƯU</span><span>TIN TỨC THUỘC VỀ CÁC TÒA SOẠN GỐC</span></footer>
    {saved.customFeeds.length > 0 && <section className="news-manage-feeds glass-surface"><div><span className="eyebrow">CUSTOM SOURCES</span><h3>Nguồn của bạn</h3></div>{saved.customFeeds.map(feed => <div className="news-feed-row" key={feed.url}><span><strong>{feed.name}</strong><small>{feed.url}</small></span><button className="news-icon-action" onClick={() => setSaved(prev => ({ ...prev, customFeeds: prev.customFeeds.filter(f => f.url !== feed.url) }))} aria-label={`Xóa nguồn ${feed.name}`}><Trash2 size={15}/></button></div>)}</section>}
  </div>
}
