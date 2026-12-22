export type Draft = {
    label: string
    text: string
    time: string
    isImage: boolean
    kind?: 'voice' | 'location' | 'call'
}

const LINE = /^\s*(?:\[(\d{1,2}[:.]\d{2})\]\s*)?([^:：\n]{1,30}?)\s*[:：]\s?(.*)$/
const STRICT = /^(?:người|nguoi)\s*\S+$/i

// "[xxx] nội dung" ở đầu phần thân tin nhắn
const TAG = /^\[([^\]]{1,30})\]\s*(.*)$/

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

    for (const original of raw.replace(/\r/g, '').split('\n')) {
        const line = original
            .replace(/\*\*/g, '')
            .replace(/^\s*[-*•]\s+/, '')
            .trimEnd()
        if (!line.trim() || line.trim().startsWith('```')) continue

        const m = line.match(LINE)
        const label = m ? m[2].trim() : ''
        const isSpeaker = !!m && (!!m[1] || STRICT.test(label) || known.has(labelKey(label)))

        if (m && isSpeaker) {
            const body = m[3].trim()
            const time = m[1] ? m[1].replace('.', ':') : ''
            const tag = body.match(TAG)
            const kind = tag ? kindOfTag(tag[1]) : null

            if (tag && kind === 'voice') {
                out.push({ label, time, isImage: false, kind: 'voice', text: clock(tag[2]) || '0:03' })
            } else if (tag && kind === 'location') {
                // dòng phụ: bỏ câu "chia sẻ vị trí..." dài dòng, dùng mặc định
                const t = tag[2].trim()
                const generic = /chia se|vi tri|truc tiep/.test(fold(t))
                out.push({ label, time, isImage: false, kind: 'location', text: generic || !t ? 'Đang chia sẻ' : t })
            } else if (tag && kind === 'call') {
                out.push({ label, time, isImage: false, kind: 'call', text: clock(tag[2]) || time })
            } else if (tag && kind === 'image') {
                out.push({ label, time, isImage: true, text: tag[2].trim() })
            } else {
                out.push({ label, time, isImage: false, text: body })
            }
        } else {
            const last = out[out.length - 1]
            if (last && !last.isImage && !last.kind) last.text += '\n' + line.trim()
        }
    }
    return out
}