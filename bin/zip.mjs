// Minimal ZIP writer, so the package keeps having no runtime dependencies.
// The output depends only on names and contents (fixed timestamp, no file
// attributes of the machine): packing the same build twice with the same
// Node version gives the same checksum.
import { Buffer } from 'node:buffer'
import { crc32, deflateRawSync } from 'node:zlib'

const DOS_DATE = 0x21 // 1980-01-01, the earliest date ZIP knows
const UTF8_NAMES = 0x0800
const VERSION = 20 // 2.0: folders and deflate
const MADE_BY_UNIX = 3 << 8
const FILE_MODE = (0o100644 << 16) >>> 0

/**
 * @param {{ name: string, data: Uint8Array }[]} files names with `/` as separator
 * @returns {Buffer} the ZIP archive
 */
export function createZip(files) {
  const parts = []
  const directory = []
  let offset = 0
  for (const { name, data } of [...files].sort((a, b) => (a.name < b.name ? -1 : 1))) {
    const nameBytes = Buffer.from(name, 'utf8')
    const deflated = deflateRawSync(data, { level: 9 })
    const stored = deflated.length >= data.length
    const body = stored ? data : deflated

    // Fields shared by the local header and the directory entry
    const fields = Buffer.alloc(26)
    fields.writeUInt16LE(VERSION, 0)
    fields.writeUInt16LE(UTF8_NAMES, 2)
    fields.writeUInt16LE(stored ? 0 : 8, 4)
    fields.writeUInt16LE(0, 6) // time
    fields.writeUInt16LE(DOS_DATE, 8)
    fields.writeUInt32LE(crc32(data), 10)
    fields.writeUInt32LE(body.length, 14)
    fields.writeUInt32LE(data.length, 18)
    fields.writeUInt16LE(nameBytes.length, 22)
    fields.writeUInt16LE(0, 24) // extra field

    parts.push(Buffer.from('PK\x03\x04', 'latin1'), fields, nameBytes, body)

    const head = Buffer.alloc(6)
    head.write('PK\x01\x02', 0, 'latin1')
    head.writeUInt16LE(MADE_BY_UNIX | VERSION, 4)
    const tail = Buffer.alloc(14) // comment, disk and internal attributes stay 0
    tail.writeUInt32LE(FILE_MODE, 6)
    tail.writeUInt32LE(offset, 10)
    directory.push(head, fields, tail, nameBytes)

    offset += 4 + fields.length + nameBytes.length + body.length
  }

  const directoryBytes = Buffer.concat(directory)
  const end = Buffer.alloc(22)
  end.write('PK\x05\x06', 0, 'latin1')
  end.writeUInt16LE(files.length, 8)
  end.writeUInt16LE(files.length, 10)
  end.writeUInt32LE(directoryBytes.length, 12)
  end.writeUInt32LE(offset, 16)
  return Buffer.concat([...parts, directoryBytes, end])
}
