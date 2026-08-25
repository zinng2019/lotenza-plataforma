const fs = require('fs');
const path = '/Users/teka/Downloads/analise/components/EmpreendimentoDetail.tsx';
let content = fs.readFileSync(path, 'utf8');

// 1. Update State Types
content = content.replace(
  /const \[logo, setLogo\] = useState<string \| null>\(null\);/,
  "const [logo, setLogo] = useState<File | string | null>(null);"
);
content = content.replace(
  /const \[gallery, setGallery\] = useState<string\[\]>\(\[\]\);/,
  "const [gallery, setGallery] = useState<(File | string)[]>([]);"
);
content = content.replace(
  /const \[videos, setVideos\] = useState<string\[\]>\(\[\]\);/,
  "const [videos, setVideos] = useState<(File | string)[]>([]);"
);
content = content.replace(
  /const \[maps, setMaps\] = useState<Array<{ title: string; image: string }>>\(\[\]\);/,
  "const [maps, setMaps] = useState<Array<{ title: string; image: File | string }>>([]);"
);

// 2. Update Handlers to store Files instead of Object URLs
// handleLogoUpload
content = content.replace(
  /const url = URL\.createObjectURL\(file\);\s+setLogo\(url\);/,
  "setLogo(file);"
);

// handleGalleryAdd
content = content.replace(
  /const url = URL\.createObjectURL\(e\.target\.files\[0\]\);\s+setGallery\(prev => \[\.\.\.prev, url\]\);/,
  "const file = e.target.files[0];\n      setGallery(prev => [...prev, file]);"
);

// handleMapUpload
content = content.replace(
  /const url = URL\.createObjectURL\(e\.target\.files\[0\]\);\s+setMaps\(prev => \[\.\.\.prev, { title: newMapTitle, image: url }\]\);/,
  "const file = e.target.files[0];\n      setMaps(prev => [...prev, { title: newMapTitle, image: file }]);"
);

// 3. Update getDisplayLogo to use safeCreateObjectURL
content = content.replace(
  /const getDisplayLogo = \(\) => logo;/,
  "const getDisplayLogo = () => safeCreateObjectURL(logo);"
);

fs.writeFileSync(path, content, 'utf8');
console.log('Fixed EmpreendimentoDetail file uploads');
