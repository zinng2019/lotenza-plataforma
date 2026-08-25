
import { Lote } from '../types';

// Define types for analysis results
export type ViabilidadeEngenharia = 'Estratégico' | 'Intermediário' | 'Baixa Viabilidade';

export interface AnalysisResult {
    score: number;
    viabilidade: ViabilidadeEngenharia;
    pontosFortes: string[];
    pontosFracos: string[];
}

export const analyzeEngineering = (lote: Lote): AnalysisResult => {
    const score = calculateEngineeringScore(lote);
    let viabilidade: ViabilidadeEngenharia = 'Baixa Viabilidade';

    if (score >= 80) viabilidade = 'Estratégico';
    else if (score >= 60) viabilidade = 'Intermediário';
    else viabilidade = 'Baixa Viabilidade';

    const pontosFortes: string[] = [];
    const pontosFracos: string[] = [];

    // Topografia
    if (lote.levantamentoTopografico) pontosFortes.push('Levantamento topográfico disponível');
    else pontosFracos.push('Ausência de levantamento topográfico');
    if (lote.topografia === 'Plano') pontosFortes.push('Topografia plana — menor custo de terraplanagem');
    else if (lote.topografia === 'Aclive' || lote.topografia === 'Declive') pontosFracos.push('Topografia inclinada exige movimentação de terra');

    // Geotecnia
    if (lote.analiseSolo && lote.capacidadeSuporte) pontosFortes.push('Solo com capacidade de suporte confirmada');
    else if (!lote.analiseSolo) pontosFracos.push('Sondagem de solo não realizada — risco geotécnico');
    if (lote.drenagemAdequada) pontosFortes.push('Drenagem natural adequada');
    else pontosFracos.push('Drenagem deficiente ou não verificada');
    if (lote.recomendacaoFundacao && lote.recomendacaoFundacao !== 'A definir') pontosFortes.push(`Fundação definida: ${lote.recomendacaoFundacao}`);

    // Potencial Construtivo
    if (lote.coeficienteAproveitamento) {
        const areaMax = (lote.metragem || 0) * lote.coeficienteAproveitamento;
        pontosFortes.push(`CA ${lote.coeficienteAproveitamento} — área máxima construída: ${areaMax.toLocaleString('pt-BR', { maximumFractionDigits: 0 })} m²`);
    } else {
        pontosFracos.push('Coeficiente de aproveitamento não informado');
    }

    // Infraestrutura
    if (lote.acessoAgua && lote.acessoEsgoto && lote.acessoEnergia) pontosFortes.push('Infraestrutura básica completa (água, esgoto e energia)');
    else {
        const faltantes: string[] = [];
        if (!lote.acessoAgua) faltantes.push('água');
        if (!lote.acessoEsgoto) faltantes.push('esgoto');
        if (!lote.acessoEnergia) faltantes.push('energia');
        if (faltantes.length > 0) pontosFracos.push(`Infraestrutura incompleta: falta ${faltantes.join(', ')}`);
    }
    if (lote.statusInfraestrutura === 'Pronta') pontosFortes.push('Obras de infraestrutura concluídas');
    else if (lote.statusInfraestrutura === 'Não iniciada') pontosFracos.push('Obras de infraestrutura não iniciadas');

    // Documentos
    const totalDocs = (lote.docEngenharia?.length || 0) + (lote.docTopografia?.length || 0);
    if (totalDocs >= 3) pontosFortes.push(`${totalDocs} documentos técnicos anexados`);
    else if (totalDocs === 0) pontosFracos.push('Nenhum documento técnico anexado');

    return { score, viabilidade, pontosFortes, pontosFracos };
};

