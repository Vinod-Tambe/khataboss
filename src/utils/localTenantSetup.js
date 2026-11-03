/**
 * Offline owners need local tenant DB setup before using the app.
 */
export function isOfflineOwnerUser(user) {
  if (!user) return false;
  if (user.own_login_type === 'Offline') return true;
  return String(user.own_db || '').startsWith('offline_');
}

/** Local offline owner with tenant DB ready — can run migration/seeds from the app. */
export function canUseLocalSoftwareDbTools(user) {
  if (!user || user.tenant_ready !== true) return false;
  return isOfflineOwnerUser(user);
}

export function needsLocalTenantSetup(user) {
  if (!user) return false;
  if (user.role === 'STAFF' || user.staff_uuid || user.staff_login_id) return false;
  if (user.tenant_ready === true) return false;
  if (user.setup_required === true) return true;

  const isOffline =
    user.own_login_type === 'Offline' ||
    String(user.own_db || '').startsWith('offline_');

  return isOffline;
}

export function mergeAuthUserFlags(user, payload = {}) {
  if (!user) return user;
  const merged = { ...user };
  if (payload.setup_required !== undefined) {
    merged.setup_required = payload.setup_required;
  } else if (merged.setup_required === undefined && needsLocalTenantSetup(merged)) {
    merged.setup_required = true;
  }
  if (payload.tenant_ready !== undefined) {
    merged.tenant_ready = payload.tenant_ready;
  }
  return merged;
}
