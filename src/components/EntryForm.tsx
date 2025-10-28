import React, { useEffect, useMemo, useState } from 'react';
import DatePicker from './DatePicker';
import { EntryCurrency, EntryType } from '../types';

export interface EntryFormData {
    date: string;
    type: EntryType;
    currency: EntryCurrency;
    amountUSD: number;
    amountKRW?: number;
    feeUSD?: number;
    account?: string;
    memo?: string;
    tags: string[];
}

interface EntryFormProps {
    selectedDate: string;
    onDateChange: (date: string) => void;
    onSubmit: (data: EntryFormData) => Promise<void> | void;
    onSaveFxRate: (date: string, usdkrw: number) => Promise<void> | void;
    exactFxRate?: number;
    latestFxRate?: number;
    onNotify: (message: string, tone?: 'success' | 'error' | 'info' | 'warning') => void;
    kstTime: string;
    usTime: string;
}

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

const helperTextStyle: React.CSSProperties = {
    fontSize: 11,
    color: '#94a3b8',
    marginTop: -6,
    marginBottom: 8,
};

const optionButtonStyle: React.CSSProperties = {
    flex: 1,
    borderRadius: 8,
    border: '1px solid #1f2937',
    padding: '8px 0',
    background: 'rgba(15,23,42,0.6)',
    color: '#e5e7eb',
    cursor: 'pointer',
    fontWeight: 600,
};

const currencyOptions: Array<{ value: EntryCurrency; label: string }> = [
    { value: 'usd', label: 'USD' },
    { value: 'krw', label: 'KRW' },
];

