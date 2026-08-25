import React, { useState } from 'react';

interface Props {
    onClose: () => void;
}

export const CalculadoraModal: React.FC<Props> = ({ onClose }) => {
    const [display, setDisplay] = useState('0');
    const [prevValue, setPrevValue] = useState<number | null>(null);
    const [operator, setOperator] = useState<string | null>(null);
    const [waitingForNewValue, setWaitingForNewValue] = useState(false);

    const handleNum = (num: string) => {
        if (waitingForNewValue) {
            setDisplay(num);
            setWaitingForNewValue(false);
        } else {
            setDisplay(display === '0' ? num : display + num);
        }
    };

    const handleDot = () => {
        if (waitingForNewValue) {
            setDisplay('0.');
            setWaitingForNewValue(false);
            return;
        }
        if (!display.includes('.')) {
            setDisplay(display + '.');
        }
    };

    const handleClear = () => {
        setDisplay('0');
        setPrevValue(null);
        setOperator(null);
        setWaitingForNewValue(false);
    };

    const handleToggleSign = () => {
        setDisplay(String(-parseFloat(display)));
    };

    const handlePercent = () => {
        setDisplay(String(parseFloat(display) / 100));
    };

    const performOperation = (op: string, a: number, b: number) => {
        switch (op) {
            case '/': return a / b;
            case '*': return a * b;
            case '+': return a + b;
            case '-': return a - b;
            default: return b;
        }
    };

    const handleOperator = (nextOperator: string) => {
        const inputValue = parseFloat(display);

        if (prevValue == null) {
            setPrevValue(inputValue);
        } else if (operator) {
            const currentValue = prevValue || 0;
            const newValue = performOperation(operator, currentValue, inputValue);
            setPrevValue(newValue);
            setDisplay(String(newValue));
        }

        setWaitingForNewValue(true);
        setOperator(nextOperator);
    };

    const handleEqual = () => {
        if (!operator || prevValue == null) return;
        
        const inputValue = parseFloat(display);
        const newValue = performOperation(operator, prevValue, inputValue);
        
        setDisplay(String(newValue));
        setPrevValue(null);
        setOperator(null);
        setWaitingForNewValue(true);
    };

    const btnClass = "flex items-center justify-center p-4 text-xl font-medium rounded-xl transition-colors active:scale-95";
    const numClass = `${btnClass} bg-slate-100 text-slate-900 hover:bg-slate-200`;
    const opClass = `${btnClass} bg-emerald-600 text-white hover:bg-emerald-500 font-bold`;
    const topClass = `${btnClass} bg-slate-300 text-slate-900 hover:bg-slate-400`;

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            {/* Backdrop */}
            <div className="absolute inset-0 bg-black/70 backdrop-blur-sm" onClick={onClose}></div>

            {/* Modal */}
            <div className="relative bg-[#151720] rounded-3xl shadow-2xl w-full max-w-xs border border-white/10 z-10 overflow-hidden">
                <div className="p-5 flex justify-between items-center border-b border-white/5 bg-[#0e1018]">
                    <h3 className="text-white font-bold tracking-wider text-sm">Calculadora</h3>
                    <button onClick={onClose} className="text-slate-400 hover:text-white transition-colors">✕</button>
                </div>
                
                <div className="p-6">
                    {/* Display */}
                    <div className="bg-[#0e1018] rounded-2xl p-4 mb-6 border border-white/5 text-right overflow-hidden break-words">
                        <span className="text-4xl font-light text-white tracking-wider">
                            {display}
                        </span>
                    </div>

                    {/* Keypad */}
                    <div className="grid grid-cols-4 gap-3">
                        <button onClick={handleClear} className={topClass}>C</button>
                        <button onClick={handleToggleSign} className={topClass}>+/-</button>
                        <button onClick={handlePercent} className={topClass}>%</button>
                        <button onClick={() => handleOperator('/')} className={opClass}>÷</button>

                        <button onClick={() => handleNum('7')} className={numClass}>7</button>
                        <button onClick={() => handleNum('8')} className={numClass}>8</button>
                        <button onClick={() => handleNum('9')} className={numClass}>9</button>
                        <button onClick={() => handleOperator('*')} className={opClass}>×</button>

                        <button onClick={() => handleNum('4')} className={numClass}>4</button>
                        <button onClick={() => handleNum('5')} className={numClass}>5</button>
                        <button onClick={() => handleNum('6')} className={numClass}>6</button>
                        <button onClick={() => handleOperator('-')} className={opClass}>-</button>

                        <button onClick={() => handleNum('1')} className={numClass}>1</button>
                        <button onClick={() => handleNum('2')} className={numClass}>2</button>
                        <button onClick={() => handleNum('3')} className={numClass}>3</button>
                        <button onClick={() => handleOperator('+')} className={opClass}>+</button>

                        <button onClick={() => handleNum('0')} className={`${numClass} col-span-2`}>0</button>
                        <button onClick={handleDot} className={numClass}>.</button>
                        <button onClick={handleEqual} className={opClass}>=</button>
                    </div>
                </div>
            </div>
        </div>
    );
};
