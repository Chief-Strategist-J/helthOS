import { RoleName, RolePermission, INITIAL_PERMISSIONS } from '../pages/RolesPage';

// Immediately load from localStorage or fall back to defaults
function getStoredPermissions(): Record<RoleName, RolePermission[]> {
  try {
    const saved = localStorage.getItem('healthos_permissions');
    if (saved) {
      return JSON.parse(saved);
    }
  } catch (e) {
    console.error('Failed to load permissions from localStorage:', e);
  }
  return JSON.parse(JSON.stringify(INITIAL_PERMISSIONS));
}

function getStoredActiveRole(): RoleName {
  try {
    const saved = localStorage.getItem('healthos_active_role') as RoleName;
    if (saved && INITIAL_PERMISSIONS[saved]) {
      return saved;
    }
  } catch (e) {
    console.error('Failed to load active role from localStorage:', e);
  }
  return 'platform_admin';
}

if (typeof window !== 'undefined') {
  if (!window.healthos_permissions) {
    window.healthos_permissions = getStoredPermissions();
  }
  if (!window.healthos_active_role) {
    window.healthos_active_role = getStoredActiveRole();
  }

  // Set up synchronization event listener
  window.addEventListener('healthos-permissions-update', () => {
    if (window.healthos_permissions) {
      localStorage.setItem('healthos_permissions', JSON.stringify(window.healthos_permissions));
    }
    if (window.healthos_active_role) {
      localStorage.setItem('healthos_active_role', window.healthos_active_role);
    }
  });
}

export function getCurrentRole(): RoleName {
  if (typeof window !== 'undefined') {
    return (window.healthos_active_role as RoleName) || 'platform_admin';
  }
  return 'platform_admin';
}

export function checkPermission(moduleName: string, type: 'read' | 'write' | 'delete'): boolean {
  const activeRole = getCurrentRole();
  const permissions = typeof window !== 'undefined' ? window.healthos_permissions : getStoredPermissions();

  if (!permissions) return false; // Secure fallback
  const rolePermissions = permissions[activeRole];
  if (!rolePermissions) return false;

  const modulePerm = rolePermissions.find(p => p.module === moduleName);
  return modulePerm ? modulePerm[type] : false;
}

