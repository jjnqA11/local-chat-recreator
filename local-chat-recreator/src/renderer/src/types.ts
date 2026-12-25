export type Sender = {
  id: string
  username: string
  avatar: string
  color: string
  tag?: string
}

export type Rect = { x: number; y: number; w: number; h: number }

export type Message = {
  replyName?: string
  replyText?: string
  sticker?: boolean
  id: string
  senderId: string
  type: 'text' | 'image' | 'voice' | 'location' | 'call'
  content: string
  timestamp: string
  pageBreak?: boolean
  sourceImage?: string
  sourceId?: string
  bounds?: Rect

  title?: string // tiêu đề thẻ vị trí / cuộc gọi
  media?: string // ảnh bản đồ tùy chọn (dataURL)
}

export type SourceImage = { id: string; name: string; dataUrl: string }

export type BgMode = 'solid' | 'gradient' | 'neon' | 'image'

export type Project = {
  stickers: SourceImage[]
  senders: Sender[]
  messages: Message[]
  sources: SourceImage[]
  theme: 'dark' | 'light'
  width: number
  fontSize: number
  date: string
  showWatermark: boolean
  markColor: string
  markText: string

  viewStyle: 'messenger' | 'discord'
  aspect: '9:16' | '16:9'
  groupName: string
  groupAvatar: string
  subtitle: string
  meId: string
  showNames: boolean
  showStatus: boolean
  showInput: boolean
  statusTime: string
  bgMode: BgMode
  bgColor1: string
  bgColor2: string
  bgAngle: number
  bgImage: string
  bgBlur: number
  bgDim: number
  glow: boolean
  iconColor: string
  callColor: string
  meColor: string
  otherColor: string
  zoom: number
  cornerRadius: number
  stickerRadius: number
  trimPages: number[]
  trimPad: number
  trimKeepHeader: boolean
}
