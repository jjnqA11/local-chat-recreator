import { useEffect, useMemo, useRef, useState } from 'react'
import { useStore } from '../store'

// bỏ dấu để gõ không dấu vẫn tìm được
const fold = (s: string): string =>
    s
        .toLowerCase()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .replace(/đ/g, 'd')

export function SearchBox({ onClose }: { onClose: () => void }) {
    const messages = useStore((s) => s.messages)
    const senders = useStore((s) => s.senders)
    const [q, setQ] = useState('')
    const [active, setActive] = useState(0)
    const inputRef = useRef<HTMLInputElement>(null)

    useEffect(() => {
        inputRef.current?.focus()
        inputRef.current?.select()
    }, [])

    const results = useMemo(() => {
        const k = fold(q.trim())
        if (!k) return []
        const out: { id: string; no: number; who: string; text: string }[] = []
        messages.forEach((m, i) => {
            const who = senders.find((s) => s.id === m.senderId)?.username ?? '?'
            const body =
                m.type === 'text'
                    ? m.content
                    : m.type === 'image'
                        ? `[Ảnh] ${m.sourceImage ?? ''}`
                        : `[${m.type}] ${m.title ?? ''} ${m.content}`
            if (fold(body).includes(k) || fold(who).includes(k)) {
                out.push({ id: m.id, no: i + 1, who, text: body })
            }
        })
        return out.slice(0, 60)
    }, [q, messages, senders])

    const go = (id: string): void => {
        const el = document.getElementById('msg-' + id)
        if (!el) return
        el.scrollIntoView({ block: 'center', behavior: 'smooth' })
        el.classList.remove('flash')
        void el.offsetWidth // chạy lại hiệu ứng nếu bấm lại cùng một tin
        el.classList.add('flash')
        window.setTimeout(() => el.classList.remove('flash'), 1800)
    }

    const onKey = (e: React.KeyboardEvent): void => {
        if (e.key === 'Escape') onClose()
        else if (e.key === 'ArrowDown') {
            e.preventDefault()
            setActive((a) => Math.min(results.length - 1, a + 1))
        } else if (e.key === 'ArrowUp') {
            e.preventDefault()
            setActive((a) => Math.max(0, a - 1))
        } else if (e.key === 'Enter' && results[active]) go(results[active].id)
    }

    return (
        <div className="search-box">
            <div className="row">
                <input
                    id="search-input"
                    ref={inputRef}
                    value={q}
                    placeholder="Tìm tin nhắn... (Esc để đóng)"
                    onChange={(e) => {
                        setQ(e.target.value)
                        setActive(0)
                    }}
                    onKeyDown={onKey}
                />
                <button onClick={onClose}>✕</button>
            </div>
            {q.trim() && <div className="search-count">{results.length} kết quả</div>}
            <div className="search-list">
                {results.map((r, i) => (
                    <div
                        key={r.id}
                        className={`search-item ${i === active ? 'active' : ''}`}
                        onClick={() => {
                            setActive(i)
                            go(r.id)
                        }}
                    >
                        <div className="search-who">
                            #{r.no} · {r.who}
                        </div>
                        <div className="search-text">{r.text.replace(/\n/g, ' ').slice(0, 90)}</div>
                    </div>
                ))}
            </div>
        </div>
    )
}