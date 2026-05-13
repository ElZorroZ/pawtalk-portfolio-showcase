import { createSlice, PayloadAction } from "@reduxjs/toolkit";

export interface ChatMessage {
  id: number | string;
  senderId: number;
  content: string | null;
  type: "text" | "image";
  createdAt: string;
  deleted?: boolean;
}

export interface ChatPreview {
  chatId: number;
  peerName: string;
  lastMessage: string;
  lastAt: string | null;
  unreadCount: number;
}

interface ChatState {
  chatList: ChatPreview[];
  messagesByChat: Record<number, ChatMessage[]>;
  historyRequested: Record<number, boolean>;
  activeChatIds: number[];
}

const initialState: ChatState = {
  chatList: [],
  messagesByChat: {},
  historyRequested: {},
  activeChatIds: [],
};

const chatSlice = createSlice({
  name: "chat",
  initialState,
  reducers: {
    setChatList(state, action: PayloadAction<ChatPreview[]>) {
      state.chatList = [...action.payload].sort((a, b) => {
        const ta = new Date(a.lastAt || 0).getTime();
        const tb = new Date(b.lastAt || 0).getTime();
        return tb - ta;
      });
    },
    setMessagesForChat(state, action: PayloadAction<{ chatId: number; messages: ChatMessage[] }>) {
      state.messagesByChat[action.payload.chatId] = action.payload.messages;
      state.historyRequested[action.payload.chatId] = true;
    },
    addMessage(state, action: PayloadAction<{ chatId: number; message: ChatMessage }>) {
      const { chatId, message } = action.payload;
      const list = state.messagesByChat[chatId] || [];
      const duplicate = list.some((m) => String(m.id) === String(message.id));
      if (!duplicate) {
        list.push(message);
      }
      state.messagesByChat[chatId] = list;
    },
    markRead(state, action: PayloadAction<number>) {
      const chat = state.chatList.find((c) => c.chatId === action.payload);
      if (chat) chat.unreadCount = 0;
    },
    updatePreview(state, action: PayloadAction<{ chatId: number; content: string; createdAt: string; unreadCount: number }>) {
      const chat = state.chatList.find((c) => c.chatId === action.payload.chatId);
      if (!chat) return;
      chat.lastMessage = action.payload.content;
      chat.lastAt = action.payload.createdAt;
      chat.unreadCount = action.payload.unreadCount;
      state.chatList = [chat, ...state.chatList.filter((c) => c.chatId !== chat.chatId)];
    },
    addActiveChatId(state, action: PayloadAction<number>) {
      if (!state.activeChatIds.includes(action.payload)) {
        state.activeChatIds.push(action.payload);
      }
    },
    clearChats() {
      return initialState;
    },
  },
});

export const {
  setChatList,
  setMessagesForChat,
  addMessage,
  markRead,
  updatePreview,
  addActiveChatId,
  clearChats,
} = chatSlice.actions;

export default chatSlice.reducer;
