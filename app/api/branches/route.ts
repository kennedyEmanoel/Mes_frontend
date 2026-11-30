import { NextRequest, NextResponse } from "next/server";
import { ApiError, createBranch, fetchBranches } from "../../lib/api";
import { withAuth } from "../../lib/session";

// GET sem sessão: o autocadastro (antes do login) também precisa da lista de filiais.
export async function GET() {
  try {
    return NextResponse.json(await fetchBranches());
  } catch (error) {
    if (error instanceof ApiError) {
      return NextResponse.json({ message: error.message }, { status: error.status });
    }
    return NextResponse.json(
      { message: "Nao foi possivel conectar ao servidor." },
      { status: 502 },
    );
  }
}

export async function POST(request: NextRequest) {
  const payload = await request.json();
  return withAuth((token) => createBranch(payload, token));
}
