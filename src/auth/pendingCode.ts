const pendingCodeKey = 'estudo-rotativo:pending-account-email';

export function pendingCodeEmail() {
  try {
    return sessionStorage.getItem(pendingCodeKey) ?? '';
  } catch {
    return '';
  }
}

export function rememberCodeEmail(email: string) {
  try {
    if (email) sessionStorage.setItem(pendingCodeKey, email);
    else sessionStorage.removeItem(pendingCodeKey);
  } catch {
    // The form still works when browser storage is unavailable.
  }
}
