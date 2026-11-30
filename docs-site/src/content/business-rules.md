---
title: Business Rules
summary: The key validations, calculations, and operational rules used across the dashboard.
---
## Order entry

A sale needs an order date, sales channel, order and tracking identifiers, customer name, product category/type, quantity, and sales price. New orders begin as **order-confirm** and their payment begins as **Pending**.

## Financial calculation

Total sales value is quantity multiplied by sales price. The system then applies the cost configuration that was effective on the order date. It deducts applicable commission, handling, shipping, payment, tax, and advertising costs to calculate payment to receive and net profit.

## Channel commission

Daraz orders receive product-specific commission: mugs use 17.5%; crochet bags use 17%; crochet gajras use 20%; and crochet keyrings use 15%. Other channels do not receive Daraz commission.

## Payment rule

Only orders with a Pending payment status appear for payment selection. Recording a payment against an order changes that order to **Received**. Removing or reconciling a payment can return the related order to Pending when appropriate.

## Reporting rule

Delivered and reattempt-delivered orders contribute to delivered sales, expected receipts, and core profitability reporting. Returns, declines, and breakages are treated as return/loss outcomes.
