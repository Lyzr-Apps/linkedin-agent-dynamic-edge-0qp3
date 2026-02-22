'use client'

import React, { useState, useEffect, useCallback, useRef } from 'react'
import { callAIAgent } from '@/lib/aiAgent'
import { copyToClipboard } from '@/lib/clipboard'
import { listSchedules, pauseSchedule, resumeSchedule, getScheduleLogs, cronToHuman, triggerScheduleNow } from '@/lib/scheduler'
import type { Schedule, ExecutionLog } from '@/lib/scheduler'
import { FiCopy, FiCheck, FiRefreshCw, FiSave, FiSearch, FiTrash2, FiChevronDown, FiClock, FiHash, FiAlignLeft, FiMenu, FiX, FiSend, FiCalendar, FiPlay, FiPause, FiZap, FiChevronRight, FiExternalLink, FiActivity } from 'react-icons/fi'
import { HiOutlineSparkles } from 'react-icons/hi'
import { BiPen } from 'react-icons/bi'

// ─── Types ─────────────────────────────────────────────────────────────────────

interface DraftItem {
  id: string
  topic: string
  tone: string
  audience: string
  length: string
  hook: string
  body: string
  cta: string
  hashtags: string[]
  fullPost: string
  createdAt: string
}

// ─── Constants ─────────────────────────────────────────────────────────────────

const AGENT_ID = '699a424bbade9b14a87bd5fd'
const SCHEDULE_ID = '699aad9c399dfadeac382584'
const HISTORY_KEY = 'linkedin_post_history'
const LINKEDIN_CHAR_LIMIT = 3000

const TONE_OPTIONS = ['Authoritative', 'Conversational', 'Inspirational', 'Analytical']
const LENGTH_OPTIONS = ['Short', 'Medium', 'Long']

const SAMPLE_DRAFTS: DraftItem[] = [
  {
    id: 'sample-1',
    topic: 'The future of remote work and hybrid teams',
    tone: 'Conversational',
    audience: 'Tech Leaders',
    length: 'Medium',
    hook: 'Remote work is not a trend. It is a permanent shift in how we build high-performing teams.',
    body: 'Over the past three years, I have led distributed teams across four time zones. The biggest lesson? Trust is not built in an office. It is built through clarity of communication, consistent follow-through, and intentional connection.\n\nHere are three principles that transformed our remote culture:\n\n1. Default to async. Not every conversation needs a meeting.\n2. Document decisions, not just discussions.\n3. Create rituals that replace the watercooler -- virtual coffee chats, weekly wins threads, and monthly retrospectives.',
    cta: 'What is the one remote work practice that has made the biggest difference for your team? Share below.',
    hashtags: ['#RemoteWork', '#Leadership', '#FutureOfWork', '#HybridTeams', '#Management'],
    fullPost: 'Remote work is not a trend. It is a permanent shift in how we build high-performing teams.\n\nOver the past three years, I have led distributed teams across four time zones. The biggest lesson? Trust is not built in an office. It is built through clarity of communication, consistent follow-through, and intentional connection.\n\nHere are three principles that transformed our remote culture:\n\n1. Default to async. Not every conversation needs a meeting.\n2. Document decisions, not just discussions.\n3. Create rituals that replace the watercooler -- virtual coffee chats, weekly wins threads, and monthly retrospectives.\n\nWhat is the one remote work practice that has made the biggest difference for your team? Share below.\n\n#RemoteWork #Leadership #FutureOfWork #HybridTeams #Management',
    createdAt: '2025-02-20T10:30:00Z',
  },
  {
    id: 'sample-2',
    topic: 'Why most startups fail at hiring',
    tone: 'Authoritative',
    audience: 'Startup Founders',
    length: 'Short',
    hook: 'Your first ten hires will define your company culture for the next decade. Choose wisely.',
    body: 'Most founders hire for skills. The best founders hire for alignment.\n\nSkills can be taught. Values cannot.\n\nBefore your next hire, ask yourself: Does this person share our mission, or just want a paycheck?',
    cta: 'Tag a founder who gets hiring right.',
    hashtags: ['#Startups', '#Hiring', '#Culture', '#Founders'],
    fullPost: 'Your first ten hires will define your company culture for the next decade. Choose wisely.\n\nMost founders hire for skills. The best founders hire for alignment.\n\nSkills can be taught. Values cannot.\n\nBefore your next hire, ask yourself: Does this person share our mission, or just want a paycheck?\n\nTag a founder who gets hiring right.\n\n#Startups #Hiring #Culture #Founders',
    createdAt: '2025-02-19T14:15:00Z',
  },
  {
    id: 'sample-3',
    topic: 'AI-driven product development best practices',
    tone: 'Analytical',
    audience: 'Product Managers',
    length: 'Long',
    hook: 'AI is not replacing product managers. But product managers who understand AI will replace those who do not.',
    body: 'The integration of AI into product development is accelerating at an unprecedented pace. After shipping three AI-powered features this quarter, here is what I have learned about building AI products that users actually adopt:\n\nFirst, start with the problem, not the technology. Too many teams build AI features because they can, not because users need them. Run discovery first.\n\nSecond, set realistic expectations. AI is probabilistic, not deterministic. Users need to understand confidence levels and edge cases.\n\nThird, design for failure gracefully. Every AI feature needs a fallback. What happens when the model is wrong? Your UX should handle this elegantly.\n\nFourth, measure adoption, not accuracy. A 99% accurate model that nobody uses is worthless. Track engagement metrics alongside performance metrics.\n\nFinally, iterate with real user feedback. Synthetic benchmarks will only take you so far. Get your AI features into users hands early and often.',
    cta: 'What is your biggest challenge in building AI-powered products? Drop your thoughts below.',
    hashtags: ['#AI', '#ProductManagement', '#MachineLearning', '#Innovation', '#ProductDevelopment', '#TechLeadership'],
    fullPost: 'AI is not replacing product managers. But product managers who understand AI will replace those who do not.\n\nThe integration of AI into product development is accelerating at an unprecedented pace. After shipping three AI-powered features this quarter, here is what I have learned about building AI products that users actually adopt:\n\nFirst, start with the problem, not the technology. Too many teams build AI features because they can, not because users need them. Run discovery first.\n\nSecond, set realistic expectations. AI is probabilistic, not deterministic. Users need to understand confidence levels and edge cases.\n\nThird, design for failure gracefully. Every AI feature needs a fallback. What happens when the model is wrong? Your UX should handle this elegantly.\n\nFourth, measure adoption, not accuracy. A 99% accurate model that nobody uses is worthless. Track engagement metrics alongside performance metrics.\n\nFinally, iterate with real user feedback. Synthetic benchmarks will only take you so far. Get your AI features into users hands early and often.\n\nWhat is your biggest challenge in building AI-powered products? Drop your thoughts below.\n\n#AI #ProductManagement #MachineLearning #Innovation #ProductDevelopment #TechLeadership',
    createdAt: '2025-02-18T09:00:00Z',
  },
]

