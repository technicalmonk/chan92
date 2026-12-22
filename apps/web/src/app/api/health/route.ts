import { NextResponse } from "next/server";
import { getPlannerModel, getWriterModelPool } from "@channel92/ai";

export async function GET() {
  return NextResponse.json({
    service: "channel92",
    status: "ok",
    plannerModel: getPlannerModel(),
    writerPool: getWriterModelPool(),
    timestamp: new Date().toISOString(),
  });
}
