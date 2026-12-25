/** 题库：筛选、最新发布/受欢迎排序、署名与赞踩计数、单人开始或房主选题（11-VOTES-AND-AUTHORSHIP.md §3/§5）。 */
import { useNavigate, useSearchParams } from 'react-router';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { api, translateApiError } from '../api/client.js';
import { useLanguage } from '../state/language.js';
import { useBack } from '../back.js';
import { soloStore } from '../solo/local-store.js';
import { useEffect, useRef, useState } from 'react';
import type { Session } from '../session.js';
import { AuthorLabel } from './vote-buttons.js';
import { openOrGetLobby } from '../rooms/create-lobby.js';
import { compactVoteCount } from './vote-count.js';
import { VoteIcon } from './vote-icon.js';
import { CatalogPagination } from './pagination.js';

interface PuzzleItem {
  id: string;
  legacyId: string | null;
  title: string;
  surface: string;
  difficulty: 'easy' | 'medium' | 'hard' | null;
  category: 'honkaku' | 'henkaku' | null;
  durationMinutes: number | null;
  contentWarnings: string[];
  language: string;
  versionId: string;
  authorDisplay: { mode: 'anonymous' | 'signature'; name: string | null };
  upCount: number;
  downCount: number;
}

interface PuzzlePage {
  items: PuzzleItem[];
  total: number;
  totalPages: number;
  page: number;
}

