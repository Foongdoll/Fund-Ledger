import React, { useMemo, useState } from 'react';

type ConversionDirection = 'usd-to-krw' | 'krw-to-usd';

interface FxConversionCardProps {
    latestFxRate?: number;
    onConvert: (params: {
        direction: ConversionDirection;
        amount: number;
        rate: number;
        memo?: string;
    }) => Promise<boolean>;
    onNotify: (message: string, tone?: 'success' | 'error' | 'info' | 'warning') => void;
}

const cardTitleStyle: React.CSSProperties = {
    fontWeight: 600,
    fontSize: 15,
    marginBottom: 12,
};

const inputStyle: React.CSSProperties = {
    width: '100%',
    borderRadius: 8,
    border: '1px solid #1f2937',
    background: 'rgba(15,23,42,0.6)',
    color: '#e5e7eb',
    padding: '8px 10px',
    outline: 'none',
    marginBottom: 8,
};

const labelStyle: React.CSSProperties = {
    fontSize: 13,
    marginBottom: 4,
    fontWeight: 500,
};

const toggleButtonStyle: React.CSSProperties = {
    flex: 1,
    borderRadius: 8,
    border: '1px solid #1f2937',
    padding: '8px 0',
    background: 'rgba(15,23,42,0.6)',
    color: '#e5e7eb',
    cursor: 'pointer',
    fontWeight: 600,
};

const FxConversionCard: React.FC<FxConversionCardProps> = ({ latestFxRate, onConvert, onNotify }) => {
    const [direction, setDirection] = useState<ConversionDirection>('usd-to-krw');
    const [amountInput, setAmountInput] = useState('');
    const [memoInput, setMemoInput] = useState('');

    const parsedAmount = useMemo(() => {
        const cleaned = amountInput.replace(/,/g, '').trim();
        if (cleaned === '') {
            return undefined;
        }
        const parsed = Number(cleaned);
        return Number.isFinite(parsed) ? parsed : undefined;
    }, [amountInput]);

    const previewValue = useMemo(() => {
        if (!parsedAmount || !latestFxRate) {
            return undefined;
        }
        return direction === 'usd-to-krw'
            ? parsedAmount * latestFxRate
            : parsedAmount / latestFxRate;
    }, [parsedAmount, latestFxRate, direction]);

    const targetCurrency = direction === 'usd-to-krw' ? 'KRW' : 'USD';
    const sourceCurrency = direction === 'usd-to-krw' ? 'USD' : 'KRW';

    const handleSubmit = async () => {
        if (!parsedAmount || parsedAmount <= 0) {
            onNotify('환전할 금액을 입력해 주세요.', 'error');
            return;
        }
        if (!latestFxRate) {
            onNotify('환율이 없습니다. 먼저 환율을 저장해 주세요.', 'error');
            return;
        }
        const ok = await onConvert({
            direction,
            amount: parsedAmount,
            rate: latestFxRate,
            memo: memoInput.trim() ? memoInput.trim() : undefined,
        });
        if (ok) {
            setAmountInput('');
            setMemoInput('');
        }
    };

    return (
        <div>
            <div style={cardTitleStyle}>환전</div>
            <div style={{ display: 'flex', gap: 8, marginBottom: 12 }}>
                {(['usd-to-krw', 'krw-to-usd'] as ConversionDirection[]).map((item) => (
                    <button
                        key={item}
                        type="button"
                        onClick={() => setDirection(item)}
                        style={{
                            ...toggleButtonStyle,
                            background:
                                direction === item ? '#9333ea' : toggleButtonStyle.background,
                            border:
                                direction === item ? '1px solid #c084fc' : toggleButtonStyle.border,
                        }}
                    >
                        {item === 'usd-to-krw' ? 'USD → KRW' : 'KRW → USD'}
                    </button>
                ))}
            </div>
            <div style={labelStyle}>보낼 금액 ({sourceCurrency})</div>
            <input
                value={amountInput}
                onChange={(event) => setAmountInput(event.target.value)}
                style={inputStyle}
                placeholder={sourceCurrency === 'USD' ? '예: 250.00' : '예: 350000'}
            />
            <div style={labelStyle}>환전 후 ({targetCurrency})</div>
            <div
                style={{
                    ...inputStyle,
                    background: 'rgba(15,23,42,0.3)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    marginBottom: 8,
                }}
            >
                <span>
                    {previewValue && latestFxRate
                        ? direction === 'usd-to-krw'
                            ? Math.round(previewValue).toLocaleString('ko-KR')
                            : previewValue.toFixed(2)
                        : '-'}
                </span>
                <span style={{ fontSize: 11, color: '#94a3b8' }}>
                    환율 {latestFxRate ? latestFxRate.toLocaleString('ko-KR') : 'N/A'}
                </span>
            </div>
            <div style={labelStyle}>메모 (선택)</div>
            <input
                value={memoInput}
                onChange={(event) => setMemoInput(event.target.value)}
                style={inputStyle}
                placeholder="예: Binance 환전"
            />
            <button
                type="button"
                onClick={handleSubmit}
                style={{
                    width: '100%',
                    borderRadius: 999,
                    border: 'none',
                    padding: '9px 0',
                    background: '#22c55e',
                    color: '#0f172a',
                    fontSize: 14,
                    fontWeight: 700,
                    cursor: 'pointer',
                    marginTop: 8,
                }}
            >
                환전 기록 추가
            </button>
        </div>
    );
};

export default FxConversionCard;
