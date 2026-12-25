const PDF_MAX_BYTES = 20 << 20

export const pdfProblem = (file: Pick<File, 'name' | 'type' | 'size'>): string | null => {
  if (file.type !== 'application/pdf' && !file.name.toLowerCase().endsWith('.pdf')) return 'PDF 파일만 올릴 수 있어요.'
  if (file.size === 0) return '내용이 없는 파일이에요. 다른 파일을 골라 주세요.'
  if (file.size > PDF_MAX_BYTES) return 'PDF는 20MB까지 올릴 수 있어요.'
  return null
}
