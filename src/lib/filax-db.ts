// Couche de données réelle FILAX (Lovable Cloud).
// Chaque hook renvoie null tant qu'aucun utilisateur n'est connecté :
// les pages gardent alors leurs données de démonstration locales.
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { z } from "zod";
import { supabase } from "@/integrations/supabase/client";
import { clearFilaxCache, readFilaxCache, writeFilaxCache } from "./filax-cache";
import type { Account, AppNotification, Currency, Goal, Group, GroupCategory, GroupMember, Profile, Transaction } from "./filax-store";

export interface DbProfile extends Profile {
  userId: string;
  username: string | null;
  partnerBank: string | null;
  partnerSubaccount: string | null;
  kycStatus: "not_started" | "pending" | "verified" | "rejected";
  birthCity: string | null;
  middleName: string;
  isDemo: boolean;
}

let lastUserId: string | null = null;

/** Valeur mise en cache par propriétaire : aucun ancien compte ne peut s'afficher après un changement de session. */
function useCachedValue<T>(namespace: string, userId: string | null) {
  const activeUser = useRef(userId);
  activeUser.current = userId;
  const [state, setState] = useState<{ owner: string | null; value: T | null }>(() => ({
    owner: userId,
    value: readFilaxCache<T>(namespace, userId),
  }));
  useEffect(() => {
    setState({ owner: userId, value: readFilaxCache<T>(namespace, userId) });
  }, [namespace, userId]);
  const update = useCallback((owner: string, value: T) => {
    if (activeUser.current !== owner) return;
    writeFilaxCache(namespace, owner, value);
    setState({ owner, value });
  }, [namespace]);
  return [state.owner === userId ? state.value : null, update] as const;
}

function rememberSession(event: string, userId: string | null) {
  lastUserId = userId;
  if (event === "SIGNED_OUT") clearFilaxCache();
}

/** Utilisateur connecté (ou null), retrouvé localement sans attendre un aller-retour réseau. */
export function useDbUser() {
  const [userId, setUserId] = useState<string | null>(lastUserId);
  useEffect(() => {
    let alive = true;
    supabase.auth.getSession().then(({ data }) => {
      if (!alive) return;
      const id = data.session?.user.id ?? null;
      lastUserId = id;
      setUserId(id);
    });
    const { data: sub } = supabase.auth.onAuthStateChange((event, session) => {
      rememberSession(event, session?.user.id ?? null);
      setUserId(lastUserId);
    });
    return () => {
      alive = false;
      sub.subscription.unsubscribe();
    };
  }, []);
  return userId;
}

/** État d'authentification avec indicateur de résolution, pour éviter un écran public fugace. */
export function useDbAuthState() {
  const [state, setState] = useState<{ userId: string | null; ready: boolean }>({ userId: lastUserId, ready: false });
  useEffect(() => {
    let alive = true;
    supabase.auth.getSession().then(({ data }) => {
      if (!alive) return;
      lastUserId = data.session?.user.id ?? null;
      setState({ userId: lastUserId, ready: true });
    });
    const { data: sub } = supabase.auth.onAuthStateChange((event, session) => {
      if (!["INITIAL_SESSION", "SIGNED_IN", "SIGNED_OUT", "USER_UPDATED"].includes(event)) return;
      rememberSession(event, session?.user.id ?? null);
      setState({ userId: lastUserId, ready: true });
    });
    return () => {
      alive = false;
      sub.subscription.unsubscribe();
    };
  }, []);
  return state;
}

