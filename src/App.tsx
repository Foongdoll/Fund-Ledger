import React, { useCallback, useEffect, useMemo, useState } from 'react';
import TitleBar from './components/TitleBar';
import EntryForm, { EntryFormData } from './components/EntryForm';
import FxConversionCard from './components/FxConversionCard';
import EntryTable, { SortKey, SortOrder } from './components/EntryTable';
import FxConversionTable from './components/FxConversionTable';
import ConfirmDialog from './components/ConfirmDialog';
import Charts from './components/Charts';
import StatsPanel from './components/StatsPanel';
import Pager from './components/Pager';
import NoteEditor from './components/NoteEditor';
import ToastStack, { ToastTone } from './components/ToastStack';
import InsightsPanel from './components/InsightsPanel';
import HoldingsPanel from './components/HoldingsPanel';
import {
    appendEntry,
    deleteEntryById,
    loadEntries,
    loadFxRates,
    loadHoldings,
    loadNotes,
    loadSettings,
    overwriteEntries,
    refreshEntryCache,
    saveFxRates,
    saveHoldings,
    saveNotes,
    saveSettings,
} from './logic/storage';
import { paginate } from './logic/paginate';
import {
    buildBreakdown,
    buildCumulativeBalance,
    buildDailyAggregates,
    computeActualHoldings,
    computeStats,
    evaluateEntries,
} from './logic/calc';
import {
    CurrencyMode,
    Entry,
    FxRate,
    HoldingDraftPayload,
    HoldingTradeDraftPayload,
    LedgerSettings,
    NotesMap,
    Period,
    PieMode,
    StockHolding,
    StockTrade,
} from './types';
import { ledger } from './lib/electron';
import {
    filterEvaluationsByPeriod,
    formatPeriodRangeLabel,
    getPeriodRange,
} from './logic/filter';

const PAGE_SIZE = 20;