// ─── ErrorBoundary ─────────────────────────────────────────────────────────────

class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  { hasError: boolean; error: string }
> {
  constructor(props: { children: React.ReactNode }) {
    super(props)
    this.state = { hasError: false, error: '' }
  }
  static getDerivedStateFromError(error: Error) {
    return { hasError: true, error: error.message }
  }
  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-background text-foreground">
          <div className="text-center p-8 max-w-md">
            <h2 className="text-xl font-semibold mb-2">Something went wrong</h2>
            <p className="text-muted-foreground mb-4 text-sm">{this.state.error}</p>
            <button
              onClick={() => this.setState({ hasError: false, error: '' })}
              className="px-4 py-2 bg-primary text-primary-foreground text-sm"
            >
              Try again
            </button>
          </div>
        </div>
      )
    }
    return this.props.children
  }
}

// ─── Helper: Generate unique ID ────────────────────────────────────────────────

function generateId(): string {
  return Date.now().toString(36) + Math.random().toString(36).substring(2, 8)
}

// ─── Helper: Format date ───────────────────────────────────────────────────────

function formatDate(isoString: string): string {
  try {
    const d = new Date(isoString)
    return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
  } catch {
    return ''
  }
}

function formatDateTime(isoString: string): string {
  try {
    const d = new Date(isoString)
    return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })
  } catch {
    return ''
  }
}

// ─── Helper: Truncate text ─────────────────────────────────────────────────────

function truncate(text: string, max: number): string {
  if (!text) return ''
  return text.length > max ? text.slice(0, max) + '...' : text
}

// ─── Inline Component: ToneDropdown ────────────────────────────────────────────

