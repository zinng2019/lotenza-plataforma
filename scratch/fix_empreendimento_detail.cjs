const fs = require('fs');
const path = '/Users/teka/Downloads/analise/components/EmpreendimentoDetail.tsx';
let content = fs.readFileSync(path, 'utf8');

// Fix broken classes
content = content.replace(/rounded-xl-2xl/g, 'rounded-2xl');
content = content.replace(/rounded-xl-full/g, 'rounded-full');
content = content.replace(/rounded-xl-lg/g, 'rounded-xl');
content = content.replace(/rounded-xl-t-lg/g, 'rounded-t-xl');
content = content.replace(/rounded-xl-b-lg/g, 'rounded-b-xl');
content = content.replace(/rounded-xl-tr-lg/g, 'rounded-tr-xl');

// Some other text color fixes
content = content.replace(/text-gray-500/g, 'text-[#6b7c74]');
content = content.replace(/text-slate-800/g, 'text-[#ffffff]');
content = content.replace(/bg-white/g, 'bg-[#151720]');

fs.writeFileSync(path, content, 'utf8');
console.log('Fixed classes');
