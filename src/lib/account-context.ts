import { useEffect, useSyncExternalStore } from "react";
const selected = new Map<string, string>();
const listeners = new Set<() => void>();
export function forAccount<T extends { accountId: string }>(rows: T[], accountId: string | undefined): T[] {
  return accountId ? rows.filter((row) => row.accountId === accountId) : [];
}
export function useActiveAccount(scope: string) {
  const id = useSyncExternalStore((listener) => { listeners.add(listener); return () => { listeners.delete(listener); }; }, () => selected.get(scope) ?? "", () => "");
  const select = (value: string) => {
    selected.set(scope, value);
    sessionStorage.setItem(`filax-active-account:${scope}`, value);
    listeners.forEach((listener) => listener());
  };
  useEffect(() => { const saved = sessionStorage.getItem(`filax-active-account:${scope}`); if (saved) select(saved); }, [scope]);
  return [id, select] as const;
}
