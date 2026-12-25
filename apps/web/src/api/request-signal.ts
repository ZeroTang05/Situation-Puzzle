/** 旧版 Android WebView 缺少 AbortSignal.any / timeout，用同一个控制器处理取消和超时。 */
export async function withRequestSignal<T>(
  parent: AbortSignal | undefined,
  timeoutMs: number,
  request: (signal: AbortSignal) => Promise<T>,
): Promise<T> {
  if (parent?.aborted) throw parent.reason ?? new DOMException('Request cancelled', 'AbortError');

  const controller = new AbortController();
  const cancel = () => controller.abort(parent?.reason);
  parent?.addEventListener('abort', cancel, { once: true });
  const timer = setTimeout(() => {
    controller.abort(new DOMException('Request timed out', 'TimeoutError'));
  }, timeoutMs);

  try {
    // 读完响应体才清理，避免收到响应头后失去超时和取消能力。
    return await request(controller.signal);
  } finally {
    clearTimeout(timer);
    parent?.removeEventListener('abort', cancel);
  }
}
