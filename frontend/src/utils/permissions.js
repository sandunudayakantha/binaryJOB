export const hasPermission = (permissions = [], needed) => {
  if (!needed) return true;
  if (permissions.includes('*')) return true;
  if (Array.isArray(needed)) return needed.some((p) => permissions.includes(p));
  return permissions.includes(needed);
};
