import { useState, useEffect, useCallback, useRef } from "react";
import type { AccountMeta, AccountDisplay } from "@/types/account";
import * as accountsApi from "@/lib/accounts";
import { clearAccountSession } from "@/lib/accounts";

export function useAccounts() {
  const [accounts, setAccounts] = useState<AccountDisplay[]>([]);
  const [activeAccount, setActiveAccount] = useState<AccountMeta | null>(null);
  const [loading, setLoading] = useState(true);
  const refreshSeqRef = useRef(0);

  const refresh = useCallback(async () => {
    const seq = ++refreshSeqRef.current;
    try {
      setLoading(true);
      const [list, active] = await Promise.all([
        accountsApi.listAccounts(),
        accountsApi.getActiveAccount(),
      ]);
      if (seq !== refreshSeqRef.current) return;
      setActiveAccount(active);
      setAccounts(
        list.map((a) => ({
          uuid: a.uuid,
          username: a.username,
          lastUsed: a.last_used,
          isActive: active?.uuid === a.uuid,
        })),
      );
    } catch (err) {
      if (seq === refreshSeqRef.current) {
        console.error("Failed to load accounts:", err);
      }
    } finally {
      if (seq === refreshSeqRef.current) {
        setLoading(false);
      }
    }
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const switchAccount = useCallback(
    async (uuid: string) => {
      refreshSeqRef.current++;
      await accountsApi.setActiveAccount(uuid);
      await refresh();
    },
    [refresh],
  );

  const removeAccount = useCallback(
    async (uuid: string) => {
      // Jeśli usuwamy aktywne konto, wyczyść sesję z localStorage
      if (activeAccount?.uuid === uuid) {
        clearAccountSession();
      }
      await accountsApi.deleteAccount(uuid);
      await refresh();
    },
    [activeAccount, refresh],
  );

  return {
    accounts,
    activeAccount,
    loading,
    refresh,
    switchAccount,
    removeAccount,
  };
}
