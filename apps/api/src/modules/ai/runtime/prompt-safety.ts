import { createHash } from 'node:crypto';

const MAX_LENGTH = 2000;

const INJECTION_PATTERNS: Array<[RegExp, string]> = [
  [/ignore\s+previous\s+instructions/gi, '[已移除指令]'],
  [/system\s*:/gi, '[已移除标记]'],
  [/<\|im_start\|>/gi, '[已移除标记]'],
  [/<\|im_end\|>/gi, '[已移除标记]'],
  [/\bassistant\s*:/gi, '[已移除标记]'],
];

/** 清除控制字符与常见提示词注入标记，并限制长度。 */
export function sanitizePromptData(input: string): string {
  let value = [...input]
    .map((character) => {
      const code = character.charCodeAt(0);
      return code < 32 || code === 127 ? ' ' : character;
    })
    .join('');
  for (const [pattern, replacement] of INJECTION_PATTERNS) {
    value = value.replace(pattern, replacement);
  }
  value = value.replace(/\s+/g, ' ').trim();
  return value.slice(0, MAX_LENGTH);
}

/** 脱敏手机号、邮箱与身份证号。 */
export function redactCustomerInfo(text: string): string {
  return text
    .replace(/1[3-9]\d{9}/g, '***')
    .replace(/[\w.-]+@[\w.-]+\.\w+/g, '***')
    .replace(/\d{17}[\dXx]/g, '***');
}

/** 对提示词做确定性 sha256 哈希。 */
export function hashInput(prompt: string): string {
  return createHash('sha256').update(prompt).digest('hex');
}
