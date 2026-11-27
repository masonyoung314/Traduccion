export interface SourceSegmentDraft {
  order: number;
  paragraphIndex?: number;
  sourceText: string;
}

/**
 * Splits raw source text or document content into semantic segments (sentences/clauses)
 * using Intl.Segmenter with fallback splitting, preserving paragraph indices.
 */
export function segmentText(rawText: string, locale: string = "es"): SourceSegmentDraft[] {
  if (!rawText || rawText.trim().length === 0) {
    return [];
  }

  // First break into paragraph blocks
  const paragraphs = rawText.split(/\n\s*\n/);
  const drafts: SourceSegmentDraft[] = [];
  let currentOrder = 1;
  let paragraphIndex = 0;

  for (const para of paragraphs) {
    const cleanPara = para.trim();
    if (!cleanPara) continue;

    try {
      const segmenter = new Intl.Segmenter(locale === "auto" ? "es" : locale, {
        granularity: "sentence",
      });

      const iterator = segmenter.segment(cleanPara)[Symbol.iterator]();
      let item = iterator.next();

      while (!item.done) {
        const sentence = item.value.segment.trim();
        if (sentence.length > 0) {
          drafts.push({
            order: currentOrder++,
            paragraphIndex,
            sourceText: sentence,
          });
        }
        item = iterator.next();
      }
    } catch {
      // Fallback: regex split on standard punctuation
      const sentences = cleanPara.split(/(?<=[.?!;])\s+/);
      for (const s of sentences) {
        const trimmed = s.trim();
        if (trimmed.length > 0) {
          drafts.push({
            order: currentOrder++,
            paragraphIndex,
            sourceText: trimmed,
          });
        }
      }
    }

    paragraphIndex++;
  }

  // Safety fallback if no segments were created
  if (drafts.length === 0 && rawText.trim().length > 0) {
    drafts.push({
      order: 1,
      paragraphIndex: 0,
      sourceText: rawText.trim(),
    });
  }

  return drafts;
}
