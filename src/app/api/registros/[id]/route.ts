import { NextResponse, type NextRequest } from "next/server";
import { MODALIDADE_BY_ID } from "@/config/modalidades";
import { getBoardSession } from "@/lib/auth";
import { formatarNumeroCamisa } from "@/lib/conflicts";
import { getRegistrosRepository } from "@/lib/registros-repo";
import {
  TAMANHOS_UNIFORME,
  type AtualizacaoRegistroInput,
  type ResolucaoConflito,
  type SituacaoUniforme,
  type StatusPagamento,
  type TamanhoUniforme,
} from "@/types/uniforme";

const VALID_SITUACOES: SituacaoUniforme[] = ["JA_POSSUI", "VAI_COMPRAR"];
const VALID_PAGAMENTOS: StatusPagamento[] = ["NAO_SE_APLICA", "PENDENTE", "PAGO"];
const VALID_RESOLUCOES: ResolucaoConflito[] = ["NENHUM", "DUAS_CAMISAS", "TROCA_PENDENTE"];
const MAX_COMPROVANTE_DATA_LENGTH = 3_200_000; // ~2 MB binario em base64

function isValidComprovanteUrl(url: string): boolean {
  if (url.length > MAX_COMPROVANTE_DATA_LENGTH) return false;
  if (/^data:image\/(png|jpe?g|webp|gif);base64,[A-Za-z0-9+/=]+$/i.test(url)) {
    return true;
  }
  if (/^data:application\/pdf;base64,[A-Za-z0-9+/=]+$/i.test(url)) {
    return true;
  }
  if (/^https?:\/\/\S+$/i.test(url) && url.length <= 2048) {
    return true;
  }
  return false;
}

