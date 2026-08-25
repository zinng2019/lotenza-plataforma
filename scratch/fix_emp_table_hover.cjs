const fs = require('fs');
const path = '/Users/teka/Downloads/analise/components/EmpreendimentoDetail.tsx';
let content = fs.readFileSync(path, 'utf8');

// Change hover background to slate-100 (explicitly white/light hover)
content = content.replace(/className="hover:bg-\[\#1a1d27\]\/20 transition-colors group"/g, 'className="hover:bg-slate-100 transition-colors group"');

// Lote number: Add group-hover:text-slate-900
content = content.replace(
  /<td className="px-4 py-3 font-medium text-\[\#ffffff\]">/g, 
  '<td className="px-4 py-3 font-medium text-[#ffffff] group-hover:text-slate-900 transition-colors">'
);

// Lote number link: Add group-hover:text-slate-900, but keep hover:text-emerald-400 for direct hover
content = content.replace(
  /className="hover:underline hover:text-emerald-400 text-left font-medium"/g, 
  'className="hover:underline hover:text-emerald-400 group-hover:text-slate-900 text-left font-medium transition-colors"'
);

// Metragem: Add group-hover:text-slate-900
content = content.replace(
  /<td className="py-3 text-\[\#ffffff\]">/g, 
  '<td className="py-3 text-[#ffffff] group-hover:text-slate-900 transition-colors">'
);

// Valor/m²: Add group-hover:text-slate-900
content = content.replace(
  /<td className="py-3 text-\[\#ffffff\] text-xs text-center">/g, 
  '<td className="py-3 text-[#ffffff] group-hover:text-slate-900 text-xs text-center transition-colors">'
);

fs.writeFileSync(path, content, 'utf8');
console.log('Fixed table row hover and text colors');
