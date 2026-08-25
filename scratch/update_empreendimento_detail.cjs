const fs = require('fs');
const path = '/Users/teka/Downloads/analise/components/EmpreendimentoDetail.tsx';
let content = fs.readFileSync(path, 'utf8');

// Replace standard slate colors with dark premium colors
content = content.replace(/bg-slate-900\/40/g, 'bg-[#0e1018]');
content = content.replace(/bg-slate-900\/80/g, 'bg-[#0e1018]');
content = content.replace(/bg-slate-900/g, 'bg-[#0e1018]');
content = content.replace(/bg-slate-800\/50/g, 'bg-[#151720]');
content = content.replace(/bg-slate-800/g, 'bg-[#151720]');
content = content.replace(/bg-slate-700\/30/g, 'bg-[#1a1d27]');
content = content.replace(/bg-slate-700\/50/g, 'bg-[#1a1d27]');
content = content.replace(/bg-slate-700/g, 'bg-[#1a1d27]');
content = content.replace(/bg-slate-600/g, 'bg-[#2a3040]');

content = content.replace(/border-slate-700\/50/g, 'border-[rgba(255,255,255,0.05)]');
content = content.replace(/border-slate-700/g, 'border-[rgba(255,255,255,0.05)]');
content = content.replace(/border-slate-600/g, 'border-[rgba(255,255,255,0.1)]');
content = content.replace(/border-slate-500/g, 'border-[rgba(255,255,255,0.15)]');

content = content.replace(/text-slate-200/g, 'text-[#ffffff]');
content = content.replace(/text-slate-100/g, 'text-[#ffffff]');
content = content.replace(/text-slate-300/g, 'text-[#e1e1ef]');
content = content.replace(/text-slate-400/g, 'text-[#6b7c74]');
content = content.replace(/text-slate-500/g, 'text-[#5a6a64]');
content = content.replace(/text-white/g, 'text-[#ffffff]');
content = content.replace(/text-gray-900/g, 'text-[#ffffff]');
content = content.replace(/text-gray-800/g, 'text-[#e1e1ef]');

// Make sure rounded borders are xl or 2xl
content = content.replace(/rounded-lg/g, 'rounded-2xl');
content = content.replace(/rounded/g, 'rounded-xl');
content = content.replace(/rounded-xl-xl/g, 'rounded-xl'); // fix accidental double
content = content.replace(/rounded-2xl-2xl/g, 'rounded-2xl');

fs.writeFileSync(path, content, 'utf8');
console.log('Styles replaced successfully');
