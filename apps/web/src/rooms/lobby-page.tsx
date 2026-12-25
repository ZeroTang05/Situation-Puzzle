/**
 * 会客厅页（v3）：每个用户的会客厅 id 永久不变（host_user_id UNIQUE），
 * 2 秒轮询即心跳；开局后自动跳正式房间。
 * 房主：选题（跳题库带回）、开始本局、生成邀请、踢人、解散。非房主：离开。
 */
import { clientStorage } from '../client-storage.js';
import { useDialog, Modal } from '@jev/ui';
import { useEffect, useRef, useState } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { api, ApiError, translateApiError } from '../api/client.js';
import { useLanguage } from '../state/language.js';
import { useBack } from '../back.js';
import { format } from '@jev/i18n';
import type { Session } from '../session.js';
import { PuzzleSelection } from './puzzle-selection.js';
import { inviteUrl } from '../game/game-display.js';
import { Toast } from '../toast.js';
import { useLobbySync } from './use-lobby-sync.js';
import { MemberList } from './room-page.js';
import { VisibilityToggle } from './visibility-toggle.js';
import { shareTapInvite } from './taptap-share.js';
import { isTapH5, siteOrigin } from '../app-runtime.js';

interface LobbySnapshot {
  lobbyId: string;
  hostUserId: string;
  capacity: number;
  /** 下一局是否公开：true 时开局建出来的房间会出现在大厅 */
  isPublic: boolean;
  members: Array<{ userId: string; nickname: string; online: boolean; isHost: boolean; isUserHost: boolean }>;
  selectedPuzzle: { puzzleId: string; title: string; language: 'zh' | 'en' } | null;
  /** 主持人形态：ai = Jev 主持；user = 用户主持 */
  hostMode: 'ai' | 'user';
  userHostId: string | null;
  /** 待房主审核的主持人申请 */
  hostRequests: Array<{ userId: string; nickname: string }>;
}

const POLL_MS = 2000;

