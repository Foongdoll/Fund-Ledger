import React from 'react';

interface PagerProps {
    page: number;
    totalPages: number;
    onChange: (page: number) => void;
}

const buttonBase: React.CSSProperties = {
    borderRadius: 8,
    border: '1px solid #1f2937',
    background: 'rgba(15,23,42,0.6)',
    color: '#e5e7eb',
    padding: '6px 12px',
    cursor: 'pointer',
    marginLeft: 6,
    minWidth: 40,
    textAlign: 'center' as const,
};

const Pager: React.FC<PagerProps> = ({ page, totalPages, onChange }) => {
    const pages: number[] = [];
    const windowSize = 5;
    const start = Math.max(1, page - Math.floor(windowSize / 2));
    const end = Math.min(totalPages, start + windowSize - 1);
    for (let i = start; i <= end; i += 1) {
        pages.push(i);
    }
    return (
        <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: 12 }}>
            <button
                type='button'
                onClick={() => onChange(Math.max(1, page - 1))}
                style={{ ...buttonBase, marginLeft: 0, opacity: page === 1 ? 0.4 : 1 }}
                disabled={page === 1}
            >
                이전
            </button>
            {pages.map((num) => (
                <button
                    key={num}
                    type='button'
                    onClick={() => onChange(num)}
                    style={{
                        ...buttonBase,
                        background: num === page ? '#2563eb' : buttonBase.background,
                        border: num === page ? '1px solid #60a5fa' : buttonBase.border,
                    }}
                >
                    {num}
                </button>
            ))}
            <button
                type='button'
                onClick={() => onChange(Math.min(totalPages, page + 1))}
                style={{
                    ...buttonBase,
                    opacity: page === totalPages ? 0.4 : 1,
                }}
                disabled={page === totalPages}
            >
                다음
            </button>
        </div>
    );
};

export default Pager;
