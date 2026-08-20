# Task List: Owner-Only Access Control

## Phase 1: Program Changes (Rust)

### Task 1: Add `authority` field and `Unauthorized` error
**Description:** Extend `CounterAccount` struct with `authority: Pubkey` and add custom error code.

**Acceptance criteria:**
- [x] `CounterAccount` has `authority: Pubkey` field
- [x] `ErrorCode` enum includes `#[msg("Unauthorized")] Unauthorized`
- [x] Space calculation updated (add 32 bytes for Pubkey)

**Verification:**
- [x] `cargo check` passes
- [x] `CounterAccount::INIT_SPACE` accounts for new field

**Dependencies:** None

**Files likely touched:**
- `programs/counter/src/lib.rs`

**Estimated scope:** S (1 file)

---

### Task 2: Update `init_counter` to set authority
**Description:** Set `counter.authority = ctx.accounts.signer.key()` during initialization.

**Acceptance criteria:**
- [x] `init_counter` assigns `authority = signer.key()`
- [x] All existing fields still initialized correctly

**Verification:**
- [x] `cargo check` passes
- [x] Existing test `test_init_counter` still passes

**Dependencies:** Task 1

**Files likely touched:**
- `programs/counter/src/lib.rs`

**Estimated scope:** XS (1 file)

---

### Task 3: Update `increment` with authority check
**Description:** Add `require_keys_eq!(signer.key(), counter.authority, ErrorCode::Unauthorized)` before incrementing.

**Acceptance criteria:**
- [x] Increment succeeds only when signer == authority
- [x] Non-owner gets `Unauthorized` error (0x1771)
- [x] Counter still stops at `counter_end`

**Verification:**
- [x] `cargo check` passes
- [x] New test covers authorized increment

**Dependencies:** Task 1

**Files likely touched:**
- `programs/counter/src/lib.rs`

**Estimated scope:** S (1 file)

---

### Task 4: Add LiteSVM tests for access control
**Description:** Add tests covering: owner can increment, non-owner rejected, multiple increments by owner.

**Acceptance criteria:**
- [x] Test: `test_increment_as_owner_succeeds`
- [x] Test: `test_increment_as_non_owner_fails_with_unauthorized`
- [x] Test: `test_multiple_increments_by_owner`
- [x] All existing tests still pass

**Verification:**
- [x] `cargo test` passes (all tests green)

**Dependencies:** Tasks 2, 3

**Files likely touched:**
- `programs/counter/tests/litesvm.rs`

**Estimated scope:** S (1 file)

---

### Task 5: Build program and verify
**Description:** Full build and test run.

**Acceptance criteria:**
- [x] `cargo build --release` succeeds
- [x] `cargo test` all pass
- [x] Program size reasonable (< 50KB)

**Verification:**
- [x] Build artifacts in `target/deploy/counter.so`

**Dependencies:** Tasks 1-4

**Files likely touched:** None (verification only)

**Estimated scope:** XS

---

## Phase 2: IDL & Client Regeneration

### Task 6: Regenerate IDL
**Description:** Run Anchor build to produce updated IDL with `authority` field and error code.

**Acceptance criteria:**
- [x] `programs/counter/idls/counter.json` contains `authority` in `CounterAccount` type
- [x] IDL includes `Unauthorized` error code
- [x] Discriminators unchanged for existing instructions

**Verification:**
- [x] `cat programs/counter/idls/counter.json | jq '.types[0].type.fields[] | select(.name=="authority")'`

**Dependencies:** Task 5

**Files likely touched:**
- `programs/counter/idls/counter.json` (generated)

**Estimated scope:** XS

---

### Task 7: Run Codama client generation
**Description:** Execute generation script to update TypeScript client.

**Acceptance criteria:**
- [x] `app/scripts/generate-client.mjs` runs without errors
- [x] Generated files in `app/clients/counter/src/generated/` updated
- [x] `CounterAccount` type includes `authority: Address`

**Verification:**
- [x] `grep -r "authority" app/clients/counter/src/generated/`
- [x] `cd app && npx tsc --noEmit` passes

**Dependencies:** Task 6

**Files likely touched:**
- `app/clients/counter/src/generated/**/*.ts`

**Estimated scope:** XS

---

### Task 8: Verify generated client types
**Description:** Ensure TypeScript types include authority and new error.

