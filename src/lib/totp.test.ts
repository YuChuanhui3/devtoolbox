import { describe, expect, it } from 'vitest';
import { textToBase32 } from './base32';
import { generateTotp, parseTotpInput } from './totp';

describe('TOTP', () => {
  it.each([
    ['SHA1', '12345678901234567890', '94287082', '07081804', '65353130'],
    ['SHA256', '12345678901234567890123456789012', '46119246', '68084774', '77737706'],
    ['SHA512', '1234567890123456789012345678901234567890123456789012345678901234', '90693936', '25091201', '47863826'],
  ])('matches RFC 6238 Appendix B with %s', (algorithm, secret, first, leadingZero, future) => {
    const key = textToBase32(secret);
    const config = parseTotpInput(`otpauth://totp/Test?secret=${key}&algorithm=${algorithm}&digits=8`);

    expect(generateTotp(config, Math.floor(59 / config.period))).toBe(first);
    expect(generateTotp(config, Math.floor(1111111109 / config.period))).toBe(leadingZero);
    expect(generateTotp(config, Math.floor(20000000000 / config.period))).toBe(future);
  });

  it('uses the default 6-digit, 30-second configuration for a raw key', () => {
    const secret = textToBase32('12345678901234567890').toLowerCase().replace(/(.{4})/g, '$1-');
    const config = parseTotpInput(secret);
    expect(config.period).toBe(30);
    expect(generateTotp(config, 1)).toBe('287082');
    expect(parseTotpInput(config.uri)).toEqual(config);
  });

  it('normalizes Base32 padding while retaining the provisioning label and settings', () => {
    const config = parseTotpInput('otpauth://totp/Example:alice?secret=mzxw6%3D%3D%3D&issuer=Example&period=45');
    const uri = new URL(config.uri);
    expect(config.period).toBe(45);
    expect(uri.pathname).toBe('/Example:alice');
    expect(uri.searchParams.get('issuer')).toBe('Example');
    expect(uri.searchParams.get('secret')).toBe('MZXW6');
  });

  it.each([
    '', 'A', 'MZXW7', 'MZXW6=', 'KEY0',
    'otpauth://hotp/Test?secret=MZXW6',
    'otpauth://totp/Test',
    'otpauth://totp/Test?secret=MZXW6&algorithm=MD5',
    'otpauth://totp/Test?secret=MZXW6&digits=7',
    'otpauth://totp/Test?secret=MZXW6&period=0',
    'otpauth://totp/Test?secret=MZXW6&period=1e2',
  ])('rejects invalid TOTP input %s', (input) => {
    expect(() => parseTotpInput(input)).toThrow();
  });
});
