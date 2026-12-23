// Only scan a bounded prefix on each edit. Keep partial and escaped JSON in
// the JSON editor so its diagnostics and unescape actions remain available.
export function detectLanguage(input: string) {
  const prefix = input.slice(0, 16384).trimStart();
  if (!prefix) return null;
  const text = prefix.replace(/\/\*[\s\S]*?\*\/|\/\/[^\n]*|^[ \t]*#(?!\s*(?:include|define|pragma)\b)[^\n]*/gm, '').trimStart();
  if (/^\\?[{\["]|^(?:true|false|null|-?\d+(?:\.\d+)?(?:e[+-]?\d+)?)\s*$/.test(text)) return 'JSON';
  const code = text.replace(/"(?:\\.|[^"\\\n])*"|'(?:\\.|[^'\\\n])*'/g, '""');
  if (/\bfn\s+\w+\s*[<(]|\b(?:let mut|impl|pub struct|pub enum|use std)\b|\b(?:println|vec|assert_eq)!|\blet\s+\w+\s*(?:=|:)/.test(code)) return 'Rust';
  if (/^package\s+\w+\s*(?:$|\n)|\bfunc\s+(?:\([^)]*\)\s*)?\w+\s*\(|\bfmt\.\w+\(|\b\w+\s*:=/m.test(code)) return 'Go';
  if (/\b(?:def|elif|except|lambda)\s+|^\s*(?:from\s+\S+\s+import\s|import\s+[\w.]+\s*$|(?:class|if|for|while|with)\s+[^\n]+:|print\s*\()|\b(?:True|False|None)\b/m.test(code)) return 'Python';
  if (/\bstd::|\b(?:namespace|template\s*<|constexpr|cout\s*<<|cin\s*>>)|#\s*include\s*<(?:iostream|vector|string|map|algorithm|bits\/stdc\+\+\.h)>|\bclass\s+[^{}]+\{[^}]*}\s*;/.test(code)) return 'C++';
  if (/\b(?:class|interface|record|public enum)\s+\w+|\b(?:public|private|protected)\s+\w+|\bSystem\.(?:out|err)\.|\b(?:import|package)\s+[\w.]+;|\bString\s+\w+/.test(code)) return 'Java';
  if (/#\s*(?:include|define|pragma)\b|\b(?:int|void|char|double|float|long|unsigned|struct|typedef)\s+[*\w]+|\b(?:printf|puts|scanf)\s*\(/.test(code)) return 'C';
  if (/^[\w.]+\s*=\s*[^;]+$/.test(code)) return 'Python';
  return null;
}
