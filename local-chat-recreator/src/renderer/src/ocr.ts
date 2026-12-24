import { createWorker, type Worker } from 'tesseract.js'
import { nanoid } from 'nanoid'
import type { Message, SourceImage } from './types'

let worker: Worker | null = null
let onStatus: ((s: string) => void) | undefined

async function getWorker(): Promise<Worker> {
    if (!worker) {
        worker = await createWorker('vie', 1, {
            logger: (m) => {
                if (onStatus) onStatus(`${m.status} ${Math.round((m.progress ?? 0) * 100)}%`)
            }
        })
    }
    return worker
}

export function loadImage(src: string): Promise<HTMLImageElement> {
    return new Promise((res, rej) => {
        const img = new Image()
        img.onload = () => res(img)
        img.onerror = rej
        img.src = src
    })
}

export type AnalyzeOptions = {
    headerCut: number
    footerCut: number
    rightSenderId: string
    leftSenderId: string
    minConf?: number // độ tin cậy tối thiểu (mặc định 45)
    status?: (s: string) => void
}

type Box = { x0: number; y0: number; x1: number; y1: number }
type Line = Box & { text: string; conf: number }

// Tìm vạch màu dọc bên trái tên và nội dung trích dẫn.
function findReplyBlocks(lines: Line[], base: HTMLCanvasElement, scale: number): {
    skip: Set<number>
    replies: Map<number, { name: string; text: string }>
} {
    const skip = new Set<number>()
    const replies = new Map<number, { name: string; text: string }>()
    const pixels = base.getContext('2d')!.getImageData(0, 0, base.width, base.height).data
    const blueAt = (x: number, y: number): boolean => {
        const px = Math.round(x * scale)
        const py = Math.round(y * scale)
        if (px < 0 || py < 0 || px >= base.width || py >= base.height) return false
        const i = (py * base.width + px) * 4
        return pixels[i + 2] > 85 && pixels[i + 2] > pixels[i] * 1.3 && pixels[i + 2] > pixels[i + 1] * 1.05
    }
    const coverage = (x: number, y0: number, y1: number): number => {
        let hits = 0
        let count = 0
        for (let y = y0; y <= y1; y += 1) {
            if (blueAt(x, y)) hits++
            count++
        }
        return count ? hits / count : 0
    }
    for (let i = 0; i + 2 < lines.length; i++) {
        const name = lines[i]
        const quote = lines[i + 1]
        const h = name.y1 - name.y0
        if (h < 4 || name.text.length > 40 || name.text.startsWith('@') ||
            quote.y0 - name.y1 > h * 1.2 || Math.abs(quote.x0 - name.x0) > h) continue
        let barX: number | undefined
        for (let x = Math.max(0, name.x0 - h * 1.5); x < name.x0 - h * 0.1; x += 0.5) {
            if (coverage(x, name.y0, quote.y1) >= 0.65 &&
                coverage(x, name.y0, name.y1) >= 0.5 && coverage(x, quote.y0, quote.y1) >= 0.5) {
                barX = x
                break
            }
        }
        if (barX === undefined) continue
        let end = i + 1
        while (end + 1 < lines.length - 1 && end < i + 3 &&
            lines[end + 1].y0 - lines[end].y1 <= h * 1.2 &&
            coverage(barX, lines[end + 1].y0, lines[end + 1].y1) >= 0.5) end++
        const body = end + 1
        if (body >= lines.length || lines[body].y0 - lines[end].y1 > h * 2) continue
        for (let j = i; j <= end; j++) skip.add(j)
        replies.set(body, { name: name.text.trim(), text: lines.slice(i + 1, end + 1).map((l) => l.text).join('\n') })
        i = end
    }
    return { skip, replies }
}

const TIME_RE = /^\d{1,2}[:.]\d{2}$/

// ---------- xử lý ảnh ----------
function makeCanvas(w: number, h: number): HTMLCanvasElement {
    const c = document.createElement('canvas')
    c.width = Math.max(1, Math.round(w))
    c.height = Math.max(1, Math.round(h))
    return c
}