export const calculateEngineeringScore = (lote: Lote): number => {
    let scoreTopografia = 0;
    let scoreSolo = 0;
    let scoreInfraestrutura = 0;
    let scorePotencial = 0;
    let scoreDocs = 0;

    // 1. Topografia e Dados Físicos (20 pts)
    if (lote.levantamentoTopografico) scoreTopografia += 8;
    if (lote.curvasNivel) scoreTopografia += 4;
    if (lote.mapaContorno) scoreTopografia += 4;
    if (lote.topografia || lote.declividade !== undefined) scoreTopografia += 4;

    // 2. Solo e Geotecnia (25 pts)
    if (lote.analiseSolo) scoreSolo += 10;
    if (lote.capacidadeSuporte) scoreSolo += 5;
    if (lote.drenagemAdequada) scoreSolo += 5;
    if (lote.nivelAgua !== undefined && lote.nivelAgua !== null) scoreSolo += 3;
    if (lote.recomendacaoFundacao && lote.recomendacaoFundacao !== 'A definir') scoreSolo += 2;

    // 3. Infraestrutura (25 pts)
    if (lote.acessoAgua) scoreInfraestrutura += 7;
    if (lote.acessoEsgoto) scoreInfraestrutura += 7;
    if (lote.acessoEnergia) scoreInfraestrutura += 6;
    if (lote.statusInfraestrutura === 'Pronta') scoreInfraestrutura += 5;
    else if (lote.statusInfraestrutura === 'Em andamento') scoreInfraestrutura += 2;

    // 4. Potencial Construtivo (20 pts)
    if (lote.coeficienteAproveitamento) scorePotencial += 8;
    if (lote.recuoFrente !== undefined && lote.recuoFrente !== null) scorePotencial += 3;
    if (lote.taxaOcupacao || lote.taxaOcupacaoMaxima) scorePotencial += 4;
    if (lote.limitePavimentos) scorePotencial += 3;
    if (lote.areaPermeavelMinima !== undefined && lote.areaPermeavelMinima !== null) scorePotencial += 2;

    // 5. Documentação Técnica (10 pts)
    const totalDocs = (lote.docEngenharia?.length || 0) + (lote.docTopografia?.length || 0);
    if (totalDocs >= 1) scoreDocs += 5;
    if (totalDocs >= 3) scoreDocs += 3;
    if (totalDocs >= 5) scoreDocs += 2;

    return Math.min(100, scoreTopografia + scoreSolo + scoreInfraestrutura + scorePotencial + scoreDocs);
};

// --- Legal Analysis ---

export type ViabilidadeJuridica = 'Juridicamente Seguro' | 'Risco Moderado' | 'Alto Risco';

export interface LegalAnalysisResult {
    score: number;
    viabilidade: ViabilidadeJuridica;
    pontosFortes: string[];
    pontosFracos: string[];
}

export const analyzeLegal = (lote: Lote): LegalAnalysisResult => {
    const score = calculateLegalScore(lote);
    let viabilidade: ViabilidadeJuridica = 'Alto Risco';

    // Passo 3: Classificação Jurídica
    if (score >= 80) viabilidade = 'Juridicamente Seguro';
    else if (score >= 60) viabilidade = 'Risco Moderado';
    else viabilidade = 'Alto Risco';

    // Passo 2: Identificação de Pontos Fortes e Fracos
    const pontosFortes: string[] = [];
    const pontosFracos: string[] = [];

    // Documentação Titularidade
    if (lote.matriculaIndividual) pontosFortes.push('Possui matrícula individualizada');
    else pontosFracos.push('Não possui matrícula individualizada');

    if (lote.tipoDocumento === 'Matrícula') pontosFortes.push('Documentação principal é Matrícula');
    else pontosFracos.push(`Tipo de documento: ${lote.tipoDocumento} (Menor segurança que Matrícula)`);

    // Cadeia Dominial
    if (lote.cadeiaDominialRegular) pontosFortes.push('Cadeia dominial regular');
    else pontosFracos.push('Irregularidade ou incerteza na cadeia dominial');

    // Mídia/Evidência
    if (lote.urlImagemMatricula) pontosFortes.push('Cópia da matrícula disponível para conferência');
    else pontosFracos.push('Cópia da matrícula não anexada');

    // Riscos e Gravames
    if (!lote.onusOuGravames) pontosFortes.push('Ausência de ônus ou gravames informados');
    else pontosFracos.push('Lote possui ônus ou gravames registrados');

    if (!lote.existePenhoraOuRestricaoJudicial) pontosFortes.push('Ausência de penhoras ou restrições judiciais');
    else pontosFracos.push('Existem penhoras ou restrições judiciais');

    return {
        score,
        viabilidade,
        pontosFortes,
        pontosFracos
    };
};

