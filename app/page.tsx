'use client'

import React, { useState, useEffect, useCallback, useRef } from 'react'
import { callAIAgent } from '@/lib/aiAgent'
import { copyToClipboard } from '@/lib/clipboard'
import { FiCopy, FiCheck, FiRefreshCw, FiSave, FiSearch, FiTrash2, FiChevronDown, FiClock, FiHash, FiAlignLeft, FiMenu, FiX } from 'react-icons/fi'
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
  copyStatus,
  saveStatus,
  isGenerating,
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
  copyStatus: boolean
  saveStatus: boolean
  isGenerating: boolean
}) {
  const charCount = editablePost.length

  return (
    <div className="border border-border bg-card">
      {/* Preview header */}
      <div className="px-6 py-4 border-b border-border flex items-center justify-between">
        <h3 className="text-sm font-semibold font-sans uppercase tracking-tight text-foreground">Draft Preview</h3>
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

// ─── Inline Component: AgentStatus ─────────────────────────────────────────────

function AgentStatus({ activeAgentId }: { activeAgentId: string | null }) {
  const isActive = activeAgentId === AGENT_ID
  return (
    <div className="border border-border bg-card px-5 py-4">
      <p className="text-[10px] font-sans uppercase tracking-wider text-muted-foreground mb-2">Agent Status</p>
      <div className="flex items-center gap-3">
        <div className={`h-2 w-2 flex-shrink-0 ${isActive ? 'bg-green-500 animate-pulse' : 'bg-muted-foreground/30'}`} style={{ borderRadius: '9999px' }} />
        <div className="min-w-0">
          <p className="text-sm font-sans font-medium text-foreground truncate" style={{ letterSpacing: '-0.02em' }}>
            LinkedIn Post Writer Agent
          </p>
          <p className="text-xs text-muted-foreground font-sans">
            {isActive ? 'Processing request...' : 'Ready'}
          </p>
        </div>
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

  // Generate draft
  const handleGenerate = useCallback(async () => {
    if (!topic.trim()) {
      setError('Please enter a topic for your post.')
      return
    }

    setIsGenerating(true)
    setError(null)
    setActiveAgentId(AGENT_ID)

    try {
      const prompt = buildPrompt()
      const result = await callAIAgent(prompt, AGENT_ID)

      if (result.success) {
        const data = result?.response?.result
        const hook = data?.hook ?? ''
        const body = data?.body ?? ''
        const cta = data?.cta ?? ''
        const hashtags = Array.isArray(data?.hashtags) ? data.hashtags : []
        const fullPost = data?.full_post ?? ''

        setDraftHook(hook)
        setDraftBody(body)
        setDraftCta(cta)
        setDraftHashtags(hashtags)
        setEditablePost(fullPost)
        setHasDraft(true)
      } else {
        setError(result?.error ?? result?.response?.message ?? 'Failed to generate post. Please try again.')
      }
    } catch {
      setError('An unexpected error occurred. Please try again.')
    } finally {
      setIsGenerating(false)
      setActiveAgentId(null)
    }
  }, [topic, buildPrompt])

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
                  <p className="text-xs text-muted-foreground font-sans hidden sm:block">Thought Leadership Content Creator</p>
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

              {/* Generate button */}
              <button
                onClick={handleGenerate}
                disabled={isGenerating || !topic.trim()}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2.5 px-6 py-3 text-sm font-sans font-medium bg-primary text-primary-foreground hover:opacity-90 transition-opacity disabled:opacity-40 disabled:cursor-not-allowed"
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
                  copyStatus={copyStatus}
                  saveStatus={saveStatus}
                  isGenerating={isGenerating}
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
                    Enter a topic above, select your preferred tone and audience, then generate a polished LinkedIn post ready to share with your network.
                  </p>
                </div>
              )}

              {/* Agent status */}
              <AgentStatus activeAgentId={activeAgentId} />
            </div>
          </main>
        </div>
      </div>
    </ErrorBoundary>
  )
}
