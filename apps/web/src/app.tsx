/** 路由结构：单人 / 大厅 / 题库 / 房间 / 邀请 / 创作中心 / 我的 / 设置 / 好友 / 私聊 / 通知 / 登录 / 站点页。 */
import { lazy } from 'react';
import { Navigate, Route, Routes, useLocation } from 'react-router';
import { PageBoundary, PageLoading } from './page-boundary.js';
import { HomePage } from './lobby/home-page.js';
import { HallPage } from './hall/hall-page.js';
import { LibraryPage } from './catalog/library-page.js';
import { SoloPage } from './solo/solo-page.js';
import { MePage } from './me/me-page.js';
import { SettingsPage } from './settings/settings-page.js';
import { LoginPage } from './auth/login-page.js';
import { ForgotPasswordPage } from './auth/forgot-password-page.js';
import { ResetPasswordPage } from './auth/reset-password-page.js';
import { useJevSession } from './api/auth-client.js';
import { useAppShellLinks } from './app-shell-links.js';
import { useInviteRefClaim } from './me/invite-ref.js';
import { CreationListPage } from './creations/creation-list-page.js';
import { CreationEditorPage } from './creations/creation-editor-page.js';
import { CreationPreviewPage } from './creations/creation-preview-page.js';
import { RequireSession } from './auth/require-session.js';
import { FriendsPage } from './social/friends-page.js';
import { ChatPage } from './social/chat-page.js';
import { NotificationsPage } from './social/notifications-page.js';
import { AppDownloadPage } from './site/app-download-page.js';
import { PrivacyPage } from './site/privacy-page.js';
import { isTapH5 } from './app-runtime.js';

// 首屏和匿名单人不依赖多人房间、分享桥及邀请页的下载与初始化。
const RoomPage = lazy(() => import('./rooms/room-page.js').then(({ RoomPage }) => ({ default: RoomPage })));
const LobbyPage = lazy(() => import('./rooms/lobby-page.js').then(({ LobbyPage }) => ({ default: LobbyPage })));
const InvitePage = lazy(() => import('./rooms/invite-page.js').then(({ InvitePage }) => ({ default: InvitePage })));

export function App() {
  const { session, isPending } = useJevSession();
  const { pathname, search } = useLocation();
  useAppShellLinks();
  useInviteRefClaim(session);

  // TapTap 冷启动时并行恢复会话，只有需要身份的页面等待结果。
  const publicEntry = isTapH5 && (pathname === '/' || pathname.startsWith('/solo/') ||
    (pathname === '/library' && new URLSearchParams(search).get('mode') !== 'select'));
  if (isPending && !publicEntry) return <PageLoading />;

  return (
    <PageBoundary key={pathname}>
      <Routes>
        <Route path="/" element={<HomePage session={session} sessionPending={isPending} />} />
        <Route path="/hall" element={<RequireSession session={session}><HallPage /></RequireSession>} />
        <Route path="/library" element={<LibraryPage session={session} sessionPending={isPending} />} />
        <Route path="/solo/:puzzleId" element={<SoloPage session={session} />} />
        <Route path="/rooms/:roomId" element={<RequireSession session={session}><RoomPage session={session} /></RequireSession>} />
        <Route path="/lobbies/:lobbyId" element={<RequireSession session={session}><LobbyPage session={session} /></RequireSession>} />
        <Route path="/lobby/invite/:token" element={<InvitePage kind="lobby" session={session} />} />
        <Route path="/room/invite/:token" element={<InvitePage kind="room" session={session} />} />
        <Route path="/me" element={<RequireSession session={session}><MePage session={session} /></RequireSession>} />
        <Route path="/settings" element={<RequireSession session={session}><SettingsPage /></RequireSession>} />
        <Route path="/friends" element={<RequireSession session={session}><FriendsPage /></RequireSession>} />
        <Route path="/chat/:conversationId" element={<RequireSession session={session}><ChatPage /></RequireSession>} />
        <Route path="/notifications" element={<RequireSession session={session}><NotificationsPage /></RequireSession>} />
        <Route path="/creations" element={<RequireSession session={session}><CreationListPage session={session} /></RequireSession>} />
        <Route path="/creations/new" element={<RequireSession session={session}><CreationEditorPage session={session} /></RequireSession>} />
        <Route path="/creations/:puzzleId" element={<RequireSession session={session}><CreationEditorPage session={session} /></RequireSession>} />
        <Route path="/creations/:puzzleId/preview" element={<RequireSession session={session}><CreationPreviewPage session={session} /></RequireSession>} />
        <Route path="/login" element={<LoginPage />} />
        <Route path="/forgot-password" element={<ForgotPasswordPage />} />
        <Route path="/reset-password" element={<ResetPasswordPage />} />
        <Route path="/app" element={isTapH5 ? <Navigate to="/" replace /> : <AppDownloadPage />} />
        <Route path="/privacy" element={<PrivacyPage />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </PageBoundary>
  );
}
