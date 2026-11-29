import type { AppRoute } from '../context/AppContext';

/**
 * Central feature toggle switch.
 * Flip any flag from `false` to `true` to re-enable it across the entire app.
 */
export const FEATURES = {
  auth: false,
  curriculum: false,
  chemquest: false,
  workspace: false,
  chemmentor: false,
} as const;

export function isRouteEnabled(route: AppRoute): boolean {
  if (route === 'curriculum') return FEATURES.curriculum;
  if (route === 'chemquest') return FEATURES.chemquest;
  if (route === 'workspace') return FEATURES.workspace;
  if (route === 'chemmentor') return FEATURES.chemmentor;
  return true;
}
