const DB_NAME = "portfolio_chat_cache";
const DB_VERSION = 1;
const STORE_CHATS = "chatList";
const STORE_MESSAGES = "messages";

let dbPromise: Promise<IDBDatabase> | null = null;

function openDb(): Promise<IDBDatabase> {
  if (dbPromise) return dbPromise;

  dbPromise = new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);

    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE_CHATS)) {
        db.createObjectStore(STORE_CHATS, { keyPath: "chatId" });
      }
      if (!db.objectStoreNames.contains(STORE_MESSAGES)) {
        const store = db.createObjectStore(STORE_MESSAGES, { keyPath: "key" });
        store.createIndex("byChatId", "chatId", { unique: false });
      }
    };

    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });

  return dbPromise;
}

function toPromise<T>(request: IDBRequest<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

export async function setCachedChatList(chats: Array<{ chatId: number } & Record<string, unknown>>): Promise<void> {
  const db = await openDb();
  const tx = db.transaction(STORE_CHATS, "readwrite");
  const store = tx.objectStore(STORE_CHATS);
  store.clear();
  for (const chat of chats) {
    store.put(chat);
  }
  await new Promise<void>((resolve, reject) => {
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

export async function getCachedChatList(): Promise<Record<string, unknown>[]> {
  const db = await openDb();
  const tx = db.transaction(STORE_CHATS, "readonly");
  return toPromise(tx.objectStore(STORE_CHATS).getAll());
}

export async function appendCachedMessage(chatId: number, message: { id: number | string } & Record<string, unknown>): Promise<void> {
  const db = await openDb();
  const tx = db.transaction(STORE_MESSAGES, "readwrite");
  tx.objectStore(STORE_MESSAGES).put({
    key: `${chatId}:${message.id}`,
    chatId,
    message,
  });
}

export async function getCachedMessages(chatId: number): Promise<Record<string, unknown>[]> {
  const db = await openDb();
  const tx = db.transaction(STORE_MESSAGES, "readonly");
  const index = tx.objectStore(STORE_MESSAGES).index("byChatId");
  const rows = await toPromise(index.getAll(chatId));
  return rows.map((row: any) => row.message);
}
