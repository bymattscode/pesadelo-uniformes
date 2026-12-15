import type {
  AvaliacaoNumeroGrade,
  ConflitoMesmaModalidade,
  ConflitoMultiModalidade,
  GradeConfeccao,
  OcupanteModalidade,
  RegistroUniforme,
  ResumoConflitos,
  TamanhoUniforme,
} from "@/types/uniforme";
import { TAMANHOS_UNIFORME } from "@/types/uniforme";

export const TODOS_NUMEROS: readonly string[] = Array.from({ length: 100 }, (_, i) =>
  String(i).padStart(2, "0"),
);

export function formatarNumeroCamisa(valor: string | number): string {
  const trimmed = String(valor).trim();
  if (!/^\d{1,2}$/.test(trimmed)) return "";
  const num = Number.parseInt(trimmed, 10);
  if (Number.isNaN(num) || num < 0 || num > 99) return "";
  return String(num).padStart(2, "0");
}

export function normalizeName(nome: string): string {
  return nome
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim()
    .replace(/\s+/g, " ");
}

/**
 * Avalia o estado de cada numero (00 a 99) na grade tatica para um conjunto de modalidades selecionadas.
 * - LIVRE: disponivel em todas as modalidades selecionadas.
 * - OCUPADO: ocupado na unica modalidade selecionada ou em todas as modalidades selecionadas.
 * - CONFLITO_MULTI: 2+ modalidades selecionadas, livre em ao menos uma e ocupado em ao menos outra.
 */
export function avaliarNumeroNaGrade(
  numero: string,
  modalidadesSelecionadas: string[],
  registros: RegistroUniforme[],
  opcoes?: { ignorarRegistroId?: string; ignorarNomeAtleta?: string },
): AvaliacaoNumeroGrade {
  const num = formatarNumeroCamisa(numero);
  const nomeIgnorado = opcoes?.ignorarNomeAtleta
    ? normalizeName(opcoes.ignorarNomeAtleta)
    : "";

  if (modalidadesSelecionadas.length === 0) {
    return {
      numero: num,
      estado: "LIVRE",
      modalidadesLivres: [],
      modalidadesOcupadas: [],
    };
  }

  const modalidadesLivres: string[] = [];
  const modalidadesOcupadas: OcupanteModalidade[] = [];

  for (const modId of modalidadesSelecionadas) {
    const donos = registros
      .filter((r) => {
        if (opcoes?.ignorarRegistroId && r.id === opcoes.ignorarRegistroId) {
          return false;
        }
        if (nomeIgnorado && normalizeName(r.nomeCompleto) === nomeIgnorado) {
          return false;
        }
        return r.numero === num && r.modalidades.includes(modId);
      })
      .map((r) => ({
        id: r.id,
        nomeCompleto: r.nomeCompleto,
        nomeCamisa: r.nomeCamisa,
      }));

    if (donos.length > 0) {
      modalidadesOcupadas.push({ modalidadeId: modId, donos });
    } else {
      modalidadesLivres.push(modId);
    }
  }

  if (modalidadesOcupadas.length === 0) {
    return {
      numero: num,
      estado: "LIVRE",
      modalidadesLivres,
      modalidadesOcupadas: [],
    };
  }

  if (modalidadesSelecionadas.length >= 2 && modalidadesLivres.length > 0) {
    return {
      numero: num,
      estado: "CONFLITO_MULTI",
      modalidadesLivres,
      modalidadesOcupadas,
    };
  }

  return {
    numero: num,
    estado: "OCUPADO",
    modalidadesLivres,
    modalidadesOcupadas,
  };
}

/**
 * Motor automatico de deteccao de conflitos:
 * 1) Conflito na mesma modalidade: 2+ atletas distintos com o mesmo numero na mesma modalidade.
 * 2) Conflito multi-modalidade: mesmo atleta (cruzado por nome normalizado) em 2+ modalidades
 *    com o mesmo numero, livre para ele em ao menos uma e ocupado por outro atleta em outra.
 */
