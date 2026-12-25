/** 验证平台启动参数的边界，不依赖 TapTap 宿主。 */
import { expect, it } from 'vitest';
import { tapInvitePath } from '../src/rooms/taptap-invite.js';

const token = '0123456789abcdef0123456789abcdef';

it.each(['lobby', 'room'])('保留 %s 邀请的原始令牌', (kind) => {
  expect(tapInvitePath({ query: { sceneParam: `${kind}:${token}` } })).toBe(`/${kind}/invite/${token}`);
});

it('普通唤起、空参数和不合法的邀请都不触发跳转', () => {
  for (const launch of [undefined, null, {}, { query: null }, { query: {} }]) {
    expect(tapInvitePath(launch)).toBeNull();
  }
  for (const sceneParam of [null, 1, [`room:${token}`], 'room:abc', `other:${token}`, `lobby:${token}?next=/me`]) {
    expect(tapInvitePath({ query: { sceneParam } })).toBeNull();
  }
});
