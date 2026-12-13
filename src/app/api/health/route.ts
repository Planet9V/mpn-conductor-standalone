import { NextResponse } from "next/server";

export async function GET() {
  return NextResponse.json({
    status: "ok",
    service: "mpn-conductor-standalone",
    version: "3.7.0",
    mode: "standalone-web",
  });
}
