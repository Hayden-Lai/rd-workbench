import { describe, expect, it } from 'vitest';

import { AuditService } from './audit.service';

describe('AuditService redact', () => {
  it('递归脱敏 password、apiKey、token，其他字段不变', () => {
    const service = new AuditService({} as never);
    const input = {
      password: 'secret',
      nested: { apiKey: 'key' },
      arr: [{ token: 't' }],
      normal: 'value',
    };

    const output = (service as unknown as { redact: (value: unknown) => unknown }).redact(input);

    expect(output).toEqual({
      password: '***',
      nested: { apiKey: '***' },
      arr: [{ token: '***' }],
      normal: 'value',
    });
  });
});
