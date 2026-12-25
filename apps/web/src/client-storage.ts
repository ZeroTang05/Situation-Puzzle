/** 宿主禁用 Web Storage 时，页面仍能使用本次打开期间的语言、邀请和会话。 */
type ClientStorage = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>;

function openPersistentStorage(): Storage | undefined {
  try {
    // 有的 WebView 返回 null，有的在读取 localStorage 属性时抛出 SecurityError。
    return globalThis.localStorage ?? undefined;
  } catch (error) {
    if (!(error instanceof DOMException && error.name === 'SecurityError')) throw error;
    return undefined;
  }
}

const storage = openPersistentStorage();
const transient = new Map<string, string>();
if (!storage && typeof window !== 'undefined') {
  console.warn('[storage] 本地存储不可用，数据仅在当前页面有效');
}

/** 空间耗尽时仅临时保存写入失败的字段，其他字段仍按原有方式读取和清除。 */
export const clientStorage: ClientStorage = {
  getItem: (key) => transient.get(key) ?? storage?.getItem(key) ?? null,
  setItem(key, value) {
    if (storage) {
      try {
        storage.setItem(key, value);
        transient.delete(key);
        return;
      } catch (error) {
        if (!(error instanceof DOMException && error.name === 'QuotaExceededError')) throw error;
        console.warn('[storage] 本地存储空间不足，本次更改仅在当前页面有效');
        // 避免重启后重新读到被替换的旧会话。
        storage.removeItem(key);
      }
    }
    transient.set(key, value);
  },
  removeItem(key) {
    transient.delete(key);
    storage?.removeItem(key);
  },
};
