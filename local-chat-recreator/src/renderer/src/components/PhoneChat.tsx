import { useCallback, useLayoutEffect, useRef, useState } from 'react'
import type { CSSProperties, MutableRefObject } from 'react'
import { useStore } from '../store'
import type { Message, Project, Sender } from '../types'

// Kích thước logic của iPhone 7 Plus: 414x736 (xuất ra 1080x1920)
export const dims = (a: Project['aspect']): { W: number; H: number } =>
    a === '9:16' ? { W: 414, H: 736 } : { W: 736, H: 414 }

const STATUS_H = 20
const HEADER_H = 54
const INPUT_H = 50
const PAD_X = 10
const PAD_Y = 8
const SAFETY = 24

const lum = (hex: string): number => {
    const h = hex.replace('#', '')
    const n = parseInt(h.length === 3 ? h.split('').map((c) => c + c).join('') : h.slice(0, 6), 16)
    return (0.299 * ((n >> 16) & 255) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255)) / 255
}
const textOn = (bg: string): string => (lum(bg) > 0.6 ? '#111' : '#fff')

export function bgStyle(s: Project): CSSProperties {
    switch (s.bgMode) {
        case 'solid':
            return { background: s.bgColor1 }
        case 'gradient':
            return { background: `linear-gradient(${s.bgAngle}deg, ${s.bgColor1}, ${s.bgColor2})` }
        case 'neon':
            return {
                background: `radial-gradient(circle at 15% 12%, ${s.bgColor1}cc 0%, transparent 55%), radial-gradient(circle at 85% 88%, ${s.bgColor2}cc 0%, transparent 55%), #07070f`
            }
        case 'image':
            return s.bgImage
                ? { backgroundImage: `url(${s.bgImage})`, backgroundSize: 'cover', backgroundPosition: 'center' }
                : { background: '#000' }
    }
}

type Ctx = {
    senders: Sender[]
    meId: string
    showNames: boolean
    glow: boolean
    meColor: string
    otherColor: string
    timeColor: string
    nameColor: string
}

function Row({
    m,
    prev,
    next,
    timePrev,
    ctx
}: {
    m: Message
    prev?: Message
    next?: Message
    timePrev?: Message
    ctx: Ctx
}) {
    const s = ctx.senders.find((x) => x.id === m.senderId)
    if (!s) return <div />
    const me = m.senderId === ctx.meId
    const sameAsPrev = !!prev && prev.senderId === m.senderId
    const sameAsNext = !!next && next.senderId === m.senderId
    const showTime = !!m.timestamp && (!timePrev || timePrev.timestamp !== m.timestamp)

    const bg = me ? ctx.meColor : ctx.otherColor
    const r = 18
    const rs = 5
    const radius = me
        ? `${r}px ${sameAsPrev ? rs : r}px ${sameAsNext ? rs : r}px ${r}px`
        : `${sameAsPrev ? rs : r}px ${r}px ${r}px ${sameAsNext ? rs : r}px`

    const avatar = s.avatar ? (
        <img className="ph-av" src={s.avatar} />
    ) : (
        <div className="ph-av" style={{ background: s.color }}>
            {s.username.slice(0, 1).toUpperCase()}
        </div>
    )

    return (
        <div style={{ paddingTop: showTime ? 10 : sameAsPrev ? 2 : 8 }}>
            {showTime && (
                <div className="ph-time" style={{ color: ctx.timeColor }}>
                    {m.timestamp}
                </div>
            )}
            <div className={`ph-row ${me ? 'me' : ''}`}>
                {!me && <div className="ph-av-col">{!sameAsNext ? avatar : null}</div>}
                <div className="ph-col">
                    {!me && ctx.showNames && !sameAsPrev && (
                        <div className="ph-name" style={{ color: ctx.nameColor }}>
                            {s.username}
                        </div>
                    )}
                    {m.type === 'text' ? (
                        <div
                            className="ph-bubble"
                            style={{
                                background: bg,
                                color: textOn(bg),
                                borderRadius: radius,
                                boxShadow: ctx.glow ? `0 0 12px ${bg}` : undefined
                            }}
                        >
                            {m.content || ' '}
                        </div>
                    ) : m.content ? (
                        <img className="ph-img" src={m.content} />
                    ) : (
                        <div className="ph-img-ph">[Ảnh] {m.sourceImage}</div>
                    )}
                </div>
            </div>
        </div>
    )
}

const IC = {
    back: 'M15.41 7.41L14 6l-6 6 6 6 1.41-1.41L10.83 12z',
    phone:
        'M6.62 10.79c1.44 2.83 3.76 5.14 6.59 6.59l2.2-2.2c.27-.27.67-.36 1.02-.24 1.12.37 2.33.57 3.57.57.55 0 1 .45 1 1V20c0 .55-.45 1-1 1-9.39 0-17-7.61-17-17 0-.55.45-1 1-1h3.5c.55 0 1 .45 1 1 0 1.25.2 2.45.57 3.57.11.35.03.74-.25 1.02l-2.2 2.2z',
    video: 'M17 10.5V7c0-.55-.45-1-1-1H4c-.55 0-1 .45-1 1v10c0 .55.45 1 1 1h12c.55 0 1-.45 1-1v-3.5l4 4v-11l-4 4z',
    info: 'M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm1 15h-2v-6h2v6zm0-8h-2V7h2v2z',
    plus: 'M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm5 11h-4v4h-2v-4H7v-2h4V7h2v4h4v2z',
    like: 'M1 21h4V9H1v12zm22-11c0-1.1-.9-2-2-2h-6.31l.95-4.57.03-.32c0-.41-.17-.79-.44-1.06L14.17 1 7.59 7.59C7.22 7.95 7 8.45 7 9v10c0 1.1.9 2 2 2h9c.83 0 1.54-.5 1.84-1.22l3.02-7.05c.09-.23.14-.47.14-.73v-2z'
}
const Icon = ({ d, size = 24 }: { d: string; size?: number }) => (
    <svg className="ph-ico" viewBox="0 0 24 24" width={size} height={size}>
        <path d={d} />
    </svg>
)

