import { NextRequest, NextResponse } from "next/server"

/**
 * Same-origin proxy for Medusa Store API.
 *
 * The live site is served on www.layaoliveoil.com, but Railway STORE_CORS
 * historically allowed only the apex origin. Browser calls to Medusa then
 * fail CORS and the catalog/cart look empty. Proxying from Next.js avoids
 * that class of outage: the browser talks to QALAA, Vercel talks to Medusa.
 */
const BACKEND = (
  process.env.NEXT_PUBLIC_MEDUSA_BACKEND_URL ||
  "https://tunevoo-store-production.up.railway.app"
).replace(/\/$/, "")

const HOP_BY_HOP = new Set([
  "connection",
  "keep-alive",
  "proxy-authenticate",
  "proxy-authorization",
  "te",
  "trailers",
  "transfer-encoding",
  "upgrade",
  "host",
  "origin",
  "referer",
  "content-length",
  "content-encoding",
])

async function proxy(req: NextRequest, path: string[]) {
  const target = `${BACKEND}/store/${path.join("/")}${req.nextUrl.search}`
  const headers = new Headers()
  req.headers.forEach((value, key) => {
    if (!HOP_BY_HOP.has(key.toLowerCase())) {
      headers.set(key, value)
    }
  })

  const init: RequestInit = {
    method: req.method,
    headers,
    redirect: "manual",
  }
  if (req.method !== "GET" && req.method !== "HEAD") {
    init.body = await req.arrayBuffer()
  }

  const upstream = await fetch(target, init)
  const out = new Headers()
  upstream.headers.forEach((value, key) => {
    const lower = key.toLowerCase()
    if (HOP_BY_HOP.has(lower) || lower === "access-control-allow-origin") return
    out.set(key, value)
  })

  return new NextResponse(upstream.body, { status: upstream.status, headers: out })
}

type RouteContext = { params: { path: string[] } }

export async function GET(req: NextRequest, { params }: RouteContext) {
  return proxy(req, params.path)
}

export async function POST(req: NextRequest, { params }: RouteContext) {
  return proxy(req, params.path)
}

export async function PUT(req: NextRequest, { params }: RouteContext) {
  return proxy(req, params.path)
}

export async function PATCH(req: NextRequest, { params }: RouteContext) {
  return proxy(req, params.path)
}

export async function DELETE(req: NextRequest, { params }: RouteContext) {
  return proxy(req, params.path)
}

export async function OPTIONS(req: NextRequest, { params }: RouteContext) {
  return proxy(req, params.path)
}
