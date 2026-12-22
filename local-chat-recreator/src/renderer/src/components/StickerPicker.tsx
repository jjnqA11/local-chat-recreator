import { useState } from 'react'
import { useStore, refreshStickers } from '../store'
import { STICKER_EMOJIS, emojiSticker } from '../characters'

export function StickerPicker({ id }: { id: string }) {
    const stickers = useStore((s) => s.stickers)
    const updateMessage = useStore((s) => s.updateMessage)
    const [open, setOpen] = useState(false)

    const pick = (content: string): void => {
        updateMessage(id, { type: 'image', content, sticker: true })
        setOpen(false)
    }

    const importFiles = async (): Promise<void> => {
        await window.api.importStickers()
        await refreshStickers()
    }

    return (
        <div>
            <button onClick={() => setOpen((v) => !v)} aria-expanded={open}>😀 Chọn sticker / icon</button>
            {open && (
                <div className="stk-pop">
                    <div className="stk-title">Emoji</div>
                    <div className="stk-grid">
                        {STICKER_EMOJIS.map((e) => (
                            <button key={e} className="stk-item" onClick={() => pick(emojiSticker(e))}>{e}</button>
                        ))}
                    </div>
                    <div className="stk-title">Sticker trong thư mục ({stickers.length})</div>
                    <div className="stk-grid">
                        {stickers.map((s) => (
                            <button key={s.id} className="stk-item" title={s.name} onClick={() => pick(s.dataUrl)}>
                                <img src={s.dataUrl} alt={s.name} />
                            </button>
                        ))}
                        {stickers.length === 0 && (
                            <div style={{ opacity: 0.6, fontSize: 12 }}>
                                Thư mục đang trống. Bấm "Mở thư mục" rồi chép sticker vào.
                            </div>
                        )}
                    </div>
                    <div className="row wrap" style={{ marginTop: 8 }}>
                        <button onClick={() => window.api.openStickerDir()}>📂 Mở thư mục</button>
                        <button onClick={importFiles}>+ Nhập file</button>
                        <button onClick={() => refreshStickers()}>🔄 Làm mới</button>
                    </div>
                </div>
            )}
        </div>
    )
}
