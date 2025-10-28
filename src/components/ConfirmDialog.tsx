import React from 'react';
import ReactDOM from 'react-dom';

interface ConfirmDialogProps {
    open: boolean;
    message: string;
    onConfirm: () => void;
    onCancel: () => void;
}

const overlayStyle: React.CSSProperties = {
    position: 'fixed',
    top: 0,
    left: 0,
    width: '100vw',
    height: '100vh',
    background: 'rgba(15,23,42,0.65)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 9998,
    backdropFilter: 'blur(2px)',
};

const dialogStyle: React.CSSProperties = {
    minWidth: 320,
    maxWidth: 420,
    background: 'rgba(15,23,42,0.95)',
    borderRadius: 12,
    border: '1px solid rgba(148,163,184,0.35)',
    padding: '18px 20px 16px',
    display: 'flex',
    flexDirection: 'column',
    gap: 14,
    color: '#e2e8f0',
    boxShadow: '0 18px 42px rgba(0,0,0,0.45)',
};

const buttonRowStyle: React.CSSProperties = {
    display: 'flex',
    justifyContent: 'flex-end',
    gap: 10,
};

const buttonBase: React.CSSProperties = {
    borderRadius: 999,
    border: '1px solid #1f2937',
    padding: '7px 16px',
    fontWeight: 600,
    cursor: 'pointer',
};

const ConfirmDialog: React.FC<ConfirmDialogProps> = ({ open, message, onConfirm, onCancel }) => {
    if (!open) {
        return null;
    }
    const container = document.getElementById('flowin-app-root') ?? document.body;
    return ReactDOM.createPortal(
        <div style={overlayStyle}>
            <div style={dialogStyle}>
                <div style={{ fontWeight: 700, fontSize: 15 }}>확인</div>
                <div style={{ lineHeight: 1.5, fontSize: 13.5, opacity: 0.9 }}>{message}</div>
                <div style={buttonRowStyle}>
                    <button
                        type="button"
                        onClick={onCancel}
                        style={{
                            ...buttonBase,
                            background: 'rgba(30,41,59,0.6)',
                            color: '#cbd5f5',
                        }}
                    >
                        취소
                    </button>
                    <button
                        type="button"
                        onClick={onConfirm}
                        style={{
                            ...buttonBase,
                            background: '#ef4444',
                            border: '1px solid #f87171',
                            color: '#0f172a',
                        }}
                    >
                        삭제
                    </button>
                </div>
            </div>
        </div>,
        container
    );
};

export default ConfirmDialog;
