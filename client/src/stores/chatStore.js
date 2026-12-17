import { create } from "zustand";

export const useChatStore = create((set) => ({
  sessionId: null,
  socket: null,
  connection: "connecting",
  matching: false,
  roomId: null,
  messages: [],
  typing: false,
  set: (values) => set(values),
  addMessage: (message) => set((state) => ({
    messages: [...state.messages, message].slice(-200)
  })),
  clearMessages: () => set({ messages: [], roomId: null, typing: false })
}));
