import { beforeEach, describe, expect, it, vi } from "vitest";

// Os cookies do navegador, simulados em memoria. `vi.hoisted` porque o `vi.mock` abaixo
// e movido para o topo do arquivo e precisa enxergar esta variavel.
const cookieJar = vi.hoisted(() => {
  // Garante que o login automatico de desenvolvimento nao interfira nos testes.
  delete process.env.DEV_AUTO_LOGIN_EMAIL;
  delete process.env.DEV_AUTO_LOGIN_PASSWORD;
  return new Map<string, string>();
});

vi.mock("next/headers", () => ({
  cookies: async () => ({
    get: (name: string) => (cookieJar.has(name) ? { value: cookieJar.get(name) } : undefined),
    set: (name: string, value: string) => {
      cookieJar.set(name, value);
    },
    delete: (name: string) => {
      cookieJar.delete(name);
    },
  }),
}));

// So a chamada ao backend e falsa; o resto do modulo (ApiError etc.) e o original.
vi.mock("./api", async (importOriginal) => ({
  ...(await importOriginal<typeof import("./api")>()),
  refreshTokenRequest: vi.fn(),
}));

import { ApiError, refreshTokenRequest, type AuthResponse } from "./api";
import { ACCESS_TOKEN_COOKIE, REFRESH_TOKEN_COOKIE, withAuth } from "./session";

const refreshMock = vi.mocked(refreshTokenRequest);

function tokens(access: string, refresh: string): AuthResponse {
  return {
    access_token: access,
    refresh_token: refresh,
    user: { id: 1, name: "Teste", registrationNumber: "001", role: "admin", branchId: null },
  };
}

// Cada teste usa um refresh token diferente, porque a sessao guarda por alguns segundos
// a troca feita para cada refresh token.
describe("withAuth", () => {
  beforeEach(() => {
    cookieJar.clear();
    refreshMock.mockReset();
  });

  it("com o access token valido, chama o backend direto, sem renovar", async () => {
    cookieJar.set(ACCESS_TOKEN_COOKIE, "at-valido");
    cookieJar.set(REFRESH_TOKEN_COOKIE, "rt-valido");
    const call = vi.fn(async (token: string) => ({ token }));

    const response = await withAuth(call);

    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ token: "at-valido" });
    expect(refreshMock).not.toHaveBeenCalled();
  });

  it("quando o cookie do access token ja expirou, renova com o refresh token em vez de deslogar", async () => {
    // Situacao real depois de 15 min: o navegador apagou o mes_token, sobrou o refresh token.
    cookieJar.set(REFRESH_TOKEN_COOKIE, "rt-expirado");
    refreshMock.mockResolvedValue(tokens("at-novo", "rt-novo"));
    const call = vi.fn(async (token: string) => ({ token }));

    const response = await withAuth(call);

    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ token: "at-novo" });
    expect(cookieJar.get(ACCESS_TOKEN_COOKIE)).toBe("at-novo");
    expect(cookieJar.get(REFRESH_TOKEN_COOKIE)).toBe("rt-novo");
  });

  it("varias requisicoes em paralelo com o mesmo refresh token fazem uma unica renovacao", async () => {
    // Abrir uma pagina dispara /api/me e os dados da tela ao mesmo tempo. Se cada uma
    // renovasse, a segunda reapresentaria um token ja trocado e o backend revogaria a sessao.
    cookieJar.set(REFRESH_TOKEN_COOKIE, "rt-paralelo");
    refreshMock.mockImplementation(async () => tokens("at-paralelo", "rt-paralelo-novo"));
    const call = vi.fn(async (token: string) => ({ token }));

    const responses = await Promise.all([withAuth(call), withAuth(call), withAuth(call)]);

    expect(refreshMock).toHaveBeenCalledTimes(1);
    expect(responses.map((response) => response.status)).toEqual([200, 200, 200]);
  });

  it("um erro da propria chamada depois de renovar (ex. 409) nao desloga o usuario", async () => {
    cookieJar.set(REFRESH_TOKEN_COOKIE, "rt-conflito");
    refreshMock.mockResolvedValue(tokens("at-conflito", "rt-conflito-novo"));
    const call = vi.fn(async () => {
      throw new ApiError(409, "Ja existe o produto.");
    });

    const response = await withAuth(call);

    expect(response.status).toBe(409);
    expect(await response.json()).toEqual({ message: "Ja existe o produto." });
    expect(cookieJar.get(REFRESH_TOKEN_COOKIE)).toBe("rt-conflito-novo");
  });

  it("refresh token recusado pelo backend apaga os cookies e responde 401", async () => {
    cookieJar.set(ACCESS_TOKEN_COOKIE, "at-vencido");
    cookieJar.set(REFRESH_TOKEN_COOKIE, "rt-revogado");
    refreshMock.mockRejectedValue(new ApiError(401, "Invalid refresh token"));
    const call = vi.fn(async () => {
      throw new ApiError(401, "Unauthorized");
    });

    const response = await withAuth(call);

    expect(response.status).toBe(401);
    expect(cookieJar.size).toBe(0);
  });

  it("sem nenhum cookie, responde 401 sem chamar o backend", async () => {
    const call = vi.fn(async () => ({}));

    const response = await withAuth(call);

    expect(response.status).toBe(401);
    expect(call).not.toHaveBeenCalled();
    expect(refreshMock).not.toHaveBeenCalled();
  });
});
