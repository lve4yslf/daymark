import { useEffect, useMemo, useState } from 'react'
import { CalendarDays, Check, Circle, Clock3, Plus, Target, Trash2, GraduationCap, BookOpen, Flag } from 'lucide-react'

type Task = { id: string; title: string; subject: string; done: boolean }
type Milestone = { id: string; title: string; date: string; note: string }
type GraduationData = { examDate: string; tasks: Task[]; milestones: Milestone[] }
const STORAGE_KEY = 'daymark.graduation.v1'
const initialData: GraduationData = { examDate: '', tasks: [], milestones: [] }
function loadData(): GraduationData {
  try { const raw = localStorage.getItem(STORAGE_KEY); return raw ? { ...initialData, ...JSON.parse(raw) } : initialData } catch { return initialData }
}
function daysUntil(date: string) {
  if (!date) return null
  const target = new Date(`${date}T00:00:00`)
  if (Number.isNaN(target.getTime())) return null
  const today = new Date(); today.setHours(0, 0, 0, 0)
  return Math.ceil((target.getTime() - today.getTime()) / 86400000)
}
function formatDate(date: string) {
  if (!date) return 'Chưa thiết lập'
  return new Intl.DateTimeFormat('vi-VN', { day: '2-digit', month: 'long', year: 'numeric' }).format(new Date(`${date}T00:00:00`))
}
export default function GraduationPage() {
  const [data, setData] = useState<GraduationData>(loadData)
  const [taskTitle, setTaskTitle] = useState('')
  const [subject, setSubject] = useState('')
  const [milestoneTitle, setMilestoneTitle] = useState('')
  const [milestoneDate, setMilestoneDate] = useState('')
  const [milestoneNote, setMilestoneNote] = useState('')
  useEffect(() => { localStorage.setItem(STORAGE_KEY, JSON.stringify(data)) }, [data])
  const remaining = daysUntil(data.examDate)
  const completed = data.tasks.filter(task => task.done).length
  const progress = data.tasks.length ? Math.round(completed / data.tasks.length * 100) : 0
  const sortedMilestones = useMemo(() => [...data.milestones].sort((a, b) => a.date.localeCompare(b.date)), [data.milestones])
  const addTask = () => {
    if (!taskTitle.trim()) return
    setData(prev => ({ ...prev, tasks: [{ id: crypto.randomUUID(), title: taskTitle.trim(), subject: subject.trim() || 'Chưa phân loại', done: false }, ...prev.tasks] }))
    setTaskTitle(''); setSubject('')
  }
  const addMilestone = () => {
    if (!milestoneTitle.trim() || !milestoneDate) return
    setData(prev => ({ ...prev, milestones: [...prev.milestones, { id: crypto.randomUUID(), title: milestoneTitle.trim(), date: milestoneDate, note: milestoneNote.trim() }] }))
    setMilestoneTitle(''); setMilestoneDate(''); setMilestoneNote('')
  }
  return <div className="graduation-page">
    <header className="graduation-heading"><div><div className="eyebrow"><span className="eyebrow-line"/> YOUR NEXT MILESTONE</div><h1>Prepare for<br/><em>what comes next.</em></h1><p>Một nơi để theo dõi ngày thi, những cột mốc và từng việc nhỏ trong hành trình ôn tập.</p></div><div className="graduation-heading-mark"><GraduationCap size={38}/></div></header>
    <section className="graduation-countdown glass-surface">
      <div className="graduation-count-copy"><span className="muted-label">THỜI GIAN ĐẾN KỲ THI</span><h2>{remaining === null ? 'Your date, your pace.' : remaining < 0 ? 'Kỳ thi đã qua' : remaining === 0 ? 'Hôm nay là ngày thi' : <><strong>{remaining}</strong><small> ngày</small></>}</h2><p>{data.examDate ? `Ngày thi bạn đã thiết lập: ${formatDate(data.examDate)}` : 'Chưa có ngày thi được xác nhận. Hãy nhập ngày theo thông báo chính thức của Bộ GD&ĐT.'}</p></div>
      <div className="exam-date-control"><label htmlFor="exam-date">NGÀY THI DỰ KIẾN / CHÍNH THỨC</label><input id="exam-date" type="date" value={data.examDate} onChange={e => setData(prev => ({ ...prev, examDate: e.target.value }))}/><span><CalendarDays size={13}/> Có thể thay đổi khi lịch chính thức được công bố</span></div>
      <div className="graduation-count-decoration"><div/><div/><div/></div>
    </section>
    <section className="graduation-overview-stats">
      <div className="graduation-stat glass-surface"><span className="graduation-stat-icon"><Target size={17}/></span><div><small>ĐẦU VIỆC ĐÃ HOÀN THÀNH</small><strong>{completed}<i> / {data.tasks.length}</i></strong></div></div>
      <div className="graduation-stat glass-surface"><span className="graduation-stat-icon"><BookOpen size={17}/></span><div><small>TIẾN ĐỘ DANH SÁCH</small><strong>{progress}<i>%</i></strong></div></div>
      <div className="graduation-stat glass-surface"><span className="graduation-stat-icon"><Flag size={17}/></span><div><small>CỘT MỐC ĐÃ LƯU</small><strong>{data.milestones.length}</strong></div></div>
    </section>
    <div className="graduation-content-grid">
      <section className="graduation-panel glass-surface"><div className="graduation-panel-heading"><div><span className="eyebrow">STUDY CHECKLIST</span><h2>Small steps add up.</h2></div><span className="graduation-count-pill">{completed}/{data.tasks.length}</span></div>
        <div className="graduation-task-form"><input value={taskTitle} onChange={e => setTaskTitle(e.target.value)} onKeyDown={e => e.key === 'Enter' && addTask()} placeholder="Thêm việc cần làm..." aria-label="Tên công việc"/><input value={subject} onChange={e => setSubject(e.target.value)} onKeyDown={e => e.key === 'Enter' && addTask()} placeholder="Môn học" aria-label="Môn học"/><button className="primary-button" onClick={addTask} disabled={!taskTitle.trim()}><Plus size={15}/> Thêm</button></div>
        <div className="graduation-task-list">{data.tasks.length ? data.tasks.map(task => <div className={`graduation-task ${task.done ? 'is-done' : ''}`} key={task.id}><button className="task-check" aria-label={task.done ? 'Đánh dấu chưa hoàn thành' : 'Đánh dấu hoàn thành'} onClick={() => setData(prev => ({ ...prev, tasks: prev.tasks.map(item => item.id === task.id ? { ...item, done: !item.done } : item) }))}>{task.done ? <Check size={14}/> : <Circle size={15}/>}</button><div className="graduation-task-copy"><strong>{task.title}</strong><span>{task.subject}</span></div><button className="graduation-delete" aria-label="Xóa công việc" onClick={() => setData(prev => ({ ...prev, tasks: prev.tasks.filter(item => item.id !== task.id) }))}><Trash2 size={15}/></button></div>) : <div className="graduation-empty"><BookOpen size={23}/><strong>Chưa có đầu việc nào.</strong><span>Thêm một mục tiêu nhỏ để bắt đầu kế hoạch ôn tập.</span></div>}</div>
      </section>
      <section className="graduation-panel glass-surface"><div className="graduation-panel-heading"><div><span className="eyebrow">IMPORTANT DATES</span><h2>Keep in sight.</h2></div><CalendarDays size={19}/></div>
        <div className="milestone-form"><input value={milestoneTitle} onChange={e => setMilestoneTitle(e.target.value)} placeholder="Tên cột mốc" aria-label="Tên cột mốc"/><input type="date" value={milestoneDate} onChange={e => setMilestoneDate(e.target.value)} aria-label="Ngày cột mốc"/><input value={milestoneNote} onChange={e => setMilestoneNote(e.target.value)} placeholder="Ghi chú (không bắt buộc)" aria-label="Ghi chú cột mốc"/><button className="primary-button" onClick={addMilestone} disabled={!milestoneTitle.trim() || !milestoneDate}><Plus size={15}/> Lưu cột mốc</button></div>
        <div className="milestone-list">{sortedMilestones.length ? sortedMilestones.map(item => <div className="milestone-item" key={item.id}><div className="milestone-date"><strong>{new Date(`${item.date}T00:00:00`).getDate().toString().padStart(2,'0')}</strong><span>{new Intl.DateTimeFormat('vi-VN',{month:'short'}).format(new Date(`${item.date}T00:00:00`))}</span></div><div className="milestone-copy"><strong>{item.title}</strong><span>{formatDate(item.date)}{item.note ? ` · ${item.note}` : ''}</span></div><button className="graduation-delete" aria-label="Xóa cột mốc" onClick={() => setData(prev => ({ ...prev, milestones: prev.milestones.filter(m => m.id !== item.id) }))}><Trash2 size={15}/></button></div>) : <div className="graduation-empty compact"><Clock3 size={22}/><strong>Chưa có cột mốc.</strong><span>Lưu lịch thi thử, hạn đăng ký hoặc ngày cần ghi nhớ.</span></div>}</div>
      </section>
    </div>
    <p className="graduation-storage-note"><span/> DỮ LIỆU ĐƯỢC LƯU TRÊN THIẾT BỊ NÀY · KHÔNG CẦN TÀI KHOẢN</p>
  </div>
}