export const calculateLegalScore = (lote: Lote): number => {
    let score = 0;

    // 1. Documentação Básica (30 pts)
    if (lote.matriculaIndividual) score += 20;
    if (lote.tipoDocumento === 'Matrícula') score += 10;

    // 2. Segurança Jurídica (40 pts)
    if (lote.cadeiaDominialRegular) score += 30;
    if (lote.urlImagemMatricula) score += 10;

    // 3. Riscos (30 pts)
    if (!lote.onusOuGravames) score += 15;
    if (!lote.existePenhoraOuRestricaoJudicial) score += 15;

    return Math.min(100, score);
};
// --- Architecture Analysis ---

export type ViabilidadeArquitetonica = 'Estratégico' | 'Moderada' | 'Baixa Viabilidade';

export interface ArchitectureAnalysisResult {
    score: number;
    viabilidade: ViabilidadeArquitetonica;
    pontosFortes: string[];
    pontosFracos: string[];
}

export const analyzeArchitecture = (lote: Lote): ArchitectureAnalysisResult => {
    const score = calculateArchitectureScore(lote);
    let viabilidade: ViabilidadeArquitetonica = 'Baixa Viabilidade';

    if (score >= 80) viabilidade = 'Estratégico';
    else if (score >= 60) viabilidade = 'Moderada';
    else viabilidade = 'Baixa Viabilidade';

    const pontosFortes: string[] = [];
    const pontosFracos: string[] = [];

    // Implantação
    if (lote.estudoImplantacao) pontosFortes.push('Estudo de implantação realizado');
    else pontosFracos.push('Estudo de implantação pendente');
    if (lote.orientacaoCardinalLote) pontosFortes.push(`Orientação cardinal definida: ${lote.orientacaoCardinalLote}`);
    else pontosFracos.push('Orientação cardinal do lote não mapeada');
    if (lote.aproveitamentoTopografia) pontosFortes.push('Aproveitamento eficiente da topografia');
    else pontosFracos.push('Aproveitamento da topografia não avaliado');
    if (lote.topografia === 'Plano') pontosFortes.push('Topografia plana — menor custo de implantação');
    else if (lote.topografia === 'Aclive') pontosFortes.push('Aclive com potencial para projetos escalonados');
    else if (lote.topografia === 'Declive') pontosFortes.push('Declive favorece vista panorâmica');

    // Conforto
    if (lote.orientacaoSolar && lote.ventilacaoCruzada) pontosFortes.push('Conforto bioclimático bem resolvido');
    else pontosFracos.push('Estratégias passivas de conforto incompletas');

    // Programa
    if (lote.programaDefinido) pontosFortes.push('Programa de necessidades definido');
    else pontosFracos.push('Programa de necessidades não definido');
    if (lote.tipologiaProjeto) pontosFortes.push(`Tipologia definida: ${lote.tipologiaProjeto}`);

    // Sustentabilidade
    const sustCount = [lote.energiaSolar, lote.captacaoChuva, lote.reusoAguas, lote.materiaisSustentaveis, lote.sistemaSustentavel].filter(Boolean).length;
    if (sustCount >= 3) pontosFortes.push(`${sustCount} práticas sustentáveis previstas`);
    else if (sustCount === 0) pontosFracos.push('Nenhuma prática sustentável prevista');
    if (lote.certificacaoSustentabilidade) pontosFortes.push(`Certificação pretendida: ${lote.certificacaoSustentabilidade}`);

    // Documentos
    const totalDocs = lote.docArquitetura?.length || 0;
    if (totalDocs >= 3) pontosFortes.push(`${totalDocs} projetos/documentos arquitetônicos anexados`);
    else if (totalDocs === 0) pontosFracos.push('Nenhum projeto ou desenho técnico anexado');

    return { score, viabilidade, pontosFortes, pontosFracos };
};