function otsu(hist: number[], total: number): number {
    let sum = 0
    for (let i = 0; i < 256; i++) sum += i * hist[i]
    let sumB = 0
    let wB = 0
    let best = 0
    let thr = 127
    for (let t = 0; t < 256; t++) {
        wB += hist[t]
        if (!wB) continue
        const wF = total - wB
        if (!wF) break
        sumB += t * hist[t]
        const mB = sumB / wB
        const mF = (sum - sumB) / wF
        const between = wB * wF * (mB - mF) * (mB - mF)
        if (between > best) {
            best = between
            thr = t
        }
    }
    return thr
}

function iou(a: Box, b: Box): number {
    const x0 = Math.max(a.x0, b.x0)
    const y0 = Math.max(a.y0, b.y0)
    const x1 = Math.min(a.x1, b.x1)
    const y1 = Math.min(a.y1, b.y1)
    const inter = Math.max(0, x1 - x0) * Math.max(0, y1 - y0)
    const area = (r: Box): number => (r.x1 - r.x0) * (r.y1 - r.y0)
    const uni = area(a) + area(b) - inter
    return uni > 0 ? inter / uni : 0
}

// Cắt một dòng, phóng to, đảo màu thành chữ đen nền trắng.
// Trả về null nếu vùng này không giống "chữ trên nền phẳng" (tức là nhiễu).
function prepLine(src: HTMLCanvasElement, box: Box): HTMLCanvasElement | null {
    const h = box.y1 - box.y0
    const padX = h * 0.4
    const padY = h * 0.25
    const sx = Math.max(0, box.x0 - padX)
    const sy = Math.max(0, box.y0 - padY)
    const sw = Math.min(src.width, box.x1 + padX) - sx
    const sh = Math.min(src.height, box.y1 + padY) - sy
    if (sw < 4 || sh < 4) return null

    const k = Math.max(1, 56 / sh)
    const c = makeCanvas(sw * k, sh * k)
    const ctx = c.getContext('2d', { willReadFrequently: true })!
    ctx.imageSmoothingQuality = 'high'
    ctx.drawImage(src, sx, sy, sw, sh, 0, 0, c.width, c.height)

    const img = ctx.getImageData(0, 0, c.width, c.height)
    const d = img.data
    const n = c.width * c.height
    const gray = new Uint8Array(n)
    const hist = new Array(256).fill(0)
    for (let i = 0; i < n; i++) {
        const g = Math.round(0.299 * d[i * 4] + 0.587 * d[i * 4 + 1] + 0.114 * d[i * 4 + 2])
        gray[i] = g
        hist[g]++
    }
    const t = otsu(hist, n)
    let nLow = 0
    let sumLow = 0
    let sumHigh = 0
    for (let i = 0; i < n; i++) {
        if (gray[i] <= t) {
            nLow++
            sumLow += gray[i]
        } else sumHigh += gray[i]
    }
    const nHigh = n - nLow
    if (!nLow || !nHigh) return null
    const sep = sumHigh / nHigh - sumLow / nLow
    const lowFrac = nLow / n
    const minority = Math.min(lowFrac, 1 - lowFrac)
    // ngưỡng đã nới so với bản trước
    if (sep < 35 || minority < 0.03 || minority > 0.55) return null

    const textIsDark = lowFrac <= 0.5
    const border = 14
    const out = makeCanvas(c.width + border * 2, c.height + border * 2)
    const octx = out.getContext('2d')!
    octx.fillStyle = '#fff'
    octx.fillRect(0, 0, out.width, out.height)
    const o = octx.getImageData(border, border, c.width, c.height)
    for (let i = 0; i < n; i++) {
        const isText = textIsDark ? gray[i] <= t : gray[i] > t
        const v = isText ? 0 : 255
        o.data[i * 4] = v
        o.data[i * 4 + 1] = v
        o.data[i * 4 + 2] = v
        o.data[i * 4 + 3] = 255
    }
    octx.putImageData(o, border, border)
    return out
}

function plausible(text: string, conf: number): boolean {
    const t = text.replace(/\s/g, '')
    if (t.length < 1) return false
    const letters = (t.match(/[\p{L}\p{N}]/gu) ?? []).length
    if (letters / t.length < 0.6) return false
    if (t.length <= 2 && conf < 70) return false
    if (t.length <= 3 && conf < 55) return false
    return true
}

