export const MALE = [
    'Mèo Béo Trầm Cảm',
    'Hoàng Thượng Lắm Lông',
    'Meo Mốc Miệng Rộng',
    'Cậu Út Nhai Dây',
    'Bá Tước Cào Phá',
    'Miu Mũm Mĩm',
    'Sen Trưởng Họ Meo',
    'Mèo Đen Xui Xẻo',
    'Chú Mèo Hay Ngáy',
    'Miu Lì Đòn'
]

export const FEMALE = [
    'Mèo Đanh Đá',
    'Công Chúa Cào Mặt',
    'Miu Mít Ướt',
    'Nữ Hoàng Ngủ Nướng',
    'Bé Mèo Mỏ Hỗn',
    'Miu Đói Bụng',
    'Tiểu Thư Nhe Nanh',
    'Mèo Tam Thể Lắm Chiêu',
    'Miu Nhát Cáy',
    'Bà Trùm Ăn Vạ'
]

export const GROUP_NAME = 'Bọn Mèo Ngáo Đá'

export const EMOJIS = ['🐱', '😺', '😸', '😹', '😻', '😼', '😽', '🙀', '😿', '😾', '🐈', '🐈‍⬛', '🦁', '🐯', '🐾', '🐟']

export const COLORS = [
    '#f2b84b', '#5865f2', '#43b581', '#eb459e', '#ed4245',
    '#3ba5ff', '#fee75c', '#a855f7', '#14b8a6', '#fb923c'
]

// Avatar emoji tràn viền: nền màu + emoji ở giữa (ảnh vuông, hiển thị tròn)
export function emojiAvatar(emoji: string, bg: string): string {
    const size = 256
    const c = document.createElement('canvas')
    c.width = size
    c.height = size
    const ctx = c.getContext('2d')!
    ctx.fillStyle = bg
    ctx.fillRect(0, 0, size, size)
    ctx.font = '150px "Segoe UI Emoji","Apple Color Emoji","Noto Color Emoji",sans-serif'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillText(emoji, size / 2, size / 2 + 8)
    return c.toDataURL('image/png')
}

const shuffle = <T,>(a: T[]): T[] => {
    const r = [...a]
    for (let i = r.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1))
            ;[r[i], r[j]] = [r[j], r[i]]
    }
    return r
}

// Gán ngẫu nhiên biệt danh (không trùng) + emoji + màu cho n người
export function randomCast(n: number): { username: string; avatar: string; color: string }[] {
    const names = shuffle([...MALE, ...FEMALE])
    const colors = shuffle(COLORS)
    return Array.from({ length: n }, (_, i) => {
        const color = colors[i % colors.length]
        const emoji = EMOJIS[Math.floor(Math.random() * 12)]
        return { username: names[i % names.length], avatar: emojiAvatar(emoji, color), color }
    })
}

export const STICKER_EMOJIS = [
    '😂', '🤣', '😭', '🥺', '😡', '😱', '🙄', '😏', '😴', '🤡',
    '❤️', '💔', '👍', '👎', '🙏', '🔥', '💀', '🤦', '🤷', '🥰',
    '😎', '🤔', '😤', '🫡', '🐱', '😹', '🙀', '😿', '🐟', '🍜'
]

// Sticker emoji với nền trong suốt.
export function emojiSticker(emoji: string): string {
    const size = 256
    const c = document.createElement('canvas')
    c.width = size
    c.height = size
    const ctx = c.getContext('2d')!
    ctx.font = '190px "Segoe UI Emoji","Apple Color Emoji","Noto Color Emoji",sans-serif'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillText(emoji, size / 2, size / 2 + 10)
    return c.toDataURL('image/png')
}
