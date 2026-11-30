---
title: Payments
icon: credit-card
summary: Record received money and reconcile it with pending sales.
---
## What it does

Payments creates a receipt record and links it to one or more sales awaiting payment.

## How it works

1. An admin opens the pending-sales selector.
2. They choose one or more orders and enter source, amount, date, and comments.
3. The payment is saved and linked orders are marked Received.
4. Overview compares delivered expected receipts with recorded payments to show the remaining amount.

## Business rules & edge cases

Only Pending sales are eligible for selection. Payment edits and deletions reconcile the payment status of linked sales.

## Related roles/permissions

Admin only.
