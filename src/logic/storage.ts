import { Entry, FxRate, LedgerSettings, NotesMap, StockHolding } from '../types';
import { ledger } from '../lib/electron';

const ENTRIES_FILE = 'entries.jsonl';
const FX_FILE = 'fxrates.json';
const NOTES_FILE = 'notes.json';
const SETTINGS_FILE = 'settings.json';
const HOLDINGS_FILE = 'holdings.json';

export async function loadEntries(): Promise<Entry[]> {
    const payload = await ledger.read<Entry[]>(ENTRIES_FILE);
    if (!Array.isArray(payload)) {
        return [];
    }
    return payload;
}

export async function overwriteEntries(entries: Entry[]): Promise<boolean> {
    return ledger.write(ENTRIES_FILE, entries);
}

export async function appendEntry(entry: Entry): Promise<boolean> {
    return ledger.appendLine(ENTRIES_FILE, JSON.stringify(entry));
}

export async function loadFxRates(): Promise<FxRate[]> {
    const payload = await ledger.read<FxRate[]>(FX_FILE);
    if (!Array.isArray(payload)) {
        return [];
    }
    return payload;
}

export async function saveFxRates(rates: FxRate[]): Promise<boolean> {
    return ledger.write(FX_FILE, rates);
}

export async function loadNotes(): Promise<NotesMap> {
    const payload = await ledger.read<NotesMap>(NOTES_FILE);
    if (!payload || typeof payload !== 'object') {
        return {};
    }
    return payload;
}

export async function saveNotes(notes: NotesMap): Promise<boolean> {
    return ledger.write(NOTES_FILE, notes);
}

export async function loadSettings(): Promise<LedgerSettings> {
    const payload = await ledger.read<LedgerSettings>(SETTINGS_FILE);
    if (!payload || typeof payload !== 'object') {
        return { baseKRW: 0, baseUSD: 0 };
    }
    const baseKRW = Number(payload.baseKRW);
    const baseUSD = Number(payload.baseUSD);
    return {
        baseKRW: Number.isFinite(baseKRW) ? baseKRW : 0,
        baseUSD: Number.isFinite(baseUSD) ? baseUSD : 0,
    };
}

export async function saveSettings(settings: LedgerSettings): Promise<boolean> {
    return ledger.write(SETTINGS_FILE, settings);
}

export async function loadHoldings(): Promise<StockHolding[]> {
    const payload = await ledger.read<StockHolding[] | null>(HOLDINGS_FILE);
    if (!Array.isArray(payload)) {
        return [];
    }
    return payload.map((holding) => ({
        ...holding,
        trades: Array.isArray(holding.trades) ? holding.trades : [],
    }));
}

export async function saveHoldings(holdings: StockHolding[]): Promise<boolean> {
    return ledger.write(HOLDINGS_FILE, holdings);
}

export async function deleteEntriesByDate(date: string): Promise<boolean> {
    return ledger.deleteByDate(date);
}

export async function deleteEntryById(id: string): Promise<boolean> {
    return ledger.deleteEntry(id);
}

export async function refreshEntryCache(): Promise<boolean> {
    return ledger.refreshEntries();
}
