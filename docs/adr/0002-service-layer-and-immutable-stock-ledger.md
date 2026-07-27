# 2. Service-Layer Pattern & Append-Only Stock Ledger

* **Status**: Accepted
* **Date**: 2026-07-27
* **Context**: Inventory calculations and state transitions (POs, SOs, Transfers, RMAs) must be deterministic, audit-traceable, and protected against race conditions.

## Context and Problem Statement

Directly mutating inventory quantities inside API views leads to race conditions, unaccounted inventory drift, and untraceable stock adjustments. We need a transactional design for inventory movements.

## Decision Drivers

- **Data Integrity**: Stock levels must equal the sum of historical movements.
- **Auditability**: Every inventory change must record user, location, order ID, and reason code.
- **State Machine Integrity**: Purchase Orders, Sales Orders, and RMAs must follow strict state transition graphs.

## Decision Outcome

1. **Service Layer Pattern**: Business transitions are isolated in `services.py` modules (`apps/orders/services.py`, `apps/inventory/services.py`, `apps/rma/services.py`). Views function strictly as HTTP validation wrappers.
2. **Immutable Stock Ledger**: All inventory adjustments write append-only entries to `StockLedgerEntry` (`delta`, `location`, `variant`, `reason`, `user`, `timestamp`).
3. **State Machine Enforcement**: Orders follow strict valid transition rules:
   - **PO**: `Draft → Submitted → Approved → Ordered → Received → Closed` (Receiving credits stock ledger).
   - **SO**: `Draft → Confirmed → Packed → Shipped → Delivered → Closed` (Confirming reserves stock, shipping debits stock ledger).

## Consequences

### Positive
- Zero untracked stock modifications. Full audit history.
- Easy rollbacks and RMA restocking integrations.
- Views remain clean and testable.

### Negative
- Higher database row count in `StockLedgerEntry` (mitigated by indexing `organization_id`, `location_id`, and `variant_id`).
