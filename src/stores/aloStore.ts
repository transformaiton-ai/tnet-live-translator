// src/stores/aloStore.ts
//
// Transformaiton addition (not in upstream Sokuji): ALO's panel. Whether it is open, whether ALO is in quiet mode
// (no jokes), which brain answers, and the chat so far. Kept in this computer's localStorage only.
import { create } from 'zustand';

export type AloModel = 'auto' | 'claude-haiku' | 'claude-sonnet' | 'chatgpt';
export const ALO_MODELS: readonly AloModel[] = ['auto', 'claude-haiku', 'claude-sonnet', 'chatgpt'];

export interface AloMessage {
  id: string;
  who: 'you' | 'alo';
  text: string;
  /** A failure, shown in the warning colour. */
  failed?: boolean;
}

interface AloState {
  open: boolean;
  quiet: boolean;
  model: AloModel;
  messages: AloMessage[];
  setOpen(open: boolean): void;
  toggleOpen(): void;
  setQuiet(quiet: boolean): void;
  setModel(model: AloModel): void;
  add(message: Omit<AloMessage, 'id'>): void;
  clear(): void;
}

const KEY = 'tnet.alo';
const MAX_KEPT = 60;

interface Saved { open?: boolean; quiet?: boolean; model?: AloModel; messages?: AloMessage[] }

function load(): Saved {
  try {
    const raw = typeof localStorage === 'undefined' ? null : localStorage.getItem(KEY);
    return raw ? (JSON.parse(raw) as Saved) : {};
  } catch {
    return {};
  }
}

function save(state: Pick<AloState, 'open' | 'quiet' | 'model' | 'messages'>): void {
  try {
    localStorage.setItem(KEY, JSON.stringify({ open: state.open, quiet: state.quiet, model: state.model, messages: state.messages.slice(-MAX_KEPT) }));
  } catch {
    // Storage full or unavailable: the panel still works for this session.
  }
}

const saved = load();
let counter = 0;

export const useAloStore = create<AloState>((set, get) => ({
  open: saved.open ?? true,
  quiet: saved.quiet ?? false,
  model: saved.model && ALO_MODELS.includes(saved.model) ? saved.model : 'auto',
  messages: Array.isArray(saved.messages) ? saved.messages.slice(-MAX_KEPT) : [],
  setOpen: (open) => { set({ open }); save(get()); },
  toggleOpen: () => { set({ open: !get().open }); save(get()); },
  setQuiet: (quiet) => { set({ quiet }); save(get()); },
  setModel: (model) => { set({ model }); save(get()); },
  add: (message) => {
    counter += 1;
    set({ messages: [...get().messages, { ...message, id: `${Date.now()}-${counter}` }].slice(-MAX_KEPT) });
    save(get());
  },
  clear: () => { set({ messages: [] }); save(get()); },
}));
