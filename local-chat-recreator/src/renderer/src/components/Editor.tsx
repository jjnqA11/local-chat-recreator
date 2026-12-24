import { useStore, fileToDataUrl } from '../store'
import { StickerPicker } from './StickerPicker'
import { EMOJIS, FEMALE, GROUP_NAME, MALE, emojiAvatar, randomCast } from '../characters'
import type { Message } from '../types'

const replySummary = (m: Message): string => {
    if (m.type === 'image') return m.sticker ? '[Sticker]' : '[Ảnh]'
    if (m.type === 'voice') return `[Voice] ${m.content}`.trim()
    if (m.type === 'location') return m.title || '[Vị trí]'
    if (m.type === 'call') return m.title || '[Cuộc gọi]'
    return m.content
}

export function Editor() {
    const s = useStore()

    const onAvatar = async (id: string, f?: File) => {
        if (f) s.updateSender(id, { avatar: await fileToDataUrl(f) })
    }
    const onAttach = async (id: string, f?: File) => {
        if (f) s.updateMessage(id, { type: 'image', content: await fileToDataUrl(f), sticker: false })
    }

    const applyCats = () => {
        const cast = randomCast(s.senders.length)
        s.setSettings({ groupName: GROUP_NAME })
        s.senders.forEach((p, i) => s.updateSender(p.id, cast[i]))
    }

    return (
        <div className="editor">
            <h3>Người gửi</h3>
            <button onClick={applyCats}>🐱 Áp dụng bộ mèo (tên nhóm + biệt danh ngẫu nhiên)</button>

            {s.senders.map((p) => (
                <div className="sender-edit" key={p.id}>
                    <div className="row">
                        {p.avatar ? (
                            <img className="sv-av" src={p.avatar} />
                        ) : (
                            <div className="sv-av" style={{ background: p.color }}>
                                {p.username.slice(0, 1).toUpperCase()}
                            </div>
                        )}
                        <input
                            value={p.username}
                            onChange={(e) => s.updateSender(p.id, { username: e.target.value })}
                        />
                        <input
                            type="color"
                            value={p.color}
                            onChange={(e) => s.updateSender(p.id, { color: e.target.value })}
                        />
                    </div>
                    <div className="row">
                        <select
                            value=""
                            onChange={(e) => e.target.value && s.updateSender(p.id, { username: e.target.value })}
                        >
                            <option value="">Chọn biệt danh...</option>
                            <optgroup label="Nam">
                                {MALE.map((n) => (
                                    <option key={n} value={n}>
                                        {n}
                                    </option>
                                ))}
                            </optgroup>
                            <optgroup label="Nữ">
                                {FEMALE.map((n) => (
                                    <option key={n} value={n}>
                                        {n}
                                    </option>
                                ))}
                            </optgroup>
                        </select>
                        <select
                            value=""
                            onChange={(e) =>
                                e.target.value && s.updateSender(p.id, { avatar: emojiAvatar(e.target.value, p.color) })
                            }
                        >
                            <option value="">Avatar emoji...</option>
                            {EMOJIS.map((em) => (
                                <option key={em} value={em}>
                                    {em}
                                </option>
                            ))}
                        </select>
                    </div>
                    <div className="row">
                        <input type="file" accept="image/*" onChange={(e) => onAvatar(p.id, e.target.files?.[0])} />
                        {p.avatar && <button onClick={() => s.updateSender(p.id, { avatar: '' })}>Gỡ avatar</button>}
                    </div>
                </div>
            ))}
            <button onClick={s.addSender}>+ Thêm người</button>

            <h3>Tin nhắn</h3>
            {s.messages.map((m) => (
                <div className="msg-edit" key={m.id} id={`msg-${m.id}`}>
                    <div className="row">
                        <select
                            value={m.senderId}
                            onChange={(e) => s.updateMessage(m.id, { senderId: e.target.value })}
                        >
                            {s.senders.map((p) => (
                                <option key={p.id} value={p.id}>
                                    {p.username}
                                </option>
                            ))}
                        </select>
                        <input
                            className="time"
                            value={m.timestamp}
                            onChange={(e) => s.updateMessage(m.id, { timestamp: e.target.value })}
                        />
                        <button onClick={() => s.moveMessage(m.id, -1)}>↑</button>
                        <button onClick={() => s.moveMessage(m.id, 1)}>↓</button>
                        <button onClick={() => s.removeMessage(m.id)}>✕</button>
                    </div>
                    {m.type === 'text' && (
                        <textarea
                            value={m.content}
                            rows={2}
                            onChange={(e) => s.updateMessage(m.id, { content: e.target.value })}
                        />
                    )}
                    <div className="reply-edit">
                        <select
                            value=""
                            onChange={(e) => {
                                const src = s.messages.find((x) => x.id === e.target.value)
                                if (!src) return
                                s.updateMessage(m.id, {
                                    replyName: s.senders.find((p) => p.id === src.senderId)?.username ?? '',
                                    replyText: replySummary(src)
                                })
                            }}
                        >
                            <option value="">↩ Trả lời tin nhắn...</option>
                            {s.messages.filter((x) => x.id !== m.id).map((x) => (
                                <option key={x.id} value={x.id}>
                                    {s.senders.find((p) => p.id === x.senderId)?.username}: {replySummary(x).slice(0, 40)}
                                </option>
                            ))}
                        </select>
                        {m.replyName || m.replyText ? (
                            <>
                                <input
                                    value={m.replyName ?? ''}
                                    placeholder="Tên người được trả lời"
                                    onChange={(e) => s.updateMessage(m.id, { replyName: e.target.value })}
                                />
                                <textarea
                                    rows={2}
                                    value={m.replyText ?? ''}
                                    placeholder="Nội dung được trích dẫn"
                                    onChange={(e) => s.updateMessage(m.id, { replyText: e.target.value })}
                                />
                                <button onClick={() => s.updateMessage(m.id, { replyName: '', replyText: '' })}>
                                    Bỏ trích dẫn
                                </button>
                            </>
                        ) : (
                            <button onClick={() => s.updateMessage(m.id, { replyName: 'Tên', replyText: 'Nội dung' })}>
                                + Trích dẫn nhập tay
                            </button>
                        )}
                    </div>

                    {m.type === 'image' &&
                        (m.content ? (
                            <img src={m.content} style={{ maxWidth: 160 }} />
                        ) : (
                            <div style={{ opacity: 0.7 }}>[Ảnh trống] {m.sourceImage} — chọn file bên dưới</div>
                        ))}

                    {(m.type === 'text' || m.type === 'image') && (
                        <input type="file" accept="image/*" onChange={(e) => onAttach(m.id, e.target.files?.[0])} />
                    )}
                    {m.type === 'image' && <StickerPicker id={m.id} />}

                    {m.type === 'voice' && (
                        <div className="row">
                            <span>🎤 Voice, thời lượng</span>
                            <input
                                className="time"
                                value={m.content}
                                onChange={(e) => s.updateMessage(m.id, { content: e.target.value })}
                            />
                        </div>
                    )}

                    {m.type === 'location' && (
                        <>
                            <div className="row">
                                <span>📍</span>
                                <input
                                    value={m.title ?? ''}
                                    placeholder="Vị trí trực tiếp"
                                    onChange={(e) => s.updateMessage(m.id, { title: e.target.value })}
                                />
                            </div>
                            <input
                                style={{ width: '100%' }}
                                value={m.content}
                                placeholder="Dòng phụ, ví dụ: Thanh đang chia sẻ"
                                onChange={(e) => s.updateMessage(m.id, { content: e.target.value })}
                            />
                            <div style={{ fontSize: 12, opacity: 0.7 }}>Ảnh bản đồ riêng (không bắt buộc):</div>
                            <input
                                type="file"
                                accept="image/*"
                                onChange={async (e) => {
                                    const f = e.target.files?.[0]
                                    if (f) s.updateMessage(m.id, { media: await fileToDataUrl(f) })
                                }}
                            />
                            {m.media && <button onClick={() => s.updateMessage(m.id, { media: '' })}>Gỡ ảnh bản đồ</button>}
                        </>
                    )}

                    {m.type === 'call' && (
                        <div className="row">
                            <select
                                value={m.title ?? 'Đã nhỡ cuộc gọi thoại'}
                                onChange={(e) => s.updateMessage(m.id, { title: e.target.value })}
                            >
                                <option>Đã nhỡ cuộc gọi thoại</option>
                                <option>Đã nhỡ cuộc gọi video</option>
                            </select>
                            <input
                                className="time"
                                value={m.content}
                                onChange={(e) => s.updateMessage(m.id, { content: e.target.value })}
                            />
                        </div>
                    )}
                </div>
            ))}
            <div className="row wrap">
                <button onClick={() => s.addMessage()}>+ Tin nhắn</button>
                <button onClick={() => s.addMessage({ type: 'voice', content: '0:03' })}>+ 🎤 Voice</button>
                <button
                    onClick={() =>
                        s.addMessage({ type: 'location', title: 'Vị trí trực tiếp', content: 'Đang chia sẻ' })
                    }
                >
                    + 📍 Vị trí
                </button>
                <button
                    onClick={() =>
                        s.addMessage({ type: 'call', title: 'Đã nhỡ cuộc gọi thoại', content: '21:35' })
                    }
                >
                    + 📞 Cuộc gọi nhỡ
                </button>
            </div>
        </div>
    )
}
