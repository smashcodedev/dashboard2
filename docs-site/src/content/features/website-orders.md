---
title: Website Orders
icon: globe
summary: Bring website-originated orders into the operational sales workflow.
---
## What it does

This queue displays orders submitted from the website. Administrators can activate or deactivate an order and prepare it for operational fulfilment.

## How it works

1. A website order appears in its own queue.
2. An admin reviews it and sets whether it is active.
3. When prepared for operations, it becomes a sales record with Website as its channel.
4. The created sale starts as order-confirm with a Pending payment status.

## Business rules & edge cases

Website orders can include packing images and order communication actions. After conversion, their normal production, delivery, payment, and profit management occurs in Sales.

## Related roles/permissions

Admin only.
