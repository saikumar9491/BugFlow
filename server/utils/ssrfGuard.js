import dns from 'dns/promises';
import net from 'net';
import { AppError } from '../utils/AppError.js';

function isPrivateIPv4(ip) {
  const parts = ip.split('.').map(Number);
  if (parts.length !== 4 || parts.some((n) => Number.isNaN(n) || n < 0 || n > 255)) {
    return true;
  }
  const [a, b] = parts;
  if (a === 0) return true;                          // 0.0.0.0/8
  if (a === 10) return true;                         // 10.0.0.0/8
  if (a === 127) return true;                        // 127.0.0.0/8 (loopback)
  if (a === 169 && b === 254) return true;           // 169.254.0.0/16 (link-local / cloud metadata)
  if (a === 172 && b >= 16 && b <= 31) return true;  // 172.16.0.0/12
  if (a === 192 && b === 168) return true;           // 192.168.0.0/16
  if (a === 100 && b >= 64 && b <= 127) return true; // 100.64.0.0/10 (CGNAT)
  return false;
}

function isPrivateIPv6(ip) {
  const normalized = ip.toLowerCase();
  if (normalized === '::1' || normalized === '::') return true;
  if (normalized.startsWith('fc') || normalized.startsWith('fd')) return true; // ULA
  if (normalized.startsWith('fe80:')) return true;                             // Link-local
  if (normalized.startsWith('::ffff:')) {
    return isPrivateIPv4(normalized.slice(7));
  }
  return false;
}

export function isBlockedIp(ip) {
  const version = net.isIP(ip);
  if (version === 4) return isPrivateIPv4(ip);
  if (version === 6) return isPrivateIPv6(ip);
  return true;
}

const BLOCKED_HOSTNAMES = new Set([
  'localhost',
  'localhost.localdomain',
  'metadata.google.internal',
  'metadata.goog',
]);

export async function assertSafeMonitorUrl(rawUrl, { resolveDns = true } = {}) {
  let parsed;
  try {
    parsed = new URL(rawUrl);
  } catch {
    throw new AppError('Invalid URL format.', 400);
  }

  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    throw new AppError('Only http:// and https:// URLs are allowed for monitoring.', 400);
  }

  if (parsed.username || parsed.password) {
    throw new AppError('URLs with embedded credentials are not allowed.', 400);
  }

  const host = parsed.hostname.toLowerCase().replace(/^\[|\]$/g, '');
  if (!host || BLOCKED_HOSTNAMES.has(host) || host.endsWith('.local') || host.endsWith('.internal')) {
    throw new AppError(
      'Monitoring private, localhost, or cloud metadata hosts is blocked for security.',
      400
    );
  }

  // Direct IP literal check
  if (net.isIP(host)) {
    if (isBlockedIp(host)) {
      throw new AppError(
        'Monitoring private, loopback, or link-local IP addresses is blocked.',
        400
      );
    }
    return parsed;
  }

  if (resolveDns) {
    let records;
    try {
      records = await dns.lookup(host, { all: true });
    } catch {
      throw new AppError(`Could not resolve hostname "${host}".`, 400);
    }
    for (const rec of records) {
      if (isBlockedIp(rec.address)) {
        throw new AppError(
          'Target hostname resolves to a private or restricted IP address.',
          400
        );
      }
    }
  }

  return parsed;
}
