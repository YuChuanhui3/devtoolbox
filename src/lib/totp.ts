import { hmac } from '@noble/hashes/hmac.js';
import { sha1 } from '@noble/hashes/legacy.js';
import { sha256, sha512 } from '@noble/hashes/sha2.js';
import { base32ToBytes, bytesToBase32 } from './base32';
import { ToolError } from './errors';

const ALGORITHMS = { SHA1: sha1, SHA256: sha256, SHA512: sha512 };

export interface TotpConfig {
  key: Uint8Array;
  algorithm: keyof typeof ALGORITHMS;
  digits: 6 | 8;
  period: number;
  uri: string;
}

export function parseTotpInput(input: string): TotpConfig {
  const value = input.trim();
  const isUri = /^otpauth:/i.test(value);
  let uri: URL;
  try {
    uri = new URL(isUri ? value : 'otpauth://totp/DevToolbox');
    if (uri.protocol !== 'otpauth:' || uri.hostname.toLowerCase() !== 'totp' ||
        uri.username || uri.password || uri.port || uri.pathname.length < 2) {
      throw new Error();
    }
  } catch {
    throw new ToolError({
      zh: '请输入有效的 otpauth://totp/ 链接。',
      en: 'Enter a valid otpauth://totp/ link.',
    });
  }

  const secret = (isUri ? uri.searchParams.get('secret') ?? '' : value)
    .replace(/[\s-]/g, '');
  const invalidSecret = {
    zh: '请输入完整的 Base32 密钥，使用字母 A–Z 和数字 2–7。',
    en: 'Enter a complete Base32 key using the letters A–Z and digits 2–7.',
  };
  if (!/^[A-Z2-7]+=*$/i.test(secret)) throw new ToolError(invalidSecret);
  const key = base32ToBytes(secret);
  const padded = bytesToBase32(key);
  const unpadded = padded.replace(/=+$/, '');
  if (!key.length || (secret.toUpperCase() !== padded && secret.toUpperCase() !== unpadded)) {
    throw new ToolError(invalidSecret);
  }

  const algorithm = (uri.searchParams.get('algorithm') ?? 'SHA1').toUpperCase();
  const digits = uri.searchParams.get('digits') ?? '6';
  const periodText = uri.searchParams.get('period') ?? '30';
  const period = Number(periodText);
  if ((algorithm !== 'SHA1' && algorithm !== 'SHA256' && algorithm !== 'SHA512') ||
      (digits !== '6' && digits !== '8') ||
      !/^[0-9]+$/.test(periodText) || !Number.isSafeInteger(period) || period < 1) {
    throw new ToolError({
      zh: '请检查链接中的算法、位数和周期。支持 SHA1、SHA256、SHA512，6 位或 8 位，以及正整数秒。',
      en: 'Check the algorithm, digits, and period. Use SHA1, SHA256, or SHA512, 6 or 8 digits, and a positive period in seconds.',
    });
  }

  uri.searchParams.set('secret', unpadded);
  uri.hash = '';
  return { key, algorithm, digits: digits === '6' ? 6 : 8, period, uri: uri.toString() };
}

export function generateTotp(config: TotpConfig, counter: number): string {
  const message = new Uint8Array(8);
  new DataView(message.buffer).setBigUint64(0, BigInt(counter));
  const digest = hmac(ALGORITHMS[config.algorithm], config.key, message);
  const offset = digest[digest.length - 1] & 0x0f;
  const value = new DataView(digest.buffer, digest.byteOffset).getUint32(offset) & 0x7fffffff;
  return String(value % 10 ** config.digits).padStart(config.digits, '0');
}
