import { useCallback, useEffect, useMemo, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { Bookmark, BookmarkCheck, ExternalLink, Filter, Plus, RefreshCw, Rss, Search, SlidersHorizontal, Trash2 } from 'lucide-react'
import {
  fetchNewsArticles,
  loadNewsPreferences,
  loadNewsSnapshot,
  NEWS_CATEGORIES,
  PRESET_FEEDS,
  publishNewsSnapshot,
  saveNewsPreferences,
  type NewsArticle,
  type NewsFeed,
  type NewsPreferences,
} from './newsStore'

const categories = ['Tất cả', ...NEWS_CATEGORIES, 'Đã lưu']

function formatDate(date: string) {
  const parsed = new Date(date)
  return Number.isNaN(parsed.getTime())
    ? 'Mới cập nhật'
    : new Intl.DateTimeFormat('vi-VN', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' }).format(parsed)
}

export default function NewsPage() {
  const [saved, setSaved] = useState<NewsPreferences>(loadNewsPreferences)
  const cached = useMemo(() => loadNewsSnapshot(), [])
  const [articles, setArticles] = useState<NewsArticle[]>(cached.articles)
  const [selected, setSelected] = useState('Tất cả')
  const [query, setQuery] = useState('')
  const [loading, setLoading] = useState(false)
  const [errors, setErrors] = useState<string[]>(cached.errors)
  const [showAdd, setShowAdd] = useState(false)
  const [feedName, setFeedName] = useState('')
  const [feedUrl, setFeedUrl] = useState('')
  const [feedCategory, setFeedCategory] = useState('Thời sự')

  const feeds = useMemo<NewsFeed[]>(() => [...PRESET_FEEDS, ...saved.customFeeds], [saved.customFeeds])

  useEffect(() => { saveNewsPreferences(saved) }, [saved])

  const refresh = useCallback(async () => {
    setLoading(true)
    const result = await fetchNewsArticles(feeds)
    const snapshot = { ...result, updatedAt: Date.now() }
    setArticles(result.articles)
    setErrors(result.errors)
    publishNewsSnapshot(snapshot)
    setLoading(false)
  }, [feeds])

  useEffect(() => { void refresh() }, [refresh])

  const visible = useMemo(() => articles.filter(article => {
    const categoryMatch = selected === 'Tất cả' || (selected === 'Đã lưu' ? saved.bookmarks.includes(article.id) : article.category === selected)
    const textMatch = `${article.title} ${article.description} ${article.source}`.toLocaleLowerCase('vi').includes(query.toLocaleLowerCase('vi'))
    return categoryMatch && textMatch
  }), [articles, selected, query, saved.bookmarks])

  const toggleBookmark = (id: string) => setSaved(prev => ({
    ...prev,
    bookmarks: prev.bookmarks.includes(id) ? prev.bookmarks.filter(item => item !== id) : [id, ...prev.bookmarks],
  }))

  const toggleHomeTopic = (topic: string) => setSaved(prev => ({
    ...prev,
    homeTopics: prev.homeTopics.includes(topic) ? prev.homeTopics.filter(item => item !== topic) : [...prev.homeTopics, topic],
  }))

  const addFeed = () => {
    if (!feedName.trim() || !/^https?:\/\//i.test(feedUrl)) return
    setSaved(prev => ({ ...prev, customFeeds: [...prev.customFeeds, { name: feedName.trim(), url: feedUrl.trim(), category: feedCategory }] }))
    setFeedName('')
    setFeedUrl('')
    setShowAdd(false)
  }

  return <div className="news-page news-editorial-page">
    <header className="news-heading news-editorial-heading">
      <div>
        <div className="eyebrow"><span className="eyebrow-line" /> THE READING ROOM</div>
        <h1>Read what<br /><em>matters.</em></h1>
        <p>Theo dõi tin tức từ những nguồn bạn chọn. Tập trung vào nội dung, không phải một dòng tin bất tận.</p>
      </div>
      <div className="news-heading-meta"><span>YOUR SOURCES</span><strong>{String(feeds.length).padStart(2, '0')}</strong></div>
    </header>

    <section className="news-toolbar glass-surface">
      <div className="news-search"><Search size={17} /><input value={query} onChange={event => setQuery(event.target.value)} placeholder="Tìm tiêu đề, nội dung hoặc nguồn tin..." aria-label="Tìm tin tức" /></div>
      <div className="news-toolbar-actions">
        <button className="news-action" onClick={() => setShowAdd(value => !value)}><Plus size={15} /> Thêm RSS</button>
        <button className="news-action news-refresh-action" onClick={() => void refresh()} disabled={loading}><RefreshCw size={15} className={loading ? 'news-spin' : ''} /> {loading ? 'Đang tải' : 'Làm mới'}</button>
      </div>
    </section>

    <section className="news-home-topics">
      <div><span className="eyebrow">HOME BRIEFING</span><strong>Chủ đề hiển thị trên Home</strong><small>Chọn các chủ đề bạn muốn nhìn thấy ngay khi mở Daymark.</small></div>
      <div className="news-home-topic-options" role="group" aria-label="Chọn chủ đề hiển thị trên Home">
        {NEWS_CATEGORIES.map(topic => <button key={topic} className={saved.homeTopics.includes(topic) ? 'is-selected' : ''} aria-pressed={saved.homeTopics.includes(topic)} onClick={() => toggleHomeTopic(topic)}>{saved.homeTopics.includes(topic) && <span>✓</span>}{topic}</button>)}
      </div>
    </section>

    <AnimatePresence>{showAdd && <motion.section className="news-add-feed glass-surface" initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }}>
      <div className="news-add-heading"><div><span className="eyebrow">YOUR SOURCES</span><h2>Thêm nguồn tin.</h2></div><button className="news-action" onClick={() => setShowAdd(false)}>Đóng</button></div>
      <div className="news-feed-form">
        <input value={feedName} onChange={event => setFeedName(event.target.value)} placeholder="Tên nguồn, ví dụ: Báo địa phương" />
        <input value={feedUrl} onChange={event => setFeedUrl(event.target.value)} placeholder="https://example.com/rss.xml" />
        <select value={feedCategory} onChange={event => setFeedCategory(event.target.value)}>{NEWS_CATEGORIES.map(category => <option key={category}>{category}</option>)}</select>
        <button className="primary-button" onClick={addFeed} disabled={!feedName.trim() || !/^https?:\/\//i.test(feedUrl)}>Lưu nguồn <Plus size={14} /></button>
      </div>
      <p className="news-helper">Chỉ hỗ trợ địa chỉ RSS/Atom công khai. Feed được chuyển đổi qua RSS2JSON để xử lý giới hạn CORS của trình duyệt.</p>
    </motion.section>}</AnimatePresence>

    <div className="news-section-bar">
      <div className="news-categories" role="tablist" aria-label="Danh mục tin tức">
        {categories.map(category => <button key={category} role="tab" aria-selected={selected === category} className={selected === category ? 'selected' : ''} onClick={() => setSelected(category)}>{category === 'Đã lưu' ? <Bookmark size={13} /> : null}{category}</button>)}
      </div>
      <span className="news-result-count"><SlidersHorizontal size={13} /> {visible.length} bài viết</span>
    </div>

    {errors.length > 0 && <div className="news-warning"><Rss size={16} /><div><strong>Một số nguồn chưa tải được.</strong><span>{errors.slice(0, 3).join(' · ')}{errors.length > 3 ? ` · và ${errors.length - 3} nguồn khác` : ''}</span></div></div>}

    {loading && articles.length === 0 ? <div className="news-empty glass-surface"><RefreshCw className="news-spin" size={25} /><strong>Đang tìm những câu chuyện mới...</strong><span>Đang lấy dữ liệu từ các nguồn RSS bạn đã chọn.</span></div> : visible.length ? <div className="news-list">
      {visible.map((article, index) => <motion.article className={`news-article news-row ${index === 0 ? 'news-row-featured' : ''}`} key={article.id} layout initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: .22, delay: Math.min(index * .018, .16) }}>
        {article.image && <a className="news-row-image" href={article.link} target="_blank" rel="noreferrer"><img src={article.image} alt="" loading="lazy" onError={event => { event.currentTarget.style.display = 'none' }} /></a>}
        <div className="news-article-copy">
          <div className="news-article-meta"><span>{article.source}</span><i /><time>{formatDate(article.date)}</time></div>
          <h2><a href={article.link} target="_blank" rel="noreferrer">{article.title}</a></h2>
          {article.description && <p>{article.description}</p>}
          <div className="news-row-bottom"><span className="news-category-tag">{article.category}</span><div>
            <button className="news-icon-action" onClick={() => toggleBookmark(article.id)} aria-label={saved.bookmarks.includes(article.id) ? 'Bỏ lưu bài viết' : 'Lưu bài viết'} title={saved.bookmarks.includes(article.id) ? 'Đã lưu' : 'Lưu bài viết'}>{saved.bookmarks.includes(article.id) ? <BookmarkCheck size={16} /> : <Bookmark size={16} />}</button>
            <a className="news-icon-action" href={article.link} target="_blank" rel="noreferrer" aria-label="Đọc bài gốc"><ExternalLink size={16} /></a>
          </div></div>
        </div>
      </motion.article>)}
    </div> : <div className="news-empty glass-surface"><Filter size={25} /><strong>{selected === 'Đã lưu' ? 'Chưa có bài viết được lưu.' : 'Không tìm thấy bài viết phù hợp.'}</strong><span>{selected === 'Đã lưu' ? 'Nhấn biểu tượng đánh dấu trên bài viết để lưu lại.' : 'Thử đổi từ khóa hoặc danh mục, hoặc làm mới nguồn tin.'}</span><button className="news-action" onClick={() => { setSelected('Tất cả'); setQuery('') }}>Xóa bộ lọc</button></div>}

    <footer className="news-footnote"><span><Rss size={13} /> {feeds.length} NGUỒN RSS</span><span><Bookmark size={13} /> {saved.bookmarks.length} BÀI ĐÃ LƯU</span><span>TIN TỨC THUỘC VỀ CÁC TÒA SOẠN GỐC</span></footer>

    {saved.customFeeds.length > 0 && <section className="news-manage-feeds glass-surface"><div><span className="eyebrow">CUSTOM SOURCES</span><h3>Nguồn của bạn</h3></div>{saved.customFeeds.map(feed => <div className="news-feed-row" key={feed.url}><span><strong>{feed.name}</strong><small>{feed.url}</small></span><button className="news-icon-action" onClick={() => setSaved(prev => ({ ...prev, customFeeds: prev.customFeeds.filter(item => item.url !== feed.url) }))} aria-label={`Xóa nguồn ${feed.name}`}><Trash2 size={15} /></button></div>)}</section>}
  </div>
}
