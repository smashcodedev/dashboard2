---
title: Damage
icon: triangle-alert
summary: Track financial loss from damaged items and orders.
---
## What it does

Damage records standalone incidents and presents damage amounts attached to qualifying reattempted sales.

## How it works

1. An admin records customer, date, amount, and a description.
2. Reattempt-related orders can also carry a damage amount.
3. The Overview combines eligible order damage and standalone damage into its damage total.

## Business rules & edge cases

The dashboard can include or exclude damage from net profit. Reattempt-in-progress, reattempt-delivered, and reattempt-returned orders are eligible when they have a positive damage cost.

## Related roles/permissions

Admin only.
