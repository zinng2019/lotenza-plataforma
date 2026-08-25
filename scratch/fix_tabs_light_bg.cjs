const fs = require('fs');

const files = [
  '/Users/teka/Downloads/analise/components/LotList.tsx',
  '/Users/teka/Downloads/analise/components/TerrenoList.tsx',
  '/Users/teka/Downloads/analise/components/CorretorList.tsx',
  '/Users/teka/Downloads/analise/components/EmpreendimentoList.tsx',
  '/Users/teka/Downloads/analise/components/IncorporadoraList.tsx'
];

for (const file of files) {
  if (!fs.existsSync(file)) continue;
  let content = fs.readFileSync(file, 'utf8');

  // Fix the border bottom for the tabs container
  content = content.replace(/borderBottom:\s*'1px solid rgba\(255,255,255,0\.08\)'/g, "borderBottom: '1px solid #e2e8f0'");
  
  // Fix the inactive tab color (was #ffffff, now #64748b)
  content = content.replace(/color:\s*active\s*\?\s*'#59dda9'\s*:\s*'#ffffff'/g, "color: active ? '#059669' : '#64748b'");
  
  // In CorretorList, the tabs logic might be different if it's there
  content = content.replace(/color:\s*active\s*\?\s*'#59dda9'\s*:\s*'#6b7c74'/g, "color: active ? '#059669' : '#64748b'");

  // Fix the border bottom for active tab
  content = content.replace(/borderBottom:\s*active\s*\?\s*'2px solid #59dda9'/g, "borderBottom: active ? '2px solid #059669'");

  fs.writeFileSync(file, content, 'utf8');
}
console.log('Fixed tabs styling for light background');
