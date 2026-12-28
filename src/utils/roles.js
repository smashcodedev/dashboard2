/**
 * Roles. To add one: add a line here, add it to knownRoles() in firestore.rules,
 * and give it its access there. These flags only decide what the app shows;
 * the rules are what protect the data.
 */
export const ROLES = {
  admin: { label: "Admin", dashboard: true, manageUsers: true, viewTrace: true },
  "super-admin": { label: "Super admin", dashboard: true, manageUsers: true, viewTrace: true, viewAllTrace: true },
  visitor: { label: "Visitor" },
};

export const DEFAULT_ROLE = "visitor";

export const can = (role, permission) => ROLES[role]?.[permission] === true;

/** Name, or the part of the email before the @. */
export const personName = (u) => u?.name?.trim() || String(u?.email || "").split("@")[0] || "Unknown";