/** Profil réel depuis la base, null si non connecté. */
export function useDbProfile(userId: string | null) {
  const [profile, setProfile] = useCachedValue<DbProfile>("profile", userId);

  const refresh = useCallback(async () => {
    if (!userId) return;
    const { data } = await supabase.from("profiles").select("*").eq("user_id", userId).maybeSingle();
    if (!data) return;
    let photo: string | null = null;
    if (data.avatar_path) {
      const { data: signed } = await supabase.storage.from("avatars").createSignedUrl(data.avatar_path, 3600);
      photo = signed?.signedUrl ?? null;
    }
    setProfile(userId, {
      userId: data.user_id,
      firstName: data.first_name ?? "",
      lastName: data.last_name ?? "",
      phone: data.phone ?? "",
      email: data.email ?? "",
      country: data.country ?? "CD",
      filaxId: data.filax_id ?? "",
      username: data.username,
      partnerBank: data.partner_bank,
      partnerSubaccount: data.partner_subaccount,
      photo,
      verified: data.kyc_status === "verified",
      verifiedAt: data.kyc_validated_at ? new Date(data.kyc_validated_at).getTime() : undefined,
      birthDate: data.birth_date ?? "",
      birthCity: data.birth_city,
      twoFactor: data.two_factor,
      kycStatus: data.is_demo ? "verified" : ((data.kyc_status as DbProfile["kycStatus"]) ?? "not_started"),
      middleName: data.middle_name ?? "",
      isDemo: data.is_demo,
    });
  }, [userId, setProfile]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  return { profile, refresh };
}

/** Met à jour les informations personnelles du profil. */
export async function saveDbProfile(
  updates: { firstName?: string; lastName?: string; phone?: string; email?: string; birthDate?: string },
) {
  const payload: { first_name?: string; last_name?: string; phone?: string; email?: string; birth_date?: string | null } = {};
  if (updates.firstName !== undefined) payload.first_name = updates.firstName;
  if (updates.lastName !== undefined) payload.last_name = updates.lastName;
  if (updates.phone !== undefined) payload.phone = updates.phone;
  if (updates.email !== undefined) payload.email = updates.email;
  if (updates.birthDate !== undefined) payload.birth_date = updates.birthDate || null;
  const { error } = await supabase.from("profiles").update(payload).eq("user_id", (await supabase.auth.getUser()).data.user?.id ?? "");
  if (error) throw new Error(error.message);
}

/** Photo personnelle dans un dossier privé réservé à son propriétaire. */
export async function uploadDbAvatar(userId: string, file: File) {
  const { data: authData } = await supabase.auth.getUser();
  if (!authData.user || authData.user.id !== userId) throw new Error("Session invalide");
  const extension = file.type === "image/png" ? "png" : file.type === "image/webp" ? "webp" : "jpg";
  const path = `${userId}/avatar-${Date.now()}.${extension}`;
  const { data: current } = await supabase.from("profiles").select("avatar_path").eq("user_id", userId).maybeSingle();
  const { error: uploadError } = await supabase.storage.from("avatars").upload(path, file, { contentType: file.type });
  if (uploadError) throw new Error(uploadError.message);
  const { error: updateError } = await supabase.from("profiles").update({ avatar_path: path }).eq("user_id", userId);
  if (updateError) {
    await supabase.storage.from("avatars").remove([path]);
    throw new Error(updateError.message);
  }
  if (current?.avatar_path && current.avatar_path !== path) {
    await supabase.storage.from("avatars").remove([current.avatar_path]);
  }
}

/** KYC réel : envoi des documents dans le coffre sécurisé puis soumission. */
/** Chemin de la preuve manuscrite, dérivé du chemin du selfie. */
export const proofPathFor = (selfiePath: string) => selfiePath.replace(/\.jpg$/, "-preuve.jpg");

export async function submitDbKyc(userId: string, docType: string, doc: File, selfie: File, proof?: File) {
  const ext = (f: File) => f.name.split(".").pop() ?? "jpg";
  const docPath = `${userId}/piece-${Date.now()}.${ext(doc)}`;
  const selfiePath = `${userId}/selfie-${Date.now()}.jpg`;
  const up1 = await supabase.storage.from("kyc-documents").upload(docPath, doc, { upsert: true });
  if (up1.error) throw new Error(up1.error.message);
  const up2 = await supabase.storage.from("kyc-documents").upload(selfiePath, selfie, { upsert: true });
  if (up2.error) throw new Error(up2.error.message);
  if (proof) {
    const up3 = await supabase.storage.from("kyc-documents").upload(proofPathFor(selfiePath), proof, { upsert: true });
    if (up3.error) throw new Error(up3.error.message);
  }
  const { error } = await supabase.rpc("submit_kyc", { _doc_type: docType, _doc_path: docPath, _selfie_path: selfiePath });
  if (error) throw new Error(error.message);
}

/** Code secret à 4 chiffres, enregistré chiffré côté serveur. */
export async function setDbPin(pin: string) {
  const { error } = await supabase.rpc("set_pin", { _pin: pin });
  if (error) throw new Error(error.message);
}

/** Active ou désactive la double authentification. */
export async function setDbTwoFactor(enabled: boolean) {
  const { error } = await supabase
    .from("profiles")
    .update({ two_factor: enabled })
    .eq("user_id", (await supabase.auth.getUser()).data.user?.id ?? "");
  if (error) throw new Error(error.message);
}

/** Comptes réels de l'utilisateur. */
export function useDbAccounts(userId: string | null) {
  const [accounts, setAccounts] = useCachedValue<Account[]>("accounts", userId);
  const [error, setError] = useState<string | null>(null);
  const refresh = useCallback(async () => {
    if (!userId) {
      setError(null);
      return;
    }
    // La lecture part immédiatement ; le déblocage et le temps réel actualisent ensuite les compartiments.
    void supabase.rpc("release_expired_account_locks");
    const { data, error: queryError } = await supabase.from("accounts").select("*").eq("user_id", userId).order("created_at");
    if (queryError) {
      setError(queryError.message);
      return;
    }
    setError(null);
    setAccounts(userId,
      (data ?? []).map((a) => ({
        id: a.id,
        name: a.name,
        currency: a.currency as Currency,
        icon: a.kind === "savings" ? "piggy" : "wallet",
        color: a.currency === "USD" ? "brand-blue" : "brand-green",
        balance: Number(a.balance),
        availableBalance: Number(a.available_balance),
        reservedBalance: Number(a.reserved_balance),
        pendingIncoming: Number(a.pending_incoming),
        pendingOutgoing: Number(a.pending_outgoing),
        visualKey: a.visual_key,
        parentAccountId: a.parent_account_id,
        hasDedicatedPin: a.has_dedicated_pin,
        target: a.target,
        kind: a.kind,
        lockedUntil: a.locked_until ? new Date(a.locked_until).getTime() : null,
        status: a.status,
        bankAccountNumber: a.bank_account_number ?? null,
      })) as Account[],
    );
  }, [userId, setAccounts]);
  useEffect(() => {
    void refresh();
  }, [refresh]);
  useEffect(() => {
    if (!userId) return;
    const ch = supabase
      .channel(`accounts-${userId}-${Math.random().toString(36).slice(2)}`)
      .on("postgres_changes", { event: "*", schema: "public", table: "accounts", filter: `user_id=eq.${userId}` }, () => void refresh())
      .subscribe();
    return () => {
      void supabase.removeChannel(ch);
    };
  }, [userId, refresh]);
  return { accounts, refresh, error };
}

/** Groupes réels (créés ou rejoints), avec membres et cotisations. */
export function useDbGroups(userId: string | null) {
  const [groups, setGroups] = useCachedValue<Group[]>("groups", userId);

  const refresh = useCallback(async () => {
    if (!userId) return;
    const { data: rows } = await supabase.from("groups").select("*").order("created_at", { ascending: false });
    if (!rows) return;
    if (rows.length === 0) {
      setGroups(userId, []);
      return;
    }
    const groupIds = rows.map((g) => g.id);
    // Trois requêtes au total, au lieu de deux requêtes supplémentaires par groupe.
    const [{ data: memberRows }, { data: contributionRows }] = await Promise.all([
      supabase.from("group_members").select("group_id, user_id, joined_at").in("group_id", groupIds),
      supabase.from("group_contributions").select("id, group_id, user_id, contributor_name, amount, created_at").in("group_id", groupIds).order("created_at", { ascending: false }),
    ]);
    const avatarFor = (seed: string) => `https://i.pravatar.cc/96?u=${encodeURIComponent(seed)}`;
    const mapped = rows.map((g) => {
      const members = (memberRows ?? []).filter((m) => m.group_id === g.id);
      const contribs = (contributionRows ?? []).filter((c) => c.group_id === g.id);
      const byUser = new Map<string, GroupMember>();
      for (const m of members) {
        byUser.set(m.user_id, {
          id: m.user_id,
          name: "Membre FILAX",
          amount: 0,
          avatar: avatarFor(m.user_id),
          lastAt: new Date(m.joined_at).getTime(),
        });
      }
      for (const c of contribs) {
        const at = new Date(c.created_at).getTime();
        const existing = byUser.get(c.user_id);
        byUser.set(c.user_id, {
          id: c.user_id,
          name: c.contributor_name || existing?.name || "Membre FILAX",
          amount: (existing?.amount ?? 0) + Number(c.amount),
          avatar: avatarFor(c.contributor_name || c.user_id),
          lastAt: Math.max(existing?.lastAt ?? 0, at),
        });
      }
      return {
        id: g.id,
        ownerId: g.owner_id,
        name: g.name,
        description: "",
        icon: "users",
        target: Number(g.target ?? 0),
        currency: g.currency as Currency,
        category: (g.category as GroupCategory) ?? "Famille",
        deadline: g.deadline ? new Date(g.deadline).getTime() : undefined,
        collected: Number(g.collected),
        visualKey: (g as { visual_key?: string | null }).visual_key ?? null,
        members: [...byUser.values()],
        contributions: contribs.map((c) => ({
          id: c.id,
          name: c.contributor_name || "Membre FILAX",
          avatar: avatarFor(c.contributor_name || c.user_id),
          amount: Number(c.amount),
          at: new Date(c.created_at).getTime(),
        })),
      } as Group;
    });
    setGroups(userId, mapped);
  }, [userId, setGroups]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  return { groups, refresh };
}

/** Crée un groupe réel ; le propriétaire est aussi membre pour pouvoir cotiser. */
export async function createDbGroup(input: { name: string; category: GroupCategory; target: number; currency: Currency; deadline?: number }) {
  const userId = (await supabase.auth.getUser()).data.user?.id;
  if (!userId) throw new Error("Non connecté");
  const { data, error } = await supabase
    .from("groups")
    .insert({
      owner_id: userId,
      name: input.name,
      category: input.category,
      currency: input.currency,
      target: input.target || null,
      deadline: input.deadline ? new Date(input.deadline).toISOString().slice(0, 10) : null,
    })
    .select("id")
    .single();
  if (error) throw new Error(error.message);
  await supabase.from("group_members").insert({ group_id: data.id, user_id: userId });
  return data.id;
}

/** Cotisation réelle : débit du compte, frais 0,5 %, notification des membres. */
export async function contributeDb(groupId: string, accountId: string, amount: number, pin = "", operationKey = newOperationKey()) {
  await outflow({ _operation: "contribute", _related: groupId, _account: accountId, _amount: amount, _pin: pin }, operationKey);
}

/** Invitation par username ou FILAX-ID. */
export async function inviteDb(groupId: string, identifier: string) {
  const { error } = await supabase.rpc("invite_to_group", { _group: groupId, _identifier: identifier.trim() });
  if (error) throw new Error(error.message);
}

const TX_TYPE: Record<string, import("./filax-store").TxType> = {
  deposit: "depot",
  withdraw: "retrait",
  transfer_out: "envoi",
  transfer_in: "reception",
  contribution: "cotisation",
  goal_fund: "envoi",
  group_withdraw: "reception",
  refund: "reception",
};
const KNOWN_METHODS = ["orange", "airtel", "mpesa", "banque", "carte", "filax"];

type TransactionRow = import("@/integrations/supabase/types").Database["public"]["Tables"]["transactions"]["Row"];

function mapTransactions(rows: TransactionRow[], accounts: Account[] | null): Transaction[] {
  const currencies = new Map((accounts ?? []).map((a) => [a.id, a.currency]));
  return rows.map((t) => ({
    id: t.id,
    accountId: t.account_id,
    type: t.type === "adjustment" ? (Number(t.amount) < 0 ? "retrait" : "depot") : TX_TYPE[t.type] ?? "depot",
    amount: Math.abs(Number(t.amount)),
    currency: currencies.get(t.account_id) ?? "USD",
    method: (KNOWN_METHODS.includes(t.method ?? "") ? t.method : t.method === "groupe" ? "filax" : "banque") as Transaction["method"],
    label: (t.label ?? "") + (t.status === "pending" ? " · En attente" : t.status === "failed" ? " · Échouée" : t.status === "refunded" ? " · Remboursée" : ""),
    at: new Date(t.created_at).getTime(),
    reference: t.id.slice(0, 8).toUpperCase(),
    origin: t.counterparty ?? undefined,
    sourceType: t.type,
    fee: Number(t.fee),
    status: t.status as Transaction["status"],
  }));
}

/** Opérations réelles : première page visible immédiatement, historique complet poursuivi en arrière-plan. */
export function useDbTransactions(userId: string | null, accounts: Account[] | null) {
  const activeUser = useRef(userId);
  activeUser.current = userId;
  const accountsRef = useRef(accounts);
  accountsRef.current = accounts;
  const [cached, setCached] = useCachedValue<Transaction[]>("transactions", userId);
  const [raw, setRaw] = useState<{ owner: string | null; rows: TransactionRow[] | null }>({ owner: null, rows: null });
  const [error, setError] = useState<string | null>(null);
  const refresh = useCallback(async () => {
    if (!userId) return;
    const rows: TransactionRow[] = [];
    for (let offset = 0; ; offset += 500) {
      const result = await supabase.from("transactions").select("*").eq("user_id", userId)
        .order("created_at", { ascending: false }).order("id", { ascending: false }).range(offset, offset + 499);
      if (result.error) { setError(result.error.message); return; }
      if (activeUser.current !== userId) return;
      rows.push(...(result.data ?? []));
      setRaw({ owner: userId, rows: [...rows] });
      setCached(userId, mapTransactions(rows, accountsRef.current));
      if ((result.data?.length ?? 0) < 500) break;
    }
    setError(null);
  }, [userId, setCached]);
  useEffect(() => {
    void refresh();
  }, [refresh]);
  useEffect(() => {
    if (!userId) return;
    const ch = supabase
      .channel(`transactions-${userId}-${Math.random().toString(36).slice(2)}`)
      .on("postgres_changes", { event: "*", schema: "public", table: "transactions", filter: `user_id=eq.${userId}` }, () => void refresh())
      .subscribe();
    return () => {
      void supabase.removeChannel(ch);
    };
  }, [userId, refresh]);
  const transactions = useMemo(() => {
    if (raw.owner !== userId || !raw.rows) return cached;
    return mapTransactions(raw.rows, accounts);
  }, [raw, userId, accounts, cached]);
  return { transactions, refresh, error };
}

/** Traduit les erreurs du moteur financier en message clair. */
export function moneyError(message: string) {
  if (/solde insuffisant|supérieur au solde/i.test(message)) return "Votre montant de retrait est supérieur au solde disponible sur ce compte.";
  return message;
}
/** Une clé par intention de transaction, conservée pendant toutes les reprises du même parcours. */
export function newOperationKey() {
  return typeof crypto !== "undefined" && "randomUUID" in crypto
    ? crypto.randomUUID()
    : `${Date.now()}-${Math.random().toString(36).slice(2)}-${Math.random().toString(36).slice(2)}`;
}
type Outflow = { _operation: string; _account: string; _amount: number; _destination?: string; _pin?: string; _global_pin?: string; _related?: string };
async function outflow(args: Outflow, operationKey: string) {
  const { data, error } = await supabase.rpc("account_outflow", { ...args, _idempotency_key: operationKey });
  const r = data as { ok?: boolean; error?: string } | null;
  const reason = error ? moneyError(error.message) : r && r.ok === false ? (r.error ?? "Opération refusée") : null;
  if (reason) {
    // Échec : notification + ligne « Échouée » dans l'historique avec le motif exact.
    if (["withdraw", "transfer", "external"].includes(args._operation)) {
      await supabase.rpc("record_outflow_failure", { _account: args._account, _operation: args._operation, _amount: args._amount, _reason: reason, _destination: args._destination ?? "" });
    }
    throw new Error(reason);
  }
}

/** Indique si l'utilisateur a déjà créé son code PIN personnel. */
export async function hasDbPin() {
  const { data } = await supabase.rpc("has_pin");
  return !!data;
}

/** Dépôt : crée une demande en attente, créditée seulement après confirmation du paiement. */
export async function depositDb(accountId: string, amount: number, method: string, operationKey = newOperationKey()) {
  const { error } = await supabase.rpc("request_deposit", { _account: accountId, _amount: amount, _method: method, _idempotency_key: operationKey });
  if (error) throw new Error(moneyError(error.message));
}
export async function withdrawDb(accountId: string, amount: number, method: string, pin = "", globalPin = "", operationKey = newOperationKey()) {
  await outflow({ _operation: "withdraw", _account: accountId, _amount: amount, _destination: method, _pin: pin, _global_pin: globalPin }, operationKey);
}
export async function transferDb(accountId: string, amount: number, filaxId: string, pin: string, accountPin = "", operationKey = newOperationKey()) {
  await outflow({ _operation: "transfer", _account: accountId, _destination: filaxId, _amount: amount, _global_pin: pin, _pin: accountPin }, operationKey);
}
export async function transferExternalDb(accountId: string, amount: number, label: string, pin: string, accountPin = "", operationKey = newOperationKey()) {
  await outflow({ _operation: "external", _account: accountId, _amount: amount, _destination: label, _global_pin: pin, _pin: accountPin }, operationKey);
}

/** Objectifs d'épargne réels, mis à jour en direct. */
export function useDbGoals(userId: string | null) {
  const [goals, setGoals] = useCachedValue<Goal[]>("goals", userId);
  const refresh = useCallback(async () => {
    if (!userId) return;
    const { data } = await supabase.from("goals").select("*").eq("user_id", userId).order("created_at");
    if (!data) return;
    setGoals(userId,
      data.map((g) => ({
        id: g.id,
        accountId: g.account_id,
        name: g.name,
        target: Number(g.target),
        saved: Number(g.saved),
        deadline: g.deadline ? new Date(g.deadline).getTime() : Date.now(),
        icon: g.icon,
        currency: g.currency as Currency,
      })),
    );
  }, [userId, setGoals]);
  useEffect(() => {
    void refresh();
  }, [refresh]);
  useEffect(() => {
    if (!userId) return;
    const ch = supabase
      .channel(`goals-${userId}-${Math.random().toString(36).slice(2)}`)
      .on("postgres_changes", { event: "*", schema: "public", table: "goals", filter: `user_id=eq.${userId}` }, () => void refresh())
      .subscribe();
    return () => {
      void supabase.removeChannel(ch);
    };
  }, [userId, refresh]);
  return { goals, refresh };
}

export async function createGoalDb(userId: string, g: { accountId: string; name: string; target: number; deadline: number; icon: string; currency: Currency }) {
  const { error } = await supabase.from("goals").insert({
    user_id: userId,
    account_id: g.accountId,
    name: g.name,
    target: g.target,
    deadline: new Date(g.deadline).toISOString().slice(0, 10),
    icon: g.icon,
    currency: g.currency,
  });
  if (error) throw new Error(error.message);
}

export async function fundGoalDb(goalId: string, amount: number, accountId: string, pin = "", operationKey = newOperationKey()) {
  await outflow({ _operation: "goal", _related: goalId, _account: accountId, _amount: amount, _pin: pin }, operationKey);
}

/** Crée un compte réel (épargne libre ou bloquée). */
export const subaccountSchema = z.object({
  parentAccountId: z.string().uuid(), name: z.string().trim().min(2).max(80),
  target: z.number().finite().positive().max(1000000000000), pin: z.string().regex(/^\d{4}$/),
  visualKey: z.string().min(1).max(30), currency: z.enum(["USD", "CDF"]),
  icon: z.string(), lockedUntil: z.number().nullable().optional(),
});
export type SubaccountInput = z.infer<typeof subaccountSchema>;
export async function createDbAccount(input: SubaccountInput) {
  const a = subaccountSchema.parse(input);
  const { data, error } = await supabase.rpc("create_subaccount", { _parent: a.parentAccountId, _name: a.name, _target: a.target, _pin: a.pin, _visual: a.visualKey, _locked_until: a.lockedUntil ? new Date(a.lockedUntil).toISOString() : undefined });
  if (error) throw new Error(error.message);
  return data;
}
export async function setAccountVisualDb(accountId: string, visualKey: string) {
  const { error } = await supabase.rpc("set_account_visual", { _account: z.string().uuid().parse(accountId), _visual: z.string().max(30).parse(visualKey) });
  if (error) throw new Error(error.message);
}

/* ---------------- Back-office ---------------- */

export function useIsAdmin(userId: string | null) {
  const [isAdmin, setIsAdmin] = useState<boolean | null>(null);
  useEffect(() => {
    if (!userId) {
      setIsAdmin(false);
      return;
    }
    supabase.rpc("has_role", { _user_id: userId, _role: "admin" }).then(({ data }) => setIsAdmin(!!data));
  }, [userId]);
  return isAdmin;
}

export async function requestGroupWithdrawalDb(groupId: string, accountId: string, amount: number, reason: string) {
  const { error } = await supabase.rpc("request_group_withdrawal", { _group: groupId, _account: accountId, _amount: amount, _reason: reason });
  if (error) throw new Error(error.message);
}
export async function adminListKyc() {
  const { data, error } = await supabase.rpc("admin_list_kyc");
  if (error) throw new Error(error.message);
  return data ?? [];
}
export async function adminDecideKyc(user: string, approved: boolean) {
  const { error } = await supabase.rpc("admin_decide_kyc", { _user: user, _approved: approved });
  if (error) throw new Error(error.message);
}
export async function adminListWithdrawals() {
  const { data, error } = await supabase.rpc("admin_list_withdrawals");
  if (error) throw new Error(error.message);
  return data ?? [];
}
export async function adminDecideWithdrawal(id: string, approved: boolean) {
  const { error } = await supabase.rpc("admin_decide_withdrawal", { _id: id, _approved: approved });
  if (error) throw new Error(error.message);
}
export async function kycFileUrl(path: string | null) {
  if (!path) return null;
  const { data } = await supabase.storage.from("kyc-documents").createSignedUrl(path, 600);
  return data?.signedUrl ?? null;
}

export async function adminListClients() {
  const { data, error } = await supabase.rpc("admin_list_clients");
  if (error) throw new Error(error.message);
  return data ?? [];
}
export interface AdminClientDetail {
  groups: { name: string; category: string; currency: string; collected: number; target: number | null; owner: boolean; members: number }[];
  transactions: { type: string; amount: number; fee: number; method: string | null; label: string | null; created_at: string; currency: string; account: string }[];
}
export async function adminClientDetail(user: string) {
  const { data, error } = await supabase.rpc("admin_client_detail", { _user: user });
  if (error) throw new Error(error.message);
  return data as unknown as AdminClientDetail;
}

export async function adminListGroups() {
  const { data, error } = await supabase.rpc("admin_list_groups");
  if (error) throw new Error(error.message);
  return data ?? [];
}
export async function adminCreateGroup(input: { name: string; category: string; currency: string; target: number | null; deadline: string | null; owner: string | null }) {
  const { data, error } = await supabase.rpc("admin_create_group", {
    _name: input.name, _category: input.category, _currency: input.currency,
    _target: input.target, _deadline: input.deadline, _owner: input.owner,
  } as never);
  if (error) throw new Error(error.message);
  return data as string;
}
export async function adminUpdateGroup(input: { id: string; name: string; category: string; target: number | null; deadline: string | null; }) {
  const { error } = await supabase.rpc("admin_update_group", {
    _id: input.id, _name: input.name, _category: input.category, _target: input.target, _deadline: input.deadline,
  } as never);
  if (error) throw new Error(error.message);
}
export async function adminDeleteGroup(id: string) {
  const { error } = await supabase.rpc("admin_delete_group", { _id: id });
  if (error) throw new Error(error.message);
}

/** Notifications réelles, mises à jour en direct. */
export function useDbNotifications(userId: string | null) {
  const [items, setItems] = useCachedValue<AppNotification[]>("notifications", userId);
  const refresh = useCallback(async () => {
    if (!userId) return;
    const { data } = await supabase
      .from("notifications")
      .select("id,title,body,read,created_at")
      .eq("user_id", userId)
      .order("created_at", { ascending: false })
      .limit(50);
    if (!data) return;
    setItems(userId,
      data.map((n) => {
        const t = n.title.toLowerCase();
        const kind = t.includes("dépôt") ? "depot" : t.includes("retrait") ? "retrait" : t.includes("reçu") ? "reception" : t.includes("cotis") ? "cotisation" : t.includes("envoi") || t.includes("transfert") ? "envoi" : "systeme";
        return { id: n.id, title: n.title, body: n.body ?? "", read: n.read, at: new Date(n.created_at).getTime(), kind };
      }),
    );
  }, [userId, setItems]);
  useEffect(() => {
    void refresh();
  }, [refresh]);
  useEffect(() => {
    if (!userId) return;
    const ch = supabase
      .channel(`notifications-${userId}-${Math.random().toString(36).slice(2)}`)
      .on("postgres_changes", { event: "*", schema: "public", table: "notifications", filter: `user_id=eq.${userId}` }, (p) => {
        if (p.eventType === "INSERT") {
          const n = p.new as { title?: string; body?: string };
          void import("sonner").then(({ toast }) => toast(n.title ?? "Notification", { description: n.body ?? undefined }));
        }
        void refresh();
      })
      .subscribe();
    return () => {
      void supabase.removeChannel(ch);
    };
  }, [userId, refresh]);
  const markAllRead = useCallback(async () => {
    if (!userId) return;
    await supabase.from("notifications").update({ read: true }).eq("user_id", userId).eq("read", false);
    await refresh();
  }, [userId, refresh]);
  return { notifications: items, markAllRead };
}