export const calculateArchitectureScore = (lote: Lote): number => {
    let sImpl = 0, sConforto = 0, sPrograma = 0, sSust = 0, sEstetica = 0, sDocs = 0;

    // 1. Implantação (25 pts)
    if (lote.estudoImplantacao) sImpl += 8;
    if (lote.orientacaoCardinalLote) sImpl += 5;
    if (lote.aproveitamentoTopografia) sImpl += 5;
    if (lote.posicionamentoOtimizado) sImpl += 4;
    if (lote.respeitoAfastamentos) sImpl += 3;

    // 2. Conforto Ambiental (20 pts)
    if (lote.orientacaoSolar) sConforto += 5;
    if (lote.ventilacaoCruzada) sConforto += 5;
    if (lote.controleInsolacao) sConforto += 4;
    if (lote.iluminacaoNatural) sConforto += 3;
    if (lote.confortoTermico) sConforto += 3;

    // 3. Programa e Funcionalidade (15 pts)
    if (lote.programaDefinido) sPrograma += 5;
    if (lote.setorizacaoAdequada) sPrograma += 4;
    if (lote.fluxosBemResolvidos) sPrograma += 3;
    if (lote.flexibilidadeEspacos) sPrograma += 2;
    if (lote.adaptacaoFutura) sPrograma += 1;

    // 4. Sustentabilidade (15 pts)
    if (lote.materiaisSustentaveis) sSust += 3;
    if (lote.sistemaSustentavel) sSust += 3;
    if (lote.energiaSolar) sSust += 3;
    if (lote.captacaoChuva) sSust += 3;
    if (lote.reusoAguas) sSust += 3;

    // 5. Estética e Identidade (10 pts)
    if (lote.identidadeClara) sEstetica += 3;
    if (lote.diferencialCompetitivo) sEstetica += 3;
    if (lote.adequacaoPublico) sEstetica += 2;
    if (lote.valorPercebido === 'Alto') sEstetica += 2;

    // 6. Documentos de Projeto (15 pts)
    const totalDocs = lote.docArquitetura?.length || 0;
    if (totalDocs >= 1) sDocs += 5;
    if (totalDocs >= 3) sDocs += 5;
    if (totalDocs >= 5) sDocs += 5;

    return Math.min(100, sImpl + sConforto + sPrograma + sSust + sEstetica + sDocs);
};

// --- Market Analysis ---

export type AtratividadeMercado = 'Estratégico' | 'Moderada' | 'Baixa';

export interface MarketAnalysisResult {
    score: number;
    atratividade: AtratividadeMercado;
    pontosFortes: string[];
    pontosFracos: string[];
}

export const analyzeMarket = (lote: Lote): MarketAnalysisResult => {
    const score = calculateMarketScore(lote);
    let atratividade: AtratividadeMercado = 'Baixa';

    if (score >= 80) atratividade = 'Estratégico';
    else if (score >= 60) atratividade = 'Moderada';
    else atratividade = 'Baixa';

    const pontosFortes: string[] = [];
    const pontosFracos: string[] = [];

    // Localização
    if (lote.localizacaoEstrategica === 'Alta') pontosFortes.push('Localização estratégica de alta atratividade');
    else if (lote.localizacaoEstrategica === 'Baixa') pontosFracos.push('Localização com baixa visibilidade ou acesso difícil');
    if (lote.crescimentoRegional) pontosFortes.push('Crescimento urbano/regional confirmado');
    if (lote.acessibilidadeGeral === 'Boa') pontosFortes.push('Boa acessibilidade viária');
    else if (lote.acessibilidadeGeral === 'Ruim') pontosFracos.push('Acessibilidade ruim compromete a atratividade');

    // Demanda
    if (lote.demandaImobiliaria === 'Alta') pontosFortes.push('Alta demanda imobiliária ativa na região');
    else if (lote.demandaImobiliaria === 'Baixa') pontosFracos.push('Baixa demanda imobiliária na região');
    if (lote.velocidadeAbsorcao === 'Rápida') pontosFortes.push('Alta liquidez — absorção rápida');
    else if (lote.velocidadeAbsorcao === 'Lenta') pontosFracos.push('Absorção lenta — risco de encalhe');
    if (lote.demandaRevenda === 'Alta') pontosFortes.push('Alto potencial de valorização e revenda');

    // Precificação
    if (lote.valorM2Mercado && lote.valorM2Sugerido) {
        const diff = ((lote.valorM2Sugerido - lote.valorM2Mercado) / lote.valorM2Mercado) * 100;
        if (diff <= 0) pontosFortes.push(`Preço sugerido abaixo do mercado (${Math.abs(diff).toFixed(1)}% desconto)`);
        else if (diff > 15) pontosFracos.push(`Preço sugerido acima do mercado em ${diff.toFixed(1)}% — risco de rejeição`);
    }
    if (lote.margemLucroEsperada && lote.margemLucroEsperada >= 20) pontosFortes.push(`Margem de lucro atraente: ${lote.margemLucroEsperada}%`);
    if (lote.valorizacaoAnualEstimada && lote.valorizacaoAnualEstimada >= 10) pontosFortes.push(`Valorização anual estimada: ${lote.valorizacaoAnualEstimada}%`);

    // Riscos
    if (lote.riscoLiquidez === 'Alto') pontosFracos.push('Alto risco de liquidez');
    if (lote.riscoConcorrencia === 'Alto') pontosFracos.push('Alta concorrência na região');
    if (!lote.infraestruturaConsolidada) pontosFracos.push('Infraestrutura ainda não consolidada');

    // Docs
    const totalDocs = lote.docMercadologica?.length || 0;
    if (totalDocs >= 2) pontosFortes.push(`${totalDocs} relatórios/documentos de mercado anexados`);
    else if (totalDocs === 0) pontosFracos.push('Nenhum estudo ou relatório de mercado anexado');

    return { score, atratividade, pontosFortes, pontosFracos };
};

