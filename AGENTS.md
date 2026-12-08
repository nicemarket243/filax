# Project Architecture

- Quick access with an unproven contact returns discovery data only, never auth tokens or confirmed contact flags; existing authenticated sessions remain unchanged.
- Discovery examples come from an independent catalog; authenticated account loading never falls back to local showcase balances.
- External withdrawal/transfer SQL functions fail closed before any mutation until documented providers and settlement are authorized; internal refunds require complete compensation before enabling.
- Account preservation is unconditional in login compatibility endpoints; never automatically delete newly created Google or test accounts.

- List available company PDFs in a shared catalog and preload validated same-origin files for FAQ actions; native file sharing runs directly on click, with explicit link-only fallbacks when unsupported.

- Keep transaction review separate from commit: unconfigured external rails stop without mutation, internal transfers require a resolved recipient and explicit final review, and database RPCs validate PINs at commit so entering a PIN alone never moves money.

- Keep STK/SMS simulators in an isolated frontend module without auth, financial callbacks, persistence or provider imports; simulated approval must never authorize a real operation.
- Use a paired panoramic-photo/slogan catalog with source records and translated captions; preload the next photo and crossfade only the active and previous layers inside the clipped group banner, so loading never flashes empty space or exposes stacked edges and no slideshow action affects accounts.

- Keep French as the canonical UI copy and centralize instant French-to-English presentation through `src/lib/i18n.ts` and the root DOM synchronization layer, so dynamically mounted dialogs and alerts follow the active language.
- Keep `/` session-aware: signed-out visitors get the public phone OTP access page, while signed-in users keep the financial dashboard and their persisted profile data.
- Store account visual keys, hierarchy and targets on accounts and PIN hashes in a private account_security table; use create_subaccount and account_outflow RPCs so creation and outgoing-money checks cannot be bypassed by the browser.
- Use the shared account-visuals catalog and VisualPicker for creation and existing-card editing so photographic choices remain consistent across both flows.
- Centralize closed-by-default, exclusive, outside-click and route-change behavior in Coffre; controlled Dialog, Sheet and AlertDialog roots share useLayerHistory so Back dismisses the active layer before leaving its page, and photo menus stay controlled so they reset on navigation.
- Load personal transaction history in stable paginated batches without a fixed row cap; derive objective charts only from recorded movements and show a single current-value point when history is unavailable.
- Keep logo information and support in dedicated shared modules; use authenticated streaming AI routes with server-only curated knowledge and session-only UIMessage history, so assistance cannot alter financial records or expose credentials.- Balances change only inside security-definer database functions: deposits are pending requests confirmed by admin functions, outflows go through account_outflow with a persistent intent key, and triggers enforce KYC, sub-account PIN, non-negative balances and permanent main accounts — so the browser can never credit or bypass checks.
- Every confirmed financial movement posts a balanced double-entry journal; ledger rows are append-only and hash-chained, while available, reserved and pending buckets stay separate from the legacy total. Sandbox arithmetic stays in the isolated frontend module and never calls these functions.

- Share international phone parsing and the region-grouped country catalog across access screens; detect country client-side without GPS and never override manual input, so country choice cannot change a session or financial data.
- Use the shared premium gradient tokens for the portfolio summary and main account card; render the analysis chart blue at rest and reveal transaction color and exact details only during captured pointer interaction.
- Fees come from the admin-managed fee_rules table via src/lib/fees.ts (most specific rule wins); never hardcode rates, so pricing changes need no deploy.
- Bank account numbers live in accounts.bank_account_number (12 digits, read-only for users, set by bank/admin) and show only on main cards via src/lib/bank-account-number.ts; never generate them client-side.
- Admin balance edits go through admin_adjust_balance, which records an "adjustment" transaction plus a balanced ledger journal and audit row; never update balances directly.
- Trial-phase withdrawals (Mobile Money numbers, bank/prepaid cards) are recorded only on-device via src/lib/trial-operations.ts with an "Essai" mention; they never call financial RPCs or change balances, and saved cards keep only brand, last 4 digits, holder and expiry (no full number, no CVV); the CVV field is validated in component state only and cleared after confirmation.

- Scope active-account selection by user/visitor identity and share it between Home and Analyse; filter histories/goals by exact account IDs so sibling accounts never leak operations.
- Cash and FILAX transfer trial journeys must record device-only receipts with stable account IDs, never invoke financial callbacks or PIN creation, and keep simulated receipts out of real balance charts so prototypes cannot change financial data.
- Offer Mobile Money only from the country display catalog, never infer provider integration from its presence; unsupported/unlisted networks remain unavailable.
