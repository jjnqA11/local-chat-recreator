import { useRef, useState } from 'react'
import type { Rect, SourceImage } from '../types'

type Props = {
    source: SourceImage
    onCancel: () => void
    onDone: (rect: Rect) => void
}

export function CropModal({ source, onCancel, onDone }: Props) {
    const imgRef = useRef<HTMLImageElement>(null)
    const [start, setStart] = useState<{ x: number; y: number } | null>(null)
    const [sel, setSel] = useState<Rect | null>(null)

    const pos = (e: React.MouseEvent): { x: number; y: number } => {
        const r = imgRef.current!.getBoundingClientRect()
        return {
            x: Math.max(0, Math.min(r.width, e.clientX - r.left)),
            y: Math.max(0, Math.min(r.height, e.clientY - r.top))
        }
    }

    const confirm = (): void => {
        const img = imgRef.current
        if (!img || !sel || sel.w < 5 || sel.h < 5) return
        const k = img.naturalWidth / img.clientWidth
        onDone({ x: sel.x * k, y: sel.y * k, w: sel.w * k, h: sel.h * k })
    }

    return (
        <div className="modal">
            <div className="modal-box">
                <div className="row">
                    <b>Kéo chuột khoanh vùng ảnh đính kèm</b>
                    <button onClick={confirm} disabled={!sel}>
                        Cắt vùng này
                    </button>
                    <button onClick={onCancel}>Hủy</button>
                </div>
                <div className="modal-scroll">
                    <div
                        className="crop-wrap"
                        onMouseDown={(e) => {
                            e.preventDefault()
                            const p = pos(e)
                            setStart(p)
                            setSel({ x: p.x, y: p.y, w: 0, h: 0 })
                        }}
                        onMouseMove={(e) => {
                            if (!start) return
                            const p = pos(e)
                            setSel({
                                x: Math.min(start.x, p.x),
                                y: Math.min(start.y, p.y),
                                w: Math.abs(p.x - start.x),
                                h: Math.abs(p.y - start.y)
                            })
                        }}
                        onMouseUp={() => setStart(null)}
                    >
                        <img ref={imgRef} src={source.dataUrl} draggable={false} />
                        {sel && (
                            <div
                                className="crop-sel"
                                style={{ left: sel.x, top: sel.y, width: sel.w, height: sel.h }}
                            />
                        )}
                    </div>
                </div>
            </div>
        </div>
    )
}