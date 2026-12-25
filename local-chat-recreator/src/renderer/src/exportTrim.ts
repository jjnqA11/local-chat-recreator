import { toPng } from 'html-to-image'

type Opts = {
  W: number
  H: number
  ratio: number
  trim: boolean
  pad: number
  keepHeader: boolean
  radius: number
}

// Vertical position of el relative to node, accumulated through offsetTop.
function topIn(el: HTMLElement, node: HTMLElement): number {
  let y = 0
  let e: HTMLElement | null = el
  while (e && e !== node) {
    y += e.offsetTop
    e = e.offsetParent as HTMLElement | null
  }
  return y
}

// Convert the visible position back to the page's logical coordinates.
// getBoundingClientRect includes the preview's CSS zoom, so undo that scale.
// function visualTopIn(el: HTMLElement, node: HTMLElement): number {
//   const nodeRect = node.getBoundingClientRect()
//   const elRect = el.getBoundingClientRect()
//   const scale = nodeRect.height ? node.offsetHeight / nodeRect.height : 1
//   return (elRect.top - nodeRect.top) * scale
// }

const loadImg = (src: string): Promise<HTMLImageElement> =>
  new Promise((res, rej) => {
    const i = new Image()
    i.onload = () => res(i)
    i.onerror = rej
    i.src = src
  })

export async function capturePage(node: HTMLDivElement, o: Opts): Promise<string> {
  const shot = (): Promise<string> =>
    toPng(node, { pixelRatio: o.ratio, cacheBust: true, width: o.W, height: o.H })

  const body = node.querySelector('.ph-body') as HTMLElement | null
  const first = body?.firstElementChild as HTMLElement | null
  const last = body?.lastElementChild as HTMLElement | null
  if (!o.trim || !body || !first || !last) return shot()

  const mark = node.querySelector('.ph-mark') as HTMLElement | null
  const saved = mark ? { top: mark.style.top, bottom: mark.style.bottom } : null

  try {
    const lastBottom = topIn(last, node) + last.offsetHeight
    let bottom = lastBottom + o.pad
    if (mark) {
      // Move the watermark just below the last message while capturing.
      mark.style.bottom = 'auto'
      mark.style.top = `${lastBottom + 6}px`
      bottom = lastBottom + 6 + mark.offsetHeight + o.pad / 2
    }
    const top = o.keepHeader ? 0 : topIn(body, node)
    bottom = Math.min(o.H, bottom)

    const full = await loadImg(await shot())
    const k = o.ratio
    const sy = Math.round(top * k)
    const sh = Math.max(1, Math.round((bottom - top) * k))
    const c = document.createElement('canvas')
    c.width = full.naturalWidth
    c.height = sh
    const ctx = c.getContext('2d')!

    // Apply the configured corner radius to the cropped image.
    const r = Math.min(o.radius * k, c.width / 2, c.height / 2)
    if (r > 0) {
      ctx.beginPath()
      ctx.roundRect(0, 0, c.width, c.height, r)
      ctx.clip()
    }
    ctx.drawImage(full, 0, sy, full.naturalWidth, sh, 0, 0, c.width, sh)
    return c.toDataURL('image/png')
  } finally {
    if (mark && saved) {
      mark.style.top = saved.top
      mark.style.bottom = saved.bottom
    }
  }
}