export function LibraryPage({ session, sessionPending = false }: { session: Session | null; sessionPending?: boolean }) {
  const { copy, language } = useLanguage();
  const navigate = useNavigate();
  const back = useBack('/');
  const [params, setParams] = useSearchParams();
  const requestedPage = Number(params.get('page') ?? 1);
  const page = Number.isSafeInteger(requestedPage) && requestedPage > 0 ? requestedPage : 1;
  const gridRef = useRef<HTMLDivElement>(null);
  const mode = params.get('mode') === 'select' ? 'select' : 'solo';
  const sort = params.get('sort') === 'latest' ? 'latest' : 'popular';
  const difficultyParam = params.get('difficulty');
  const difficulty: 'easy' | 'medium' | 'hard' | null =
    difficultyParam === 'easy' || difficultyParam === 'medium' || difficultyParam === 'hard'
      ? difficultyParam
      : null;
  const categoryParam = params.get('category');
  const category: 'honkaku' | 'henkaku' | null =
    categoryParam === 'honkaku' || categoryParam === 'henkaku' ? categoryParam : null;
  const [playedIds, setPlayedIds] = useState<Set<string>>(new Set());
  const [followupError, setFollowupError] = useState<string | null>(null);
  const [openingPuzzleId, setOpeningPuzzleId] = useState<string | null>(null);

  // 按页直接请求，翻页期间保留列表位置并暂停旧题目的操作。
  const listKey = ['puzzles', 'numbered', language, sort, difficulty, category] as const;
  const { data, isLoading, error, isFetching, isPlaceholderData, refetch } = useQuery<PuzzlePage>({
    queryKey: [...listKey, page],
    queryFn: ({ signal }) => {
      const qs = new URLSearchParams({ language, sort, limit: '50', page: String(page) });
      if (difficulty) qs.set('difficulty', difficulty);
      if (category) qs.set('category', category);
      return api<PuzzlePage>(`/puzzles?${qs.toString()}`, { signal });
    },
    placeholderData: (previousData, previousQuery) =>
      previousQuery?.queryKey.slice(0, -1).every((value, index) => value === listKey[index])
        ? keepPreviousData(previousData) : undefined,
  });
  const items = data?.items;

  // 本地已玩标记：单人历史不上传，只在浏览器提示本人
  useEffect(() => {
    void soloStore.listSessions().then((rows) => {
      setPlayedIds(new Set(rows.map((r) => r.puzzleId)));
    });
  }, []);

  const onPick = (puzzle: PuzzleItem) => {
    if (mode === 'select') {
      const lobbyId = params.get('lobby');
      const followupRoomId = params.get('followup');
      if (followupRoomId) {
        // 再来一题：选定新题后创建独立新房并一键迁移合格成员（10-ROOM-LIFECYCLE-REVISION §一.7）。
        // 新房替换题库页（replace）：结算页 → library → 新房的栈里 library 不出现,
        // 新房按返回直接回到结算页对应的上一级。
        setFollowupError(null);
        void api<{ targetRoomId: string }>('/rooms/followup', {
          method: 'POST',
          body: { sourceRoomId: followupRoomId, puzzleId: puzzle.id, language },
        })
          .then((result) => navigate(`/rooms/${result.targetRoomId}`, { replace: true }))
          .catch((err: unknown) => setFollowupError(translateApiError(err, language, copy.createRoomFail)));
        return;
      }
      if (lobbyId) {
        // 题库是 lobby 的"选菜过渡态":选完回 lobby 时把题库从 history 移除。
        navigate(`/lobbies/${lobbyId}?selectPuzzle=${puzzle.id}&lang=${language}`, { replace: true });
      } else {
        // 从首页开房登录后先选题，此时还没有会客厅。
        void openRoomWithPuzzle(puzzle);
      }
      return;
    }
    // 题库是单人的"选菜过渡态":选完进入单人页时把题库从 history 移除。
    navigate(`/solo/${puzzle.id}?lang=${language}`, { replace: true });
  };

  /** 建等待室后直接带上这道题；登录回跳保留题目与语言。 */
  const openRoomWithPuzzle = async (puzzle: PuzzleItem) => {
    const selectionParams = new URLSearchParams(params);
    selectionParams.set('mode', 'select');
    selectionParams.set('pick', puzzle.id);
    selectionParams.set('lang', language);
    const selection = `/library?${selectionParams.toString()}`;
    if (!session) {
      navigate(`/login?next=${encodeURIComponent(selection)}`);
      return;
    }
    if (openingPuzzleId) return;
    setOpeningPuzzleId(puzzle.id);
    setFollowupError(null);
    try {
      const lobby = await openOrGetLobby();
      // 题库 → lobby:题库是"选菜过渡态",选完进 lobby 时把题库从 history 移除。
      navigate(`/lobbies/${lobby.lobbyId}?selectPuzzle=${encodeURIComponent(puzzle.id)}&lang=${language}`, { replace: true });
    } catch (err) {
      setFollowupError(translateApiError(err, language, copy.createRoomFail));
      setOpeningPuzzleId(null);
    }
  };

  useEffect(() => {
    const pick = params.get('pick');
    if (!pick || !session || isPlaceholderData || !items?.some((item) => item.id === pick)) return;
    const puzzle = items.find((item) => item.id === pick)!;
    const next = new URLSearchParams(params);
    next.delete('pick');
    setParams(next, { replace: true });
    void openRoomWithPuzzle(puzzle);
    // 登录回跳只处理一次，按钮仍由用户主动触发。
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [items, session, params, isPlaceholderData]);

  const setSort = (value: 'latest' | 'popular') => {
    const next = new URLSearchParams(params);
    next.set('sort', value);
    next.delete('page');
    setParams(next, { replace: true });
  };

  const setDifficulty = (value: 'easy' | 'medium' | 'hard' | null) => {
    const next = new URLSearchParams(params);
    if (value === null) next.delete('difficulty');
    else next.set('difficulty', value);
    next.delete('page');
    setParams(next, { replace: true });
  };

  const setCategory = (value: 'honkaku' | 'henkaku' | null) => {
    const next = new URLSearchParams(params);
    if (value === null) next.delete('category');
    else next.set('category', value);
    next.delete('page');
    setParams(next, { replace: true });
  };

  /** 更新网址中的页码（replace：题库内翻页不占历史栈，返回一次即离开题库），翻页后把视线带回新列表的开头。 */
  const setPage = (value: number) => {
    const next = new URLSearchParams(params);
    next.set('page', String(value));
    setParams(next, { replace: true });
    gridRef.current?.scrollIntoView({ block: 'start', behavior: 'smooth' });
  };

  return (
    <main className="shell">
      <header className="topbar topbar-title">
        <button className="btn btn-ghost btn-sm" onClick={back}>
          {copy.back}
        </button>
        <h1 className="brand">{copy.library}</h1>
      </header>
      {/* 筛选条：排序 / 难度 / 类别各成一组胶囊，比三行整宽 tab 省掉大半屏高度 */}
      <div className="filter-bar">
        <div className="filter-row" role="group" aria-label={copy.sort}>
          <span className="filter-label">{copy.sort}</span>
          <button className={`chip ${sort === 'popular' ? 'active' : ''}`} aria-pressed={sort === 'popular'} onClick={() => setSort('popular')}>
            {copy.sortPopular}
          </button>
          <button className={`chip ${sort === 'latest' ? 'active' : ''}`} aria-pressed={sort === 'latest'} onClick={() => setSort('latest')}>
            {copy.sortLatest}
          </button>
        </div>
        {/* 难度筛选：catalog 接口支持 difficulty=easy|medium|hard，空=全部 */}
        <div className="filter-row" role="group" aria-label={copy.difficultyField}>
          <span className="filter-label">{copy.difficultyField}</span>
          <button className={`chip ${difficulty === null ? 'active' : ''}`} aria-pressed={difficulty === null} onClick={() => setDifficulty(null)}>
            {copy.difficultyAll}
          </button>
          <button className={`chip ${difficulty === 'easy' ? 'active' : ''}`} aria-pressed={difficulty === 'easy'} onClick={() => setDifficulty('easy')}>
            {copy.easy}
          </button>
          <button className={`chip ${difficulty === 'medium' ? 'active' : ''}`} aria-pressed={difficulty === 'medium'} onClick={() => setDifficulty('medium')}>
            {copy.medium}
          </button>
          <button className={`chip ${difficulty === 'hard' ? 'active' : ''}`} aria-pressed={difficulty === 'hard'} onClick={() => setDifficulty('hard')}>
            {copy.hard}
          </button>
        </div>
        {/* 类别筛选：本格=汤底须现实合理，变格=允许超自然；空=全部 */}
        <div className="filter-row" role="group" aria-label={copy.categoryField}>
          <span className="filter-label">{copy.categoryField}</span>
          <button className={`chip ${category === null ? 'active' : ''}`} aria-pressed={category === null} onClick={() => setCategory(null)}>
            {copy.categoryAll}
          </button>
          <button className={`chip ${category === 'honkaku' ? 'active' : ''}`} aria-pressed={category === 'honkaku'} onClick={() => setCategory('honkaku')}>
            {copy.honkaku}
          </button>
          <button className={`chip ${category === 'henkaku' ? 'active' : ''}`} aria-pressed={category === 'henkaku'} onClick={() => setCategory('henkaku')}>
            {copy.henkaku}
          </button>
        </div>
      </div>
      {isLoading && <p className="muted">{copy.libraryLoading}</p>}
      {error && <div role="alert"><p className="error-text">{copy.libraryLoadFail}</p><button className="btn btn-sm" onClick={() => void refetch()}>{copy.retry}</button></div>}
      {followupError && <p className="error-text" role="alert">{followupError}</p>}
      <div ref={gridRef} className={`puzzle-grid${isPlaceholderData ? ' is-page-loading' : ''}`} aria-busy={isFetching}>
        {items?.map((puzzle) => (
          <article key={puzzle.id} className="panel puzzle-card">
            <div className="puzzle-card-heading">
              <h2>{puzzle.title}</h2>
              <div className="puzzle-card-badges">
                {playedIds.has(puzzle.id) && <span className="puzzle-played">{copy.played}</span>}
                {puzzle.category && <span className="puzzle-card-category">{puzzle.category === 'honkaku' ? copy.honkaku : copy.henkaku}</span>}
                {puzzle.difficulty && (
                  <span className={`puzzle-card-difficulty puzzle-card-difficulty-${puzzle.difficulty}`}>
                    {puzzle.difficulty === 'easy' ? copy.easy : puzzle.difficulty === 'hard' ? copy.hard : copy.medium}
                  </span>
                )}
              </div>
            </div>
            <p className="puzzle-surface">{puzzle.surface}</p>
            <footer className="puzzle-card-footer">
              <div className="puzzle-card-meta">
                <span className="puzzle-card-author"><AuthorLabel mode={puzzle.authorDisplay.mode} name={puzzle.authorDisplay.name} /></span>
                <span className="puzzle-card-votes" aria-label={copy.voteGroup}>
                  <span className="vote-mark vote-mark-up" aria-label={`${copy.voteUp} ${puzzle.upCount}`}>
                    <VoteIcon direction="up" /> {compactVoteCount(puzzle.upCount)}
                  </span>
                  <span className="vote-mark vote-mark-down" aria-label={`${copy.voteDown} ${puzzle.downCount}`}>
                    <VoteIcon direction="down" /> {compactVoteCount(puzzle.downCount)}
                  </span>
                </span>
                <div className="puzzle-card-actions">
                  <button className="btn btn-sm btn-primary" disabled={isPlaceholderData || openingPuzzleId !== null} onClick={() => onPick(puzzle)}>{openingPuzzleId === puzzle.id && mode === 'select' ? copy.creating : mode === 'select' ? copy.selectPuzzle : copy.solo}</button>
                  {mode !== 'select' && <button className="btn btn-sm btn-compact" disabled={sessionPending || isPlaceholderData || openingPuzzleId !== null} onClick={() => void openRoomWithPuzzle(puzzle)}>{openingPuzzleId === puzzle.id ? copy.creating : copy.catalogOpenRoom}</button>}
                </div>
              </div>
            </footer>
          </article>
        ))}
      </div>
      {data && <CatalogPagination page={page} totalPages={data.totalPages} total={data.total} busy={isFetching} onPage={setPage} />}
      {!session && mode === 'select' && (
        <p className="muted">{copy.libraryNeedLogin}</p>
      )}
    </main>
  );
}
