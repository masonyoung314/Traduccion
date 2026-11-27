import { DocumentItem, Segment } from "../../types";

/**
 * Reassembles segments into cohesive prose, grouping sentences by paragraphIndex
 * when available and joining sentences within a paragraph with a single space.
 */
export function assembleDocumentText(
  segments: Segment[],
  field: "sourceText" | "targetText"
): string {
  if (segments.length === 0) return "";

  const ordered = [...segments].sort((a, b) => a.order - b.order);
  const paragraphs: string[] = [];
  let currentParagraphParts: string[] = [];
  let currentParagraphIdx: number | undefined = ordered[0].paragraphIndex;

  for (const seg of ordered) {
    const text = seg[field].trim();
    if (!text) continue;

    if (
      seg.paragraphIndex !== undefined &&
      currentParagraphIdx !== undefined &&
      seg.paragraphIndex !== currentParagraphIdx
    ) {
      if (currentParagraphParts.length > 0) {
        paragraphs.push(currentParagraphParts.join(" "));
        currentParagraphParts = [];
      }
      currentParagraphIdx = seg.paragraphIndex;
    }

    currentParagraphParts.push(text);
  }

  if (currentParagraphParts.length > 0) {
    paragraphs.push(currentParagraphParts.join(" "));
  }

  return paragraphs.join("\n\n");
}

/**
 * Returns the translator's cohesive full-document target text if edited directly,
 * or assembles it live from the individual segments.
 */
export function getCohesiveTargetText(doc: DocumentItem): string {
  if (doc.compiledTargetText !== undefined) {
    return doc.compiledTargetText;
  }
  return assembleDocumentText(doc.segments, "targetText");
}

export type ExportFormat = "txt" | "markdown" | "bilingual_markdown" | "json";

/**
 * Generates and triggers browser download of the translated document
 */
export function exportDocument(doc: DocumentItem, format: ExportFormat) {
  let content = "";
  let mimeType = "text/plain";
  let extension = "txt";
  const cohesiveTarget = getCohesiveTargetText(doc);

  if (format === "txt") {
    content = cohesiveTarget;
    mimeType = "text/plain;charset=utf-8";
    extension = "txt";
  } else if (format === "markdown") {
    content = `# ${doc.title}\n\n${cohesiveTarget}\n`;
    mimeType = "text/markdown;charset=utf-8";
    extension = "md";
  } else if (format === "bilingual_markdown") {
    content =
      `# ${doc.title}\n\n` +
      `**Source Language**: ${doc.sourceLang.toUpperCase()} | **Target Language**: ${doc.targetLang.toUpperCase()}\n` +
      `**Average Confidence**: ${Math.round(doc.averageConfidence * 100)}%\n\n---\n\n` +
      doc.segments
        .map(
          (s) =>
            `### Segment ${s.order}\n**Source**: ${s.sourceText}\n\n**Target**: ${s.targetText}\n\n*Confidence: ${Math.round(s.confidenceScore * 100)}%*`
        )
        .join("\n\n---\n\n");
    mimeType = "text/markdown;charset=utf-8";
    extension = "md";
  } else if (format === "json") {
    const exportPayload = {
      title: doc.title,
      sourceLanguage: doc.sourceLang,
      targetLanguage: doc.targetLang,
      status: doc.status,
      averageConfidence: doc.averageConfidence,
      totalSegments: doc.totalSegments,
      flaggedSegments: doc.flaggedSegments,
      verifiedSegments: doc.verifiedSegments,
      exportedAt: new Date().toISOString(),
      cohesiveTargetText: cohesiveTarget,
      segments: doc.segments.map((s) => ({
        order: s.order,
        paragraphIndex: s.paragraphIndex,
        source: s.sourceText,
        target: s.targetText,
        confidenceScore: s.confidenceScore,
        isHumanVerified: s.isHumanVerified,
        isFlagged: s.isFlagged,
        flagReason: s.flagReason,
        alternatives: s.alternatives,
      })),
    };
    content = JSON.stringify(exportPayload, null, 2);
    mimeType = "application/json;charset=utf-8";
    extension = "json";
  }

  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `${doc.title.replace(/\s+/g, "_")}_${doc.targetLang}.${extension}`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
