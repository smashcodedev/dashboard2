---
title: Data Flow
summary: How operational records combine to power the dashboard.
---
## Core records

The dashboard keeps separate records for users, sales, website orders, inventory, assets, payments, marketing, damage, and cost configurations.

## How information connects

A sale uses the cost configuration for its date to calculate product cost and profit. Payment records connect to one or more sales and update their payment status. Marketing records can be allocated across sales linked to the same ad. Damage records and damage assigned to reattempted orders feed the damage totals.

## Reporting outcome

The Overview combines those records with selected date and platform filters. It then shows operational counts, expected and received money, direct and indirect costs, return impact, damage impact, and profit.
