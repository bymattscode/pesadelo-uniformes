import crypto from "node:crypto";
import { cookies } from "next/headers";

export const SESSION_COOKIE_NAME = "pesadelo_diretoria_session";
const SESSION_MAX_AGE_SECONDS = 60 * 60 * 8; // 8 horas

function getExpectedCredentials(): { user: string; pass: string } {
  return {
    user: process.env.DIRETORIA_USER ?? "pesadelo",
    pass: process.env.DIRETORIA_PASS ?? "AAAEFGA27",
  };
}

function getSigningSecret(): string {
  if (process.env.DIRETORIA_AUTH_SECRET) {
    return process.env.DIRETORIA_AUTH_SECRET;
  }
  // Deriva chave ligada as credenciais configuradas para que alterar DIRETORIA_PASS invalide qualquer chave padrao do repo
  const expected = getExpectedCredentials();
  return crypto
    .createHash("sha256")
    .update(`pesadelo-session-v1:${expected.user}:${expected.pass}`)
    .digest("hex");
}

function safeEqualString(a: string, b: string): boolean {
  const hashA = crypto.createHash("sha256").update(a).digest();
  const hashB = crypto.createHash("sha256").update(b).digest();
  return crypto.timingSafeEqual(hashA, hashB);
}

export function validateBoardCredentials(usuario: string, senha: string): boolean {
  const expected = getExpectedCredentials();
  const userMatch = safeEqualString(usuario.trim(), expected.user);
  const passMatch = safeEqualString(senha, expected.pass);
  return userMatch && passMatch;
}

export function createSessionToken(usuario: string): string {
  const exp = Math.floor(Date.now() / 1000) + SESSION_MAX_AGE_SECONDS;
  const payload = Buffer.from(JSON.stringify({ u: usuario, exp })).toString("base64url");
  const signature = crypto
    .createHmac("sha256", getSigningSecret())
    .update(payload)
    .digest("base64url");
  return `${payload}.${signature}`;
}

export function verifySessionToken(
  token: string | undefined,
): { valid: boolean; user?: string } {
  if (!token) return { valid: false };
  const parts = token.split(".");
  if (parts.length !== 2) return { valid: false };
  const [payload, providedSig] = parts;
  if (!payload || !providedSig) return { valid: false };

  const expectedSig = crypto
    .createHmac("sha256", getSigningSecret())
    .update(payload)
    .digest("base64url");

  if (!safeEqualString(providedSig, expectedSig)) {
    return { valid: false };
  }

  try {
    const decoded = JSON.parse(
      Buffer.from(payload, "base64url").toString("utf8"),
    ) as { u?: string; exp?: number };
    if (
      typeof decoded.u !== "string" ||
      typeof decoded.exp !== "number" ||
      decoded.exp < Math.floor(Date.now() / 1000)
    ) {
      return { valid: false };
    }
    return { valid: true, user: decoded.u };
  } catch {
    return { valid: false };
  }
}

export async function getBoardSession(): Promise<{
  authenticated: boolean;
  user?: string;
}> {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  const verified = verifySessionToken(token);
  if (!verified.valid) return { authenticated: false };
  return { authenticated: true, user: verified.user };
}

export const SESSION_COOKIE_OPTIONS = {
  httpOnly: true,
  sameSite: "lax" as const,
  secure: process.env.NODE_ENV === "production",
  path: "/",
  maxAge: SESSION_MAX_AGE_SECONDS,
};
