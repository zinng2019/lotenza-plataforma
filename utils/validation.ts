import { Lote } from '../types';

/**
 * Verifica se um lote está completo com todos os campos obrigatórios preenchidos
 * nas áreas de Jurídico, Documentação, Engenharia e Mercado.
 * 
 * @param lote - O lote a ser validado
 * @returns true se o lote está completo, false caso contrário
 */
export function isLoteCompleto(lote: Partial<Lote>): boolean {
    // Validar Jurídico
    const juridicoCompleto =
        lote.cadeiaDominialRegular !== undefined &&
        lote.existePenhoraOuRestricaoJudicial !== undefined &&
        lote.onusOuGravames !== undefined;

    // Validar Documentação
    const documentacaoCompleta =
        lote.matriculaIndividual !== undefined &&
        lote.tipoDocumento !== undefined &&
        // Se tem matrícula individual, o número deve estar preenchido
        (lote.matriculaIndividual ? !!lote.numeroMatricula?.trim() : true);

    // Validar Engenharia
    const engenhariaCompleta =
        lote.statusInfraestrutura !== undefined &&
        lote.topografia !== undefined &&
        lote.curvasNivel !== undefined &&
        lote.analiseSolo !== undefined &&
        lote.acessoAgua !== undefined &&
        lote.acessoEsgoto !== undefined &&
        lote.acessoEnergia !== undefined;

    // Validar Mercado
    const mercadoCompleto =
        !!lote.localizacaoEstrategica?.trim() &&
        !!lote.acessibilidadeGeral?.trim() &&
        !!lote.demandaImobiliaria?.trim() &&
        lote.infraestruturaConsolidada !== undefined;

    return juridicoCompleto && documentacaoCompleta && engenhariaCompleta && mercadoCompleto;
}

/**
 * Retorna um objeto com o status de completude de cada área
 * 
 * @param lote - O lote a ser validado
 * @returns Objeto com status de cada área
 */
export function getLoteCompletudeStatus(lote: Partial<Lote>) {
    return {
        juridico:
            lote.cadeiaDominialRegular !== undefined &&
            lote.existePenhoraOuRestricaoJudicial !== undefined &&
            lote.onusOuGravames !== undefined,

        documentacao:
            lote.matriculaIndividual !== undefined &&
            lote.tipoDocumento !== undefined &&
            (lote.matriculaIndividual ? !!lote.numeroMatricula?.trim() : true),

        engenharia:
            lote.statusInfraestrutura !== undefined &&
            lote.topografia !== undefined &&
            lote.curvasNivel !== undefined &&
            lote.analiseSolo !== undefined &&
            lote.acessoAgua !== undefined &&
            lote.acessoEsgoto !== undefined &&
            lote.acessoEnergia !== undefined,

        mercado:
            !!lote.localizacaoEstrategica?.trim() &&
            !!lote.acessibilidadeGeral?.trim() &&
            !!lote.demandaImobiliaria?.trim() &&
            lote.infraestruturaConsolidada !== undefined,
    };
}
