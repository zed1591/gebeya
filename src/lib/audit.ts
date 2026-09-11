import { supabase } from './supabase'

/**
 * Record an admin action for compliance/audit. Best-effort: failures are
 * swallowed so they never block the primary action being audited.
 */
export async function logAudit(
  adminUserId: string | undefined,
  action: string,
  entity: string,
  entityId?: string,
  details?: Record<string, any>
): Promise<void> {
  if (!adminUserId) return
  try {
    await supabase.rpc('log_audit', {
      p_admin_user_id: adminUserId,
      p_action: action,
      p_entity: entity,
      p_entity_id: entityId ?? null,
      p_details: details ?? null,
    })
  } catch {
    /* auditing must never break the main flow */
  }
}
