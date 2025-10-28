import React, { useEffect, useState } from 'react';
import { LedgerFilters } from '../types';

interface SearchBarProps {
    filters: LedgerFilters;
    accounts: string[];
    onChange: (filters: LedgerFilters) => void;
    onReset: () => void;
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

const SearchBar: React.FC<SearchBarProps> = ({ filters, accounts, onChange, onReset }) => {
    const [tagsInput, setTagsInput] = useState(filters.tags.join(','));

    useEffect(() => {
        setTagsInput(filters.tags.join(','));
    }, [filters.tags]);

    const updateFilters = (partial: Partial<LedgerFilters>) => {
        onChange({
            ...filters,
            ...partial,
        });
    };

    return (
        <div>
            <div style={{ fontWeight: 600, fontSize: 14, marginBottom: 12 }}>검색 / 필터</div>
            <div style={labelStyle}>검색어</div>
            <input
                value={filters.query}
                onChange={(event) => updateFilters({ query: event.target.value })}
                style={inputStyle}
                placeholder="메모, 태그, 계좌 검색"
            />
            <div style={{ display: 'flex', gap: 8 }}>
                <div style={{ flex: 1 }}>
                    <div style={labelStyle}>시작일</div>
                    <input
                        value={filters.startDate ?? ''}
                        onChange={(event) =>
                            updateFilters({ startDate: event.target.value || undefined })
                        }
                        style={inputStyle}
                        placeholder="YYYY-MM-DD"
                    />
                </div>
                <div style={{ flex: 1 }}>
                    <div style={labelStyle}>종료일</div>
                    <input
                        value={filters.endDate ?? ''}
                        onChange={(event) =>
                            updateFilters({ endDate: event.target.value || undefined })
                        }
                        style={inputStyle}
                        placeholder="YYYY-MM-DD"
                    />
                </div>
            </div>
            <div style={{ display: 'flex', gap: 8 }}>
                <div style={{ flex: 1 }}>
                    <div style={labelStyle}>유형</div>
                    <select
                        value={filters.type}
                        onChange={(event) =>
                            updateFilters({ type: event.target.value as LedgerFilters['type'] })
                        }
                        style={{ ...inputStyle, marginBottom: 8 }}
                    >
                        <option value="all">전체</option>
                        <option value="income">이익</option>
                        <option value="expense">손실</option>
                    </select>
                </div>
                <div style={{ flex: 1 }}>
                    <div style={labelStyle}>계좌</div>
                    <select
                        value={filters.account ?? ''}
                        onChange={(event) =>
                            updateFilters({
                                account: event.target.value || '',
                            })
                        }
                        style={{ ...inputStyle, marginBottom: 8 }}
                    >
                        <option value="">전체</option>
                        {accounts.map((account) => (
                            <option key={account} value={account}>
                                {account}
                            </option>
                        ))}
                    </select>
                </div>
            </div>
            <div style={labelStyle}>태그 (콤마 구분)</div>
            <input
                value={tagsInput}
                onChange={(event) => {
                    const value = event.target.value;
                    setTagsInput(value);
                    const tags = value
                        .split(',')
                        .map((tag) => tag.trim())
                        .filter(Boolean);
                    updateFilters({ tags });
                }}
                style={inputStyle}
                placeholder="예: 식비,교통"
            />
            <button
                type="button"
                onClick={onReset}
                style={{
                    width: '100%',
                    border: '1px solid #1f2937',
                    borderRadius: 999,
                    padding: '8px 0',
                    background: 'rgba(15,23,42,0.6)',
                    color: '#e5e7eb',
                    cursor: 'pointer',
                    fontWeight: 600,
                    marginTop: 8,
                }}
            >
                필터 초기화
            </button>
        </div>
    );
};

export default SearchBar;
