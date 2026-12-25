/** 使用真实取消信号和计时器，检查超时、主动取消和监听器释放。 */
import { getEventListeners, once } from 'node:events';
import { expect, it } from 'vitest';
import { withRequestSignal } from '../src/api/request-signal.js';

it('正常完成后清理调用方的监听器', async () => {
  const parent = new AbortController();
  const value = await withRequestSignal(parent.signal, 1000, async (signal) => {
    expect(getEventListeners(parent.signal, 'abort')).toHaveLength(1);
    return signal.aborted;
  });
  expect(value).toBe(false);
  expect(getEventListeners(parent.signal, 'abort')).toHaveLength(0);
});

it('请求开始前已取消时不执行请求', async () => {
  const parent = new AbortController();
  parent.abort();
  await expect(withRequestSignal(parent.signal, 1000, async () => 'sent')).rejects.toBe(parent.signal.reason);
});

it('请求中的取消会转发原始原因，失败后也会清理', async () => {
  const parent = new AbortController();
  const pending = withRequestSignal(parent.signal, 1000, async (signal) => {
    await once(signal, 'abort');
    throw signal.reason;
  });
  parent.abort();
  await expect(pending).rejects.toBe(parent.signal.reason);
  expect(getEventListeners(parent.signal, 'abort')).toHaveLength(0);
});

it('未传外层信号时仍能区分超时与主动取消', async () => {
  const reason = await withRequestSignal(undefined, 5, async (signal) => {
    await once(signal, 'abort');
    return signal.reason;
  });
  expect(reason.name).toBe('TimeoutError');
});
