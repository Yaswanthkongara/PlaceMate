const resumeLimit = 5 * 1024 * 1024;
const base64Limit = 4 * Math.ceil(resumeLimit / 3);
const pdfHeader = Buffer.from("%PDF-");
const zipLocalHeader = 0x04034b50;
const zipCentralHeader = 0x02014b50;
const zipDirectoryEnd = 0x06054b50;
const wordEntries = ["[Content_Types].xml", "word/document.xml"];

function uploadName(name) {
  const localName = name.toWellFormed().split(/[\\/]/).at(-1).trim();
  const extension = localName.match(/\.(?:pdf|docx)$/i)?.[0];
  if (!extension) return null;
  const safeStem = Array.from(localName.slice(0, -extension.length)
    .replace(/[\u0000-\u001f\u007f\u202a-\u202e\u2066-\u2069]/g, "_")).slice(0, 120).join("").trim();
  return `${safeStem || "resume"}${extension}`;
}

function hasLocalZipEntry(bytes, centralOffset, centralStart, name) {
  const localOffset = bytes.readUInt32LE(centralOffset + 42);
  const compressedSize = bytes.readUInt32LE(centralOffset + 20);
  const uncompressedSize = bytes.readUInt32LE(centralOffset + 24);
  const method = bytes.readUInt16LE(centralOffset + 10);
  if (!compressedSize || !uncompressedSize || ![0, 8].includes(method)
    || (bytes.readUInt16LE(centralOffset + 8) & 1) || localOffset + 30 > centralStart
    || bytes.readUInt32LE(localOffset) !== zipLocalHeader) return false;

  const nameStart = localOffset + 30;
  const nameEnd = nameStart + bytes.readUInt16LE(localOffset + 26);
  const dataStart = nameEnd + bytes.readUInt16LE(localOffset + 28);
  return dataStart + compressedSize <= centralStart
    && bytes.toString("utf8", nameStart, nameEnd) === name;
}

function hasWordEntries(bytes) {
  if (bytes.length < 22 || bytes.readUInt32LE(0) !== zipLocalHeader) return false;
  const earliestEnd = Math.max(0, bytes.length - 22 - 0xffff);
  for (let end = bytes.length - 22; end >= earliestEnd; end--) {
    if (bytes.readUInt32LE(end) !== zipDirectoryEnd || end + 22 + bytes.readUInt16LE(end + 20) !== bytes.length) continue;
    const entryCount = bytes.readUInt16LE(end + 10);
    const centralStart = bytes.readUInt32LE(end + 16);
    if (bytes.readUInt32LE(end + 4) !== 0 || bytes.readUInt16LE(end + 8) !== entryCount
      || centralStart + bytes.readUInt32LE(end + 12) !== end) continue;

    const seen = new Set();
    let offset = centralStart;
    for (let index = 0; index < entryCount; index++) {
      if (offset + 46 > end || bytes.readUInt32LE(offset) !== zipCentralHeader) return false;
      const nameStart = offset + 46;
      const nameEnd = nameStart + bytes.readUInt16LE(offset + 28);
      const nextEntry = nameEnd + bytes.readUInt16LE(offset + 30) + bytes.readUInt16LE(offset + 32);
      if (nextEntry > end) return false;
      const name = bytes.toString("utf8", nameStart, nameEnd);
      if (wordEntries.includes(name) && hasLocalZipEntry(bytes, offset, centralStart, name)) seen.add(name);
      offset = nextEntry;
    }
    return offset === end && seen.size === wordEntries.length;
  }
  return false;
}

async function prepareResume(file) {
  const name = uploadName(file.name);
  if (!name) return null;
  const bytes = Buffer.from(await file.arrayBuffer());
  const valid = name.toLowerCase().endsWith(".pdf")
    ? bytes.subarray(0, pdfHeader.length).equals(pdfHeader)
    : hasWordEntries(bytes);
  return valid ? { name, content: bytes.toString("base64") } : null;
}

function isSavedResume(resume) {
  return resume && typeof resume.name === "string" && uploadName(resume.name) === resume.name
    && typeof resume.content === "string" && resume.content.length >= 4
    && resume.content.length <= base64Limit && resume.content.length % 4 === 0;
}

function attachment(response, resume) {
  const bytes = Buffer.from(resume.content, "base64");
  const asciiName = resume.name.replace(/[^\x20-\x7e]|["\\]/g, "_");
  const encodedName = encodeURIComponent(resume.name).replace(/['()*]/g, character =>
    `%${character.charCodeAt(0).toString(16).toUpperCase()}`);
  response.writeHead(200, {
    "Content-Type": "application/octet-stream",
    "Content-Disposition": `attachment; filename="${asciiName}"; filename*=UTF-8''${encodedName}`,
    "Content-Length": bytes.length,
    "Cache-Control": "no-store",
    "X-Content-Type-Options": "nosniff",
    "Cross-Origin-Resource-Policy": "same-origin",
  }).end(bytes);
}

module.exports = { resumeLimit, prepareResume, isSavedResume, attachment };