function ToneDropdown({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  const [open, setOpen] = useState(false)
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        setOpen(false)
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  return (
    <div ref={ref} className="relative">
      <label className="block text-xs font-medium tracking-tight text-muted-foreground mb-1 font-sans uppercase">Tone</label>
      <button
        onClick={() => setOpen(!open)}
        className="flex items-center justify-between w-full px-3 py-2 text-sm font-sans bg-card border border-border text-foreground hover:border-input transition-colors"
      >
        <span>{value}</span>
        <FiChevronDown className={`ml-2 h-4 w-4 text-muted-foreground transition-transform ${open ? 'rotate-180' : ''}`} />
      </button>
      {open && (
        <div className="absolute z-50 mt-1 w-full bg-card border border-border shadow-sm">
          {TONE_OPTIONS.map((t) => (
            <button
              key={t}
              onClick={() => { onChange(t); setOpen(false) }}
              className={`block w-full text-left px-3 py-2 text-sm font-sans hover:bg-secondary transition-colors ${t === value ? 'bg-secondary font-medium' : ''}`}
            >
              {t}
            </button>
          ))}
        </div>
      )}
    </div>
  )
}

// ─── Inline Component: LengthToggle ────────────────────────────────────────────

function LengthToggle({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  return (
    <div>
      <label className="block text-xs font-medium tracking-tight text-muted-foreground mb-1 font-sans uppercase">Post Length</label>
      <div className="flex border border-border">
        {LENGTH_OPTIONS.map((opt) => (
          <button
            key={opt}
            onClick={() => onChange(opt)}
            className={`flex-1 px-3 py-2 text-sm font-sans transition-colors ${value === opt ? 'bg-primary text-primary-foreground font-medium' : 'bg-card text-foreground hover:bg-secondary'}`}
          >
            {opt}
          </button>
        ))}
      </div>
    </div>
  )
}

// ─── Inline Component: HistorySidebar ──────────────────────────────────────────

function HistorySidebar({
  history,
  searchQuery,
  setSearchQuery,
  onSelect,
  onDelete,
  isOpen,
  onClose,
}: {
  history: DraftItem[]
  searchQuery: string
  setSearchQuery: (q: string) => void
  onSelect: (item: DraftItem) => void
  onDelete: (id: string) => void
  isOpen: boolean
  onClose: () => void
}) {
  const filtered = history.filter((item) => {
    if (!searchQuery.trim()) return true
    const q = searchQuery.toLowerCase()
    return (
      (item.topic || '').toLowerCase().includes(q) ||
      (item.body || '').toLowerCase().includes(q) ||
      (item.hook || '').toLowerCase().includes(q)
    )
  })

  return (
    <>
      {/* Mobile overlay */}
      {isOpen && (
        <div className="fixed inset-0 bg-black/20 z-40 lg:hidden" onClick={onClose} />
      )}

      <aside
        className={`fixed lg:sticky top-0 left-0 z-50 lg:z-auto h-screen w-72 bg-card border-r border-border flex flex-col transition-transform duration-200 ${isOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'}`}
        style={{ minHeight: '100vh' }}
      >
        {/* Sidebar header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-border">
          <div className="flex items-center gap-2">
            <FiClock className="h-4 w-4 text-muted-foreground" />
            <h2 className="text-sm font-semibold font-sans tracking-tight uppercase text-foreground">Post History</h2>
          </div>
          <button onClick={onClose} className="lg:hidden p-1 hover:bg-secondary transition-colors">
            <FiX className="h-4 w-4" />
          </button>
        </div>

        {/* Search */}
        <div className="px-4 py-3 border-b border-border">
          <div className="flex items-center gap-2 px-3 py-2 bg-secondary border border-border">
            <FiSearch className="h-3.5 w-3.5 text-muted-foreground flex-shrink-0" />
            <input
              type="text"
              placeholder="Search drafts..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full text-sm font-sans bg-transparent outline-none placeholder:text-muted-foreground"
            />
          </div>
        </div>

        {/* List */}
        <div className="flex-1 overflow-y-auto">
          {filtered.length === 0 ? (
            <div className="px-5 py-8 text-center">
              <FiAlignLeft className="h-8 w-8 text-muted-foreground mx-auto mb-3 opacity-40" />
              <p className="text-sm text-muted-foreground font-sans leading-relaxed">
                {searchQuery ? 'No drafts match your search.' : 'No saved drafts yet. Generate your first post!'}
              </p>
            </div>
          ) : (
            <div>
              {filtered.map((item) => (
                <div
                  key={item.id}
                  className="group relative px-5 py-4 border-b border-border hover:bg-secondary/50 cursor-pointer transition-colors"
                  onClick={() => onSelect(item)}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium font-sans text-foreground truncate" style={{ letterSpacing: '-0.02em' }}>
                        {truncate(item.topic, 40)}
                      </p>
                      <p className="text-xs text-muted-foreground mt-1 font-sans line-clamp-2" style={{ lineHeight: '1.5' }}>
                        {truncate(item.hook || item.fullPost, 80)}
                      </p>
                      <div className="flex items-center gap-2 mt-2">
                        <span className="text-[10px] px-1.5 py-0.5 bg-secondary text-secondary-foreground font-sans font-medium uppercase tracking-wide">
                          {item.tone}
                        </span>
                        <span className="text-[10px] text-muted-foreground font-sans">
                          {formatDate(item.createdAt)}
                        </span>
                      </div>
                    </div>
                    <button
                      onClick={(e) => { e.stopPropagation(); onDelete(item.id) }}
                      className="opacity-0 group-hover:opacity-100 p-1 hover:text-destructive transition-all flex-shrink-0"
                      title="Delete draft"
                    >
                      <FiTrash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Count */}
        <div className="px-5 py-3 border-t border-border">
          <p className="text-xs text-muted-foreground font-sans">
            {filtered.length} draft{filtered.length !== 1 ? 's' : ''}
          </p>
        </div>
      </aside>
    </>
  )
}

// ─── Inline Component: DraftPreview ────────────────────────────────────────────

function DraftPreview({
  hook,
  body,
  cta,
  hashtags,
  editablePost,
  setEditablePost,
  onCopy,
  onRegenerate,
  onSave,
  onPostToLinkedIn,
  copyStatus,
  saveStatus,
  isGenerating,
  isPosting,
  postStatus,
  postedToLinkedIn,
}: {
  hook: string
  body: string
  cta: string
  hashtags: string[]
  editablePost: string
  setEditablePost: (v: string) => void
  onCopy: () => void
  onRegenerate: () => void
  onSave: () => void
  onPostToLinkedIn: () => void
  copyStatus: boolean
  saveStatus: boolean
  isGenerating: boolean
  isPosting: boolean
  postStatus: string | null
  postedToLinkedIn: boolean
}) {
  const charCount = editablePost.length

  return (
    <div className="border border-border bg-card">
      {/* Post status banner */}
      {postStatus && (
        <div
          className="px-6 py-3 flex items-center gap-2 border-b border-border"
          style={{
            backgroundColor: postedToLinkedIn ? 'hsl(142, 40%, 95%)' : 'hsl(0, 40%, 95%)',
            borderLeftWidth: '3px',
            borderLeftColor: postedToLinkedIn ? 'hsl(142, 70%, 40%)' : 'hsl(0, 80%, 45%)',
          }}
        >
          {postedToLinkedIn ? (
            <FiCheck className="h-4 w-4 flex-shrink-0" style={{ color: 'hsl(142, 70%, 40%)' }} />
          ) : (
            <FiExternalLink className="h-4 w-4 flex-shrink-0" style={{ color: 'hsl(0, 80%, 45%)' }} />
          )}
          <span className="text-sm font-sans font-medium" style={{ color: postedToLinkedIn ? 'hsl(142, 70%, 30%)' : 'hsl(0, 80%, 35%)' }}>
            {postStatus}
          </span>
        </div>
      )}

      {/* Preview header */}
      <div className="px-6 py-4 border-b border-border flex items-center justify-between">
        <div className="flex items-center gap-2">
          <h3 className="text-sm font-semibold font-sans uppercase tracking-tight text-foreground">Draft Preview</h3>
          {postedToLinkedIn && !postStatus && (
            <span className="inline-flex items-center gap-1 px-2 py-0.5 text-[10px] font-sans font-medium uppercase tracking-wide" style={{ backgroundColor: 'hsl(142, 40%, 95%)', color: 'hsl(142, 70%, 30%)' }}>
              <FiExternalLink className="h-3 w-3" />
              Published
            </span>
          )}
        </div>
        <span className={`text-xs font-mono ${charCount > LINKEDIN_CHAR_LIMIT ? 'font-semibold' : 'text-muted-foreground'}`} style={charCount > LINKEDIN_CHAR_LIMIT ? { color: 'hsl(0, 80%, 45%)' } : undefined}>
          {charCount} / {LINKEDIN_CHAR_LIMIT}
        </span>
      </div>

      {/* Structured breakdown */}
      <div className="px-6 py-5 space-y-5 border-b border-border">
        {/* Hook */}
        {hook && (
          <div className="border-l-2 pl-4" style={{ borderColor: 'hsl(0, 80%, 45%)' }}>
            <p className="text-[10px] font-sans uppercase tracking-wider text-muted-foreground mb-1">Hook</p>
            <p className="text-sm font-serif font-medium text-foreground" style={{ lineHeight: '1.7', letterSpacing: '-0.02em' }}>
              {hook}
            </p>
          </div>
        )}

        {/* Body */}
        {body && (
          <div>
            <p className="text-[10px] font-sans uppercase tracking-wider text-muted-foreground mb-1">Body</p>
            <div className="text-sm font-sans text-foreground whitespace-pre-wrap" style={{ lineHeight: '1.7' }}>
              {body}
            </div>
          </div>
        )}

        {/* CTA */}
        {cta && (
          <div className="bg-secondary/50 px-4 py-3">
            <p className="text-[10px] font-sans uppercase tracking-wider text-muted-foreground mb-1">Call to Action</p>
            <p className="text-sm font-sans font-medium text-foreground" style={{ lineHeight: '1.7' }}>
              {cta}
            </p>
          </div>
        )}

        {/* Hashtags */}
        {hashtags.length > 0 && (
          <div>
            <p className="text-[10px] font-sans uppercase tracking-wider text-muted-foreground mb-2">Hashtags</p>
            <div className="flex flex-wrap gap-2">
              {hashtags.map((tag, i) => (
                <span
                  key={i}
                  className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-sans bg-secondary text-secondary-foreground border border-border"
                >
                  <FiHash className="h-3 w-3 text-muted-foreground" />
                  {tag.replace(/^#/, '')}
                </span>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Editable full post */}
      <div className="px-6 py-5 border-b border-border">
        <div className="flex items-center justify-between mb-2">
          <p className="text-[10px] font-sans uppercase tracking-wider text-muted-foreground">Editable Full Post</p>
          {charCount > LINKEDIN_CHAR_LIMIT && (
            <span className="text-xs font-sans font-medium" style={{ color: 'hsl(0, 80%, 45%)' }}>
              Exceeds LinkedIn limit by {charCount - LINKEDIN_CHAR_LIMIT} characters
            </span>
          )}
        </div>
        <textarea
          value={editablePost}
          onChange={(e) => setEditablePost(e.target.value)}
          className="w-full min-h-[200px] px-4 py-3 text-sm font-sans bg-background border border-border text-foreground resize-y outline-none focus:border-input transition-colors"
          style={{ lineHeight: '1.7' }}
        />
      </div>

      {/* Actions */}
      <div className="px-6 py-4 flex flex-wrap items-center gap-3">
        <button
          onClick={onPostToLinkedIn}
          disabled={isPosting || !editablePost.trim()}
          className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-sans font-medium text-white hover:opacity-90 transition-opacity disabled:opacity-40 disabled:cursor-not-allowed"
          style={{ backgroundColor: 'hsl(210, 80%, 45%)' }}
        >
          {isPosting ? (
            <>
              <FiRefreshCw className="h-4 w-4 animate-spin" />
              Posting...
            </>
          ) : (
            <>
              <FiSend className="h-4 w-4" />
              Post to LinkedIn
            </>
          )}
        </button>

        <button
          onClick={onCopy}
          className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-sans font-medium bg-primary text-primary-foreground hover:opacity-90 transition-opacity"
        >
          {copyStatus ? <FiCheck className="h-4 w-4" /> : <FiCopy className="h-4 w-4" />}
          {copyStatus ? 'Copied!' : 'Copy to Clipboard'}
        </button>

        <button
          onClick={onRegenerate}
          disabled={isGenerating}
          className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-sans font-medium bg-secondary text-secondary-foreground border border-border hover:bg-muted transition-colors disabled:opacity-50"
        >
          <FiRefreshCw className={`h-4 w-4 ${isGenerating ? 'animate-spin' : ''}`} />
          {isGenerating ? 'Regenerating...' : 'Regenerate'}
        </button>

        <button
          onClick={onSave}
          className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-sans font-medium text-foreground border border-border hover:bg-secondary transition-colors"
        >
          {saveStatus ? <FiCheck className="h-4 w-4" /> : <FiSave className="h-4 w-4" />}
          {saveStatus ? 'Saved!' : 'Save Draft'}
        </button>
      </div>
    </div>
  )
}

// ─── Inline Component: LoadingSkeleton ─────────────────────────────────────────

function LoadingSkeleton() {
  return (
    <div className="border border-border bg-card">
      <div className="px-6 py-4 border-b border-border">
        <div className="h-4 w-32 bg-muted animate-pulse" />
      </div>
      <div className="px-6 py-5 space-y-5">
        <div className="border-l-2 pl-4" style={{ borderColor: 'hsl(0, 80%, 45%)' }}>
          <div className="h-3 w-12 bg-muted animate-pulse mb-2" />
          <div className="h-4 w-full bg-muted animate-pulse" />
          <div className="h-4 w-3/4 bg-muted animate-pulse mt-1" />
        </div>
        <div>
          <div className="h-3 w-10 bg-muted animate-pulse mb-2" />
          <div className="space-y-2">
            <div className="h-4 w-full bg-muted animate-pulse" />
            <div className="h-4 w-full bg-muted animate-pulse" />
            <div className="h-4 w-5/6 bg-muted animate-pulse" />
            <div className="h-4 w-full bg-muted animate-pulse" />
            <div className="h-4 w-2/3 bg-muted animate-pulse" />
          </div>
        </div>
        <div className="bg-secondary/50 px-4 py-3">
          <div className="h-3 w-20 bg-muted animate-pulse mb-2" />
          <div className="h-4 w-3/4 bg-muted animate-pulse" />
        </div>
        <div>
          <div className="h-3 w-16 bg-muted animate-pulse mb-2" />
          <div className="flex gap-2">
            <div className="h-6 w-20 bg-muted animate-pulse" />
            <div className="h-6 w-24 bg-muted animate-pulse" />
            <div className="h-6 w-16 bg-muted animate-pulse" />
          </div>
        </div>
      </div>
      <div className="px-6 py-4 border-t border-border flex items-center gap-2">
        <HiOutlineSparkles className="h-4 w-4 text-muted-foreground animate-pulse" />
        <span className="text-sm text-muted-foreground font-sans animate-pulse">Generating your thought leadership post...</span>
      </div>
    </div>
  )
}

// ─── Inline Component: SampleToggle ────────────────────────────────────────────

function SampleToggle({ checked, onChange }: { checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <div className="flex items-center gap-2">
      <span className="text-xs font-sans text-muted-foreground uppercase tracking-wide">Sample Data</span>
      <button
        onClick={() => onChange(!checked)}
        className={`relative w-9 h-5 transition-colors ${checked ? 'bg-primary' : 'bg-muted'}`}
        role="switch"
        aria-checked={checked}
        style={{ borderRadius: '9999px' }}
      >
        <span
          className="absolute top-0.5 left-0.5 h-4 w-4 bg-white transition-transform"
          style={{ borderRadius: '9999px', transform: checked ? 'translateX(1rem)' : 'translateX(0)' }}
        />
      </button>
    </div>
  )
}

// ─── Inline Component: SchedulePanel ───────────────────────────────────────────

function SchedulePanel({
  scheduleData,
  executionLogs,
  scheduleLoading,
  scheduleToggling,
  triggerLoading,
  triggerStatus,
  onToggle,
  onTriggerNow,
  onRefresh,
}: {
  scheduleData: Schedule | null
  executionLogs: ExecutionLog[]
  scheduleLoading: boolean
  scheduleToggling: boolean
  triggerLoading: boolean
  triggerStatus: string | null
  onToggle: () => void
  onTriggerNow: () => void
  onRefresh: () => void
}) {
  const [expanded, setExpanded] = useState(true)

  return (
    <div className="border border-border bg-card">
      {/* Header */}
      <button
        onClick={() => setExpanded(!expanded)}
        className="w-full px-6 py-4 flex items-center justify-between border-b border-border hover:bg-secondary/30 transition-colors"
      >
        <div className="flex items-center gap-2">
          <FiCalendar className="h-4 w-4 text-muted-foreground" />
          <h3 className="text-sm font-semibold font-sans uppercase tracking-tight text-foreground">Auto-Posting Schedule</h3>
        </div>
        <FiChevronRight className={`h-4 w-4 text-muted-foreground transition-transform ${expanded ? 'rotate-90' : ''}`} />
      </button>

      {expanded && (
        <div className="px-6 py-5 space-y-5">
          {scheduleLoading && !scheduleData ? (
            <div className="space-y-3">
              <div className="h-4 w-48 bg-muted animate-pulse" />
              <div className="h-4 w-32 bg-muted animate-pulse" />
              <div className="h-8 w-24 bg-muted animate-pulse" />
            </div>
          ) : scheduleData ? (
            <>
              {/* Schedule info */}
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                <div className="space-y-2">
                  {/* Status */}
                  <div className="flex items-center gap-2">
                    <div
                      className="h-2.5 w-2.5 flex-shrink-0"
                      style={{
                        borderRadius: '9999px',
                        backgroundColor: scheduleData.is_active ? 'hsl(142, 70%, 40%)' : 'hsl(0, 0%, 60%)',
                      }}
                    />
                    <span className="text-sm font-sans font-medium text-foreground">
                      {scheduleData.is_active ? 'Active' : 'Paused'}
                    </span>
                  </div>

                  {/* Cron description */}
                  <div className="flex items-center gap-2 text-sm text-muted-foreground font-sans">
                    <FiClock className="h-3.5 w-3.5 flex-shrink-0" />
                    <span>
                      {scheduleData.cron_expression ? cronToHuman(scheduleData.cron_expression) : 'No schedule'}{scheduleData.timezone ? ` (${scheduleData.timezone})` : ''}
                    </span>
                  </div>

                  {/* Next run */}
                  {scheduleData.next_run_time && scheduleData.is_active && (
                    <div className="flex items-center gap-2 text-sm text-muted-foreground font-sans">
                      <FiChevronRight className="h-3.5 w-3.5 flex-shrink-0" />
                      <span>Next: {formatDateTime(scheduleData.next_run_time)}</span>
                    </div>
                  )}

                  {/* Last run */}
                  {scheduleData.last_run_at && (
                    <div className="flex items-center gap-2 text-sm text-muted-foreground font-sans">
                      <FiActivity className="h-3.5 w-3.5 flex-shrink-0" />
                      <span>
                        Last: {formatDateTime(scheduleData.last_run_at)}
                        {scheduleData.last_run_success !== null && (
                          <span style={{ color: scheduleData.last_run_success ? 'hsl(142, 70%, 40%)' : 'hsl(0, 80%, 45%)' }}>
                            {' '}{scheduleData.last_run_success ? '(Success)' : '(Failed)'}
                          </span>
                        )}
                      </span>
                    </div>
                  )}
                </div>

                {/* Action buttons */}
                <div className="flex items-center gap-2">
                  <button
                    onClick={onToggle}
                    disabled={scheduleToggling}
                    className="inline-flex items-center gap-2 px-3 py-2 text-sm font-sans font-medium border border-border hover:bg-secondary transition-colors disabled:opacity-50"
                  >
                    {scheduleToggling ? (
                      <FiRefreshCw className="h-3.5 w-3.5 animate-spin" />
                    ) : scheduleData.is_active ? (
                      <FiPause className="h-3.5 w-3.5" />
                    ) : (
                      <FiPlay className="h-3.5 w-3.5" />
                    )}
                    {scheduleToggling ? 'Updating...' : scheduleData.is_active ? 'Pause' : 'Resume'}
                  </button>

                  <button
                    onClick={onTriggerNow}
                    disabled={triggerLoading}
                    className="inline-flex items-center gap-2 px-3 py-2 text-sm font-sans font-medium border border-border hover:bg-secondary transition-colors disabled:opacity-50"
                  >
                    {triggerLoading ? (
                      <FiRefreshCw className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <FiZap className="h-3.5 w-3.5" />
                    )}
                    {triggerLoading ? 'Triggering...' : 'Run Now'}
                  </button>
                </div>
              </div>

              {/* Trigger status message */}
              {triggerStatus && (
                <div className="px-4 py-2 text-sm font-sans border border-border" style={{ borderLeftWidth: '3px', borderLeftColor: 'hsl(142, 70%, 40%)', backgroundColor: 'hsl(142, 40%, 95%)' }}>
                  {triggerStatus}
                </div>
              )}

              {/* Execution History */}
              <div>
                <div className="flex items-center justify-between mb-3">
                  <p className="text-[10px] font-sans uppercase tracking-wider text-muted-foreground">Execution History</p>
                  <button
                    onClick={onRefresh}
                    disabled={scheduleLoading}
                    className="inline-flex items-center gap-1 px-2 py-1 text-xs font-sans text-muted-foreground hover:text-foreground hover:bg-secondary transition-colors"
                  >
                    <FiRefreshCw className={`h-3 w-3 ${scheduleLoading ? 'animate-spin' : ''}`} />
                    Refresh
                  </button>
                </div>

                {executionLogs.length === 0 ? (
                  <div className="py-4 text-center">
                    <p className="text-sm text-muted-foreground font-sans">No execution history yet.</p>
                  </div>
                ) : (
                  <div className="space-y-2">
                    {executionLogs.map((log) => (
                      <div
                        key={log.id}
                        className="flex items-start gap-3 px-4 py-3 bg-secondary/30 border border-border"
                      >
                        <div
                          className="h-2 w-2 mt-1.5 flex-shrink-0"
                          style={{
                            borderRadius: '9999px',
                            backgroundColor: log.success ? 'hsl(142, 70%, 40%)' : 'hsl(0, 80%, 45%)',
                          }}
                        />
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 mb-0.5">
                            <span className="text-xs font-sans font-medium text-foreground">
                              {log.executed_at ? formatDateTime(log.executed_at) : 'Unknown time'}
                            </span>
                            <span
                              className="text-[10px] px-1.5 py-0.5 font-sans font-medium uppercase tracking-wide"
                              style={{
                                backgroundColor: log.success ? 'hsl(142, 40%, 95%)' : 'hsl(0, 40%, 95%)',
                                color: log.success ? 'hsl(142, 70%, 30%)' : 'hsl(0, 80%, 35%)',
                              }}
                            >
                              {log.success ? 'Success' : 'Failed'}
                            </span>
                          </div>
                          {log.error_message && (
                            <p className="text-xs text-muted-foreground font-sans mt-1 truncate">
                              {truncate(log.error_message, 100)}
                            </p>
                          )}
                          {log.response_output && !log.error_message && (
                            <p className="text-xs text-muted-foreground font-sans mt-1 truncate">
                              {truncate(log.response_output, 100)}
                            </p>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </>
          ) : (
            <div className="py-4 text-center">
              <p className="text-sm text-muted-foreground font-sans">Unable to load schedule data.</p>
              <button
                onClick={onRefresh}
                className="mt-2 inline-flex items-center gap-1 px-3 py-1.5 text-xs font-sans font-medium border border-border hover:bg-secondary transition-colors"
              >
                <FiRefreshCw className="h-3 w-3" />
                Retry
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  )
}

// ─── Inline Component: AgentStatus ─────────────────────────────────────────────

function AgentStatus({ activeAgentId }: { activeAgentId: string | null }) {
  const isActive = activeAgentId === AGENT_ID
  return (
    <div className="border border-border bg-card px-5 py-4">
      <p className="text-[10px] font-sans uppercase tracking-wider text-muted-foreground mb-3">Agent Status</p>
      <div className="flex items-center gap-3 mb-3">
        <div className={`h-2 w-2 flex-shrink-0 ${isActive ? 'bg-green-500 animate-pulse' : 'bg-muted-foreground/30'}`} style={{ borderRadius: '9999px' }} />
        <div className="min-w-0">
          <p className="text-sm font-sans font-medium text-foreground truncate" style={{ letterSpacing: '-0.02em' }}>
            LinkedIn Post Writer & Publisher Agent
          </p>
          <p className="text-xs text-muted-foreground font-sans">
            {isActive ? 'Processing request...' : 'Ready'}
          </p>
        </div>
      </div>
      <div className="flex flex-wrap gap-2">
        <span className="inline-flex items-center gap-1 px-2 py-1 text-[10px] font-sans font-medium uppercase tracking-wide bg-secondary text-secondary-foreground border border-border">
          <FiSend className="h-3 w-3" />
          LINKEDIN_CREATE_USER_POST
        </span>
        <span className="inline-flex items-center gap-1 px-2 py-1 text-[10px] font-sans font-medium uppercase tracking-wide bg-secondary text-secondary-foreground border border-border">
          <FiCalendar className="h-3 w-3" />
          Daily at 11:00 AM IST
        </span>
      </div>
    </div>
  )
}

// ─── Main Page ─────────────────────────────────────────────────────────────────

export default function Page() {
  // Input state
  const [topic, setTopic] = useState('')
  const [tone, setTone] = useState('Conversational')
  const [audience, setAudience] = useState('')
  const [postLength, setPostLength] = useState('Medium')

  // Generation state
  const [isGenerating, setIsGenerating] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [activeAgentId, setActiveAgentId] = useState<string | null>(null)

  // Draft state
  const [draftHook, setDraftHook] = useState('')
  const [draftBody, setDraftBody] = useState('')
  const [draftCta, setDraftCta] = useState('')
  const [draftHashtags, setDraftHashtags] = useState<string[]>([])
  const [editablePost, setEditablePost] = useState('')
  const [hasDraft, setHasDraft] = useState(false)

  // UI state
  const [copyStatus, setCopyStatus] = useState(false)
  const [saveStatus, setSaveStatus] = useState(false)
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [searchQuery, setSearchQuery] = useState('')
  const [sampleMode, setSampleMode] = useState(false)

  // History
  const [history, setHistory] = useState<DraftItem[]>([])

  // LinkedIn posting state
  const [isPosting, setIsPosting] = useState(false)
  const [postStatus, setPostStatus] = useState<string | null>(null)
  const [postedToLinkedIn, setPostedToLinkedIn] = useState(false)

  // Schedule state
  const [scheduleData, setScheduleData] = useState<Schedule | null>(null)
  const [executionLogs, setExecutionLogs] = useState<ExecutionLog[]>([])
  const [scheduleLoading, setScheduleLoading] = useState(false)
  const [scheduleToggling, setScheduleToggling] = useState(false)
  const [triggerLoading, setTriggerLoading] = useState(false)
  const [triggerStatus, setTriggerStatus] = useState<string | null>(null)

  // Textarea auto-resize ref
  const topicRef = useRef<HTMLTextAreaElement>(null)

  // Load history from localStorage
  useEffect(() => {
    try {
      const stored = localStorage.getItem(HISTORY_KEY)
      if (stored) {
        const parsed = JSON.parse(stored)
        if (Array.isArray(parsed)) {
          setHistory(parsed)
        }
      }
    } catch {
      // ignore
    }
  }, [])

  // Load schedule data on mount
  useEffect(() => {
    loadScheduleData()
  }, [])

  const loadScheduleData = async () => {
    setScheduleLoading(true)
    try {
      const schedResult = await listSchedules({ agentId: AGENT_ID })
      if (schedResult.success && Array.isArray(schedResult.schedules) && schedResult.schedules.length > 0) {
        const found = schedResult.schedules.find((s) => s.id === SCHEDULE_ID)
        setScheduleData(found || schedResult.schedules[0])
      }
      const logsResult = await getScheduleLogs(SCHEDULE_ID, { limit: 5 })
      if (logsResult.success && Array.isArray(logsResult.executions)) {
        setExecutionLogs(logsResult.executions)
      }
    } catch {
      // ignore
    }
    setScheduleLoading(false)
  }

  const handleToggleSchedule = async () => {
    if (!scheduleData) return
    setScheduleToggling(true)
    try {
      if (scheduleData.is_active) {
        await pauseSchedule(SCHEDULE_ID)
      } else {
        await resumeSchedule(SCHEDULE_ID)
      }
      // Refresh schedule data after toggle
      const schedResult = await listSchedules({ agentId: AGENT_ID })
      if (schedResult.success && Array.isArray(schedResult.schedules) && schedResult.schedules.length > 0) {
        const found = schedResult.schedules.find((s) => s.id === SCHEDULE_ID)
        setScheduleData(found || schedResult.schedules[0])
      }
    } catch {
      // ignore
    }
    setScheduleToggling(false)
  }

  const handleTriggerNow = async () => {
    setTriggerLoading(true)
    try {
      await triggerScheduleNow(SCHEDULE_ID)
      setTriggerStatus('Triggered! The agent will post shortly.')
      setTimeout(() => setTriggerStatus(null), 5000)
    } catch {
      setTriggerStatus('Failed to trigger schedule.')
      setTimeout(() => setTriggerStatus(null), 3000)
    }
    setTriggerLoading(false)
  }

  // Save history to localStorage
  const saveHistory = useCallback((items: DraftItem[]) => {
    setHistory(items)
    try {
      localStorage.setItem(HISTORY_KEY, JSON.stringify(items))
    } catch {
      // ignore
    }
  }, [])

  // Handle sample mode toggle
  const handleSampleToggle = useCallback((enabled: boolean) => {
    setSampleMode(enabled)
    if (enabled) {
      setHistory((prev) => {
        const existingIds = new Set(prev.map((d) => d.id))
        const newSamples = SAMPLE_DRAFTS.filter((s) => !existingIds.has(s.id))
        return [...newSamples, ...prev]
      })
      setTopic('The future of remote work and hybrid teams')
      setAudience('Tech Leaders')
      setTone('Conversational')
      setPostLength('Medium')
      const sample = SAMPLE_DRAFTS[0]
      setDraftHook(sample.hook)
      setDraftBody(sample.body)
      setDraftCta(sample.cta)
      setDraftHashtags(sample.hashtags)
      setEditablePost(sample.fullPost)
      setHasDraft(true)
      setPostStatus(null)
      setPostedToLinkedIn(false)
    } else {
      setHistory((prev) => prev.filter((d) => !d.id.startsWith('sample-')))
      setTopic('')
      setAudience('')
      setDraftHook('')
      setDraftBody('')
      setDraftCta('')
      setDraftHashtags([])
      setEditablePost('')
      setHasDraft(false)
      setPostStatus(null)
      setPostedToLinkedIn(false)
    }
  }, [])

  // Auto-resize topic textarea
  useEffect(() => {
    if (topicRef.current) {
      topicRef.current.style.height = 'auto'
      topicRef.current.style.height = topicRef.current.scrollHeight + 'px'
    }
  }, [topic])

  // Build prompt
  const buildPrompt = useCallback(() => {
    const lengthDesc = postLength === 'Short' ? '100-150 words' : postLength === 'Long' ? '400-500 words' : '200-300 words'
    let prompt = `Write a LinkedIn thought leadership post about ${topic}.`
    prompt += ` Tone: ${tone}.`
    if (audience.trim()) {
      prompt += ` Target audience: ${audience}.`
    }
    prompt += ` Length: ${postLength} (${lengthDesc}).`
    return prompt
  }, [topic, tone, audience, postLength])

  // Parse agent response data
  const parseAgentResponse = useCallback((result: Record<string, unknown>) => {
    const data = (result as Record<string, Record<string, unknown>>)?.response?.result as Record<string, unknown> | undefined
    const hook = (data?.hook as string) ?? ''
    const body = (data?.body as string) ?? ''
    const cta = (data?.cta as string) ?? ''
    const hashtags = Array.isArray(data?.hashtags) ? (data.hashtags as string[]) : []
    const fullPost = (data?.full_post as string) ?? ''
    const posted = (data?.posted_to_linkedin as boolean) ?? false
    const pStatus = (data?.post_status as string) ?? ''
    return { hook, body, cta, hashtags, fullPost, posted, pStatus }
  }, [])

  // Generate draft (no posting)
  const handleGenerate = useCallback(async () => {
    if (!topic.trim()) {
      setError('Please enter a topic for your post.')
      return
    }

    setIsGenerating(true)
    setError(null)
    setActiveAgentId(AGENT_ID)
    setPostStatus(null)
    setPostedToLinkedIn(false)

    try {
      const prompt = buildPrompt()
      const result = await callAIAgent(prompt, AGENT_ID)

      if (result.success) {
        const parsed = parseAgentResponse(result as unknown as Record<string, unknown>)
        setDraftHook(parsed.hook)
        setDraftBody(parsed.body)
        setDraftCta(parsed.cta)
        setDraftHashtags(parsed.hashtags)
        setEditablePost(parsed.fullPost)
        setHasDraft(true)
        if (parsed.posted) {
          setPostedToLinkedIn(true)
          setPostStatus(parsed.pStatus || 'Posted to LinkedIn!')
        }
      } else {
        setError(result?.error ?? 'Failed to generate post. Please try again.')
      }
    } catch {
      setError('An unexpected error occurred. Please try again.')
    } finally {
      setIsGenerating(false)
      setActiveAgentId(null)
    }
  }, [topic, buildPrompt, parseAgentResponse])

  // Generate & Post to LinkedIn
  const handleGenerateAndPost = useCallback(async () => {
    if (!topic.trim()) {
      setError('Please enter a topic for your post.')
      return
    }

    setIsGenerating(true)
    setError(null)
    setActiveAgentId(AGENT_ID)
    setPostStatus(null)
    setPostedToLinkedIn(false)

    try {
      const lengthDesc = postLength === 'Short' ? '100-150 words' : postLength === 'Long' ? '400-500 words' : '200-300 words'
      let prompt = `Write a LinkedIn thought leadership post about ${topic}. Tone: ${tone}.`
      if (audience.trim()) {
        prompt += ` Target audience: ${audience}.`
      }
      prompt += ` Length: ${postLength} (${lengthDesc}). After generating the post, use the LINKEDIN_CREATE_USER_POST tool to publish it directly to LinkedIn.`

      const result = await callAIAgent(prompt, AGENT_ID)

      if (result.success) {
        const parsed = parseAgentResponse(result as unknown as Record<string, unknown>)
        setDraftHook(parsed.hook)
        setDraftBody(parsed.body)
        setDraftCta(parsed.cta)
        setDraftHashtags(parsed.hashtags)
        setEditablePost(parsed.fullPost)
        setHasDraft(true)
        setPostedToLinkedIn(parsed.posted)
        setPostStatus(parsed.posted ? (parsed.pStatus || 'Posted to LinkedIn!') : (parsed.pStatus || 'Post generated but LinkedIn posting may have failed.'))
      } else {
        setError(result?.error ?? 'Failed to generate and post. Please try again.')
      }
    } catch {
      setError('An unexpected error occurred. Please try again.')
    } finally {
      setIsGenerating(false)
      setActiveAgentId(null)
    }
  }, [topic, tone, audience, postLength, parseAgentResponse])

  // Post existing draft to LinkedIn
  const handlePostToLinkedIn = useCallback(async () => {
    if (!editablePost.trim()) return

    setIsPosting(true)
    setError(null)
    setActiveAgentId(AGENT_ID)
    setPostStatus(null)

    try {
      const postPrompt = `Post this content directly to LinkedIn using the LINKEDIN_CREATE_USER_POST tool. Here is the post:\n\n${editablePost}`
      const result = await callAIAgent(postPrompt, AGENT_ID)

      if (result.success) {
        const parsed = parseAgentResponse(result as unknown as Record<string, unknown>)
        setPostedToLinkedIn(parsed.posted)
        setPostStatus(parsed.posted ? (parsed.pStatus || 'Posted to LinkedIn!') : (parsed.pStatus || 'Failed to post to LinkedIn.'))
        // Update draft content if agent returned updated content
        if (parsed.fullPost) {
          setEditablePost(parsed.fullPost)
        }
        if (parsed.hook) setDraftHook(parsed.hook)
        if (parsed.body) setDraftBody(parsed.body)
        if (parsed.cta) setDraftCta(parsed.cta)
        if (parsed.hashtags.length > 0) setDraftHashtags(parsed.hashtags)
      } else {
        setPostStatus(result?.error ?? 'Failed to post to LinkedIn.')
        setPostedToLinkedIn(false)
      }
    } catch {
      setPostStatus('An unexpected error occurred while posting.')
      setPostedToLinkedIn(false)
    } finally {
      setIsPosting(false)
      setActiveAgentId(null)
    }
  }, [editablePost, parseAgentResponse])

  // Copy
  const handleCopy = useCallback(async () => {
    const success = await copyToClipboard(editablePost)
    if (success) {
      setCopyStatus(true)
      setTimeout(() => setCopyStatus(false), 2000)
    }
  }, [editablePost])

  // Save draft
  const handleSave = useCallback(() => {
    const draft: DraftItem = {
      id: generateId(),
      topic,
      tone,
      audience,
      length: postLength,
      hook: draftHook,
      body: draftBody,
      cta: draftCta,
      hashtags: draftHashtags,
      fullPost: editablePost,
      createdAt: new Date().toISOString(),
    }
    const updated = [draft, ...history]
    saveHistory(updated)
    setSaveStatus(true)
    setTimeout(() => setSaveStatus(false), 2000)
  }, [topic, tone, audience, postLength, draftHook, draftBody, draftCta, draftHashtags, editablePost, history, saveHistory])

  // Load from history
  const handleSelectDraft = useCallback((item: DraftItem) => {
    setTopic(item.topic)
    setTone(item.tone)
    setAudience(item.audience)
    setPostLength(item.length || 'Medium')
    setDraftHook(item.hook)
    setDraftBody(item.body)
    setDraftCta(item.cta)
    setDraftHashtags(Array.isArray(item.hashtags) ? item.hashtags : [])
    setEditablePost(item.fullPost)
    setHasDraft(true)
    setError(null)
    setPostStatus(null)
    setPostedToLinkedIn(false)
    setSidebarOpen(false)
  }, [])

  // Delete from history
  const handleDeleteDraft = useCallback((id: string) => {
    const updated = history.filter((d) => d.id !== id)
    saveHistory(updated)
  }, [history, saveHistory])

  return (
    <ErrorBoundary>
      <div className="min-h-screen bg-background text-foreground flex flex-col">
        {/* Header */}
        <header className="border-b border-border bg-card">
          <div className="flex items-center justify-between px-5 py-3">
            <div className="flex items-center gap-3">
              <button
                onClick={() => setSidebarOpen(!sidebarOpen)}
                className="lg:hidden p-1.5 hover:bg-secondary transition-colors"
                aria-label="Toggle sidebar"
              >
                <FiMenu className="h-5 w-5" />
              </button>
              <div className="flex items-center gap-2.5">
                <BiPen className="h-5 w-5 text-foreground" />
                <div>
                  <h1 className="text-lg font-bold font-serif text-foreground" style={{ letterSpacing: '-0.02em' }}>
                    LinkedIn Post Studio
                  </h1>
                  <p className="text-xs text-muted-foreground font-sans hidden sm:block">Thought Leadership Content Creator & Publisher</p>
                </div>
              </div>
            </div>
            <SampleToggle checked={sampleMode} onChange={handleSampleToggle} />
          </div>
        </header>

        {/* Body */}
        <div className="flex flex-1 overflow-hidden">
          {/* Sidebar */}
          <HistorySidebar
            history={history}
            searchQuery={searchQuery}
            setSearchQuery={setSearchQuery}
            onSelect={handleSelectDraft}
            onDelete={handleDeleteDraft}
            isOpen={sidebarOpen}
            onClose={() => setSidebarOpen(false)}
          />

          {/* Main content */}
          <main className="flex-1 overflow-y-auto">
            <div className="max-w-2xl mx-auto px-5 py-8 space-y-6">
              {/* Topic input */}
              <div>
                <label className="block text-xs font-medium font-sans uppercase tracking-wider text-muted-foreground mb-2">
                  Topic or Idea
                </label>
                <textarea
                  ref={topicRef}
                  value={topic}
                  onChange={(e) => setTopic(e.target.value)}
                  placeholder="What's your thought leadership topic or idea?"
                  className="w-full px-4 py-3 text-base font-serif bg-card border border-border text-foreground placeholder:text-muted-foreground resize-none outline-none focus:border-input transition-colors"
                  style={{ lineHeight: '1.7', letterSpacing: '-0.02em', minHeight: '80px' }}
                  rows={2}
                />
              </div>

              {/* Options row */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <ToneDropdown value={tone} onChange={setTone} />

                <div>
                  <label className="block text-xs font-medium tracking-tight text-muted-foreground mb-1 font-sans uppercase">
                    Target Audience
                  </label>
                  <input
                    type="text"
                    value={audience}
                    onChange={(e) => setAudience(e.target.value)}
                    placeholder="e.g., Tech Leaders, Startup Founders"
                    className="w-full px-3 py-2 text-sm font-sans bg-card border border-border text-foreground placeholder:text-muted-foreground outline-none focus:border-input transition-colors"
                  />
                </div>

                <LengthToggle value={postLength} onChange={setPostLength} />
              </div>

              {/* Generate buttons row */}
              <div className="flex flex-col sm:flex-row gap-3">
                <button
                  onClick={handleGenerate}
                  disabled={isGenerating || !topic.trim()}
                  className="inline-flex items-center justify-center gap-2.5 px-6 py-3 text-sm font-sans font-medium bg-primary text-primary-foreground hover:opacity-90 transition-opacity disabled:opacity-40 disabled:cursor-not-allowed"
                >
                  {isGenerating ? (
                    <>
                      <FiRefreshCw className="h-4 w-4 animate-spin" />
                      Generating...
                    </>
                  ) : (
                    <>
                      <HiOutlineSparkles className="h-4 w-4" />
                      Generate Draft
                    </>
                  )}
                </button>

                <button
                  onClick={handleGenerateAndPost}
                  disabled={isGenerating || !topic.trim()}
                  className="inline-flex items-center justify-center gap-2.5 px-6 py-3 text-sm font-sans font-medium text-white hover:opacity-90 transition-opacity disabled:opacity-40 disabled:cursor-not-allowed"
                  style={{ backgroundColor: 'hsl(210, 80%, 45%)' }}
                >
                  {isGenerating ? (
                    <>
                      <FiRefreshCw className="h-4 w-4 animate-spin" />
                      Generating & Posting...
                    </>
                  ) : (
                    <>
                      <FiSend className="h-4 w-4" />
                      Generate & Post to LinkedIn
                    </>
                  )}
                </button>
              </div>

              {/* Error message */}
              {error && (
                <div className="px-4 py-3 border border-border bg-card text-sm font-sans" style={{ borderLeftWidth: '3px', borderLeftColor: 'hsl(0, 80%, 45%)' }}>
                  <p className="text-foreground">{error}</p>
                </div>
              )}

              {/* Loading skeleton */}
              {isGenerating && <LoadingSkeleton />}

              {/* Draft preview */}
              {hasDraft && !isGenerating && (
                <DraftPreview
                  hook={draftHook}
                  body={draftBody}
                  cta={draftCta}
                  hashtags={draftHashtags}
                  editablePost={editablePost}
                  setEditablePost={setEditablePost}
                  onCopy={handleCopy}
                  onRegenerate={handleGenerate}
                  onSave={handleSave}
                  onPostToLinkedIn={handlePostToLinkedIn}
                  copyStatus={copyStatus}
                  saveStatus={saveStatus}
                  isGenerating={isGenerating}
                  isPosting={isPosting}
                  postStatus={postStatus}
                  postedToLinkedIn={postedToLinkedIn}
                />
              )}

              {/* Empty state */}
              {!hasDraft && !isGenerating && (
                <div className="border border-border bg-card px-6 py-12 text-center">
                  <BiPen className="h-10 w-10 text-muted-foreground/30 mx-auto mb-4" />
                  <h3 className="text-base font-serif font-semibold text-foreground mb-2" style={{ letterSpacing: '-0.02em' }}>
                    Craft Your Next Thought Leadership Post
                  </h3>
                  <p className="text-sm text-muted-foreground font-sans max-w-md mx-auto" style={{ lineHeight: '1.7' }}>
                    Enter a topic above, select your preferred tone and audience, then generate a polished LinkedIn post ready to share with your network -- or publish directly to LinkedIn.
                  </p>
                </div>
              )}

              {/* Schedule panel */}
              <SchedulePanel
                scheduleData={scheduleData}
                executionLogs={executionLogs}
                scheduleLoading={scheduleLoading}
                scheduleToggling={scheduleToggling}
                triggerLoading={triggerLoading}
                triggerStatus={triggerStatus}
                onToggle={handleToggleSchedule}
                onTriggerNow={handleTriggerNow}
                onRefresh={loadScheduleData}
              />

              {/* Agent status */}
              <AgentStatus activeAgentId={activeAgentId} />
            </div>
          </main>
        </div>
      </div>
    </ErrorBoundary>
  )
}
