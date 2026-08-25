import React, { memo } from 'react';

interface FormInputProps {
    label: string;
    name: string;
    type?: string;
    value: string | number | boolean;
    onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => void;
    required?: boolean;
    options?: string[];
    readOnly?: boolean;
    fieldClasses: string;
    labelClasses: string;
}

const FormInput: React.FC<FormInputProps> = memo(({
    label,
    name,
    type = 'text',
    value,
    onChange,
    required = false,
    options,
    readOnly = false,
    fieldClasses,
    labelClasses
}) => {
    if (readOnly) {
        let displayValue = value;
        if (type === 'checkbox') displayValue = value ? 'Sim' : 'Não';
        if (type === 'number' && (name.includes('valor') || name.includes('Valor'))) {
            displayValue = value ? new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(value as number) : 'R$ 0,00';
        }

        return (
            <div>
                <label className="block text-sm font-medium text-white">{label}</label>
                <div className="mt-1 text-base text-white break-words border-b border-slate-700 pb-1 min-h-[24px]">
                    {displayValue ? String(displayValue) : <span className="text-slate-100 italic">Não informado</span>}
                </div>
            </div>
        );
    }

    return (
        <div>
            <label htmlFor={name} className={labelClasses}>
                {label}
                {required && <span className="text-red-500">*</span>}
            </label>
            {type === 'select' && options ? (
                <select
                    id={name}
                    name={name}
                    value={value as string}
                    onChange={onChange}
                    required={required}
                    className={fieldClasses}
                >
                    {(options || []).map((opt: string) => <option key={opt} value={opt}>{opt}</option>)}
                </select>
            ) : type === 'textarea' ? (
                <textarea
                    id={name}
                    name={name}
                    value={value as string || ''}
                    onChange={onChange}
                    required={required}
                    rows={3}
                    className={fieldClasses}
                />
            ) : type === 'checkbox' ? (
                <div className="flex items-center gap-2 mt-2">
                    <input
                        id={name}
                        name={name}
                        type="checkbox"
                        checked={value as boolean}
                        onChange={onChange}
                        className="h-5 w-5 text-emerald-600 bg-slate-700 border-slate-600 rounded focus:ring-emerald-500"
                    />
                    <span className="text-slate-200 text-sm">Sim</span>
                </div>
            ) : (
                <input
                    id={name}
                    name={name}
                    type={type}
                    value={value as string | number}
                    onChange={onChange}
                    required={required}
                    className={fieldClasses}
                />
            )}
        </div>
    );
});

FormInput.displayName = 'FormInput';

export default FormInput;