export async function PATCH(
  request: NextRequest,
  ctx: { params: Promise<{ id: string }> },
) {
  const session = await getBoardSession();
  if (!session.authenticated) {
    return NextResponse.json(
      { error: "Acesso restrito à Diretoria." },
      { status: 401 },
    );
  }

  const { id } = await ctx.params;

  let raw: unknown;
  try {
    raw = await request.json();
  } catch {
    return NextResponse.json({ error: "Payload JSON inválido." }, { status: 400 });
  }

  const data = raw as AtualizacaoRegistroInput;
  const patch: AtualizacaoRegistroInput = {};

  if (data.nomeCompleto !== undefined) {
    if (
      typeof data.nomeCompleto !== "string" ||
      data.nomeCompleto.trim().length < 3 ||
      data.nomeCompleto.trim().length > 120
    ) {
      return NextResponse.json(
        { error: "Nome completo inválido (3 a 120 caracteres)." },
        { status: 400 },
      );
    }
    patch.nomeCompleto = data.nomeCompleto.trim();
  }

  if (data.nomeCamisa !== undefined) {
    if (
      typeof data.nomeCamisa !== "string" ||
      data.nomeCamisa.trim().length < 1 ||
      data.nomeCamisa.trim().length > 18
    ) {
      return NextResponse.json(
        { error: "Nome na camisa inválido (1 a 18 caracteres)." },
        { status: 400 },
      );
    }
    patch.nomeCamisa = data.nomeCamisa.trim().toUpperCase();
  }

  if (data.telefone !== undefined) {
    patch.telefone =
      typeof data.telefone === "string"
        ? data.telefone.trim().slice(0, 30) || undefined
        : undefined;
  }

  if (data.modalidades !== undefined) {
    if (!Array.isArray(data.modalidades)) {
      return NextResponse.json({ error: "Modalidades inválidas." }, { status: 400 });
    }
    const validMods = Array.from(
      new Set(
        data.modalidades.filter(
          (m) => typeof m === "string" && Boolean(MODALIDADE_BY_ID[m]),
        ),
      ),
    );
    if (validMods.length === 0) {
      return NextResponse.json(
        { error: "Informe ao menos uma modalidade válida." },
        { status: 400 },
      );
    }
    patch.modalidades = validMods;
  }

  if (data.numero !== undefined) {
    const formatted = formatarNumeroCamisa(data.numero);
    if (!formatted) {
      return NextResponse.json(
        { error: "Número inválido (use 00 a 99)." },
        { status: 400 },
      );
    }
    patch.numero = formatted;
  }

  if (data.tamanho !== undefined) {
    if (!TAMANHOS_UNIFORME.includes(data.tamanho as TamanhoUniforme)) {
      return NextResponse.json({ error: "Tamanho inválido." }, { status: 400 });
    }
    patch.tamanho = data.tamanho;
  }

  if (data.situacao !== undefined) {
    if (!VALID_SITUACOES.includes(data.situacao)) {
      return NextResponse.json({ error: "Situação inválida." }, { status: 400 });
    }
    patch.situacao = data.situacao;
    if (data.situacao === "JA_POSSUI" && data.pagamento === undefined) {
      patch.pagamento = "NAO_SE_APLICA";
    }
  }

  if (data.pagamento !== undefined) {
    if (!VALID_PAGAMENTOS.includes(data.pagamento)) {
      return NextResponse.json(
        { error: "Status de pagamento inválido." },
        { status: 400 },
      );
    }
    patch.pagamento = data.pagamento;
  }

  if (data.resolucaoConflito !== undefined) {
    if (!VALID_RESOLUCOES.includes(data.resolucaoConflito)) {
      return NextResponse.json(
        { error: "Resolução de conflito inválida." },
        { status: 400 },
      );
    }
    patch.resolucaoConflito = data.resolucaoConflito;
  }

  if (data.comprovanteUrl !== undefined) {
    if (data.comprovanteUrl === null || data.comprovanteUrl === "") {
      patch.comprovanteUrl = null;
    } else if (
      typeof data.comprovanteUrl === "string" &&
      isValidComprovanteUrl(data.comprovanteUrl)
    ) {
      patch.comprovanteUrl = data.comprovanteUrl;
    } else {
      return NextResponse.json(
        {
          error:
            "Comprovante inválido. Envie uma imagem (PNG, JPG, WebP, GIF), PDF (até 2 MB) ou link HTTP/HTTPS.",
        },
        { status: 400 },
      );
    }
  }

  if (data.comprovanteNome !== undefined) {
    if (data.comprovanteNome === null || data.comprovanteNome === "") {
      patch.comprovanteNome = null;
    } else if (typeof data.comprovanteNome === "string") {
      patch.comprovanteNome = data.comprovanteNome.trim().slice(0, 160);
    }
  }

  if (data.comprovanteEnviadoEm !== undefined) {
    if (data.comprovanteEnviadoEm === null || data.comprovanteEnviadoEm === "") {
      patch.comprovanteEnviadoEm = null;
    } else if (typeof data.comprovanteEnviadoEm === "string") {
      patch.comprovanteEnviadoEm = data.comprovanteEnviadoEm.trim().slice(0, 40);
    }
  }

  if (data.entregue !== undefined) {
    if (typeof data.entregue !== "boolean") {
      return NextResponse.json(
        { error: "Status de entrega inválido." },
        { status: 400 },
      );
    }
    patch.entregue = data.entregue;
  }

  try {
    const repo = getRegistrosRepository();
    const updated = await repo.update(id, patch);
    if (!updated) {
      return NextResponse.json({ error: "Registro não encontrado." }, { status: 404 });
    }

    return NextResponse.json({ registro: updated }, { status: 200 });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Erro ao atualizar registro.";
    return NextResponse.json({ error: message }, { status: 502 });
  }
}

export async function DELETE(
  _request: NextRequest,
  ctx: { params: Promise<{ id: string }> },
) {
  const session = await getBoardSession();
  if (!session.authenticated) {
    return NextResponse.json(
      { error: "Acesso restrito à Diretoria." },
      { status: 401 },
    );
  }

  const { id } = await ctx.params;
  try {
    const repo = getRegistrosRepository();
    const removed = await repo.remove(id);
    if (!removed) {
      return NextResponse.json({ error: "Registro não encontrado." }, { status: 404 });
    }

    return NextResponse.json({ removed: true, id }, { status: 200 });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Erro ao excluir registro.";
    return NextResponse.json({ error: message }, { status: 502 });
  }
}
