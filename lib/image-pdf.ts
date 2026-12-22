/** Embed a JPEG as a single-page PDF with byte-accurate cross-reference offsets. */
export function createImagePdf(
  jpeg: ArrayBuffer,
  imageWidth: number,
  imageHeight: number,
  pageWidth: number,
  pageHeight: number,
): Blob {
  const encoder = new TextEncoder();
  const parts: BlobPart[] = [];
  const offsets: number[] = [0];
  let byteLength = 0;

  function append(part: string | ArrayBuffer) {
    const bytes = typeof part === "string" ? encoder.encode(part) : part;
    parts.push(bytes);
    byteLength += bytes.byteLength;
  }

  function object(id: number, body: string, stream?: ArrayBuffer | string) {
    offsets[id] = byteLength;
    append(`${id} 0 obj\n${body}\n`);
    if (stream !== undefined) {
      append("stream\n");
      append(stream);
      append("\nendstream\n");
    }
    append("endobj\n");
  }

  const width = pageWidth.toFixed(2);
  const height = pageHeight.toFixed(2);
  const content = `q\n${width} 0 0 ${height} 0 0 cm\n/Tree Do\nQ\n`;
  append("%PDF-1.4\n");
  object(1, "<< /Type /Catalog /Pages 2 0 R >>");
  object(2, "<< /Type /Pages /Kids [3 0 R] /Count 1 >>");
  object(
    3,
    `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${width} ${height}] /Resources << /XObject << /Tree 4 0 R >> >> /Contents 5 0 R >>`,
  );
  object(
    4,
    `<< /Type /XObject /Subtype /Image /Width ${imageWidth} /Height ${imageHeight} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${jpeg.byteLength} >>`,
    jpeg,
  );
  object(5, `<< /Length ${encoder.encode(content).byteLength} >>`, content);

  const xref = byteLength;
  append(`xref\n0 ${offsets.length}\n0000000000 65535 f \n`);
  for (const offset of offsets.slice(1))
    append(`${String(offset).padStart(10, "0")} 00000 n \n`);
  append(
    `trailer\n<< /Size ${offsets.length} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF\n`,
  );
  return new Blob(parts, { type: "application/pdf" });
}
