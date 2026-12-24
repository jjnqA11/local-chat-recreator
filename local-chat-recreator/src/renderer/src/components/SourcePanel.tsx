import { useState } from 'react'
import { nanoid } from 'nanoid'
import { useStore, fileToDataUrl } from '../store'
import { analyzeImage, dropOverlap, loadImage } from '../ocr'
import { CropModal } from './CropModal'
import type { Rect, SourceImage } from '../types'
import { labelKey } from '../chatScript'

export function SourcePanel() {
    const st = useStore()
    const { sources, senders, addSources, removeSource, addMessages, removeMessagesBySource } = st

    const [headerCut, setHeaderCut] = useState(12)
    const [footerCut, setFooterCut] = useState(10)
    const [swap, setSwap] = useState(false)
    const [busy, setBusy] = useState(false)
    const [status, setStatus] = useState('')
    const [cropping, setCropping] = useState<SourceImage | null>(null)

    // Người A = bên phải, Người B = bên trái (có thể đảo)
    const rightId = swap ? senders[1]?.id : senders[0]?.id
    const leftId = swap ? senders[0]?.id : senders[1]?.id

    const onFiles = async (files: FileList | File[]) => {
        const list = [...files]
            .filter((f) => /image\/(png|jpe?g|webp)/.test(f.type))
            .sort((a, b) => a.name.localeCompare(b.name, undefined, { numeric: true }))
        const items = await Promise.all(
            list.map(async (f) => ({ id: nanoid(), name: f.name, dataUrl: await fileToDataUrl(f) }))
        )
        addSources(items)
    }

    const run = async (list: SourceImage[]) => {
        if (busy || !rightId || !leftId) return
        setBusy(true)
        try {
            for (let i = 0; i < list.length; i++) {
                const src = list[i]
                setStatus(`Ảnh ${i + 1}/${list.length}: ${src.name}`)
                removeMessagesBySource(src.id)
                const found = await analyzeImage(src, {
                    headerCut,
                    footerCut,
                    rightSenderId: rightId,
                    leftSenderId: leftId,
                    status: (s) => setStatus(`Ảnh ${i + 1}/${list.length}: ${s}`)
                })
                // Gán tên trích dẫn cho người gửi tin gốc.
                const state = useStore.getState()
                const named = [...state.senders]
                const previous = [...state.messages]
                const replacements = new Map<string, string>()
                const normalizeQuote = (text: string): string =>
                    text.normalize('NFC').toLowerCase().replace(/\s+/g, ' ').trim()
                const isDefault = (name: string): boolean => /^(người|nguoi)\s*\S*$/i.test(name)
                for (const message of found) {
                    const name = message.replyName?.trim()
                    if (name) {
                        const quote = normalizeQuote(message.replyText ?? '')
                        const original = quote.length >= 8
                            ? [...previous].reverse().find((m) => m.type === 'text' &&
                                normalizeQuote(m.content).includes(quote))
                            : undefined
                        const candidateId = original?.senderId ??
                            (message.senderId === rightId ? leftId : rightId)
                        const index = named.findIndex((s) => s.id === candidateId)
                        if (index >= 0 && isDefault(named[index].username)) {
                            const existing = named.find((s) => labelKey(s.username) === labelKey(name))
                            if (existing && existing.id !== candidateId) {
                                replacements.set(candidateId, existing.id)
                            } else {
                                named[index] = { ...named[index], username: name }
                            }
                        }
                    }
                    previous.push(message)
                }
                const remap = (m: (typeof found)[number]) => ({
                    ...m,
                    senderId: replacements.get(m.senderId) ?? m.senderId
                })
                if (replacements.size || named.some((s, index) => s !== state.senders[index])) {
                    state.setSettings({ senders: named, messages: state.messages.map(remap) })
                }
                const current = useStore.getState().messages
                addMessages(dropOverlap(current, found.map(remap)))
            }
            setStatus('Xong. Kiểm tra và sửa lại ở cột giữa.')
        } catch (e) {
            console.error(e)
            setStatus('Lỗi OCR: ' + (e instanceof Error ? e.message : String(e)))
        } finally {
            setBusy(false)
        }
    }

    const onCrop = async (rect: Rect) => {
        if (!cropping || !rightId || !leftId) return
        const img = await loadImage(cropping.dataUrl)
        const c = document.createElement('canvas')
        c.width = Math.round(rect.w)
        c.height = Math.round(rect.h)
        c.getContext('2d')!.drawImage(img, rect.x, rect.y, rect.w, rect.h, 0, 0, c.width, c.height)
        const center = rect.x + rect.w / 2
        const senderId = center > img.naturalWidth / 2 ? rightId : leftId
        st.insertCropped(cropping.id, cropping.name, rect, c.toDataURL('image/png'), senderId)
        setCropping(null)
    }

    return (
        <div
            className="sources"
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => {
                e.preventDefault()
                onFiles(e.dataTransfer.files)
            }}
        >
            <h3>Ảnh gốc</h3>
            <label className="drop">
                Kéo thả hoặc chọn nhiều ảnh
                <input
                    hidden
                    type="file"
                    multiple
                    accept="image/png,image/jpeg,image/webp"
                    onChange={(e) => e.target.files && onFiles(e.target.files)}
                />
            </label>

            <div className="ocr-box">
                <label>
                    Bỏ thanh trên (%)
                    <input type="number" value={headerCut} min={0} max={50}
                        onChange={(e) => setHeaderCut(+e.target.value)} />
                </label>
                <label>
                    Bỏ thanh dưới (%)
                    <input type="number" value={footerCut} min={0} max={50}
                        onChange={(e) => setFooterCut(+e.target.value)} />
                </label>
                <label>
                    <input type="checkbox" checked={swap} onChange={(e) => setSwap(e.target.checked)} />
                    Đảo: phải = Người B
                </label>
                <button disabled={busy || sources.length === 0} onClick={() => run(sources)}>
                    {busy ? 'Đang xử lý...' : 'Phân tích tất cả ảnh'}
                </button>
                {status && <div className="status">{status}</div>}
            </div>

            {sources.map((s) => (
                <div key={s.id} className="src">
                    <div className="src-name">{s.name}</div>
                    <img src={s.dataUrl} />
                    <div className="row wrap">
                        <button disabled={busy} onClick={() => run([s])}>Phân tích ảnh này</button>
                        <button onClick={() => setCropping(s)}>Cắt ảnh đính kèm</button>
                        <button onClick={() => { removeMessagesBySource(s.id); removeSource(s.id) }}>Xóa</button>
                    </div>
                </div>
            ))}

            {cropping && (
                <CropModal source={cropping} onCancel={() => setCropping(null)} onDone={onCrop} />
            )}
        </div>
    )
}

