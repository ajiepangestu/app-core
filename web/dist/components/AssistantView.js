'use client';
import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
import { useCallback, useEffect, useRef, useState } from 'react';
const EXCEL_BLOCK_RE = /```excel-data\s*([\s\S]*?)```/i;
function extractExcelPayload(raw) {
    const match = raw.match(EXCEL_BLOCK_RE);
    if (!match)
        return { cleanText: raw, excel: null };
    const cleanText = raw.replace(match[0], '').trim();
    try {
        const parsed = JSON.parse(match[1].trim());
        if (Array.isArray(parsed.columns) && parsed.columns.length > 0 && Array.isArray(parsed.rows)) {
            return {
                cleanText,
                excel: {
                    title: typeof parsed.title === 'string' && parsed.title.trim() ? parsed.title.trim() : 'Data Asisten',
                    columns: parsed.columns.map((c) => String(c)),
                    rows: parsed.rows,
                },
            };
        }
    }
    catch {
        // Keep prose intact on malformed JSON blocks.
    }
    return { cleanText, excel: null };
}
function cleanStatusCodes(text) {
    return text.replace(/\b(Terjual|Ready|Delivery Order|Booked|Cleared|Settled|Void)\s*\(`?(?:sold|ready|delivery_order|booked|cleared|settled|void)`?\)/gi, '$1');
}
function renderMessageText(rawText, isUser) {
    const text = isUser ? rawText : cleanStatusCodes(rawText);
    const inlineRe = /\[([^\]]+)\]\((\/[a-zA-Z0-9\-._~:/?#\[\]@!$&'()*+,;=%]*)\)|\*\*([^*]+)\*\*|`([^`]+)`/g;
    const nodes = [];
    let lastIndex = 0;
    for (const match of text.matchAll(inlineRe)) {
        const idx = match.index ?? 0;
        if (idx > lastIndex)
            nodes.push(text.slice(lastIndex, idx));
        if (match[1] !== undefined && match[2] !== undefined) {
            const label = match[1];
            const href = match[2];
            if (href.startsWith('/') && !href.startsWith('//')) {
                nodes.push(_jsx("a", { href: href, className: `underline underline-offset-2 font-medium transition ${isUser
                        ? 'text-white hover:text-white/80'
                        : 'text-brand-600 hover:text-brand-700 dark:text-brand-400 dark:hover:text-brand-300'}`, children: label }, `l-${idx}-${href}`));
            }
            else {
                nodes.push(match[0]);
            }
        }
        else if (match[3] !== undefined) {
            nodes.push(_jsx("strong", { className: "font-semibold", children: renderMessageText(match[3], isUser) }, `b-${idx}`));
        }
        else if (match[4] !== undefined) {
            nodes.push(_jsx("code", { className: `rounded px-1 py-0.5 text-[12px] ${isUser
                    ? 'bg-white/20 text-white'
                    : 'bg-gray-100 text-gray-800 dark:bg-gray-800 dark:text-gray-200'}`, children: match[4] }, `c-${idx}`));
        }
        lastIndex = idx + match[0].length;
    }
    if (lastIndex < text.length)
        nodes.push(text.slice(lastIndex));
    return nodes;
}
function isTableSeparator(line) {
    const t = line.trim();
    return t.startsWith('|') && t.includes('-') && /^\|[\s:|\-]+\|?$/.test(t);
}
function parseTableCells(line) {
    return line
        .trim()
        .replace(/^\|/, '')
        .replace(/\|$/, '')
        .split('|')
        .map((c) => c.trim());
}
function alignClass(sepCell) {
    const s = sepCell.trim();
    if (s.startsWith(':') && s.endsWith(':'))
        return 'text-center';
    if (s.endsWith(':'))
        return 'text-right';
    return 'text-left';
}
function renderMessageBlocks(text, isUser) {
    const lines = text.split('\n');
    const blocks = [];
    let i = 0;
    let textBuf = [];
    const flushText = (key) => {
        if (textBuf.length === 0)
            return;
        const chunk = textBuf.join('\n');
        textBuf = [];
        if (chunk.trim() !== '') {
            blocks.push(_jsx("div", { className: "whitespace-pre-wrap break-words", children: renderMessageText(chunk, isUser) }, key));
        }
    };
    while (i < lines.length) {
        const trimmed = lines[i].trim();
        // Markdown table
        if (trimmed.startsWith('|') && i + 1 < lines.length && isTableSeparator(lines[i + 1])) {
            flushText(`t-${i}`);
            const headers = parseTableCells(lines[i]);
            const aligns = parseTableCells(lines[i + 1]).map(alignClass);
            i += 2;
            const rows = [];
            while (i < lines.length && lines[i].trim().startsWith('|')) {
                rows.push(parseTableCells(lines[i]));
                i++;
            }
            blocks.push(_jsx("div", { className: "my-2 overflow-x-auto rounded-lg border border-gray-200 dark:border-gray-700", children: _jsxs("table", { className: "w-full border-collapse text-xs", children: [_jsx("thead", { children: _jsx("tr", { className: "bg-gray-100/80 dark:bg-gray-800/80", children: headers.map((h, ci) => (_jsx("th", { className: `whitespace-nowrap border-b border-gray-200 px-2.5 py-1.5 font-semibold text-gray-700 dark:border-gray-700 dark:text-gray-200 ${aligns[ci] || 'text-left'}`, children: renderMessageText(h, isUser) }, ci))) }) }), _jsx("tbody", { children: rows.map((row, ri) => (_jsx("tr", { className: "border-b border-gray-100 last:border-b-0 hover:bg-gray-50/70 dark:border-gray-800 dark:hover:bg-gray-800/40", children: headers.map((_, ci) => (_jsx("td", { className: `whitespace-nowrap px-2.5 py-1.5 text-gray-800 dark:text-gray-200 ${aligns[ci] || 'text-left'}`, children: renderMessageText(row[ci] ?? '', isUser) }, ci))) }, ri))) })] }) }, `tbl-${i}`));
            continue;
        }
        // Horizontal rule (---, ***, ___)
        if (/^(-{3,}|\*{3,}|_{3,})$/.test(trimmed)) {
            flushText(`t-${i}`);
            blocks.push(_jsx("hr", { className: isUser ? 'my-2 border-white/30' : 'my-2 border-gray-200 dark:border-gray-700' }, `hr-${i}`));
            i++;
            continue;
        }
        // Heading (#, ##, ###, ####)
        const headingMatch = trimmed.match(/^(#{1,4})\s+(.+)$/);
        if (headingMatch) {
            flushText(`t-${i}`);
            const level = headingMatch[1].length;
            const content = headingMatch[2];
            const cls = level === 1
                ? 'mt-2 mb-1 text-base font-bold leading-snug'
                : level === 2
                    ? 'mt-2 mb-1 text-sm font-bold leading-snug'
                    : 'mt-1.5 mb-0.5 text-[13px] font-semibold leading-snug';
            blocks.push(_jsx("div", { className: cls, children: renderMessageText(content, isUser) }, `h-${i}`));
            i++;
            continue;
        }
        // Unordered list (- item or * item)
        if (/^[-*]\s+/.test(trimmed)) {
            flushText(`t-${i}`);
            const items = [];
            while (i < lines.length && /^\s*[-*]\s+/.test(lines[i])) {
                items.push(lines[i].replace(/^\s*[-*]\s+/, ''));
                i++;
            }
            blocks.push(_jsx("ul", { className: "my-1 list-disc space-y-0.5 pl-5", children: items.map((item, li) => (_jsx("li", { className: "break-words", children: renderMessageText(item, isUser) }, li))) }, `ul-${i}`));
            continue;
        }
        // Ordered list (1. item, 2) item)
        if (/^\d+[.)]\s+/.test(trimmed)) {
            flushText(`t-${i}`);
            const items = [];
            while (i < lines.length && /^\s*\d+[.)]\s+/.test(lines[i])) {
                items.push(lines[i].replace(/^\s*\d+[.)]\s+/, ''));
                i++;
            }
            blocks.push(_jsx("ol", { className: "my-1 list-decimal space-y-0.5 pl-5", children: items.map((item, li) => (_jsx("li", { className: "break-words", children: renderMessageText(item, isUser) }, li))) }, `ol-${i}`));
            continue;
        }
        textBuf.push(lines[i]);
        i++;
    }
    flushText('t-end');
    return _jsx("div", { className: "space-y-1", children: blocks });
}
// Compact inline SVG icons to keep @ajiepangestu/web-core zero-dependency.
const IconBack = () => (_jsx("svg", { className: "h-4 w-4", viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: "2", strokeLinecap: "round", strokeLinejoin: "round", children: _jsx("path", { d: "m15 18-6-6 6-6" }) }));
const IconPlus = ({ className = 'h-4 w-4' }) => (_jsxs("svg", { className: className, viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: "2", strokeLinecap: "round", strokeLinejoin: "round", children: [_jsx("path", { d: "M5 12h14" }), _jsx("path", { d: "M12 5v14" })] }));
const IconHistory = () => (_jsxs("svg", { className: "h-4 w-4", viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: "2", strokeLinecap: "round", strokeLinejoin: "round", children: [_jsx("path", { d: "M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8" }), _jsx("path", { d: "M3 3v5h5" }), _jsx("path", { d: "M12 7v5l4 2" })] }));
const IconTrash = () => (_jsxs("svg", { className: "h-3.5 w-3.5", viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: "2", strokeLinecap: "round", strokeLinejoin: "round", children: [_jsx("path", { d: "M3 6h18" }), _jsx("path", { d: "M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6" }), _jsx("path", { d: "M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2" })] }));
const IconCheck = () => (_jsx("svg", { className: "h-3.5 w-3.5", viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: "2.5", strokeLinecap: "round", strokeLinejoin: "round", children: _jsx("path", { d: "M20 6 9 17l-5-5" }) }));
const IconClose = () => (_jsxs("svg", { className: "h-4 w-4", viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: "2", strokeLinecap: "round", strokeLinejoin: "round", children: [_jsx("path", { d: "M18 6 6 18" }), _jsx("path", { d: "m6 6 12 12" })] }));
const IconSend = () => (_jsxs("svg", { className: "h-4 w-4", viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: "2", strokeLinecap: "round", strokeLinejoin: "round", children: [_jsx("path", { d: "m22 2-7 20-4-9-9-4Z" }), _jsx("path", { d: "M22 2 11 13" })] }));
const IconRetry = () => (_jsxs("svg", { className: "h-3.5 w-3.5", viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: "2", strokeLinecap: "round", strokeLinejoin: "round", children: [_jsx("path", { d: "M21 12a9 9 0 1 1-9-9c2.52 0 4.93 1 6.74 2.74L21 8" }), _jsx("path", { d: "M21 3v5h-5" })] }));
const IconSheet = () => (_jsxs("svg", { className: "h-3.5 w-3.5", viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: "2", strokeLinecap: "round", strokeLinejoin: "round", children: [_jsx("path", { d: "M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z" }), _jsx("path", { d: "M14 2v4a2 2 0 0 0 2 2h4" }), _jsx("path", { d: "M8 13h2" }), _jsx("path", { d: "M14 13h2" }), _jsx("path", { d: "M8 17h2" }), _jsx("path", { d: "M14 17h2" })] }));
export function AssistantView({ fetchWithAuth, isSuperuser, hasAccess, accessLoading, accessDenied = null, onBack, fallbackBackPath = '/dashboard', defaultTitle = 'Asisten', }) {
    const [statusData, setStatusData] = useState(null);
    const [statusLoading, setStatusLoading] = useState(true);
    const [sessionScope, setSessionScope] = useState('all');
    const [sessionsData, setSessionsData] = useState({ sessions: [] });
    const [userList, setUserList] = useState([]);
    const [activeSessionId, setActiveSessionId] = useState(null);
    const [messages, setMessages] = useState([]);
    const [loadingSession, setLoadingSession] = useState(false);
    const [confirmDeleteId, setConfirmDeleteId] = useState(null);
    const [drawerOpen, setDrawerOpen] = useState(false);
    const [prompt, setPrompt] = useState('');
    const [sendingSessionId, setSendingSessionId] = useState(null);
    const [downloadingId, setDownloadingId] = useState(null);
    const [assigning, setAssigning] = useState(false);
    const activeSessionIdRef = useRef(null);
    const didAutoSelectRef = useRef(false);
    useEffect(() => {
        activeSessionIdRef.current = activeSessionId;
    }, [activeSessionId]);
    const loadStatus = useCallback(async () => {
        if (!hasAccess)
            return;
        try {
            const response = await fetchWithAuth({ url: '/api/assistant/status' });
            if (response.ok) {
                setStatusData((await response.json()));
            }
            else {
                setStatusData({ enabled: false });
            }
        }
        catch {
            setStatusData({ enabled: false });
        }
        finally {
            setStatusLoading(false);
        }
    }, [fetchWithAuth, hasAccess]);
    const loadSessions = useCallback(async () => {
        if (!hasAccess)
            return;
        try {
            const response = await fetchWithAuth({ url: `/api/assistant/sessions?scope=${sessionScope}` });
            if (response.ok) {
                setSessionsData((await response.json()));
            }
        }
        catch {
            // Keep current list on transient error.
        }
    }, [fetchWithAuth, hasAccess, sessionScope]);
    const loadUsers = useCallback(async () => {
        if (!isSuperuser)
            return;
        try {
            const response = await fetchWithAuth({ url: '/api/assistant/users' });
            if (response.ok) {
                const data = (await response.json());
                setUserList(data.users ?? []);
            }
        }
        catch {
            // Non-fatal.
        }
    }, [fetchWithAuth, isSuperuser]);
    useEffect(() => {
        if (!hasAccess)
            return;
        void loadStatus();
        void loadUsers();
    }, [hasAccess, loadStatus, loadUsers]);
    useEffect(() => {
        if (!hasAccess)
            return;
        void loadSessions();
    }, [hasAccess, loadSessions]);
    const handleSelectSession = useCallback(async (session) => {
        setActiveSessionId(session.id);
        setDrawerOpen(false);
        setLoadingSession(true);
        try {
            const response = await fetchWithAuth({ url: `/api/assistant/sessions/${session.id}` });
            if (!response.ok) {
                setMessages([{ id: `${Date.now()}-e`, role: 'error', text: 'Gagal memuat riwayat sesi.' }]);
                return;
            }
            const data = (await response.json());
            setMessages((data.messages ?? []).map((m) => ({
                id: String(m.id),
                role: m.role,
                text: m.content,
                durationMs: m.duration_ms,
            })));
        }
        catch {
            setMessages([{ id: `${Date.now()}-e`, role: 'error', text: 'Gagal memuat riwayat sesi.' }]);
        }
        finally {
            setLoadingSession(false);
        }
    }, [fetchWithAuth]);
    const sessions = sessionsData.sessions ?? [];
    useEffect(() => {
        if (didAutoSelectRef.current || activeSessionId !== null || sessions.length === 0)
            return;
        didAutoSelectRef.current = true;
        void handleSelectSession(sessions[0]);
    }, [sessions, activeSessionId, handleSelectSession]);
    if (!accessLoading && !hasAccess) {
        return _jsx(_Fragment, { children: accessDenied });
    }
    const enabled = Boolean(statusData?.enabled);
    const inputDisabled = Boolean(statusData?.input_disabled);
    const sending = sendingSessionId !== null;
    const isSendingInActiveSession = sendingSessionId !== null && sendingSessionId === activeSessionId;
    const canSend = enabled && !inputDisabled && !sending && prompt.trim().length > 0;
    const activeSession = sessions.find((s) => s.id === activeSessionId);
    const activeTitle = activeSession?.title || defaultTitle;
    const showUserCodeBadge = Boolean(sessionsData.is_superuser ?? isSuperuser);
    function handleBack() {
        if (onBack) {
            onBack();
        }
        else if (typeof window !== 'undefined' && window.history.length > 1) {
            window.history.back();
        }
        else if (typeof window !== 'undefined') {
            window.location.href = fallbackBackPath;
        }
    }
    async function handleAssignOwner(targetUserId) {
        if (!activeSessionId || !targetUserId)
            return;
        setAssigning(true);
        try {
            const response = await fetchWithAuth({
                url: `/api/assistant/sessions/${activeSessionId}/owner`,
                method: 'PATCH',
                body: { user_id: targetUserId },
            });
            if (response.ok)
                await loadSessions();
        }
        finally {
            setAssigning(false);
        }
    }
    async function handleNewSession() {
        didAutoSelectRef.current = true;
        setDrawerOpen(false);
        setMessages([]);
        try {
            const response = await fetchWithAuth({ url: '/api/assistant/sessions', method: 'POST' });
            if (response.ok) {
                const data = (await response.json());
                if (data.session?.id) {
                    setActiveSessionId(data.session.id);
                    await loadSessions();
                    return;
                }
            }
        }
        catch {
            // Fallback to unsaved blank session.
        }
        setActiveSessionId(null);
    }
    async function handleDeleteSession(id) {
        setConfirmDeleteId(null);
        const response = await fetchWithAuth({ url: `/api/assistant/sessions/${id}`, method: 'DELETE' });
        if (response.ok) {
            await loadSessions();
            if (activeSessionId === id) {
                setActiveSessionId(null);
                setMessages([]);
            }
        }
    }
    async function handleDownloadExcel(msgId, excelData) {
        setDownloadingId(msgId);
        try {
            const response = await fetchWithAuth({
                url: '/api/assistant/export-excel',
                method: 'POST',
                body: { title: excelData.title, columns: excelData.columns, rows: excelData.rows },
            });
            if (!response.ok)
                return;
            const blob = await response.blob();
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = `${excelData.title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'data-asisten'}.xlsx`;
            document.body.appendChild(a);
            a.click();
            a.remove();
            URL.revokeObjectURL(url);
        }
        finally {
            setDownloadingId(null);
        }
    }
    async function sendPrompt(overrideText) {
        const trimmed = (overrideText ?? prompt).trim();
        if (!trimmed || sending || !enabled || inputDisabled)
            return;
        const requestSessionId = activeSessionId;
        if (!overrideText) {
            setMessages((prev) => [...prev, { id: `${Date.now()}-u`, role: 'user', text: trimmed }]);
            setPrompt('');
        }
        else {
            setMessages((prev) => (prev[prev.length - 1]?.role === 'error' ? prev.slice(0, -1) : prev));
        }
        setSendingSessionId(requestSessionId ?? -1);
        try {
            const response = await fetchWithAuth({
                url: '/api/assistant',
                method: 'POST',
                body: { session_id: requestSessionId ?? 0, prompt: trimmed },
            });
            const payload = (await response.json().catch(() => ({})));
            const stillViewing = activeSessionIdRef.current === requestSessionId;
            if (!response.ok) {
                if (stillViewing) {
                    setMessages((prev) => [
                        ...prev,
                        { id: `${Date.now()}-e`, role: 'error', text: payload.error || payload.detail || 'Permintaan gagal diproses.' },
                    ]);
                }
                return;
            }
            if (payload.session_id && payload.session_id !== requestSessionId && stillViewing) {
                setActiveSessionId(payload.session_id);
            }
            void loadSessions();
            void loadStatus();
            if (stillViewing) {
                setMessages((prev) => [
                    ...prev,
                    { id: `${Date.now()}-a`, role: 'assistant', text: payload.reply || '(Respons kosong)', durationMs: payload.duration_ms },
                ]);
            }
        }
        catch {
            if (activeSessionIdRef.current === requestSessionId) {
                setMessages((prev) => [...prev, { id: `${Date.now()}-e`, role: 'error', text: 'Gagal menghubungi server.' }]);
            }
        }
        finally {
            setSendingSessionId(null);
        }
    }
    function handleSubmit(e) {
        e.preventDefault();
        void sendPrompt();
    }
    function handleKeyDown(e) {
        if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault();
            void sendPrompt();
        }
    }
    const sessionListContent = (_jsxs(_Fragment, { children: [_jsxs("div", { className: "shrink-0 space-y-2 border-b border-gray-200 p-2.5 dark:border-gray-800", children: [!inputDisabled && (_jsxs("button", { type: "button", onClick: () => void handleNewSession(), className: "flex w-full items-center justify-center gap-1.5 rounded-lg border border-gray-200 bg-white px-3 py-2 text-xs font-medium text-gray-800 transition hover:bg-gray-50 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-100 dark:hover:bg-gray-700", children: [_jsx(IconPlus, { className: "h-3.5 w-3.5" }), _jsx("span", { children: "Sesi Baru" })] })), showUserCodeBadge && (_jsxs("div", { className: "grid grid-cols-2 gap-1 rounded-lg bg-gray-100 p-0.5 text-[11px] dark:bg-gray-800", children: [_jsx("button", { type: "button", onClick: () => setSessionScope('all'), className: `rounded-md py-1 font-medium transition ${sessionScope === 'all' ? 'bg-white text-gray-900 shadow-xs dark:bg-gray-700 dark:text-white' : 'text-gray-500 hover:text-gray-700 dark:text-gray-400'}`, children: "Semua" }), _jsx("button", { type: "button", onClick: () => setSessionScope('mine'), className: `rounded-md py-1 font-medium transition ${sessionScope === 'mine' ? 'bg-white text-gray-900 shadow-xs dark:bg-gray-700 dark:text-white' : 'text-gray-500 hover:text-gray-700 dark:text-gray-400'}`, children: "Milik Saya" })] }))] }), _jsx("div", { className: "flex-1 overflow-y-auto p-2", children: sessions.length === 0 ? (_jsx("p", { className: "px-2 py-4 text-center text-xs text-gray-400 dark:text-gray-500", children: "Belum ada riwayat." })) : (_jsx("ul", { className: "space-y-1", children: sessions.map((s) => {
                        const active = s.id === activeSessionId;
                        const confirming = confirmDeleteId === s.id;
                        return (_jsxs("li", { className: "group relative", children: [_jsxs("button", { type: "button", onClick: () => {
                                        setConfirmDeleteId(null);
                                        void handleSelectSession(s);
                                    }, className: `w-full rounded-lg px-2.5 py-2 text-left text-xs transition ${!inputDisabled
                                        ? confirming
                                            ? 'pr-14'
                                            : active
                                                ? 'pr-8 lg:pr-2.5 lg:group-hover:pr-8'
                                                : 'lg:group-hover:pr-8'
                                        : ''} ${active
                                        ? 'bg-brand-50 font-semibold text-brand-700 dark:bg-brand-950/60 dark:text-brand-300'
                                        : 'text-gray-700 hover:bg-gray-100 dark:text-gray-300 dark:hover:bg-gray-800'}`, title: s.title, children: [_jsx("div", { className: "truncate", children: s.title }), showUserCodeBadge && s.user_code && (_jsx("span", { className: "mt-1 inline-block rounded bg-gray-200/80 px-1.5 py-0.5 text-[10px] font-medium text-gray-600 dark:bg-gray-800 dark:text-gray-300", children: s.user_code }))] }), !inputDisabled && (confirming ? (_jsxs("div", { className: "absolute right-1 top-1/2 flex -translate-y-1/2 items-center gap-0.5 rounded-md bg-white/95 p-0.5 shadow-xs dark:bg-gray-900/95", children: [_jsx("button", { type: "button", onClick: () => void handleDeleteSession(s.id), "aria-label": "Konfirmasi hapus", title: "Hapus", className: "flex h-6 w-6 items-center justify-center rounded text-red-600 transition hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-950/50", children: _jsx(IconCheck, {}) }), _jsx("button", { type: "button", onClick: () => setConfirmDeleteId(null), "aria-label": "Batal hapus", title: "Batal", className: "flex h-6 w-6 items-center justify-center rounded text-gray-500 transition hover:bg-gray-100 dark:text-gray-400 dark:hover:bg-gray-800", children: _jsx(IconClose, {}) })] })) : (_jsx("button", { type: "button", onClick: () => setConfirmDeleteId(s.id), "aria-label": "Hapus sesi", title: "Hapus sesi", className: `absolute right-1 top-1/2 flex h-6 w-6 -translate-y-1/2 items-center justify-center rounded-md text-gray-400 transition hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-950/40 dark:hover:text-red-400 ${active ? 'opacity-100 lg:opacity-0 lg:group-hover:opacity-100' : 'pointer-events-none opacity-0 lg:group-hover:pointer-events-auto lg:group-hover:opacity-100'}`, children: _jsx(IconTrash, {}) })))] }, s.id));
                    }) })) })] }));
    return (_jsx("div", { className: "mx-auto flex h-full min-h-0 w-full max-w-5xl flex-col", children: _jsxs("div", { className: "relative flex min-h-0 flex-1 overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm dark:border-gray-800 dark:bg-gray-900", children: [_jsx("aside", { className: "hidden w-56 shrink-0 flex-col border-r border-gray-200 bg-gray-50/60 lg:flex dark:border-gray-800 dark:bg-gray-950/40", children: sessionListContent }), drawerOpen && (_jsxs("div", { className: "fixed inset-0 z-50 flex lg:hidden", children: [_jsx("div", { className: "fixed inset-0 bg-black/40", onClick: () => setDrawerOpen(false) }), _jsxs("aside", { className: "relative z-10 flex h-full w-72 max-w-[82vw] flex-col bg-white shadow-xl dark:bg-gray-900", children: [_jsxs("div", { className: "flex items-center justify-between border-b border-gray-200 px-3 py-2.5 dark:border-gray-800", children: [_jsx("span", { className: "text-sm font-semibold text-gray-900 dark:text-white", children: "Riwayat Sesi" }), _jsx("button", { type: "button", onClick: () => setDrawerOpen(false), "aria-label": "Tutup riwayat", className: "flex h-7 w-7 items-center justify-center rounded-lg text-gray-500 hover:bg-gray-100 dark:text-gray-400 dark:hover:bg-gray-800", children: _jsx(IconClose, {}) })] }), sessionListContent] })] })), _jsxs("div", { className: "flex min-h-0 min-w-0 flex-1 flex-col", children: [_jsxs("div", { className: "flex shrink-0 items-center justify-between gap-2 border-b border-gray-200 px-3 py-2 dark:border-gray-800", children: [_jsxs("div", { className: "flex min-w-0 items-center gap-1.5", children: [_jsx("button", { type: "button", onClick: handleBack, "aria-label": "Kembali", title: "Kembali", className: "flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-gray-500 transition hover:bg-gray-100 hover:text-gray-800 dark:text-gray-400 dark:hover:bg-gray-800 dark:hover:text-white", children: _jsx(IconBack, {}) }), _jsx("button", { type: "button", onClick: () => setDrawerOpen(true), "aria-label": "Riwayat sesi", title: "Riwayat sesi", className: "flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-gray-500 transition hover:bg-gray-100 hover:text-gray-800 lg:hidden dark:text-gray-400 dark:hover:bg-gray-800 dark:hover:text-white", children: _jsx(IconHistory, {}) }), _jsx("h1", { className: "truncate text-sm font-semibold text-gray-900 dark:text-white", children: activeTitle }), showUserCodeBadge && activeSession?.user_code && (_jsx("span", { className: "hidden shrink-0 rounded bg-gray-100 px-1.5 py-0.5 text-[10px] font-medium text-gray-600 sm:inline-block dark:bg-gray-800 dark:text-gray-300", children: activeSession.user_code }))] }), _jsxs("div", { className: "flex shrink-0 items-center gap-1.5", children: [showUserCodeBadge && activeSessionId && userList.length > 0 && (_jsxs("select", { value: activeSession?.user_id ?? '', disabled: assigning, onChange: (e) => {
                                                const id = Number(e.target.value);
                                                if (id > 0)
                                                    void handleAssignOwner(id);
                                            }, "aria-label": "Assign sesi ke user", className: "hidden h-7 max-w-[165px] rounded-md border border-gray-200 bg-white px-2 text-[11px] font-medium text-gray-600 focus:border-brand-500 focus:outline-none disabled:opacity-60 sm:block dark:border-gray-700 dark:bg-gray-800 dark:text-gray-300", children: [_jsx("option", { value: "", children: "Assign ke User..." }), userList.map((u) => {
                                                    const label = u.code || `${u.first_name} ${u.last_name}`.trim();
                                                    return (_jsx("option", { value: u.id, children: u.role ? `${label} (${u.role})` : label }, u.id));
                                                })] })), !statusData?.unlimited && statusData?.daily_quota ? (_jsxs("span", { className: "hidden rounded-full bg-gray-100 px-2 py-0.5 text-[11px] font-medium text-gray-600 sm:inline-block dark:bg-gray-800 dark:text-gray-300", children: [Math.max(0, statusData.daily_quota - (statusData.used_today ?? 0)), "/", statusData.daily_quota] })) : null, !inputDisabled && (_jsx("button", { type: "button", onClick: () => void handleNewSession(), "aria-label": "Sesi baru", title: "Sesi baru", className: "flex h-7 w-7 items-center justify-center rounded-lg text-gray-500 transition hover:bg-gray-100 hover:text-gray-800 lg:hidden dark:text-gray-400 dark:hover:bg-gray-800 dark:hover:text-white", children: _jsx(IconPlus, {}) })), _jsxs("span", { className: `inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-medium ${statusLoading || accessLoading
                                                ? 'bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-300'
                                                : enabled
                                                    ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-400'
                                                    : 'bg-amber-50 text-amber-700 dark:bg-amber-950/60 dark:text-amber-400'}`, children: [_jsx("span", { className: `h-1.5 w-1.5 rounded-full ${statusLoading || accessLoading ? 'bg-gray-400' : enabled ? 'bg-emerald-500' : 'bg-amber-500'}` }), statusLoading || accessLoading ? 'Memeriksa...' : enabled ? 'Aktif' : 'Nonaktif'] })] })] }), !statusLoading && !accessLoading && !enabled && (_jsx("div", { className: "shrink-0 border-b border-amber-200 bg-amber-50 px-4 py-1.5 text-xs font-medium text-amber-800 dark:border-amber-900/60 dark:bg-amber-950/40 dark:text-amber-300", children: "Fitur chat sedang tidak aktif." })), !statusLoading && !accessLoading && enabled && inputDisabled && (_jsx("div", { className: "shrink-0 border-b border-amber-200 bg-amber-50 px-4 py-1.5 text-xs font-medium text-amber-800 dark:border-amber-900/60 dark:bg-amber-950/40 dark:text-amber-300", children: "Untuk mengaktifkan fitur chat, silakan hubungi developer." })), _jsxs("div", { className: "flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto bg-gray-50/70 p-4 dark:bg-gray-950/40", children: [loadingSession ? (_jsx("div", { className: "m-auto text-center text-sm text-gray-500 dark:text-gray-400", children: "Memuat sesi..." })) : messages.length === 0 ? (_jsx("div", { className: "m-auto text-center text-sm text-gray-500 dark:text-gray-400", children: "Belum ada pesan." })) : (messages.map((msg, idx) => {
                                    const parsed = msg.role === 'assistant' ? extractExcelPayload(msg.text) : { cleanText: msg.text, excel: null };
                                    const lastUserText = msg.role === 'error'
                                        ? [...messages.slice(0, idx)].reverse().find((m) => m.role === 'user')?.text
                                        : undefined;
                                    return (_jsxs("div", { className: `group flex flex-col ${msg.role === 'user' ? 'items-end' : 'items-start'}`, children: [_jsxs("div", { className: "flex max-w-[85%] items-center gap-1.5 sm:max-w-[75%]", children: [msg.role === 'user' && !inputDisabled && (_jsx("button", { type: "button", onClick: () => void sendPrompt(msg.text), disabled: !enabled || sending, "aria-label": "Kirim ulang", title: "Kirim ulang", className: "flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-gray-400 opacity-100 transition hover:bg-gray-200/70 hover:text-gray-700 disabled:opacity-40 lg:opacity-0 lg:group-hover:opacity-100 dark:hover:bg-gray-800 dark:hover:text-gray-200", children: _jsx(IconRetry, {}) })), _jsx("div", { className: `min-w-0 whitespace-pre-wrap break-words rounded-2xl px-4 py-2.5 text-sm leading-relaxed ${msg.role === 'user'
                                                            ? 'rounded-br-sm bg-brand-500 text-white shadow-xs'
                                                            : msg.role === 'error'
                                                                ? 'rounded-bl-sm border border-red-200 bg-red-50 text-red-700 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-300'
                                                                : 'rounded-bl-sm border border-gray-200 bg-white text-gray-800 shadow-xs dark:border-gray-800 dark:bg-gray-900 dark:text-gray-100'}`, children: renderMessageBlocks(parsed.cleanText, msg.role === 'user') }), msg.role === 'error' && lastUserText && !inputDisabled && (_jsx("button", { type: "button", onClick: () => void sendPrompt(lastUserText), disabled: !enabled || sending, "aria-label": "Coba lagi", title: "Coba lagi", className: "flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-red-200 bg-white text-red-600 transition hover:bg-red-50 disabled:opacity-40 dark:border-red-900/60 dark:bg-gray-900 dark:text-red-400 dark:hover:bg-red-950/40", children: _jsx(IconRetry, {}) }))] }), parsed.excel && (_jsxs("button", { type: "button", onClick: () => void handleDownloadExcel(msg.id, parsed.excel), disabled: downloadingId === msg.id, className: "mt-1.5 inline-flex items-center gap-1.5 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-medium text-emerald-700 transition hover:bg-emerald-100 disabled:opacity-60 dark:border-emerald-900/60 dark:bg-emerald-950/40 dark:text-emerald-300 dark:hover:bg-emerald-950/70", children: [_jsx(IconSheet, {}), _jsx("span", { children: downloadingId === msg.id ? 'Menyiapkan...' : `Download Excel (${parsed.excel.rows.length} baris)` })] })), msg.durationMs !== undefined && (_jsxs("span", { className: "mt-1 px-1 text-[11px] text-gray-400 dark:text-gray-500", children: [(msg.durationMs / 1000).toFixed(1), "s"] }))] }, msg.id));
                                })), isSendingInActiveSession && (_jsx("div", { className: "flex items-start", children: _jsxs("div", { className: "inline-flex items-center gap-1.5 rounded-2xl rounded-bl-sm border border-gray-200 bg-white px-4 py-3 text-sm text-gray-500 shadow-xs dark:border-gray-800 dark:bg-gray-900 dark:text-gray-400", children: [_jsx("span", { className: "h-1.5 w-1.5 animate-bounce rounded-full bg-gray-400 [animation-delay:-0.3s] dark:bg-gray-500" }), _jsx("span", { className: "h-1.5 w-1.5 animate-bounce rounded-full bg-gray-400 [animation-delay:-0.15s] dark:bg-gray-500" }), _jsx("span", { className: "h-1.5 w-1.5 animate-bounce rounded-full bg-gray-400 dark:bg-gray-500" })] }) }))] }), _jsx("form", { onSubmit: handleSubmit, className: "shrink-0 border-t border-gray-200 bg-white p-2.5 dark:border-gray-800 dark:bg-gray-900", children: _jsxs("div", { className: "flex items-end gap-1.5 rounded-xl border border-gray-300 bg-gray-50/70 p-1 transition focus-within:border-brand-500 focus-within:bg-white focus-within:ring-2 focus-within:ring-brand-500/15 dark:border-gray-700 dark:bg-gray-800/80 dark:focus-within:border-brand-500 dark:focus-within:bg-gray-800", children: [_jsx("textarea", { value: prompt, onChange: (e) => setPrompt(e.target.value), onKeyDown: handleKeyDown, placeholder: inputDisabled ? 'Untuk mengaktifkan fitur chat, silakan hubungi developer.' : 'Tulis pertanyaan...', maxLength: 2000, rows: 1, disabled: !enabled || inputDisabled || sending || accessLoading || statusLoading, className: "max-h-28 min-h-[36px] flex-1 resize-none bg-transparent px-2.5 py-2 text-sm leading-5 text-gray-900 placeholder:text-gray-400 focus:outline-none disabled:cursor-not-allowed disabled:text-gray-500 dark:text-white dark:placeholder:text-gray-500" }), _jsx("button", { type: "submit", disabled: !canSend, "aria-label": "Kirim", title: "Kirim", className: "flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-brand-500 text-white transition hover:bg-brand-600 focus:outline-none focus:ring-2 focus:ring-brand-500/25 disabled:cursor-not-allowed disabled:bg-gray-200 disabled:text-gray-400 dark:disabled:bg-gray-700 dark:disabled:text-gray-500", children: _jsx(IconSend, {}) })] }) })] })] }) }));
}
