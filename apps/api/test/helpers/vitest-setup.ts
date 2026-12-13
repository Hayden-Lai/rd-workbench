import { registerTypeParsers } from '../../src/db/type-parsers';

// 与 DbService 保持一致：测试里直接 new pg.Pool 的用例也能拿到
// numeric/bigint → number、date → 'YYYY-MM-DD' 的解析结果。
registerTypeParsers();
