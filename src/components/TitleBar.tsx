import React from 'react';

interface TitleBarProps {
    onWindowAction: (action: 'min' | 'max' | 'toggleMax' | 'close') => void;
}

const buttonStyle: React.CSSProperties = {
    width: 36,
    height: 26,
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: 6,
    borderRadius: 6,
    background: 'rgba(15,23,42,0.6)',
    color: '#e5e7eb',
    cursor: 'pointer',
    transition: 'background 120ms ease',
} as React.CSSProperties;
(buttonStyle as any).WebkitAppRegion = 'no-drag';

const buttonHover: React.CSSProperties = {
    background: 'rgba(30,41,59,0.8)',
};

const dragAreaStyle: React.CSSProperties = {
    display: 'flex',
    alignItems: 'center',
    fontWeight: 600,
    letterSpacing: 1,
    fontSize: 13,
    userSelect: 'none',
} as React.CSSProperties;
(dragAreaStyle as any).WebkitAppRegion = 'drag';

const containerStyle: React.CSSProperties = {
    height: 36,
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: '0 12px',
    background: 'rgba(15,23,42,0.85)',
    borderBottom: '1px solid #1f2937',
    color: '#e5e7eb',
    userSelect: 'none',
    position: 'sticky',
    top: 0,
    zIndex: 2000,
} as React.CSSProperties;
(containerStyle as any).WebkitAppRegion = 'drag';

const TitleBar: React.FC<TitleBarProps> = ({ onWindowAction }) => {
    const [hovered, setHovered] = React.useState<string | null>(null);
    const controls: Array<{ key: 'min' | 'toggleMax' | 'close'; label: string }> = [
        { key: 'min', label: '─' },
        { key: 'toggleMax', label: '□' },
        { key: 'close', label: '✕' },
    ];
    return (
        <div style={containerStyle} onDoubleClick={() => onWindowAction('toggleMax')}>
            <div style={dragAreaStyle}>FLOWIN Ledger</div>
            <div style={{ display: 'flex', alignItems: 'center' }}>
                {controls.map((btn) => (
                    <div
                        key={btn.key}
                        style={{
                            ...buttonStyle,
                            ...(hovered === btn.key ? buttonHover : {}),
                            ...(btn.key === 'close' && hovered === 'close'
                                ? { background: '#dc2626', color: '#0f172a' }
                                : {}),
                        }}
                        onMouseEnter={() => setHovered(btn.key)}
                        onMouseLeave={() => setHovered(null)}
                        onClick={(event) => {
                            event.stopPropagation();
                            onWindowAction(btn.key);
                        }}
                    >
                        {btn.label}
                    </div>
                ))}
            </div>
        </div>
    );
};

export default TitleBar;