**Acceptance criteria:**
- [x] `CounterAccount` type has `authority: Address`
- [x] `Increment` instruction accounts unchanged
- [x] Error enum includes `Unauthorized`

**Verification:**
- [x] TypeScript compilation passes
- [x] No type errors in `app/src/hooks/useCounterMutations.ts`

**Dependencies:** Task 7

**Files likely touched:** None (verification)

**Estimated scope:** XS

---

## Phase 3: Frontend Updates

### Task 9: Show owner in CounterDetail
**Description:** Display "Owner: <short address>" in counter detail view.

**Acceptance criteria:**
- [x] CounterDetail shows authority address (shortened)
- [x] Label "Owner" with monospace address
- [x] Links to explorer like PDA

**Verification:**
- [x] Visual check in browser
- [x] No TypeScript errors

**Dependencies:** Task 8

**Files likely touched:**
- `app/src/components/CounterDetail.tsx`

**Estimated scope:** XS (1 file)

---

### Task 10: Disable increment for non-owners
**Description:** In `CounterDetail`, disable increment button when connected wallet ≠ authority.

**Acceptance criteria:**
- [x] Button disabled when `session?.account.address !== counter.authority`
- [x] Tooltip/text explains "Only owner can increment"
- [x] Owner sees normal enabled button

**Verification:**
- [x] Manual test with two wallets (owner + non-owner)
- [x] Button state correct in both cases

**Dependencies:** Tasks 8, 9

**Files likely touched:**
- `app/src/components/CounterDetail.tsx`
- `app/src/hooks/useCounterAccount.ts` (may need to return authority)

**Estimated scope:** S (2 files)

---

### Task 11: Handle Unauthorized error in UI
**Description:** Catch `Unauthorized` error from increment mutation and show user-friendly message.

**Acceptance criteria:**
- [x] `useCounterMutations` surfaces `Unauthorized` error distinctly
- [x] Toast/alert: "Only the counter owner can increment"
- [x] Error clears on retry or dismiss

**Verification:**
- [x] Trigger error manually (non-owner wallet)
- [x] Message appears and is actionable

**Dependencies:** Task 10

**Files likely touched:**
- `app/src/hooks/useCounterMutations.ts`
- `app/src/components/CounterDetail.tsx`

**Estimated scope:** S (2 files)

---

### Task 12: Indicate ownership on CounterBoard
**Description:** Add subtle "your counter" badge or icon for counters owned by connected wallet.

**Acceptance criteria:**
- [x] Board shows 🔒 or "Yours" badge on owned counters
- [x] Only visible when wallet connected
- [x] Doesn't clutter UI for non-owned

**Verification:**
- [x] Visual check with connected wallet
- [x] No regression in board rendering

**Dependencies:** Task 8

**Files likely touched:**
- `app/src/components/CounterBoard.tsx`

**Estimated scope:** XS (1 file)

---

## Phase 4: Migration/Compatibility (Optional)

### Task 13: Decide legacy counter behavior
**Description:** Determine how counters created before this change behave.

**Acceptance criteria:**
- [x] Decision documented: Option A (permissionless) or B (frozen)
- [x] If Option A: no code change needed (authority defaults to zero/wildcard)
- [x] If Option B: add migration instruction

**Verification:**
- [x] Decision recorded in plan
- [x] Implementation matches decision

**Dependencies:** Task 5

**Files likely touched:**
- `programs/counter/src/lib.rs` (if Option B)

**Estimated scope:** S-M (depends on decision)

---

### Task 14: Add migration if needed
**Description:** If Option B chosen, add `migrate_authority` instruction or script.

**Acceptance criteria:**
- [x] N/A — Option A chosen (no migration needed)
- [x] N/A
- [x] N/A

**Verification:**
- [x] N/A
- [x] N/A

**Dependencies:** Task 13

**Files likely touched:**
- `programs/counter/src/lib.rs`
- Migration script

**Estimated scope:** M (if needed)

---

## Checkpoint Summary

| Checkpoint | Tasks | Criteria |
|------------|-------|----------|
| Program | 1-5 | Build + tests pass |
| Client | 6-8 | IDL + TS client correct |
| Frontend | 9-12 | Owner can increment, non-owner blocked with UX |
| Migration | 13-14 | Legacy counters handled per decision |