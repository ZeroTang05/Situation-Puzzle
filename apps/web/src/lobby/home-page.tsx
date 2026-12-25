/** 首页：产品入口（单人 / 开房间 / 题库 / 我的）与品牌区。 */
import { useNavigate } from 'react-router';
import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { Modal } from '@jev/ui';
import { api, translateApiError } from '../api/client.js';
import { openOrGetLobby } from '../rooms/create-lobby.js';
import { isAppShell, isTapH5 } from '../app-runtime.js';
import { useLanguage } from '../state/language.js';
import type { Session } from '../session.js';
import { creationCopy } from '../creations/copy.js';
import { BrandHeading } from '../brand-heading.js';
import { NotificationBell } from '../social/notification-bell.js';

export function HomePage({ session, sessionPending = false }: { session: Session | null; sessionPending?: boolean }) {
  const { copy, language } = useLanguage();
  const navigate = useNavigate();
  const [creating, setCreating] = useState(false);
  const [createError, setCreateError] = useState<string | null>(null);
  const [introOpen, setIntroOpen] = useState(false);

  // 开房额度与当前加入的房间分别读取，开房按钮始终创建新房。
  const entitlement = useQuery({
    queryKey: ['entitlement-preview'],
    queryFn: () => api<{ sponsored: boolean; freeRemaining: number; freeTotal?: number; adRooms?: boolean }>('/rooms/entitlement-preview'),
    enabled: session !== null,
    retry: false,
  });
  const activeRooms = useQuery({
    queryKey: ['me-active-rooms'],
    queryFn: () => api<{ rooms: Array<{ roomId: string; createdAt: string; title: string | null }> }>('/me/active-rooms'),
    enabled: session !== null,
    retry: false,
  });
  const joinedRooms = activeRooms.data?.rooms ?? [];

  return (
    <main className="shell">
      <header className="topbar">
        <BrandHeading>{copy.brand}</BrandHeading>
        <div className="topbar-actions">
          <NotificationBell />
          {session && (
            <button className="btn btn-ghost btn-sm" onClick={() => navigate('/me')}>
              {copy.me}
            </button>
          )}
        </div>
      </header>

      <section className="hero-card">
        <div className="hero-heading">
          <p className="accent tagline">{copy.tagline}</p>
          <button className="btn btn-ghost btn-sm help-btn" type="button" aria-label={copy.howToPlay} title={copy.howToPlay} onClick={() => setIntroOpen(true)}>
            <span className="help-icon" aria-hidden="true">?</span>
          </button>
        </div>
        <div className="hero-actions">
          <button className="btn btn-primary btn-lg" onClick={() => navigate('/library?mode=solo')}>
            {copy.solo}
          </button>
          {session ? (
            <button
              className="btn btn-lg"
              disabled={creating}
              onClick={() => {
                setCreating(true);
                setCreateError(null);
                openOrGetLobby()
                  .then((lobby) => navigate(`/lobbies/${lobby.lobbyId}`))
                  .catch((err: unknown) => setCreateError(translateApiError(err, language, copy.createRoomFail)))
                  .finally(() => setCreating(false));
              }}
            >
              {creating ? copy.creating : copy.multi}
            </button>
          ) : (
            <button className="btn btn-lg" disabled={sessionPending} onClick={() => navigate('/login?next=%2Flibrary%3Fmode%3Dselect')}>
              {copy.multi}{!sessionPending && `（${copy.login}）`}
            </button>
          )}
        </div>
        {/* 次要入口单独一行小按钮：主次分明，不再是四个一样大的方块 */}
        <div className="hero-secondary">
          <button className="btn btn-sm" onClick={() => navigate('/library')}>
            {copy.library}
          </button>
          <button className="btn btn-sm" onClick={() => navigate(session || sessionPending ? '/hall' : '/login?next=%2Fhall')}>
            {copy.hall}
          </button>
          <button className="btn btn-sm" onClick={() => navigate('/creations')}>
            {creationCopy(language).works}
          </button>
          <button className="btn btn-sm" onClick={() => navigate(session || sessionPending ? '/friends' : '/login?next=%2Ffriends')}>
            {copy.friends}
          </button>
        </div>
      </section>

      {createError && <p className="error-text" role="alert">{createError}</p>}

      {joinedRooms.length > 0 && (
        <section className="panel home-rooms" aria-label={copy.activeRooms}>
          <h2 className="home-section-title">{copy.activeRooms}</h2>
          {joinedRooms.map((room) => (
            <button key={room.roomId} className="home-room-row" onClick={() => navigate(`/rooms/${room.roomId}`)}>
              <span className="home-room-title">{room.title ?? new Date(room.createdAt).toLocaleString()}</span>
              <span className="home-room-chevron" aria-hidden>›</span>
            </button>
          ))}
        </section>
      )}

      {session && entitlement.data && (
        <section className="panel entitlement-row">
          <span className="muted">{copy.freeRooms}</span>
          <span className="entitlement-value">
            {entitlement.data.sponsored ? copy.unlimited : `${entitlement.data.freeRemaining} / ${entitlement.data.freeTotal ?? 10}`}
          </span>
          {entitlement.data.sponsored && <span className="verdict-badge verdict-solved">{copy.sponsored}</span>}
        </section>
      )}

      {/* App 下载入口仅在网页显示。 */}
      {!isAppShell && !isTapH5 && (
        <footer className="site-footer">
          <button type="button" onClick={() => navigate('/app')}>
            {language === 'zh' ? 'App 下载' : 'Get the App'}
          </button>
        </footer>
      )}

      <Modal open={introOpen} onOpenChange={setIntroOpen} title={copy.howToPlay} closeLabel={copy.gotIt}>
        <p>{copy.introWhat}</p>
        <p>{copy.introGoal}</p>
        <p>{copy.introAdvice}</p>
      </Modal>
    </main>
  );
}
