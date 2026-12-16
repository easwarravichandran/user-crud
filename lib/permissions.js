// Who is allowed to do what. Used by the server (API routes) and the browser (buttons).

export const ROLES = ["ADMIN", "EDITOR", "VIEWER"];

export const ROLE_LABELS = {
  ADMIN: "Admin",
  EDITOR: "Editor",
  VIEWER: "Viewer",
};

const PERMISSIONS = {
  ADMIN: ["view", "create", "edit", "delete", "changeRole"], // full access
  EDITOR: ["view", "edit"], // can see and edit users, nothing else
  VIEWER: ["view"], // can only see user data
};

// can("EDITOR", "edit") -> true,  can("EDITOR", "delete") -> false
export function can(role, action) {
  return PERMISSIONS[role]?.includes(action) ?? false;
}
