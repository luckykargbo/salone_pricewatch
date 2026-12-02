import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';

/**
 * Supabase storage adapter backed by the iOS Keychain / Android Keystore.
 *
 * Sessions can exceed the ~2 KB that some platforms accept per entry, so values are split into
 * chunks. Writes alternate between two generations ("a"/"b") and only switch the manifest once
 * every chunk is stored, so an interrupted write never corrupts the previous session.
 *
 * On web (preview only) there is no secure storage, so values live in memory and are not persisted.
 */
export const CHUNK_SIZE = 1800;

const OPTIONS: SecureStore.SecureStoreOptions = {
  keychainAccessible: SecureStore.WHEN_UNLOCKED_THIS_DEVICE_ONLY,
};

const memory = new Map<string, string>();
const queues = new Map<string, Promise<unknown>>();

const safeKey = (key: string) => key.replace(/[^A-Za-z0-9._-]/g, '_');
const chunkKey = (key: string, generation: string, index: number) =>
  `${key}.${generation}.${index}`;

interface Manifest {
  generation: string;
  count: number;
}

async function readManifest(key: string): Promise<Manifest | null> {
  const match = /^v1:([ab]):(\d+)$/.exec((await SecureStore.getItemAsync(key, OPTIONS)) ?? '');
  return match ? { generation: match[1], count: Number(match[2]) } : null;
}

async function deleteChunks(key: string, manifest: Manifest): Promise<void> {
  for (let i = 0; i < manifest.count; i += 1) {
    await SecureStore.deleteItemAsync(chunkKey(key, manifest.generation, i), OPTIONS);
  }
}

/** Runs operations on one key strictly in order. */
function enqueue<T>(key: string, task: () => Promise<T>): Promise<T> {
  const next = (queues.get(key) ?? Promise.resolve()).then(task, task);
  queues.set(
    key,
    next.catch(() => undefined),
  );
  return next;
}

export const secureSessionStorage = {
  getItem(rawKey: string): Promise<string | null> {
    const key = safeKey(rawKey);
    if (Platform.OS === 'web') return Promise.resolve(memory.get(key) ?? null);
    return enqueue(key, async () => {
      try {
        const manifest = await readManifest(key);
        if (!manifest) return null;
        const parts: string[] = [];
        for (let i = 0; i < manifest.count; i += 1) {
          const part = await SecureStore.getItemAsync(
            chunkKey(key, manifest.generation, i),
            OPTIONS,
          );
          if (part === null) return null;
          parts.push(part);
        }
        return decodeURIComponent(parts.join(''));
      } catch {
        // An unreadable keystore is treated as "signed out" rather than crashing the app.
        return null;
      }
    });
  },

  setItem(rawKey: string, value: string): Promise<void> {
    const key = safeKey(rawKey);
    if (Platform.OS === 'web') {
      memory.set(key, value);
      return Promise.resolve();
    }
    return enqueue(key, async () => {
      const previous = await readManifest(key);
      const generation = previous?.generation === 'a' ? 'b' : 'a';
      // Percent-encoding keeps every chunk ASCII, so characters equal bytes.
      const encoded = encodeURIComponent(value);
      const count = Math.ceil(encoded.length / CHUNK_SIZE);
      for (let i = 0; i < count; i += 1) {
        await SecureStore.setItemAsync(
          chunkKey(key, generation, i),
          encoded.slice(i * CHUNK_SIZE, (i + 1) * CHUNK_SIZE),
          OPTIONS,
        );
      }
      await SecureStore.setItemAsync(key, `v1:${generation}:${count}`, OPTIONS);
      if (previous) await deleteChunks(key, previous);
    });
  },

  removeItem(rawKey: string): Promise<void> {
    const key = safeKey(rawKey);
    if (Platform.OS === 'web') {
      memory.delete(key);
      return Promise.resolve();
    }
    return enqueue(key, async () => {
      const manifest = await readManifest(key);
      await SecureStore.deleteItemAsync(key, OPTIONS);
      if (manifest) await deleteChunks(key, manifest);
    });
  },
};
