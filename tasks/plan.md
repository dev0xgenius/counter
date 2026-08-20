# Implementation Plan: Owner-Only Access Control for Counters

## Overview

Add ownership to the counter program so only the creator (authority) can increment their counters. This changes the permissionless model to an owner-controlled model while keeping the same PDA derivation (`["counter", name]`) for backward compatibility with existing counters.

## Architecture Decisions

- **Authority stored on CounterAccount**: Add `authority: Pubkey` field set during `init_counter`
- **Same PDA derivation**: Keep `["counter", name]` seeds; no migration needed for existing counters
- **Increment check**: Verify `signer.key() == counter.authority` before incrementing
- **Error code**: Return `ErrorCode::Unauthorized` when non-owner attempts increment
- **No breaking changes to init**: Existing counters without authority will need handling (see risks)

## Task List

### Phase 1: Program Changes (Rust)

- [ ] **Task 1**: Add `authority` field to `CounterAccount` and `ErrorCode::Unauthorized`
- [ ] **Task 2**: Update `init_counter` to set `authority = signer.key()`
- [ ] **Task 3**: Update `increment` to check `signer.key() == counter.authority`
- [ ] **Task 4**: Add LiteSVM tests for owner-only increment and unauthorized rejection
- [ ] **Task 5**: Build and verify program compiles

### Checkpoint: Program Changes
- [ ] `cargo build` succeeds
- [ ] All LiteSVM tests pass (`cargo test`)
- [ ] New error code exposed in IDL

### Phase 2: IDL & Client Regeneration

- [ ] **Task 6**: Regenerate IDL from updated program (`anchor build` or equivalent)
- [ ] **Task 7**: Run Codama client generation (`yarn generate-client` or `node app/scripts/generate-client.mjs`)
- [ ] **Task 8**: Verify generated client includes new `authority` field and error

### Checkpoint: Client Generation
- [ ] IDL contains `authority` field in `CounterAccount` type
- [ ] Generated client types include `authority`
- [ ] TypeScript compiles without errors

### Phase 3: Frontend Updates

- [ ] **Task 9**: Update `CounterDetail` to show authority/owner
- [ ] **Task 10**: Disable/hide increment button for non-owners in UI
- [ ] **Task 11**: Handle `Unauthorized` error in mutation hook (toast/alert)
- [ ] **Task 12**: Update `CounterBoard` to indicate ownership (optional badge)

### Checkpoint: Frontend Integration
- [ ] `npm run build` succeeds in app
- [ ] `npm run lint` passes
- [ ] Manual test: owner can increment, non-owner gets error

### Phase 4: Migration/Compatibility (Optional)

- [ ] **Task 13**: Decide handling for existing counters without authority
  - Option A: Treat as ownerless (anyone can increment) — backward compat
  - Option B: Require migration — cleaner but breaking
- [ ] **Task 14**: If Option B, add migration instruction or script

## Risks and Mitigations

| Risk | Impact | Mitigation |
|------|--------|------------|
| Existing counters lack authority field | High | Option A: default to permissionless for legacy; Option B: migration required |
| PDA collision if seeds change | High | Keep same seeds `["counter", name]` |
| Frontend shows stale data after init | Medium | Refetch counter after creation |
| User creates counter but can't increment (bug) | High | Test owner flow thoroughly; assert authority set |

## Open Questions

1. **Legacy counters**: How should counters created before this change behave? (Option A: permissionless, Option B: frozen until migrated)
2. **Transfer ownership**: Should we add a `transfer_authority` instruction in v2?
3. **Counter deletion**: Should owner be able to close counter and reclaim rent?

## Definition of Done

- Program builds, tests pass
- Client regenerates with correct types
- Frontend builds, lints, and owner can increment while non-owner gets clear error
- All existing tests still pass