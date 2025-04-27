declare module 'pdf2md' {
  /**
   * Converts PDF buffer to markdown
   * @param buffer PDF file buffer
   */
  export function pdf2md(buffer: Buffer): Promise<string>;
} 