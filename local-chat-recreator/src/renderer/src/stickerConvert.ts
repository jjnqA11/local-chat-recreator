const MAX = 256 // cạnh dài tối đa của sticker

const cache = new Map<string, string>()

function draw(src: CanvasImageSource, w: number, h: number): string {
    if (!w || !h) throw new Error('Kích thước sticker không hợp lệ')
    const k = Math.min(1, MAX / Math.max(w, h))
    const c = document.createElement('canvas')
    c.width = Math.max(1, Math.round(w * k))
    c.height = Math.max(1, Math.round(h * k))
    const ctx = c.getContext('2d')!
    ctx.imageSmoothingQuality = 'high'
    ctx.drawImage(src, 0, 0, c.width, c.height)
    return c.toDataURL('image/png')
}

function fromImage(src: string): Promise<string> {
    return new Promise((res, rej) => {
        const img = new Image()
        img.onload = () => {
            try {
                res(draw(img, img.naturalWidth, img.naturalHeight))
            } catch (e) {
                rej(e)
            }
        }
        img.onerror = () => rej(new Error('image'))
        img.src = src
    })
}

function fromVideo(src: string): Promise<string> {
    return new Promise((res, rej) => {
        const v = document.createElement('video')
        v.muted = true
        v.preload = 'auto'
        const cleanup = (): void => {
            window.clearTimeout(timer)
            v.onloadeddata = null
            v.onseeked = null
            v.onerror = null
            v.removeAttribute('src')
            v.load()
        }
        const finish = (): void => {
            try {
                const out = draw(v, v.videoWidth, v.videoHeight)
                cleanup()
                res(out)
            } catch (e) {
                cleanup()
                rej(e)
            }
        }
        const timer = window.setTimeout(() => {
            cleanup()
            rej(new Error('timeout'))
        }, 8000)
        v.onloadeddata = () => {
            const time = Math.min(0.1, (v.duration || 0.2) / 2)
            if (Number.isFinite(time) && time > 0) v.currentTime = time
            else finish()
        }
        v.onseeked = finish
        v.onerror = () => {
            cleanup()
            rej(new Error('video'))
        }
        v.src = src
    })
}

// Chuyển sticker thành PNG tĩnh, thu nhỏ vừa đoạn chat.
export async function toSticker(name: string, dataUrl: string): Promise<string> {
    const key = name + ':' + dataUrl
    const hit = cache.get(key)
    if (hit) return hit
    const out = dataUrl.startsWith('data:video') ? await fromVideo(dataUrl) : await fromImage(dataUrl)
    cache.set(key, out)
    return out
}
