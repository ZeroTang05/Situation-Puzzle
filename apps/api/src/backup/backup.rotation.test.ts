/** 轮转范围验证：新旧自动备份共享保留份数，手动备份不参与。 */
import { describe, expect, it } from 'vitest';
import { scheduledRotationCandidates } from './backup.service.js';
import { backupKey } from './storage.js';

const prefix = 'backup/海龟汤/';
const scheduled = `${prefix}scheduled/`;

function backup(directory: string, stamp: string) {
  return {
    key: backupKey(directory, 'jev', new Date(stamp)),
    size: 1024,
    lastModified: stamp,
    createdAt: stamp,
  };
}

describe('定时备份轮转', () => {
  const latest = backup(scheduled, '2026-12-08T08:00:00Z');
  const legacyRecent = backup(prefix, '2026-12-07T08:00:00Z');
  const manual = backup(prefix, '2026-12-06T08:00:00Z');
  const legacyExpired = backup(prefix, '2026-12-05T08:00:00Z');
  const nested = backup(`${scheduled}other-project/`, '2026-12-04T08:00:00Z');
  const expired = backup(scheduled, '2026-12-03T08:00:00Z');
  const items = [latest, legacyRecent, manual, legacyExpired, nested, expired];
  const audited = new Set([legacyRecent.key, legacyExpired.key]);

  it('新旧自动档案一起轮转，不删除手动备份或子目录中的其他档案', () => {
    expect(scheduledRotationCandidates(items, scheduled, audited, 2)).toEqual([legacyExpired, expired]);
  });

  it('保留份数为 0 时不选出任何待删除档案', () => {
    expect(scheduledRotationCandidates(items, scheduled, audited, 0)).toEqual([]);
  });
});
