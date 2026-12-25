import { useEffect, useRef, useState } from 'react'
import { toPng } from 'html-to-image'
import { capturePage } from './exportTrim'
import { useStore, markReady, refreshStickers } from './store'
import { Editor } from './components/Editor'
import { SourcePanel } from './components/SourcePanel'
import { DiscordPreview } from './components/DiscordPreview'
import { ImportModal } from './components/ImportModal'
import { PhoneChat, dims } from './components/PhoneChat'
import { StylePanel } from './components/StylePanel'
import { SearchBox } from './components/SearchBox'
import './assets/main.css'

export default function App() {
  const previewRef = useRef<HTMLDivElement>(null)
  const pagesRef = useRef<(HTMLDivElement | null)[]>([])
  const [showImport, setShowImport] = useState(false)
  const [showStyle, setShowStyle] = useState(false)
  const [showSearch, setShowSearch] = useState(false)
  const [busy, setBusy] = useState(false)
  const viewStyle = useStore((s) => s.viewStyle)
  const aspect = useStore((s) => s.aspect)
  const hydrate = useStore((s) => s.hydrate)
  const reset = useStore((s) => s.reset)
  const trimPages = useStore((s) => s.trimPages)
  const trimPad = useStore((s) => s.trimPad)
  const trimKeepHeader = useStore((s) => s.trimKeepHeader)
  const cornerRadius = useStore((s) => s.cornerRadius)

  useEffect(() => {
    const load = async (): Promise<void> => {
      const raw = await window.api.loadProject()
      if (raw) {
        const project = JSON.parse(raw)
        const old = project.stickers
        delete project.stickers
        hydrate(project)
        if (Array.isArray(old)) {
          for (const s of old) await window.api.saveSticker(s.name, s.dataUrl)
        }
      }
      markReady()
      await refreshStickers()
    }
    void load()
  }, [hydrate])

  // Ctrl+F mở hộp tìm kiếm
  useEffect(() => {
    const onKey = (e: KeyboardEvent): void => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'f') {
        e.preventDefault()
        setShowSearch(true)
        window.setTimeout(() => document.getElementById('search-input')?.focus(), 0)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  const newChat = (): void => {
    if (
      window.confirm(
        'Xóa toàn bộ tin nhắn, ảnh gốc, người gửi và đưa mọi cài đặt về mặc định?\nHành động này không hoàn tác được.'
      )
    ) {
      setShowSearch(false)
      setShowStyle(false)
      setShowImport(false)
      pagesRef.current = []
      reset()
    }
  }

  const exportPng = async () => {
    if (busy) return
    setBusy(true)
    try {
      if (viewStyle === 'discord') {
        if (!previewRef.current) return
        const url = await toPng(previewRef.current, { pixelRatio: 2, cacheBust: true })
        await window.api.exportPng(url)
        return
      }
      const { W, H } = dims(aspect)
      const ratio = (1920 + 0.001) / Math.max(W, H)
      const nodes = pagesRef.current.filter((n): n is HTMLDivElement => !!n)
      const urls: string[] = []
      for (let i = 0; i < nodes.length; i++) {
        urls.push(
          await capturePage(nodes[i], {
            W,
            H,
            ratio,
            trim: trimPages.includes(i),
            pad: trimPad,
            keepHeader: trimKeepHeader,
            radius: cornerRadius
          })
        )
      }
      if (urls.length === 1) await window.api.exportPng(urls[0])
      else if (urls.length > 1) await window.api.exportPngs(urls)
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="app">
      <header className="bar">
        <b>Local Chat Recreator</b>
        <button onClick={() => setShowStyle((v) => !v)}>Giao diện</button>
        <button onClick={() => setShowImport(true)}>Nhập hội thoại</button>
        <button onClick={() => setShowSearch(true)}>🔍 Tìm (Ctrl+F)</button>
        <button onClick={exportPng} disabled={busy}>
          {busy ? 'Đang xuất...' : 'Xuất PNG'}
        </button>
        <button onClick={newChat} style={{ marginLeft: 'auto' }}>
          🗑 Tạo đoạn chat mới
        </button>
      </header>
      <main className="cols">
        <section>
          <SourcePanel />
        </section>
        <section>
          <Editor />
        </section>
        <section className="preview-wrap">
          {viewStyle === 'discord' ? (
            <DiscordPreview ref={previewRef} />
          ) : (
            <PhoneChat pagesRef={pagesRef} />
          )}
        </section>
      </main>
      {showStyle && <StylePanel onClose={() => setShowStyle(false)} />}
      {showImport && <ImportModal onClose={() => setShowImport(false)} />}
      {showSearch && <SearchBox onClose={() => setShowSearch(false)} />}
    </div>
  )
}
