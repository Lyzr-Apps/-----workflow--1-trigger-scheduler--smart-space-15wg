'use client'

import React, { useState, useEffect, useCallback, useRef } from 'react'
import { callAIAgent } from '@/lib/aiAgent'
import {
  listSchedules,
  getScheduleLogs,
  pauseSchedule,
  resumeSchedule,
  triggerScheduleNow,
  cronToHuman,
  type Schedule,
  type ExecutionLog,
} from '@/lib/scheduler'
import { FiActivity, FiClock, FiSettings, FiRefreshCw, FiSend, FiTrendingUp, FiExternalLink, FiChevronDown, FiChevronUp, FiPlay, FiPause, FiAlertCircle, FiCheck, FiX, FiFilter, FiZap, FiRadio, FiEye, FiSave, FiLock } from 'react-icons/fi'
import { HiOutlineNewspaper } from 'react-icons/hi'

// ---------------------------------------------------------------------------
// Constants
// ---------------------------------------------------------------------------

const PIPELINE_AGENT_ID = '69a1381900c1fa2770ac9e6b'
const HISTORY_AGENT_ID = '69a138198ac038fc1f813620'
const SCHEDULE_ID = '69a1382325d4d77f732ea9aa'

const CATEGORY_LABELS: Record<string, string> = {
  model_release: 'Model Release',
  research_breakthrough: 'Breakthrough',
  enterprise_ai: 'Enterprise AI',
  regulatory: 'Regulatory',
  open_source: 'Open Source',
}

const SAMPLE_PIPELINE_DATA = {
  pipeline_status: 'completed',
  execution_timestamp: '2026-02-27T14:00:00Z',
  research_summary: 'Scanned 47 sources across AI blogs, tech news, Reddit, and arxiv. Found 23 raw items, filtered to 18 unique entries after deduplication.',
  items_found: 23,
  items_analyzed: 18,
  top_5_digest: [
    {
      rank: 1,
      title: 'OpenAI Releases GPT-5 with Native Reasoning Chains',
      source: 'The Verge',
      url: 'https://theverge.com/2026/02/27/openai-gpt5',
      category: 'model_release',
      impact_score: 94,
      scoring_breakdown: { category_weight: 25, source_credibility: 24, recency: 22, impact_breadth: 23 },
      summary: {
        what_happened: 'OpenAI announced GPT-5 with built-in chain-of-thought reasoning, multi-modal capabilities, and 1M token context window.',
        why_it_matters: 'Represents a significant leap in reasoning capabilities, potentially changing how enterprises deploy AI for complex tasks.',
        who_it_impacts: 'Enterprise AI teams, developers building agents, and competing AI labs.',
      },
    },
    {
      rank: 2,
      title: 'EU AI Act Enforcement Begins: First Penalties Announced',
      source: 'Reuters',
      url: 'https://reuters.com/tech/eu-ai-act-enforcement',
      category: 'regulatory',
      impact_score: 88,
      scoring_breakdown: { category_weight: 22, source_credibility: 24, recency: 20, impact_breadth: 22 },
      summary: {
        what_happened: 'The European Commission issued its first enforcement actions under the AI Act, fining two companies for non-compliance with transparency requirements.',
        why_it_matters: 'Sets precedent for global AI regulation enforcement and signals serious consequences for non-compliance.',
        who_it_impacts: 'Any company deploying AI in EU markets, compliance teams, and legal departments.',
      },
    },
    {
      rank: 3,
      title: 'DeepMind Achieves Breakthrough in Protein-Drug Interaction Prediction',
      source: 'Nature',
      url: 'https://nature.com/articles/deepmind-drug-prediction',
      category: 'research_breakthrough',
      impact_score: 85,
      scoring_breakdown: { category_weight: 22, source_credibility: 23, recency: 18, impact_breadth: 22 },
      summary: {
        what_happened: 'DeepMind published a new model that predicts protein-drug interactions with 97% accuracy, dramatically accelerating drug discovery timelines.',
        why_it_matters: 'Could reduce drug development costs by billions and accelerate treatments for rare diseases.',
        who_it_impacts: 'Pharmaceutical companies, biotech startups, and patients waiting for new treatments.',
      },
    },
    {
      rank: 4,
      title: 'Meta Open Sources Llama 4 with MoE Architecture',
      source: 'TechCrunch',
      url: 'https://techcrunch.com/2026/02/27/meta-llama-4',
      category: 'open_source',
      impact_score: 79,
      scoring_breakdown: { category_weight: 20, source_credibility: 21, recency: 20, impact_breadth: 18 },
      summary: {
        what_happened: 'Meta released Llama 4, featuring a Mixture of Experts architecture with 405B total parameters but only 52B active per inference.',
        why_it_matters: 'Makes frontier-level AI accessible to smaller companies and researchers without massive compute budgets.',
        who_it_impacts: 'Open source AI community, startups, and academic researchers.',
      },
    },
    {
      rank: 5,
      title: 'Microsoft Azure AI Introduces Real-Time Agent Orchestration',
      source: 'Microsoft Blog',
      url: 'https://azure.microsoft.com/blog/agent-orchestration',
      category: 'enterprise_ai',
      impact_score: 72,
      scoring_breakdown: { category_weight: 18, source_credibility: 20, recency: 18, impact_breadth: 16 },
      summary: {
        what_happened: 'Azure AI launched a new agent orchestration service enabling enterprises to deploy multi-agent systems with built-in monitoring and guardrails.',
        why_it_matters: 'Lowers the barrier for enterprises to adopt agentic AI workflows in production environments.',
        who_it_impacts: 'Enterprise developers, CTOs evaluating AI infrastructure, and Azure customers.',
      },
    },
  ],
  formatted_telegram_message: 'AI Pulse Hourly Digest - Feb 27, 2026\n\n1. OpenAI Releases GPT-5 [94/100]\n2. EU AI Act Enforcement [88/100]\n3. DeepMind Drug Discovery [85/100]\n4. Meta Open Sources Llama 4 [79/100]\n5. Azure Agent Orchestration [72/100]',
  duplicates_removed: 5,
  pipeline_duration_note: 'Pipeline completed in 42 seconds',
}

