import React, { createContext, useCallback, useContext, useEffect, useRef } from "react";

interface WsOutgoingMessage {
  type: "message" | "pong";
  content?: string;
}

interface WebSocketContextValue {
  ensureChatWs: (chatId: number) => void;
  sendMessage: (chatId: number, content: string) => void;
  isChatConnected: (chatId: number) => boolean;
}

const WebSocketContext = createContext<WebSocketContextValue>({
  ensureChatWs: () => {},
  sendMessage: () => {},
  isChatConnected: () => false,
});

export const useChatSocket = () => useContext(WebSocketContext);

interface Props {
  children: React.ReactNode;
  accessToken: string | null;
  backendUrl: string;
  onMessage: (chatId: number, payload: any) => void;
}

export function WebSocketProvider({ children, accessToken, backendUrl, onMessage }: Props) {
  const chatSockets = useRef<Map<number, WebSocket>>(new Map());

  const buildWsUrl = useCallback(
    (chatId: number, token: string) => {
      const proto = backendUrl.startsWith("https") ? "wss:" : "ws:";
      const host = new URL(backendUrl).host;
      return `${proto}//${host}/chat/ws/${chatId}?token=${encodeURIComponent(token)}`;
    },
    [backendUrl],
  );

  const ensureChatWs = useCallback(
    (chatId: number) => {
      if (!accessToken) return;

      const existing = chatSockets.current.get(chatId);
      if (existing && (existing.readyState === WebSocket.OPEN || existing.readyState === WebSocket.CONNECTING)) {
        return;
      }

      const ws = new WebSocket(buildWsUrl(chatId, accessToken));

      ws.onmessage = (event) => {
        try {
          const data = JSON.parse(event.data);
          if (data.type === "ping") {
            ws.send(JSON.stringify({ type: "pong" } satisfies WsOutgoingMessage));
            return;
          }
          onMessage(chatId, data);
        } catch {
          // Ignore malformed frames
        }
      };

      ws.onclose = (event) => {
        chatSockets.current.delete(chatId);
        const shouldReconnect = ![1000, 1001, 1008].includes(event.code);
        if (shouldReconnect && accessToken) {
          setTimeout(() => ensureChatWs(chatId), 1000);
        }
      };

      chatSockets.current.set(chatId, ws);
    },
    [accessToken, buildWsUrl, onMessage],
  );

  const sendMessage = useCallback((chatId: number, content: string) => {
    const ws = chatSockets.current.get(chatId);
    if (!ws || ws.readyState !== WebSocket.OPEN) return;
    ws.send(JSON.stringify({ type: "message", content } satisfies WsOutgoingMessage));
  }, []);

  const isChatConnected = useCallback((chatId: number) => {
    const ws = chatSockets.current.get(chatId);
    return ws?.readyState === WebSocket.OPEN;
  }, []);

  useEffect(() => {
    if (accessToken) return;
    chatSockets.current.forEach((ws) => ws.close(1000, "logout"));
    chatSockets.current.clear();
  }, [accessToken]);

  return (
    <WebSocketContext.Provider value={{ ensureChatWs, sendMessage, isChatConnected }}>
      {children}
    </WebSocketContext.Provider>
  );
}
