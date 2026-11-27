import { NextResponse } from "next/server";
import { SourceSegmentDraft } from "@/lib/ai/segmenter";
import {
  callGeminiTranslation,
  evaluateWithNeuralEngineDetailed,
} from "@/lib/ai/translator";

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { drafts, sourceLang = "es", targetLang = "en", apiKey } = body as {
      drafts: SourceSegmentDraft[];
      sourceLang: string;
      targetLang: string;
      apiKey?: string;
    };

    if (!drafts || !Array.isArray(drafts)) {
      return NextResponse.json({ error: "Invalid drafts array" }, { status: 400 });
    }

    const activeKey =
      apiKey || process.env.GEMINI_API_KEY || process.env.NEXT_PUBLIC_GEMINI_API_KEY;

    if (activeKey) {
      try {
        const geminiResult = await callGeminiTranslation(
          drafts,
          sourceLang,
          targetLang,
          activeKey
        );
        return NextResponse.json({ segments: geminiResult, engine: "gemini" });
      } catch (geminiErr) {
        console.warn(
          "Gemini translation failed in API route, falling back to neural engine:",
          geminiErr
        );
      }
    }

    const { segments, usedOfflineFallback } = await evaluateWithNeuralEngineDetailed(
      drafts,
      sourceLang,
      targetLang
    );

    return NextResponse.json({
      segments,
      engine: usedOfflineFallback ? "offline_fallback" : "neural",
    });
  } catch (error) {
    console.error("API route error:", error);
    return NextResponse.json(
      { error: "Translation processing failed" },
      { status: 500 }
    );
  }
}