const SAMPLE_HISTORY_DATA = {
  query_type: 'full_history',
  deliveries: [
    {
      delivery_timestamp: '2026-02-27T13:00:00Z',
      items: [
        { title: 'Google Gemini 2.5 Pro Tops Coding Benchmarks', category: 'model_release', impact_score: 91, summary_what: 'Google released Gemini 2.5 Pro achieving SOTA on HumanEval and SWE-bench.', summary_why: 'Signals competitive pressure in coding AI capabilities.', summary_who: 'Software developers and AI coding tool providers.', source: 'Google Blog', url: 'https://blog.google/gemini-2-5' },
        { title: 'Anthropic Constitutional AI v3 Framework', category: 'research_breakthrough', impact_score: 82, summary_what: 'Anthropic published updated Constitutional AI framework with improved safety guarantees.', summary_why: 'Advances the field of AI safety with practical techniques.', summary_who: 'AI safety researchers and AI companies deploying consumer-facing products.', source: 'Anthropic Blog', url: 'https://anthropic.com/constitutional-ai-v3' },
      ],
    },
    {
      delivery_timestamp: '2026-02-27T12:00:00Z',
      items: [
        { title: 'NVIDIA Blackwell Ultra GPUs Ship to Cloud Providers', category: 'enterprise_ai', impact_score: 78, summary_what: 'NVIDIA began shipping Blackwell Ultra B300 GPUs to major cloud providers.', summary_why: 'Expands available compute for AI training and inference at scale.', summary_who: 'Cloud providers, AI startups, and enterprise AI teams.', source: 'Reuters', url: 'https://reuters.com/nvidia-blackwell' },
      ],
    },
  ],
  total_deliveries_found: 2,
  response_message: 'Found 2 recent deliveries with 3 total items.',
}

// ---------------------------------------------------------------------------
// Interfaces
// ---------------------------------------------------------------------------

interface PipelineDigestItem {
  rank?: number
  title?: string
  source?: string
  url?: string
  category?: string
  impact_score?: number
  scoring_breakdown?: {
    category_weight?: number
    source_credibility?: number
    recency?: number
    impact_breadth?: number
  }
  summary?: {
    what_happened?: string
    why_it_matters?: string
    who_it_impacts?: string
  }
}

interface PipelineResponse {
  pipeline_status?: string
  execution_timestamp?: string
  research_summary?: string
  items_found?: number
  items_analyzed?: number
  top_5_digest?: PipelineDigestItem[]
  formatted_telegram_message?: string
  duplicates_removed?: number
  pipeline_duration_note?: string
}

interface HistoryItem {
  title?: string
  category?: string
  impact_score?: number
  summary_what?: string
  summary_why?: string
  summary_who?: string
  source?: string
  url?: string
}

interface HistoryDelivery {
  delivery_timestamp?: string
  items?: HistoryItem[]
}

interface HistoryResponse {
  query_type?: string
  deliveries?: HistoryDelivery[]
  total_deliveries_found?: number
  response_message?: string
}

// ---------------------------------------------------------------------------
// ErrorBoundary
// ---------------------------------------------------------------------------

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
              className="px-4 py-2 bg-primary text-primary-foreground rounded-md text-sm"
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

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function parseAgentResult(raw: unknown): Record<string, unknown> {
  if (!raw) return {}
  if (typeof raw === 'string') {
    try {
      return JSON.parse(raw)
    } catch {
      return { text: raw }
    }
  }
  if (typeof raw === 'object') return raw as Record<string, unknown>
  return {}
}

function categoryLabel(cat?: string): string {
  if (!cat) return 'General'
  return CATEGORY_LABELS[cat] ?? cat.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase())
}

function formatTimestamp(ts?: string | null): string {
  if (!ts) return '--'
  try {
    const d = new Date(ts)
    if (isNaN(d.getTime())) return ts
    return d.toLocaleString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      hour12: true,
    })
  } catch {
    return ts
  }
}

function renderMarkdown(text: string) {
  if (!text) return null
  return (
    <div className="space-y-2">
      {text.split('\n').map((line, i) => {
        if (line.startsWith('### '))
          return (
            <h4 key={i} className="font-semibold text-sm mt-3 mb-1">
              {line.slice(4)}
            </h4>
          )
        if (line.startsWith('## '))
          return (
            <h3 key={i} className="font-semibold text-base mt-3 mb-1">
              {line.slice(3)}
            </h3>
          )
        if (line.startsWith('# '))
          return (
            <h2 key={i} className="font-bold text-lg mt-4 mb-2">
              {line.slice(2)}
            </h2>
          )
        if (line.startsWith('- ') || line.startsWith('* '))
          return (
            <li key={i} className="ml-4 list-disc text-sm">
              {formatInline(line.slice(2))}
            </li>
          )
        if (/^\d+\.\s/.test(line))
          return (
            <li key={i} className="ml-4 list-decimal text-sm">
              {formatInline(line.replace(/^\d+\.\s/, ''))}
            </li>
          )
        if (!line.trim()) return <div key={i} className="h-1" />
        return (
          <p key={i} className="text-sm">
            {formatInline(line)}
          </p>
        )
      })}
    </div>
  )
}

function formatInline(text: string) {
  const parts = text.split(/\*\*(.*?)\*\*/g)
  if (parts.length === 1) return text
  return parts.map((part, i) =>
    i % 2 === 1 ? (
      <strong key={i} className="font-semibold">
        {part}
      </strong>
    ) : (
      part
    )
  )
}

// ---------------------------------------------------------------------------
// Sub-components
// ---------------------------------------------------------------------------

function ScoreBadge({ score }: { score?: number }) {
  const val = score ?? 0
  const isHigh = val >= 70
  return (
    <div className={`w-12 h-12 rounded-full flex items-center justify-center text-sm font-mono font-bold flex-shrink-0 ${isHigh ? 'bg-[hsl(36,60%,31%)] text-[hsl(35,20%,95%)]' : 'bg-muted text-muted-foreground'}`}>
      {val}
    </div>
  )
}

function CategoryPill({ category }: { category?: string }) {
  return (
    <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-sans bg-secondary text-secondary-foreground tracking-wide">
      {categoryLabel(category)}
    </span>
  )
}

function ScoringBar({ label, value }: { label: string; value?: number }) {
  const v = value ?? 0
  const maxVal = 25
  const pct = maxVal > 0 ? Math.min((v / maxVal) * 100, 100) : 0
  return (
    <div className="space-y-1">
      <div className="flex justify-between text-xs">
        <span className="text-muted-foreground font-sans">{label}</span>
        <span className="font-mono text-foreground">{v}/{maxVal}</span>
      </div>
      <div className="h-1.5 bg-muted rounded-full overflow-hidden">
        <div className="h-full bg-[hsl(36,60%,31%)] rounded-full transition-all duration-500" style={{ width: `${pct}%` }} />
      </div>
    </div>
  )
}

