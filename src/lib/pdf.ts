export async function extractTextFromPDF(buffer: Buffer): Promise<string> {
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const pdfParse = require('pdf-parse')
  const fn = pdfParse.default ?? pdfParse
  const data = await fn(buffer)
  return data.text as string
}
