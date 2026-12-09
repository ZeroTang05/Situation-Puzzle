/** 标明当前操作由 AI 判定；还原时可选用大模型。 */
import { useLanguage } from '../state/language.js';

export function AiJudgeControls({ mode, useLargeModel, disabled, onChange }: {
  mode: 'ask' | 'solve';
  useLargeModel: boolean;
  disabled: boolean;
  onChange: (value: boolean) => void;
}) {
  const { copy } = useLanguage();
  return (
    <div className="ai-judge-controls">
      <span className="ai-verdict-label">{mode === 'solve' && useLargeModel ? copy.aiLargeJudgeMode : copy.aiJudgeMode}</span>
      {mode === 'solve' && (
        <label className="large-model-toggle">
          <input type="checkbox" role="switch" checked={useLargeModel} disabled={disabled} onChange={(event) => onChange(event.target.checked)} />
          {copy.aiLargeModelSwitch}
        </label>
      )}
    </div>
  );
}
