/** Never claim success or close a page before its awaited durable save succeeds. */
export async function persistBeforeExit(persist: () => Promise<boolean>, close: () => void): Promise<{ saved: boolean; closeAttempted: boolean }> {
  try {
    if (!await persist()) return { saved: false, closeAttempted: false };
  } catch { return { saved: false, closeAttempted: false }; }
  try { close(); } catch { /* normal browser safety restriction: show fallback */ }
  return { saved: true, closeAttempted: true };
}