type RawWord = {
    text: string
    confidence: number
    bbox: { x0: number; y0: number; x1: number; y1: number }
}

// Tìm các từ, rồi tự ghép các từ sát nhau thành dòng.
// Cách này không bao giờ gộp chữ của hai bong bóng đứng cách xa nhau.
async function findWords(canvas: HTMLCanvasElement): Promise<Box[]> {
    const w = await getWorker()
    await w.setParameters({ tessedit_pageseg_mode: '11' as never })
    const { data } = await w.recognize(canvas)
    const words = ((data as unknown as { words?: RawWord[] }).words ?? []) as RawWord[]
    return words
        .filter((x) => {
            const h = x.bbox.y1 - x.bbox.y0
            const wd = x.bbox.x1 - x.bbox.x0
            return h >= 8 && wd >= 6 && x.confidence >= 15
        })
        .map((x) => ({ x0: x.bbox.x0, y0: x.bbox.y0, x1: x.bbox.x1, y1: x.bbox.y1 }))
}

function groupWords(words: Box[]): Box[] {
    const sorted = [...words].sort((a, b) => a.y0 - b.y0 || a.x0 - b.x0)
    const groups: Box[] = []
    for (const w of sorted) {
        const h = w.y1 - w.y0
        let target: Box | null = null
        for (const g of groups) {
            const gh = g.y1 - g.y0
            const overlap = Math.min(g.y1, w.y1) - Math.max(g.y0, w.y0)
            if (overlap < 0.5 * Math.min(h, gh)) continue
            const gap = Math.max(0, Math.max(w.x0 - g.x1, g.x0 - w.x1))
            if (gap < 1.4 * Math.max(h, gh)) {
                target = g
                break
            }
        }
        if (target) {
            target.x0 = Math.min(target.x0, w.x0)
            target.y0 = Math.min(target.y0, w.y0)
            target.x1 = Math.max(target.x1, w.x1)
            target.y1 = Math.max(target.y1, w.y1)
        } else {
            groups.push({ ...w })
        }
    }
    return groups
}

