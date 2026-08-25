import { Lote } from '../types';
// This assumes jsPDF and jsPDF-AutoTable are loaded from a CDN in index.html
declare const jspdf: any;

const headers = [
  { label: 'Empreendimento', key: 'nomeEmpreendimento' },
  { label: 'Cidade', key: 'cidade' },
  { label: 'Estado', key: 'estado' },
  { label: 'Valor à Vista (R$)', key: 'valorAVista' },
  { label: 'Valor Parcelado (R$)', key: 'valorParcelado' },
  { label: 'Valor da Parcela (R$)', key: 'valorParcela' },
  { label: 'Lote Estratégico', key: 'loteEstrategico' },
  { label: 'Infraestrutura', key: 'statusInfraestrutura' },
  { label: 'Liberação para Construir', key: 'dataLiberacaoConstrucao' },
  { label: 'Documentação', key: 'tipoDocumento' },
  { label: 'Corretor', key: 'nomeCorretor' },
  { label: 'Link Conversa WhatsApp', key: 'linkWhatsappCorretor' },
];

const formatValue = (value: any, key: string): string => {
  if (key === 'valorAVista' || key === 'valorParcelado' || key === 'valorParcela') {
      return value.toLocaleString('pt-BR', { minimumFractionDigits: 2 });
  }
  if (typeof value === 'boolean') {
    return value ? 'Sim' : 'Não';
  }
  if (key === 'dataLiberacaoConstrucao' && value) {
     try {
        const date = new Date(value);
        return new Intl.DateTimeFormat('pt-BR', {timeZone: 'UTC'}).format(date);
    } catch {
        return value;
    }
  }
  return String(value ?? '').replace(/"/g, '""');
};

export const exportToCSV = (data: Lote[], filename: string) => {
  if (!data || data.length === 0) {
    alert('Não há dados para exportar.');
    return;
  }
  
  const csvHeader = headers.map(h => `"${h.label}"`).join(',');
  const csvRows = data.map(row => 
    headers.map(header => `"${formatValue((row as any)[header.key], header.key)}"`).join(',')
  ).join('\n');
  
  const csvString = `${csvHeader}\n${csvRows}`;
  
  const blob = new Blob([`\uFEFF${csvString}`], { type: 'text/csv;charset=utf-8;' });
  const link = document.createElement('a');
  const url = URL.createObjectURL(blob);
  link.setAttribute('href', url);
  link.setAttribute('download', `${filename}.csv`);
  link.style.visibility = 'hidden';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
};


export const exportToPDF = (data: Lote[], filename: string) => {
  if (!data || data.length === 0) {
    alert('Não há dados para exportar.');
    return;
  }
  if (typeof jspdf === 'undefined' || typeof jspdf.jsPDF.autoTable === 'undefined') {
    alert('A biblioteca de exportação PDF não foi carregada. Tente recarregar a página.');
    console.error('jsPDF or jsPDF-AutoTable is not loaded.');
    return;
  }

  const { jsPDF } = jspdf;
  const doc = new jsPDF({ orientation: 'landscape' });

  doc.autoTable({
    head: [headers.map(h => h.label)],
    body: data.map(row => headers.map(h => formatValue((row as any)[h.key], h.key))),
    startY: 20,
    styles: {
        fontSize: 8
    },
    headStyles: {
        fillColor: [22, 160, 133] // A nice teal color
    },
    didDrawPage: (data: any) => {
      // Header
      doc.setFontSize(20);
      doc.setTextColor(40);
      doc.text('Relatório de Lotes Imobiliários', data.settings.margin.left, 15);
    },
  });

  doc.save(`${filename}.pdf`);
};