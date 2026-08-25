const fs = require('fs');
const path = '/Users/teka/Downloads/analise/components/EmpreendimentoDetail.tsx';
let content = fs.readFileSync(path, 'utf8');

// Fix the border of the tabs container
content = content.replace(/className="flex border-b border-\[rgba\(255,255,255,0\.05\)\] space-x-4"/g, 'className="flex border-b border-slate-300 space-x-4"');

// Fix inactive tab text color
content = content.replace(/'text-\[\#ffffff\] hover:text-\[\#ffffff\] hover:bg-\[\#151720\]'/g, "'text-slate-600 hover:text-slate-900 hover:bg-slate-200'");

// Note: For Corretores tab, it uses amber.
// 'text-slate-900/60 hover:text-slate-900 hover:bg-amber-300' (This is already dark enough!)

// Also the right sidebar tabs:
content = content.replace(/'text-\[\#ffffff\] hover:bg-\[\#1a1d27\] hover:text-\[\#ffffff\]'/g, "'text-slate-600 hover:bg-slate-200 hover:text-slate-900'");

fs.writeFileSync(path, content, 'utf8');
console.log('Fixed tabs on EmpreendimentoDetail');
