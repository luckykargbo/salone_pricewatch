const store = new Map<string, string>();

export default {
  getItem: async (key: string) => store.get(key) ?? null,
  setItem: async (key: string, value: string) => {
    store.set(key, value);
  },
  getAllKeys: async () => Array.from(store.keys()),
  multiRemove: async (keys: string[]) => {
    keys.forEach((key) => store.delete(key));
  },
  clear: async () => store.clear(),
};