export function detectarConflitos(registros: RegistroUniforme[]): ResumoConflitos {
  const porModalidadeNumero = new Map<string, RegistroUniforme[]>();

  for (const reg of registros) {
    for (const modId of reg.modalidades) {
      const key = `${modId}::${reg.numero}`;
      const list = porModalidadeNumero.get(key) ?? [];
      list.push(reg);
      porModalidadeNumero.set(key, list);
    }
  }

  const mesmaModalidade: ConflitoMesmaModalidade[] = [];
  for (const [key, lista] of porModalidadeNumero.entries()) {
    // Considera atletas distintos (evita falso conflito se mesmo atleta tiver 2 registros na mesma modalidade)
    const nomesUnicos = new Set(lista.map((r) => normalizeName(r.nomeCompleto)));
    if (lista.length >= 2 && nomesUnicos.size >= 2) {
      const [modalidadeId, numero] = key.split("::");
      mesmaModalidade.push({
        id: `same::${modalidadeId}::${numero}`,
        tipo: "MESMA_MODALIDADE",
        modalidadeId,
        numero,
        registros: lista,
      });
    }
  }

  mesmaModalidade.sort((a, b) =>
    a.modalidadeId === b.modalidadeId
      ? a.numero.localeCompare(b.numero)
      : a.modalidadeId.localeCompare(b.modalidadeId),
  );

  // Agrupa por (nomeNormalizado, numero) para detectar multi-modalidade tanto em um unico registro quanto em registros separados
  const porAtletaNumero = new Map<
    string,
    {
      nomeNormalizado: string;
      nomeAtleta: string;
      numero: string;
      registros: RegistroUniforme[];
      modalidades: Set<string>;
    }
  >();

  for (const reg of registros) {
    const norm = normalizeName(reg.nomeCompleto);
    if (!norm) continue;
    const key = `${norm}::${reg.numero}`;
    const existing = porAtletaNumero.get(key);
    if (existing) {
      existing.registros.push(reg);
      for (const m of reg.modalidades) existing.modalidades.add(m);
    } else {
      porAtletaNumero.set(key, {
        nomeNormalizado: norm,
        nomeAtleta: reg.nomeCompleto,
        numero: reg.numero,
        registros: [reg],
        modalidades: new Set(reg.modalidades),
      });
    }
  }

  const multiModalidade: ConflitoMultiModalidade[] = [];

  for (const grupo of porAtletaNumero.values()) {
    if (grupo.modalidades.size < 2) continue;

    const modalidadesLivres: string[] = [];
    const modalidadesOcupadas: OcupanteModalidade[] = [];

    for (const modId of grupo.modalidades) {
      const chaveMod = `${modId}::${grupo.numero}`;
      const todosNaMod = porModalidadeNumero.get(chaveMod) ?? [];
      const outrosAtletas = todosNaMod
        .filter((r) => normalizeName(r.nomeCompleto) !== grupo.nomeNormalizado)
        .map((r) => ({
          id: r.id,
          nomeCompleto: r.nomeCompleto,
          nomeCamisa: r.nomeCamisa,
        }));

      if (outrosAtletas.length > 0) {
        modalidadesOcupadas.push({ modalidadeId: modId, donos: outrosAtletas });
      } else {
        modalidadesLivres.push(modId);
      }
    }

    if (modalidadesLivres.length > 0 && modalidadesOcupadas.length > 0) {
      const resolvidoDuasCamisas = grupo.registros.every(
        (r) => r.resolucaoConflito === "DUAS_CAMISAS",
      );
      multiModalidade.push({
        id: `multi::${grupo.nomeNormalizado}::${grupo.numero}`,
        tipo: "MULTI_MODALIDADE",
        nomeNormalizado: grupo.nomeNormalizado,
        nomeAtleta: grupo.nomeAtleta,
        numero: grupo.numero,
        registrosAtleta: grupo.registros,
        modalidadesLivres,
        modalidadesOcupadas,
        resolvidoDuasCamisas,
      });
    }
  }

  multiModalidade.sort((a, b) => {
    if (a.resolvidoDuasCamisas !== b.resolvidoDuasCamisas) {
      return a.resolvidoDuasCamisas ? 1 : -1;
    }
    return a.nomeAtleta.localeCompare(b.nomeAtleta, "pt-BR");
  });

  // Conflitos na mesma modalidade cuja unica causa ja foi resolvida como DUAS_CAMISAS nao contam como ativos
  const chavesResolvidasMulti = new Set<string>();
  for (const cm of multiModalidade) {
    if (cm.resolvidoDuasCamisas) {
      for (const oc of cm.modalidadesOcupadas) {
        chavesResolvidasMulti.add(`${oc.modalidadeId}::${cm.numero}`);
      }
    }
  }

  const ativosMesma = mesmaModalidade.filter((c) => {
    const key = `${c.modalidadeId}::${c.numero}`;
    if (!chavesResolvidasMulti.has(key)) return true;
    const naoResolvidos = c.registros.filter(
      (r) => r.resolucaoConflito !== "DUAS_CAMISAS",
    );
    return naoResolvidos.length >= 2;
  });

  const resolvidosMulti = multiModalidade.filter((c) => c.resolvidoDuasCamisas);

  return {
    mesmaModalidade: ativosMesma,
    multiModalidade,
    // Reflete o total real de conflitos visiveis na aba Conflitos (so zera quando o conflito sai da lista)
    totalAtivos: ativosMesma.length + multiModalidade.length,
    totalResolvidos: resolvidosMulti.length,
  };
}

export function calcularGradeConfeccao(registros: RegistroUniforme[]): GradeConfeccao {
  const porTamanho: Record<TamanhoUniforme, number> = {
    PP: 0,
    P: 0,
    M: 0,
    G: 0,
    GG: 0,
    XG: 0,
  };

  let totalPecas = 0;
  let registrosDuasCamisasPagos = 0;

  for (const reg of registros) {
    if (reg.pagamento !== "PAGO") continue;
    if (TAMANHOS_UNIFORME.includes(reg.tamanho)) {
      porTamanho[reg.tamanho] += 1;
      totalPecas += 1;
      if (reg.resolucaoConflito === "DUAS_CAMISAS") {
        registrosDuasCamisasPagos += 1;
      }
    }
  }

  return {
    porTamanho,
    totalPecas,
    registrosDuasCamisasPagos,
  };
}
