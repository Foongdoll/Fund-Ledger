import React, { useEffect, useMemo, useState } from 'react';

interface DatePickerProps {
    value: string;
    onChange: (value: string) => void;
    onError?: (message: string) => void;
    kstTime: string;
    usTime: string;
}

interface DateParts {
    year: number;
    month: number; // zero-based
    day: number;
}

function parseDate(value: string): DateParts {
    const [year, month, day] = value.split('-').map((part) => parseInt(part, 10));
    return {
        year: Number.isNaN(year) ? 1970 : year,
        month: Number.isNaN(month) ? 0 : Math.max(0, Math.min(11, month - 1)),
        day: Number.isNaN(day) ? 1 : day,
    };
}

function formatDate({ year, month, day }: DateParts): string {
    const safeDay = String(day).padStart(2, '0');
    const safeMonth = String(month + 1).padStart(2, '0');
    return `${year}-${safeMonth}-${safeDay}`;
}

function getDaysInMonth(year: number, month: number) {
    return new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
}

function shiftMonth(year: number, month: number, delta: number) {
    const total = month + delta;
    const nextYear = year + Math.floor(total / 12);
    const nextMonth = ((total % 12) + 12) % 12;
    return { year: nextYear, month: nextMonth };
}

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

const dayCellStyle: React.CSSProperties = {
    width: '100%',
    padding: '8px 0',
    textAlign: 'center',
    borderRadius: 8,
    cursor: 'pointer',
};

