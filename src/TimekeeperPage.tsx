import { useEffect, useMemo, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import {
  AlarmClock,
  CheckCircle2,
  CirclePause,
  Clock3,
  Flag,
  History,
  Pause,
  Play,
  RotateCcw,
  Timer,
  Trash2,
  TrendingUp,
} from 'lucide-react'
import { formatCompactDuration, formatDuration, type SessionRecord, type TimekeeperApi } from './timekeeper'

type HistoryFilter = 'all' | 'stopwatch' | 'countdown'

const presets = [5, 15, 25, 45, 60]

function formatSessionDate(timestamp: number) {
  return new Intl.DateTimeFormat('vi-VN', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' }).format(timestamp)
}

function TimekeeperPage({ api }: { api: TimekeeperApi }) {
  const [historyFilter, setHistoryFilter] = useState<HistoryFilter>('all')
  const countdownMinutes = Math.round(api.draft.countdownDurationMs / 60000)
  const [customMinutes, setCustomMinutes] = useState(String(countdownMinutes))
  useEffect(() => setCustomMinutes(String(countdownMinutes)), [countdownMinutes])
  const progress = api.draft.mode === 'countdown'
    ? Math.min(100, Math.max(0, (api.currentDurationMs / api.draft.countdownDurationMs) * 100))
    : 12

  const filteredSessions = useMemo(() => api.sessions.filter((session) => historyFilter === 'all' || session.mode === historyFilter), [api.sessions, historyFilter])

  const changeCustomMinutes = (value: string) => {
    const parsed = Number(value)
    if (Number.isFinite(parsed) && value.trim() !== '' && parsed >= 1 && parsed <= 720) {
      api.setCountdownMinutes(parsed)
    } else {
      setCustomMinutes(String(countdownMinutes))
    }
  }

  return (
    <div className="timekeeper-page">
      <section className="timekeeper-heading">
        <div>
          <div className="eyebrow"><span className="eyebrow-line" /> TIME & ATTENTION</div>
          <h1>Give your time <em>a shape.</em></h1>
          <p>Measure a moment, keep a record, and see how your time adds up.</p>
        </div>
        <div className="timekeeper-heading-mark"><Timer size={34} strokeWidth={1.1} /></div>
      </section>

      <section className="timekeeper-stats" aria-label="Thống kê thời gian">
        <div className="timekeeper-stat glass-surface">
          <div className="timekeeper-stat-icon"><Clock3 size={17} /></div>
          <div><span className="muted-label">HÔM NAY ĐÃ GHI</span><strong>{formatCompactDuration(api.todayTrackedMs)}</strong></div>
          <span className="timekeeper-stat-foot">Tổng thời lượng</span>
        </div>
        <div className="timekeeper-stat glass-surface">
          <div className="timekeeper-stat-icon"><Flag size={17} /></div>
          <div><span className="muted-label">PHIÊN HÔM NAY</span><strong>{api.todaySessionCount}</strong></div>
          <span className="timekeeper-stat-foot">Lần đã lưu</span>
        </div>
        <div className="timekeeper-stat glass-surface">
          <div className="timekeeper-stat-icon"><TrendingUp size={17} /></div>
          <div><span className="muted-label">TUẦN NÀY</span><strong>{formatCompactDuration(api.weekTrackedMs)}</strong></div>
          <span className="timekeeper-stat-foot">Từ thứ Hai</span>
        </div>
      </section>

      <section className="timekeeper-workspace">
        <div className="timer-console glass-surface">
          <div className="timer-console-top">
            <div className="console-label"><span className="console-live-dot" /> FOCUS CONSOLE</div>
            <div className={`timer-status ${api.draft.status}`}>
              {api.draft.status === 'running' ? 'ĐANG CHẠY' : api.draft.status === 'paused' ? 'TẠM DỪNG' : 'SẴN SÀNG'}
            </div>
          </div>

          <div className="timer-mode-switch" role="group" aria-label="Chế độ đồng hồ">
            <button className={api.draft.mode === 'stopwatch' ? 'selected' : ''} onClick={() => api.setMode('stopwatch')} disabled={api.draft.status !== 'idle'}>
              <Timer size={15} /> Bấm giờ
            </button>
            <button className={api.draft.mode === 'countdown' ? 'selected' : ''} onClick={() => api.setMode('countdown')} disabled={api.draft.status !== 'idle'}>
              <AlarmClock size={15} /> Đếm ngược
            </button>
          </div>

          <label className="session-title-field">
            <span>TÊN PHIÊN</span>
            <input value={api.draft.title} onChange={(event) => api.setTitle(event.target.value)} maxLength={70} placeholder="Ví dụ: Ôn tập Toán, đọc sách..." />
          </label>

          <div className="timer-display-area">
            <div className="timer-dial" style={{ background: `conic-gradient(from -90deg, var(--terracotta) ${progress}%, rgba(216,199,169,.1) ${progress}% 100%)` }}>
              <div className="timer-dial-inner">
                <span className="timer-display-caption">{api.draft.mode === 'stopwatch' ? 'ELAPSED TIME' : 'TIME REMAINING'}</span>
                <strong className="timer-digits">{formatDuration(api.draft.mode === 'stopwatch' ? api.elapsedMs : api.remainingMs)}</strong>
                <span className="timer-display-subtitle">{api.draft.mode === 'stopwatch' ? 'Every minute counts.' : `${countdownMinutes} minute session`}</span>
              </div>
            </div>
          </div>

          {api.draft.mode === 'countdown' && (
            <div className="countdown-settings">
              <div className="preset-row" aria-label="Thời lượng có sẵn">
                {presets.map((minutes) => (
                  <button key={minutes} className={countdownMinutes === minutes ? 'active' : ''} disabled={api.draft.status !== 'idle'} onClick={() => api.setCountdownMinutes(minutes)}>{minutes}m</button>
                ))}
              </div>
              <label className="custom-duration-field">
                <span>Tuỳ chỉnh</span>
                <input aria-label="Số phút đếm ngược" type="number" min={1} max={720} step={1} value={customMinutes} disabled={api.draft.status !== 'idle'} onChange={(event) => setCustomMinutes(event.target.value)} onBlur={() => changeCustomMinutes(customMinutes)} onKeyDown={(event) => { if (event.key === 'Enter') changeCustomMinutes(customMinutes) }} />
                <span>phút</span>
              </label>
            </div>
          )}

          <div className="timer-controls">
            {api.draft.status === 'running' ? (
              <button className="timer-primary-control" onClick={api.pause}><Pause size={17} fill="currentColor" /> Tạm dừng</button>
            ) : (
              <button className="timer-primary-control" onClick={api.start}><Play size={17} fill="currentColor" /> {api.draft.status === 'paused' ? 'Tiếp tục' : 'Bắt đầu'}</button>
            )}
            {api.draft.mode === 'stopwatch' && api.draft.status === 'running' && (
              <button className="timer-secondary-control" onClick={api.addLap}><Flag size={16} /> Vòng</button>
            )}
            {(api.draft.status === 'running' || api.draft.status === 'paused') && (
              <button className="timer-secondary-control" onClick={api.stop}><CheckCircle2 size={16} /> Kết thúc</button>
            )}
            <button className="timer-reset-control" onClick={api.reset} disabled={api.draft.status === 'idle'} aria-label="Đặt lại đồng hồ" title="Đặt lại"><RotateCcw size={16} /></button>
          </div>

          <div className="timer-console-foot"><span><span className="tiny-dot" /> TỰ ĐỘNG LƯU TRÊN THIẾT BỊ</span><span>{api.draft.mode === 'stopwatch' ? 'STOPWATCH' : 'COUNTDOWN'}</span></div>

          {api.draft.mode === 'stopwatch' && api.draft.laps.length > 0 && (
            <div className="lap-section">
              <div className="lap-section-heading"><span>VÒNG ĐÃ GHI</span><span>{api.draft.laps.length} vòng</span></div>
              <div className="lap-list">
                {[...api.draft.laps].reverse().map((lap) => (
                  <div className="lap-row" key={lap.index}><span>Vòng {String(lap.index).padStart(2, '0')}</span><strong>{formatDuration(lap.durationMs)}</strong><span>Tổng {formatDuration(lap.totalMs)}</span></div>
                ))}
              </div>
            </div>
          )}
        </div>

        <aside className="timekeeper-side-column">
          <div className="timekeeper-side-card glass-surface">
            <div className="side-card-heading"><div><span className="eyebrow">A SMALL RITUAL</span><h2>Make space<br /><em>to focus.</em></h2></div><div className="focus-illustration"><CirclePause size={27} strokeWidth={1.2} /></div></div>
            <p>Choose one thing to give your attention to. Your sessions will stay here, ready to look back on.</p>
            <div className="focus-card-bottom"><span>ONE SESSION AT A TIME</span><span>✳</span></div>
          </div>
          <div className="timekeeper-storage-card glass-surface">
            <History size={17} />
            <div><strong>Your history stays yours.</strong><span>Sessions are stored locally in this browser. No account or cloud sync is required.</span></div>
          </div>
        </aside>
      </section>

      <section className="session-history glass-surface">
        <div className="history-heading">
          <div><span className="eyebrow">YOUR TIME, REMEMBERED</span><h2>Recent sessions.</h2></div>
          <div className="history-filters" role="group" aria-label="Lọc lịch sử">
            <button className={historyFilter === 'all' ? 'active' : ''} onClick={() => setHistoryFilter('all')}>Tất cả</button>
            <button className={historyFilter === 'stopwatch' ? 'active' : ''} onClick={() => setHistoryFilter('stopwatch')}>Bấm giờ</button>
            <button className={historyFilter === 'countdown' ? 'active' : ''} onClick={() => setHistoryFilter('countdown')}>Đếm ngược</button>
          </div>
        </div>
        {filteredSessions.length > 0 ? (
          <div className="session-list">
            <AnimatePresence initial={false}>
              {filteredSessions.map((session) => <SessionRow key={session.id} session={session} onDelete={api.deleteSession} />)}
            </AnimatePresence>
          </div>
        ) : (
          <div className="history-empty">
            <div className="history-empty-icon"><History size={21} /></div>
            <strong>{api.sessions.length === 0 ? 'Your timeline starts here.' : 'Không có phiên phù hợp.'}</strong>
            <p>{api.sessions.length === 0 ? 'Bắt đầu một phiên bấm giờ hoặc đếm ngược. Khi kết thúc, lịch sử sẽ tự xuất hiện ở đây.' : 'Thử chọn bộ lọc khác để xem các phiên đã lưu.'}</p>
          </div>
        )}
        <div className="history-foot"><span>{api.sessions.length} phiên đã lưu</span><span>LOCAL HISTORY · THIS DEVICE ONLY</span></div>
      </section>
    </div>
  )
}

function SessionRow({ session, onDelete }: { session: SessionRecord; onDelete: (id: string) => void }) {
  const [confirmDelete, setConfirmDelete] = useState(false)
  const Icon = session.mode === 'stopwatch' ? Timer : AlarmClock
  return (
    <motion.article className="session-row" layout initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, height: 0, marginTop: 0 }} transition={{ duration: 0.2 }}>
      <div className="session-kind-icon"><Icon size={17} /></div>
      <div className="session-main-copy"><strong>{session.title}</strong><span>{session.mode === 'stopwatch' ? 'Bấm giờ' : 'Đếm ngược'} · {formatSessionDate(session.endedAt)}</span></div>
      <div className="session-result">
        <strong>{formatDuration(session.durationMs)}</strong>
        <span>{session.completed ? <><CheckCircle2 size={12} /> Hoàn thành</> : session.laps.length > 0 ? `${session.laps.length} vòng` : 'Đã lưu'}</span>
      </div>
      <div className="session-delete-area">
        <AnimatePresence mode="wait">
          {confirmDelete ? (
            <motion.div className="delete-confirm" key="confirm" initial={{ opacity: 0, scale: .94 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0 }}>
              <button onClick={() => onDelete(session.id)}>Xoá</button><button onClick={() => setConfirmDelete(false)}>Huỷ</button>
            </motion.div>
          ) : (
            <motion.button key="delete" className="session-delete-button" aria-label={`Xoá phiên ${session.title}`} title="Xoá phiên" onClick={() => setConfirmDelete(true)} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}><Trash2 size={15} /></motion.button>
          )}
        </AnimatePresence>
      </div>
    </motion.article>
  )
}

export default TimekeeperPage
