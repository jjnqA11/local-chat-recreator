import { useState } from 'react'
import { useStore } from '../store'

export function InsertBar({ afterId }: { afterId: string | null }) {
  const insertAfter = useStore((s) => s.insertAfter)
  const [open, setOpen] = useState(false)

  const add = (m: Parameters<typeof insertAfter>[1]): void => {
    insertAfter(afterId, m)
    setOpen(false)
  }

  if (!open)
    return (
      <div className="ins-bar">
        <button className="ins-btn" onClick={() => setOpen(true)} title="Chèn tin nhắn ở đây">
          ➕ chèn
        </button>
      </div>
    )

  return (
    <div className="ins-bar open">
      <button onClick={() => add({})}>Tin nhắn</button>
      <button onClick={() => add({ type: 'voice', content: '0:03' })}>🎤 Voice</button>
      <button
        onClick={() =>
          add({ type: 'location', title: 'Vị trí trực tiếp', content: 'Đang chia sẻ' })
        }
      >
        📍 Vị trí
      </button>
      <button
        onClick={() => add({ type: 'call', title: 'Đã nhỡ cuộc gọi thoại', content: '21:35' })}
      >
        📞 Gọi nhỡ
      </button>
      <button onClick={() => setOpen(false)}>✕</button>
    </div>
  )
}
