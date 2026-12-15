const store = new Map<string, string>();
const AsyncStorage = {
  getItem: async (k: string) => store.get(k) ?? null,
  setItem: async (k: string, v: string) => void store.set(k, v),
  removeItem: async (k: string) => void store.delete(k),
  getAllKeys: async () => [...store.keys()],
  multiRemove: async (keys: string[]) => keys.forEach((k) => store.delete(k)),
};
export default AsyncStorage;
