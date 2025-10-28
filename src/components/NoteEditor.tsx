import React, { useState, useEffect } from 'react';

interface NoteEditorProps {
    date: string;
    value: string;
    onSave: (value: string) => Promise<void> | void;
}

const NoteEditor: React.FC<NoteEditorProps> = ({ date, value, onSave }) => {
    const [text, setText] = useState<string>(value);

    useEffect(() => {
        setText(value);
    }, [value, date]);

    return (
        <div>
            <div style={{ fontWeight: 600, fontSize: 14, marginBottom: 8 }}>
                {date} 메모
            </div>
            <textarea
                value={text}
                onChange={(event) => setText(event.target.value)}
                style={{
                    width: '100%',
                    borderRadius: 10,
                    border: '1px solid #1f2937',
                    background: 'rgba(15,23,42,0.6)',
                    color: '#e5e7eb',
                    padding: 12,
                    minHeight: 120,
                    resize: 'vertical',
                    outline: 'none',
                }}
                placeholder="해당 날짜의 메모를 작성하세요."
            />
            <button
                type="button"
                onClick={() => onSave(text)}
                style={{
                    marginTop: 10,
                    width: '100%',
                    borderRadius: 999,
                    border: 'none',
                    padding: '10px 0',
                    background: '#0ea5e9',
                    color: '#0f172a',
                    fontWeight: 600,
                    cursor: 'pointer',
                }}
            >
                메모 저장
            </button>
        </div>
    );
};

export default NoteEditor;
