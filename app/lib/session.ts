import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { ApiError, loginRequest, refreshTokenRequest, type AuthResponse } from "./api";

export const ACCESS_TOKEN_COOKIE = "mes_token";
export const REFRESH_TOKEN_COOKIE = "mes_refresh_token";

const ACCESS_TOKEN_MAX_AGE = 15 * 60;
const REFRESH_TOKEN_MAX_AGE = 7 * 24 * 60 * 60;

export async function setSessionCookies(accessToken: string, refreshToken: string) {
  const store = await cookies();
  const baseOptions = {
    httpOnly: true as const,
    sameSite: "lax" as const,
    secure: process.env.NODE_ENV === "production",
    path: "/",
  };

  store.set(ACCESS_TOKEN_COOKIE, accessToken, {
    ...baseOptions,
    maxAge: ACCESS_TOKEN_MAX_AGE,
  });
  store.set(REFRESH_TOKEN_COOKIE, refreshToken, {
    ...baseOptions,
    maxAge: REFRESH_TOKEN_MAX_AGE,
  });
}

export async function clearSessionCookies() {
  const store = await cookies();
  store.delete(ACCESS_TOKEN_COOKIE);
  store.delete(REFRESH_TOKEN_COOKIE);
}

export async function getSessionCookies() {
  const store = await cookies();
  return {
    accessToken: store.get(ACCESS_TOKEN_COOKIE)?.value,
    refreshToken: store.get(REFRESH_TOKEN_COOKIE)?.value,
  };
}

// SOMENTE DESENVOLVIMENTO: com DEV_AUTO_LOGIN_EMAIL e DEV_AUTO_LOGIN_PASSWORD definidos,
// uma requisicao sem sessao entra sozinha com essa conta e grava os cookies, como se o
// usuario tivesse feito login. O backend continua validando o token e as permissoes.
// Em producao, so na demonstracao publica e com a conta Visitante (protegida no backend por
// PROTECTED_USER_EMAILS); nunca com a sua conta de administrador.
const DEV_AUTO_LOGIN_EMAIL = process.env.DEV_AUTO_LOGIN_EMAIL;
const DEV_AUTO_LOGIN_PASSWORD = process.env.DEV_AUTO_LOGIN_PASSWORD;

// Requisicoes paralelas sem sessao (ex. varias chamadas ao abrir uma pagina) compartilham
// o mesmo login, para nao estourar o rate limit de POST /auth/login.
let pendingDevLogin: Promise<{ access_token: string; refresh_token: string } | null> | null =
  null;

async function devAutoLogin() {
  if (!DEV_AUTO_LOGIN_EMAIL || !DEV_AUTO_LOGIN_PASSWORD) return null;

  pendingDevLogin ??= loginRequest(DEV_AUTO_LOGIN_EMAIL, DEV_AUTO_LOGIN_PASSWORD)
    .then((tokens) => {
      console.warn(`[dev] Login automatico como ${DEV_AUTO_LOGIN_EMAIL}.`);
      return tokens;
    })
    .catch((error) => {
      console.error(`[dev] Falha no login automatico como ${DEV_AUTO_LOGIN_EMAIL}:`, error);
      return null;
    })
    .finally(() => {
      pendingDevLogin = null;
    });

  const tokens = await pendingDevLogin;
  if (!tokens) return null;

  await setSessionCookies(tokens.access_token, tokens.refresh_token);
  return { accessToken: tokens.access_token, refreshToken: tokens.refresh_token };
}

// Runs `call` with the current access token. The access-token cookie lives exactly as long as
// the JWT (15 min): once it is gone, or the backend answers 401, the refresh token is traded
// for a new pair, the cookies are updated, and `call` runs with the new access token.
export async function withAuth<T>(
  call: (accessToken: string) => Promise<T>,
): Promise<NextResponse> {
  let { accessToken, refreshToken } = await getSessionCookies();

  if (!refreshToken) {
    const devSession = await devAutoLogin();
    if (devSession) ({ accessToken, refreshToken } = devSession);
  }

  if (!refreshToken) {
    return NextResponse.json({ message: "Nao autenticado." }, { status: 401 });
  }

  // O navegador ja apagou o cookie do access token (expirou junto com o JWT), mas o refresh
  // token ainda vale: renova a sessao em vez de deslogar o usuario.
  if (!accessToken) {
    return callWithRefreshedToken(call, refreshToken);
  }

  try {
    const data = await call(accessToken);
    return NextResponse.json(data);
  } catch (error) {
    if (error instanceof ApiError && error.status === 401) {
      return callWithRefreshedToken(call, refreshToken);
    }
    return respondWithApiError(error);
  }
}

async function callWithRefreshedToken<T>(
  call: (accessToken: string) => Promise<T>,
  refreshToken: string,
): Promise<NextResponse> {
  let tokens: AuthResponse;
  try {
    tokens = await refreshOnce(refreshToken);
  } catch (error) {
    if (error instanceof ApiError && error.status === 401) {
      await clearSessionCookies();
      return NextResponse.json({ message: "Sessao expirada." }, { status: 401 });
    }
    // Backend fora do ar, limite de requisicoes etc.: a sessao continua valida.
    return respondWithApiError(error);
  }

  await setSessionCookies(tokens.access_token, tokens.refresh_token);

  // Um erro da propria chamada (409, 404, validacao...) nao significa sessao expirada:
  // vai para a tela como qualquer outro erro, sem apagar os cookies recem-gravados.
  try {
    const data = await call(tokens.access_token);
    return NextResponse.json(data);
  } catch (error) {
    return respondWithApiError(error);
  }
}

// Rotacao de refresh token: cada refresh token vale uma unica troca, e reapresentar um token
// ja trocado faz o backend revogar a sessao inteira (suspeita de roubo). Ao abrir uma pagina,
// varias chamadas /api/* saem juntas com o mesmo cookie; se cada uma fizesse a sua troca, da
// segunda em diante o usuario seria deslogado. Por isso todas as requisicoes com o mesmo
// refresh token compartilham uma unica troca, guardada por alguns segundos para cobrir as que
// sairam do navegador antes de ele receber os cookies novos. Vale para um unico servidor Next;
// com varias instancias, essa tolerancia teria que ficar no backend.
const SHARED_REFRESH_WINDOW_MS = 10_000;
const sharedRefreshes = new Map<string, Promise<AuthResponse>>();

function refreshOnce(refreshToken: string): Promise<AuthResponse> {
  let refresh = sharedRefreshes.get(refreshToken);
  if (!refresh) {
    refresh = refreshTokenRequest(refreshToken);
    sharedRefreshes.set(refreshToken, refresh);
    refresh.then(
      () => setTimeout(() => sharedRefreshes.delete(refreshToken), SHARED_REFRESH_WINDOW_MS),
      () => sharedRefreshes.delete(refreshToken),
    );
  }
  return refresh;
}

function respondWithApiError(error: unknown): NextResponse {
  if (error instanceof ApiError) {
    return NextResponse.json({ message: error.message }, { status: error.status });
  }
  return NextResponse.json(
    { message: "Nao foi possivel conectar ao servidor." },
    { status: 502 },
  );
}
