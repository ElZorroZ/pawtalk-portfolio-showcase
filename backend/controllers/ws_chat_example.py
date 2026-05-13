import asyncio
from fastapi import APIRouter, WebSocket

from backend.realtime.connection_manager import manager
from backend.security.jwt_auth import decode_token

router = APIRouter(prefix="/chat", tags=["chat"])

PING_INTERVAL = 25
PONG_TIMEOUT = 10


async def receive_with_keepalive(ws: WebSocket) -> dict | None:
    while True:
        try:
            data = await asyncio.wait_for(ws.receive_json(), timeout=PING_INTERVAL)
        except asyncio.TimeoutError:
            try:
                await ws.send_json({"type": "ping"})
                data = await asyncio.wait_for(ws.receive_json(), timeout=PONG_TIMEOUT)
            except Exception:
                return None

        if data.get("type") == "pong":
            continue
        return data


@router.websocket("/ws/{chat_id}")
async def websocket_chat(websocket: WebSocket, chat_id: int, token: str) -> None:
    await websocket.accept()

    try:
        payload = decode_token(token, expected_type="access")
        user_id = int(payload["sub"])
    except Exception:
        await websocket.close(code=1008)
        return

    await manager.track_channel(chat_id, user_id, websocket)

    try:
        while True:
            frame = await receive_with_keepalive(websocket)
            if frame is None:
                break

            if frame.get("type") == "message":
                await manager.broadcast_channel(
                    chat_id,
                    {
                        "type": "new_message",
                        "chat_id": chat_id,
                        "user_id": user_id,
                        "content": frame.get("content", ""),
                    },
                )
    finally:
        await manager.disconnect(websocket)
