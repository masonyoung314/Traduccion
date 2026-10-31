import { FileType } from "../../types";
import mammoth from "mammoth";

export interface ParsedDocumentResult {
  text: string;
  fileType: FileType;
  title: string;
}

/**
 * Extracts plain text from an uploaded File object in the browser
 */
export async function parseUploadedFile(file: File): Promise<ParsedDocumentResult> {
  const extension = file.name.split(".").pop()?.toLowerCase() || "";
  let fileType: FileType = "manual";
  let extractedText = "";

  if (extension === "txt") {
    fileType = "txt";
    extractedText = await file.text();
  } else if (extension === "md" || extension === "markdown") {
    fileType = "markdown";
    extractedText = await file.text();
  } else if (extension === "srt") {
    fileType = "srt";
    const rawSrt = await file.text();
    extractedText = parseSrtText(rawSrt);
  } else if (extension === "docx") {
    fileType = "docx";
    try {
      const arrayBuffer = await file.arrayBuffer();
      const result = await mammoth.extractRawText({ arrayBuffer });
      extractedText = result.value;
    } catch (err) {
      console.error("Failed to parse docx:", err);
      extractedText = await file.text();
    }
  } else if (extension === "pdf") {
    fileType = "pdf";
    extractedText = await file.text();
  } else {
    // Default text fallback
    extractedText = await file.text();
  }

  // Clean title from file name without extension
  const cleanTitle = file.name.replace(/\.[^/.]+$/, "");

  return {
    text: extractedText,
    fileType,
    title: cleanTitle,
  };
}

/**
 * Strips numeric subtitle counter and timecodes from SRT files while preserving the lines
 */
function parseSrtText(srtContent: string): string {
  const lines = srtContent.split(/\r?\n/);
  const textLines: string[] = [];

  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed) continue;
    // Skip numeric indices (e.g. "1", "2")
    if (/^\d+$/.test(trimmed)) continue;
    // Skip timestamp lines (e.g. "00:01:20,000 --> 00:01:23,000")
    if (/-->/.test(trimmed)) continue;
    textLines.push(trimmed);
  }

  return textLines.join("\n");
}
