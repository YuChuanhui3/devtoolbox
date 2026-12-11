import DOMPurify from 'dompurify';
import { MathfieldElement } from 'mathlive';
import 'mathlive/fonts.css';

MathfieldElement.fontsDirectory = null;
MathfieldElement.soundsDirectory = null;
// MathLive uses an editable keyboard sink inside its shadow root.
MathfieldElement.createHTML = (html) => DOMPurify.sanitize(html, {
  ADD_ATTR: ['contenteditable', 'part'],
});

export { MathfieldElement };

export function createMathfield(source: string, label: string): MathfieldElement {
  const field = new MathfieldElement();
  field.mathVirtualKeyboardPolicy = 'manual';
  field.setAttribute('aria-label', label);
  field.value = source;
  return field;
}

export function convertMathfield(source: string, format: 'ascii-math' | 'typst'): string {
  const field = createMathfield(source, '');
  field.hidden = true;
  document.body.append(field);
  try {
    return field.getValue(format);
  } finally {
    field.remove();
  }
}
