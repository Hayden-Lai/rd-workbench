import { promises as dns } from 'node:dns';
import { isIP } from 'node:net';

import { AppError } from '../../../common/errors/app-error';

export type DnsLookup = (
  hostname: string,
) => Promise<Array<{ address: string; family: number }>>;

const defaultDnsLookup: DnsLookup = async (hostname) => {
  const records = await dns.lookup(hostname, { all: true });
  return records.map((record) => ({
    address: record.address,
    family: record.family,
  }));
};

function isForbiddenIpv4(address: string): boolean {
  const parts = address.split('.').map(Number);
  if (parts.length !== 4 || parts.some((part) => Number.isNaN(part))) {
    return true;
  }
  const [a, b] = parts as [number, number, number, number];
  return (
    a === 127 ||
    a === 10 ||
    a === 0 ||
    (a === 172 && b >= 16 && b <= 31) ||
    (a === 192 && b === 168) ||
    (a === 169 && b === 254)
  );
}

function isForbiddenIpv6(address: string): boolean {
  const normalized = address.toLowerCase().split('%')[0] ?? '';
  if (normalized === '::1' || normalized === '::') return true;
  if (normalized.startsWith('::ffff:')) {
    return isForbiddenIpv4(normalized.slice('::ffff:'.length));
  }
  const firstGroup = normalized.split(':')[0] ?? '';
  const value = Number.parseInt(firstGroup || '0', 16);
  if (Number.isNaN(value)) return true;
  return (
    (value >= 0xfe80 && value <= 0xfebf) ||
    (value >= 0xfc00 && value <= 0xfdff)
  );
}

function isForbiddenAddress(address: string): boolean {
  const version = isIP(address);
  if (version === 4) return isForbiddenIpv4(address);
  if (version === 6) return isForbiddenIpv6(address);
  return true;
}

export async function validateBaseUrl(
  baseUrl: string,
  lookup: DnsLookup = defaultDnsLookup,
): Promise<void> {
  let parsed: URL;
  try {
    parsed = new URL(baseUrl);
  } catch {
    throw new AppError(
      'VALIDATION_FAILED',
      'Base URL 不允许访问内网或非 HTTPS 地址',
    );
  }
  if (parsed.protocol !== 'https:') {
    throw new AppError(
      'VALIDATION_FAILED',
      'Base URL 不允许访问内网或非 HTTPS 地址',
    );
  }
  const hostname = parsed.hostname.replace(/^\[|\]$/g, '').toLowerCase();
  if (
    hostname === 'localhost' ||
    hostname.endsWith('.local') ||
    hostname === ''
  ) {
    throw new AppError(
      'VALIDATION_FAILED',
      'Base URL 不允许访问内网或非 HTTPS 地址',
    );
  }
  if (isIP(hostname) !== 0) {
    if (isForbiddenAddress(hostname)) {
      throw new AppError(
        'VALIDATION_FAILED',
        'Base URL 不允许访问内网或非 HTTPS 地址',
      );
    }
    return;
  }
  try {
    const records = await lookup(hostname);
    if (records.length === 0) {
      throw new AppError(
        'VALIDATION_FAILED',
        'Base URL 不允许访问内网或非 HTTPS 地址',
      );
    }
    for (const record of records) {
      if (isForbiddenAddress(record.address)) {
        throw new AppError(
          'VALIDATION_FAILED',
          'Base URL 不允许访问内网或非 HTTPS 地址',
        );
      }
    }
  } catch (cause) {
    if (cause instanceof AppError) throw cause;
    throw new AppError(
      'VALIDATION_FAILED',
      'Base URL 不允许访问内网或非 HTTPS 地址',
    );
  }
}
