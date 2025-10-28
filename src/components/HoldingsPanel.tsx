import React, {
    ChangeEvent,
    FormEvent,
    useEffect,
    useMemo,
    useState,
} from 'react';
import {
    EntryCurrency,
    HoldingDraftPayload,
    HoldingTradeDraftPayload,
    StockHolding,
    StockTradeType,
} from '../types';

interface HoldingsPanelProps {
    holdings: StockHolding[];
    onCreateHolding: (payload: HoldingDraftPayload) => Promise<boolean>;
    onUpdateHolding: (id: string, payload: HoldingDraftPayload) => Promise<boolean>;
    onDeleteHolding: (id: string) => Promise<boolean>;
    onCreateTrade: (holdingId: string, payload: HoldingTradeDraftPayload) => Promise<boolean>;
    onUpdateTrade: (
        holdingId: string,
        tradeId: string,
        payload: HoldingTradeDraftPayload
    ) => Promise<boolean>;
    onDeleteTrade: (holdingId: string, tradeId: string) => Promise<boolean>;
    onOpenChart: (holding: StockHolding) => void;
}

type HoldingFormState = {
    symbol: string;
    name: string;
    quantity: string;
    averagePrice: string;
    currency: EntryCurrency;
    tags: string;
    memo: string;
};

type TradeFormState = {
    id?: string;
    date: string;
    type: StockTradeType;
    quantity: string;
    price: string;
    fee: string;
    memo: string;
};

const NEW_HOLDING_ID = '__new_holding__';

const formatterUSD = new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    maximumFractionDigits: 2,
});

const formatterKRW = new Intl.NumberFormat('ko-KR', {
    style: 'currency',
    currency: 'KRW',
    maximumFractionDigits: 0,
});

const defaultHoldingForm = (): HoldingFormState => ({
    symbol: '',
    name: '',
    quantity: '',
    averagePrice: '',
    currency: 'usd',
    tags: '',
    memo: '',
});

const defaultTradeForm = (): TradeFormState => ({
    date: '',
    type: 'buy',
    quantity: '',
    price: '',
    fee: '',
    memo: '',
});

function formatCurrency(value: number, currency: EntryCurrency) {
    return currency === 'usd' ? formatterUSD.format(value) : formatterKRW.format(value);
}

function toHoldingFormValues(holding: StockHolding): HoldingFormState {
    return {
        symbol: holding.symbol,
        name: holding.name ?? '',
        quantity: String(holding.quantity),
        averagePrice: String(holding.averagePrice),
        currency: holding.currency,
        tags: holding.tags ? holding.tags.join(', ') : '',
        memo: holding.memo ?? '',
    };
}

const parseTagsInput = (value: string) =>
    value
        .split(',')
        .map((tag) => tag.trim())
        .filter((tag) => tag.length > 0);
