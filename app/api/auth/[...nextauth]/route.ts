import { authAvailable, handlers } from "../../../../auth";

export const dynamic = "force-dynamic";

export function GET(request: Parameters<typeof handlers.GET>[0]) {
  if (!authAvailable()) return Response.json({ error: "Acesso indisponível" }, { status: 503 });
  return handlers.GET(request);
}

export function POST(request: Parameters<typeof handlers.POST>[0]) {
  if (!authAvailable()) return Response.json({ error: "Acesso indisponível" }, { status: 503 });
  return handlers.POST(request);
}
