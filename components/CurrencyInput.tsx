import React from 'react';

interface CurrencyInputProps {
    label: string;
    name: string;
    value: number;
    onChange: (name: string, value: number) => void;
    required?: boolean;
    className?: string;
    labelClassName?: string;
}

const CurrencyInput: React.FC<CurrencyInputProps> = ({
    label,
    name,
    value,
    onChange,
    required = false,
    className = '',
    labelClassName = ''
}) => {
    const [displayValue, setDisplayValue] = React.useState('');
    const [isFocused, setIsFocused] = React.useState(false);

    React.useEffect(() => {
        if (value !== undefined && !isFocused) {
            setDisplayValue(formatCurrency(value));
        }
    }, [value, isFocused]);

    const formatCurrency = (num: number): string => {
        const val = Number(num);
        if (isNaN(val)) return '0,00';

        return val.toLocaleString('pt-BR', {
            minimumFractionDigits: 2,
            maximumFractionDigits: 2
        });
    };

    const parseCurrency = (str: string): number => {
        // Remove pontos (separadores de milhar) e mantém apenas números e vírgula
        const cleaned = str.replace(/[^\d,]/g, ''); // Remove tudo que não é dígito ou vírgula
        const normalized = cleaned.replace(/\./g, ''); // Garante que pontos sejam removidos
        // Substitui vírgula por ponto para conversão
        const withDot = normalized.replace(',', '.');
        return parseFloat(withDot) || 0;
    };

    const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const input = e.target.value;

        // Permite números, pontos e vírgula durante a digitação
        const cleaned = input.replace(/[^\d,\.]/g, '');

        // Atualiza o display (permite que o usuário veja os pontos enquanto digita)
        setDisplayValue(cleaned);

        // Converte para número para o onChange (removendo pontos)
        const numericValue = parseCurrency(cleaned);

        // Só chama o onChange se for um número válido
        if (!isNaN(numericValue)) {
            onChange(name, numericValue);
        }
    };

    const handleBlur = () => {
        setIsFocused(false);
        // Formata o valor ao perder o foco
        if (displayValue) {
            const numericValue = parseCurrency(displayValue);
            setDisplayValue(formatCurrency(numericValue));
        }
    };

    const handleFocus = () => {
        setIsFocused(true);
        // Remove formatação ao focar para facilitar edição, se desejar.
        // Ou mantém o valor como está para edição direta. 
        // Com a lógica atual de regex no change, podemos deixar como está ou limpar.
        // Vamos manter o valor atual para permitir edição do que já existe.
    };

    return (
        <div>
            <label htmlFor={name} className={labelClassName}>
                {label}
                {required && <span className="text-red-500">*</span>}
            </label>
            <div className="relative">
                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-white">R$</span>
                <input
                    id={name}
                    name={name}
                    type="text"
                    value={displayValue}
                    onChange={handleChange}
                    onBlur={handleBlur}
                    onFocus={handleFocus}
                    required={required}
                    className={`${className} pl-12`}
                    placeholder="0,00"
                />
            </div>
        </div>
    );
};

export default CurrencyInput;
