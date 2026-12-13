// Go to another page with a FULL page load (not the smooth in-app navigation).
// We do this after logging in or out on purpose: it throws away everything the
// browser kept in memory (typed form values, the old user list), so nothing
// from the previous session can show up again.
export function reloadTo(path: string) {
  window.location.assign(path);
}
