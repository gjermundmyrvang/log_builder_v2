import { useSyncExternalStore } from 'react';

export type Tab = 'build' | 'cutlist' | 'assembly';
const TABS: Tab[] = ['build', 'cutlist', 'assembly'];

const read = (): Tab => {
  const h = window.location.hash.slice(1) as Tab;
  return TABS.includes(h) ? h : 'build';
};
const subscribe = (cb: () => void) => {
  window.addEventListener('hashchange', cb);
  return () => window.removeEventListener('hashchange', cb);
};

/** Hash routing keeps the app working on GitHub Pages without server rewrites. */
export function useTab(): [Tab, (t: Tab) => void] {
  const tab = useSyncExternalStore(subscribe, read, () => 'build' as Tab);
  return [tab, (t) => { window.location.hash = t; }];
}
