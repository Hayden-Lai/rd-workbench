import { AppError } from '../../common/errors/app-error';

export const NORMAL_FILE_MAX = 20 * 1024 * 1024;
export const VIDEO_FILE_MAX = 100 * 1024 * 1024;

export const ALLOWED_MIMES: readonly string[] = [
  'image/jpeg',
  'image/png',
  'image/gif',
  'image/webp',
  'application/pdf',
  'text/plain',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'application/vnd.ms-excel',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  'application/vnd.ms-powerpoint',
  'application/vnd.openxmlformats-officedocument.presentationml.presentation',
  'video/mp4',
  'application/zip',
];

function hasPrefix(buffer: Buffer, prefix: number[]): boolean {
  if (
    !Buffer.isBuffer(buffer) ||
    !Array.isArray(prefix) ||
    buffer.length < prefix.length
  ) {
    return false;
  }
  return prefix.every((byte, index) => buffer[index] === byte);
}

export function matchesMagic(mime: string, buffer: Buffer): boolean {
  if (mime === 'text/plain') {
    // text/plain 无固定魔数，跳过魔数校验，空 buffer 也允许。
    return true;
  }
  if (!Buffer.isBuffer(buffer) || buffer.length === 0) {
    return false;
  }

  switch (mime) {
    case 'image/jpeg':
      return hasPrefix(buffer, [0xff, 0xd8, 0xff]);
    case 'image/png':
      return hasPrefix(buffer, [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
    case 'image/gif':
      return hasPrefix(buffer, [0x47, 0x49, 0x46, 0x38]);
    case 'image/webp':
      return (
        buffer.length >= 12 &&
        buffer.subarray(0, 4).toString('ascii') === 'RIFF' &&
        buffer.subarray(8, 12).toString('ascii') === 'WEBP'
      );
    case 'application/pdf':
      return hasPrefix(buffer, [0x25, 0x50, 0x44, 0x46]);
    case 'application/msword':
      return hasPrefix(buffer, [0xd0, 0xcf, 0x11, 0xe0, 0xa1, 0xb1, 0x1a, 0xe1]);
    case 'application/vnd.openxmlformats-officedocument.wordprocessingml.document':
      return hasPrefix(buffer, [0x50, 0x4b, 0x03, 0x04]);
    case 'application/vnd.ms-excel':
      return hasPrefix(buffer, [0xd0, 0xcf, 0x11, 0xe0, 0xa1, 0xb1, 0x1a, 0xe1]);
    case 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet':
      return hasPrefix(buffer, [0x50, 0x4b, 0x03, 0x04]);
    case 'application/vnd.ms-powerpoint':
      return hasPrefix(buffer, [0xd0, 0xcf, 0x11, 0xe0, 0xa1, 0xb1, 0x1a, 0xe1]);
    case 'application/vnd.openxmlformats-officedocument.presentationml.presentation':
      return hasPrefix(buffer, [0x50, 0x4b, 0x03, 0x04]);
    case 'video/mp4':
      return (
        hasPrefix(buffer, [0x00, 0x00, 0x00, 0x18, 0x66, 0x74, 0x79, 0x70]) ||
        hasPrefix(buffer, [0x00, 0x00, 0x00, 0x20, 0x66, 0x74, 0x79, 0x70])
      );
    case 'application/zip':
      return hasPrefix(buffer, [0x50, 0x4b, 0x03, 0x04]);
    default:
      return false;
  }
}

export function assertAllowedMime(mime: string): void {
  if (typeof mime !== 'string' || !ALLOWED_MIMES.includes(mime)) {
    throw new AppError('FILE_TYPE_NOT_ALLOWED', '文件类型不允许');
  }
}

export function assertSizeAllowed(mime: string, size: number): void {
  if (typeof mime !== 'string' || !Number.isFinite(size)) {
    throw new AppError('FILE_TYPE_NOT_ALLOWED', '文件类型不允许');
  }
  const limit = mime.startsWith('video/') ? VIDEO_FILE_MAX : NORMAL_FILE_MAX;
  if (size > limit) {
    throw new AppError('FILE_TOO_LARGE', '文件大小超出限制');
  }
}

export function assertMagic(mime: string, buffer: Buffer): void {
  if (!Buffer.isBuffer(buffer)) {
    throw new AppError('FILE_TYPE_NOT_ALLOWED', '文件内容与类型不匹配');
  }
  if (!matchesMagic(mime, buffer)) {
    throw new AppError('FILE_TYPE_NOT_ALLOWED', '文件内容与类型不匹配');
  }
}
