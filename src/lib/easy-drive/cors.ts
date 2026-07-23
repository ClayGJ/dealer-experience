import { NextResponse } from "next/server";

/** CORS for Easy Drive web client posting live feed events. */
export function easyDriveCorsHeaders(request: Request) {
  const origin = request.headers.get("origin") ?? "*";
  return {
    "Access-Control-Allow-Origin": origin,
    "Access-Control-Allow-Methods": "GET, POST, PATCH, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type, Authorization",
    "Access-Control-Allow-Credentials": "true",
    Vary: "Origin",
  };
}

export function withCors(request: Request, body: unknown, init?: ResponseInit) {
  return NextResponse.json(body, {
    ...init,
    headers: {
      ...(init?.headers ?? {}),
      ...easyDriveCorsHeaders(request),
    },
  });
}

export function corsPreflight(request: Request) {
  return new NextResponse(null, {
    status: 204,
    headers: easyDriveCorsHeaders(request),
  });
}
