'use client'

import { useCallback, useEffect, useRef, useState, type FormEvent, type KeyboardEvent, type ReactNode } from 'react'

export interface AssistantFetcherParams {
  url: string
  method?: string
  body?: BodyInit | Record<string, unknown> | null
}

export interface AssistantLabels {
  defaultTitle: string
  defaultExcelTitle: string
  defaultChartTitle: string
  newSession: string
  scopeAll: string
  scopeMine: string
  emptyHistory: string
  confirmDelete: string
  deleteTitle: string
  cancelDelete: string
  deleteSession: string
  sessionHistory: string
  closeHistory: string
  back: string
  assignToUser: string
  assignPlaceholder: string
  statusChecking: string
  statusActive: string
  statusInactive: string
  bannerDisabled: string
  bannerInputDisabled: string
  loadingSession: string
  emptyMessages: string
  resend: string
  retry: string
  preparingExcel: string
  downloadExcelPrefix: string
  downloadExcelSuffix: string
  promptPlaceholder: string
  send: string
  emptyReply: string
  loadSessionError: string
  requestFailedError: string
  networkError: string
  loadingStep1: string
  loadingStep2: string
  loadingStep3: string
  loadingStep4: string
  elapsedSuffix: string
  queueBusyBanner: string
  queueBusyWaiting: string
}

const DEFAULT_ASSISTANT_LABELS: AssistantLabels = {
  defaultTitle: 'Asisten',
  defaultExcelTitle: 'Data Asisten',
  defaultChartTitle: 'Grafik',
  newSession: 'Sesi Baru',
  scopeAll: 'Semua',
  scopeMine: 'Milik Saya',
  emptyHistory: 'Belum ada riwayat.',
  confirmDelete: 'Konfirmasi hapus',
  deleteTitle: 'Hapus',
  cancelDelete: 'Batal hapus',
  deleteSession: 'Hapus sesi',
  sessionHistory: 'Riwayat Sesi',
  closeHistory: 'Tutup riwayat',
  back: 'Kembali',
  assignToUser: 'Assign sesi ke user',
  assignPlaceholder: 'Assign ke User...',
  statusChecking: 'Memeriksa...',
  statusActive: 'Aktif',
  statusInactive: 'Nonaktif',
  bannerDisabled: 'Fitur chat sedang tidak aktif.',
  bannerInputDisabled: 'Untuk mengaktifkan fitur chat, silakan hubungi developer.',
  loadingSession: 'Memuat sesi...',
  emptyMessages: 'Belum ada pesan.',
  resend: 'Kirim ulang',
  retry: 'Coba lagi',
  preparingExcel: 'Menyiapkan...',
  downloadExcelPrefix: 'Download Excel',
  downloadExcelSuffix: 'baris',
  promptPlaceholder: 'Tulis pertanyaan...',
  send: 'Kirim',
  emptyReply: '(Respons kosong)',
  loadSessionError: 'Gagal memuat riwayat sesi.',
  requestFailedError: 'Permintaan gagal diproses.',
  networkError: 'Gagal menghubungi server.',
  loadingStep1: 'Memahami pertanyaan...',
  loadingStep2: 'Mencari data di database...',
  loadingStep3: 'Mengolah & menggabungkan data...',
  loadingStep4: 'Menyusun jawaban...',
  elapsedSuffix: 'dtk',
  queueBusyBanner: 'Ada pertanyaan lain sedang diproses. Pertanyaan Anda akan menunggu giliran.',
  queueBusyWaiting: 'Menunggu giliran (pertanyaan lain sedang diproses)...',
}

const ASSISTANT_ERROR_MAP: Record<string, string> = {
  'Assistant access is restricted.': 'Akses Asisten terbatas.',
  'Assistant access is limited to allowed roles.': 'Akses Asisten terbatas untuk peran yang diizinkan.',
  'Failed to load user list.': 'Gagal memuat daftar user.',
  'Session not found.': 'Sesi tidak ditemukan.',
  'Invalid session ID.': 'ID sesi tidak valid.',
  'Invalid target user.': 'User tujuan tidak valid.',
  'Failed to reassign session owner.': 'Gagal memindahkan pemilik sesi.',
  'Failed to load session history.': 'Gagal memuat riwayat sesi.',
  'Chat input is disabled. Please contact the developer.': 'Untuk mengaktifkan fitur chat, silakan hubungi developer.',
  'Session storage is unavailable.': 'Penyimpanan sesi belum tersedia.',
  'Failed to create session.': 'Gagal membuat sesi baru.',
  'Failed to load session.': 'Gagal memuat sesi.',
  'Failed to load session messages.': 'Gagal memuat pesan sesi.',
  'Failed to delete session.': 'Gagal menghapus sesi.',
  'Invalid Excel data format.': 'Format data Excel tidak valid.',
  'Column count must be between 1 and 30.': 'Jumlah kolom harus antara 1 dan 30.',
  'Row count exceeds the maximum limit of 2000.': 'Jumlah baris melebihi batas maksimal 2000.',
  'Failed to generate Excel file.': 'Gagal membuat file Excel.',
  'Assistant chat is disabled.': 'Fitur chat sedang tidak aktif.',
  'Invalid request format.': 'Format permintaan tidak valid.',
  'Prompt cannot be empty.': 'Pertanyaan tidak boleh kosong.',
  'Prompt exceeds the maximum length of 2000 characters.': 'Pertanyaan melebihi batas maksimal 2000 karakter.',
  'Too many requests. Please wait a moment before sending again.': 'Terlalu banyak permintaan. Tunggu sebentar sebelum mengirim lagi.',
  'Daily assistant quota exceeded. Please try again tomorrow.': 'Kuota harian Asisten sudah habis. Coba lagi besok.',
  'Failed to prepare request.': 'Gagal menyiapkan permintaan.',
  'Failed to contact chat bridge.': 'Gagal menghubungi layanan chat.',
  'Assistant service is slow or unresponsive.': 'Layanan chat sedang lambat atau tidak merespons.',
  'Failed to read bridge response.': 'Gagal membaca respons dari layanan chat.',
  'Invalid bridge response.': 'Respons layanan chat tidak valid.',
  'Another question is currently processing. Please try again shortly.': 'Sedang memproses pertanyaan lain. Silakan coba sebentar lagi.',
  'Request timed out.': 'Permintaan melebihi batas waktu.',
  'Assistant service encountered an error.': 'Terjadi kendala pada layanan chat.',
}

function translateAssistantError(raw: string | undefined, fallback: string): string {
  if (!raw) return fallback
  const trimmed = raw.trim()
  if (ASSISTANT_ERROR_MAP[trimmed]) return ASSISTANT_ERROR_MAP[trimmed]
  if (trimmed.startsWith('Assistant access is limited to')) {
    return ASSISTANT_ERROR_MAP['Assistant access is limited to allowed roles.']
  }
  return trimmed
}

export type AssistantChartType = 'bar' | 'line' | 'pie' | 'donut'

export interface AssistantChartSeries {
  name: string
  values: number[]
}