const EntryForm: React.FC<EntryFormProps> = ({
    selectedDate,
    onDateChange,
    onSubmit,
    onSaveFxRate,
    exactFxRate,
    latestFxRate,
    onNotify,
    kstTime,
    usTime,
}) => {
    const [type, setType] = useState<EntryType>('income');
    const [currency, setCurrency] = useState<EntryCurrency>('usd');
    const [amountUSD, setAmountUSD] = useState('');
    const [amountKRW, setAmountKRW] = useState('');
    const [feeUSD, setFeeUSD] = useState('');
    const [account, setAccount] = useState('');
    const [tagsInput, setTagsInput] = useState('');
    const [memo, setMemo] = useState('');
    const [fxInput, setFxInput] = useState(
        exactFxRate !== undefined
            ? String(exactFxRate)
            : latestFxRate !== undefined
            ? String(latestFxRate)
            : ''
    );

    useEffect(() => {
        if (exactFxRate !== undefined) {
            setFxInput(String(exactFxRate));
            return;
        }
        if (latestFxRate !== undefined) {
            setFxInput(String(latestFxRate));
            return;
        }
        setFxInput('');
    }, [exactFxRate, latestFxRate, selectedDate]);

    const resolvedFx = useMemo(() => {
        const parsed = parseFloat(fxInput.replace(/,/g, ''));
        return Number.isFinite(parsed) && parsed > 0 ? parsed : undefined;
    }, [fxInput]);

    const autoKRW = useMemo(() => {
        if (currency !== 'usd' || resolvedFx === undefined) {
            return undefined;
        }
        const parsed = parseFloat(amountUSD.replace(/,/g, ''));
        if (!Number.isFinite(parsed) || parsed <= 0) {
            return undefined;
        }
        return parsed * resolvedFx;
    }, [currency, amountUSD, resolvedFx]);

    const autoUSD = useMemo(() => {
        if (currency !== 'krw' || resolvedFx === undefined) {
            return undefined;
        }
        const parsed = parseFloat(amountKRW.replace(/,/g, ''));
        if (!Number.isFinite(parsed) || parsed <= 0) {
            return undefined;
        }
        return parsed / resolvedFx;
    }, [currency, amountKRW, resolvedFx]);

    const resetForm = () => {
        setType('income');
        setCurrency('usd');
        setAmountUSD('');
        setAmountKRW('');
        setFeeUSD('');
        setAccount('');
        setTagsInput('');
        setMemo('');
    };

    const handleCurrencyChange = (next: EntryCurrency) => {
        if (next === currency) {
            return;
        }
        if (next === 'krw' && resolvedFx !== undefined) {
            const parsed = parseFloat(amountUSD);
            if (Number.isFinite(parsed) && parsed > 0) {
                setAmountKRW(String(Math.round(parsed * resolvedFx)));
            }
        }
        if (next === 'usd' && resolvedFx !== undefined) {
            const parsed = parseFloat(amountKRW);
            if (Number.isFinite(parsed) && parsed > 0) {
                setAmountUSD(String(Math.round((parsed / resolvedFx) * 100) / 100));
            }
        }
        setCurrency(next);
    };

    const handleSubmit = async (event: React.FormEvent) => {
        event.preventDefault();

        const usdSource = amountUSD.trim();
        const krwSource = amountKRW.trim();

        let usdValue: number | undefined;
        let krwValue: number | undefined;

        if (currency === 'usd') {
            const parsedUSD = parseFloat(usdSource || '');
            if (!Number.isFinite(parsedUSD) || parsedUSD <= 0) {
                onNotify('USD 금액을 입력해 주세요.', 'error');
                return;
            }
            usdValue = parsedUSD;

            if (krwSource) {
                const parsedKRW = parseFloat(krwSource);
                if (!Number.isFinite(parsedKRW) || parsedKRW < 0) {
                    onNotify('KRW 금액 형식이 올바르지 않습니다.', 'error');
                    return;
                }
                krwValue = parsedKRW;
            } else if (resolvedFx !== undefined) {
                krwValue = parsedUSD * resolvedFx;
            }
        } else {
            const parsedKRW = parseFloat(krwSource || '');
            if (!Number.isFinite(parsedKRW) || parsedKRW <= 0) {
                onNotify('KRW 금액을 입력해 주세요.', 'error');
                return;
            }
            krwValue = parsedKRW;

            if (usdSource) {
                const parsedUSD = parseFloat(usdSource);
                if (!Number.isFinite(parsedUSD) || parsedUSD < 0) {
                    onNotify('USD 금액 형식이 올바르지 않습니다.', 'error');
                    return;
                }
                usdValue = parsedUSD;
            } else if (resolvedFx !== undefined) {
                usdValue = parsedKRW / resolvedFx;
            } else {
                onNotify('환율이 없어 USD 금액을 계산할 수 없습니다. 먼저 환율을 저장해 주세요.', 'error');
                return;
            }
        }

        const fee = feeUSD.trim() ? parseFloat(feeUSD) : undefined;
        if (fee !== undefined && (!Number.isFinite(fee) || fee < 0)) {
            onNotify('수수료는 0 이상이어야 합니다.', 'error');
            return;
        }

        const normalizedUSD = usdValue !== undefined ? Math.round(usdValue * 100) / 100 : 0;
        const normalizedKRW = krwValue !== undefined ? Math.round(krwValue) : undefined;
        const normalizedFee = fee !== undefined ? Math.round(fee * 100) / 100 : undefined;

        const tags = tagsInput
            .split(',')
            .map((tag) => tag.trim())
            .filter(Boolean);

        const accountValue = account.trim();
        const memoValue = memo.trim();

        try {
            await onSubmit({
                date: selectedDate,
                type,
                currency,
                amountUSD: normalizedUSD,
                amountKRW: normalizedKRW,
                feeUSD: normalizedFee,
                account: accountValue ? accountValue : undefined,
                memo: memoValue ? memoValue : undefined,
                tags,
            });
            resetForm();
        } catch (_err) {
            onNotify('거래를 추가하는 중 오류가 발생했습니다.', 'error');
        }
    };

    const primaryAmount = currency === 'usd' ? amountUSD : amountKRW;
    const secondaryAmount = currency === 'usd' ? amountKRW : amountUSD;

    return (
        <form onSubmit={handleSubmit}>
            <div style={{ marginBottom: 12 }}>
                <DatePicker
                    value={selectedDate}
                    onChange={onDateChange}
                    onError={(message) => onNotify(message, 'error')}
                    kstTime={kstTime}
                    usTime={usTime}
                />
            </div>
            <div style={{ display: 'flex', gap: 8, marginBottom: 12 }}>
                {(['income', 'expense'] as EntryType[]).map((item) => (
                    <button
                        key={item}
                        type="button"
                        onClick={() => setType(item)}
                        style={{
                            ...optionButtonStyle,
                            background: type === item ? '#2563eb' : optionButtonStyle.background,
                            border:
                                type === item ? '1px solid #60a5fa' : optionButtonStyle.border,
                        }}
                    >
                        {item === 'income' ? '이익' : '손실'}
                    </button>
                ))}
            </div>
            <div style={{ display: 'flex', gap: 8, marginBottom: 12 }}>
                {currencyOptions.map((option) => (
                    <button
                        key={option.value}
                        type="button"
                        onClick={() => handleCurrencyChange(option.value)}
                        style={{
                            ...optionButtonStyle,
                            background:
                                currency === option.value ? '#1d4ed8' : optionButtonStyle.background,
                            border:
                                currency === option.value
                                    ? '1px solid #60a5fa'
                                    : optionButtonStyle.border,
                        }}
                    >
                        {option.label}
                    </button>
                ))}
            </div>
            <div style={labelStyle}>
                {currency === 'usd' ? '금액 (USD)' : '금액 (KRW)'}
            </div>
            <input
                value={primaryAmount}
                onChange={(event) =>
                    currency === 'usd'
                        ? setAmountUSD(event.target.value)
                        : setAmountKRW(event.target.value)
                }
                style={inputStyle}
                placeholder={currency === 'usd' ? '예: 120.50' : '예: 1500000'}
            />
            {currency === 'usd' && autoKRW !== undefined && (
                <div style={helperTextStyle}>
                    ≈ {Math.round(autoKRW).toLocaleString('ko-KR')} KRW @{' '}
                    {resolvedFx?.toLocaleString('ko-KR')}원
                </div>
            )}
            {currency === 'krw' && autoUSD !== undefined && (
                <div style={helperTextStyle}>
                    ≈ {autoUSD.toFixed(2)} USD @ {resolvedFx?.toLocaleString('ko-KR')}원
                </div>
            )}
            <div style={labelStyle}>
                {currency === 'usd' ? 'KRW 금액 (선택 입력)' : 'USD 금액 (선택 입력)'}
            </div>
            <input
                value={secondaryAmount}
                onChange={(event) =>
                    currency === 'usd'
                        ? setAmountKRW(event.target.value)
                        : setAmountUSD(event.target.value)
                }
                style={inputStyle}
                placeholder={
                    currency === 'usd' ? '환전 금액을 직접 입력하거나 비워 두세요' : '환전 금액을 직접 입력하거나 비워 두세요'
                }
            />
            <div style={labelStyle}>수수료 (USD, 선택)</div>
            <input
                value={feeUSD}
                onChange={(event) => setFeeUSD(event.target.value)}
                style={inputStyle}
                placeholder="0.00"
            />
            <div style={labelStyle}>계좌 / 종목 (선택)</div>
            <input
                value={account}
                onChange={(event) => setAccount(event.target.value)}
                style={inputStyle}
                placeholder="예: US Stocks / BTC / 현금계좌"
            />
            <div style={labelStyle}>태그 (콤마로 구분)</div>
            <input
                value={tagsInput}
                onChange={(event) => setTagsInput(event.target.value)}
                style={inputStyle}
                placeholder="예: 환전, 투자, 수익"
            />
            <div style={labelStyle}>메모</div>
            <textarea
                value={memo}
                onChange={(event) => setMemo(event.target.value)}
                style={{
                    ...inputStyle,
                    resize: 'vertical',
                    minHeight: 80,
                }}
                placeholder="세부 내용을 기록해 주세요."
            />
            <div style={{ marginTop: 12, marginBottom: 8 }}>
                <div style={labelStyle}>환율 입력 (USD → KRW)</div>
                <div style={{ display: 'flex', gap: 8 }}>
                    <input
                        value={fxInput}
                        onChange={(event) => setFxInput(event.target.value)}
                        style={{ ...inputStyle, marginBottom: 0 }}
                        placeholder="예: 1350.25"
                    />
                    <button
                        type="button"
                        onClick={async () => {
                            const parsed = parseFloat(fxInput);
                            if (!Number.isFinite(parsed) || parsed <= 0) {
                                onNotify('유효한 환율을 입력해 주세요.', 'error');
                                return;
                            }
                            await onSaveFxRate(selectedDate, parsed);
                        }}
                        style={{
                            borderRadius: 8,
                            border: '1px solid #1f2937',
                            padding: '8px 16px',
                            background: '#1d4ed8',
                            color: '#e5e7eb',
                            cursor: 'pointer',
                            fontWeight: 600,
                        }}
                    >
                        저장
                    </button>
                </div>
            </div>
            <button
                type="submit"
                style={{
                    width: '100%',
                    borderRadius: 999,
                    border: 'none',
                    padding: '10px 0',
                    background: '#2563eb',
                    color: '#e5e7eb',
                    fontSize: 15,
                    fontWeight: 600,
                    cursor: 'pointer',
                    marginTop: 12,
                }}
            >
                추가
            </button>
        </form>
    );
};

export default EntryForm;
