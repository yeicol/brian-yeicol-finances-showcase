import { gunzipSync } from 'node:zlib';
import { describe, expect, it } from 'vitest';
import {
  BackupFileError,
  deriveKey,
  openBackup,
  readHeader,
  sealBackup,
  TEST_SCRYPT,
  type BackupKey,
} from './backup-file.ts';

const CONTENTS = JSON.stringify({
  data: { products: [{ name: 'Made-up savings account', openingBalanceMinor: '123456789' }] },
});

async function key(passphrase = 'correct horse battery', salt?: Buffer): Promise<BackupKey> {
  return deriveKey(passphrase, salt, TEST_SCRYPT);
}

describe('backup file layout (spec 012 plan, decision 3)', () => {
  it('012 AC22: without the key no name or amount can be read, and no secret is inside', async () => {
    const passphrase = 'correct horse battery';
    const sealed = sealBackup(Buffer.from(CONTENTS), await key(passphrase));
    const text = sealed.toString('latin1');
    for (const secret of ['Made-up', 'savings', '123456789', passphrase]) expect(text).not.toContain(secret);
    // Not a gzip either: the compressed contents are encrypted.
    expect(() => gunzipSync(sealed)).toThrow();
  });

  it('opens with the same passphrase and gives the contents back', async () => {
    const sealed = sealBackup(Buffer.from(CONTENTS), await key());
    const header = readHeader(sealed);
    const again = await deriveKey('correct horse battery', header.salt, header.params);
    expect(openBackup(sealed, again).toString()).toBe(CONTENTS);
  });

  it('012 AC39: a wrong passphrase is refused', async () => {
    const sealed = sealBackup(Buffer.from(CONTENTS), await key());
    const header = readHeader(sealed);
    const wrong = await deriveKey('another passphrase!', header.salt, header.params);
    expect(() => openBackup(sealed, wrong)).toThrow(new BackupFileError('cannot_open'));
  });

  it('012 AC39: a changed byte anywhere, a cut file or another file is refused', async () => {
    const remembered = await key();
    const sealed = sealBackup(Buffer.from(CONTENTS), remembered);
    for (const position of [0, 7, 12, 30, 40, sealed.length - 1]) {
      const changed = Buffer.from(sealed);
      changed[position] = (changed[position] ?? 0) ^ 1;
      expect(() => {
        openBackup(changed, remembered);
      }).toThrow(BackupFileError);
    }
    expect(() => openBackup(sealed.subarray(0, 50), remembered)).toThrow(BackupFileError);
    expect(() => readHeader(Buffer.from('not a backup at all, just text'))).toThrow(new BackupFileError('damaged'));
  });

  it('every file has its own nonce: the same contents seal differently', async () => {
    const remembered = await key();
    expect(sealBackup(Buffer.from(CONTENTS), remembered).equals(sealBackup(Buffer.from(CONTENTS), remembered))).toBe(
      false,
    );
  });

  it('012 R22: the header names the salt, so the remembered key is chosen only when it matches', async () => {
    const remembered = await key();
    const sealed = sealBackup(Buffer.from(CONTENTS), remembered);
    expect(readHeader(sealed).salt.equals(remembered.salt)).toBe(true);
    const other = await key('a different passphrase');
    expect(readHeader(sealBackup(Buffer.from(CONTENTS), other)).salt.equals(remembered.salt)).toBe(false);
  });

  it('refuses key settings far beyond ours, so a crafted file cannot exhaust the PC', async () => {
    const sealed = sealBackup(Buffer.from(CONTENTS), await key());
    const crafted = Buffer.from(sealed);
    crafted[7] = 30; // log2 N = 30
    expect(() => readHeader(crafted)).toThrow(new BackupFileError('damaged'));
  });

  it('the real settings use scrypt N = 2^17, r = 8, p = 1, within the memory Node allows', async () => {
    const { SCRYPT } = await import('./backup-file.ts');
    expect(SCRYPT).toEqual({ log2N: 17, r: 8, p: 1 });
    const real = await deriveKey('correct horse battery', undefined, SCRYPT);
    expect(real.key).toHaveLength(32);
  });
});
