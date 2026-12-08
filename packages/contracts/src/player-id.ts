/** 对外玩家 ID：以 J 开头，序号至少显示六位，可以原样复制或小写输入。 */
import { z } from 'zod';

const maxPlayerNumber = 2_147_483_647;

export const playerIdSchema = z.string().trim().toUpperCase()
  .regex(/^J(?:\d{6}|[1-9]\d{6,9})$/)
  .refine((value) => {
    const number = Number(value.slice(1));
    return number > 0 && number <= maxPlayerNumber;
  });

/** 数据库序号与公开 ID 一一对应，补零仅用于显示。 */
export function formatPlayerId(number: number): string {
  return playerIdSchema.parse(`J${String(number).padStart(6, '0')}`);
}
