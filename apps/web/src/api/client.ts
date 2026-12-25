/**
 * HTTP 客户端：统一信封、稳定错误码、requestId 透出。
 * 单人请求 credentials: 'omit'——不携带会话（docs/rebuild/08-SOLO.md §3）。
 */
import type { ErrorCode } from '@jev/contracts';
import { displayError, type Language } from '@jev/i18n';
import { OtpSendError } from '../auth/otp-cooldown.js';
import { apiUrl, authorizationHeader, captureBearerToken, isTapH5, languageHeader } from '../app-runtime.js';
import { withRequestSignal } from './request-signal.js';

export class ApiError extends Error {
  constructor(
    public readonly code: ErrorCode | string,
    message: string,
    public readonly params?: Record<string, unknown>,
    public readonly status?: number,
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

interface RequestOptions {
  method?: 'GET' | 'POST' | 'PATCH' | 'PUT' | 'DELETE';
  body?: unknown;
  /** 单人接口必须 omit */
  credentials?: 'omit' | 'include';
  idempotencyKey?: string;
  signal?: AbortSignal;
  timeoutMs?: number;
}

export async function api<T>(path: string, options: RequestOptions = {}): Promise<T> {
  return withRequestSignal(options.signal, options.timeoutMs ?? 60_000, (signal) => request<T>(path, options, signal));
}

async function request<T>(path: string, options: RequestOptions, signal: AbortSignal): Promise<T> {
  const headers: Record<string, string> = {};
  if (options.body !== undefined) headers['Content-Type'] = 'application/json';
  if (options.idempotencyKey) headers['Idempotency-Key'] = options.idempotencyKey;

  const response = await fetch(apiUrl(path), {
    method: options.method ?? 'GET',
    headers: { ...headers, ...(options.credentials === 'omit' ? {} : authorizationHeader()), ...languageHeader() },
    signal,
    credentials: options.credentials ?? (isTapH5 ? 'omit' : 'include'),
    ...(options.body !== undefined ? { body: JSON.stringify(options.body) } : {}),
  }).catch((cause: unknown) => {
    if (cause instanceof Error && cause.name === 'AbortError') throw cause;
    const message = languageHeader()['X-Jev-Language'] === 'en' ? 'Connection failed. Please retry.' : '连接服务器失败，请重试';
    const error = new ApiError('NETWORK_ERROR', message);
    error.cause = cause;
    throw error;
  });

  // App 壳：登录/会话刷新响应会带 set-auth-token 头，顺手更新本地令牌
  if (options.credentials !== 'omit') captureBearerToken(response);
  const payload = (await response.json().catch((error: unknown) => {
    if (signal.aborted) throw signal.reason ?? error;
    return null;
  })) as
    | { data?: T; error?: { code: string; message: string; params?: Record<string, unknown> } }
    | null;

  if (!response.ok || !payload || payload.error) {
    const error = payload?.error;
    throw new ApiError(error?.code ?? 'INTERNAL', error?.message ?? 'Request failed', error?.params, response.status);
  }
  return payload.data as T;
}

/**
 * 把服务端抛出的 ApiError 翻译成本地语言：code 是稳定枚举，
 * 客户端通过 @jev/i18n 的 displayError() 给出对用户友好的文案。
 * 服务端原始 message（目前为中文）只在 code 未注册或 fallback 不存在时使用。
 */
export function translateApiError(error: unknown, language: Language, fallback: string): string {
  if (error instanceof ApiError) return displayError(error.code, language, fallback);
  if (error instanceof OtpSendError && error.code) return displayError(error.code, language, fallback);
  if (error instanceof Error) return error.message;
  return fallback;
}