export function LobbyPage({ session }: { session: Session | null }) {
  const { lobbyId } = useParams();
  const dialog = useDialog();
  const { copy, language } = useLanguage();
  const navigate = useNavigate();
  const back = useBack('/');
  const queryClient = useQueryClient();
  const [params, setParams] = useSearchParams();
  const me = session?.user.id ?? null;
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [inviteCopied, setInviteCopied] = useState(false);

  const poll = useQuery({
    // queryKey 含 lobbyId；路由切换时 useParams 即时更新，queryKey 也会变。
    queryKey: ['lobby', lobbyId ?? ''],
    queryFn: () => {
      if (!lobbyId) throw new Error('lobbyId not ready');
      return api<LobbySnapshot>(`/lobbies/${lobbyId}`);
    },
    // lobbyId 没就绪时不要发任何请求；用完后停轮询避免刷屏。
    refetchInterval: (q) => (lobbyId && !q.state.error ? POLL_MS : false),
    // 不依赖 session：后端 snapshot 走 SessionGuard；用户没登录自然 401。
    // 之前依赖 session 会导致 useSession 在某些时序返回 null 时 lobby 页永远不发出 GET。
    enabled: lobbyId !== undefined,
    retry: false,
  });

  const data = poll.data ?? null;
  const isHost = data !== null && me !== null && data.hostUserId === me;

  // 实时推送：start() 事务成功后服务端广播 lobby.started，客户端收到后立即跳转房间。
  // 房主自己也会收到（同一 broadcastLobbyStarted 不区分身份），导航到结果一致。
  // replace：lobby 是过渡态（已 closed、座位清空、邀请撤销），不应留在 history 栈里被返回。
  useLobbySync(lobbyId, (event) => {
    if (event.inviteToken) clientStorage.setItem(`jev.invite.${event.roomId}`, event.inviteToken);
    navigate(`/rooms/${event.roomId}`, { replace: true });
  });

  // 选题回跳：/lobbies/:id?selectPuzzle=xxx 提交给等待室（只记内存）
  useEffect(() => {
    const selectPuzzle = params.get('selectPuzzle');
    if (!selectPuzzle || !lobbyId || !isHost) return;
    setParams({}, { replace: true });
    void api(`/lobbies/${lobbyId}/select`, { method: 'POST', body: { puzzleId: selectPuzzle, language } })
      .then(() => queryClient.invalidateQueries({ queryKey: ['lobby', lobbyId] }))
      .catch((err: unknown) => setError(translateApiError(err, language, copy.selectPuzzleFail)));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [params, isHost]);

  const startRound = async () => {
    if (!lobbyId || busy) return;
    setBusy(true);
    setError(null);
    try {
      const result = await api<{ roomId: string; inviteToken: string }>(`/lobbies/${lobbyId}/start`, { method: 'POST' });
      clientStorage.setItem(`jev.invite.${result.roomId}`, result.inviteToken);
      // replace：lobby 是过渡态（已 closed、座位清空、邀请撤销），不应留在 history 栈里被返回。
      navigate(`/rooms/${result.roomId}`, { replace: true });
    } catch (err) {
      setError(translateApiError(err, language, copy.startFail));
    } finally {
      setBusy(false);
    }
  };

  const dismiss = async () => {
    if (!lobbyId || !(await dialog.confirm(copy.dismissLobbyConfirm, copy.dismissLobby))) return;
    await api(`/lobbies/${lobbyId}`, { method: 'DELETE' });
    navigate('/', { replace: true });
  };

  const leave = async () => {
    if (!lobbyId) return;
    await api(`/lobbies/${lobbyId}/leave`, { method: 'POST' });
    navigate('/', { replace: true });
  };

  const kick = (userId: string) => {
    if (!lobbyId) return;
    void api(`/lobbies/${lobbyId}/kick`, { method: 'POST', body: { userId } })
      .then(() => queryClient.invalidateQueries({ queryKey: ['lobby', lobbyId] }))
      .catch((err: unknown) => setError(translateApiError(err, language, copy.startFail)));
  };

  // ---------- 公开 / 私人（18-HALL-PUBLIC-ROOMS） ----------

  /** 房主切换公开状态：这是「下一局」的偏好，start 时复制进新房。幂等。 */
  const toggleVisibility = (next: boolean) => {
    if (!lobbyId || busy) return;
    setBusy(true);
    setError(null);
    void api<{ isPublic: boolean }>(`/lobbies/${lobbyId}/visibility`, { method: 'POST', body: { isPublic: next } })
      .then(() => queryClient.invalidateQueries({ queryKey: ['lobby', lobbyId] }))
      .catch((err: unknown) => setError(translateApiError(err, language, copy.visibilityFail)))
      .finally(() => setBusy(false));
  };

  // ---------- 用户主持人（17-USER-HOST-MODE） ----------

  const [hostPrompt, setHostPrompt] = useState<{ userId: string; nickname: string } | null>(null);
  const promptedRequests = useRef(new Set<string>());

  const refreshLobby = () => queryClient.invalidateQueries({ queryKey: ['lobby', lobbyId] });

  const hostRequest = () => {
    if (!lobbyId) return;
    void api(`/lobbies/${lobbyId}/host/request`, { method: 'POST' })
      .then(() => refreshLobby())
      .catch((err: unknown) => setError(translateApiError(err, language, copy.hostApplyFail)));
  };

  const hostApprove = (userId: string) => {
    if (!lobbyId) return;
    void api(`/lobbies/${lobbyId}/host/approve`, { method: 'POST', body: { userId } })
      .then(() => refreshLobby())
      .catch((err: unknown) => setError(translateApiError(err, language, copy.hostReviewFail)));
  };

  const hostReject = (userId: string) => {
    if (!lobbyId) return;
    void api(`/lobbies/${lobbyId}/host/reject`, { method: 'POST', body: { userId } })
      .then(() => refreshLobby())
      .catch((err: unknown) => setError(translateApiError(err, language, copy.hostReviewFail)));
  };

  /** 房主撤销某人的主持身份：降级为普通玩家 */
  const hostRevoke = (userId: string) => {
    if (!lobbyId) return;
    void api(`/lobbies/${lobbyId}/host/revoke`, { method: 'POST', body: { userId } })
      .then(() => refreshLobby())
      .catch((err: unknown) => setError(translateApiError(err, language, copy.hostReviewFail)));
  };

  const hostResign = () => {
    if (!lobbyId) return;
    void api(`/lobbies/${lobbyId}/host/resign`, { method: 'POST' })
      .then(() => refreshLobby())
      .catch((err: unknown) => setError(translateApiError(err, language, copy.hostResignFail)));
  };

  // 会客厅没有事件流，靠 2 秒轮询快照发现待审申请（同一申请只提示一次）
  useEffect(() => {
    if (!data || !isHost) return;
    const current = new Set(data.hostRequests.map((r) => r.userId));
    for (const id of [...promptedRequests.current]) if (!current.has(id)) promptedRequests.current.delete(id);
    const next = data.hostRequests.find((r) => !promptedRequests.current.has(r.userId));
    if (!next) return;
    promptedRequests.current.add(next.userId);
    setHostPrompt(next);
  }, [data, isHost]);

  const inviteFriends = async (nativeShare = false) => {
    if (!lobbyId || busy) return;
    setBusy(true);
    setError(null);
    try {
      const { token } = await api<{ token: string; kind: 'lobby' }>(`/lobbies/${lobbyId}/invite`, { method: 'POST' });
      if (nativeShare) {
        shareTapInvite('lobby', token, (failure) => setError(failure === 'unavailable' ? copy.tapInviteUnavailable : copy.tapInviteFailed));
      } else {
        await navigator.clipboard.writeText(inviteUrl(siteOrigin(), token, 'lobby'));
        setInviteCopied(true);
      }
    } catch (err) {
      setError(translateApiError(err, language, copy.startFail));
    } finally {
      setBusy(false);
    }
  };

  if (!session) {
    return (
      <main className="shell">
        <p className="muted">{copy.needLoginForRoom}</p>
        <button className="btn btn-primary" onClick={() => navigate(`/login?next=/lobbies/${lobbyId}`)}>{copy.login}</button>
      </main>
    );
  }

  if (poll.isPending) {
    return <main className="shell page-loading"><p className="muted">{copy.loadingRound}</p></main>;
  }

  // 等待室被解散 / 闲置回收 / 被移出
  if (poll.isError || !data) {
    const code = poll.error instanceof ApiError ? poll.error.code : null;
    // start() 单事务会把 lobby_members 清掉，紧跟其后 broadcastLobbyStarted 推送房间；
    // 推送丢失 / ws 重连中时，snapshot 会返 FORBIDDEN。客户端此时再 snapshot 一次
    // （DB 已经回到 closed 且 selectedPuzzle 清空），期望看到同样错误。
    // 这里不再主动拉房间：后端没有"lobby → 最近房间"映射（v3 故意解耦）；
    // 真正可靠的兜底是 ws 推送，所以引导用户重新进入页面让 ws 重新订阅。
    return (
      <main className="shell">
        <p className="error-text" role="alert">
          {code === 'MEMBER_RESTRICTED' ? copy.kickedFromRoom : copy.lobbyDismissed}
        </p>
        <button className="btn" onClick={() => navigate('/')}>{copy.back}</button>
      </main>
    );
  }

  return (
    <main className="shell narrow">
      <header className="topbar topbar-title">
        <button className="btn btn-ghost btn-sm" onClick={back}>{copy.back}</button>
        <h1 className="brand brand-sm">{copy.lobbyTitle}</h1>
      </header>

      <section className="panel stack">
        <p className="lobby-summary">
          {format(copy.roomOf, { name: data.members.find((m) => m.isHost)?.nickname ?? '', n: data.members.length, cap: data.capacity })}
        </p>

        <MemberList
          state={{ members: data.members, hostRequests: data.hostRequests }}
          me={me}
          isHost={isHost}
          onKick={kick}
          onRequestHost={hostRequest}
          onApproveHost={hostApprove}
          onRejectHost={hostReject}
          onRevokeHost={hostRevoke}
          onResignHost={hostResign}
        />

        {data.hostMode === 'user' && <p className="muted">{copy.hostModeNotice}</p>}

        {isHost ? (
          <div className="stack">
            <PuzzleSelection title={data.selectedPuzzle?.title ?? null} href={`/library?mode=select&lobby=${lobbyId}&lang=${language}`} />
            <button className="btn btn-primary" disabled={busy || !data.selectedPuzzle} onClick={() => void startRound()}>
              {busy ? copy.submitting : copy.startRound}
            </button>
            <div className="visibility-box">
              <VisibilityToggle checked={data.isPublic} disabled={busy} onChange={toggleVisibility} />
            </div>
            <div className="hint-row">
              {isTapH5 && <button className="btn" disabled={busy} onClick={() => void inviteFriends(true)}>{copy.tapInviteFriends}</button>}
              <button className={isTapH5 ? 'btn btn-ghost' : 'btn'} disabled={busy} onClick={() => void inviteFriends()}>{isTapH5 ? copy.copyWebInvite : copy.invite}</button>
              <button
                className="btn btn-danger"
                disabled={busy}
                onClick={() => void dismiss()}
              >
                {copy.dismissLobby}
              </button>
            </div>
          </div>
        ) : (
          <div className="stack">
            {data.selectedPuzzle && <p>{copy.currentPuzzle}：{data.selectedPuzzle.title}</p>}
            <p className="muted">{copy.lobbyWaitingHint}</p>
            <button className="btn" onClick={() => void leave()}>{copy.leaveLobby}</button>
          </div>
        )}

        {inviteCopied && <Toast message={copy.inviteCopied} onDone={() => setInviteCopied(false)} />}
        {error && <p className="error-text" role="alert">{error}</p>}
      </section>

      {/* 房主审核主持申请：批准后对方接管本局判定 */}
      <Modal
        open={hostPrompt !== null}
        onOpenChange={(open) => { if (!open) setHostPrompt(null); }}
        title={format(copy.hostRequestNotice, { name: hostPrompt?.nickname ?? '' })}
        closeLabel={copy.cancel}
      >
        <p>{format(copy.hostRequestConfirm, { name: hostPrompt?.nickname ?? '' })}</p>
        <div className="hint-row">
          <button
            className="btn btn-primary"
            onClick={() => {
              const target = hostPrompt;
              setHostPrompt(null);
              if (target) hostApprove(target.userId);
            }}
          >
            {copy.hostApprove}
          </button>
          <button
            className="btn"
            onClick={() => {
              const target = hostPrompt;
              setHostPrompt(null);
              if (target) hostReject(target.userId);
            }}
          >
            {copy.hostReject}
          </button>
        </div>
      </Modal>
    </main>
  );
}
