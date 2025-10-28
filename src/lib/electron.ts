import { Entry, FxRate, NotesMap, StockHolding, WindowLedgerAPI } from '../types';

declare global {
    interface Window {
        ledger?: WindowLedgerAPI;
    }
}

interface FallbackState {
    entries: Entry[];
    fxRates: FxRate[];
    notes: NotesMap;
    holdings: StockHolding[];
}

const FALLBACK_STATE_KEY = 'flowin-ledger:fallback-state';

function loadFallbackState(): FallbackState {
    if (typeof window === 'undefined' || !window.localStorage) {
        return { entries: [], fxRates: [], notes: {}, holdings: [] };
    }
    const raw = window.localStorage.getItem(FALLBACK_STATE_KEY);
    if (!raw) {
        return { entries: [], fxRates: [], notes: {}, holdings: [] };
    }
    try {
        const parsed = JSON.parse(raw) as FallbackState;
        return {
            entries: Array.isArray(parsed.entries) ? parsed.entries : [],
            fxRates: Array.isArray(parsed.fxRates) ? parsed.fxRates : [],
            notes: parsed.notes && typeof parsed.notes === 'object' ? parsed.notes : {},
            holdings: Array.isArray(parsed.holdings) ? parsed.holdings : [],
        };
    } catch (_err) {
        return { entries: [], fxRates: [], notes: {}, holdings: [] };
    }
}

function saveFallbackState(state: FallbackState) {
    if (typeof window === 'undefined' || !window.localStorage) {
        return;
    }
    window.localStorage.setItem(FALLBACK_STATE_KEY, JSON.stringify(state));
}

function createFallbackLedger(): WindowLedgerAPI | null {
    if (typeof window === 'undefined' || !window.localStorage) {
        return null;
    }

    return {
        async read(name: string) {
            const state = loadFallbackState();
            if (name === 'entries.jsonl') {
                return state.entries;
            }
            if (name === 'fxrates.json') {
                return state.fxRates;
            }
            if (name === 'notes.json') {
                return state.notes;
            }
            if (name === 'holdings.json') {
                return state.holdings;
            }
            const raw = window.localStorage.getItem(`flowin-ledger:${name}`);
            return raw ? JSON.parse(raw) : null;
        },
        async write(name: string, data: unknown) {
            const state = loadFallbackState();
            if (name === 'entries.jsonl' && Array.isArray(data)) {
                state.entries = data as Entry[];
                saveFallbackState(state);
                return true;
            }
            if (name === 'fxrates.json' && Array.isArray(data)) {
                state.fxRates = data as FxRate[];
                saveFallbackState(state);
                return true;
            }
            if (name === 'notes.json' && data && typeof data === 'object') {
                state.notes = data as NotesMap;
                saveFallbackState(state);
                return true;
            }
            if (name === 'holdings.json' && Array.isArray(data)) {
                state.holdings = data as StockHolding[];
                saveFallbackState(state);
                return true;
            }
            window.localStorage.setItem(`flowin-ledger:${name}`, JSON.stringify(data));
            return true;
        },
        async appendLine(name: string, line: string) {
            if (name !== 'entries.jsonl') {
                return false;
            }
            try {
                const parsed = JSON.parse(line) as Entry;
                const state = loadFallbackState();
                state.entries.push(parsed);
                saveFallbackState(state);
                return true;
            } catch (_err) {
                return false;
            }
        },
        async deleteByDate(date: string) {
            const state = loadFallbackState();
            state.entries = state.entries.filter((entry) => entry.date !== date);
            if (state.notes[date]) {
                delete state.notes[date];
            }
            saveFallbackState(state);
            return true;
        },
        async deleteEntry(id: string) {
            const state = loadFallbackState();
            state.entries = state.entries.filter((entry) => entry.id !== id);
            saveFallbackState(state);
            return true;
        },
        async refreshEntries() {
            return true;
        },
        window(action: 'min' | 'max' | 'close' | 'toggleMax') {
            console.info(`[fallback ledger] window action requested: ${action}`);
        },
    };
}

const fallbackLedger = createFallbackLedger();

function ensureLedger(): WindowLedgerAPI {
    if (typeof window !== 'undefined' && window.ledger) {
        return window.ledger;
    }
    if (fallbackLedger) {
        return fallbackLedger;
    }
    throw new Error(
        'Ledger bridge is not available. Run inside the Electron shell so preload can expose window.ledger.'
    );
}

export function getLedger(): WindowLedgerAPI {
    return ensureLedger();
}

type LedgerKey = keyof WindowLedgerAPI;

export const ledger: WindowLedgerAPI = new Proxy({} as WindowLedgerAPI, {
    get(_target, prop: PropertyKey, receiver) {
        if (prop === '__esModule') {
            return undefined;
        }
        const api = ensureLedger();
        const value = api[prop as LedgerKey];
        if (typeof value === 'function') {
            return (...args: unknown[]) => (value as Function).apply(api, args);
        }
        return Reflect.get(api as unknown as Record<PropertyKey, unknown>, prop, receiver);
    },
});
