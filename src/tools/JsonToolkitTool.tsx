import { useReceiveText } from '@/components/tool/SendToTool';
import { lazy, Suspense, useState } from 'react';
import { ArrowLeftRight, Code2, Braces, FileDiff, ListTree, ShieldCheck } from 'lucide-react';
import { ToolkitTabs } from '@/components/tool/ToolkitTabs';
import { useToolContext } from '@/components/tool/ToolContext';
import { useDraftAutosave } from '@/hooks/useDraftAutosave';
import { useI18n } from '@/i18n/I18nProvider';
import { useToolkitMode } from '@/hooks/useToolkitMode';
import { LazyPanel } from '@/components/tool/LazyPanel';
import { ConverterPanel } from './json-toolkit/ConverterPanel';
import { DiffPanel } from './json-toolkit/DiffPanel';
import { LanguageFormatPanel } from './json-toolkit/LanguageFormatPanel';
import { JsonPathPanel } from './json-toolkit/JsonPathPanel';
import { SchemaPanel } from './json-toolkit/SchemaPanel';

const JsonToCodeTool = lazy(() => import('./JsonToCodeTool'));

type ToolkitMode = 'format' | 'path' | 'schema' | 'diff' | 'convert' | 'code';

interface ToolkitDraft {
  input: string;
  diffRight: string;
}

function readDraft(raw: string): ToolkitDraft {
  if (!raw) return { input: '', diffRight: '' };
  try {
    const parsed = JSON.parse(raw) as unknown;
    if (parsed && typeof parsed === 'object' && !Array.isArray(parsed) && ('input' in parsed || 'right' in parsed)) {
      const pair = parsed as { input?: unknown; right?: unknown };
      return {
        input: typeof pair.input === 'string' ? pair.input : '',
        diffRight: typeof pair.right === 'string' ? pair.right : '',
      };
    }
  } catch {
    /* 旧版草稿就是纯文本输入，直接回退 */
  }
  return { input: raw, diffRight: '' };
}

export default function JsonToolkitTool() {
  const { t } = useI18n();
  const toolContext = useToolContext();
  const [restored] = useState(() => readDraft(toolContext?.initialInput ?? ''));
  const [mode, setMode] = useToolkitMode<ToolkitMode>(['format', 'path', 'schema', 'diff', 'convert', 'code'], 'format');
  const [inputState, setInputState] = useState(restored.input);
  const [diffRightState, setDiffRightState] = useState(restored.diffRight);

  const { markDirty } = useDraftAutosave(
    () =>
      inputState || diffRightState
        ? JSON.stringify({ input: inputState, right: diffRightState })
        : null,
    [inputState, diffRightState],
    () => {
      setInputState('');
      setDiffRightState('');
    },
  );

  const setInput = (value: string) => {
    markDirty();
    setInputState(value);
  };

  const setDiffRight = (value: string) => {
    markDirty();
    setDiffRightState(value);
  };

  const panelProps = { input: inputState, setInput };

  const receipt = useReceiveText('json-toolkit', inputState, diffRightState, setInput, setDiffRight);

  return (
    <div className="space-y-4">
      {receipt}
      <ToolkitTabs<ToolkitMode>
          value={mode}
          onChange={setMode}
          ariaLabel={t({ zh: '工具箱模式', en: 'Toolkit mode' })}
          options={[
            {
              value: 'format',
              label: t({ zh: '格式化', en: 'Format' }),
              icon: <Braces className="h-3.5 w-3.5" aria-hidden="true" />,
            },
            {
              value: 'path',
              label: t({ zh: 'JSONPath 查询', en: 'JSONPath' }),
              icon: <ListTree className="h-3.5 w-3.5" aria-hidden="true" />,
            },
            {
              value: 'schema',
              label: t({ zh: 'Schema', en: 'Schema' }),
              icon: <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />,
            },
            {
              value: 'diff',
              label: t({ zh: 'JSON 对比', en: 'Diff' }),
              icon: <FileDiff className="h-3.5 w-3.5" aria-hidden="true" />,
            },
            {
              value: 'convert',
              label: t({ zh: '格式转换', en: 'Convert' }),
              icon: <ArrowLeftRight className="h-3.5 w-3.5" aria-hidden="true" />,
            },
            { value: 'code', label: t({ zh: '实体类生成', en: 'Code generation' }), icon: <Code2 className="h-3.5 w-3.5" aria-hidden="true" /> },
          ]}
      />

      <LazyPanel active={mode === 'format'}>
        <LanguageFormatPanel {...panelProps} active={mode === 'format'} />
      </LazyPanel>
      <LazyPanel active={mode === 'path'}>
        <JsonPathPanel {...panelProps} active={mode === 'path'} />
      </LazyPanel>
      <LazyPanel active={mode === 'schema'}>
        <SchemaPanel {...panelProps} active={mode === 'schema'} />
      </LazyPanel>
      <LazyPanel active={mode === 'diff'}>
        <DiffPanel
          {...panelProps}
          active={mode === 'diff'}
          right={diffRightState}
          setRight={setDiffRight}
        />
      </LazyPanel>
      <LazyPanel active={mode === 'convert'}>
        <ConverterPanel {...panelProps} active={mode === 'convert'} />
      </LazyPanel>

      <LazyPanel active={mode === 'code'}>
        <Suspense fallback={<p role="status">{t({ zh: '正在加载代码生成器…', en: 'Loading code generator…' })}</p>}>
          <JsonToCodeTool {...panelProps} />
        </Suspense>
      </LazyPanel>

      <p className="text-center text-[11px] leading-5 text-ink-3">
        {t({
          zh: '六种模式共享同一份输入：粘贴一次，即可格式化、查询、校验、对比，生成 13 种语言实体类，或进行数据格式互转 · 切换模式不会丢失各自的输出与选项',
          en: 'All six modes share one input: paste once, then format, query, validate, diff, generate entity classes in 13 languages, or convert data formats · switching modes keeps each panel\'s output and options',
        })}
      </p>
    </div>
  );
}