export async function analyzeImage(src: SourceImage, opt: AnalyzeOptions): Promise<Message[]> {
    onStatus = opt.status
    const minConf = opt.minConf ?? 45
    const img = await loadImage(src.dataUrl)
    const W = img.naturalWidth
    const H = img.naturalHeight

    const scale = Math.min(4, Math.max(1, 1800 / W))
    const base = makeCanvas(W * scale, H * scale)
    base.getContext('2d')!.drawImage(img, 0, 0, base.width, base.height)

    const normal = makeCanvas(base.width, base.height)
    const nctx = normal.getContext('2d')!
    nctx.filter = 'grayscale(1) contrast(1.3)'
    nctx.drawImage(base, 0, 0)

    const inverted = makeCanvas(base.width, base.height)
    const ictx = inverted.getContext('2d')!
    ictx.filter = 'grayscale(1) invert(1) contrast(1.3)'
    ictx.drawImage(base, 0, 0)

    // Lượt 1: tìm từ trên ảnh thường và ảnh đảo màu
    opt.status?.('Đang tìm vùng chữ (1/2)...')
    const w1 = await findWords(normal)
    opt.status?.('Đang tìm vùng chữ (2/2)...')
    const w2 = await findWords(inverted)

    // bỏ từ trùng nhau giữa hai lượt
    const allWords: Box[] = []
    for (const b of [...w1, ...w2].sort(
        (a, c) => (c.x1 - c.x0) * (c.y1 - c.y0) - (a.x1 - a.x0) * (a.y1 - a.y0)
    )) {
        if (!allWords.some((x) => iou(x, b) > 0.4)) allWords.push(b)
    }
    const cands = groupWords(allWords)

    // Lượt 2: lọc nhiễu và đọc lại từng dòng
    const w = await getWorker()
    await w.setParameters({ tessedit_pageseg_mode: '7' as never })
    const yMin = (H * opt.headerCut) / 100
    const yMax = H - (H * opt.footerCut) / 100

    const lines: Line[] = []
    const timeAt: { y: number; t: string }[] = []
    let done = 0
    for (const b of cands) {
        done++
        opt.status?.(`Đọc dòng ${done}/${cands.length}`)
        const oy0 = b.y0 / scale
        const oy1 = b.y1 / scale
        if (oy0 < yMin || oy1 > yMax) continue
        const prepared = prepLine(base, b)
        if (!prepared) continue
        const { data } = await w.recognize(prepared)
        const text = data.text.replace(/\s+/g, ' ').trim()
        if (!text) continue
        const ln: Line = {
            text,
            conf: data.confidence,
            x0: b.x0 / scale,
            y0: oy0,
            x1: b.x1 / scale,
            y1: oy1
        }
        if (TIME_RE.test(text)) {
            timeAt.push({ y: ln.y0, t: text.replace('.', ':') })
            continue
        }
        if (ln.conf < minConf || !plausible(text, ln.conf)) continue
        lines.push(ln)
    }

    // bỏ dòng trùng vị trí, giữ dòng có độ tin cậy cao hơn
    lines.sort((a, b) => b.conf - a.conf)
    const uniq: Line[] = []
    for (const l of lines) {
        if (!uniq.some((u) => iou(u, l) > 0.3)) uniq.push(l)
    }
    uniq.sort((a, b) => a.y0 - b.y0)
    timeAt.sort((a, b) => a.y - b.y)
    const { skip, replies } = findReplyBlocks(uniq, base, scale)

    // Gộp dòng thành tin nhắn, xác định người gửi theo trái/phải
    const msgs: Message[] = []
    let currentTime = ''
    let cur: { side: 'left' | 'right'; lines: Line[]; reply?: { name: string; text: string } } | null = null
    const flush = (): void => {
        if (!cur) return
        const x0 = Math.min(...cur.lines.map((l) => l.x0))
        const y0 = Math.min(...cur.lines.map((l) => l.y0))
        const x1 = Math.max(...cur.lines.map((l) => l.x1))
        const y1 = Math.max(...cur.lines.map((l) => l.y1))
        const t = [...timeAt].reverse().find((x) => x.y <= y0)?.t ?? currentTime
        if (t) currentTime = t
        msgs.push({
            id: nanoid(),
            senderId: cur.side === 'right' ? opt.rightSenderId : opt.leftSenderId,
            type: 'text',
            content: cur.lines.map((l) => l.text).join('\n'),
            replyName: cur.reply?.name,
            replyText: cur.reply?.text,
            timestamp: currentTime || '12:00',
            sourceId: src.id,
            sourceImage: src.name,
            bounds: { x: x0, y: y0, w: x1 - x0, h: y1 - y0 }
        })
        cur = null
    }

    for (let i = 0; i < uniq.length; i++) {
        if (skip.has(i)) {
            flush()
            continue
        }
        const l = uniq[i]
        const side: 'left' | 'right' = W - l.x1 < l.x0 ? 'right' : 'left'
        const lh = l.y1 - l.y0
        const prev = cur?.lines[cur.lines.length - 1]
        if (cur && prev && !replies.has(i) && cur.side === side && l.y0 - prev.y1 < lh * 0.6) {
            cur.lines.push(l)
        } else {
            flush()
            cur = { side, lines: [l], reply: replies.get(i) }
        }
    }
    flush()
    return msgs
}

// Bỏ phần đầu của lô mới nếu trùng với phần cuối của tin nhắn đã có
export function dropOverlap(existing: Message[], incoming: Message[]): Message[] {
    const norm = (m: Message): string => `${m.senderId}|${m.type}|${m.content.toLowerCase().trim()}`
    const texts = existing.filter((m) => m.type === 'text')
    const max = Math.min(texts.length, incoming.length)
    for (let k = max; k > 0; k--) {
        const tail = texts.slice(texts.length - k).map(norm)
        const head = incoming.slice(0, k).map(norm)
        if (tail.every((v, i) => v === head[i])) return incoming.slice(k)
    }
    return incoming
}
