/** TapTap 分享卡片通过场景参数打开同一个房间邀请页。 */
import { isTapH5 } from '../app-runtime.js';

type Launch = { query?: { sceneParam?: unknown } | null } | null | undefined;
type ShowListener = (launch?: Launch) => void;

interface TapLaunchBridge {
  getLaunchOptionsSync?(): Launch;
  onShow?(listener: ShowListener): void;
  offShow?(listener: ShowListener): void;
}

/** 普通启动和回前台可以没有参数，只有格式正确的两种邀请才跳转。 */
export function tapInvitePath(launch: Launch): string | null {
  const scene = launch?.query?.sceneParam;
  if (typeof scene !== 'string') return null;
  const match = /^(room|lobby):([a-f0-9]{32})$/.exec(scene);
  return match ? `/${match[1]}/invite/${match[2]}` : null;
}

/** 宿主的冷启动、前台通知彼此独立。日志只记录阶段，不输出邀请令牌。 */
export function subscribeTapInvites(navigate: (path: string) => void, readInitial: boolean) {
  const tap = isTapH5 ? (window as { tap?: TapLaunchBridge }).tap : undefined;
  if (!tap) return;
  let active = true;
  const open: ShowListener = (launch) => {
    if (!active) return;
    try {
      const path = tapInvitePath(launch);
      if (path) navigate(path);
    } catch {
      console.warn('[TapTap] 读取邀请参数失败');
    }
  };
  if (readInitial) {
    try {
      open(tap.getLaunchOptionsSync?.());
    } catch {
      console.warn('[TapTap] 获取启动参数失败');
    }
  }
  try {
    tap.onShow?.(open);
  } catch {
    console.warn('[TapTap] 注册前台邀请监听失败');
  }
  return () => {
    active = false;
    try {
      tap.offShow?.(open);
    } catch {
      console.warn('[TapTap] 注销前台邀请监听失败');
    }
  };
}