function NewsCard({ item }: { item: PipelineDigestItem }) {
  const [expanded, setExpanded] = useState(false)
  const [showScoring, setShowScoring] = useState(false)

  return (
    <div className="bg-card border border-border rounded-lg p-5 shadow-md hover:shadow-lg transition-shadow duration-300">
      <div className="flex items-start gap-4">
        <ScoreBadge score={item?.impact_score} />
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap mb-1">
            <CategoryPill category={item?.category} />
            <span className="text-xs font-mono text-muted-foreground">{item?.source ?? 'Unknown'}</span>
          </div>
          <h3 className="font-serif font-semibold text-base text-foreground leading-snug mb-2 tracking-[0.01em]">
            {item?.title ?? 'Untitled'}
          </h3>
          <div className="flex items-center gap-3">
            <button
              onClick={() => setExpanded(!expanded)}
              className="flex items-center gap-1 text-xs text-[hsl(36,60%,31%)] hover:text-[hsl(36,60%,41%)] transition-colors font-sans"
            >
              {expanded ? <FiChevronUp className="w-3.5 h-3.5" /> : <FiChevronDown className="w-3.5 h-3.5" />}
              {expanded ? 'Hide Summary' : 'View Summary'}
            </button>
            <button
              onClick={() => setShowScoring(!showScoring)}
              className="flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground transition-colors font-sans"
            >
              <FiTrendingUp className="w-3.5 h-3.5" />
              Scoring
            </button>
            {item?.url && (
              <a
                href={item.url}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground transition-colors font-sans ml-auto"
              >
                <FiExternalLink className="w-3.5 h-3.5" />
                Source
              </a>
            )}
          </div>
        </div>
      </div>

      {expanded && (
        <div className="mt-4 ml-16 space-y-2.5 border-l-2 border-[hsl(36,60%,31%)] pl-4">
          <div>
            <span className="text-xs font-mono text-[hsl(36,60%,31%)] uppercase tracking-wider">What happened</span>
            <p className="text-sm text-foreground mt-0.5 leading-relaxed font-sans">{item?.summary?.what_happened ?? '--'}</p>
          </div>
          <div>
            <span className="text-xs font-mono text-[hsl(36,60%,31%)] uppercase tracking-wider">Why it matters</span>
            <p className="text-sm text-foreground mt-0.5 leading-relaxed font-sans">{item?.summary?.why_it_matters ?? '--'}</p>
          </div>
          <div>
            <span className="text-xs font-mono text-[hsl(36,60%,31%)] uppercase tracking-wider">Who it impacts</span>
            <p className="text-sm text-foreground mt-0.5 leading-relaxed font-sans">{item?.summary?.who_it_impacts ?? '--'}</p>
          </div>
        </div>
      )}

      {showScoring && (
        <div className="mt-4 ml-16 p-3 bg-muted/50 rounded-md space-y-2">
          <ScoringBar label="Category Weight" value={item?.scoring_breakdown?.category_weight} />
          <ScoringBar label="Source Credibility" value={item?.scoring_breakdown?.source_credibility} />
          <ScoringBar label="Recency" value={item?.scoring_breakdown?.recency} />
          <ScoringBar label="Impact Breadth" value={item?.scoring_breakdown?.impact_breadth} />
        </div>
      )}
    </div>
  )
}

function HistoryNewsCard({ item }: { item: HistoryItem }) {
  const [expanded, setExpanded] = useState(false)

  return (
    <div className="bg-card border border-border rounded-lg p-4">
      <div className="flex items-start gap-3">
        <ScoreBadge score={item?.impact_score} />
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 mb-1">
            <CategoryPill category={item?.category} />
            <span className="text-xs font-mono text-muted-foreground">{item?.source ?? ''}</span>
          </div>
          <h4 className="font-serif font-semibold text-sm text-foreground leading-snug">{item?.title ?? 'Untitled'}</h4>
          <div className="flex items-center gap-2 mt-2">
            <button
              onClick={() => setExpanded(!expanded)}
              className="flex items-center gap-1 text-xs text-[hsl(36,60%,31%)] hover:text-[hsl(36,60%,41%)] transition-colors font-sans"
            >
              {expanded ? <FiChevronUp className="w-3 h-3" /> : <FiChevronDown className="w-3 h-3" />}
              Details
            </button>
            {item?.url && (
              <a href={item.url} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground transition-colors ml-auto">
                <FiExternalLink className="w-3 h-3" />
              </a>
            )}
          </div>
        </div>
      </div>
      {expanded && (
        <div className="mt-3 ml-[3.75rem] space-y-2 border-l-2 border-[hsl(36,60%,31%)] pl-3">
          <div>
            <span className="text-xs font-mono text-[hsl(36,60%,31%)] uppercase tracking-wider">What</span>
            <p className="text-sm text-foreground mt-0.5 font-sans">{item?.summary_what ?? '--'}</p>
          </div>
          <div>
            <span className="text-xs font-mono text-[hsl(36,60%,31%)] uppercase tracking-wider">Why</span>
            <p className="text-sm text-foreground mt-0.5 font-sans">{item?.summary_why ?? '--'}</p>
          </div>
          <div>
            <span className="text-xs font-mono text-[hsl(36,60%,31%)] uppercase tracking-wider">Who</span>
            <p className="text-sm text-foreground mt-0.5 font-sans">{item?.summary_who ?? '--'}</p>
          </div>
        </div>
      )}
    </div>
  )
}

function DeliveryBlock({ delivery }: { delivery: HistoryDelivery }) {
  const [expanded, setExpanded] = useState(true)
  const items = Array.isArray(delivery?.items) ? delivery.items : []

  return (
    <div className="space-y-3">
      <button
        onClick={() => setExpanded(!expanded)}
        className="flex items-center gap-2 w-full text-left"
      >
        {expanded ? <FiChevronUp className="w-4 h-4 text-[hsl(36,60%,31%)]" /> : <FiChevronDown className="w-4 h-4 text-[hsl(36,60%,31%)]" />}
        <span className="font-mono text-sm text-foreground">{formatTimestamp(delivery?.delivery_timestamp)}</span>
        <span className="text-xs font-sans text-muted-foreground">({items.length} item{items.length !== 1 ? 's' : ''})</span>
      </button>
      {expanded && (
        <div className="space-y-3 ml-6">
          {items.map((item, iIdx) => (
            <HistoryNewsCard key={`hist-item-${iIdx}`} item={item} />
          ))}
        </div>
      )}
    </div>
  )
}

function SkeletonCard() {
  return (
    <div className="bg-card border border-border rounded-lg p-5 animate-pulse">
      <div className="flex items-start gap-4">
        <div className="w-12 h-12 rounded-full bg-muted" />
        <div className="flex-1 space-y-3">
          <div className="flex gap-2">
            <div className="h-5 w-20 bg-muted rounded-full" />
            <div className="h-5 w-16 bg-muted rounded" />
          </div>
          <div className="h-5 w-3/4 bg-muted rounded" />
          <div className="h-4 w-1/3 bg-muted rounded" />
        </div>
      </div>
    </div>
  )
}

function StatusDot({ active }: { active: boolean }) {
  return (
    <span className={`inline-block w-2.5 h-2.5 rounded-full ${active ? 'bg-green-500' : 'bg-[hsl(36,60%,31%)]'}`} />
  )
}

// ---------------------------------------------------------------------------
// Main Page
// ---------------------------------------------------------------------------

