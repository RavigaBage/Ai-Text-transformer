console.log("🚨 ROUTE ACTIVE: transform.ts is running");
import { NextResponse } from "next/server";
import { GoogleGenAI } from "@google/genai";
import { supabaseAdmin } from "@/lib/supabase-admin";

export const runtime = "nodejs"; 

const DAILY_LIMIT = Number(process.env.DAILY_LIMIT ?? 10);

function getClientIdentifier(req: Request): string {
  const forwarded = req.headers.get("x-forwarded-for");
  const ip = forwarded?.split(",")[0]?.trim();
  return ip || req.headers.get("x-real-ip") || "unknown";
}

export async function POST(req: Request) {
  let identifier: string | null = null;

  try {
    console.log("🔥 ROUTE STARTED");

    const { text } = await req.json();

    if (!text || typeof text !== "string") {
      return NextResponse.json(
        { error: "Missing 'text'" },
        { status: 400 }
      );
    }

    identifier = getClientIdentifier(req);

    console.log("👤 USER:", identifier);

    // 1️⃣ Track request usage first (quota gate)
    const { data, error } = await supabaseAdmin
      .rpc("increment_api_usage", {
        p_identifier: identifier,
        p_max_requests: DAILY_LIMIT,
        p_tokens: 0,
      })
      .single();

    if (error) {
      console.error("❌ Supabase increment error:", error);
      throw error;
    }

    const result: any = data;

    if (!result?.allowed) {
      return NextResponse.json(
        { error: `Daily limit of ${DAILY_LIMIT} requests reached` },
        { status: 429 }
      );
    }

    console.log("✅ QUOTA OK");

    // 2️⃣ Init Gemini
    const ai = new GoogleGenAI({
      apiKey: process.env.GEMINI_API_KEY,
    });

    const model = process.env.GEMINI_MODEL;

    if (!model) {
      throw new Error("GEMINI_MODEL is not set in environment variables");
    }

    console.log("🤖 MODEL:", model);

    const prompt = `
You are a professional editor.

Fix spelling, grammar, punctuation.
Improve clarity and flow.
Preserve meaning, tone, and intent.
Do NOT add or remove ideas.

If no title exists, create a short fitting one.
Split into logical paragraphs.

TEXT:
"""${text}"""
    `;

    // 3️⃣ Gemini call
    console.log("🚀 Calling Gemini...");



    // 5️⃣ ALWAYS attempt Supabase update (never silently skip)
    try {
      const { error: tokenError } = await supabaseAdmin.rpc(
        "add_token_usage",
        {
          p_identifier: identifier,
          p_tokens: 100,
        }
      );

      if (tokenError) {
        console.error("❌ Token RPC failed:", tokenError);
      } else {
        console.log("💾 Tokens recorded");
      }
    } catch (supabaseErr) {
      console.error("❌ Supabase crash:", supabaseErr);
    }
    const response = await ai.models.generateContent({
      model,
      contents: prompt,
    });

    console.log("✅ Gemini completed");

    const output = response.text ?? "";

    // 4️⃣ Token calculation (safe fallback)
    const actualTokens =
      response.usageMetadata?.totalTokenCount ??
      Math.ceil(text.length / 4);

    console.log("📊 TOKENS:", actualTokens);
    // 6️⃣ Return response
    return NextResponse.json({
      result: output,
      usage: {
        tokensUsed: actualTokens,
        requestCount: result.request_count,
      },
    });
  } catch (err: any) {
    console.error("💥 ROUTE ERROR:", err);

    return NextResponse.json(
      {
        error: err.message || "Server error",
        step: "route_failure",
      },
      { status: 500 }
    );
  }
}