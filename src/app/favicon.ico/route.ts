import { NextResponse } from "next/server";
export function GET(request: Request) {
  return NextResponse.redirect(
    new URL("/brand/comipro-official.png", request.url),
    308,
  );
}