const HoldingsPanel: React.FC<HoldingsPanelProps> = ({
    holdings,
    onCreateHolding,
    onUpdateHolding,
    onDeleteHolding,
    onCreateTrade,
    onUpdateTrade,
    onDeleteTrade,
    onOpenChart,
}) => {
    const [activeId, setActiveId] = useState<string | null>(null);
    const [holdingForm, setHoldingForm] = useState<HoldingFormState>(() =>
        defaultHoldingForm()
    );
    const [tradeForm, setTradeForm] = useState<TradeFormState>(() => defaultTradeForm());
    const [tradeMode, setTradeMode] = useState<'create' | 'edit'>('create');

    const activeHolding = useMemo(() => {
        if (!activeId || activeId === NEW_HOLDING_ID) {
            return null;
        }
        return holdings.find((item) => item.id === activeId) ?? null;
    }, [activeId, holdings]);

    useEffect(() => {
        if (activeId === NEW_HOLDING_ID) {
            setHoldingForm(defaultHoldingForm());
            return;
        }
        if (!activeId) {
            setHoldingForm(defaultHoldingForm());
            return;
        }
        const next = holdings.find((item) => item.id === activeId);
        if (next) {
            setHoldingForm(toHoldingFormValues(next));
        } else {
            setActiveId(null);
            setHoldingForm(defaultHoldingForm());
        }
    }, [activeId, holdings]);

    useEffect(() => {
        setTradeForm(defaultTradeForm());
        setTradeMode('create');
    }, [activeId]);

    const handleStartCreate = () => {
        setActiveId(NEW_HOLDING_ID);
        setHoldingForm(defaultHoldingForm());
    };

    const handleSelectHolding = (id: string) => {
        setActiveId(id);
    };

    const handleHoldingInputChange =
        (field: keyof HoldingFormState) =>
        (event: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
            const value = event.target.value;
            setHoldingForm((prev) => ({
                ...prev,
                [field]: field === 'symbol' ? value.toUpperCase() : value,
            }));
        };

    const handleCurrencyChange = (event: ChangeEvent<HTMLSelectElement>) => {
        const value = event.target.value as EntryCurrency;
        setHoldingForm((prev) => ({
            ...prev,
            currency: value,
        }));
    };

    const handleHoldingReset = () => {
        if (activeId === NEW_HOLDING_ID) {
            setActiveId(null);
            setHoldingForm(defaultHoldingForm());
            return;
        }
        if (activeHolding) {
            setHoldingForm(toHoldingFormValues(activeHolding));
        } else {
            setHoldingForm(defaultHoldingForm());
        }
    };

    const handleHoldingSubmit = async (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        const tags = parseTagsInput(holdingForm.tags);
        const payload: HoldingDraftPayload = {
            symbol: holdingForm.symbol,
            name: holdingForm.name,
            quantity: Number(holdingForm.quantity),
            averagePrice: Number(holdingForm.averagePrice),
            currency: holdingForm.currency,
            tags: tags.length > 0 ? tags : undefined,
            memo: holdingForm.memo,
        };
        const ok =
            activeId === NEW_HOLDING_ID
                ? await onCreateHolding(payload)
                : activeId
                ? await onUpdateHolding(activeId, payload)
                : false;
        if (ok) {
            if (activeId === NEW_HOLDING_ID) {
                setActiveId(null);
                setHoldingForm(defaultHoldingForm());
            }
        }
    };

    const handleHoldingDelete = async () => {
        if (!activeId || activeId === NEW_HOLDING_ID) {
            return;
        }
        const ok = await onDeleteHolding(activeId);
        if (ok) {
            setActiveId(null);
            setHoldingForm(defaultHoldingForm());
            setTradeForm(defaultTradeForm());
            setTradeMode('create');
        }
    };
    const handleTradeInputChange =
        (field: keyof TradeFormState) =>
        (
            event: ChangeEvent<
                HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement
            >
        ) => {
            const value = event.target.value;
            setTradeForm((prev) => ({
                ...prev,
                [field]: field === 'type' ? (value as StockTradeType) : value,
            }));
        };

    const handleTradeSubmit = async (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        if (!activeHolding) {
            return;
        }
        const payload: HoldingTradeDraftPayload = {
            date: tradeForm.date,
            type: tradeForm.type,
            quantity: Number(tradeForm.quantity),
            price: Number(tradeForm.price),
            fee:
                tradeForm.fee.trim() === ''
                    ? undefined
                    : Number(tradeForm.fee),
            memo: tradeForm.memo,
        };
        const ok =
            tradeMode === 'create'
                ? await onCreateTrade(activeHolding.id, payload)
                : tradeForm.id
                ? await onUpdateTrade(activeHolding.id, tradeForm.id, payload)
                : false;
        if (ok) {
            setTradeForm(defaultTradeForm());
            setTradeMode('create');
        }
    };

    const handleTradeEdit = (tradeId: string) => {
        if (!activeHolding) {
            return;
        }
        const trade = activeHolding.trades.find((item) => item.id === tradeId);
        if (!trade) {
            return;
        }
        setTradeForm({
            id: trade.id,
            date: trade.date,
            type: trade.type,
            quantity: String(trade.quantity),
            price: String(trade.price),
            fee: trade.fee !== undefined ? String(trade.fee) : '',
            memo: trade.memo ?? '',
        });
        setTradeMode('edit');
    };

    const handleTradeCancel = () => {
        setTradeForm(defaultTradeForm());
        setTradeMode('create');
    };

    const handleTradeDelete = async (tradeId: string) => {
        if (!activeHolding) {
            return;
        }
        const ok = await onDeleteTrade(activeHolding.id, tradeId);
        if (ok) {
            if (tradeForm.id === tradeId) {
                setTradeForm(defaultTradeForm());
                setTradeMode('create');
            }
        }
    };
    return (
        <div
            style={{
                display: 'flex',
                gap: 16,
                height: '100%',
                minHeight: 0,
            }}
        >
            <div
                style={{
                    flex: '0 0 320px',
                    display: 'flex',
                    flexDirection: 'column',
                    border: '1px solid rgba(148,163,184,0.2)',
                    borderRadius: 12,
                    background: 'rgba(15,23,42,0.4)',
                    padding: 12,
                }}
            >
                <div
                    style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        marginBottom: 12,
                    }}
                >
                    <div style={{ fontWeight: 600 }}>보유 종목</div>
                    <button
                        type="button"
                        onClick={handleStartCreate}
                        style={{
                            borderRadius: 8,
                            border: '1px solid #1f2937',
                            padding: '6px 10px',
                            background: '#16a34a',
                            color: '#f1f5f9',
                            fontSize: 12,
                            fontWeight: 600,
                            cursor: 'pointer',
                        }}
                    >
                        새 종목
                    </button>
                </div>
                <div
                    style={{
                        flex: 1,
                        overflowY: 'auto',
                        display: 'flex',
                        flexDirection: 'column',
                        gap: 8,
                    }}
                >
                    {holdings.length === 0 ? (
                        <div
                            style={{
                                padding: 12,
                                fontSize: 13,
                                opacity: 0.75,
                            }}
                        >
                            등록된 보유 종목이 없습니다.
                        </div>
                    ) : (
                        holdings.map((holding) => {
                            const value = holding.quantity * holding.averagePrice;
                            const selected =
                                activeId === holding.id && activeId !== NEW_HOLDING_ID;
                            return (
                                <button
                                    key={holding.id}
                                    type="button"
                                    onClick={() => handleSelectHolding(holding.id)}
                                    style={{
                                        textAlign: 'left',
                                        borderRadius: 10,
                                        border: selected
                                            ? '1px solid #60a5fa'
                                            : '1px solid rgba(148,163,184,0.25)',
                                        background: selected
                                            ? 'rgba(37,99,235,0.25)'
                                            : 'rgba(15,23,42,0.6)',
                                        color: '#e2e8f0',
                                        padding: '10px 12px',
                                        cursor: 'pointer',
                                    }}
                                >
                                    <div
                                        style={{
                                            display: 'flex',
                                            justifyContent: 'space-between',
                                            alignItems: 'center',
                                            marginBottom: 4,
                                        }}
                                    >
                                        <span style={{ fontWeight: 700 }}>{holding.symbol}</span>
                                        <span
                                            style={{
                                                fontSize: 12,
                                                opacity: 0.8,
                                            }}
                                        >
                                            {formatCurrency(value, holding.currency)}
                                        </span>
                                    </div>
                                    <div
                                        style={{
                                            fontSize: 12,
                                            opacity: 0.8,
                                            marginBottom: 4,
                                        }}
                                    >
                                        {holding.name ?? '-'}
                                    </div>
                                    <div style={{ fontSize: 12, display: 'flex', gap: 8 }}>
                                        <span>수량 {holding.quantity}</span>
                                        <span>
                                            평단 {formatCurrency(holding.averagePrice, holding.currency)}
                                        </span>
                                    </div>
                                </button>
                            );
                        })
                    )}
                </div>
            </div>
            <div
                style={{
                    flex: 1,
                    display: 'flex',
                    flexDirection: 'column',
                    border: '1px solid rgba(148,163,184,0.2)',
                    borderRadius: 12,
                    background: 'rgba(15,23,42,0.4)',
                    padding: 16,
                    overflow: 'hidden',
                }}
            >
                {!activeId && (
                    <div style={{ fontSize: 13, opacity: 0.75 }}>
                        왼쪽 목록에서 종목을 선택하거나 "새 종목" 버튼을 눌러 보유 종목을 등록하세요.
                    </div>
                )}
                {activeId && (
                    <div
                        style={{
                            display: 'flex',
                            flexDirection: 'column',
                            gap: 16,
                            height: '100%',
                            minHeight: 0,
                        }}
                    >
                        <form onSubmit={handleHoldingSubmit}>
                            <div
                                style={{
                                    display: 'grid',
                                    gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))',
                                    gap: 12,
                                }}
                            >
                                <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                                    <label style={{ fontSize: 12, opacity: 0.8 }}>심볼</label>
                                    <input
                                        required
                                        value={holdingForm.symbol}
                                        onChange={handleHoldingInputChange('symbol')}
                                        style={inputStyle}
                                        placeholder="예: AAPL"
                                    />
                                </div>
                                <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                                    <label style={{ fontSize: 12, opacity: 0.8 }}>종목명</label>
                                    <input
                                        value={holdingForm.name}
                                        onChange={handleHoldingInputChange('name')}
                                        style={inputStyle}
                                        placeholder="예: Apple Inc."
                                    />
                                </div>
                                <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                                    <label style={{ fontSize: 12, opacity: 0.8 }}>보유 수량</label>
                                    <input
                                        value={holdingForm.quantity}
                                        onChange={handleHoldingInputChange('quantity')}
                                        style={inputStyle}
                                        type="number"
                                        step="0.0001"
                                        min="0"
                                    />
                                </div>
                                <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                                    <label style={{ fontSize: 12, opacity: 0.8 }}>평균 단가</label>
                                    <input
                                        value={holdingForm.averagePrice}
                                        onChange={handleHoldingInputChange('averagePrice')}
                                        style={inputStyle}
                                        type="number"
                                        step="0.01"
                                        min="0"
                                    />
                                </div>
                                <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                                    <label style={{ fontSize: 12, opacity: 0.8 }}>통화</label>
                                    <select
                                        value={holdingForm.currency}
                                        onChange={handleCurrencyChange}
                                        style={inputStyle}
                                    >
                                        <option value="usd">USD</option>
                                        <option value="krw">KRW</option>
                                    </select>
                                </div>
                                <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                                    <label style={{ fontSize: 12, opacity: 0.8 }}>태그 (쉼표 구분)</label>
                                    <input
                                        value={holdingForm.tags}
                                        onChange={handleHoldingInputChange('tags')}
                                        style={inputStyle}
                                        placeholder="예: growth,tech"
                                    />
                                </div>
                            </div>
                            <div
                                style={{ marginTop: 12, display: 'flex', flexDirection: 'column', gap: 4 }}
                            >
                                <label style={{ fontSize: 12, opacity: 0.8 }}>메모</label>
                                <textarea
                                    value={holdingForm.memo}
                                    onChange={handleHoldingInputChange('memo')}
                                    style={{ ...inputStyle, minHeight: 70, resize: 'vertical' }}
                                />
                            </div>
                            <div
                                style={{
                                    display: 'flex',
                                    gap: 8,
                                    marginTop: 16,
                                    justifyContent: 'flex-end',
                                }}
                            >
                                <button type="button" onClick={handleHoldingReset} style={secondaryButtonStyle}>
                                    취소
                                </button>
                                {activeHolding && (
                                    <button
                                        type="button"
                                        onClick={() => onOpenChart(activeHolding)}
                                        style={secondaryButtonStyle}
                                    >
                                        차트 보기
                                    </button>
                                )}
                                {activeHolding && (
                                    <button type="button" onClick={handleHoldingDelete} style={dangerButtonStyle}>
                                        삭제
                                    </button>
                                )}
                                <button type="submit" style={primaryButtonStyle}>
                                    {activeId === NEW_HOLDING_ID ? '등록' : '저장'}
                                </button>
                            </div>
                        </form>
                        {activeHolding && (
                            <div
                                style={{
                                    display: 'flex',
                                    flexDirection: 'column',
                                    gap: 12,
                                    flex: 1,
                                    minHeight: 0,
                                }}
                            >
                                <div style={{ fontWeight: 600 }}>거래 이력</div>
                                <div
                                    style={{
                                        flex: 1,
                                        overflowY: 'auto',
                                        border: '1px solid rgba(148,163,184,0.2)',
                                        borderRadius: 10,
                                        background: 'rgba(15,23,42,0.5)',
                                        padding: 12,
                                        display: 'flex',
                                        flexDirection: 'column',
                                        gap: 8,
                                    }}
                                >
                                    {activeHolding.trades.length === 0 ? (
                                        <div style={{ fontSize: 13, opacity: 0.75 }}>
                                            기록된 거래 이력이 없습니다.
                                        </div>
                                    ) : (
                                        activeHolding.trades.map((trade) => (
                                            <div
                                                key={trade.id}
                                                style={{
                                                    display: 'grid',
                                                    gridTemplateColumns: '120px 80px 1fr auto',
                                                    gap: 12,
                                                    alignItems: 'center',
                                                    padding: '8px 10px',
                                                    borderRadius: 8,
                                                    background: 'rgba(30,41,59,0.6)',
                                                }}
                                            >
                                                <div>
                                                    <div style={{ fontWeight: 600 }}>{trade.date}</div>
                                                    <div style={{ fontSize: 12, opacity: 0.75 }}>
                                                        {trade.type === 'buy' ? '매수' : '매도'}
                                                    </div>
                                                </div>
                                                <div style={{ fontSize: 12 }}>
                                                    수량 {trade.quantity}
                                                    <br />
                                                    가격 {trade.price}
                                                </div>
                                                <div style={{ fontSize: 12, opacity: 0.8 }}>
                                                    수수료 {trade.fee ?? 0}
                                                    <br />
                                                    {trade.memo ?? '-'}
                                                </div>
                                                <div style={{ display: 'flex', gap: 6 }}>
                                                    <button
                                                        type="button"
                                                        onClick={() => handleTradeEdit(trade.id)}
                                                        style={smallButtonStyle}
                                                    >
                                                        수정
                                                    </button>
                                                    <button
                                                        type="button"
                                                        onClick={() => handleTradeDelete(trade.id)}
                                                        style={smallDangerButtonStyle}
                                                    >
                                                        삭제
                                                    </button>
                                                </div>
                                            </div>
                                        ))
                                    )}
                                </div>
                                <form onSubmit={handleTradeSubmit}>
                                    <div
                                        style={{
                                            display: 'grid',
                                            gridTemplateColumns:
                                                'repeat(auto-fit, minmax(140px, 1fr))',
                                            gap: 10,
                                        }}
                                    >
                                        <input
                                            required
                                            type="date"
                                            value={tradeForm.date}
                                            onChange={handleTradeInputChange('date')}
                                            style={inputStyle}
                                        />
                                        <select
                                            value={tradeForm.type}
                                            onChange={handleTradeInputChange('type')}
                                            style={inputStyle}
                                        >
                                            <option value="buy">매수</option>
                                            <option value="sell">매도</option>
                                        </select>
                                        <input
                                            value={tradeForm.quantity}
                                            onChange={handleTradeInputChange('quantity')}
                                            style={inputStyle}
                                            type="number"
                                            step="0.0001"
                                            min="0"
                                            placeholder="수량"
                                        />
                                        <input
                                            value={tradeForm.price}
                                            onChange={handleTradeInputChange('price')}
                                            style={inputStyle}
                                            type="number"
                                            step="0.01"
                                            min="0"
                                            placeholder="단가"
                                        />
                                        <input
                                            value={tradeForm.fee}
                                            onChange={handleTradeInputChange('fee')}
                                            style={inputStyle}
                                            type="number"
                                            step="0.01"
                                            min="0"
                                            placeholder="수수료"
                                        />
                                        <input
                                            value={tradeForm.memo}
                                            onChange={handleTradeInputChange('memo')}
                                            style={inputStyle}
                                            placeholder="메모"
                                        />
                                    </div>
                                    <div
                                        style={{
                                            display: 'flex',
                                            gap: 8,
                                            marginTop: 12,
                                            justifyContent: 'flex-end',
                                        }}
                                    >
                                        {tradeMode === 'edit' && (
                                            <button
                                                type="button"
                                                onClick={handleTradeCancel}
                                                style={secondaryButtonStyle}
                                            >
                                                편집 취소
                                            </button>
                                        )}
                                        <button type="submit" style={primaryButtonStyle}>
                                            {tradeMode === 'create' ? '거래 추가' : '거래 저장'}
                                        </button>
                                    </div>
                                </form>
                            </div>
                        )}
                    </div>
                )}
            </div>
        </div>
    );
};
const inputStyle: React.CSSProperties = {
    width: '100%',
    borderRadius: 8,
    border: '1px solid #1f2937',
    background: 'rgba(15,23,42,0.65)',
    color: '#e2e8f0',
    padding: '6px 10px',
    outline: 'none',
    fontSize: 13,
};

