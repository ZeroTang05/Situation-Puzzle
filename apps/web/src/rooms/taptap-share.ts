/** 发送邀请的代码随多人页面加载，仅在点击分享按钮时访问 TapTap 分享面板。 */
import { isTapH5 } from '../app-runtime.js';

type InviteKind = 'lobby' | 'room';
type ShareError = 'unavailable' | 'failed';
interface TapShareBridge {
  showShareboard?(options: { templateId: string; sceneParam: string; fail: () => void }): void;
}

const templateId = import.meta.env.VITE_TAPTAP_SHARE_TEMPLATE_ID;

export function shareTapInvite(kind: InviteKind, token: string, onError: (error: ShareError) => void): void {
  try {
    const tap = isTapH5 ? (window as { tap?: TapShareBridge }).tap : undefined;
    if (!templateId || typeof tap?.showShareboard !== 'function') {
      onError('unavailable');
      return;
    }
    tap.showShareboard({ templateId, sceneParam: `${kind}:${token}`, fail: () => onError('failed') });
  } catch {
    onError('failed');
  }
}
