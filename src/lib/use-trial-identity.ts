import { useEffect, useState } from "react";
import { useDbProfile, useDbUser } from "./filax-db";
import { discoveryProfile } from "./discovery-data";
import { DISCOVERY_KEY, type Discovery } from "@/components/filax/public-welcome";
export function useTrialIdentity() {
  const userId = useDbUser();
  const { profile } = useDbProfile(userId);
  const [discovery, setDiscovery] = useState<Discovery | null>(null);
  useEffect(() => { try { setDiscovery(JSON.parse(localStorage.getItem(DISCOVERY_KEY) ?? "null")); } catch { setDiscovery(null); } }, []);
  const identity = userId ? profile : discoveryProfile(discovery);
  return { scope: userId ?? discovery?.filaxId ?? "invite", country: identity?.country ?? "", phone: identity?.phone ?? "" };
}
