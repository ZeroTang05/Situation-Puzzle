/** 单人对局与创作试玩共用的对话滚动逻辑。 */
import { useEffect, useRef } from 'react';

/** 提问时跟随最新消息，揭晓时从结算开头读起，后续翻阅由玩家控制。 */
export function useSoloChatScroll(turnCount: number, finished: boolean) {
  const chatRef = useRef<HTMLElement>(null);
  const resultRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (finished) {
      resultRef.current?.scrollIntoView({ block: 'start' });
      return;
    }
    const chat = chatRef.current;
    if (chat) chat.scrollTo({ top: chat.scrollHeight, behavior: 'smooth' });
  }, [turnCount, finished]);

  return { chatRef, resultRef };
}
