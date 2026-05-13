import asyncio
from typing import Dict, List, Optional, Tuple

from fastapi import WebSocket


class ConnectionManager:
    """Gestiona WS por canal (chat) y por usuario (global)."""

    def __init__(self) -> None:
        self.channel_connections: Dict[int, List[WebSocket]] = {}
        self.user_connections: Dict[int, List[WebSocket]] = {}
        self.ws_metadata: Dict[WebSocket, Tuple[Optional[int], int]] = {}
        self.lock = asyncio.Lock()

    async def track_channel(self, channel_id: int, user_id: int, ws: WebSocket) -> None:
        async with self.lock:
            self.channel_connections.setdefault(channel_id, []).append(ws)
            self.user_connections.setdefault(user_id, []).append(ws)
            self.ws_metadata[ws] = (channel_id, user_id)

    async def track_user(self, user_id: int, ws: WebSocket) -> None:
        async with self.lock:
            self.user_connections.setdefault(user_id, []).append(ws)
            self.ws_metadata[ws] = (None, user_id)

    async def disconnect(self, ws: WebSocket) -> None:
        async with self.lock:
            self._remove_ws(ws)

    def _remove_ws(self, ws: WebSocket) -> None:
        meta = self.ws_metadata.pop(ws, None)
        if meta is None:
            return

        channel_id, user_id = meta

        if channel_id is not None and channel_id in self.channel_connections:
            conns = self.channel_connections[channel_id]
            if ws in conns:
                conns.remove(ws)
            if not conns:
                del self.channel_connections[channel_id]

        if user_id in self.user_connections:
            conns = self.user_connections[user_id]
            if ws in conns:
                conns.remove(ws)
            if not conns:
                del self.user_connections[user_id]

    async def send_to_user(self, user_id: int, message: dict) -> None:
        async with self.lock:
            conns = list(self.user_connections.get(user_id, []))

        broken: List[WebSocket] = []
        for conn in conns:
            try:
                await conn.send_json(message)
            except Exception:
                broken.append(conn)

        if broken:
            async with self.lock:
                for conn in broken:
                    self._remove_ws(conn)

    async def broadcast_channel(self, channel_id: int, message: dict) -> None:
        async with self.lock:
            conns = list(self.channel_connections.get(channel_id, []))

        broken: List[WebSocket] = []
        for conn in conns:
            try:
                await conn.send_json(message)
            except Exception:
                broken.append(conn)

        if broken:
            async with self.lock:
                for conn in broken:
                    self._remove_ws(conn)


manager = ConnectionManager()