export default function Page() {
  // Navigation
  const [view, setView] = useState<'dashboard' | 'history' | 'settings'>('dashboard')

  // Data states
  const [pipelineData, setPipelineData] = useState<PipelineResponse | null>(null)
  const [historyData, setHistoryData] = useState<HistoryResponse | null>(null)
  const [schedules, setSchedules] = useState<Schedule[]>([])
  const [executionLogs, setExecutionLogs] = useState<ExecutionLog[]>([])

  // UI states
  const [loading, setLoading] = useState(false)
  const [historyLoading, setHistoryLoading] = useState(false)
  const [scheduleLoading, setScheduleLoading] = useState(false)
  const [triggerStatus, setTriggerStatus] = useState<string | null>(null)
  const [scheduleError, setScheduleError] = useState<string | null>(null)
  const [historyError, setHistoryError] = useState<string | null>(null)
  const [pipelineError, setPipelineError] = useState<string | null>(null)
  const [activeAgentId, setActiveAgentId] = useState<string | null>(null)
  const [sampleMode, setSampleMode] = useState(false)

  // History filters
  const [filterCategories, setFilterCategories] = useState<string[]>([])
  const [filterMinScore, setFilterMinScore] = useState(0)

  // Settings
  const [telegramToken, setTelegramToken] = useState('')
  const [telegramChatId, setTelegramChatId] = useState('')
  const [settingsSaved, setSettingsSaved] = useState(false)

  // Countdown
  const [countdown, setCountdown] = useState('')
  const countdownRef = useRef<ReturnType<typeof setInterval> | null>(null)

  // Current schedule
  const currentSchedule = schedules.find((s) => s.id === SCHEDULE_ID) ?? (schedules.length > 0 ? schedules[0] : null)

  // ---------------------------------------------------------------------------
  // Load schedule data on mount
  // ---------------------------------------------------------------------------
  const loadSchedules = useCallback(async () => {
    setScheduleLoading(true)
    setScheduleError(null)
    try {
      const result = await listSchedules()
      if (result.success) {
        setSchedules(result.schedules)
      } else {
        setScheduleError(result.error ?? 'Failed to load schedules')
      }
    } catch {
      setScheduleError('Failed to load schedules')
    }
    setScheduleLoading(false)
  }, [])

  const loadLogs = useCallback(async () => {
    try {
      const result = await getScheduleLogs(SCHEDULE_ID, { limit: 10 })
      if (result.success) {
        setExecutionLogs(result.executions)
      }
    } catch {
      // silent fail for logs
    }
  }, [])

  useEffect(() => {
    loadSchedules()
    loadLogs()
  }, [loadSchedules, loadLogs])

  // Load saved settings from localStorage
  useEffect(() => {
    try {
      const savedToken = localStorage.getItem('aipulse_telegram_token')
      const savedChatId = localStorage.getItem('aipulse_telegram_chatid')
      if (savedToken) setTelegramToken(savedToken)
      if (savedChatId) setTelegramChatId(savedChatId)

      const savedPipeline = localStorage.getItem('aipulse_last_pipeline')
      if (savedPipeline) {
        try {
          setPipelineData(JSON.parse(savedPipeline))
        } catch {
          // ignore parse error
        }
      }
    } catch {
      // localStorage unavailable
    }
  }, [])

  // ---------------------------------------------------------------------------
  // Countdown timer
  // ---------------------------------------------------------------------------
  useEffect(() => {
    if (countdownRef.current) clearInterval(countdownRef.current)

    const nextRun = currentSchedule?.next_run_time
    if (!nextRun || currentSchedule?.is_active === false) {
      setCountdown(currentSchedule?.is_active === false ? 'Paused' : '--:--:--')
      return
    }

    const tick = () => {
      const now = Date.now()
      const target = new Date(nextRun).getTime()
      const diff = target - now
      if (diff <= 0) {
        setCountdown('Running...')
        return
      }
      const h = Math.floor(diff / 3600000)
      const m = Math.floor((diff % 3600000) / 60000)
      const s = Math.floor((diff % 60000) / 1000)
      setCountdown(`${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`)
    }

    tick()
    countdownRef.current = setInterval(tick, 1000)
    return () => {
      if (countdownRef.current) clearInterval(countdownRef.current)
    }
  }, [currentSchedule?.next_run_time, currentSchedule?.is_active])

  // ---------------------------------------------------------------------------
  // Handlers
  // ---------------------------------------------------------------------------

  const handleTriggerPipeline = async () => {
    setTriggerStatus('Triggering pipeline...')
    setPipelineError(null)
    try {
      const result = await triggerScheduleNow(SCHEDULE_ID)
      if (result.success) {
        setTriggerStatus('Pipeline triggered successfully. Results will appear shortly.')
        await loadLogs()
      } else {
        setTriggerStatus(null)
        setPipelineError(result.error ?? 'Failed to trigger pipeline')
      }
    } catch {
      setTriggerStatus(null)
      setPipelineError('Network error triggering pipeline')
    }
    setTimeout(() => setTriggerStatus(null), 5000)
  }

  const handleRunPipelineAgent = async () => {
    setLoading(true)
    setPipelineError(null)
    setActiveAgentId(PIPELINE_AGENT_ID)
    try {
      const result = await callAIAgent('Run the AI news pipeline now. Fetch latest news, analyze, score, and deliver the top 5 digest.', PIPELINE_AGENT_ID)
      if (result.success) {
        const parsed = parseAgentResult(result?.response?.result)
        setPipelineData(parsed as unknown as PipelineResponse)
        try {
          localStorage.setItem('aipulse_last_pipeline', JSON.stringify(parsed))
        } catch {
          // ignore storage error
        }
      } else {
        setPipelineError(result?.error ?? 'Pipeline agent call failed')
      }
    } catch {
      setPipelineError('Network error calling pipeline agent')
    }
    setActiveAgentId(null)
    setLoading(false)
  }

  const handleFetchHistory = async () => {
    setHistoryLoading(true)
    setHistoryError(null)
    setActiveAgentId(HISTORY_AGENT_ID)
    try {
      const result = await callAIAgent('Show me all past AI Pulse deliveries with scoring breakdowns and filtering decisions', HISTORY_AGENT_ID)
      if (result.success) {
        const parsed = parseAgentResult(result?.response?.result)
        setHistoryData(parsed as unknown as HistoryResponse)
      } else {
        setHistoryError(result?.error ?? 'History agent call failed')
      }
    } catch {
      setHistoryError('Network error fetching history')
    }
    setActiveAgentId(null)
    setHistoryLoading(false)
  }

  const handleToggleSchedule = async () => {
    if (!currentSchedule) return
    setScheduleLoading(true)
    setScheduleError(null)
    try {
      if (currentSchedule.is_active) {
        const r = await pauseSchedule(currentSchedule.id)
        if (!r.success) setScheduleError(r.error ?? 'Failed to pause')
      } else {
        const r = await resumeSchedule(currentSchedule.id)
        if (!r.success) setScheduleError(r.error ?? 'Failed to resume')
      }
      await loadSchedules()
    } catch {
      setScheduleError('Network error toggling schedule')
    }
    setScheduleLoading(false)
  }

  const handleSaveSettings = () => {
    try {
      localStorage.setItem('aipulse_telegram_token', telegramToken)
      localStorage.setItem('aipulse_telegram_chatid', telegramChatId)
      setSettingsSaved(true)
      setTimeout(() => setSettingsSaved(false), 3000)
    } catch {
      // ignore
    }
  }

  // ---------------------------------------------------------------------------
  // Derived data
  // ---------------------------------------------------------------------------

  const displayData: PipelineResponse | null = sampleMode ? SAMPLE_PIPELINE_DATA : pipelineData
  const displayHistory: HistoryResponse | null = sampleMode ? SAMPLE_HISTORY_DATA : historyData
  const digestItems: PipelineDigestItem[] = Array.isArray(displayData?.top_5_digest) ? displayData.top_5_digest : []

  const filteredDeliveries = (() => {
    const deliveries = Array.isArray(displayHistory?.deliveries) ? displayHistory.deliveries : []
    return deliveries
      .map((d) => {
        const items = Array.isArray(d?.items) ? d.items : []
        const filtered = items.filter((item) => {
          if (filterCategories.length > 0 && !filterCategories.includes(item?.category ?? '')) return false
          if ((item?.impact_score ?? 0) < filterMinScore) return false
          return true
        })
        return { ...d, items: filtered }
      })
      .filter((d) => (d?.items?.length ?? 0) > 0)
  })()

  // ---------------------------------------------------------------------------
  // Render
  // ---------------------------------------------------------------------------

  return (
    <ErrorBoundary>
      <div className="min-h-screen bg-background text-foreground flex" style={{ letterSpacing: '0.01em', lineHeight: '1.65' }}>
        {/* Sidebar */}
        <aside className="w-64 min-h-screen bg-[hsl(20,28%,6%)] border-r border-[hsl(20,18%,12%)] flex flex-col flex-shrink-0">
          <div className="px-5 py-6 border-b border-[hsl(20,18%,12%)]">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-lg bg-[hsl(36,60%,31%)] flex items-center justify-center">
                <FiRadio className="w-5 h-5 text-[hsl(35,20%,95%)]" />
              </div>
              <div>
                <h1 className="font-serif font-semibold text-lg text-[hsl(35,20%,90%)] tracking-wide">AI Pulse</h1>
                <p className="text-xs font-mono text-[hsl(35,15%,55%)]">News Monitor</p>
              </div>
            </div>
          </div>

          <nav className="flex-1 px-3 py-4 space-y-1">
            {([
              { key: 'dashboard' as const, icon: FiActivity, label: 'Dashboard' },
              { key: 'history' as const, icon: HiOutlineNewspaper, label: 'History' },
              { key: 'settings' as const, icon: FiSettings, label: 'Settings' },
            ]).map((navItem) => {
              const isActive = view === navItem.key
              return (
                <button
                  key={navItem.key}
                  onClick={() => setView(navItem.key)}
                  className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-md text-sm font-sans transition-colors ${isActive ? 'bg-[hsl(20,18%,12%)] text-[hsl(36,60%,31%)]' : 'text-[hsl(35,20%,90%)] hover:bg-[hsl(20,18%,12%)] hover:text-[hsl(35,20%,90%)]'}`}
                >
                  <navItem.icon className="w-4 h-4" />
                  {navItem.label}
                </button>
              )
            })}
          </nav>

          <div className="px-5 py-4 border-t border-[hsl(20,18%,12%)]">
            <div className="flex items-center gap-2 text-xs">
              <StatusDot active={currentSchedule?.is_active ?? false} />
              <span className="font-mono text-[hsl(35,15%,55%)]">
                {currentSchedule?.is_active ? 'Schedule Active' : 'Schedule Paused'}
              </span>
            </div>
            <div className="flex items-center gap-2 mt-3">
              <button
                onClick={() => setSampleMode(!sampleMode)}
                className={`relative w-9 h-5 rounded-full transition-colors flex-shrink-0 ${sampleMode ? 'bg-[hsl(36,60%,31%)]' : 'bg-muted'}`}
              >
                <span className={`absolute top-0.5 left-0.5 w-4 h-4 bg-white rounded-full transition-transform ${sampleMode ? 'translate-x-4' : ''}`} />
              </button>
              <span className="text-xs font-sans text-[hsl(35,15%,55%)]">Sample Data</span>
            </div>
          </div>
        </aside>

        {/* Main content area */}
        <div className="flex-1 flex flex-col min-h-screen overflow-hidden">
          {/* Top header bar */}
          <header className="h-14 border-b border-border flex items-center justify-between px-6 bg-card flex-shrink-0">
            <div className="flex items-center gap-4">
              <h2 className="font-serif font-semibold text-base text-foreground capitalize">{view}</h2>
              {activeAgentId && (
                <span className="flex items-center gap-1.5 text-xs text-[hsl(36,60%,31%)] font-mono">
                  <FiZap className="w-3.5 h-3.5 animate-pulse" />
                  Agent active
                </span>
              )}
            </div>
            <div className="flex items-center gap-5 text-xs font-mono text-muted-foreground">
              <div className="flex items-center gap-1.5">
                <FiClock className="w-3.5 h-3.5" />
                <span>Last: {formatTimestamp(currentSchedule?.last_run_at ?? displayData?.execution_timestamp)}</span>
              </div>
              <div className="flex items-center gap-1.5">
                <FiRefreshCw className="w-3.5 h-3.5" />
                <span>Next: {countdown}</span>
              </div>
            </div>
          </header>

          {/* Scrollable content */}
          <main className="flex-1 overflow-y-auto p-6">
            {/* =================== DASHBOARD =================== */}
            {view === 'dashboard' && (
              <div className="max-w-4xl mx-auto space-y-6">
                {/* Status cards */}
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                  <div className="bg-card border border-border rounded-lg p-4">
                    <p className="text-xs font-mono text-muted-foreground uppercase tracking-wider mb-1">Status</p>
                    <div className="flex items-center gap-2">
                      {displayData?.pipeline_status === 'completed' ? (
                        <FiCheck className="w-4 h-4 text-green-500" />
                      ) : (
                        <FiAlertCircle className="w-4 h-4 text-muted-foreground" />
                      )}
                      <span className="text-sm font-sans capitalize">{displayData?.pipeline_status ?? 'No data'}</span>
                    </div>
                  </div>
                  <div className="bg-card border border-border rounded-lg p-4">
                    <p className="text-xs font-mono text-muted-foreground uppercase tracking-wider mb-1">Items Found</p>
                    <p className="text-xl font-mono font-semibold">{displayData?.items_found ?? '--'}</p>
                  </div>
                  <div className="bg-card border border-border rounded-lg p-4">
                    <p className="text-xs font-mono text-muted-foreground uppercase tracking-wider mb-1">Analyzed</p>
                    <p className="text-xl font-mono font-semibold">{displayData?.items_analyzed ?? '--'}</p>
                  </div>
                  <div className="bg-card border border-border rounded-lg p-4">
                    <p className="text-xs font-mono text-muted-foreground uppercase tracking-wider mb-1">Dupes Removed</p>
                    <p className="text-xl font-mono font-semibold">{displayData?.duplicates_removed ?? '--'}</p>
                  </div>
                </div>

                {/* Action buttons */}
                <div className="flex flex-wrap items-center gap-3">
                  <button
                    onClick={handleTriggerPipeline}
                    disabled={loading}
                    className="inline-flex items-center gap-2 px-4 py-2.5 bg-[hsl(36,60%,31%)] text-[hsl(35,20%,95%)] rounded-md text-sm font-sans font-medium hover:bg-[hsl(36,60%,38%)] transition-colors disabled:opacity-50"
                  >
                    <FiPlay className="w-4 h-4" />
                    Trigger Scheduled Run
                  </button>
                  <button
                    onClick={handleRunPipelineAgent}
                    disabled={loading}
                    className="inline-flex items-center gap-2 px-4 py-2.5 bg-secondary text-secondary-foreground rounded-md text-sm font-sans font-medium hover:bg-muted transition-colors disabled:opacity-50"
                  >
                    {loading ? (
                      <FiRefreshCw className="w-4 h-4 animate-spin" />
                    ) : (
                      <FiZap className="w-4 h-4" />
                    )}
                    {loading ? 'Running Pipeline...' : 'Run Pipeline Agent'}
                  </button>
                </div>

                {/* Status messages */}
                {triggerStatus && (
                  <div className="flex items-center gap-2 text-sm text-green-400 bg-green-900/20 border border-green-900/30 rounded-md px-4 py-2.5">
                    <FiCheck className="w-4 h-4 flex-shrink-0" />
                    {triggerStatus}
                  </div>
                )}
                {pipelineError && (
                  <div className="flex items-center gap-2 text-sm text-red-400 bg-red-900/20 border border-red-900/30 rounded-md px-4 py-2.5">
                    <FiAlertCircle className="w-4 h-4 flex-shrink-0" />
                    {pipelineError}
                    <button onClick={() => setPipelineError(null)} className="ml-auto text-red-400 hover:text-red-300">
                      <FiX className="w-4 h-4" />
                    </button>
                  </div>
                )}

                {/* Research summary */}
                {displayData?.research_summary && (
                  <div className="bg-card border border-border rounded-lg p-4">
                    <h3 className="font-serif font-semibold text-sm text-foreground mb-2">Research Summary</h3>
                    <div className="text-sm text-muted-foreground font-sans">{renderMarkdown(displayData.research_summary)}</div>
                    {displayData?.pipeline_duration_note && (
                      <p className="text-xs font-mono text-muted-foreground mt-2">{displayData.pipeline_duration_note}</p>
                    )}
                  </div>
                )}

                {/* News Cards */}
                {loading ? (
                  <div className="space-y-4">
                    <SkeletonCard />
                    <SkeletonCard />
                    <SkeletonCard />
                  </div>
                ) : digestItems.length > 0 ? (
                  <div className="space-y-4">
                    <h3 className="font-serif font-semibold text-sm text-muted-foreground uppercase tracking-wider">Top 5 Digest</h3>
                    {digestItems.map((item, idx) => (
                      <NewsCard key={`digest-${item?.rank ?? idx}-${idx}`} item={item} />
                    ))}
                  </div>
                ) : !sampleMode ? (
                  <div className="bg-card border border-border rounded-lg p-12 text-center">
                    <FiRadio className="w-10 h-10 text-muted-foreground mx-auto mb-4" />
                    <h3 className="font-serif font-semibold text-base text-foreground mb-2">Waiting for first run</h3>
                    <p className="text-sm text-muted-foreground font-sans max-w-md mx-auto">
                      No pipeline data yet. Activate the schedule or trigger a manual run to see the latest AI news digest.
                    </p>
                    {countdown !== 'Paused' && countdown !== '--:--:--' && (
                      <p className="text-xs font-mono text-[hsl(36,60%,31%)] mt-3">Next scheduled run in {countdown}</p>
                    )}
                  </div>
                ) : null}

                {/* Telegram Message Preview */}
                {displayData?.formatted_telegram_message && (
                  <div className="bg-card border border-border rounded-lg p-4">
                    <div className="flex items-center gap-2 mb-3">
                      <FiSend className="w-4 h-4 text-[hsl(36,60%,31%)]" />
                      <h3 className="font-serif font-semibold text-sm text-foreground">Telegram Delivery Preview</h3>
                    </div>
                    <div className="bg-muted/50 rounded-md p-4 text-sm font-mono text-muted-foreground whitespace-pre-wrap">
                      {displayData.formatted_telegram_message}
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* =================== HISTORY =================== */}
            {view === 'history' && (
              <div className="max-w-4xl mx-auto space-y-6">
                {/* Filter bar */}
                <div className="bg-card border border-border rounded-lg p-4">
                  <div className="flex items-center gap-2 mb-3">
                    <FiFilter className="w-4 h-4 text-[hsl(36,60%,31%)]" />
                    <h3 className="font-serif font-semibold text-sm text-foreground">Filters</h3>
                  </div>
                  <div className="flex flex-wrap items-end gap-4">
                    <div className="space-y-1.5">
                      <label className="text-xs font-mono text-muted-foreground uppercase tracking-wider">Categories</label>
                      <div className="flex flex-wrap gap-1.5">
                        {Object.entries(CATEGORY_LABELS).map(([key, label]) => {
                          const selected = filterCategories.includes(key)
                          return (
                            <button
                              key={key}
                              onClick={() =>
                                setFilterCategories((prev) =>
                                  selected ? prev.filter((c) => c !== key) : [...prev, key]
                                )
                              }
                              className={`px-2.5 py-1 rounded-full text-xs font-sans transition-colors ${selected ? 'bg-[hsl(36,60%,31%)] text-[hsl(35,20%,95%)]' : 'bg-secondary text-secondary-foreground hover:bg-muted'}`}
                            >
                              {label}
                            </button>
                          )
                        })}
                      </div>
                    </div>
                    <div className="space-y-1.5">
                      <label className="text-xs font-mono text-muted-foreground uppercase tracking-wider">
                        Min Score: {filterMinScore}
                      </label>
                      <input
                        type="range"
                        min={0}
                        max={100}
                        value={filterMinScore}
                        onChange={(e) => setFilterMinScore(Number(e.target.value))}
                        className="w-40 h-1.5 accent-[hsl(36,60%,31%)]"
                      />
                    </div>
                  </div>
                </div>

                {/* Refresh button */}
                <button
                  onClick={handleFetchHistory}
                  disabled={historyLoading}
                  className="inline-flex items-center gap-2 px-4 py-2.5 bg-[hsl(36,60%,31%)] text-[hsl(35,20%,95%)] rounded-md text-sm font-sans font-medium hover:bg-[hsl(36,60%,38%)] transition-colors disabled:opacity-50"
                >
                  {historyLoading ? (
                    <FiRefreshCw className="w-4 h-4 animate-spin" />
                  ) : (
                    <HiOutlineNewspaper className="w-4 h-4" />
                  )}
                  {historyLoading ? 'Fetching History...' : 'Refresh History'}
                </button>

                {historyError && (
                  <div className="flex items-center gap-2 text-sm text-red-400 bg-red-900/20 border border-red-900/30 rounded-md px-4 py-2.5">
                    <FiAlertCircle className="w-4 h-4 flex-shrink-0" />
                    {historyError}
                    <button onClick={() => setHistoryError(null)} className="ml-auto text-red-400 hover:text-red-300">
                      <FiX className="w-4 h-4" />
                    </button>
                  </div>
                )}

                {displayHistory?.response_message && (
                  <p className="text-sm text-muted-foreground font-sans">{displayHistory.response_message}</p>
                )}

                {historyLoading ? (
                  <div className="space-y-4">
                    <SkeletonCard />
                    <SkeletonCard />
                  </div>
                ) : filteredDeliveries.length > 0 ? (
                  <div className="space-y-6">
                    {filteredDeliveries.map((delivery, dIdx) => (
                      <DeliveryBlock key={`delivery-${dIdx}`} delivery={delivery} />
                    ))}
                  </div>
                ) : !sampleMode && !historyData ? (
                  <div className="bg-card border border-border rounded-lg p-12 text-center">
                    <HiOutlineNewspaper className="w-10 h-10 text-muted-foreground mx-auto mb-4" />
                    <h3 className="font-serif font-semibold text-base text-foreground mb-2">No history yet</h3>
                    <p className="text-sm text-muted-foreground font-sans max-w-md mx-auto">
                      Click &quot;Refresh History&quot; to load past AI Pulse deliveries from the History Dashboard Agent.
                    </p>
                  </div>
                ) : filteredDeliveries.length === 0 ? (
                  <div className="bg-card border border-border rounded-lg p-8 text-center">
                    <FiFilter className="w-8 h-8 text-muted-foreground mx-auto mb-3" />
                    <p className="text-sm text-muted-foreground font-sans">No deliveries match current filters.</p>
                  </div>
                ) : null}
              </div>
            )}

            {/* =================== SETTINGS =================== */}
            {view === 'settings' && (
              <div className="max-w-2xl mx-auto space-y-6">
                {/* Schedule Management */}
                <div className="bg-card border border-border rounded-lg p-5">
                  <div className="flex items-center gap-2 mb-4">
                    <FiClock className="w-4 h-4 text-[hsl(36,60%,31%)]" />
                    <h3 className="font-serif font-semibold text-base text-foreground">Schedule Management</h3>
                  </div>

                  <div className="space-y-4">
                    {/* Status + toggle */}
                    <div className="flex items-center justify-between p-3 bg-muted/50 rounded-md">
                      <div className="flex items-center gap-3">
                        <StatusDot active={currentSchedule?.is_active ?? false} />
                        <div>
                          <p className="text-sm font-sans font-medium">{currentSchedule?.is_active ? 'Active' : 'Paused'}</p>
                          <p className="text-xs font-mono text-muted-foreground">
                            {currentSchedule?.cron_expression ? cronToHuman(currentSchedule.cron_expression) : 'Every hour at :00'}
                          </p>
                        </div>
                      </div>
                      <button
                        onClick={handleToggleSchedule}
                        disabled={scheduleLoading}
                        className={`inline-flex items-center gap-2 px-4 py-2 rounded-md text-sm font-sans font-medium transition-colors disabled:opacity-50 ${currentSchedule?.is_active ? 'bg-secondary text-secondary-foreground hover:bg-muted' : 'bg-[hsl(36,60%,31%)] text-[hsl(35,20%,95%)] hover:bg-[hsl(36,60%,38%)]'}`}
                      >
                        {scheduleLoading ? (
                          <FiRefreshCw className="w-4 h-4 animate-spin" />
                        ) : currentSchedule?.is_active ? (
                          <FiPause className="w-4 h-4" />
                        ) : (
                          <FiPlay className="w-4 h-4" />
                        )}
                        {currentSchedule?.is_active ? 'Pause Schedule' : 'Activate Schedule'}
                      </button>
                    </div>

                    {scheduleError && (
                      <div className="flex items-center gap-2 text-sm text-red-400 bg-red-900/20 border border-red-900/30 rounded-md px-3 py-2">
                        <FiAlertCircle className="w-4 h-4 flex-shrink-0" />
                        {scheduleError}
                      </div>
                    )}

                    {/* Info grid */}
                    <div className="grid grid-cols-2 gap-3">
                      <div className="p-3 bg-muted/30 rounded-md">
                        <p className="text-xs font-mono text-muted-foreground uppercase tracking-wider mb-0.5">Timezone</p>
                        <p className="text-sm font-mono">{currentSchedule?.timezone ?? 'UTC'}</p>
                      </div>
                      <div className="p-3 bg-muted/30 rounded-md">
                        <p className="text-xs font-mono text-muted-foreground uppercase tracking-wider mb-0.5">Next Run</p>
                        <p className="text-sm font-mono">{currentSchedule?.is_active ? formatTimestamp(currentSchedule?.next_run_time) : 'Paused'}</p>
                      </div>
                      <div className="p-3 bg-muted/30 rounded-md">
                        <p className="text-xs font-mono text-muted-foreground uppercase tracking-wider mb-0.5">Last Run</p>
                        <p className="text-sm font-mono">{formatTimestamp(currentSchedule?.last_run_at)}</p>
                      </div>
                      <div className="p-3 bg-muted/30 rounded-md">
                        <p className="text-xs font-mono text-muted-foreground uppercase tracking-wider mb-0.5">Last Result</p>
                        <div className="flex items-center gap-1.5 text-sm">
                          {currentSchedule?.last_run_success === true ? (
                            <>
                              <FiCheck className="w-3.5 h-3.5 text-green-500" />
                              <span className="font-mono">Success</span>
                            </>
                          ) : currentSchedule?.last_run_success === false ? (
                            <>
                              <FiX className="w-3.5 h-3.5 text-red-400" />
                              <span className="font-mono">Failed</span>
                            </>
                          ) : (
                            <span className="font-mono text-muted-foreground">--</span>
                          )}
                        </div>
                      </div>
                    </div>

                    {/* Trigger now */}
                    <button
                      onClick={handleTriggerPipeline}
                      className="inline-flex items-center gap-2 px-4 py-2 bg-secondary text-secondary-foreground rounded-md text-sm font-sans font-medium hover:bg-muted transition-colors"
                    >
                      <FiZap className="w-4 h-4" />
                      Trigger Now
                    </button>

                    {/* Run History */}
                    <div className="border-t border-border pt-4">
                      <div className="flex items-center justify-between mb-3">
                        <h4 className="font-serif font-semibold text-sm text-foreground">Run History</h4>
                        <button
                          onClick={loadLogs}
                          className="text-xs text-[hsl(36,60%,31%)] hover:text-[hsl(36,60%,41%)] font-sans flex items-center gap-1"
                        >
                          <FiRefreshCw className="w-3 h-3" /> Refresh
                        </button>
                      </div>
                      {Array.isArray(executionLogs) && executionLogs.length > 0 ? (
                        <div className="space-y-2 max-h-60 overflow-y-auto">
                          {executionLogs.map((log, idx) => (
                            <div key={log?.id ?? `log-${idx}`} className="flex items-center gap-3 p-2.5 bg-muted/30 rounded-md text-xs">
                              {log?.success ? (
                                <FiCheck className="w-3.5 h-3.5 text-green-500 flex-shrink-0" />
                              ) : (
                                <FiX className="w-3.5 h-3.5 text-red-400 flex-shrink-0" />
                              )}
                              <span className="font-mono text-muted-foreground">{formatTimestamp(log?.executed_at)}</span>
                              <span className="font-mono text-muted-foreground ml-auto">Attempt {log?.attempt ?? '?'}/{log?.max_attempts ?? '?'}</span>
                            </div>
                          ))}
                        </div>
                      ) : (
                        <p className="text-xs text-muted-foreground font-sans">No execution logs available.</p>
                      )}
                    </div>
                  </div>
                </div>

                {/* Telegram Config */}
                <div className="bg-card border border-border rounded-lg p-5">
                  <div className="flex items-center gap-2 mb-4">
                    <FiSend className="w-4 h-4 text-[hsl(36,60%,31%)]" />
                    <h3 className="font-serif font-semibold text-base text-foreground">Telegram Configuration</h3>
                  </div>
                  <div className="space-y-4">
                    <div>
                      <label className="text-xs font-mono text-muted-foreground uppercase tracking-wider mb-1.5 block">Bot Token</label>
                      <div className="relative">
                        <input
                          type="password"
                          value={telegramToken}
                          onChange={(e) => setTelegramToken(e.target.value)}
                          placeholder="Enter your Telegram Bot token"
                          className="w-full bg-input border border-border rounded-md px-3 py-2 text-sm font-mono text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-[hsl(36,60%,31%)]"
                        />
                        <FiLock className="absolute right-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-muted-foreground" />
                      </div>
                    </div>
                    <div>
                      <label className="text-xs font-mono text-muted-foreground uppercase tracking-wider mb-1.5 block">Chat ID</label>
                      <input
                        type="text"
                        value={telegramChatId}
                        onChange={(e) => setTelegramChatId(e.target.value)}
                        placeholder="Enter your Telegram Chat ID"
                        className="w-full bg-input border border-border rounded-md px-3 py-2 text-sm font-mono text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-[hsl(36,60%,31%)]"
                      />
                    </div>
                    <button className="inline-flex items-center gap-2 px-3 py-2 bg-secondary text-secondary-foreground rounded-md text-sm font-sans hover:bg-muted transition-colors">
                      <FiEye className="w-4 h-4" />
                      Test Connection
                    </button>
                  </div>
                </div>

                {/* Scoring Weights */}
                <div className="bg-card border border-border rounded-lg p-5">
                  <div className="flex items-center gap-2 mb-4">
                    <FiTrendingUp className="w-4 h-4 text-[hsl(36,60%,31%)]" />
                    <h3 className="font-serif font-semibold text-base text-foreground">Scoring Categories</h3>
                  </div>
                  <p className="text-xs text-muted-foreground font-sans mb-4">Each news item is scored across four dimensions, weighted up to 25 points each, totaling a maximum of 100.</p>
                  <div className="space-y-3">
                    {[
                      { label: 'Category Weight', desc: 'Relevance of the news category' },
                      { label: 'Source Credibility', desc: 'Trustworthiness of the publication' },
                      { label: 'Recency', desc: 'How recent the news is' },
                      { label: 'Impact Breadth', desc: 'How many people/industries affected' },
                    ].map((w) => (
                      <div key={w.label} className="flex items-center justify-between p-3 bg-muted/30 rounded-md">
                        <div>
                          <p className="text-sm font-sans font-medium">{w.label}</p>
                          <p className="text-xs text-muted-foreground font-sans">{w.desc}</p>
                        </div>
                        <span className="text-sm font-mono text-[hsl(36,60%,31%)]">0-25 pts</span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Save button */}
                <div className="flex items-center gap-3">
                  <button
                    onClick={handleSaveSettings}
                    className="inline-flex items-center gap-2 px-5 py-2.5 bg-[hsl(36,60%,31%)] text-[hsl(35,20%,95%)] rounded-md text-sm font-sans font-medium hover:bg-[hsl(36,60%,38%)] transition-colors"
                  >
                    <FiSave className="w-4 h-4" />
                    Save Settings
                  </button>
                  {settingsSaved && (
                    <span className="text-sm text-green-400 font-sans flex items-center gap-1">
                      <FiCheck className="w-3.5 h-3.5" />
                      Settings saved
                    </span>
                  )}
                </div>
              </div>
            )}
          </main>

          {/* Agent info footer */}
          <footer className="border-t border-border bg-card px-6 py-3 flex-shrink-0">
            <div className="flex items-center justify-between text-xs">
              <div className="flex items-center gap-4">
                <div className="flex items-center gap-1.5">
                  <span className={`w-2 h-2 rounded-full ${activeAgentId === PIPELINE_AGENT_ID ? 'bg-[hsl(36,60%,31%)] animate-pulse' : 'bg-muted'}`} />
                  <span className="font-mono text-muted-foreground">Pipeline Coordinator</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <span className={`w-2 h-2 rounded-full ${activeAgentId === HISTORY_AGENT_ID ? 'bg-[hsl(36,60%,31%)] animate-pulse' : 'bg-muted'}`} />
                  <span className="font-mono text-muted-foreground">History Dashboard</span>
                </div>
              </div>
              <span className="font-mono text-muted-foreground">3 sub-agents: Research, Analyst, Telegram</span>
            </div>
          </footer>
        </div>
      </div>
    </ErrorBoundary>
  )
}
