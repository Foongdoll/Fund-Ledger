export type EntryType = 'income' | 'expense';
export type EntryCurrency = 'usd' | 'krw';

export type EntryConversionSide = 'source' | 'target';

export interface Entry {
    id: string;
    date: string; // YYYY-MM-DD
    type: EntryType;
    amountUSD: number;
    amountKRW?: number;
    memo?: string;
    account?: string;
    tags?: string[];
    feeUSD?: number;
    baseCurrency?: EntryCurrency;
    fxConversion?: boolean;
    fxConversionGroupId?: string;
    fxConversionSide?: EntryConversionSide;
    fxRateApplied?: number;
}

export interface FxRate {
    date: string;
    usdkrw: number;
}

export type NotesMap = Record<string, string>;

export type FilterType = 'all' | EntryType;

export interface LedgerFilters {
    query: string;
    startDate?: string;
    endDate?: string;
    type: FilterType;
    account?: string;
    tags: string[];
}

export interface PaginatedResult<T> {
    items: T[];
    page: number;
    pageSize: number;
    totalItems: number;
    totalPages: number;
}

export interface DailyAggregate {
    date: string;
    incomeUSD: number;
    expenseUSD: number;
    incomeKRW: number;
    expenseKRW: number;
    netUSD: number;
    netKRW: number;
}

export interface LedgerStats {
    totalIncomeUSD: number;
    totalIncomeKRW: number;
    totalExpenseUSD: number;
    totalExpenseKRW: number;
    netUSD: number;
    netKRW: number;
    avgDailyIncomeUSD: number;
    avgDailyExpenseUSD: number;
    avgDailyIncomeKRW: number;
    avgDailyExpenseKRW: number;
    peakIncomeDate?: string;
    peakIncomeAmountUSD?: number;
    peakIncomeAmountKRW?: number;
    peakExpenseDate?: string;
    peakExpenseAmountUSD?: number;
    peakExpenseAmountKRW?: number;
}

export type CurrencyMode = 'usd' | 'krw';

export type PieMode = 'type' | 'account' | 'tags';

export interface BreakdownItem {
    label: string;
    valueUSD: number;
    valueKRW: number;
}

export interface AccountHoldings {
    account: string;
    usd: number;
    krw: number;
}

export interface ActualBalances {
    usd: number;
    krw: number;
}

export type StockTradeType = 'buy' | 'sell';

export interface StockTrade {
    id: string;
    date: string;
    type: StockTradeType;
    quantity: number;
    price: number;
    fee?: number;
    memo?: string;
}

export interface StockHolding {
    id: string;
    symbol: string;
    name?: string;
    quantity: number;
    averagePrice: number;
    currency: EntryCurrency;
    tags?: string[];
    memo?: string;
    trades: StockTrade[];
    createdAt: string;
    updatedAt: string;
}

export interface HoldingDraftPayload {
    symbol: string;
    name?: string;
    quantity: number;
    averagePrice: number;
    currency: EntryCurrency;
    tags?: string[];
    memo?: string;
}

export interface HoldingTradeDraftPayload {
    date: string;
    type: StockTradeType;
    quantity: number;
    price: number;
    fee?: number;
    memo?: string;
}

export interface HoldingsSummary {
    totals: ActualBalances;
    accounts: AccountHoldings[];
}

export interface EvaluatedEntry {
    entry: Entry;
    fxRate: number;
    fxResolvedDate?: string;
    missingFx: boolean;
    evaluatedKRW: number;
    totalIncomeUSD: number;
    totalExpenseUSD: number;
    totalIncomeKRW: number;
    totalExpenseKRW: number;
    netUSD: number;
    netKRW: number;
    feeUSD: number;
    feeKRW: number;
}

export type Period = 'day' | 'week' | 'month' | 'year';

export interface LedgerSettings {
    baseKRW: number;
    baseUSD: number;
}

export interface WindowLedgerAPI {
    read<T = unknown>(name: string): Promise<T>;
    write(name: string, data: unknown): Promise<boolean>;
    appendLine(name: string, line: string): Promise<boolean>;
    deleteByDate(date: string): Promise<boolean>;
    deleteEntry(id: string): Promise<boolean>;
    refreshEntries(): Promise<boolean>;
    window(action: 'min' | 'max' | 'close' | 'toggleMax'): void;
}