export interface AssistantChartData {
  type: AssistantChartType
  title: string
  unit?: string
  labels: string[]
  series: AssistantChartSeries[]
}

export interface AssistantViewProps {
  fetchWithAuth: (params: AssistantFetcherParams) => Promise<Response>
  isSuperuser: boolean
  hasAccess: boolean
  accessLoading: boolean
  accessDenied?: ReactNode
  onBack?: () => void
  fallbackBackPath?: string
  defaultTitle?: string
  labels?: Partial<AssistantLabels>
  renderChart?: (data: AssistantChartData) => ReactNode
}

interface ChatMessage {
  id: string
  role: 'user' | 'assistant' | 'error'
  text: string
  durationMs?: number
  createdAt?: string
}

interface ChatSession {
  id: number
  user_id?: number
  title: string
  user_code?: string
  updated_at: string
}

interface StatusResponse {
  enabled: boolean
  unlimited?: boolean
  daily_quota?: number
  used_today?: number
  input_disabled?: boolean
  busy?: boolean
  queue_len?: number
  queue_cap?: number
}

interface SessionsResponse {
  sessions: ChatSession[]
  is_superuser?: boolean
}

interface SessionDetailResponse {
  session: ChatSession
  messages: Array<{
    id: number
    role: 'user' | 'assistant'
    content: string
    duration_ms?: number
    created_at?: string
  }>
}

interface AssignableUser {
  id: number
  code: string
  first_name: string
  last_name: string
  role?: string
}

interface AssignableUsersResponse {
  users: AssignableUser[]
}

interface ExcelPayload {
  title: string
  columns: string[]
  rows: unknown[][]
}

const EXCEL_BLOCK_RE = /```excel-data\s*([\s\S]*?)```/i
const CHART_BLOCK_RE = /```chart-data\s*([\s\S]*?)```/i
const MERMAID_BLOCK_RE = /```mermaid\s*([\s\S]*?)```/i

function parseMermaidXYChart(block: string, defaultTitle: string): AssistantChartData | null {
  if (!/^\s*xychart-beta\b/m.test(block)) return null
  const titleMatch = block.match(/^\s*title\s+"([^"]+)"/m)
  const xAxisMatch = block.match(/^\s*x-axis\s+\[([^\]]+)\]/m)
  if (!xAxisMatch) return null
  const labels = xAxisMatch[1]
    .split(',')
    .map((s) => s.trim().replace(/^["']|["']$/g, ''))
    .filter(Boolean)
  if (labels.length === 0) return null

  const yAxisMatch = block.match(/^\s*y-axis\s+"([^"]+)"/m)
  const barMatches = [...block.matchAll(/^\s*(bar|line)\s+\[([^\]]+)\]/gm)]
  if (barMatches.length === 0) return null

  const series: AssistantChartSeries[] = barMatches
    .map((m, idx) => {
      const vals = m[2]
        .split(',')
        .map((v) => Number(v.trim()))
        .filter((n) => Number.isFinite(n))
      return { name: idx === 0 ? yAxisMatch?.[1] || defaultTitle : `Series ${idx + 1}`, values: vals }
    })
    .filter((s) => s.values.length > 0)
  if (series.length === 0) return null

  const chartType: AssistantChartType = barMatches[0][1] === 'line' ? 'line' : 'bar'
  return {
    type: chartType,
    title: titleMatch?.[1]?.trim() || defaultTitle,
    unit: yAxisMatch?.[1]?.trim() || undefined,
    labels,
    series,
  }
}

function extractChartPayload(raw: string, defaultTitle: string): { cleanText: string; chart: AssistantChartData | null } {
  const jsonMatch = raw.match(CHART_BLOCK_RE)
  if (jsonMatch) {
    const cleanText = raw.replace(jsonMatch[0], '').trim()
    try {
      const parsed = JSON.parse(jsonMatch[1].trim()) as Partial<AssistantChartData>
      const validTypes: AssistantChartType[] = ['bar', 'line', 'pie', 'donut']
      const chartType: AssistantChartType = validTypes.includes(parsed.type as AssistantChartType)
        ? (parsed.type as AssistantChartType)
        : 'bar'
      if (Array.isArray(parsed.labels) && parsed.labels.length > 0 && Array.isArray(parsed.series) && parsed.series.length > 0) {
        const series = parsed.series
          .filter((s): s is AssistantChartSeries => Boolean(s && Array.isArray(s.values)))
          .slice(0, 5)
          .map((s, idx) => ({
            name: typeof s.name === 'string' && s.name.trim() ? s.name.trim() : `Series ${idx + 1}`,
            values: s.values.map((v) => Number(v)).map((n) => (Number.isFinite(n) ? n : 0)),
          }))
        if (series.length > 0) {
          return {
            cleanText,
            chart: {
              type: chartType,
              title: typeof parsed.title === 'string' && parsed.title.trim() ? parsed.title.trim() : defaultTitle,
              unit: typeof parsed.unit === 'string' && parsed.unit.trim() ? parsed.unit.trim() : undefined,
              labels: parsed.labels.slice(0, 50).map((l) => String(l)),
              series,
            },
          }
        }
      }
    } catch {
      // Keep prose intact on malformed JSON blocks.
    }
    return { cleanText, chart: null }
  }

  const mermaidMatch = raw.match(MERMAID_BLOCK_RE)
  if (mermaidMatch) {
    const chart = parseMermaidXYChart(mermaidMatch[1], defaultTitle)
    if (chart) {
      return { cleanText: raw.replace(mermaidMatch[0], '').trim(), chart }
    }
  }

  return { cleanText: raw, chart: null }
}

function FallbackAssistantChart({ data }: { data: AssistantChartData }) {
  const firstSeries = data.series[0]?.values ?? []
  const maxVal = Math.max(1, ...firstSeries)
  const barWidth = Math.max(18, Math.floor(420 / Math.max(1, data.labels.length)))
  const chartW = Math.max(280, data.labels.length * barWidth + 40)
  return (
    <div className="mt-2 overflow-x-auto rounded-xl border border-gray-200 bg-white p-3 dark:border-gray-700 dark:bg-gray-900">
      <div className="mb-2 text-xs font-semibold text-gray-800 dark:text-gray-100">{data.title}</div>
      <svg viewBox={`0 0 ${chartW} 160`} className="h-40 w-full min-w-[260px]">
        {data.labels.map((label, idx) => {
          const val = firstSeries[idx] ?? 0
          const h = Math.max(2, Math.round((val / maxVal) * 100))
          const x = 20 + idx * barWidth
          return (
            <g key={`${label}-${idx}`}>
              <rect x={x + 4} y={115 - h} width={Math.max(8, barWidth - 8)} height={h} rx="3" fill="#4f46e5">
                <title>{`${label}: ${val}${data.unit ? ` ${data.unit}` : ''}`}</title>
              </rect>
              <text x={x + barWidth / 2} y={132} textAnchor="middle" fontSize="8" fill="currentColor" className="text-gray-500">
                {label.length > 8 ? `${label.slice(0, 8)}…` : label}
              </text>
            </g>
          )
        })}
      </svg>
    </div>
  )
}

