import { create } from 'zustand';
import type { ActiveElement, Language } from '../types/structural';

const ACTIVE_ELEMENT_KEY = 'hkstructviz_active_element';
const VALID_ELEMENTS: ActiveElement[] = [
  'beam',
  'column',
  'slab',
  'wall',
  'staircase',
  'pad-footing',
  'pile-cap',
  'project',
];

function detectInitialElement(): ActiveElement {
  try {
    if (typeof window !== 'undefined') {
      const hash = window.location.hash;
      if (hash.startsWith('#state=')) {
        const parsed = JSON.parse(decodeURIComponent(atob(hash.slice('#state='.length))));
        if (parsed && VALID_ELEMENTS.includes(parsed.element)) {
          return parsed.element as ActiveElement;
        }
      }
      const saved = window.localStorage.getItem(ACTIVE_ELEMENT_KEY);
      if (saved && VALID_ELEMENTS.includes(saved as ActiveElement)) {
        return saved as ActiveElement;
      }
    }
  } catch {
    // Fallback to beam on malformed hash or disabled storage
  }
  return 'beam';
}

export interface AppUiState {
  lang: Language;
  activeElement: ActiveElement;
  changelogOpen: boolean;
  setLang: (lang: Language) => void;
  setActiveElement: (el: ActiveElement) => void;
  setChangelogOpen: (open: boolean) => void;
}

export const useAppUiStore = create<AppUiState>((set) => ({
  lang: 'zh-HK',
  activeElement: detectInitialElement(),
  changelogOpen: false,
  setLang: (lang) => set({ lang }),
  setActiveElement: (activeElement) => {
    try {
      if (typeof window !== 'undefined') {
        window.localStorage.setItem(ACTIVE_ELEMENT_KEY, activeElement);
      }
    } catch {
      // Static app remains usable without localStorage
    }
    set({ activeElement });
  },
  setChangelogOpen: (changelogOpen) => set({ changelogOpen }),
}));
