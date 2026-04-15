import { extractText, getDocumentProxy } from "unpdf"

export interface ParsedPDF {
  text: string
  pageCount: number
  pages: string[]
}

export async function parsePDF(buffer: Buffer): Promise<ParsedPDF> {
  const uint8 = new Uint8Array(buffer)

  const pdf = await getDocumentProxy(uint8)
  const pageCount = pdf.numPages

  // Extract text page by page
  const pages: string[] = []
  for (let i = 1; i <= pageCount; i++) {
    const page = await pdf.getPage(i)
    const textContent = await page.getTextContent()
    const pageText = textContent.items
      .map((item) => ("str" in item ? item.str : ""))
      .join(" ")
      .trim()

    if (pageText) {
      pages.push(pageText)
    }
  }

  // Fallback: use extractText if page-level extraction yielded nothing
  if (pages.length === 0) {
    const { text: textPages } = await extractText(uint8)
    const combined = textPages.join("\n").trim()
    if (combined) {
      pages.push(combined)
    }
  }

  const fullText = pages.join("\n\n")

  return {
    text: fullText,
    pageCount,
    pages,
  }
}
