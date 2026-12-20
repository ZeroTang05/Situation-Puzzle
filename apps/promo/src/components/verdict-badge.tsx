/** 判定徽标：直接使用站内 .verdict-badge 样式类与 i18n 文案，按需放大。 */
import { displayVerdict } from '@jev/i18n';
import type { CSSProperties } from 'react';
import { usePromoCopy } from '../locale';

export function VerdictBadge({ verdict, scale = 1, style }: { verdict: string; scale?: number; style?: CSSProperties }) {
  const { language } = usePromoCopy();
  return (
    <span
      className={`verdict-badge verdict-${verdict}`}
      style={{ fontSize: 13 * scale, padding: `${2 * scale}px ${10 * scale}px`, borderRadius: 4 * scale, borderWidth: Math.max(1, scale * 0.9), ...style }}
    >
      {displayVerdict(verdict, language)}
    </span>
  );
}
