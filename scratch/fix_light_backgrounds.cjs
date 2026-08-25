const fs = require('fs');

const files = [
  '/Users/teka/Downloads/analise/components/CorretorList.tsx',
  '/Users/teka/Downloads/analise/components/TerrenoList.tsx',
  '/Users/teka/Downloads/analise/components/IncorporadoraList.tsx',
  '/Users/teka/Downloads/analise/components/EmpreendimentoList.tsx',
  '/Users/teka/Downloads/analise/components/LotList.tsx'
];

for (const file of files) {
  if (!fs.existsSync(file)) continue;
  let content = fs.readFileSync(file, 'utf8');

  // Remove the dark background from the main wrapper
  content = content.replace(/background:\s*'#0f1117'/g, "background: 'transparent'");
  
  // Also in TerrenoList and LotList there is an inner sticky header with dark background
  content = content.replace(/background:\s*'#0f1117',\s*marginLeft:\s*'-24px'/g, "background: 'transparent', marginLeft: '-24px'");

  // Fix the main page titles (which are usually text-white or color: '#e1e1ef')
  // CorretorList
  content = content.replace(/className="text-2xl font-bold flex items-center gap-2 text-white"/g, 'className="text-2xl font-bold flex items-center gap-2 text-slate-800"');
  
  // EmpreendimentoList & IncorporadoraList & TerrenoList
  content = content.replace(/className="text-2xl font-extrabold flex items-center gap-2 text-\[\#e1e1ef\]"/g, 'className="text-2xl font-extrabold flex items-center gap-2 text-slate-800"');
  
  // Subtitles
  // We recently changed subtitles color to #ffffff globally in Empreendimentos and Incorporadoras, but we only want to revert the main subtitle.
  // The main subtitle has: style={{ fontSize: '12px', color: '#ffffff', margin: '3px 0 0 0' }}
  content = content.replace(/style=\{\{ fontSize: '12px', color: '#ffffff', margin: '3px 0 0 0' \}\}/g, "style={{ fontSize: '12px', color: '#64748b', margin: '3px 0 0 0' }}");

  fs.writeFileSync(file, content, 'utf8');
}
console.log('Fixed page backgrounds and headers');
