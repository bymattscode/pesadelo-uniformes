import { NextResponse, type NextRequest } from "next/server";
import {
  createSessionToken,
  getBoardSession,
  SESSION_COOKIE_NAME,
  SESSION_COOKIE_OPTIONS,
  validateBoardCredentials,
} from "@/lib/auth";

export async function GET() {
  const session = await getBoardSession();
  return NextResponse.json(session, { status: 200 });
}

export async function POST(request: NextRequest) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { authenticated: false, error: "Payload JSON inválido." },
      { status: 400 },
    );
  }

  const usuario =
    typeof (body as { usuario?: unknown })?.usuario === "string"
      ? (body as { usuario: string }).usuario
      : "";
  const senha =
    typeof (body as { senha?: unknown })?.senha === "string"
      ? (body as { senha: string }).senha
      : "";

  if (!usuario || !senha) {
    return NextResponse.json(
      { authenticated: false, error: "Informe usuário e senha da diretoria." },
      { status: 400 },
    );
  }

  if (!validateBoardCredentials(usuario, senha)) {
    return NextResponse.json(
      { authenticated: false, error: "Credenciais inválidas para acesso à Diretoria." },
      { status: 401 },
    );
  }

  const token = createSessionToken(usuario.trim());
  const response = NextResponse.json(
    { authenticated: true, user: usuario.trim() },
    { status: 200 },
  );
  response.cookies.set(SESSION_COOKIE_NAME, token, SESSION_COOKIE_OPTIONS);
  return response;
}

export async function DELETE() {
  const response = NextResponse.json({ authenticated: false }, { status: 200 });
  response.cookies.delete(SESSION_COOKIE_NAME);
  return response;
}
