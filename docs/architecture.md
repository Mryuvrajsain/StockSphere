# System Architecture & Technical Specifications

## Multi-Tenancy & Data Model
Every tenant model inherits from `OrgScopedModel` in `apps.common.models`. Multi-tenancy is enforced through `OrgScopedQuerySet` filtering every queryset by `request.headers['X-Organization-Id']` and `request.user` membership.

## State Machines
- **Purchase Order**: `Draft -> Submitted -> Approved -> Ordered -> Partially Received -> Received -> Closed / Cancelled`
- **Sales Order**: `Draft -> Confirmed -> Packed -> Shipped -> Delivered -> Closed / Cancelled / Returned`
- **RMA**: `Requested -> Approved / Rejected -> Item Received -> Inspected -> Resolved -> Closed`

## Service Layer Pattern
All business transitions live in `services.py` modules:
- `apps/orders/services.py`
- `apps/inventory/services.py`
- `apps/inventory_ops/services.py`
- `apps/rma/services.py`

Views function as thin validation and HTTP presentation wrappers around service calls.
