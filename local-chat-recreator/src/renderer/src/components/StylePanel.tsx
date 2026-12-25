import { useStore, fileToDataUrl, DEFAULT_MARK_TEXT } from '../store'
import type { BgMode, Project } from '../types'

const PRESETS: { name: string; p: Partial<Project> }[] = [
  {
    name: 'Tím hồng neon',
    p: {
      bgMode: 'neon',
      bgColor1: '#ff2bd6',
      bgColor2: '#7c3aed',
      meColor: '#d946ef',
      otherColor: '#2a2140',
      glow: true,
      theme: 'dark'
    }
  },
  {
    name: 'Cyan tím',
    p: {
      bgMode: 'neon',
      bgColor1: '#00e5ff',
      bgColor2: '#7c3aed',
      meColor: '#00b8d9',
      otherColor: '#1b2540',
      glow: true,
      theme: 'dark'
    }
  },
  {
    name: 'Xanh lá huỳnh quang',
    p: {
      bgMode: 'neon',
      bgColor1: '#39ff14',
      bgColor2: '#00e5ff',
      meColor: '#16a34a',
      otherColor: '#10281a',
      glow: true,
      theme: 'dark'
    }
  },
  {
    name: 'Cam lửa',
    p: {
      bgMode: 'neon',
      bgColor1: '#ff6a00',
      bgColor2: '#ff0055',
      meColor: '#ff3d00',
      otherColor: '#33160f',
      glow: true,
      theme: 'dark'
    }
  },
  {
    name: 'Đen',
    p: {
      bgMode: 'solid',
      bgColor1: '#000000',
      meColor: '#0a84ff',
      otherColor: '#262626',
      glow: false,
      theme: 'dark'
    }
  },
  {
    name: 'Messenger sáng',
    p: {
      bgMode: 'solid',
      bgColor1: '#ffffff',
      meColor: '#0084ff',
      otherColor: '#e4e6eb',
      glow: false,
      theme: 'light'
    }
  }
]

