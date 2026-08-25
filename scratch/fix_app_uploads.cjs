const fs = require('fs');
const path = '/Users/teka/Downloads/analise/App.tsx';
let content = fs.readFileSync(path, 'utf8');

// 1. Add logoEmpreendimento to singleFileFields
if (!content.includes("{ key: 'logoEmpreendimento', path: 'empreendimentos/logos' }")) {
  content = content.replace(
    /const singleFileFields = \[\n/,
    "const singleFileFields = [\n        { key: 'logoEmpreendimento', path: 'empreendimentos/logos' },\n"
  );
}

// 2. Handle maps array (which contains {title, image} objects)
const mapsHandlerCode = `
      if (loteToUpload.maps && loteToUpload.maps.length > 0) {
        const processedMaps = [];
        for (const mapObj of loteToUpload.maps) {
          if (mapObj.image instanceof File) {
            const url = await uploadFile(mapObj.image, \`empreendimentos/mapas/\${Date.now()}_\${mapObj.image.name.replace(/[^a-zA-Z0-9.-]/g, '_')}\`);
            processedMaps.push({ title: mapObj.title, image: url });
          } else {
            processedMaps.push(mapObj);
          }
        }
        loteToUpload.maps = processedMaps;
      }
`;

if (!content.includes("if (loteToUpload.maps && loteToUpload.maps.length > 0)")) {
  content = content.replace(
    /\/\/ Handle array of files/,
    "// Handle array of files" + mapsHandlerCode
  );
}

// 3. Ensure videos array processes File objects directly if passed in videos
const videosHandlerCode = `
      if (loteToUpload.videos && loteToUpload.videos.length > 0) {
        const processedVideos = [];
        for (const vid of loteToUpload.videos) {
          if (vid instanceof File) {
            const url = await uploadFile(vid, \`lotes/videos/\${Date.now()}_\${vid.name.replace(/[^a-zA-Z0-9.-]/g, '_')}\`);
            processedVideos.push(url);
          } else if (typeof vid === 'string') {
            processedVideos.push(vid);
          }
        }
        loteToUpload.videos = processedVideos;
      }
`;

if (!content.includes("if (loteToUpload.videos && loteToUpload.videos.length > 0)")) {
    content = content.replace(
      /if \(loteToUpload\.videoFiles && loteToUpload\.videoFiles\.length > 0\) \{/,
      videosHandlerCode + "\n      if (loteToUpload.videoFiles && loteToUpload.videoFiles.length > 0) {"
    );
}

fs.writeFileSync(path, content, 'utf8');
console.log('Fixed App.tsx upload handling');
