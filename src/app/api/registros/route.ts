import { NextResponse, type NextRequest } from "next/server";
import { MODALIDADE_BY_ID } from "@/config/modalidades";
import { getBoardSession } from "@/lib/auth";
import { avaliarNumeroNaGrade, formatarNumeroCamisa } from "@/lib/conflicts";
import {
  getRegistrosRepository,
  isGoogleSheetsConfigured,
} from "@/lib/registros-repo";
import {
  TAMANHOS_UNIFORME,
  type NovoRegistroInput,
  type ResolucaoConflito,
  type SituacaoUniforme,
  type StatusPagamento,
  type TamanhoUniforme,
} from "@/types/uniforme";

const VALID_SITUACOES: SituacaoUniforme[] = ["JA_POSSUI", "VAI_COMPRAR"];
const VALID_PAGAMENTOS: StatusPagamento[] = ["NAO_SE_APLICA", "PENDENTE", "PAGO"];

export async function GET() {
  try {
    const [repo, session] = await Promise.all([
      Promise.resolve(getRegistrosRepository()),
      getBoardSession(),
    ]);
    const registros = await repo.list();
    const payload = session.authenticated
      ? registros
      : registros.map((r) => {
          const {
            telefone: _omitTelefone,
            comprovanteUrl: _omitCompUrl,
            comprovanteNome: _omitCompNome,
            comprovanteEnviadoEm: _omitCompData,
            ...publico
          } = r;
          void _omitTelefone;
          void _omitCompUrl;
          void _omitCompNome;
          void _omitCompData;
          return publico;
        });
    const source = isGoogleSheetsConfigured() ? "sheets" : "memory";
    return NextResponse.json({ registros: payload, source }, { status: 200 });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Erro ao consultar registros.";
    return NextResponse.json({ error: message }, { status: 502 });
  }
}

export async function POST(request: NextRequest) {
  let raw: unknown;
  try {
    raw = await request.json();
  } catch {
    return NextResponse.json({ error: "Payload JSON inválido." }, { status: 400 });
  }

  const data = raw as Partial<NovoRegistroInput>;
  const session = await getBoardSession();
  const nomeCompleto =
    typeof data.nomeCompleto === "string" ? data.nomeCompleto.trim() : "";
  const nomeCamisa =
    typeof data.nomeCamisa === "string" ? data.nomeCamisa.trim().toUpperCase() : "";
  const telefone =
    typeof data.telefone === "string" ? data.telefone.trim().slice(0, 30) : "";
  const telefoneDigitos = telefone.replace(/\D/g, "");
  const numero = formatarNumeroCamisa(data.numero ?? "");
  const modalidades = Array.isArray(data.modalidades)
    ? Array.from(
        new Set(
          data.modalidades.filter(
            (m) => typeof m === "string" && Boolean(MODALIDADE_BY_ID[m]),
          ),
        ),
      )
    : [];

  if (nomeCompleto.length < 3 || nomeCompleto.length > 120) {
    return NextResponse.json(
      { error: "Informe o nome completo do atleta (3 a 120 caracteres)." },
      { status: 400 },
    );
  }
  if (nomeCamisa.length < 1 || nomeCamisa.length > 18) {
    return NextResponse.json(
      { error: "Informe o nome na camisa (1 a 18 caracteres)." },
      { status: 400 },
    );
  }
  if (!session.authenticated && telefoneDigitos.length < 10) {
    return NextResponse.json(
      {
        error:
          "Informe um WhatsApp válido com DDD (pelo menos 10 dígitos numéricos).",
      },
      { status: 400 },
    );
  }
  if (telefoneDigitos.length > 0 && telefoneDigitos.length < 10) {
    return NextResponse.json(
      {
        error:
          "Informe um WhatsApp válido com DDD (pelo menos 10 dígitos numéricos).",
      },
      { status: 400 },
    );
  }
  if (modalidades.length === 0) {
    return NextResponse.json(
      { error: "Selecione ao menos uma modalidade válida." },
      { status: 400 },
    );
  }
  if (!numero) {
    return NextResponse.json(
      { error: "Selecione um número válido de 00 a 99." },
      { status: 400 },
    );
  }
  if (!TAMANHOS_UNIFORME.includes(data.tamanho as TamanhoUniforme)) {
    return NextResponse.json({ error: "Tamanho inválido." }, { status: 400 });
  }
  if (!VALID_SITUACOES.includes(data.situacao as SituacaoUniforme)) {
    return NextResponse.json({ error: "Situação inválida." }, { status: 400 });
  }

  const situacao = data.situacao as SituacaoUniforme;
  // Rota publica nunca aceita pagamento="PAGO" do cliente; diretoria autenticada pode preservar o status ao dividir registros
  const pagamento: StatusPagamento =
    situacao === "JA_POSSUI"
      ? "NAO_SE_APLICA"
      : session.authenticated &&
          VALID_PAGAMENTOS.includes(data.pagamento as StatusPagamento) &&
          data.pagamento !== "NAO_SE_APLICA"
        ? (data.pagamento as StatusPagamento)
        : "PENDENTE";

  try {
    const repo = getRegistrosRepository();
    const existentes = await repo.list();
    const avaliacao = avaliarNumeroNaGrade(numero, modalidades, existentes);

    if (avaliacao.estado === "OCUPADO" && situacao === "VAI_COMPRAR") {
      return NextResponse.json(
        { error: `O número #${numero} já está ocupado nas modalidades selecionadas.` },
        { status: 409 },
      );
    }

    let resolucaoConflito: ResolucaoConflito = "NENHUM";
    if (avaliacao.estado === "CONFLITO_MULTI") {
      if (data.resolucaoConflito !== "DUAS_CAMISAS") {
        return NextResponse.json(
          {
            error:
              "Conflito multi-modalidade: escolha outro número ou confirme a compra de 2 camisas separadas.",
          },
          { status: 409 },
        );
      }
      resolucaoConflito = "DUAS_CAMISAS";
    } else if (avaliacao.estado === "OCUPADO" && situacao === "JA_POSSUI") {
      resolucaoConflito = "TROCA_PENDENTE";
    }

    const registro = await repo.create({
      nomeCompleto,
      nomeCamisa,
      telefone: telefone || undefined,
      modalidades,
      numero,
      tamanho: data.tamanho as TamanhoUniforme,
      situacao,
      pagamento,
      resolucaoConflito,
      entregue: false,
    });

    return NextResponse.json({ registro }, { status: 201 });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Erro ao salvar registro.";
    return NextResponse.json({ error: message }, { status: 502 });
  }
}
