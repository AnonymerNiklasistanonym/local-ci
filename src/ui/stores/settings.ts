import { create } from 'zustand';

export interface Settings {
  verbose: boolean;
}

export interface SettingsState extends Settings {
  setVerbose: (verbose: boolean) => void;
  toggleVerbose: () => void;
  init: (partial: Partial<Settings>) => void;
}

export const useSettingsStore = create<SettingsState>((set) => ({
  init: (partial) => set(partial),
  setVerbose: (verbose) => set({ verbose }),
  toggleVerbose: () => set((s) => ({ verbose: !s.verbose })),
  verbose: false,
}));