function extractExcelPayload(raw: string, defaultTitle: string): { cleanText: string; excel: ExcelPayload | null } {
  const match = raw.match(EXCEL_BLOCK_RE)
  if (!match) return { cleanText: raw, excel: null }
  const cleanText = raw.replace(match[0], '').trim()
  try {
    const parsed = JSON.parse(match[1].trim()) as Partial<ExcelPayload>
    if (Array.isArray(parsed.columns) && parsed.columns.length > 0 && Array.isArray(parsed.rows)) {
      return {
        cleanText,
        excel: {
          title: typeof parsed.title === 'string' && parsed.title.trim() ? parsed.title.trim() : defaultTitle,
          columns: parsed.columns.map((c) => String(c)),
          rows: parsed.rows,
        },
      }
    }
  } catch {
    // Keep prose intact on malformed JSON blocks.
  }
  return { cleanText, excel: null }
}

function cleanStatusCodes(text: string): string {
  return text.replace(
    /\b(Terjual|Ready|Delivery Order|Booked|Cleared|Settled|Void)\s*\(`?(?:sold|ready|delivery_order|booked|cleared|settled|void)`?\)/gi,
    '$1',
  )
}

function parseValidDate(iso?: string): Date | null {
  if (!iso) return null
  const d = new Date(iso)
  return Number.isNaN(d.getTime()) ? null : d
}

function formatMessageTime(iso?: string): string | null {
  const d = parseValidDate(iso)
  if (!d) return null
  const hh = String(d.getHours()).padStart(2, '0')
  const mm = String(d.getMinutes()).padStart(2, '0')
  return `${hh}:${mm}`
}

