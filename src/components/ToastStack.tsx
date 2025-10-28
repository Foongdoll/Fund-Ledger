import React from 'react';

export type ToastTone = 'success' | 'error' | 'info' | 'warning';

export interface ToastStackItem {
    id: number;
    message: string;
    tone: ToastTone;
}

interface ToastStackProps {
    toasts: ToastStackItem[];
    onDismiss: (id: number) => void;
}

const toneStyles: Record<ToastTone, { background: string; border: string; color: string }> = {
    success: {
        background: 'rgba(16,185,129,0.95)',
        border: '1px solid rgba(5,150,105,0.8)',
        color: '#0f172a',
    },
    error: {
        background: 'rgba(248,113,113,0.95)',
        border: '1px solid rgba(185,28,28,0.8)',
        color: '#0f172a',
    },
    info: {
        background: 'rgba(96,165,250,0.95)',
        border: '1px solid rgba(59,130,246,0.8)',
        color: '#0f172a',
    },
    warning: {
        background: 'rgba(251,191,36,0.95)',
        border: '1px solid rgba(217,119,6,0.8)',
        color: '#0f172a',
    },
};

const ToastStack: React.FC<ToastStackProps> = ({ toasts, onDismiss }) => {
    if (toasts.length === 0) {
        return null;
    }
    return (
        <div
            style={{
                position: 'fixed',
                right: 24,
                bottom: 24,
                display: 'flex',
                flexDirection: 'column',
                gap: 12,
                zIndex: 9999,
                pointerEvents: 'none',
            }}
        >
            {toasts.map((toast) => {
                const palette = toneStyles[toast.tone];
                return (
                    <div
                        key={toast.id}
                        style={{
                            minWidth: 260,
                            maxWidth: 360,
                            padding: '14px 16px',
                            borderRadius: 12,
                            boxShadow: '0 8px 24px rgba(0,0,0,0.35)',
                            border: palette.border,
                            background: palette.background,
                            color: palette.color,
                            pointerEvents: 'auto',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'space-between',
                            gap: 12,
                        }}
                    >
                        <div style={{ fontWeight: 600, fontSize: 13, flex: 1 }}>{toast.message}</div>
                        <button
                            type="button"
                            onClick={() => onDismiss(toast.id)}
                            style={{
                                border: 'none',
                                background: 'rgba(15,23,42,0.15)',
                                color: palette.color,
                                borderRadius: 999,
                                padding: '6px 12px',
                                cursor: 'pointer',
                                fontWeight: 600,
                            }}
                        >
                            닫기
                        </button>
                    </div>
                );
            })}
        </div>
    );
};

export default ToastStack;
