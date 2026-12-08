/** 音效提示点：场景内帧号 + 音效名，由各场景导出、soundtrack.tsx 统一换算到总时间线。 */
export type SfxName = 'bubbles' | 'impact' | 'whoosh' | 'sparkle' | 'drop' | 'pop' | 'pop-soft' | 'card' | 'send' | 'tap' | 'hint' | 'solved' | 'typing';

export interface Cue {
  at: number;
  sfx: SfxName;
  volume: number;
  /** 截断时长（帧），用于打字声这类长素材 */
  length?: number;
}
