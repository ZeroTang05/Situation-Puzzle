/** 先绘制页面，再加载 TapTap 邀请能力。分享模块失败不影响普通启动。 */
import { useEffect, useRef } from 'react';
import { useNavigate } from 'react-router';

export function TapTapInviteListener() {
  const navigate = useNavigate();
  const currentNavigate = useRef(navigate);
  useEffect(() => { currentNavigate.current = navigate; }, [navigate]);

  useEffect(() => {
    const entry = window.location.href;
    let disposed = false;
    let unsubscribe: (() => void) | undefined;
    let timer: number | undefined;
    const frame = requestAnimationFrame(() => {
      timer = window.setTimeout(() => {
        void import('./taptap-invite.js').then(({ subscribeTapInvites }) => {
          if (disposed) return;
          // 分包下载期间如果玩家已经主动跳转，不再用旧的启动参数覆盖当前页面。
          unsubscribe = subscribeTapInvites((path) => {
            void currentNavigate.current(path, { replace: true });
          }, window.location.href === entry);
        }).catch(() => console.warn('[TapTap] 初始化邀请模块失败'));
      }, 0);
    });
    return () => {
      disposed = true;
      cancelAnimationFrame(frame);
      clearTimeout(timer);
      unsubscribe?.();
    };
  }, []);

  return null;
}
