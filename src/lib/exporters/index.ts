import { DocumentItem } from "../../types";

/**
 * Generates and triggers browser download of the translated document
 */
export function exportDocument(
  doc: DocumentItem,
  format: "txt" | "json" | "markdown"
) {
  let content = "";
  let mimeType = "text/plain";
  let extension = "txt";

  if (format === "txt") {
    content = doc.segments.map((s) => s.targetText).join("\n\n");
    mimeType = "text/plain;charset=utf-8";
    extension = "txt";
  } else if (format === "markdown") {
    content = `# ${doc.title}\n\n` +
      `**Source Language**: ${doc.sourceLang.toUpperCase()} | **Target Language**: ${doc.targetLang.toUpperCase()}\n` +
      `**Average Confidence**: ${Math.round(doc.averageConfidence * 100)}%\n\n---\n\n` +
      doc.segments.map((s) => `### Segment ${s.order}\n**Source**: ${s.sourceText}\n\n**Target**: ${s.targetText}\n\n*Confidence: ${Math.round(s.confidenceScore * 100)}%*`).join("\n\n---\n\n");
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
      segments: doc.segments.map((s) => ({
        order: s.order,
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
