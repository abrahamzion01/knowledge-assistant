/**
 * Extracts plain text from a file buffer based on its extension.
 * Supported: pdf, docx, txt, md/markdown.
 */
export async function extractText(
  fileName: string,
  buffer: Buffer
): Promise<string> {
  const ext = fileName.toLowerCase().split(".").pop() ?? "";

  switch (ext) {
    case "pdf": {
      const { PDFParse } = await import("pdf-parse");
      const parser = new PDFParse({ data: new Uint8Array(buffer) });
      try {
        const result = await parser.getText();
        return result.text;
      } finally {
        await parser.destroy();
      }
    }

    case "docx": {
      const mammoth = await import("mammoth");
      const result = await mammoth.extractRawText({ buffer });
      return result.value;
    }

    case "txt":
    case "md":
    case "markdown":
    case "text":
      return buffer.toString("utf8");

    default:
      throw new Error(
        `Unsupported file type ".${ext}". Supported: pdf, docx, txt, md`
      );
  }
}
