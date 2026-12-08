import { useEffect, useState } from "react";
import { loadTrialOps, type TrialOperation } from "./trial-operations";
export function useTrialOperations(scope: string) {
  const [state, setState] = useState<{ scope: string; ops: TrialOperation[] }>({ scope, ops: [] });
  useEffect(() => {
    const refresh = () => setState({ scope, ops: loadTrialOps(scope) });
    refresh();
    window.addEventListener("filax-trial-updated", refresh);
    window.addEventListener("storage", refresh);
    return () => { window.removeEventListener("filax-trial-updated", refresh); window.removeEventListener("storage", refresh); };
  }, [scope]);
  return state.scope === scope ? state.ops : [];
}
