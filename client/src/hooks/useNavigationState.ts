import { useLocation } from 'react-router';

/** State that pages may pass along when they redirect. */
export interface NavigationState {
  /** Shown at the top of the next page. */
  message?: string;
  /** Where to go after logging in. */
  from?: string;
}

export const useNavigationState = (): NavigationState =>
  (useLocation().state ?? {}) as NavigationState;
