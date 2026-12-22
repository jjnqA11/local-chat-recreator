import { forwardRef } from 'react'
import { useStore } from '../store'

export const DiscordPreview = forwardRef<HTMLDivElement>(function DiscordPreview(_, ref) {
    const { messages, senders, theme, width, fontSize, date, showWatermark, cornerRadius, markColor } = useStore()
    const bySender = (id: string) => senders.find((s) => s.id === id)

    return (
        <div
            ref={ref}
            className={`dc dc-${theme}`}
            style={{ width, fontSize, borderRadius: cornerRadius, overflow: 'hidden' }}
        >
            {date && (
                <div className="dc-date">
                    <span>{date}</span>
                </div>
            )}
            {messages.map((m, i) => {
                const s = bySender(m.senderId)
                if (!s) return null
                const prev = messages[i - 1]
                const grouped = prev && prev.senderId === m.senderId && prev.timestamp === m.timestamp
                return (
                    <div key={m.id} className={`dc-msg ${grouped ? 'grouped' : ''}`}>
                        {!grouped &&
                            (s.avatar ? (
                                <img className="dc-avatar" src={s.avatar} />
                            ) : (
                                <div className="dc-avatar dc-avatar-ph" style={{ background: s.color }}>
                                    {s.username.slice(0, 1).toUpperCase()}
                                </div>
                            ))}
                        <div className="dc-body">
                            {!grouped && (
                                <div className="dc-head">
                                    <span className="dc-name" style={{ color: s.color }}>
                                        {s.username}
                                    </span>
                                    <span className="dc-time">{m.timestamp}</span>
                                </div>
                            )}
                            {m.type === 'text' ? (
                                <div className="dc-text">{m.content}</div>
                            ) : m.type === 'image' ? (
                                m.content ? (
                                    <img className="dc-img" src={m.content} />
                                ) : (
                                    <div className="dc-img-ph">[Ảnh] {m.sourceImage}</div>
                                )
                            ) : (
                                <div className="dc-img-ph">
                                    [{m.type}] {m.title} {m.content}
                                </div>
                            )}
                        </div>
                    </div>
                )
            })}
            {showWatermark && (
                <div className="dc-mark" style={{ color: markColor }}>
                    This chat was produced by Mồn Lèo Studio. Copyright belongs to Mồn Lèo Studio.
                </div>
            )}        </div>
    )
})
