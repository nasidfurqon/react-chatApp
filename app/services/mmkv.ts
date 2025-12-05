let storage: any;
try {
  const { MMKV } = require("react-native-mmkv");
  storage = new MMKV();
} catch (e) {
  console.warn(
    "MMKV not available, using fallback storage:",
    (e as any)?.message || e
  );
  const map = new Map<string, string>();
  storage = {
    set: (key: string, value: any) =>
      map.set(key, typeof value === "string" ? value : JSON.stringify(value)),
    getString: (key: string) => (map.has(key) ? map.get(key) : undefined),
    getBoolean: (key: string) => {
      const v = map.get(key);
      if (v === undefined) return undefined;
      return v === "true" || v === "1";
    },
    delete: (key: string) => map.delete(key),
  };
}

export const saveLogin = (uid: string, email: string) => {
  storage.set("user", uid);
  storage.set("userEmail", email);
  storage.set("isLoggedIn", true);
};

export const getLogin = () => {
  return storage.getString("user");
};

export const getUserEmail = () => {
  return storage.getString("userEmail");
};

export const isLoggedIn = () => {
  return storage.getBoolean("isLoggedIn") ?? false;
};

export const logout = () => {
  storage.delete("user");
  storage.delete("userEmail");
  storage.delete("isLoggedIn");
  storage.delete("userData");
};

export const clearLogin = logout;

export const cacheUserData = (data: any) => {
  storage.set("userData", JSON.stringify(data));
};

export const getCachedUserData = () => {
  const data = storage.getString("userData");
  return data ? JSON.parse(data) : null;
};

export const cacheMahasiswaList = (data: any[]) => {
  storage.set("mahasiswaList", JSON.stringify(data));
};

export const getCachedMahasiswaList = () => {
  const data = storage.getString("mahasiswaList");
  return data ? JSON.parse(data) : [];
};

export const clearMahasiswaCache = () => {
  storage.delete("mahasiswaList");
};

export const savePendingMessage = (msg: any) => {
  const listStr = storage.getString("pendingMessages");
  const list = listStr ? JSON.parse(listStr) : [];
  list.push(msg);
  storage.set("pendingMessages", JSON.stringify(list));
};

export const getPendingMessages = () => {
  const listStr = storage.getString("pendingMessages");
  return listStr ? JSON.parse(listStr) : [];
};

export const removePendingMessage = (localId: string) => {
  const listStr = storage.getString("pendingMessages");
  if (!listStr) return;
  const list = JSON.parse(listStr) as any[];
  const updated = list.filter((m) => m.localId !== localId);
  storage.set("pendingMessages", JSON.stringify(updated));
};

export const clearPendingMessages = () => {
  storage.delete("pendingMessages");
};
