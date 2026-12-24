import { useMemo, useState } from 'react'
import { nanoid } from 'nanoid'
import { useStore } from '../store'
import { labelKey, parseChat } from '../chatScript'
import { COLORS, randomCast } from '../characters'
import type { Message, Sender } from '../types'

const isDefaultName = (n: string): boolean => /^(người|nguoi)\s*\S*$/i.test(n.trim())

export function ImportModal({ onClose }: { onClose: () => void }) {
    const senders = useStore((s) => s.senders)
    const importChat = useStore((s) => s.importChat)
    const updateSender = useStore((s) => s.updateSender)

    const [text, setText] = useState('')
    const [defTime, setDefTime] = useState('12:00')
    const [replace, setReplace] = useState(true)
    const [auto, setAuto] = useState(true)
    const [map, setMap] = useState<Record<string, string>>({})

    const drafts = useMemo(
        () => parseChat(text, senders.flatMap((s) => [s.username, s.tag ?? ''])),
        [text, senders]
    )

    const labels = useMemo(() => {
        const m = new Map<string, string>()
        for (const d of drafts) {
            const k = labelKey(d.label)
            if (!m.has(k)) m.set(k, d.label)
        }
        return [...m.entries()]
    }, [drafts])

    const defaultFor = (key: string): string =>
        senders.find((s) => s.tag === key || labelKey(s.username) === key)?.id ?? 'new'

    const doImport = (): void => {
        const created: Sender[] = []
        const idFor: Record<string, string> = {}
        const nameOf: Record<string, string> = {}
        const replyNames = new Map<string, string>()
        for (const d of drafts) {
            if (d.replyName) replyNames.set(labelKey(d.replyName), d.replyName.trim())
        }
        const cast = randomCast(labels.length + senders.length)
        const usedNames = new Set(senders.filter((s) => !isDefaultName(s.username)).map((s) => s.username))
        let ci = 0
        const nextCast = (): ReturnType<typeof randomCast>[number] => {
            let c = cast[ci++ % cast.length]
            let guard = 0
            while (usedNames.has(c.username) && guard++ < cast.length) c = cast[ci++ % cast.length]
            usedNames.add(c.username)
            return c
        }

        for (const [key, label] of labels) {
            const manual = map[key]
            const choice = manual ?? defaultFor(key)

            if (choice === 'new') {
                const quotedName = replyNames.get(key)
                const c = auto && isDefaultName(label) && !quotedName ? nextCast() : null
                const s: Sender = {
                    id: nanoid(),
                    tag: key,
                    username: quotedName ?? c?.username ?? label,
                    avatar: c?.avatar ?? '',
                    color: c?.color ?? COLORS[(senders.length + created.length) % COLORS.length]
                }
                created.push(s)
                idFor[key] = s.id
                nameOf[key] = s.username
            } else {
                idFor[key] = choice
                const ex = senders.find((s) => s.id === choice)
                nameOf[key] = ex?.username ?? label
                if (manual === undefined && ex && ex.tag === key && !isDefaultName(label) &&
                    labelKey(ex.username) !== key) {
                    updateSender(ex.id, { username: label })
                    nameOf[key] = label
                    continue
                }
                // người có sẵn mà còn tên mặc định và chưa có avatar -> đặt biệt danh ngẫu nhiên
                if (manual === undefined && ex && isDefaultName(ex.username) && !ex.avatar && (auto || replyNames.has(key))) {
                    const c = replyNames.has(key) ? { username: replyNames.get(key)! } : nextCast()
                    updateSender(ex.id, c)
                    nameOf[key] = c.username
                }
            }
        }

        // Người chỉ xuất hiện trong phần trích dẫn vẫn có tên riêng trong danh sách.
        for (const [key, name] of replyNames) {
            if (nameOf[key]) continue
            const existing = senders.find((s) => labelKey(s.username) === key)
            if (existing) {
                nameOf[key] = existing.username
                continue
            }
            created.push({
                id: nanoid(),
                tag: key,
                username: name,
                avatar: '',
                color: COLORS[(senders.length + created.length) % COLORS.length]
            })
            nameOf[key] = name
        }

        let last = defTime
        const msgs: Message[] = drafts.map((d) => {
            const t = d.time || last
            last = t
            return {
                id: nanoid(),
                senderId: idFor[labelKey(d.label)],
                type: d.kind ?? (d.isImage ? 'image' : 'text'),
                content: d.kind ? d.text : d.isImage ? '' : d.text,
                title:
                    d.kind === 'location'
                        ? 'Vị trí trực tiếp'
                        : d.kind === 'call'
                            ? 'Đã nhỡ cuộc gọi thoại'
                            : undefined,
                sourceImage: d.isImage && d.text ? d.text : undefined,
                timestamp: t,
                replyName: d.replyName ? (nameOf[labelKey(d.replyName)] ?? d.replyName) : undefined,
                replyText: d.replyText || undefined
            }
        })
        importChat(created, msgs, replace)
        onClose()
    }

    return (
        <div className="modal">
            <div className="modal-box imp">
                <div className="row">
                    <b>Nhập hội thoại từ văn bản</b>
                    <button onClick={doImport} disabled={drafts.length === 0}>
                        Nhập {drafts.length} tin nhắn
                    </button>
                    <button onClick={onClose}>Hủy</button>
                </div>

                <textarea
                    className="imp-text"
                    value={text}
                    placeholder={'[14:02] Người A: Xin chào\nNgười B: Chào bạn\nNgười A: [ảnh] ảnh chuyển khoản'}
                    onChange={(e) => setText(e.target.value)}
                />

                <div className="row wrap">
                    <label>
                        Giờ mặc định{' '}
                        <input className="time" value={defTime} onChange={(e) => setDefTime(e.target.value)} />
                    </label>
                    <label>
                        <input type="checkbox" checked={replace} onChange={(e) => setReplace(e.target.checked)} />{' '}
                        Thay thế tin nhắn hiện có
                    </label>
                    <label>
                        <input type="checkbox" checked={auto} onChange={(e) => setAuto(e.target.checked)} />{' '}
                        Tự đặt biệt danh mèo ngẫu nhiên
                    </label>
                </div>

                {labels.length > 0 && (
                    <div>
                        <div className="imp-title">Gán người gửi</div>
                        {labels.map(([key, label]) => (
                            <div className="row" key={key}>
                                <span className="imp-label">{label}</span>
                                <span>→</span>
                                <select
                                    value={map[key] ?? defaultFor(key)}
                                    onChange={(e) => setMap({ ...map, [key]: e.target.value })}
                                >
                                    {senders.map((s) => (
                                        <option key={s.id} value={s.id}>
                                            {s.username}
                                        </option>
                                    ))}
                                    <option value="new">+ Tạo người mới</option>
                                </select>
                            </div>
                        ))}
                    </div>
                )}
            </div>
        </div>
    )
}
