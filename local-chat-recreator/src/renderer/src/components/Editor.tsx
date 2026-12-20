import { useStore, fileToDataUrl } from '../store'
import { EMOJIS, FEMALE, GROUP_NAME, MALE, emojiAvatar, randomCast } from '../characters'

export function Editor() {
    const s = useStore()

    const onAvatar = async (id: string, f?: File) => {
        if (f) s.updateSender(id, { avatar: await fileToDataUrl(f) })
    }
    const onAttach = async (id: string, f?: File) => {
        if (f) s.updateMessage(id, { type: 'image', content: await fileToDataUrl(f) })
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
                    {m.type === 'text' ? (
                        <textarea
                            value={m.content}
                            rows={2}
                            onChange={(e) => s.updateMessage(m.id, { content: e.target.value })}
                        />
                    ) : m.content ? (
                        <img src={m.content} style={{ maxWidth: 160 }} />
                    ) : (
                        <div style={{ opacity: 0.7 }}>[Ảnh trống] {m.sourceImage} — chọn file bên dưới</div>
                    )}
                    <input type="file" accept="image/*" onChange={(e) => onAttach(m.id, e.target.files?.[0])} />
                </div>
            ))}
            <button onClick={() => s.addMessage()}>+ Thêm tin nhắn</button>
        </div>
    )
}