export const calculateMarketScore = (lote: Lote): number => {
    let sLoc = 0, sDemanda = 0, sSocio = 0, sPreco = 0, sRisco = 0, sDocs = 0;

    // 1. Localização e Acesso (20 pts)
    if (lote.localizacaoEstrategica === 'Alta') sLoc += 8;
    else if (lote.localizacaoEstrategica === 'Média') sLoc += 5;
    if (lote.acessibilidadeGeral === 'Boa') sLoc += 5;
    else if (lote.acessibilidadeGeral === 'Regular') sLoc += 3;
    if (lote.crescimentoRegional) sLoc += 4;
    if (lote.viasDuplicadas) sLoc += 3;

    // 2. Demanda e Absorção (20 pts)
    if (lote.demandaImobiliaria === 'Alta') sDemanda += 7;
    else if (lote.demandaImobiliaria === 'Média') sDemanda += 4;
    if (lote.velocidadeAbsorcao === 'Rápida') sDemanda += 6;
    else if (lote.velocidadeAbsorcao === 'Média') sDemanda += 3;
    if (lote.demandaRevenda === 'Alta') sDemanda += 4;
    else if (lote.demandaRevenda === 'Média') sDemanda += 2;
    if (lote.demandaLocacao === 'Alta') sDemanda += 3;

    // 3. Socioeconômico (20 pts)
    if (lote.crescimentoPopulacional === 'Crescente') sSocio += 5;
    else if (lote.crescimentoPopulacional === 'Estável') sSocio += 3;
    if (lote.diversificacaoEconomica === 'Alta') sSocio += 5;
    else if (lote.diversificacaoEconomica === 'Média') sSocio += 3;
    if (lote.poderCompra === 'Alto') sSocio += 4;
    else if (lote.poderCompra === 'Médio') sSocio += 2;
    if (lote.riscoInadimplencia === 'Baixo') sSocio += 4;
    else if (lote.riscoInadimplencia === 'Médio') sSocio += 2;
    if (lote.carenciaHabitacional) sSocio += 2;

    // 4. Precificação e VGV (20 pts) — baseado em dados reais
    if (lote.valorM2Mercado) sPreco += 5;
    if (lote.valorM2Sugerido) sPreco += 5;
    if (lote.margemLucroEsperada) sPreco += 4;
    if (lote.vgvEstimado) sPreco += 3;
    if (lote.prazoRetornoMeses) sPreco += 3;

    // 5. Riscos (10 pts) — lendo do lote real
    if (lote.riscoLiquidez === 'Baixo') sRisco += 3;
    else if (lote.riscoLiquidez === 'Médio') sRisco += 1;
    if (lote.riscoConcorrencia === 'Baixo') sRisco += 3;
    else if (lote.riscoConcorrencia === 'Médio') sRisco += 1;
    if (lote.sensibilidadePreco === 'Baixa') sRisco += 2;
    else if (lote.sensibilidadePreco === 'Média') sRisco += 1;
    if (lote.riscoInadimplencia === 'Baixo') sRisco += 2;

    // 6. Documentação (10 pts)
    const totalDocs = lote.docMercadologica?.length || 0;
    if (totalDocs >= 1) sDocs += 5;
    if (totalDocs >= 3) sDocs += 3;
    if ((lote.empreendimentosComparaveis?.length || 0) >= 1) sDocs += 2;

    return Math.min(100, sLoc + sDemanda + sSocio + sPreco + sRisco + sDocs);
};
