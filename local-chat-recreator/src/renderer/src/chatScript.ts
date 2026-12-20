export type Draft = { label: string; text: string; time: string; isImage: boolean }

const LINE = /^\s*(?:\[(\d{1,2}[:.]\d{2})\]\s*)?([^:：\n]{1,30}?)\s*[:：]\s?(.*)$/
const IMG = /^\[(?:ảnh|anh|hình|hinh|image|img)\]\s*(.*)$/i
const STRICT = /^(?:người|nguoi)\s*\S+$/i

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
        // dọn định dạng markdown mà Gemini hay thêm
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
            const img = body.match(IMG)
            out.push({
                label,
                time: m[1] ? m[1].replace('.', ':') : '',
                isImage: !!img,
                text: img ? img[1].trim() : body
            })
        } else {
            // dòng tiếp theo của tin nhắn trước
            const last = out[out.length - 1]
            if (last && !last.isImage) last.text += '\n' + line.trim()
        }
    }
    return out
}