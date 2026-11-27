import assert from "node:assert";
import { test, describe } from "node:test";
import { segmentText } from "../src/lib/ai/segmenter";
import { translateAndScoreSegments } from "../src/lib/ai/translator";
import { recomputeDocumentStats } from "../src/lib/storage/workspace-store";
import { assembleDocumentText, getCohesiveTargetText } from "../src/lib/exporters";
import { DocumentItem } from "../src/types";

describe("Traduccion — Core Translation & Verification System", () => {
  test("Segmenter correctly chunks multilingual text into ordered sentences", () => {
    const source = `El contrato entrará en vigor el día primero de mayo de 2026. Si una de las partes tira la toalla, el litigio se resolverá por arbitraje vinculante.
    
Las partes se someten voluntariamente a los tribunales de Madrid capital.`;

    const segments = segmentText(source, "es");
    assert.strictEqual(segments.length, 3, "Expected 3 distinct segments");
    assert.strictEqual(segments[0].order, 1);
    assert.strictEqual(segments[1].order, 2);
    assert.strictEqual(segments[2].order, 3);
    assert.ok(segments[1].sourceText.includes("tira la toalla"));
  });

  test("Confidence Evaluator assigns high confidence to unambiguous sentences", async () => {
    const drafts = [
      { order: 1, sourceText: "El contrato entrará en vigor el día primero de mayo de 2026." },
    ];

    const results = await translateAndScoreSegments(drafts, "es", "en");
    assert.strictEqual(results.length, 1);
    assert.ok(results[0].confidenceScore >= 0.85, `Expected high confidence, got ${results[0].confidenceScore}`);
    assert.strictEqual(results[0].isFlagged, false, "Standard contract sentence should not be flagged");
    assert.ok(results[0].targetText.length > 0, "Target translation must be populated");
  });

  test("Confidence Evaluator flags difficult idioms and provides alternatives", async () => {
    const drafts = [
      { order: 1, sourceText: "Si una de las partes tira la toalla, el litigio se resolverá por arbitraje vinculante." },
      { order: 2, sourceText: "Se armó la de San Quintín durante la última asamblea general de accionistas." },
    ];

    const results = await translateAndScoreSegments(drafts, "es", "en");
    assert.strictEqual(results.length, 2);

    // Segment 1: "tirar la toalla"
    const seg1 = results[0];
    assert.strictEqual(seg1.isFlagged, true, "Idiom 'tirar la toalla' must be flagged");
    assert.ok(seg1.confidenceScore < 0.65, `Confidence score must be < 0.65, got ${seg1.confidenceScore}`);
    assert.ok(seg1.flagReason && seg1.flagReason.length > 0, "Must provide explanation of why AI is uncertain");
    assert.ok(seg1.alternatives.length >= 2, "Must provide at least 2 curated alternatives");
    assert.ok(seg1.alternatives.some((a) => a.toneLabel === "legal" || a.toneLabel === "formal"));

    // Segment 2: "San Quintín"
    const seg2 = results[1];
    assert.strictEqual(seg2.isFlagged, true, "Cultural idiom 'San Quintín' must be flagged");
    assert.ok(seg2.confidenceScore < 0.65);
    assert.ok(
      seg2.flagReason?.includes("San Quintín") ||
      seg2.flagReason?.includes("Saint-Quentin")
    );
  });

  test("Translates arbitrary Spanish text into English with valid scoring and rubrics", async () => {
    const drafts = [
      { order: 1, sourceText: "Esta es una nueva traducción para verificar que el texto se traduce." },
    ];
    const results = await translateAndScoreSegments(drafts, "es", "en");
    assert.strictEqual(results.length, 1);
    assert.ok(results[0].targetText.toLowerCase().includes("translation") || results[0].targetText.toLowerCase().includes("test"));
    assert.ok(!results[0].targetText.includes("traducción"), "Target text should be translated, not repeating original Spanish words");
    assert.ok(results[0].confidenceScore >= 0.70, `Expected confidence >= 0.70, got ${results[0].confidenceScore}`);
    assert.ok(results[0].rubricScores?.lexicalCertainty, "Rubric scores must be populated");
    assert.ok(results[0].alternatives.length >= 1, "Alternatives must be populated");
  });

  test("Auto-detect source language translates Spanish to English without invalid language errors", async () => {
    const drafts = [
      { order: 1, sourceText: "Buenos días, ¿cómo estás hoy?" },
    ];
    const results = await translateAndScoreSegments(drafts, "auto", "en");
    assert.strictEqual(results.length, 1);
    assert.ok(
      !results[0].targetText.includes("INVALID SOURCE LANGUAGE"),
      "Must never leak MyMemory invalid source language error into translation"
    );
    assert.ok(results[0].targetText.length > 0);
  });

  test("Literary elements (personification, simile, poetic diction) are flagged for human review", async () => {
    const drafts = [
      {
        order: 1,
        sourceText: "El viento susurraba secretos en la penumbra como una sombra olvidada.",
      },
      {
        order: 2,
        sourceText: "La reunión comienza a las diez de la mañana.",
      },
    ];

    const results = await translateAndScoreSegments(drafts, "es", "en");
    assert.strictEqual(results.length, 2);

    const literarySeg = results[0];
    const plainSeg = results[1];

    assert.strictEqual(literarySeg.isFlagged, true, "Literary imagery should be flagged");
    assert.ok(
      literarySeg.confidenceScore < 0.65,
      `Expected literary segment confidence < 0.65, got ${literarySeg.confidenceScore}`
    );
    assert.ok(
      literarySeg.flagReason?.toLowerCase().includes("literary"),
      `Expected flagReason to mention literary element, got ${literarySeg.flagReason}`
    );
    assert.ok(
      literarySeg.alternatives.some((a) => a.toneLabel === "creative" || a.toneLabel === "literal"),
      "Literary segment should offer creative/literal alternatives"
    );
    assert.ok(
      plainSeg.confidenceScore > literarySeg.confidenceScore,
      "Plain factual sentence should score higher than literary sentence"
    );
  });

  test("Document statistics correctly recompute upon verification", () => {
    const dummyDoc: DocumentItem = {
      id: "doc_test",
      folderId: null,
      title: "Test Contract",
      sourceLang: "es",
      targetLang: "en",
      status: "needs_review",
      fileType: "manual",
      totalSegments: 2,
      flaggedSegments: 1,
      verifiedSegments: 0,
      averageConfidence: 0.70,
      isFavorite: false,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      segments: [
        {
          id: "s1",
          order: 1,
          sourceText: "Sentence 1",
          targetText: "Sentence 1 target",
          originalAiText: "Sentence 1 target",
          confidenceScore: 0.95,
          isFlagged: false,
          isHumanVerified: false,
          alternatives: [],
        },
        {
          id: "s2",
          order: 2,
          sourceText: "Sentence 2 idiom",
          targetText: "Sentence 2 target",
          originalAiText: "Sentence 2 target",
          confidenceScore: 0.45,
          isFlagged: true,
          flagReason: "Idiom detected",
          isHumanVerified: false,
          alternatives: [],
        },
      ],
    };

    // Initial state: needs_review with 1 flag
    let stats = recomputeDocumentStats(dummyDoc);
    assert.strictEqual(stats.status, "needs_review");
    assert.strictEqual(stats.flaggedSegments, 1);
    assert.strictEqual(stats.verifiedSegments, 0);
    assert.strictEqual(stats.averageConfidence, 0.7);

    // Verify segment 2 (the flagged one)
    dummyDoc.segments[1].isHumanVerified = true;
    dummyDoc.segments[1].isFlagged = false;
    stats = recomputeDocumentStats(dummyDoc);
    assert.strictEqual(stats.flaggedSegments, 0);
    assert.strictEqual(stats.verifiedSegments, 1);
    assert.strictEqual(stats.status, "translating");

    // Verify segment 1 as well
    dummyDoc.segments[0].isHumanVerified = true;
    stats = recomputeDocumentStats(dummyDoc);
    assert.strictEqual(stats.flaggedSegments, 0);
    assert.strictEqual(stats.verifiedSegments, 2);
    assert.strictEqual(stats.status, "completed");
  });

  test("Cohesive document assembler preserves paragraphs and custom compiled edits", () => {
    const source = `Primera oración del párrafo uno. Segunda oración del párrafo uno.

Primera oración del párrafo dos.`;
    const drafts = segmentText(source, "es");
    assert.strictEqual(drafts.length, 3);
    assert.strictEqual(drafts[0].paragraphIndex, 0);
    assert.strictEqual(drafts[1].paragraphIndex, 0);
    assert.strictEqual(drafts[2].paragraphIndex, 1);

    const doc: DocumentItem = {
      id: "doc_cohesive",
      folderId: null,
      title: "Cohesive Doc",
      sourceLang: "es",
      targetLang: "en",
      status: "translating",
      fileType: "manual",
      totalSegments: 3,
      flaggedSegments: 0,
      verifiedSegments: 0,
      averageConfidence: 0.88,
      isFavorite: false,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      segments: [
        {
          id: "s1",
          order: 1,
          paragraphIndex: 0,
          sourceText: drafts[0].sourceText,
          targetText: "First sentence of paragraph one.",
          originalAiText: "First sentence of paragraph one.",
          confidenceScore: 0.9,
          isFlagged: false,
          isHumanVerified: false,
          alternatives: [],
        },
        {
          id: "s2",
          order: 2,
          paragraphIndex: 0,
          sourceText: drafts[1].sourceText,
          targetText: "Second sentence of paragraph one.",
          originalAiText: "Second sentence of paragraph one.",
          confidenceScore: 0.88,
          isFlagged: false,
          isHumanVerified: false,
          alternatives: [],
        },
        {
          id: "s3",
          order: 3,
          paragraphIndex: 1,
          sourceText: drafts[2].sourceText,
          targetText: "First sentence of paragraph two.",
          originalAiText: "First sentence of paragraph two.",
          confidenceScore: 0.86,
          isFlagged: false,
          isHumanVerified: false,
          alternatives: [],
        },
      ],
    };

    const assembled = assembleDocumentText(doc.segments, "targetText");
    assert.strictEqual(
      assembled,
      "First sentence of paragraph one. Second sentence of paragraph one.\n\nFirst sentence of paragraph two."
    );
    assert.strictEqual(getCohesiveTargetText(doc), assembled);

    doc.compiledTargetText = "Custom cohesive full-document edit.";
    assert.strictEqual(getCohesiveTargetText(doc), "Custom cohesive full-document edit.");
  });
});
