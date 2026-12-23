interface StoredShareImage {
  data: Buffer;
  createdAt: number;
}

const TTL_MS = 60 * 60 * 1000;
const MAX_IMAGES = 100;
const images = new Map<string, StoredShareImage>();

function cleanup(): void {
  const now = Date.now();
  for (const [id, entry] of images) {
    if (now - entry.createdAt > TTL_MS) images.delete(id);
  }
  while (images.size >= MAX_IMAGES) {
    const oldest = images.keys().next().value;
    if (!oldest) break;
    images.delete(oldest);
  }
}

export function putShareImage(id: string, data: Buffer): void {
  cleanup();
  images.set(id, { data, createdAt: Date.now() });
}

export function getShareImage(id: string): Buffer | null {
  cleanup();
  return images.get(id)?.data ?? null;
}

// Периодическая очистка на случай, если после загрузки картинок долго нет запросов.
const cleanupTimer = setInterval(cleanup, 10 * 60 * 1000);
cleanupTimer.unref?.();