export function StylePanel({ onClose }: { onClose: () => void }) {
  const s = useStore()
  const set = s.setSettings

  const pickFile = async (f: File | undefined, key: 'groupAvatar' | 'bgImage'): Promise<void> => {
    if (f) set({ [key]: await fileToDataUrl(f) } as Partial<Project>)
  }

  return (
    <div className="drawer">
      <div className="row">
        <b style={{ flex: 1 }}>Giao diện</b>
        <button onClick={onClose}>Đóng</button>
      </div>

      <div className="fld">
        <span>Kiểu hiển thị</span>
        <select
          value={s.viewStyle}
          onChange={(e) => set({ viewStyle: e.target.value as Project['viewStyle'] })}
        >
          <option value="messenger">Messenger (iPhone)</option>
          <option value="discord">Discord</option>
        </select>
      </div>

      <div className="fld">
        <span>Bo góc ({s.cornerRadius}px)</span>
        <input
          type="range"
          min={0}
          max={80}
          value={s.cornerRadius}
          onChange={(e) => set({ cornerRadius: +e.target.value })}
        />
      </div>
      <div className="fld">
        <span>Bo góc sticker ({s.stickerRadius}%)</span>
        <input
          type="range"
          min={0}
          max={50}
          value={s.stickerRadius}
          onChange={(e) => set({ stickerRadius: +e.target.value })}
        />
      </div>
      <div className="fld">
        <span>Tỷ lệ</span>
        <select
          value={s.aspect}
          onChange={(e) => set({ aspect: e.target.value as Project['aspect'] })}
        >
          <option value="9:16">9:16 dọc (1080×1920)</option>
          <option value="16:9">16:9 ngang (1920×1080)</option>
        </select>
      </div>
      <h4>Xuất ngắn (✂)</h4>
      <div className="fld">
        <span>Khoảng chừa ({s.trimPad}px)</span>
        <input
          type="range"
          min={0}
          max={120}
          value={s.trimPad}
          onChange={(e) => set({ trimPad: +e.target.value })}
        />
      </div>
      <label className="fld">
        <span>Giữ thanh trên (tên nhóm)</span>
        <input
          type="checkbox"
          checked={s.trimKeepHeader}
          onChange={(e) => set({ trimKeepHeader: e.target.checked })}
        />
      </label>
      <div className="fld">
        <span>Phóng to khi xem</span>
        <input
          type="range"
          min={0.3}
          max={1.2}
          step={0.05}
          value={s.zoom}
          onChange={(e) => set({ zoom: +e.target.value })}
        />
      </div>
      <div className="fld">
        <span>Chủ đề thanh trên/dưới</span>
        <select
          value={s.theme}
          onChange={(e) => set({ theme: e.target.value as Project['theme'] })}
        >
          <option value="dark">Tối</option>
          <option value="light">Sáng</option>
        </select>
      </div>
      <div className="fld">
        <span>Cỡ chữ</span>
        <input
          type="number"
          value={s.fontSize}
          onChange={(e) => set({ fontSize: +e.target.value })}
        />
      </div>

      <h4>Nhóm chat</h4>
      <div className="fld">
        <span>Tên nhóm</span>
        <input value={s.groupName} onChange={(e) => set({ groupName: e.target.value })} />
      </div>
      <div className="fld">
        <span>Dòng phụ</span>
        <input value={s.subtitle} onChange={(e) => set({ subtitle: e.target.value })} />
      </div>
      <div className="fld">
        <span>Ảnh nhóm</span>
        <input
          type="file"
          accept="image/*"
          onChange={(e) => pickFile(e.target.files?.[0], 'groupAvatar')}
        />
      </div>
      <div className="fld">
        <span>Người ở bên phải (xanh)</span>
        <select value={s.meId} onChange={(e) => set({ meId: e.target.value })}>
          {s.senders.map((p) => (
            <option key={p.id} value={p.id}>
              {p.username}
            </option>
          ))}
        </select>
      </div>
      <div className="fld">
        <span>Giờ trên thanh trạng thái</span>
        <input
          className="time"
          value={s.statusTime}
          onChange={(e) => set({ statusTime: e.target.value })}
        />
      </div>
      <label className="fld">
        <span>Hiện tên người gửi</span>
        <input
          type="checkbox"
          checked={s.showNames}
          onChange={(e) => set({ showNames: e.target.checked })}
        />
      </label>
      <label className="fld">
        <span>Hiện thanh trạng thái</span>
        <input
          type="checkbox"
          checked={s.showStatus}
          onChange={(e) => set({ showStatus: e.target.checked })}
        />
      </label>
      <label className="fld">
        <span>Hiện ô nhập tin nhắn</span>
        <input
          type="checkbox"
          checked={s.showInput}
          onChange={(e) => set({ showInput: e.target.checked })}
        />
      </label>
      <label className="fld">
        <span>Nhãn bản quyền Mồn Lèo Studio</span>
        <input
          type="checkbox"
          checked={s.showWatermark}
          onChange={(e) => set({ showWatermark: e.target.checked })}
        />
      </label>
      <div className="fld">
        <span>Màu chữ nhãn bản quyền</span>
        <input
          type="color"
          value={s.markColor}
          onChange={(e) => set({ markColor: e.target.value })}
        />
      </div>
      <div className="fld" style={{ alignItems: 'flex-start' }}>
        <span>Nội dung nhãn</span>
        <textarea
          rows={3}
          style={{ width: 150 }}
          value={s.markText}
          onChange={(e) => set({ markText: e.target.value })}
        />
      </div>
      <button onClick={() => set({ markText: DEFAULT_MARK_TEXT })}>Khôi phục nhãn mặc định</button>

      <h4>Nền</h4>
      <div className="presets">
        {PRESETS.map((x) => (
          <button
            key={x.name}
            className="preset"
            style={{
              background: `linear-gradient(135deg, ${x.p.bgColor1}, ${x.p.bgColor2 ?? x.p.bgColor1})`
            }}
            onClick={() => set(x.p)}
          >
            {x.name}
          </button>
        ))}
      </div>
      <div className="fld">
        <span>Nhập ảnh làm nền</span>
        <input
          type="file"
          accept="image/*"
          onChange={async (e) => {
            const f = e.target.files?.[0]
            if (f) set({ bgMode: 'image', bgImage: await fileToDataUrl(f) })
          }}
        />
      </div>
      <div className="fld">
        <span>Kiểu nền</span>
        <select value={s.bgMode} onChange={(e) => set({ bgMode: e.target.value as BgMode })}>
          <option value="neon">Neon (2 vệt sáng)</option>
          <option value="gradient">Gradient</option>
          <option value="solid">Một màu</option>
          <option value="image">Ảnh</option>
        </select>
      </div>
      {s.bgMode !== 'image' && (
        <div className="fld">
          <span>Màu 1</span>
          <input
            type="color"
            value={s.bgColor1}
            onChange={(e) => set({ bgColor1: e.target.value })}
          />
        </div>
      )}
      {(s.bgMode === 'neon' || s.bgMode === 'gradient') && (
        <div className="fld">
          <span>Màu 2</span>
          <input
            type="color"
            value={s.bgColor2}
            onChange={(e) => set({ bgColor2: e.target.value })}
          />
        </div>
      )}
      {s.bgMode === 'gradient' && (
        <div className="fld">
          <span>Góc</span>
          <input
            type="range"
            min={0}
            max={360}
            value={s.bgAngle}
            onChange={(e) => set({ bgAngle: +e.target.value })}
          />
        </div>
      )}
      {s.bgMode === 'image' && (
        <>
          <div className="fld">
            <span>Ảnh nền</span>
            <input
              type="file"
              accept="image/*"
              onChange={(e) => pickFile(e.target.files?.[0], 'bgImage')}
            />
          </div>
          <div className="fld">
            <span>Độ mờ ({s.bgBlur}px)</span>
            <input
              type="range"
              min={0}
              max={40}
              value={s.bgBlur}
              onChange={(e) => set({ bgBlur: +e.target.value })}
            />
          </div>
          <div className="fld">
            <span>Độ tối ({s.bgDim}%)</span>
            <input
              type="range"
              min={0}
              max={80}
              value={s.bgDim}
              onChange={(e) => set({ bgDim: +e.target.value })}
            />
          </div>
          {s.bgImage && <button onClick={() => set({ bgImage: '' })}>Gỡ ảnh nền</button>}
        </>
      )}

      <h4>Bong bóng</h4>
      <div className="fld">
        <span>Màu bong bóng bên phải</span>
        <input type="color" value={s.meColor} onChange={(e) => set({ meColor: e.target.value })} />
      </div>
      <div className="fld">
        <span>Màu bong bóng bên trái</span>
        <input
          type="color"
          value={s.otherColor}
          onChange={(e) => set({ otherColor: e.target.value })}
        />
      </div>
      <label className="fld">
        <span>Phát sáng (glow)</span>
        <input type="checkbox" checked={s.glow} onChange={(e) => set({ glow: e.target.checked })} />
      </label>
      <div className="fld">
        <span>Màu icon thanh trên / ô nhập</span>
        <input
          type="color"
          value={s.iconColor}
          onChange={(e) => set({ iconColor: e.target.value })}
        />
      </div>
      <div className="fld">
        <span>Màu icon cuộc gọi nhỡ</span>
        <input
          type="color"
          value={s.callColor}
          onChange={(e) => set({ callColor: e.target.value })}
        />
      </div>
      <button onClick={() => set({ iconColor: '#0a84ff', callColor: '#ff6b81' })}>
        Khôi phục màu icon
      </button>

      {s.viewStyle === 'discord' && (
        <>
          <h4>Discord</h4>
          <div className="fld">
            <span>Chiều rộng</span>
            <input
              type="number"
              value={s.width}
              onChange={(e) => set({ width: +e.target.value })}
            />
          </div>
          <div className="fld">
            <span>Ngày</span>
            <input
              value={s.date}
              placeholder="20 tháng 12, 2026"
              onChange={(e) => set({ date: e.target.value })}
            />
          </div>
        </>
      )}
    </div>
  )
}
