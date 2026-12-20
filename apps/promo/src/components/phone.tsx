/**
 * 手机样机 + 对局界面的各个部件。界面按站内样式重画（apps/web/src/styles.css 的
 * .turn / .turn-bubble / .hint-capsule / .story-card），逻辑宽度 340px，整体放大显示。
 */
import type { CSSProperties, ReactNode } from 'react';
import { Img } from 'remotion';
import { confidenceLabel } from '@jev/i18n';
import { RGB } from '../anim';
import { SANS } from '../fonts';
import { storySeaUrl } from '../visual-assets';
import { VerdictBadge } from './verdict-badge';
import { usePromoCopy } from '../locale';

export const PHONE_W = 340;
export const PHONE_H = 536;

/** 手机外框：内部内容按逻辑尺寸排版，再整体缩放 */
export function Phone({ scale, children, style }: { scale: number; children: ReactNode; style?: CSSProperties }) {
  const bezel = 9;
  return (
    <div
      style={{
        position: 'absolute',
        width: PHONE_W * scale + bezel * 2,
        height: PHONE_H * scale + bezel * 2,
        padding: bezel,
        borderRadius: 46,
        background: 'linear-gradient(160deg, #24384f, #0b1626 45%, #1a2c42)',
        boxShadow: `0 30px 80px rgba(0, 0, 0, 0.55), 0 0 0 1px rgba(150, 186, 216, 0.22), 0 0 60px rgba(${RGB.accent}, 0.08)`,
        ...style,
      }}
    >
      <div style={{ width: PHONE_W * scale, height: PHONE_H * scale, borderRadius: 38, overflow: 'hidden', background: '#010b18' }}>
        <div
          style={{
            width: PHONE_W,
            height: PHONE_H,
            transform: `scale(${scale})`,
            transformOrigin: '0 0',
            fontFamily: SANS,
            color: 'var(--ink)',
            fontSize: 16,
            lineHeight: 1.6,
            background: 'radial-gradient(circle at 70% 0, #17476e 0, transparent 300px), #010b18',
            display: 'flex',
            flexDirection: 'column',
            padding: '0 12px 10px',
          }}
        >
          {children}
        </div>
      </div>
    </div>
  );
}

/** 状态栏 + 顶栏（返回 / 标题 / 右侧按钮） */
export function PhoneTopbar({ title, left, right }: { title: string; left: string; right: string }) {
  const btn: CSSProperties = { padding: '2px 7px', border: '1px solid var(--line)', borderRadius: 5, fontSize: 13, color: 'var(--muted)', fontWeight: 600 };
  return (
    <>
      <div style={{ height: 26, display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontSize: 12, fontWeight: 700, padding: '6px 10px 0' }}>
        <span>9:41</span>
        <span style={{ display: 'flex', gap: 4, alignItems: 'center' }}>
          <span style={{ width: 16, height: 9, borderRadius: 2, border: '1.5px solid var(--ink)' }} />
        </span>
      </div>
      <div style={{ height: 40, display: 'grid', gridTemplateColumns: '1fr auto 1fr', alignItems: 'center' }}>
        <span style={{ ...btn, justifySelf: 'start' }}>{left}</span>
        <strong style={{ fontSize: 16 }}>{title}</strong>
        <span style={{ ...btn, justifySelf: 'end' }}>{right}</span>
      </div>
    </>
  );
}

/** 汤面卡片：背景是站内同款海底图 */
export function StoryCard({ label, text }: { label: string; text: string }) {
  return (
    <div
      style={{
        position: 'relative',
        padding: 10,
        border: '1px solid var(--line)',
        borderRadius: 8,
        overflow: 'hidden',
        flex: 'none',
      }}
    >
      <Img src={storySeaUrl} style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover', objectPosition: 'center 45%' }} />
      <div style={{ position: 'relative' }}>
        <p style={{ margin: '0 0 3px', fontSize: 12, color: 'var(--accent)', fontWeight: 600 }}>{label}</p>
        <p style={{ margin: 0, fontSize: 14, lineHeight: 1.5 }}>{text}</p>
      </div>
    </div>
  );
}

interface TurnProps {
  kind: 'ask' | 'solve';
  /** 多人房间里显示提问者昵称 */
  name?: string;
  text: ReactNode;
  /** 入场进度 0→1（高度展开 + 淡入） */
  appear: number;
  /** 判定出现进度 0→1；为 0 时显示「判定中」 */
  verdictIn: number;
  verdict?: string;
  confidence?: number;
  pendingText: string;
  /** 判定行尾部附加内容（如「主持人判定」） */
  extra?: ReactNode;
  /** 判定为 0 时附加在气泡下方的内容（如主持人按钮） */
  pendingExtra?: ReactNode;
}

