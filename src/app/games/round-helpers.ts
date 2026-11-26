import type { QuizModeGroup } from '../game/quiz-types';

/** Parse numeric `level` query param when allowed, otherwise return defaultLevel. */
export function levelParam(params: URLSearchParams, allowed: readonly number[], defaultLevel: number): number {
  const n = Number(params.get('level'));
  return allowed.includes(n) ? n : defaultLevel;
}

/** Build a `QuizModeGroup` matching legacy `KlgGameKit.modeLinks(el, key, def)` markup. */
export function buildModeGroup(
  id: string,
  key: string,
  defaultValue: string,
  params: URLSearchParams,
  entries: ReadonlyArray<readonly [value: string, label: string]>,
): QuizModeGroup {
  const active = params.get(key) || defaultValue;
  return {
    id,
    links: entries.map(([val, label]) => ({
      label,
      query: val === defaultValue ? '' : `${key}=${val}`,
      active: active === val,
    })),
  };
}

export function klgMathVis(): any {
  return (window as any).KlgMathVis;
}

export function klgPlayKit(): any {
  return (window as any).KlgPlayKit;
}

export function mkBtn(text: string, label: string, fn: () => void, cls?: string): HTMLButtonElement {
  const b = Object.assign(document.createElement('button'), {
    type: 'button',
    className: 'kv-btn' + (cls ? ' ' + cls : ''),
    textContent: text,
  });
  if (label) b.setAttribute('aria-label', label);
  b.addEventListener('click', fn);
  return b;
}