function getMessageDateKey(iso?: string): string | null {
  const d = parseValidDate(iso)
  if (!d) return null
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${y}-${m}-${day}`
}

function formatDateDivider(iso: string): string {
  const d = parseValidDate(iso)
  if (!d) return ''
  const now = new Date()
  const todayKey = getMessageDateKey(now.toISOString())
  const yesterday = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1)
  const yesterdayKey = getMessageDateKey(yesterday.toISOString())
  const msgKey = getMessageDateKey(iso)
  if (msgKey === todayKey) return 'Hari ini'
  if (msgKey === yesterdayKey) return 'Kemarin'
  return d.toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' })
}

function renderMessageText(rawText: string, isUser: boolean): ReactNode {
  const text = isUser ? rawText : cleanStatusCodes(rawText)
  const inlineRe =
    /\[([^\]]+)\]\((\/[a-zA-Z0-9\-._~:/?#\[\]@!$&'*+,;=%]*)\)|\*\*([^*]+)\*\*|`([^`]+)`/g
  const nodes: ReactNode[] = []
  let lastIndex = 0
  for (const match of text.matchAll(inlineRe)) {
    const idx = match.index ?? 0
    if (idx > lastIndex) nodes.push(text.slice(lastIndex, idx))
    if (match[1] !== undefined && match[2] !== undefined) {
      const label = match[1]
      const href = match[2]
      if (href.startsWith('/') && !href.startsWith('//')) {
        nodes.push(
          <a
            key={`l-${idx}-${href}`}
            href={href}
            className={`underline underline-offset-2 font-medium transition ${
              isUser
                ? 'text-white hover:text-white/80'
                : 'text-brand-600 hover:text-brand-700 dark:text-brand-400 dark:hover:text-brand-300'
            }`}
          >
            {label}
          </a>,
        )
      } else {
        nodes.push(match[0])
      }
    } else if (match[3] !== undefined) {
      nodes.push(
        <strong key={`b-${idx}`} className="font-semibold">
          {renderMessageText(match[3], isUser)}
        </strong>,
      )
    } else if (match[4] !== undefined) {
      nodes.push(
        <code
          key={`c-${idx}`}
          className={`rounded px-1 py-0.5 text-[12px] ${
            isUser
              ? 'bg-white/20 text-white'
              : 'bg-gray-100 text-gray-800 dark:bg-gray-800 dark:text-gray-200'
          }`}
        >
          {match[4]}
        </code>,
      )
    }
    lastIndex = idx + match[0].length
  }
  if (lastIndex < text.length) nodes.push(text.slice(lastIndex))
  return nodes
}

function isTableSeparator(line: string): boolean {
  const t = line.trim()
  return t.startsWith('|') && t.includes('-') && /^\|[\s:|\-]+\|?$/.test(t)
}

function parseTableCells(line: string): string[] {
  return line
    .trim()
    .replace(/^\|/, '')
    .replace(/\|$/, '')
    .split('|')
    .map((c) => c.trim())
}

function alignClass(sepCell: string): string {
  const s = sepCell.trim()
  if (s.startsWith(':') && s.endsWith(':')) return 'text-center'
  if (s.endsWith(':')) return 'text-right'
  return 'text-left'
}

function renderMessageBlocks(text: string, isUser: boolean): ReactNode {
  const lines = text.split('\n')
  const blocks: ReactNode[] = []
  let i = 0
  let textBuf: string[] = []

  const flushText = (key: string) => {
    if (textBuf.length === 0) return
    const chunk = textBuf.join('\n')
    textBuf = []
    if (chunk.trim() !== '') {
      blocks.push(
        <div key={key} className="whitespace-pre-wrap break-words">
          {renderMessageText(chunk, isUser)}
        </div>,
      )
    }
  }

  while (i < lines.length) {
    const trimmed = lines[i].trim()

    // Markdown table
    if (trimmed.startsWith('|') && i + 1 < lines.length && isTableSeparator(lines[i + 1])) {
      flushText(`t-${i}`)
      const headers = parseTableCells(lines[i])
      const aligns = parseTableCells(lines[i + 1]).map(alignClass)
      i += 2
      const rows: string[][] = []
      while (i < lines.length && lines[i].trim().startsWith('|')) {
        rows.push(parseTableCells(lines[i]))
        i++
      }
      blocks.push(
        <div key={`tbl-${i}`} className="my-2 overflow-x-auto rounded-lg border border-gray-200 dark:border-gray-700">
          <table className="w-full border-collapse text-xs">
            <thead>
              <tr className="bg-gray-100/80 dark:bg-gray-800/80">
                {headers.map((h, ci) => (
                  <th
                    key={ci}
                    className={`whitespace-nowrap border-b border-gray-200 px-2.5 py-1.5 font-semibold text-gray-700 dark:border-gray-700 dark:text-gray-200 ${aligns[ci] || 'text-left'}`}
                  >
                    {renderMessageText(h, isUser)}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((row, ri) => (
                <tr key={ri} className="border-b border-gray-100 last:border-b-0 hover:bg-gray-50/70 dark:border-gray-800 dark:hover:bg-gray-800/40">
                  {headers.map((_, ci) => (
                    <td
                      key={ci}
                      className={`whitespace-nowrap px-2.5 py-1.5 text-gray-800 dark:text-gray-200 ${aligns[ci] || 'text-left'}`}
                    >
                      {renderMessageText(row[ci] ?? '', isUser)}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>,
      )
      continue
    }

    // Horizontal rule (---, ***, ___)
    if (/^(-{3,}|\*{3,}|_{3,})$/.test(trimmed)) {
      flushText(`t-${i}`)
      blocks.push(
        <hr key={`hr-${i}`} className={isUser ? 'my-2 border-white/30' : 'my-2 border-gray-200 dark:border-gray-700'} />,
      )
      i++
      continue
    }

    // Heading (#, ##, ###, ####)
    const headingMatch = trimmed.match(/^(#{1,4})\s+(.+)$/)
    if (headingMatch) {
      flushText(`t-${i}`)
      const level = headingMatch[1].length
      const content = headingMatch[2]
      const cls =
        level === 1
          ? 'mt-2 mb-1 text-base font-bold leading-snug'
          : level === 2
            ? 'mt-2 mb-1 text-sm font-bold leading-snug'
            : 'mt-1.5 mb-0.5 text-[13px] font-semibold leading-snug'
      blocks.push(
        <div key={`h-${i}`} className={cls}>
          {renderMessageText(content, isUser)}
        </div>,
      )
      i++
      continue
    }

    // Unordered list (- item or * item)
    if (/^[-*]\s+/.test(trimmed)) {
      flushText(`t-${i}`)
      const items: string[] = []
      while (i < lines.length && /^\s*[-*]\s+/.test(lines[i])) {
        items.push(lines[i].replace(/^\s*[-*]\s+/, ''))
        i++
      }
      blocks.push(
        <ul key={`ul-${i}`} className="my-1 list-disc space-y-0.5 pl-5">
          {items.map((item, li) => (
            <li key={li} className="break-words">
              {renderMessageText(item, isUser)}
            </li>
          ))}
        </ul>,
      )
      continue
    }

    // Ordered list (1. item, 2) item) with optional indented sub-bullets
    const orderedMatch = trimmed.match(/^(\d+)[.)]\s+/)
    if (orderedMatch) {
      flushText(`t-${i}`)
      const startNum = Number.parseInt(orderedMatch[1], 10)
      const items: Array<{ text: string; children: string[] }> = []
      while (i < lines.length) {
        const curTrimmed = lines[i].trim()
        if (!/^\d+[.)]\s+/.test(curTrimmed)) break
        const textLine = curTrimmed.replace(/^\d+[.)]\s+/, '')
        i++
        const children: string[] = []
        while (i < lines.length && /^\s+[-*]\s+/.test(lines[i])) {
          children.push(lines[i].replace(/^\s+[-*]\s+/, ''))
          i++
        }
        items.push({ text: textLine, children })
        let peek = i
        while (peek < lines.length && lines[peek].trim() === '') peek++
        if (peek > i && peek < lines.length && /^\d+[.)]\s+/.test(lines[peek].trim())) {
          i = peek
        }
      }
      blocks.push(
        <ol
          key={`ol-${i}`}
          start={startNum > 1 ? startNum : undefined}
          className="my-1 list-decimal space-y-1 pl-5"
        >
          {items.map((item, li) => (
            <li key={li} className="break-words">
              {renderMessageText(item.text, isUser)}
              {item.children.length > 0 && (
                <ul className="mt-0.5 list-disc space-y-0.5 pl-4">
                  {item.children.map((child, ci) => (
                    <li key={ci} className="break-words">
                      {renderMessageText(child, isUser)}
                    </li>
                  ))}
                </ul>
              )}
            </li>
          ))}
        </ol>,
      )
      continue
    }

    textBuf.push(lines[i])
    i++
  }
  flushText('t-end')

  return <div className="space-y-1">{blocks}</div>
}

// Compact inline SVG icons to keep @ajiepangestu/web-core zero-dependency.
const IconBack = () => (
  <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="m15 18-6-6 6-6" /></svg>
)
const IconPlus = ({ className = 'h-4 w-4' }: { className?: string }) => (
  <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12h14" /><path d="M12 5v14" /></svg>
)
const IconHistory = () => (
  <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8" /><path d="M3 3v5h5" /><path d="M12 7v5l4 2" /></svg>
)
const IconTrash = () => (
  <svg className="h-3.5 w-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M3 6h18" /><path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6" /><path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2" /></svg>
)
const IconCheck = () => (
  <svg className="h-3.5 w-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M20 6 9 17l-5-5" /></svg>
)
const IconClose = () => (
  <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M18 6 6 18" /><path d="m6 6 12 12" /></svg>
)
const IconSend = () => (
  <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="m22 2-7 20-4-9-9-4Z" /><path d="M22 2 11 13" /></svg>
)
const IconRetry = () => (
  <svg className="h-3.5 w-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 12a9 9 0 1 1-9-9c2.52 0 4.93 1 6.74 2.74L21 8" /><path d="M21 3v5h-5" /></svg>
)
const IconSheet = () => (
  <svg className="h-3.5 w-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z" /><path d="M14 2v4a2 2 0 0 0 2 2h4" /><path d="M8 13h2" /><path d="M14 13h2" /><path d="M8 17h2" /><path d="M14 17h2" /></svg>
)

export function AssistantView({
  fetchWithAuth,
  isSuperuser,
  hasAccess,
  accessLoading,
  accessDenied = null,
  onBack,
  fallbackBackPath = '/dashboard',
  defaultTitle,
  labels: labelOverrides,
  renderChart,
}: AssistantViewProps) {
  const labels: AssistantLabels = {
    ...DEFAULT_ASSISTANT_LABELS,
    ...(defaultTitle ? { defaultTitle } : {}),
    ...labelOverrides,
  }
  const [statusData, setStatusData] = useState<StatusResponse | null>(null)
  const [statusLoading, setStatusLoading] = useState(true)
  const [sessionScope, setSessionScope] = useState<'all' | 'mine'>('all')
  const [sessionsData, setSessionsData] = useState<SessionsResponse>({ sessions: [] })
  const [userList, setUserList] = useState<AssignableUser[]>([])

  const [activeSessionId, setActiveSessionId] = useState<number | null>(null)
  const [messages, setMessages] = useState<ChatMessage[]>([])
  const [loadingSession, setLoadingSession] = useState(false)
  const [confirmDeleteId, setConfirmDeleteId] = useState<number | null>(null)
  const [drawerOpen, setDrawerOpen] = useState(false)
  const [prompt, setPrompt] = useState('')
  const [sendingSessionId, setSendingSessionId] = useState<number | null>(null)
  const [queuedOnSend, setQueuedOnSend] = useState(false)
  const [loadingElapsed, setLoadingElapsed] = useState(0)
  const [downloadingId, setDownloadingId] = useState<string | null>(null)
  const [assigning, setAssigning] = useState(false)

  useEffect(() => {
    if (sendingSessionId === null) {
      setLoadingElapsed(0)
      setQueuedOnSend(false)
      return
    }
    setLoadingElapsed(0)
    const timer = window.setInterval(() => {
      setLoadingElapsed((prev) => prev + 1)
    }, 1000)
    return () => window.clearInterval(timer)
  }, [sendingSessionId])

  const activeSessionIdRef = useRef<number | null>(null)
  const didAutoSelectRef = useRef(false)

  useEffect(() => {
    activeSessionIdRef.current = activeSessionId
  }, [activeSessionId])

  const loadStatus = useCallback(async () => {
    if (!hasAccess) return
    try {
      const response = await fetchWithAuth({ url: '/api/assistant/status' })
      if (response.ok) {
        setStatusData((await response.json()) as StatusResponse)
      } else {
        setStatusData({ enabled: false })
      }
    } catch {
      setStatusData({ enabled: false })
    } finally {
      setStatusLoading(false)
    }
  }, [fetchWithAuth, hasAccess])

  const loadSessions = useCallback(async () => {
    if (!hasAccess) return
    try {
      const response = await fetchWithAuth({ url: `/api/assistant/sessions?scope=${sessionScope}` })
      if (response.ok) {
        setSessionsData((await response.json()) as SessionsResponse)
      }
    } catch {
      // Keep current list on transient error.
    }
  }, [fetchWithAuth, hasAccess, sessionScope])

  const loadUsers = useCallback(async () => {
    if (!isSuperuser) return
    try {
      const response = await fetchWithAuth({ url: '/api/assistant/users' })
      if (response.ok) {
        const data = (await response.json()) as AssignableUsersResponse
        setUserList(data.users ?? [])
      }
    } catch {
      // Non-fatal.
    }
  }, [fetchWithAuth, isSuperuser])

  useEffect(() => {
    if (!hasAccess) return
    void loadStatus()
    void loadUsers()
  }, [hasAccess, loadStatus, loadUsers])

  useEffect(() => {
    if (!hasAccess) return
    void loadSessions()
  }, [hasAccess, loadSessions])

  const handleSelectSession = useCallback(
    async (session: ChatSession) => {
      setActiveSessionId(session.id)
      setDrawerOpen(false)
      setLoadingSession(true)
      try {
        const response = await fetchWithAuth({ url: `/api/assistant/sessions/${session.id}` })
        if (!response.ok) {
          setMessages([{ id: `${Date.now()}-e`, role: 'error', text: labels.loadSessionError }])
          return
        }
        const data = (await response.json()) as SessionDetailResponse
        setMessages(
          (data.messages ?? []).map((m) => ({
            id: String(m.id),
            role: m.role,
            text: m.content,
            durationMs: m.duration_ms,
            createdAt: m.created_at,
          })),
        )
      } catch {
        setMessages([{ id: `${Date.now()}-e`, role: 'error', text: labels.loadSessionError }])
      } finally {
        setLoadingSession(false)
      }
    },
    [fetchWithAuth, labels.loadSessionError],
  )

  const sessions = sessionsData.sessions ?? []
  useEffect(() => {
    if (didAutoSelectRef.current || activeSessionId !== null || sessions.length === 0) return
    didAutoSelectRef.current = true
    void handleSelectSession(sessions[0])
  }, [sessions, activeSessionId, handleSelectSession])

  if (!accessLoading && !hasAccess) {
    return <>{accessDenied}</>
  }

  const enabled = Boolean(statusData?.enabled)
  const inputDisabled = Boolean(statusData?.input_disabled)
  const sending = sendingSessionId !== null
  const isSendingInActiveSession = sendingSessionId !== null && sendingSessionId === (activeSessionId ?? -1)
  const canSend = enabled && !inputDisabled && !sending && prompt.trim().length > 0
  const activeSession = sessions.find((s) => s.id === activeSessionId)
  const activeTitle =
    activeSession?.title === 'New Session' ? labels.newSession : activeSession?.title || labels.defaultTitle
  const showUserCodeBadge = Boolean(sessionsData.is_superuser ?? isSuperuser)

  function handleBack() {
    if (onBack) {
      onBack()
    } else if (typeof window !== 'undefined' && window.history.length > 1) {
      window.history.back()
    } else if (typeof window !== 'undefined') {
      window.location.href = fallbackBackPath
    }
  }

  async function handleAssignOwner(targetUserId: number) {
    if (!activeSessionId || !targetUserId) return
    setAssigning(true)
    try {
      const response = await fetchWithAuth({
        url: `/api/assistant/sessions/${activeSessionId}/owner`,
        method: 'PATCH',
        body: { user_id: targetUserId },
      })
      if (response.ok) await loadSessions()
    } finally {
      setAssigning(false)
    }
  }

  async function handleNewSession() {
    didAutoSelectRef.current = true
    setDrawerOpen(false)
    setMessages([])
    try {
      const response = await fetchWithAuth({ url: '/api/assistant/sessions', method: 'POST' })
      if (response.ok) {
        const data = (await response.json()) as { session?: ChatSession }
        if (data.session?.id) {
          setActiveSessionId(data.session.id)
          await loadSessions()
          return
        }
      }
    } catch {
      // Fallback to unsaved blank session.
    }
    setActiveSessionId(null)
  }

  async function handleDeleteSession(id: number) {
    setConfirmDeleteId(null)
    const response = await fetchWithAuth({ url: `/api/assistant/sessions/${id}`, method: 'DELETE' })
    if (response.ok) {
      await loadSessions()
      if (activeSessionId === id) {
        setActiveSessionId(null)
        setMessages([])
      }
    }
  }

  async function handleDownloadExcel(msgId: string, excelData: ExcelPayload) {
    setDownloadingId(msgId)
    try {
      const response = await fetchWithAuth({
        url: '/api/assistant/export-excel',
        method: 'POST',
        body: { title: excelData.title, columns: excelData.columns, rows: excelData.rows },
      })
      if (!response.ok) return
      const blob = await response.blob()
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `${excelData.title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'data-asisten'}.xlsx`
      document.body.appendChild(a)
      a.click()
      a.remove()
      URL.revokeObjectURL(url)
    } finally {
      setDownloadingId(null)
    }
  }

  async function sendPrompt(overrideText?: string) {
    const trimmed = (overrideText ?? prompt).trim()
    if (!trimmed || sending || !enabled || inputDisabled) return

    const requestSessionId = activeSessionId
    if (!overrideText) {
      setMessages((prev) => [...prev, { id: `${Date.now()}-u`, role: 'user', text: trimmed, createdAt: new Date().toISOString() }])
      setPrompt('')
    } else {
      setMessages((prev) => (prev[prev.length - 1]?.role === 'error' ? prev.slice(0, -1) : prev))
    }
    setQueuedOnSend(Boolean(statusData?.busy))
    setSendingSessionId(requestSessionId ?? -1)

    try {
      const response = await fetchWithAuth({
        url: '/api/assistant',
        method: 'POST',
        body: { session_id: requestSessionId ?? 0, prompt: trimmed },
      })
      const payload = (await response.json().catch(() => ({}))) as {
        session_id?: number
        reply?: string
        duration_ms?: number
        error?: string
        detail?: string
      }

      const stillViewing = activeSessionIdRef.current === requestSessionId
      if (!response.ok) {
        if (stillViewing) {
          setMessages((prev) => [
            ...prev,
            {
              id: `${Date.now()}-e`,
              role: 'error',
              text: translateAssistantError(payload.error || payload.detail, labels.requestFailedError),
              createdAt: new Date().toISOString(),
            },
          ])
        }
        return
      }

      if (payload.session_id && payload.session_id !== requestSessionId && stillViewing) {
        setActiveSessionId(payload.session_id)
      }
      void loadSessions()
      void loadStatus()

      if (stillViewing) {
        setMessages((prev) => [
          ...prev,
          { id: `${Date.now()}-a`, role: 'assistant', text: payload.reply || labels.emptyReply, durationMs: payload.duration_ms, createdAt: new Date().toISOString() },
        ])
      }
    } catch {
      if (activeSessionIdRef.current === requestSessionId) {
        setMessages((prev) => [...prev, { id: `${Date.now()}-e`, role: 'error', text: labels.networkError, createdAt: new Date().toISOString() }])
      }
    } finally {
      setSendingSessionId(null)
    }
  }

  function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    void sendPrompt()
  }

  function handleKeyDown(e: KeyboardEvent<HTMLTextAreaElement>) {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      void sendPrompt()
    }
  }

  const sessionListContent = (
    <>
      <div className="shrink-0 space-y-2 border-b border-gray-200 p-2.5 dark:border-gray-800">
        {!inputDisabled && (
          <button
            type="button"
            onClick={() => void handleNewSession()}
            className="flex w-full items-center justify-center gap-1.5 rounded-lg border border-gray-200 bg-white px-3 py-2 text-xs font-medium text-gray-800 transition hover:bg-gray-50 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-100 dark:hover:bg-gray-700"
          >
            <IconPlus className="h-3.5 w-3.5" />
            <span>{labels.newSession}</span>
          </button>
        )}
        {showUserCodeBadge && (
          <div className="grid grid-cols-2 gap-1 rounded-lg bg-gray-100 p-0.5 text-[11px] dark:bg-gray-800">
            <button
              type="button"
              onClick={() => setSessionScope('all')}
              className={`rounded-md py-1 font-medium transition ${
                sessionScope === 'all' ? 'bg-white text-gray-900 shadow-xs dark:bg-gray-700 dark:text-white' : 'text-gray-500 hover:text-gray-700 dark:text-gray-400'
              }`}
            >
              {labels.scopeAll}
            </button>
            <button
              type="button"
              onClick={() => setSessionScope('mine')}
              className={`rounded-md py-1 font-medium transition ${
                sessionScope === 'mine' ? 'bg-white text-gray-900 shadow-xs dark:bg-gray-700 dark:text-white' : 'text-gray-500 hover:text-gray-700 dark:text-gray-400'
              }`}
            >
              {labels.scopeMine}
            </button>
          </div>
        )}
      </div>
      <div className="flex-1 overflow-y-auto p-2">
        {sessions.length === 0 ? (
          <p className="px-2 py-4 text-center text-xs text-gray-400 dark:text-gray-500">{labels.emptyHistory}</p>
        ) : (
          <ul className="space-y-1">
            {sessions.map((s) => {
              const active = s.id === activeSessionId
              const confirming = confirmDeleteId === s.id
              const sessionLabel = s.title === 'New Session' ? labels.newSession : s.title
              return (
                <li key={s.id} className="group relative">
                  <button
                    type="button"
                    onClick={() => {
                      setConfirmDeleteId(null)
                      void handleSelectSession(s)
                    }}
                    className={`w-full rounded-lg px-2.5 py-2 text-left text-xs transition ${
                      !inputDisabled
                        ? confirming
                          ? 'pr-14'
                          : active
                            ? 'pr-8 lg:pr-2.5 lg:group-hover:pr-8'
                            : 'lg:group-hover:pr-8'
                        : ''
                    } ${
                      active
                        ? 'bg-brand-50 font-semibold text-brand-700 dark:bg-brand-950/60 dark:text-brand-300'
                        : 'text-gray-700 hover:bg-gray-100 dark:text-gray-300 dark:hover:bg-gray-800'
                    }`}
                    title={sessionLabel}
                  >
                    <div className="truncate">{sessionLabel}</div>
                    {showUserCodeBadge && s.user_code && (
                      <span className="mt-1 inline-block rounded bg-gray-200/80 px-1.5 py-0.5 text-[10px] font-medium text-gray-600 dark:bg-gray-800 dark:text-gray-300">
                        {s.user_code}
                      </span>
                    )}
                  </button>
                  {!inputDisabled && (confirming ? (
                    <div className="absolute right-1 top-1/2 flex -translate-y-1/2 items-center gap-0.5 rounded-md bg-white/95 p-0.5 shadow-xs dark:bg-gray-900/95">
                      <button
                        type="button"
                        onClick={() => void handleDeleteSession(s.id)}
                        aria-label={labels.confirmDelete}
                        title={labels.deleteTitle}
                        className="flex h-6 w-6 items-center justify-center rounded text-error-600 transition hover:bg-error-50 dark:text-error-400 dark:hover:bg-error-950/50"
                      >
                        <IconCheck />
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(null)}
                        aria-label={labels.cancelDelete}
                        title={labels.cancelDelete}
                        className="flex h-6 w-6 items-center justify-center rounded text-gray-500 transition hover:bg-gray-100 dark:text-gray-400 dark:hover:bg-gray-800"
                      >
                        <IconClose />
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteId(s.id)}
                      aria-label={labels.deleteSession}
                      title={labels.deleteSession}
                      className={`absolute right-1 top-1/2 flex h-6 w-6 -translate-y-1/2 items-center justify-center rounded-md text-gray-400 transition hover:bg-error-50 hover:text-error-600 dark:hover:bg-error-950/40 dark:hover:text-error-400 ${
                        active ? 'opacity-100 lg:opacity-0 lg:group-hover:opacity-100' : 'pointer-events-none opacity-0 lg:group-hover:pointer-events-auto lg:group-hover:opacity-100'
                      }`}
                    >
                      <IconTrash />
                    </button>
                  ))}
                </li>
              )
            })}
          </ul>
        )}
      </div>
    </>
  )

  return (
    <div className="mx-auto flex h-full min-h-0 w-full max-w-5xl flex-col">
      <div className="relative flex min-h-0 flex-1 overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm dark:border-gray-800 dark:bg-gray-900">
        <aside className="hidden w-56 shrink-0 flex-col border-r border-gray-200 bg-gray-50/60 lg:flex dark:border-gray-800 dark:bg-gray-950/40">
          {sessionListContent}
        </aside>

        {drawerOpen && (
          <div className="fixed inset-0 z-50 flex lg:hidden">
            <div className="fixed inset-0 bg-black/40" onClick={() => setDrawerOpen(false)} />
            <aside className="relative z-10 flex h-full w-72 max-w-[82vw] flex-col bg-white shadow-xl dark:bg-gray-900">
              <div className="flex items-center justify-between border-b border-gray-200 px-3 py-2.5 dark:border-gray-800">
                <span className="text-sm font-semibold text-gray-900 dark:text-white">{labels.sessionHistory}</span>
                <button
                  type="button"
                  onClick={() => setDrawerOpen(false)}
                  aria-label={labels.closeHistory}
                  className="flex h-7 w-7 items-center justify-center rounded-lg text-gray-500 hover:bg-gray-100 dark:text-gray-400 dark:hover:bg-gray-800"
                >
                  <IconClose />
                </button>
              </div>
              {sessionListContent}
            </aside>
          </div>
        )}

        <div className="flex min-h-0 min-w-0 flex-1 flex-col">
          <div className="flex shrink-0 items-center justify-between gap-2 border-b border-gray-200 px-3 py-2 dark:border-gray-800">
            <div className="flex min-w-0 items-center gap-1.5">
              <button
                type="button"
                onClick={handleBack}
                aria-label={labels.back}
                title={labels.back}
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-gray-500 transition hover:bg-gray-100 hover:text-gray-800 dark:text-gray-400 dark:hover:bg-gray-800 dark:hover:text-white"
              >
                <IconBack />
              </button>
              <button
                type="button"
                onClick={() => setDrawerOpen(true)}
                aria-label={labels.sessionHistory}
                title={labels.sessionHistory}
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-gray-500 transition hover:bg-gray-100 hover:text-gray-800 lg:hidden dark:text-gray-400 dark:hover:bg-gray-800 dark:hover:text-white"
              >
                <IconHistory />
              </button>
              <h1 className="truncate text-sm font-semibold text-gray-900 dark:text-white">{activeTitle}</h1>
              {showUserCodeBadge && activeSession?.user_code && (
                <span className="hidden shrink-0 rounded bg-gray-100 px-1.5 py-0.5 text-[10px] font-medium text-gray-600 sm:inline-block dark:bg-gray-800 dark:text-gray-300">
                  {activeSession.user_code}
                </span>
              )}
            </div>
            <div className="flex shrink-0 items-center gap-1.5">
              {showUserCodeBadge && activeSessionId && userList.length > 0 && (
                <select
                  value={activeSession?.user_id ?? ''}
                  disabled={assigning}
                  onChange={(e) => {
                    const id = Number(e.target.value)
                    if (id > 0) void handleAssignOwner(id)
                  }}
                  aria-label={labels.assignToUser}
                  className="hidden h-7 max-w-[165px] rounded-md border border-gray-200 bg-white px-2 text-[11px] font-medium text-gray-600 focus:border-brand-500 focus:outline-none disabled:opacity-60 sm:block dark:border-gray-700 dark:bg-gray-800 dark:text-gray-300"
                >
                  <option value="">{labels.assignPlaceholder}</option>
                  {userList.map((u) => {
                    const label = u.code || `${u.first_name} ${u.last_name}`.trim()
                    return (
                      <option key={u.id} value={u.id}>
                        {u.role ? `${label} (${u.role})` : label}
                      </option>
                    )
                  })}
                </select>
              )}
              {!statusData?.unlimited && statusData?.daily_quota ? (
                <span className="hidden rounded-full bg-gray-100 px-2 py-0.5 text-[11px] font-medium text-gray-600 sm:inline-block dark:bg-gray-800 dark:text-gray-300">
                  {Math.max(0, statusData.daily_quota - (statusData.used_today ?? 0))}/{statusData.daily_quota}
                </span>
              ) : null}
              {!inputDisabled && (
                <button
                  type="button"
                  onClick={() => void handleNewSession()}
                  aria-label={labels.newSession}
                  title={labels.newSession}
                  className="flex h-7 w-7 items-center justify-center rounded-lg text-gray-500 transition hover:bg-gray-100 hover:text-gray-800 lg:hidden dark:text-gray-400 dark:hover:bg-gray-800 dark:hover:text-white"
                >
                  <IconPlus />
                </button>
              )}
              <span
                className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-medium ${
                  statusLoading || accessLoading
                    ? 'bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-300'
                    : enabled
                      ? 'bg-success-50 text-success-700 dark:bg-success-950/60 dark:text-success-400'
                      : 'bg-warning-50 text-warning-700 dark:bg-warning-950/60 dark:text-warning-400'
                }`}
              >
                <span
                  className={`h-1.5 w-1.5 rounded-full ${
                    statusLoading || accessLoading ? 'bg-gray-400' : enabled ? 'bg-success-500' : 'bg-warning-500'
                  }`}
                />
                {statusLoading || accessLoading ? labels.statusChecking : enabled ? labels.statusActive : labels.statusInactive}
              </span>
            </div>
          </div>

          {!statusLoading && !accessLoading && !enabled && (
            <div className="shrink-0 border-b border-warning-200 bg-warning-50 px-4 py-1.5 text-xs font-medium text-warning-800 dark:border-warning-900/60 dark:bg-warning-950/40 dark:text-warning-300">
              {labels.bannerDisabled}
            </div>
          )}
          {!statusLoading && !accessLoading && enabled && inputDisabled && (
            <div className="shrink-0 border-b border-warning-200 bg-warning-50 px-4 py-1.5 text-xs font-medium text-warning-800 dark:border-warning-900/60 dark:bg-warning-950/40 dark:text-warning-300">
              {labels.bannerInputDisabled}
            </div>
          )}
          {!statusLoading && !accessLoading && enabled && !inputDisabled && statusData?.busy && !isSendingInActiveSession && (
            <div className="shrink-0 border-b border-sky-200 bg-sky-50 px-4 py-1.5 text-xs font-medium text-sky-800 dark:border-sky-900/60 dark:bg-sky-950/40 dark:text-sky-300">
              {labels.queueBusyBanner}
            </div>
          )}

          <div className="flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto bg-gray-50/70 p-4 dark:bg-gray-950/40">
            {loadingSession ? (
              <div className="m-auto text-center text-sm text-gray-500 dark:text-gray-400">{labels.loadingSession}</div>
            ) : messages.length === 0 ? (
              <div className="m-auto text-center text-sm text-gray-500 dark:text-gray-400">{labels.emptyMessages}</div>
            ) : (
              messages.map((msg, idx) => {
                const excelParsed =
                  msg.role === 'assistant'
                    ? extractExcelPayload(msg.text, labels.defaultExcelTitle)
                    : { cleanText: msg.text, excel: null }
                const chartParsed =
                  msg.role === 'assistant'
                    ? extractChartPayload(excelParsed.cleanText, labels.defaultChartTitle)
                    : { cleanText: excelParsed.cleanText, chart: null }
                const parsed = { cleanText: chartParsed.cleanText, excel: excelParsed.excel, chart: chartParsed.chart }
                const lastUserText =
                  msg.role === 'error'
                    ? [...messages.slice(0, idx)].reverse().find((m) => m.role === 'user')?.text
                    : undefined
                const timeLabel = formatMessageTime(msg.createdAt)
                const dateKey = getMessageDateKey(msg.createdAt)
                const prevDateKey = idx > 0 ? getMessageDateKey(messages[idx - 1].createdAt) : null
                const showDateDivider = Boolean(dateKey && msg.createdAt && dateKey !== prevDateKey)
                return (
                  <div key={msg.id} className="contents">
                    {showDateDivider && msg.createdAt && (
                      <div className="my-1 flex justify-center">
                        <span className="rounded-full bg-gray-200/80 px-3 py-1 text-[11px] font-medium text-gray-600 dark:bg-gray-800 dark:text-gray-300">
                          {formatDateDivider(msg.createdAt)}
                        </span>
                      </div>
                    )}
                    <div className={`group flex flex-col ${msg.role === 'user' ? 'items-end' : 'items-start'}`}>
                      <div className="flex max-w-[85%] items-center gap-1.5 sm:max-w-[75%]">
                        {msg.role === 'user' && !inputDisabled && (
                          <button
                            type="button"
                            onClick={() => void sendPrompt(msg.text)}
                            disabled={!enabled || sending}
                            aria-label={labels.resend}
                            title={labels.resend}
                            className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-gray-400 opacity-100 transition hover:bg-gray-200/70 hover:text-gray-700 disabled:opacity-40 lg:opacity-0 lg:group-hover:opacity-100 dark:hover:bg-gray-800 dark:hover:text-gray-200"
                          >
                            <IconRetry />
                          </button>
                        )}
                        <div
                          className={`min-w-0 break-words rounded-2xl px-4 py-2.5 text-sm leading-relaxed ${
                            msg.role === 'user'
                              ? 'rounded-br-sm bg-brand-500 text-white shadow-xs'
                              : msg.role === 'error'
                                ? 'rounded-bl-sm border border-error-200 bg-error-50 text-error-700 dark:border-error-900/60 dark:bg-error-950/40 dark:text-error-300'
                                : 'rounded-bl-sm border border-gray-200 bg-white text-gray-800 shadow-xs dark:border-gray-800 dark:bg-gray-900 dark:text-gray-100'
                          }`}
                        >
                          {renderMessageBlocks(parsed.cleanText, msg.role === 'user')}
                          {(timeLabel || msg.durationMs !== undefined) && (
                            <div
                              className={`mt-1 flex items-center justify-end gap-1.5 text-[10px] leading-none tabular-nums ${
                                msg.role === 'user'
                                  ? 'text-white/75'
                                  : msg.role === 'error'
                                    ? 'text-error-500/80 dark:text-error-400/80'
                                    : 'text-gray-400 dark:text-gray-500'
                              }`}
                            >
                              {msg.durationMs !== undefined && <span>{(msg.durationMs / 1000).toFixed(1)}s</span>}
                              {msg.durationMs !== undefined && timeLabel && <span aria-hidden="true">·</span>}
                              {timeLabel && <span>{timeLabel}</span>}
                            </div>
                          )}
                        </div>
                        {msg.role === 'error' && lastUserText && !inputDisabled && (
                          <button
                            type="button"
                            onClick={() => void sendPrompt(lastUserText)}
                            disabled={!enabled || sending}
                            aria-label={labels.retry}
                            title={labels.retry}
                            className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-error-200 bg-white text-error-600 transition hover:bg-error-50 disabled:opacity-40 dark:border-error-900/60 dark:bg-gray-900 dark:text-error-400 dark:hover:bg-error-950/40"
                          >
                            <IconRetry />
                          </button>
                        )}
                      </div>
                      {parsed.chart && (
                        <div className="mt-2 w-full max-w-[92%] sm:max-w-[82%]">
                          {renderChart ? renderChart(parsed.chart) : <FallbackAssistantChart data={parsed.chart} />}
                        </div>
                      )}
                      {parsed.excel && (
                        <button
                          type="button"
                          onClick={() => void handleDownloadExcel(msg.id, parsed.excel!)}
                          disabled={downloadingId === msg.id}
                          className="mt-1.5 inline-flex items-center gap-1.5 rounded-lg border border-success-200 bg-success-50 px-3 py-1.5 text-xs font-medium text-success-700 transition hover:bg-success-100 disabled:opacity-60 dark:border-success-900/60 dark:bg-success-950/40 dark:text-success-300 dark:hover:bg-success-950/70"
                        >
                          <IconSheet />
                          <span>
                            {downloadingId === msg.id
                              ? labels.preparingExcel
                              : `${labels.downloadExcelPrefix} (${parsed.excel.rows.length} ${labels.downloadExcelSuffix})`}
                          </span>
                        </button>
                      )}
                    </div>
                  </div>
                )
              })
            )}
            {isSendingInActiveSession && (
              <div className="flex items-start">
                <div className="inline-flex items-center gap-2 rounded-2xl rounded-bl-sm border border-gray-200 bg-white px-4 py-2.5 text-xs text-gray-600 shadow-xs dark:border-gray-800 dark:bg-gray-900 dark:text-gray-300">
                  <span className="inline-flex items-center gap-1">
                    <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-brand-500 [animation-delay:-0.3s]" />
                    <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-brand-500 [animation-delay:-0.15s]" />
                    <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-brand-500" />
                  </span>
                  <span className="font-medium">
                    {queuedOnSend && loadingElapsed < 5
                      ? labels.queueBusyWaiting
                      : loadingElapsed < 3
                        ? labels.loadingStep1
                        : loadingElapsed < 8
                          ? labels.loadingStep2
                          : loadingElapsed < 16
                            ? labels.loadingStep3
                            : labels.loadingStep4}
                  </span>
                  <span className="tabular-nums text-[11px] text-gray-400 dark:text-gray-500">
                    ({loadingElapsed} {labels.elapsedSuffix})
                  </span>
                </div>
              </div>
            )}
          </div>

          <form
            onSubmit={handleSubmit}
            className="sticky bottom-0 z-10 shrink-0 border-t border-gray-200 bg-white p-2.5 pb-[calc(0.625rem+env(safe-area-inset-bottom,0px))] lg:static lg:pb-2.5 dark:border-gray-800 dark:bg-gray-900"
          >
            <div className="flex items-end gap-1.5 rounded-xl border border-gray-300 bg-gray-50/70 p-1 transition focus-within:border-brand-500 focus-within:bg-white focus-within:ring-2 focus-within:ring-brand-500/15 dark:border-gray-700 dark:bg-gray-800/80 dark:focus-within:border-brand-500 dark:focus-within:bg-gray-800">
              <textarea
                value={prompt}
                onChange={(e) => setPrompt(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder={inputDisabled ? labels.bannerInputDisabled : labels.promptPlaceholder}
                maxLength={2000}
                rows={1}
                disabled={!enabled || inputDisabled || sending || accessLoading || statusLoading}
                className="max-h-28 min-h-[36px] flex-1 resize-none bg-transparent px-2.5 py-2 text-sm leading-5 text-gray-900 placeholder:text-gray-400 focus:outline-none disabled:cursor-not-allowed disabled:text-gray-500 dark:text-white dark:placeholder:text-gray-500"
              />
              <button
                type="submit"
                disabled={!canSend}
                aria-label={labels.send}
                title={labels.send}
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-brand-500 text-white transition hover:bg-brand-600 focus:outline-none focus:ring-2 focus:ring-brand-500/25 disabled:cursor-not-allowed disabled:bg-gray-200 disabled:text-gray-400 dark:disabled:bg-gray-700 dark:disabled:text-gray-500"
              >
                <IconSend />
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  )
}