const primaryButtonStyle: React.CSSProperties = {
    borderRadius: 8,
    border: '1px solid #2563eb',
    background: '#2563eb',
    color: '#f8fafc',
    padding: '6px 14px',
    fontSize: 12,
    fontWeight: 600,
    cursor: 'pointer',
};

const secondaryButtonStyle: React.CSSProperties = {
    borderRadius: 8,
    border: '1px solid #1f2937',
    background: 'rgba(15,23,42,0.7)',
    color: '#e2e8f0',
    padding: '6px 14px',
    fontSize: 12,
    fontWeight: 600,
    cursor: 'pointer',
};

const dangerButtonStyle: React.CSSProperties = {
    borderRadius: 8,
    border: '1px solid #b91c1c',
    background: 'rgba(185,28,28,0.35)',
    color: '#fca5a5',
    padding: '6px 14px',
    fontSize: 12,
    fontWeight: 600,
    cursor: 'pointer',
};

const smallButtonStyle: React.CSSProperties = {
    borderRadius: 6,
    border: '1px solid #1f2937',
    background: 'rgba(30,64,175,0.6)',
    color: '#dbeafe',
    padding: '4px 8px',
    fontSize: 11,
    fontWeight: 600,
    cursor: 'pointer',
};

const smallDangerButtonStyle: React.CSSProperties = {
    borderRadius: 6,
    border: '1px solid #b91c1c',
    background: 'rgba(185,28,28,0.3)',
    color: '#fca5a5',
    padding: '4px 8px',
    fontSize: 11,
    fontWeight: 600,
    cursor: 'pointer',
};

export default HoldingsPanel;
