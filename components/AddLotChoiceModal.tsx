import React from 'react';

interface AddLotChoiceModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSelectManual: () => void;
  onSelectIncorporadora: () => void;
}

const AddLotChoiceModal: React.FC<AddLotChoiceModalProps> = ({ isOpen, onClose, onSelectManual, onSelectIncorporadora }) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-70 z-50 flex justify-center items-center" onClick={onClose}>
      <div className="bg-slate-800 rounded-lg shadow-xl p-8 max-w-lg w-full transform transition-all border border-slate-700" onClick={e => e.stopPropagation()}>
        <h2 className="text-2xl font-bold text-slate-100 mb-4">Como deseja cadastrar o lote?</h2>
        <p className="text-white mb-8">Escolha uma das opções abaixo para iniciar o cadastro.</p>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <button
            onClick={onSelectManual}
            className="p-6 border border-slate-600 rounded-lg hover:bg-slate-700 hover:shadow-md transition-all text-left"
          >
            <h3 className="text-lg font-semibold text-slate-200">Cadastro Manual</h3>
            <p className="text-sm text-white mt-2">Preencha todos os campos do formulário manualmente.</p>
          </button>
          <button
            onClick={onSelectIncorporadora}
            className="p-6 border border-green-500 bg-green-900/20 rounded-lg hover:bg-green-900/40 hover:shadow-md transition-all text-left"
          >
            <h3 className="text-lg font-semibold text-green-300">Encontre a Incorporadora 🔍</h3>
            <p className="text-sm text-green-400 mt-2">Selecione uma incorporadora existente e cadastre apenas os dados específicos do lote.</p>
          </button>
        </div>
      </div>
    </div>
  );
};

export default AddLotChoiceModal;