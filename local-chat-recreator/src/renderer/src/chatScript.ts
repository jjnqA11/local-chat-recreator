export type Draft = {
    label: string
    text: string
    time: string
    isImage: boolean
    kind?: 'voice' | 'location' | 'call'
    replyName?: string
    replyText?: string
}

const LINE = /^\s*(?:\[(\d{1,2}[:.]\d{2})\]\s*)?([^:：\n]{1,30}?)\s*[:：]\s?(.*)$/
// Tên có thể là biệt danh nhiều từ và chưa có trong dự án.
const SPEAKER = /^[\p{L}\p{M}\p{N}][\p{L}\p{M}\p{N} ._'’-]{0,49}$/u

// "[xxx] nội dung" ở đầu phần thân tin nhắn
const TAG = /^\[([^\]]{1,30})\]\s*(.*)$/
const REPLY = /^\[(?:trả lời|tra loi|reply)\s*[:：]?\s*([^|\]]*?)\s*\|\s*([^\]]*)\]\s*(.*)$/i

const fold = (s: string): string =>
    s
        .toLowerCase()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .replace(/đ/g, 'd')

type Kind = 'voice' | 'location' | 'call' | 'image'

function kindOfTag(tag: string): Kind | null {
    const t = fold(tag)
    if (/voice|thoai|ghi am|audio/.test(t) && !/cuoc goi|goi/.test(t)) return 'voice'
    if (/vi tri|location|map|ban do/.test(t)) return 'location'
    if (/goi|call|nho/.test(t)) return 'call'
    if (/anh|hinh|image|img|sticker|nhan dan|gif|photo/.test(t)) return 'image'
    return null
}

// Lấy thời lượng/giờ dạng 0:03, 21:35 trong câu; không có thì trả ''
const clock = (s: string): string => s.match(/\d{1,2}[:.]\d{2}/)?.[0].replace('.', ':') ?? ''

// "Người A" -> "a", "A" -> "a"
export const labelKey = (s: string): string =>
    s
        .normalize('NFC')
        .toLowerCase()
        .replace(/^(?:người|nguoi)\s*/, '')
        .trim()

export function parseChat(raw: string, knownNames: string[]): Draft[] {
    const known = new Set(knownNames.map(labelKey))
    const out: Draft[] = []
    const lines = raw.replace(/\r/g, '').split('\n')
    const fence = lines.findIndex((line) => line.trim().startsWith('```'))
    const input = fence >= 0 && lines.slice(0, fence).every((line) => !line.trim())
        ? lines.slice(fence + 1, (() => {
            const close = lines.findIndex((line, i) => i > fence && line.trim().startsWith('```'))
            return close < 0 ? lines.length : close
        })())
        : lines

    for (const original of input) {
        const line = original
            .replace(/\*\*/g, '')
            .replace(/^\s*[-*•]\s+/, '')
            .trimEnd()
        if (!line.trim() || line.trim().startsWith('```')) continue

        const m = line.match(LINE)
        const label = m ? m[2].trim() : ''
        const isSpeaker = !!m && (!!m[1] || SPEAKER.test(label) || known.has(labelKey(label)))

        if (m && isSpeaker) {
            let body = m[3].trim()
            const rp = body.match(REPLY)
            const replyName = rp?.[1].trim()
            const replyText = rp?.[2].trim()
            if (rp) body = rp[3].trim()
            const time = m[1] ? m[1].replace('.', ':') : ''
            const tag = body.match(TAG)
            const kind = tag ? kindOfTag(tag[1]) : null

            if (tag && kind === 'voice') {
                out.push({ label, time, isImage: false, kind: 'voice', text: clock(tag[2]) || '0:03', replyName, replyText })
            } else if (tag && kind === 'location') {
                // dòng phụ: bỏ câu "chia sẻ vị trí..." dài dòng, dùng mặc định
                const t = tag[2].trim()
                const generic = /chia se|vi tri|truc tiep/.test(fold(t))
                out.push({ label, time, isImage: false, kind: 'location', text: generic || !t ? 'Đang chia sẻ' : t, replyName, replyText })
            } else if (tag && kind === 'call') {
                out.push({ label, time, isImage: false, kind: 'call', text: clock(tag[2]) || time, replyName, replyText })
            } else if (tag && kind === 'image') {
                out.push({ label, time, isImage: true, text: tag[2].trim(), replyName, replyText })
            } else {
                out.push({ label, time, isImage: false, text: body, replyName, replyText })
            }
        } else {
            const last = out[out.length - 1]
            if (last && !last.isImage && !last.kind) last.text += '\n' + line.trim()
        }
    }
    return out
}
