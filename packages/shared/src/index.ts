export const SHARED_VERSION = '0.0.0';

export * from './errors.js';
export * from './enums.js';
export * from './engine/kpi.js';
export * from './engine/plan-validation.js';
export { resolveEffectivePermissions } from './permissions/resolve.js';
export type {
  PermissionCode,
  RoleLike,
  UserRoleLike,
  PermissionOverride,
  ScopeOverride,
  PermissionContext,
  ResolvedPermissions,
} from './permissions/types.js';
export * from './engine/acceptance.js';
export * from './engine/capacity.js';
export * from './engine/cross-month.js';
export { validateCycleChangeRequest, validateDirectAdjust } from './engine/cycle-change.js';
export type {
  CycleChangeRequest,
  CycleChangeDecision,
  DirectAdjustRequest,
  DirectAdjustDecision,
} from './engine/cycle-change.js';
export * from './engine/insert-buffer.js';
export * from './engine/points.js';
