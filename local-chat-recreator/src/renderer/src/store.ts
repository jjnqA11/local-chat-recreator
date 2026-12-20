import { create } from 'zustand'
import { nanoid } from 'nanoid'
import type { Message, Project, Rect, Sender, SourceImage } from './types'

const initial: Project = {
    senders: [
        { id: 'a', tag: 'a', username: 'Người A', avatar: '', color: '#f2b84b' },
        { id: 'b', tag: 'b', username: 'Người B', avatar: '', color: '#5865f2' }
    ],

    messages: [],
    sources: [],
    theme: 'dark',
    width: 640,
    fontSize: 16,
    date: '',
    showWatermark: true,

    viewStyle: 'messenger',
    aspect: '9:16',
    groupName: 'Bọn Mèo Ngáo Đá',
    groupAvatar: '',
    subtitle: 'Đang hoạt động',
    meId: 'a',
    showNames: true,
    showStatus: true,
    showInput: true,
    statusTime: '9:41',
    bgMode: 'neon',
    bgColor1: '#ff2bd6',
    bgColor2: '#7c3aed',
    bgAngle: 160,
    bgImage: '',
    glow: true,
    meColor: '#d946ef',
    otherColor: '#2a2140',
    zoom: 0.8,
    cornerRadius: 36,
}

type State = Project & {
    hydrate: (p: Partial<Project>) => void
    addSources: (s: SourceImage[]) => void
    removeSource: (id: string) => void
    addMessage: (m?: Partial<Message>) => void
    addMessages: (list: Message[]) => void
    importChat: (newSenders: Sender[], newMessages: Message[], replace: boolean) => void
    removeMessagesBySource: (sourceId: string) => void
    insertCropped: (
        sourceId: string,
        sourceName: string,
        rect: Rect,
        dataUrl: string,
        senderId: string
    ) => void
    updateMessage: (id: string, patch: Partial<Message>) => void
    removeMessage: (id: string) => void
    moveMessage: (id: string, dir: -1 | 1) => void
    updateSender: (id: string, patch: Partial<Sender>) => void
    addSender: () => void
    setSettings: (patch: Partial<Project>) => void
    reset: () => void
}

export const useStore = create<State>((set) => ({
    ...initial,
    hydrate: (p) => set({ ...p }),
    addSources: (s) => set((st) => ({ sources: [...st.sources, ...s] })),
    removeSource: (id) => set((st) => ({ sources: st.sources.filter((x) => x.id !== id) })),
    addMessage: (m = {}) =>
        set((st) => ({
            messages: [
                ...st.messages,
                {
                    id: nanoid(),
                    senderId: st.messages.at(-1)?.senderId ?? st.senders[0].id,
                    type: 'text',
                    content: '',
                    timestamp: st.messages.at(-1)?.timestamp ?? '12:00',
                    ...m
                }
            ]
        })),
    addMessages: (list) => set((st) => ({ messages: [...st.messages, ...list] })),
    importChat: (newSenders, newMessages, replace) =>
        set((st) => ({
            senders: [...st.senders, ...newSenders],
            messages: replace ? newMessages : [...st.messages, ...newMessages]
        })),
    removeMessagesBySource: (sourceId) =>
        set((st) => ({ messages: st.messages.filter((m) => m.sourceId !== sourceId) })),
    insertCropped: (sourceId, sourceName, rect, dataUrl, senderId) =>
        set((st) => {
            const cy = rect.y + rect.h / 2
            const kept = st.messages.filter((m) => {
                if (m.sourceId !== sourceId || !m.bounds) return true
                const mx = m.bounds.x + m.bounds.w / 2
                const my = m.bounds.y + m.bounds.h / 2
                const inside =
                    mx >= rect.x && mx <= rect.x + rect.w && my >= rect.y && my <= rect.y + rect.h
                return !inside
            })
            let idx = kept.findIndex((m) => m.sourceId === sourceId && m.bounds && m.bounds.y > cy)
            if (idx < 0) {
                let last = -1
                kept.forEach((m, i) => {
                    if (m.sourceId === sourceId) last = i
                })
                idx = last >= 0 ? last + 1 : kept.length
            }
            const msg: Message = {
                id: nanoid(),
                senderId,
                type: 'image',
                content: dataUrl,
                timestamp: kept[idx - 1]?.timestamp ?? '12:00',
                sourceId,
                sourceImage: sourceName,
                bounds: { x: rect.x, y: rect.y, w: rect.w, h: rect.h }
            }
            return { messages: [...kept.slice(0, idx), msg, ...kept.slice(idx)] }
        }),
    updateMessage: (id, patch) =>
        set((st) => ({ messages: st.messages.map((x) => (x.id === id ? { ...x, ...patch } : x)) })),
    removeMessage: (id) => set((st) => ({ messages: st.messages.filter((x) => x.id !== id) })),
    moveMessage: (id, dir) =>
        set((st) => {
            const arr = [...st.messages]
            const i = arr.findIndex((x) => x.id === id)
            const j = i + dir
            if (i < 0 || j < 0 || j >= arr.length) return st
                ;[arr[i], arr[j]] = [arr[j], arr[i]]
            return { messages: arr }
        }),
    updateSender: (id, patch) =>
        set((st) => ({ senders: st.senders.map((x) => (x.id === id ? { ...x, ...patch } : x)) })),
    addSender: () =>
        set((st) => ({
            senders: [
                ...st.senders,
                {
                    id: nanoid(),
                    tag: String.fromCharCode(97 + st.senders.length),
                    username: `Người ${String.fromCharCode(65 + st.senders.length)}`,
                    avatar: '',
                    color: '#43b581'
                }
            ]
        })),
    setSettings: (patch) => set(patch as Partial<State>),
    reset: () =>
        set({
            ...initial,
            senders: initial.senders.map((s) => ({ ...s })),
            messages: [],
            sources: []
        })
}))

// Tự động lưu ra file qua Electron (lưu mọi trường dữ liệu, bỏ các hàm)
let t: number | undefined
let ready = false
export const markReady = (): void => {
    ready = true
}

useStore.subscribe((st) => {
    if (!ready) return
    window.clearTimeout(t)
    t = window.setTimeout(() => {
        const data = Object.fromEntries(Object.entries(st).filter(([, v]) => typeof v !== 'function'))
        window.api.saveProject(JSON.stringify(data))
    }, 500)
})

export const fileToDataUrl = (f: File): Promise<string> =>
    new Promise((res, rej) => {
        const r = new FileReader()
        r.onload = () => res(r.result as string)
        r.onerror = rej
        r.readAsDataURL(f)
    })