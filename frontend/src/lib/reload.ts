// A separate file so tests can replace it (jsdom cannot reload a page).
export function reloadPage() {
  window.location.reload();
}
