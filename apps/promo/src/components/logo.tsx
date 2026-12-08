/**
 * 品牌图标（apps/web/public/icon.svg 的同款路径）拆成三层分别做动画：
 * 汤碗升起、问号一笔写出、问号的点落进汤里。
 */
interface LogoProps {
  size: number;
  /** 汤碗 0→1：从下方升起并淡入 */
  bowl?: number;
  /** 问号笔画 0→1：描边写出 */
  stroke?: number;
  /** 点 0→1：从上方落到原位 */
  dot?: number;
  /** 是否画圆角底板 */
  plate?: boolean;
}

export function Logo({ size, bowl = 1, stroke = 1, dot = 1, plate = true }: LogoProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" style={{ overflow: 'visible' }}>
      {plate && <rect width="64" height="64" rx="15" fill="#0a1522" />}
      <g transform={`translate(0 ${3 + (1 - bowl) * 14})`} opacity={bowl}>
        <path d="M11 35h42c-1.3 12.5-9.5 20-21 20s-19.7-7.5-21-20Z" fill="#7dd8c6" />
        <path d="M14 39h36" stroke="#0a1522" strokeWidth="2.5" strokeLinecap="round" opacity=".55" />
      </g>
      <path
        d="M24 18c0-5.2 3.7-8.7 8.4-8.7 4.6 0 8 2.8 8 7.1 0 5.2-8.3 5.4-8.3 8.8"
        fill="none"
        stroke="#e6c07d"
        strokeWidth="5"
        strokeLinecap="round"
        pathLength={1}
        strokeDasharray={1}
        strokeDashoffset={1 - stroke}
        opacity={stroke > 0 ? 1 : 0}
      />
      <circle cx="32" cy={32 - (1 - dot) * 22} r="2.8" fill="#e6c07d" opacity={dot > 0 ? 1 : 0} />
    </svg>
  );
}