/** 一条提问 / 还原：问题与判定同处一个气泡，样式对应站内 .turn-bubble */
export function Turn({ kind, name, text, appear, verdictIn, verdict, confidence, pendingText, extra, pendingExtra }: TurnProps) {
  const { language } = usePromoCopy();
  return (
    <div
      style={{
        maxHeight: appear * 160,
        marginTop: appear * 10,
        overflow: 'hidden',
        opacity: appear,
        transform: `translateY(${(1 - appear) * 12}px)`,
        alignSelf: 'flex-end',
        maxWidth: '88%',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'flex-end',
        flex: 'none',
      }}
    >
      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          gap: 4,
          padding: '6px 10px',
          border: `1px solid ${kind === 'ask' ? `rgba(${RGB.accent}, .38)` : 'var(--line)'}`,
          borderRadius: '12px 12px 3px 12px',
          background: kind === 'ask' ? `rgba(${RGB.accent}, .12)` : 'var(--panel)',
        }}
      >
        <p style={{ margin: 0, lineHeight: 1.45, fontSize: 15 }}>
          {name && <strong style={{ color: 'var(--accent)', fontWeight: 600 }}>{name}{language === 'en' ? ': ' : '：'}</strong>}
          {text}
        </p>
        {verdictIn <= 0 && <p style={{ margin: 0, fontSize: 13, color: 'var(--muted)' }}>{pendingText}</p>}
        {verdictIn <= 0 && pendingExtra}
        {verdictIn > 0 && verdict && (
          <p style={{ margin: 0, display: 'flex', alignItems: 'center', gap: 8 }}>
            <VerdictBadge verdict={verdict} style={{ padding: '1px 6px', lineHeight: 1.3, transform: `scale(${verdictIn})`, display: 'inline-flex' }} />
            {confidence !== undefined && (
              <small style={{ color: 'var(--muted)', fontSize: 12, opacity: verdictIn }}>{confidenceLabel(confidence, language)}</small>
            )}
            {extra}
          </p>
        )}
      </div>
    </div>
  );
}

/** 提示胶囊：样式对应站内 .hint-capsule */
export function HintCapsule({ label, text, appear }: { label: string; text: string; appear: number }) {
  return (
    <div
      style={{
        position: 'absolute',
        top: 8,
        left: 0,
        right: 0,
        padding: '7px 10px',
        border: `1px solid rgba(${RGB.gold}, 0.4)`,
        borderRadius: 5,
        background: 'rgba(22, 43, 57, .97)',
        color: 'var(--gold)',
        opacity: appear,
        transform: `translateY(${(1 - appear) * 10}px)`,
        zIndex: 5,
        boxShadow: `0 8px 24px rgba(0,0,0,.35), 0 0 18px rgba(${RGB.gold}, ${0.25 * appear})`,
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontSize: 13, lineHeight: '18px' }}>
        <strong style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
          <BulbIcon /> {label}
        </strong>
        <span style={{ display: 'flex', gap: 4, color: 'var(--muted)' }}>
          <span style={{ border: '1px solid var(--line)', padding: '0 6px', fontSize: 12 }}>←</span>
          <span style={{ border: '1px solid var(--line)', padding: '0 6px', fontSize: 12 }}>→</span>
        </span>
      </div>
      <p style={{ margin: '3px 0 0', lineHeight: 1.45, fontSize: 13 }}>{text}</p>
    </div>
  );
}

function BulbIcon() {
  return (
    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round">
      <path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-3.6 10.8c.7.6 1.1 1.3 1.1 2.2h5c0-.9.4-1.6 1.1-2.2A6 6 0 0 0 12 3Z" />
    </svg>
  );
}

/** 底部输入区：「提问 / 还原真相」页签 + 输入框 + 发送按钮；content 为空时显示占位文字 */
export function Composer({ tab, content, placeholder, labels }: { tab: 'ask' | 'solve'; content: ReactNode; placeholder: string; labels: { ask: string; solve: string } }) {
  const filled = content !== null && content !== '';
  const tabStyle = (active: boolean): CSSProperties => ({
    flex: 1,
    textAlign: 'center',
    padding: '3px 0',
    fontSize: 13,
    fontWeight: 600,
    color: active ? 'var(--accent)' : 'var(--muted)',
    borderBottom: `2px solid ${active ? 'var(--accent)' : 'transparent'}`,
  });
  return (
    <div style={{ flex: 'none', paddingTop: 6 }}>
      <div style={{ display: 'flex', marginBottom: 6 }}>
        <span style={tabStyle(tab === 'ask')}>{labels.ask}</span>
        <span style={tabStyle(tab === 'solve')}>{labels.solve}</span>
      </div>
      <div style={{ display: 'flex', gap: 6 }}>
        <div
          style={{
            flex: 1,
            minHeight: 40,
            padding: '8px 10px',
            border: `1px solid ${filled ? `rgba(${RGB.accent}, .5)` : 'var(--line)'}`,
            borderRadius: 5,
            background: 'var(--field)',
            fontSize: 14,
            lineHeight: '22px',
            color: filled ? 'var(--ink)' : 'var(--muted)',
            whiteSpace: 'nowrap',
            overflow: 'hidden',
          }}
        >
          {filled ? content : placeholder}
        </div>
        <div
          style={{
            width: 40,
            borderRadius: 5,
            background: 'var(--accent)',
            display: 'grid',
            placeItems: 'center',
            color: 'var(--accent-ink)',
          }}
        >
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round">
            <path d="M5 12h14M13 6l6 6-6 6" />
          </svg>
        </div>
      </div>
    </div>
  );
}
