import { useState } from 'react'
import { nanoid } from 'nanoid'
import { useStore, fileToDataUrl } from '../store'
import { analyzeImage, dropOverlap, loadImage } from '../ocr'
import { CropModal } from './CropModal'
import type { Rect, SourceImage } from '../types'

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
                const current = useStore.getState().messages
                addMessages(dropOverlap(current, found))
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