function getTodayKST(): string {
    const now = new Date();
    const utc = now.getTime() + now.getTimezoneOffset() * 60000;
    const kstOffsetMs = 9 * 60 * 60000;
    const kstDate = new Date(utc + kstOffsetMs);
    const year = kstDate.getUTCFullYear();
    const month = String(kstDate.getUTCMonth() + 1).padStart(2, '0');
    const day = String(kstDate.getUTCDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
}

const baseCardStyle = {
    border: '1px solid #1f2937',
    borderRadius: 10,
    padding: 12,
    background: 'rgba(15,23,42,0.6)',
    marginBottom: 16,
    overflow: 'hidden',
};

const leftColumnStyle: React.CSSProperties = {
    flex: '0 0 400px',
    display: 'flex',
    flexDirection: 'column',
    height: '100%',
    overflowY: 'auto',
    paddingRight: 8,
    scrollbarWidth: 'thin' as any,
    scrollbarColor: 'rgba(148,163,184,0.6) rgba(15,23,42,0.5)',
};

const rightColumnStyle: React.CSSProperties = {
    flex: 1,
    display: 'flex',
    flexDirection: 'column',
    height: '100%',
    overflow: 'hidden',
    minWidth: 0,
};

const tabButtonStyle: React.CSSProperties = {
    borderRadius: 999,
    border: '1px solid #1f2937',
    background: 'rgba(15,23,42,0.6)',
    color: '#e5e7eb',
    padding: '6px 16px',
    cursor: 'pointer',
    fontSize: 12,
    fontWeight: 600,
};

export type ToastMessage = {
    id: number;
    message: string;
    tone: ToastTone;
};

const holdingsSymbolSort = (a: StockHolding, b: StockHolding) =>
    a.symbol.localeCompare(b.symbol);

function sortHoldingsBySymbol(list: StockHolding[]) {
    return [...list].sort(holdingsSymbolSort);
}

const holdingTradeSort = (a: StockTrade, b: StockTrade) => {
    const dateCompare = a.date.localeCompare(b.date);
    if (dateCompare !== 0) {
        return dateCompare;
    }
    return a.id.localeCompare(b.id);
};

function sortTradesByDate(trades: StockTrade[]) {
    return [...trades].sort(holdingTradeSort);
}

const scrollbarStyles = `
body,
#flowin-app-root {
    scrollbar-width: thin;
    scrollbar-color: rgba(148,163,184,0.6) rgba(15,23,42,0.5);
}
body::-webkit-scrollbar,
#flowin-app-root::-webkit-scrollbar,
#flowin-app-root *::-webkit-scrollbar {
    width: 10px;
    height: 10px;
}
body::-webkit-scrollbar-track,
#flowin-app-root::-webkit-scrollbar-track,
#flowin-app-root *::-webkit-scrollbar-track {
    background: rgba(15,23,42,0.8);
    border-radius: 12px;
    border: 1px solid rgba(30,41,59,0.8);
}
body::-webkit-scrollbar-thumb,
#flowin-app-root::-webkit-scrollbar-thumb,
#flowin-app-root *::-webkit-scrollbar-thumb {
    background: linear-gradient(145deg, #1d4ed8, #9333ea);
    border-radius: 12px;
    border: 2px solid rgba(15,23,42,0.85);
}
body::-webkit-scrollbar-thumb:hover,
#flowin-app-root::-webkit-scrollbar-thumb:hover,
#flowin-app-root *::-webkit-scrollbar-thumb:hover {
    background: linear-gradient(145deg, #38bdf8, #a855f7);
}
body::-webkit-scrollbar-corner,
#flowin-app-root::-webkit-scrollbar-corner,
#flowin-app-root *::-webkit-scrollbar-corner {
    background: transparent;
}
`;

function App() {
    const [entries, setEntries] = useState<Entry[]>([]);
    const [fxRates, setFxRates] = useState<FxRate[]>([]);
    const [notes, setNotes] = useState<NotesMap>({});
    const [holdings, setHoldings] = useState<StockHolding[]>([]);
    const [selectedDate, setSelectedDate] = useState<string>(getTodayKST());
    const [period, setPeriod] = useState<Period>('month');
    const [currencyMode, setCurrencyMode] = useState<CurrencyMode>('usd');
    const [pieMode, setPieMode] = useState<PieMode>('type');
    const [page, setPage] = useState<number>(1);
    const [sortKey, setSortKey] = useState<SortKey>('date');
    const [sortOrder, setSortOrder] = useState<SortOrder>('desc');
    const [entryView, setEntryView] = useState<'transactions' | 'fx' | 'holdings'>('transactions');
    const [confirmState, setConfirmState] = useState<{
        message: string;
        resolve: (choice: boolean) => void;
    } | null>(null);
    const [loading, setLoading] = useState<boolean>(true);
    const [toasts, setToasts] = useState<ToastMessage[]>([]);
    const [settings, setSettings] = useState<LedgerSettings>({ baseKRW: 0, baseUSD: 0 });
    const [now, setNow] = useState<Date>(() => new Date());

    const requestConfirm = useCallback((message: string) => {
        return new Promise<boolean>((resolve) => {
            setConfirmState({ message, resolve });
        });
    }, []);

    const resolveConfirm = useCallback((decision: boolean) => {
        setConfirmState((prev) => {
            if (prev) {
                prev.resolve(decision);
            }
            return null;
        });
    }, []);

    const showToast = useCallback(
        (message: string, tone: ToastTone = 'info') => {
            const id = Date.now() + Math.random();
            setToasts((prev) => [...prev, { id, message, tone }]);
            window.setTimeout(() => {
                setToasts((prev) => prev.filter((toast) => toast.id !== id));
            }, 3400);
        },
        []
    );

    const dismissToast = useCallback((id: number) => {
        setToasts((prev) => prev.filter((toast) => toast.id !== id));
    }, []);

    useEffect(() => {
        const timer = window.setInterval(() => {
            setNow(new Date());
        }, 1000);
        return () => window.clearInterval(timer);
    }, []);

    useEffect(() => {
        const bootstrap = async () => {
            setLoading(true);
            try {
                const [
                    loadedEntries,
                    loadedFx,
                    loadedNotes,
                    loadedSettings,
                    loadedHoldings,
                ] = await Promise.all([
                    loadEntries(),
                    loadFxRates(),
                    loadNotes(),
                    loadSettings(),
                    loadHoldings(),
                ]);
                setEntries(loadedEntries);
                setFxRates(loadedFx);
                setNotes(loadedNotes);
                setSettings(loadedSettings);
                setHoldings(loadedHoldings);
            } finally {
                setLoading(false);
            }
        };
        bootstrap();
    }, []);

    const sanitizeString = (value?: string | null) => {
        if (!value) {
            return undefined;
        }
        const trimmed = value.trim();
        return trimmed.length > 0 ? trimmed : undefined;
    };

    const sanitizeSymbol = (value: string) => {
        const normalized = sanitizeString(value);
        return normalized ? normalized.toUpperCase() : '';
    };

    const sanitizeTags = (tags?: string[]) => {
        if (!tags) {
            return undefined;
        }
        const normalized = tags
            .map((tag) => sanitizeString(tag))
            .filter((tag): tag is string => Boolean(tag));
        return normalized.length > 0 ? normalized : undefined;
    };

    const persistHoldings = useCallback(
        async (next: StockHolding[], messages: { success: string; error: string }) => {
            const sorted = sortHoldingsBySymbol(next);
            try {
                const ok = await saveHoldings(sorted);
                if (!ok) {
                    showToast(messages.error, 'error');
                    return false;
                }
                setHoldings(sorted);
                showToast(messages.success, 'success');
                return true;
            } catch (_err) {
                showToast(messages.error, 'error');
                return false;
            }
        },
        [showToast]
    );

    const handleCreateHolding = useCallback(
        async (payload: HoldingDraftPayload) => {
            const symbol = sanitizeSymbol(payload.symbol);
            if (!symbol) {
                showToast('종목 심볼을 입력해 주세요.', 'error');
                return false;
            }
            const quantity = Number(payload.quantity);
            if (!Number.isFinite(quantity) || quantity < 0) {
                showToast('보유 수량이 올바르지 않습니다.', 'error');
                return false;
            }
            const averagePrice = Number(payload.averagePrice);
            if (!Number.isFinite(averagePrice) || averagePrice < 0) {
                showToast('평균 단가가 올바르지 않습니다.', 'error');
                return false;
            }
            const duplicate = holdings.some((item) => item.symbol === symbol);
            if (duplicate) {
                showToast('이미 등록된 종목입니다.', 'error');
                return false;
            }
            const nowIso = new Date().toISOString();
            const nextHolding: StockHolding = {
                id: window.crypto.randomUUID(),
                symbol,
                name: sanitizeString(payload.name),
                quantity,
                averagePrice,
                currency: payload.currency,
                memo: sanitizeString(payload.memo),
                tags: sanitizeTags(payload.tags),
                trades: [],
                createdAt: nowIso,
                updatedAt: nowIso,
            };
            return persistHoldings([...holdings, nextHolding], {
                success: '보유 종목을 추가했습니다.',
                error: '보유 종목 추가에 실패했습니다.',
            });
        },
        [holdings, persistHoldings, showToast]
    );

    const handleUpdateHolding = useCallback(
        async (id: string, payload: HoldingDraftPayload) => {
            const index = holdings.findIndex((item) => item.id === id);
            if (index === -1) {
                showToast('수정할 보유 종목을 찾지 못했습니다.', 'error');
                return false;
            }
            const symbol = sanitizeSymbol(payload.symbol);
            if (!symbol) {
                showToast('종목 심볼을 입력해 주세요.', 'error');
                return false;
            }
            const duplicate = holdings.some((item) => item.id !== id && item.symbol === symbol);
            if (duplicate) {
                showToast('동일한 심볼의 다른 보유 종목이 이미 존재합니다.', 'error');
                return false;
            }
            const quantity = Number(payload.quantity);
            if (!Number.isFinite(quantity) || quantity < 0) {
                showToast('보유 수량이 올바르지 않습니다.', 'error');
                return false;
            }
            const averagePrice = Number(payload.averagePrice);
            if (!Number.isFinite(averagePrice) || averagePrice < 0) {
                showToast('평균 단가가 올바르지 않습니다.', 'error');
                return false;
            }
            const nowIso = new Date().toISOString();
            const updatedHolding: StockHolding = {
                ...holdings[index],
                symbol,
                name: sanitizeString(payload.name),
                quantity,
                averagePrice,
                currency: payload.currency,
                memo: sanitizeString(payload.memo),
                tags: sanitizeTags(payload.tags),
                updatedAt: nowIso,
            };
            const nextHoldings = [...holdings];
            nextHoldings[index] = updatedHolding;
            return persistHoldings(nextHoldings, {
                success: '보유 종목을 수정했습니다.',
                error: '보유 종목 수정에 실패했습니다.',
            });
        },
        [holdings, persistHoldings, showToast]
    );

    const handleDeleteHolding = useCallback(
        async (id: string) => {
            const target = holdings.find((item) => item.id === id);
            if (!target) {
                showToast('삭제할 보유 종목을 찾지 못했습니다.', 'error');
                return false;
            }
            const confirmed = await requestConfirm(
                `${target.symbol} 종목을 삭제하시겠습니까? (거래 이력도 함께 삭제됩니다.)`
            );
            if (!confirmed) {
                return false;
            }
            const nextHoldings = holdings.filter((item) => item.id !== id);
            return persistHoldings(nextHoldings, {
                success: '보유 종목을 삭제했습니다.',
                error: '보유 종목 삭제에 실패했습니다.',
            });
        },
        [holdings, persistHoldings, requestConfirm, showToast]
    );

    const handleCreateHoldingTrade = useCallback(
        async (holdingId: string, payload: HoldingTradeDraftPayload) => {
            const target = holdings.find((item) => item.id === holdingId);
            if (!target) {
                showToast('거래를 추가할 보유 종목을 찾지 못했습니다.', 'error');
                return false;
            }
            const date = sanitizeString(payload.date);
            if (!date) {
                showToast('거래 일자를 입력해 주세요.', 'error');
                return false;
            }
            const quantity = Number(payload.quantity);
            if (!Number.isFinite(quantity) || quantity <= 0) {
                showToast('거래 수량이 올바르지 않습니다.', 'error');
                return false;
            }
            const price = Number(payload.price);
            if (!Number.isFinite(price) || price <= 0) {
                showToast('거래 단가가 올바르지 않습니다.', 'error');
                return false;
            }
            const fee =
                payload.fee === undefined || payload.fee === null
                    ? undefined
                    : Number(payload.fee);
            if (fee !== undefined && (!Number.isFinite(fee) || fee < 0)) {
                showToast('수수료가 올바르지 않습니다.', 'error');
                return false;
            }
            const trade: StockTrade = {
                id: window.crypto.randomUUID(),
                date,
                type: payload.type,
                quantity,
                price,
                fee,
                memo: sanitizeString(payload.memo),
            };
            const nextTrades = sortTradesByDate([...target.trades, trade]);
            const updatedHolding: StockHolding = {
                ...target,
                trades: nextTrades,
                updatedAt: new Date().toISOString(),
            };
            const nextHoldings = holdings.map((item) =>
                item.id === holdingId ? updatedHolding : item
            );
            return persistHoldings(nextHoldings, {
                success: '거래 이력을 추가했습니다.',
                error: '거래 이력 추가에 실패했습니다.',
            });
        },
        [holdings, persistHoldings, showToast]
    );

    const handleUpdateHoldingTrade = useCallback(
        async (holdingId: string, tradeId: string, payload: HoldingTradeDraftPayload) => {
            const target = holdings.find((item) => item.id === holdingId);
            if (!target) {
                showToast('거래를 수정할 보유 종목을 찾지 못했습니다.', 'error');
                return false;
            }
            const tradeIndex = target.trades.findIndex((trade) => trade.id === tradeId);
            if (tradeIndex === -1) {
                showToast('수정할 거래 이력을 찾지 못했습니다.', 'error');
                return false;
            }
            const date = sanitizeString(payload.date);
            if (!date) {
                showToast('거래 일자를 입력해 주세요.', 'error');
                return false;
            }
            const quantity = Number(payload.quantity);
            if (!Number.isFinite(quantity) || quantity <= 0) {
                showToast('거래 수량이 올바르지 않습니다.', 'error');
                return false;
            }
            const price = Number(payload.price);
            if (!Number.isFinite(price) || price <= 0) {
                showToast('거래 단가가 올바르지 않습니다.', 'error');
                return false;
            }
            const fee =
                payload.fee === undefined || payload.fee === null
                    ? undefined
                    : Number(payload.fee);
            if (fee !== undefined && (!Number.isFinite(fee) || fee < 0)) {
                showToast('수정할 수수료 값이 올바르지 않습니다.', 'error');
                return false;
            }
            const updatedTrade: StockTrade = {
                ...target.trades[tradeIndex],
                date,
                type: payload.type,
                quantity,
                price,
                fee,
                memo: sanitizeString(payload.memo),
            };
            const nextTrades = sortTradesByDate([
                ...target.trades.slice(0, tradeIndex),
                updatedTrade,
                ...target.trades.slice(tradeIndex + 1),
            ]);
            const updatedHolding: StockHolding = {
                ...target,
                trades: nextTrades,
                updatedAt: new Date().toISOString(),
            };
            const nextHoldings = holdings.map((item) =>
                item.id === holdingId ? updatedHolding : item
            );
            return persistHoldings(nextHoldings, {
                success: '거래 이력을 수정했습니다.',
                error: '거래 이력 수정에 실패했습니다.',
            });
        },
        [holdings, persistHoldings, showToast]
    );

    const handleDeleteHoldingTrade = useCallback(
        async (holdingId: string, tradeId: string) => {
            const target = holdings.find((item) => item.id === holdingId);
            if (!target) {
                showToast('거래를 삭제할 보유 종목을 찾지 못했습니다.', 'error');
                return false;
            }
            const trade = target.trades.find((item) => item.id === tradeId);
            if (!trade) {
                showToast('삭제할 거래 이력을 찾지 못했습니다.', 'error');
                return false;
            }
            const confirmed = await requestConfirm(
                `${target.symbol} ${trade.date} 거래를 삭제하시겠습니까?`
            );
            if (!confirmed) {
                return false;
            }
            const nextTrades = target.trades.filter((item) => item.id !== tradeId);
            const updatedHolding: StockHolding = {
                ...target,
                trades: nextTrades,
                updatedAt: new Date().toISOString(),
            };
            const nextHoldings = holdings.map((item) =>
                item.id === holdingId ? updatedHolding : item
            );
            return persistHoldings(nextHoldings, {
                success: '거래 이력을 삭제했습니다.',
                error: '거래 이력 삭제에 실패했습니다.',
            });
        },
        [holdings, persistHoldings, requestConfirm, showToast]
    );

    const handleOpenHoldingChart = useCallback(
        (holding: StockHolding) => {
            const trades = sortTradesByDate([...holding.trades]);            
            if (trades.length === 0) {
                showToast('거래 이력이 없어 차트를 표시할 수 없습니다.', 'warning');
                return;
            }

            const labels: string[] = [];
            const positions: number[] = [];
            const cashFlow: number[] = [];
            const tradePrices: number[] = [];
            let netQuantity = 0;
            let netCash = 0;

            trades.forEach((trade) => {
                const quantity = Number(trade.quantity);
                const price = Number(trade.price);
                labels.push(trade.date);
                if (trade.type === 'buy') {
                    netQuantity += quantity;
                    netCash -= price * quantity + (trade.fee ?? 0);
                } else {
                    netQuantity -= quantity;
                    netCash += price * quantity - (trade.fee ?? 0);
                }
                positions.push(Number(netQuantity.toFixed(4)));
                cashFlow.push(Number(netCash.toFixed(2)));
                tradePrices.push(price);
            });

            const buyCount = trades.filter((trade) => trade.type === 'buy').length;
            const sellCount = trades.length - buyCount;
            const finalQuantity = positions[positions.length - 1] ?? 0;
            const finalCashFlow = cashFlow[cashFlow.length - 1] ?? 0;

            const payload = {
                title: `${holding.symbol}${holding.name ? ` (${holding.name})` : ''}`,
                currency: holding.currency,
                labels,
                series: {
                    positions,
                    cashFlow,
                    tradePrices,
                },
                trades: trades.map((trade) => ({
                    date: trade.date,
                    type: trade.type,
                    quantity: trade.quantity,
                    price: trade.price,
                    fee: trade.fee ?? 0,
                    memo: trade.memo ?? '',
                })),
                stats: {
                    tradeCount: trades.length,
                    buyCount,
                    sellCount,
                    finalQuantity,
                    finalCashFlow,
                },
            };

            const payloadJson = JSON.stringify(payload).replace(/</g, '\\u003c');
            const chartWindow = window.open('', '', 'width=1100,height=720');
            if (!chartWindow) {
                showToast('새 창을 열 수 없습니다. 팝업 차단을 확인해 주세요.', 'error');
                return;
            }

            const html = `<!DOCTYPE html>
<html lang="ko">
<head>
<meta charset="utf-8" />
<title>${holding.symbol} 거래 차트</title>
<meta name="viewport" content="width=device-width, initial-scale=1" />
<style>
    * { box-sizing: border-box; }
    body { margin: 0; font-family: 'Segoe UI', system-ui, sans-serif; background: #0f172a; color: #e2e8f0; height: 100vh; display: flex; flex-direction: column; }
    .toolbar { display: flex; justify-content: space-between; align-items: center; padding: 16px 24px; background: rgba(15,23,42,0.9); box-shadow: 0 2px 12px rgba(2,6,23,0.4); gap: 16px; }
    .summary { font-size: 13px; opacity: 0.85; display: flex; flex-direction: column; gap: 4px; }
    .summary strong { color: #60a5fa; }
    .actions { display: flex; gap: 8px; }
    button { border-radius: 8px; border: 1px solid rgba(148,163,184,0.3); background: rgba(30,41,59,0.8); color: #e2e8f0; padding: 8px 14px; font-size: 13px; font-weight: 600; cursor: pointer; transition: background 0.15s ease, border-color 0.15s ease; }
    button:hover { background: rgba(37,99,235,0.45); border-color: rgba(96,165,250,0.7); }
    button.secondary { background: rgba(185,28,28,0.3); border-color: rgba(248,113,113,0.55); }
    .chart-container { flex: 1; padding: 20px 24px 28px; }
    .chart-shell { position: relative; width: 100%; height: 100%; min-height: 520px; background: rgba(15,23,42,0.85); border: 1px solid rgba(96,165,250,0.25); border-radius: 18px; overflow: hidden; }
    #trade-chart, #draw-overlay { position: absolute; inset: 0; width: 100%; height: 100%; }
    #draw-overlay { pointer-events: none; }
</style>
</head>
<body>
<div class="toolbar">
    <div class="summary">
        <h1 style="margin:0;font-size:18px;">${payload.title} 거래 추세</h1>
        <div>총 거래 <strong id="summary-count">${payload.stats.tradeCount}</strong>건 (매수 ${payload.stats.buyCount} · 매도 ${payload.stats.sellCount})</div>
        <div>현재 보유 수량 <strong id="summary-quantity" data-value="${payload.stats.finalQuantity}">${payload.stats.finalQuantity}</strong></div>
        <div>누적 현금흐름 <strong id="summary-cash" data-value="${payload.stats.finalCashFlow}">${payload.stats.finalCashFlow}</strong></div>
    </div>
    <div class="actions">
        <button id="toggle-draw">선 그리기 켜기</button>
        <button id="clear-draw" class="secondary">선 지우기</button>
    </div>
</div>
<div class="chart-container">
    <div class="chart-shell">
        <canvas id="trade-chart"></canvas>
        <canvas id="draw-overlay"></canvas>
    </div>
</div>
<script src="https://cdn.jsdelivr.net/npm/chart.js"></script>
<script>
const chartPayload = ${payloadJson};
(function() {
    const container = document.querySelector('.chart-shell');
    const chartCanvas = document.getElementById('trade-chart');
    const overlay = document.getElementById('draw-overlay');
    const overlayCtx = overlay.getContext('2d');
    const toggleBtn = document.getElementById('toggle-draw');
    const clearBtn = document.getElementById('clear-draw');
    const summaryQuantity = document.getElementById('summary-quantity');
    const summaryCash = document.getElementById('summary-cash');
    const summaryCount = document.getElementById('summary-count');

    const currencyFormatter = new Intl.NumberFormat(chartPayload.currency === 'usd' ? 'en-US' : 'ko-KR', {
        style: 'currency',
        currency: chartPayload.currency === 'usd' ? 'USD' : 'KRW',
        maximumFractionDigits: chartPayload.currency === 'usd' ? 2 : 0,
    });
    const quantityFormatter = new Intl.NumberFormat('en-US', { maximumFractionDigits: 4 });

    if (summaryCount) {
        summaryCount.textContent = String(chartPayload.stats.tradeCount);
    }
    if (summaryQuantity) {
        summaryQuantity.textContent = quantityFormatter.format(chartPayload.stats.finalQuantity);
    }
    if (summaryCash) {
        summaryCash.textContent = currencyFormatter.format(chartPayload.stats.finalCashFlow);
    }

    const ctx = chartCanvas.getContext('2d');
    new Chart(ctx, {
        type: 'line',
        data: {
            labels: chartPayload.labels,
            datasets: [
                {
                    label: '보유 수량',
                    data: chartPayload.series.positions,
                    borderColor: '#60a5fa',
                    backgroundColor: 'rgba(96,165,250,0.18)',
                    fill: true,
                    tension: 0.2,
                    yAxisID: 'y',
                    pointRadius: 0,
                },
                {
                    label: '누적 현금흐름',
                    data: chartPayload.series.cashFlow,
                    borderColor: '#f97316',
                    backgroundColor: 'rgba(249,115,22,0.12)',
                    fill: false,
                    tension: 0.18,
                    yAxisID: 'y2',
                    pointRadius: 0,
                },
                {
                    label: '거래 단가',
                    data: chartPayload.series.tradePrices,
                    borderColor: '#22d3ee',
                    backgroundColor: '#22d3ee',
                    fill: false,
                    tension: 0,
                    pointRadius: 4,
                    pointHoverRadius: 6,
                    yAxisID: 'y1',
                },
            ],
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            interaction: { mode: 'index', intersect: false },
            scales: {
                y: {
                    position: 'left',
                    grid: { color: 'rgba(148,163,184,0.18)' },
                    ticks: {
                        color: '#cbd5f5',
                        callback: (value) => quantityFormatter.format(value),
                    },
                    title: { display: true, text: '수량 / 현금흐름', color: '#cbd5f5' },
                },
                y1: {
                    position: 'right',
                    grid: { drawOnChartArea: false },
                    ticks: {
                        color: '#bae6fd',
                        callback: (value) => currencyFormatter.format(value),
                    },
                    title: { display: true, text: '거래 단가', color: '#bae6fd' },
                },
                y2: {
                    position: 'right',
                    offset: true,
                    grid: { drawOnChartArea: false },
                    ticks: {
                        color: '#fbbf24',
                        callback: (value) => currencyFormatter.format(value),
                    },
                    title: { display: true, text: '누적 현금흐름', color: '#fbbf24' },
                },
                x: {
                    ticks: { color: '#94a3b8' },
                    grid: { color: 'rgba(148,163,184,0.1)' },
                },
            },
            plugins: {
                legend: {
                    labels: { color: '#e2e8f0' },
                },
                tooltip: {
                    callbacks: {
                        label: (context) => {
                            if (context.datasetIndex === 0) {
                                return '보유 수량: ' + quantityFormatter.format(context.parsed.y);
                            }
                            if (context.datasetIndex === 1) {
                                return '누적 현금흐름: ' + currencyFormatter.format(context.parsed.y);
                            }
                            if (context.datasetIndex === 2) {
                                return '거래 단가: ' + currencyFormatter.format(context.parsed.y);
                            }
                            return context.formattedValue;
                        },
                        afterBody: (items) => {
                            const index = items[0].dataIndex;
                            const trade = chartPayload.trades[index];
                            if (!trade) return '';
                            const cashDelta =
                                trade.type === 'buy'
                                    ? -trade.price * trade.quantity - trade.fee
                                    : trade.price * trade.quantity - trade.fee;
                            const lines = [
                                '',
                                (trade.type === 'buy' ? '매수' : '매도') + ' · 수량 ' + quantityFormatter.format(trade.quantity),
                                '단가 ' + currencyFormatter.format(trade.price) + ' · 수수료 ' + currencyFormatter.format(trade.fee),
                                '현금흐름 ' + currencyFormatter.format(cashDelta),
                            ];
                            if (trade.memo) {
                                lines.push('메모: ' + trade.memo);
                            }
                            return lines;
                        },
                    },
                },
            },
        },
    });

    let drawMode = false;
    let drawing = false;
    let dpr = window.devicePixelRatio || 1;

    function resizeOverlay() {
        dpr = window.devicePixelRatio || 1;
        const width = container.clientWidth;
        const height = container.clientHeight;
        overlay.width = width * dpr;
        overlay.height = height * dpr;
        overlayCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
        overlayCtx.lineWidth = 2;
        overlayCtx.lineCap = 'round';
        overlayCtx.strokeStyle = '#38bdf8';
    }

    window.addEventListener('resize', resizeOverlay);
    resizeOverlay();

    function setDrawMode(enabled) {
        drawMode = enabled;
        overlay.style.pointerEvents = enabled ? 'auto' : 'none';
        overlay.style.cursor = enabled ? 'crosshair' : 'default';
        toggleBtn.textContent = enabled ? '선 그리기 끄기' : '선 그리기 켜기';
    }

    setDrawMode(false);

    toggleBtn.addEventListener('click', () => {
        setDrawMode(!drawMode);
    });

    clearBtn.addEventListener('click', () => {
        overlayCtx.clearRect(0, 0, overlay.width, overlay.height);
    });

    const getPosition = (event) => {
        const rect = overlay.getBoundingClientRect();
        return {
            x: event.clientX - rect.left,
            y: event.clientY - rect.top,
        };
    };

    overlay.addEventListener('pointerdown', (event) => {
        if (!drawMode) return;
        drawing = true;
        overlay.setPointerCapture(event.pointerId);
        const pos = getPosition(event);
        overlayCtx.beginPath();
        overlayCtx.moveTo(pos.x, pos.y);
    });

    overlay.addEventListener('pointermove', (event) => {
        if (!drawMode || !drawing) return;
        const pos = getPosition(event);
        overlayCtx.lineTo(pos.x, pos.y);
        overlayCtx.stroke();
    });

    const stopDrawing = (event) => {
        if (!drawMode) return;
        drawing = false;
        if (event.pointerId !== undefined) {
            overlay.releasePointerCapture(event.pointerId);
        }
    };

    overlay.addEventListener('pointerup', stopDrawing);
    overlay.addEventListener('pointercancel', stopDrawing);
})();
</script>
</body>
</html>`;

            chartWindow.document.write(html);
            chartWindow.document.close();
        },
        [showToast]
    );

    const holdingsList = useMemo(() => sortHoldingsBySymbol(holdings), [holdings]);

    const kstTime = useMemo(
        () =>
            new Intl.DateTimeFormat('ko-KR', {
                timeZone: 'Asia/Seoul',
                year: 'numeric',
                month: '2-digit',
                day: '2-digit',
                hour: '2-digit',
                minute: '2-digit',
                second: '2-digit',
            }).format(now),
        [now]
    );

    const usTime = useMemo(
        () =>
            new Intl.DateTimeFormat("ko-KR", {
                timeZone: "America/New_York",
                year: "numeric",
                month: "2-digit",
                day: "2-digit",
                hour: "2-digit",
                minute: "2-digit",
                second: "2-digit",
                hour12: true,
            }).format(now),
        [now]
    );


    const sortedFxRates = useMemo(() => {
        const clone = [...fxRates];
        clone.sort((a, b) => b.date.localeCompare(a.date));
        return clone;
    }, [fxRates]);

    const latestFxRate = sortedFxRates.length > 0 ? sortedFxRates[0].usdkrw : undefined;

    const conversionEntries = useMemo(
        () =>
            entries.filter(
                (entry) =>
                    entry.fxConversion === true ||
                    entry.account === 'FX Conversion'
            ),
        [entries]
    );

    const transactionEntries = useMemo(
        () =>
            entries.filter(
                (entry) =>
                    !(entry.fxConversion === true || entry.account === 'FX Conversion')
            ),
        [entries]
    );

    const evaluationResult = useMemo(
        () => evaluateEntries(transactionEntries, fxRates),
        [transactionEntries, fxRates]
    );
    const evaluations = evaluationResult.evaluations;
    const missingFxDates = evaluationResult.missingFxDates;

    const periodEvaluations = useMemo(
        () => filterEvaluationsByPeriod(evaluations, period, selectedDate),
        [evaluations, period, selectedDate]
    );

    const periodRange = useMemo(
        () => getPeriodRange(selectedDate, period),
        [selectedDate, period]
    );

    const periodRangeLabel = useMemo(
        () => formatPeriodRangeLabel(periodRange),
        [periodRange]
    );

    const sortedEvaluations = useMemo(() => {
        const dataset = [...periodEvaluations];
        dataset.sort((a, b) => {
            let compare = 0;
            if (sortKey === 'date') {
                compare = a.entry.date.localeCompare(b.entry.date);
            } else if (sortKey === 'usd') {
                compare = a.entry.amountUSD - b.entry.amountUSD;
            } else {
                compare = a.evaluatedKRW - b.evaluatedKRW;
            }
            return sortOrder === 'asc' ? compare : -compare;
        });
        return dataset;
    }, [periodEvaluations, sortKey, sortOrder]);

    const pageData = useMemo(
        () => paginate(sortedEvaluations, page, PAGE_SIZE),
        [sortedEvaluations, page]
    );

    const dailyAggregates = useMemo(
        () => buildDailyAggregates(periodEvaluations),
        [periodEvaluations]
    );

    const cumulative = useMemo(
        () => buildCumulativeBalance(dailyAggregates),
        [dailyAggregates]
    );

    const periodStats = useMemo(
        () => computeStats(periodEvaluations),
        [periodEvaluations]
    );

    const totalStats = useMemo(
        () => computeStats(evaluations),
        [evaluations]
    );

    const actualHoldings = useMemo(
        () => computeActualHoldings(entries),
        [entries]
    );

    const accountHoldings = actualHoldings.accounts;

    const cashUSD = useMemo(() => {
        const value = Math.round((settings.baseUSD + actualHoldings.totals.usd) * 100) / 100;
        return Math.abs(value) < 0.005 ? 0 : value;
    }, [settings.baseUSD, actualHoldings.totals.usd]);
    const cashKRW = useMemo(() => {
        const value = Math.round(settings.baseKRW + actualHoldings.totals.krw);
        return Math.abs(value) < 1 ? 0 : value;
    }, [settings.baseKRW, actualHoldings.totals.krw]);

    const investedUSD = useMemo(() => {
        const total =
            accountHoldings
                .filter((balance) => balance.account !== 'FX Conversion')
                .reduce(
                    (sum, balance) => (balance.usd < 0 ? sum - balance.usd : sum),
                    0
                );
        const value = Math.round(total * 100) / 100;
        return Math.abs(value) < 0.005 ? 0 : value;
    }, [accountHoldings]);

    const investedKRW = useMemo(() => {
        const total =
            accountHoldings
                .filter((balance) => balance.account !== 'FX Conversion')
                .reduce(
                    (sum, balance) => (balance.krw < 0 ? sum - balance.krw : sum),
                    0
                );
        const value = Math.round(total);
        return Math.abs(value) < 1 ? 0 : value;
    }, [accountHoldings]);

    const breakdown = useMemo(
        () => buildBreakdown(periodEvaluations, pieMode),
        [periodEvaluations, pieMode]
    );

    useEffect(() => {
        setPage(1);
    }, [period, selectedDate, sortKey, sortOrder]);

    const exactFxRate = useMemo(() => {
        const found = fxRates.find((rate) => rate.date === selectedDate);
        return found ? found.usdkrw : undefined;
    }, [fxRates, selectedDate]);

    const handleSubmitEntry = async (data: EntryFormData) => {
        const entry: Entry = {
            id: window.crypto.randomUUID(),
            date: data.date,
            type: data.type,
            amountUSD: data.amountUSD,
            amountKRW: data.amountKRW,
            feeUSD: data.feeUSD,
            account: data.account && data.account.trim() ? data.account.trim() : undefined,
            memo: data.memo && data.memo.trim() ? data.memo.trim() : undefined,
            tags: data.tags,
            baseCurrency: data.currency,
        };
        const ok = await appendEntry(entry);
        if (ok) {
            setEntries((prev) => [...prev, entry]);
            await refreshEntryCache();
            showToast('거래가 추가되었습니다.', 'success');
        } else {
            showToast('거래 추가에 실패했습니다.', 'error');
        }
    };

    const handleFxRateSave = async (date: string, usdkrw: number) => {
        if (!Number.isFinite(usdkrw) || usdkrw <= 0) {
            showToast('유효한 환율을 입력해 주세요.', 'error');
            return;
        }
        const next = [...fxRates];
        const idx = next.findIndex((rate) => rate.date === date);
        if (idx >= 0) {
            next[idx] = { date, usdkrw };
        } else {
            next.push({ date, usdkrw });
        }
        next.sort((a, b) => a.date.localeCompare(b.date));
        const ok = await saveFxRates(next);
        if (ok) {
            setFxRates(next);
            showToast('환율이 저장되었습니다.', 'success');
        } else {
            showToast('환율 저장에 실패했습니다.', 'error');
        }
    };

    const handleConvertCurrency = async ({
        direction,
        amount,
        rate,
        memo,
    }: {
        direction: 'usd-to-krw' | 'krw-to-usd';
        amount: number;
        rate: number;
        memo?: string;
    }) => {
        if (!Number.isFinite(amount) || amount <= 0 || !Number.isFinite(rate) || rate <= 0) {
            showToast('환전 정보가 올바르지 않습니다.', 'error');
            return false;
        }

        const fxLabel = direction === 'usd-to-krw' ? 'USD → KRW' : 'KRW → USD';
        const baseNote = `${fxLabel} @ ${rate.toFixed(2)}`;
        const memoText = memo && memo.trim() ? `${memo.trim()} (${baseNote})` : baseNote;

        const groupId = window.crypto.randomUUID();

        let createdEntries: Entry[] = [];

        if (direction === 'usd-to-krw') {
            const usdAmount = Math.round(amount * 100) / 100;
            const krwAmount = Math.round(amount * rate);

            const usdExpense: Entry = {
                id: window.crypto.randomUUID(),
                date: selectedDate,
                type: 'expense',
                amountUSD: usdAmount,
                amountKRW: undefined,
                feeUSD: undefined,
                account: 'FX Conversion',
                memo: memoText,
                tags: ['fx', 'conversion'],
                baseCurrency: 'usd',
                fxConversion: true,
                fxConversionGroupId: groupId,
                fxConversionSide: 'source',
                fxRateApplied: rate,
            };

            const krwIncome: Entry = {
                id: window.crypto.randomUUID(),
                date: selectedDate,
                type: 'income',
                amountUSD: usdAmount,
                amountKRW: krwAmount,
                feeUSD: undefined,
                account: 'FX Conversion',
                memo: memoText,
                tags: ['fx', 'conversion'],
                baseCurrency: 'krw',
                fxConversion: true,
                fxConversionGroupId: groupId,
                fxConversionSide: 'target',
                fxRateApplied: rate,
            };

            createdEntries = [usdExpense, krwIncome];
        } else {
            const krwAmount = Math.round(amount);
            const usdAmount = Math.round((amount / rate) * 100) / 100;

            const krwExpense: Entry = {
                id: window.crypto.randomUUID(),
                date: selectedDate,
                type: 'expense',
                amountUSD: usdAmount,
                amountKRW: krwAmount,
                feeUSD: undefined,
                account: 'FX Conversion',
                memo: memoText,
                tags: ['fx', 'conversion'],
                baseCurrency: 'krw',
                fxConversion: true,
                fxConversionGroupId: groupId,
                fxConversionSide: 'source',
                fxRateApplied: rate,
            };

            const usdIncome: Entry = {
                id: window.crypto.randomUUID(),
                date: selectedDate,
                type: 'income',
                amountUSD: usdAmount,
                amountKRW: krwAmount,
                feeUSD: undefined,
                account: 'FX Conversion',
                memo: memoText,
                tags: ['fx', 'conversion'],
                baseCurrency: 'usd',
                fxConversion: true,
                fxConversionGroupId: groupId,
                fxConversionSide: 'target',
                fxRateApplied: rate,
            };

            createdEntries = [krwExpense, usdIncome];
        }

        const nextEntries = [...entries, ...createdEntries];
        const ok = await overwriteEntries(nextEntries);
        if (!ok) {
            showToast('환전 기록을 저장하는 데 실패했습니다.', 'error');
            return false;
        }
        setEntries(nextEntries);
        await refreshEntryCache();
        showToast('환전 기록을 추가했습니다.', 'success');
        return true;
    };

    const handleDeleteFxConversion = async (entryIds: string[]) => {
        if (entryIds.length === 0) {
            showToast('삭제할 환전 내역을 찾지 못했습니다.', 'error');
            return false;
        }
        const confirmDelete = await requestConfirm('선택한 환전 내역을 삭제하시겠어요?');
        if (!confirmDelete) {
            return false;
        }
        const next = entries.filter((entry) => !entryIds.includes(entry.id));
        const ok = await overwriteEntries(next);
        if (!ok) {
            showToast('환전 내역 삭제에 실패했습니다.', 'error');
            return false;
        }
        setEntries(next);
        await refreshEntryCache();
        showToast('환전 내역을 삭제했습니다.', 'success');
        return true;
    };

    const handleBaseUSDChange = useCallback(
        async (value: number) => {
            const previous = { ...settings };
            const next = { ...settings, baseUSD: value };
            setSettings(next);
            try {
                const ok = await saveSettings(next);
                if (ok) {
                    showToast('기본 보유 달러가 업데이트되었습니다.', 'success');
                    return true;
                }
                setSettings(previous);
                showToast('기본 보유 달러 저장에 실패했습니다.', 'error');
                return false;
            } catch (_err) {
                setSettings(previous);
                showToast('기본 보유 달러 저장에 실패했습니다.', 'error');
                return false;
            }
        },
        [settings, showToast]
    );

    const handleBaseKRWChange = useCallback(
        async (value: number) => {
            const previous = { ...settings };
            const next = { ...settings, baseKRW: value };
            setSettings(next);
            try {
                const ok = await saveSettings(next);
                if (ok) {
                    showToast('기본 보유 원화가 업데이트되었습니다.', 'success');
                    return true;
                }
                setSettings(previous);
                showToast('기본 보유 원화 저장에 실패했습니다.', 'error');
                return false;
            } catch (_err) {
                setSettings(previous);
                showToast('기본 보유 원화 저장에 실패했습니다.', 'error');
                return false;
            }
        },
        [settings, showToast]
    );

    const handleDeleteEntry = async (id: string) => {
        const confirmDelete = await requestConfirm('선택한 거래를 삭제하시겠습니까?');
        if (!confirmDelete) {
            return;
        }
        const ok = await deleteEntryById(id);
        if (ok) {
            setEntries((prev) => prev.filter((entry) => entry.id !== id));
            await refreshEntryCache();
            showToast('거래를 삭제했습니다.', 'success');
        } else {
            showToast('거래 삭제에 실패했습니다.', 'error');
        }
    };

    const handleNoteSave = async (value: string) => {
        const trimmed = value.trim();
        const next: NotesMap = { ...notes };
        if (trimmed) {
            next[selectedDate] = value;
        } else {
            delete next[selectedDate];
        }
        const ok = await saveNotes(next);
        if (ok) {
            setNotes(next);
            showToast('메모를 저장했습니다.', 'success');
        } else {
            showToast('메모 저장에 실패했습니다.', 'error');
        }
    };

    const handleSortChange = (key: SortKey) => {
        if (sortKey === key) {
            setSortOrder((prev) => (prev === 'asc' ? 'desc' : 'asc'));
        } else {
            setSortKey(key);
            setSortOrder('desc');
        }
    };

    const selectedNote = notes[selectedDate] ?? '';

    return (
        <div
            id="flowin-app-root"
            style={{
                background: '#0f172a',
                color: '#e5e7eb',
                minHeight: '100vh',
                height: '100vh',
                display: 'flex',
                flexDirection: 'column',
                fontFamily: 'Inter, Apple SD, Segoe UI, sans-serif',
                position: 'relative',
                overflow: 'hidden',
            }}
        >
            <style>{scrollbarStyles}</style>
            <TitleBar
                onWindowAction={(action) => {
                    ledger.window(action);
                }}
            />
            <div
                style={{
                    flex: 1,
                    overflow: 'auto',
                    scrollbarWidth: 'thin' as any,
                    scrollbarColor: 'rgba(148,163,184,0.6) rgba(15,23,42,0.5)',
                }}
            >
                <div
                    style={{
                        maxWidth: 1420,
                        margin: '0 auto',
                        padding: '20px 18px 24px',
                        display: 'flex',
                        gap: 20,
                        minHeight: '100%',
                        boxSizing: 'border-box',
                    }}
                >
                    <div style={leftColumnStyle}>
                        <div style={baseCardStyle}>
                            <EntryForm
                                selectedDate={selectedDate}
                                onDateChange={(date) => setSelectedDate(date)}
                                onSubmit={handleSubmitEntry}
                                onSaveFxRate={handleFxRateSave}
                                exactFxRate={exactFxRate}
                                latestFxRate={latestFxRate}
                                onNotify={showToast}
                                kstTime={kstTime}
                                usTime={usTime}
                            />
                        </div>
                        <div style={baseCardStyle}>
                            <FxConversionCard
                                latestFxRate={latestFxRate}
                                onConvert={handleConvertCurrency}
                                onNotify={showToast}
                            />
                        </div>
                        <div style={baseCardStyle}>
                            <InsightsPanel
                                fxRates={sortedFxRates}
                                baseUSD={settings.baseUSD}
                                baseKRW={settings.baseKRW}
                                cashUSD={cashUSD}
                                cashKRW={cashKRW}
                                investedUSD={investedUSD}
                                investedKRW={investedKRW}
                                accounts={accountHoldings}
                                onBaseUSDChange={handleBaseUSDChange}
                                onBaseKRWChange={handleBaseKRWChange}
                            />
                        </div>
                        <div style={baseCardStyle}>
                            <NoteEditor
                                date={selectedDate}
                                value={selectedNote}
                                onSave={handleNoteSave}
                            />
                        </div>
                    </div>
                    <div style={rightColumnStyle}>
                        <div style={{ ...baseCardStyle, flexShrink: 0 }}>
                            <StatsPanel
                                stats={periodStats}
                                period={period}
                                rangeLabel={periodRangeLabel}
                                onPeriodChange={setPeriod}
                                cashUSD={cashUSD}
                                cashKRW={cashKRW}
                                investedUSD={investedUSD}
                                investedKRW={investedKRW}
                            />
                            {missingFxDates.length > 0 && (
                                <div
                                    style={{
                                        marginTop: 12,
                                        padding: 12,
                                        borderRadius: 8,
                                        border: '1px solid #f97316',
                                        background: 'rgba(249,115,22,0.1)',
                                        color: '#fbbf24',
                                    }}
                                >
                                    환율 정보가 없는 날짜가 있습니다:{' '}
                                    {missingFxDates.join(', ')} (직접 KRW 금액을 입력했더라도 환율을 기록해 주세요)
                                </div>
                            )}
                        </div>
                        <div
                            style={{
                                ...baseCardStyle,
                                flex: 1,
                                display: 'flex',
                                flexDirection: 'column',
                                minHeight: 400,
                                maxHeight: 600,
                                overflow: 'hidden',
                            }}
                        >
                            <div
                                style={{
                                    display: 'flex',
                                    justifyContent: 'space-between',
                                    alignItems: 'center',
                                    gap: 12,
                                    marginBottom: 12,
                                }}
                            >
                                <div style={{ fontWeight: 600, fontSize: 15 }}>거래 / 환전 / 보유</div>
                                <div style={{ display: 'flex', gap: 8 }}>
                                    <button
                                        type='button'
                                        onClick={() => setEntryView('transactions')}
                                        style={{
                                            ...tabButtonStyle,
                                            background:
                                                entryView === 'transactions'
                                                    ? '#2563eb'
                                                    : tabButtonStyle.background,
                                            border:
                                                entryView === 'transactions'
                                                    ? '1px solid #60a5fa'
                                                    : tabButtonStyle.border,
                                        }}
                                    >
                                        거래
                                    </button>
                                    <button
                                        type='button'
                                        onClick={() => setEntryView('fx')}
                                        style={{
                                            ...tabButtonStyle,
                                            background:
                                                entryView === 'fx'
                                                    ? '#9333ea'
                                                    : tabButtonStyle.background,
                                            border:
                                                entryView === 'fx'
                                                    ? '1px solid #c084fc'
                                                    : tabButtonStyle.border,
                                        }}
                                    >
                                        환전
                                    </button>
                                    <button
                                        type='button'
                                        onClick={() => setEntryView('holdings')}
                                        style={{
                                            ...tabButtonStyle,
                                            background:
                                                entryView === 'holdings'
                                                    ? '#0ea5e9'
                                                    : tabButtonStyle.background,
                                            border:
                                                entryView === 'holdings'
                                                    ? '1px solid #38bdf8'
                                                    : tabButtonStyle.border,
                                        }}
                                    >
                                        보유
                                    </button>
                                </div>
                            </div>
                            <div
                                style={{
                                    flex: 1,
                                    minHeight: 0,
                                    display: 'flex',
                                    flexDirection: 'column',
                                    overflow: 'hidden',
                                }}
                            >
                                {loading ? (
                                    <div style={{ padding: 24 }}>불러오는 중...</div>
                                ) : entryView === 'transactions' ? (
                                    <>
                                        <EntryTable
                                            data={pageData.items}
                                            sortKey={sortKey}
                                            sortOrder={sortOrder}
                                            onSortChange={handleSortChange}
                                            onDeleteEntry={handleDeleteEntry}
                                        />
                                        <div style={{ marginTop: 'auto' }}>
                                            <Pager
                                                page={pageData.page}
                                                totalPages={pageData.totalPages}
                                                onChange={setPage}
                                            />
                                        </div>
                                    </>
                                ) : entryView === 'fx' ? (
                                    <FxConversionTable
                                        entries={conversionEntries}
                                        onDelete={handleDeleteFxConversion}
                                    />
                                ) : (
                                    <HoldingsPanel
                                        holdings={holdingsList}
                                        onCreateHolding={handleCreateHolding}
                                        onUpdateHolding={handleUpdateHolding}
                                        onDeleteHolding={handleDeleteHolding}
                                        onCreateTrade={handleCreateHoldingTrade}
                                        onUpdateTrade={handleUpdateHoldingTrade}
                                        onDeleteTrade={handleDeleteHoldingTrade}
                                        onOpenChart={handleOpenHoldingChart}
                                    />
                                )}
                            </div>
                        </div>
                        <div style={{ ...baseCardStyle, flexShrink: 0 }}>
                            <Charts
                                currencyMode={currencyMode}
                                onCurrencyModeChange={setCurrencyMode}
                                pieMode={pieMode}
                                onPieModeChange={setPieMode}
                                dailyAggregates={dailyAggregates}
                                cumulative={cumulative}
                                breakdown={breakdown}
                            />
                        </div>
                    </div>
                </div>
            </div>
            <ToastStack toasts={toasts} onDismiss={dismissToast} />
            <ConfirmDialog
                open={confirmState !== null}
                message={confirmState?.message ?? ''}
                onConfirm={() => resolveConfirm(true)}
                onCancel={() => resolveConfirm(false)}
            />
        </div>
    );
}

export default App;