const DatePicker: React.FC<DatePickerProps> = ({ value, onChange, onError, kstTime, usTime }) => {
    const initial = parseDate(value);
    const [viewYear, setViewYear] = useState(initial.year);
    const [viewMonth, setViewMonth] = useState(initial.month);
    const [inputValue, setInputValue] = useState(value);

    useEffect(() => {
        setInputValue(value);
        const parsed = parseDate(value);
        setViewYear(parsed.year);
        setViewMonth(parsed.month);
    }, [value]);

    const days = useMemo(() => {
        const daysInMonth = getDaysInMonth(viewYear, viewMonth);
        const firstWeekday = new Date(Date.UTC(viewYear, viewMonth, 1)).getUTCDay();
        const totalCells = 42;
        const cells: Array<{
            label: string;
            value: string;
            currentMonth: boolean;
            weekday: number;
        }> = [];
        const prevRef = shiftMonth(viewYear, viewMonth, -1);
        const prevMonthDays = getDaysInMonth(prevRef.year, prevRef.month);

        for (let i = 0; i < totalCells; i += 1) {
            const dayNumber = i - firstWeekday + 1;
            if (dayNumber < 1) {
                const label = prevMonthDays + dayNumber;
                const dateValue = formatDate({
                    year: prevRef.year,
                    month: prevRef.month,
                    day: label,
                });
                cells.push({
                    label: String(label),
                    value: dateValue,
                    currentMonth: false,
                    weekday: i % 7,
                });
            } else if (dayNumber > daysInMonth) {
                const nextRef = shiftMonth(viewYear, viewMonth, 1);
                const label = dayNumber - daysInMonth;
                const dateValue = formatDate({
                    year: nextRef.year,
                    month: nextRef.month,
                    day: label,
                });
                cells.push({
                    label: String(label),
                    value: dateValue,
                    currentMonth: false,
                    weekday: i % 7,
                });
            } else {
                const dateValue = formatDate({
                    year: viewYear,
                    month: viewMonth,
                    day: dayNumber,
                });
                cells.push({
                    label: String(dayNumber),
                    value: dateValue,
                    currentMonth: true,
                    weekday: i % 7,
                });
            }
        }
        return cells;
    }, [viewYear, viewMonth]);

    const today = getTodayKST();

    const handleInputCommit = (text: string) => {
        const match = /^\d{4}-\d{2}-\d{2}$/.test(text);
        if (!match) {
            if (onError) {
                onError('YYYY-MM-DD 형식으로 입력해주세요.');
            }
            setInputValue(value);
            return;
        }
        onChange(text);
    };

    const weekMeta = [
        { label: '일', color: '#f87171' },
        { label: '월', color: 'rgba(203,213,225,0.9)' },
        { label: '화', color: 'rgba(203,213,225,0.9)' },
        { label: '수', color: 'rgba(203,213,225,0.9)' },
        { label: '목', color: 'rgba(203,213,225,0.9)' },
        { label: '금', color: 'rgba(203,213,225,0.9)' },
        { label: '토', color: '#60a5fa' },
    ];

    return (
        <div>
            <div
                    style={{
                        display: 'flex',
                        flexDirection: 'column',
                        gap: 8,
                        marginBottom: 16,
                        padding: 12,
                        borderRadius: 10,
                        background: 'rgba(30,41,59,0.55)',
                        border: '1px solid rgba(59,130,246,0.2)',
                    }}
                >
                    <div style={{ fontSize: 13, opacity: 0.75 }}>현재 시각</div>
                    <div style={{ fontSize: 13, color: '#38bdf8' }}>한국 (KST)&nbsp;&nbsp;: {kstTime}</div>
                    <div style={{ fontSize: 13, color: '#facc15' }}>미국 (뉴욕)&nbsp;: {usTime}</div>
                </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8 }}>                
                <div style={{ fontWeight: 600, fontSize: 14 }}>날짜 선택</div>
                <button
                    type="button"
                    onClick={() => {
                        const next = parseDate(today);
                        setViewYear(next.year);
                        setViewMonth(next.month);
                        onChange(today);
                    }}
                    style={{
                        border: 'none',
                        borderRadius: 6,
                        padding: '4px 10px',
                        background: 'rgba(30,41,59,0.8)',
                        color: '#e5e7eb',
                        cursor: 'pointer',
                    }}
                >
                    오늘
                </button>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', marginBottom: 8 }}>
                <button
                    type="button"
                    onClick={() => {
                        const prev = shiftMonth(viewYear, viewMonth, -1);
                        setViewYear(prev.year);
                        setViewMonth(prev.month);
                    }}
                    style={{
                        border: 'none',
                        background: 'rgba(30,41,59,0.8)',
                        color: '#e5e7eb',
                        borderRadius: 6,
                        width: 32,
                        height: 28,
                        cursor: 'pointer',
                        marginRight: 8,
                    }}
                >
                    ‹
                </button>
                <div style={{ flex: 1, textAlign: 'center', fontWeight: 500 }}>
                    {viewYear}년 {viewMonth + 1}월
                </div>
                <button
                    type="button"
                    onClick={() => {
                        const next = shiftMonth(viewYear, viewMonth, 1);
                        setViewYear(next.year);
                        setViewMonth(next.month);
                    }}
                    style={{
                        border: 'none',
                        background: 'rgba(30,41,59,0.8)',
                        color: '#e5e7eb',
                        borderRadius: 6,
                        width: 32,
                        height: 28,
                        cursor: 'pointer',
                        marginLeft: 8,
                    }}
                >
                    ›
                </button>
            </div>
            <input
                value={inputValue}
                onChange={(event) => setInputValue(event.target.value)}
                onBlur={() => handleInputCommit(inputValue)}
                onKeyDown={(event) => {
                    if (event.key === 'Enter') {
                        handleInputCommit(inputValue);
                    }
                }}
                style={{
                    width: '100%',
                    marginBottom: 8,
                    borderRadius: 8,
                    border: '1px solid #1f2937',
                    background: 'rgba(15,23,42,0.6)',
                    color: '#e5e7eb',
                    padding: '8px 10px',
                    outline: 'none',
                }}
                placeholder="YYYY-MM-DD"
            />
            <div
                style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(7, 1fr)',
                    gap: 4,
                    textAlign: 'center',
                    fontSize: 12,
                    marginBottom: 6,
                }}
            >
                {weekMeta.map((item) => (
                    <div key={item.label} style={{ color: item.color, fontWeight: 600 }}>
                        {item.label}
                    </div>
                ))}
            </div>
            <div
                style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(7, 1fr)',
                    gap: 4,
                }}
            >
                {days.map((day) => {
                    const isSelected = day.value === value;
                    const isToday = day.value === today;
                    const dayColor = (() => {
                        if (isSelected) {
                            return '#e5e7eb';
                        }
                        if (!day.currentMonth) {
                            return 'rgba(148,163,184,0.4)';
                        }
                        if (day.weekday === 0) {
                            return '#f87171';
                        }
                        if (day.weekday === 6) {
                            return '#60a5fa';
                        }
                        return '#e5e7eb';
                    })();
                    return (
                        <div
                            key={day.value}
                            style={{
                                ...dayCellStyle,
                                background: isSelected
                                    ? '#2563eb'
                                    : isToday
                                        ? 'rgba(37,99,235,0.3)'
                                        : 'rgba(30,41,59,0.6)',
                                color: dayColor,
                                border: isSelected ? '1px solid #60a5fa' : '1px solid transparent',
                            }}
                            onClick={() => onChange(day.value)}
                        >
                            {day.label}
                        </div>
                    );
                })}
            </div>
        </div>
    );
};

export default DatePicker;