export function PhoneChat({
    pagesRef
}: {
    pagesRef: MutableRefObject<(HTMLDivElement | null)[]>
}) {
    const st = useStore()
    const { messages, senders, theme, fontSize, aspect } = st
    const { W, H } = dims(aspect)
    const avail =
        H - (st.showStatus ? STATUS_H : 0) - HEADER_H - (st.showInput ? INPUT_H : 0) - PAD_Y * 2 - SAFETY

    const measureRef = useRef<HTMLDivElement>(null)
    const [pages, setPages] = useState<number[][]>([[]])

    const ctx: Ctx = {
        senders,
        meId: st.meId,
        showNames: st.showNames,
        glow: st.glow,
        meColor: st.meColor,
        otherColor: st.otherColor,
        timeColor: theme === 'dark' ? '#ffffffaa' : '#65676b',
        nameColor: theme === 'dark' ? '#ffffffb3' : '#65676b'
    }

    // Đo chiều cao từng tin nhắn rồi xếp vào từng trang
    const compute = useCallback(() => {
        const box = measureRef.current
        if (!box) return
        const hs = Array.from(box.children).map((c) => (c as HTMLElement).offsetHeight)
        const out: number[][] = []
        let cur: number[] = []
        let used = 0
        hs.forEach((h, i) => {
            if (cur.length && used + h > avail) {
                out.push(cur)
                cur = []
                used = 0
            }
            cur.push(i)
            used += h
        })
        out.push(cur)
        const next = out.length ? out : [[]]
        setPages((prev) => (JSON.stringify(prev) === JSON.stringify(next) ? prev : next))
    }, [avail])

    useLayoutEffect(() => {
        compute()
    }, [compute, messages, senders, fontSize, st.showNames, st.meId, W])

    // ảnh tải xong làm đổi chiều cao -> đo lại
    useLayoutEffect(() => {
        const box = measureRef.current
        if (!box) return
        const ro = new ResizeObserver(() => compute())
        ro.observe(box)
        return () => ro.disconnect()
    }, [compute])

    pagesRef.current = pagesRef.current.slice(0, pages.length)

    const initial = (st.groupName || '?').slice(0, 1).toUpperCase()

    return (
        <>
            {/* vùng đo (ẩn) */}
            <div ref={measureRef} className="ph-measure" style={{ width: W - PAD_X * 2, fontSize }}>
                {messages.map((m, i) => (
                    <Row key={m.id} m={m} prev={messages[i - 1]} next={messages[i + 1]} timePrev={messages[i - 1]} ctx={ctx} />
                ))}
            </div>

            <div className="ph-zoom" style={{ zoom: st.zoom }}>
                {pages.map((idxs, pi) => (
                    <div className="ph-wrap" key={pi}>
                        <div className="ph-label">
                            Ảnh {pi + 1}/{pages.length}
                        </div>
                        <div
                            ref={(el) => {
                                pagesRef.current[pi] = el
                            }}
                            className={`ph-page ph-${theme}`}
                            style={{ width: W, height: H, fontSize, borderRadius: st.cornerRadius, ...bgStyle(st) }}
                        >
                            {st.showStatus && (
                                <div className="ph-bar ph-status" style={{ height: STATUS_H }}>
                                    <span>••••○ Viettel</span>
                                    <b>{st.statusTime}</b>
                                    <span>100% ▮</span>
                                </div>
                            )}
                            <div className="ph-bar ph-header" style={{ height: HEADER_H }}>
                                <Icon d={IC.back} size={30} />
                                {st.groupAvatar ? (
                                    <img className="ph-hav" src={st.groupAvatar} />
                                ) : (
                                    <div className="ph-hav">{initial}</div>
                                )}
                                <div className="ph-htext">
                                    <div className="ph-hname">{st.groupName}</div>
                                    {st.subtitle && <div className="ph-hsub">{st.subtitle}</div>}
                                </div>
                                <Icon d={IC.phone} />
                                <Icon d={IC.video} />
                                <Icon d={IC.info} />
                            </div>

                            <div className="ph-body" style={{ padding: `${PAD_Y}px ${PAD_X}px` }}>
                                {idxs.filter((i) => messages[i]).map((i, k, arr) => (
                                    <Row
                                        key={messages[i].id}
                                        m={messages[i]}
                                        prev={k > 0 ? messages[arr[k - 1]] : undefined}
                                        next={k < arr.length - 1 ? messages[arr[k + 1]] : undefined}
                                        timePrev={messages[i - 1]}
                                        ctx={ctx}
                                    />
                                ))}
                            </div>

                            {st.showWatermark && (
                                <div className="ph-mark" style={{ bottom: st.showInput ? INPUT_H + 2 : 2 }}>
                                    This chat was produced by Mồn Lèo Studio. Copyright belongs to Mồn Lèo Studio.
                                </div>
                            )}
                            {st.showInput && (
                                <div className="ph-bar ph-input" style={{ height: INPUT_H }}>
                                    <Icon d={IC.plus} />
                                    <div className="ph-pill">Aa</div>
                                    <Icon d={IC.like} />
                                </div>
                            )}
                        </div>
                    </div>
                ))}
            </div>
        </>
    )
}