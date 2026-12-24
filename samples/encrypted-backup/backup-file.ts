import { createCipheriv, createDecipheriv, randomBytes, scrypt } from 'node:crypto';

// Spec 012 plan, decision 3: the layout of a backup file, built with Node's own crypto.
//
//   "FINBAK" | layout version | log2 N | r | p | salt (16) | nonce (12) | encrypted contents | seal (16)
//
// scrypt turns the passphrase into a 256-bit key; AES-256-GCM encrypts the contents and seals the whole file, the
// header too (it is the "additional data"), so any changed byte is detected.

const MAGIC = Buffer.from('FINBAK', 'latin1');
const LAYOUT_VERSION = 1;
const SALT_BYTES = 16;
const NONCE_BYTES = 12;
const SEAL_BYTES = 16;
const HEADER_BYTES = MAGIC.length + 4 + SALT_BYTES + NONCE_BYTES;

export interface ScryptParams {
  /** N is 2 to this power. */
  readonly log2N: number;
  readonly r: number;
  readonly p: number;
}

/** About 128 MB of memory and a fraction of a second per try (plan, decision 3). */
export const SCRYPT: ScryptParams = { log2N: 17, r: 8, p: 1 };
/** Tests only: quick settings. Files record their settings, so they still open. */
export const TEST_SCRYPT: ScryptParams = { log2N: 10, r: 8, p: 1 };

/** A file asking for more than this is refused before any work (a crafted file must not exhaust the PC). */
const MAX = { log2N: 20, r: 16, p: 4 };

/** A key made from a passphrase, with the salt and settings that made it. The salt names the key in every file. */
export interface BackupKey {
  readonly salt: Buffer;
  readonly params: ScryptParams;
  readonly key: Buffer;
}

export type BackupFileErrorCode = 'damaged' | 'cannot_open';

/** `damaged`: not a backup file of ours. `cannot_open`: the key is wrong or the file was changed (they look the same). */
export class BackupFileError extends Error {
  readonly code: BackupFileErrorCode;

  constructor(code: BackupFileErrorCode) {
    super(code);
    this.code = code;
  }
}

/** Derives a key; a new random salt when none is given. Runs off the main thread (Node's scrypt is asynchronous). */
export function deriveKey(passphrase: string, salt?: Buffer, params: ScryptParams = SCRYPT): Promise<BackupKey> {
  const useSalt = salt ?? randomBytes(SALT_BYTES);
  const N = 2 ** params.log2N;
  return new Promise((resolve, reject) => {
    scrypt(
      passphrase.normalize('NFC'),
      useSalt,
      32,
      { N, r: params.r, p: params.p, maxmem: 256 * N * params.r + 1024 * 1024 },
      (error, key) => {
        if (error) reject(error);
        else resolve({ salt: useSalt, params, key });
      },
    );
  });
}

export interface BackupHeader {
  readonly params: ScryptParams;
  readonly salt: Buffer;
}

/** Reads the header without the key: which salt and settings the file needs. */
export function readHeader(bytes: Buffer): BackupHeader {
  if (bytes.length < HEADER_BYTES + SEAL_BYTES || !bytes.subarray(0, MAGIC.length).equals(MAGIC)) {
    throw new BackupFileError('damaged');
  }
  let at = MAGIC.length;
  const layout = bytes[at++];
  const log2N = bytes[at++] ?? 0;
  const r = bytes[at++] ?? 0;
  const p = bytes[at++] ?? 0;
  if (layout !== LAYOUT_VERSION || log2N < 1 || log2N > MAX.log2N || r < 1 || r > MAX.r || p < 1 || p > MAX.p) {
    throw new BackupFileError('damaged');
  }
  return { params: { log2N, r, p }, salt: Buffer.from(bytes.subarray(at, at + SALT_BYTES)) };
}

/** Encrypts and seals `contents` with `key`; a new random nonce every time. */
export function sealBackup(contents: Buffer, key: BackupKey): Buffer {
  const nonce = randomBytes(NONCE_BYTES);
  const header = Buffer.concat([
    MAGIC,
    Buffer.from([LAYOUT_VERSION, key.params.log2N, key.params.r, key.params.p]),
    key.salt,
    nonce,
  ]);
  const cipher = createCipheriv('aes-256-gcm', key.key, nonce);
  cipher.setAAD(header);
  const encrypted = Buffer.concat([cipher.update(contents), cipher.final()]);
  return Buffer.concat([header, encrypted, cipher.getAuthTag()]);
}

/** Opens a sealed file with `key`. Throws `BackupFileError` when it is not ours, the key is wrong or a byte changed. */
export function openBackup(bytes: Buffer, key: BackupKey): Buffer {
  readHeader(bytes);
  const header = bytes.subarray(0, HEADER_BYTES);
  const nonce = header.subarray(HEADER_BYTES - NONCE_BYTES);
  const encrypted = bytes.subarray(HEADER_BYTES, bytes.length - SEAL_BYTES);
  const seal = bytes.subarray(bytes.length - SEAL_BYTES);
  try {
    const decipher = createDecipheriv('aes-256-gcm', key.key, nonce);
    decipher.setAAD(header);
    decipher.setAuthTag(seal);
    return Buffer.concat([decipher.update(encrypted), decipher.final()]);
  } catch {
    throw new BackupFileError('cannot_open');
  }
}
