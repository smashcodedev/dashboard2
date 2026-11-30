---
title: How Calculations Work
summary: Formula reference for the Overview financial and cash-flow cards.
---
## Formula reference

| Stat Name | One-line formula |
| --- | --- |
| Net Sales (PKR) | Sum of `totalAmount` for Delivered or Reattempt-Delivered orders, grouped across Website, Daraz, WhatsApp, and Self. |
| Net Sales (Units) | Sum of `quantity` for Delivered or Reattempt-Delivered orders, grouped across Website, Daraz, WhatsApp, and Self. |
| Direct Costs | Sum of `productCost + designCost` for Delivered or Reattempt-Delivered orders. |
| Gross Profit | Net Sales (PKR) minus Direct Costs. |
| Indirect Costs | Sum of `darazCommission + handleFee + freeShipping + paymentFee + tax` for Delivered or Reattempt-Delivered orders. |
| Advertisement Expense | Sum of `amount` from all marketing records within the selected date range. |
| Damage Cost | When damage is enabled, sum positive `damageCost` from Reattempt-In-Progress, Reattempt-Delivered, and Reattempt Returned orders plus all standalone damage-record costs; otherwise 0. |
| Returns | For Daraz, Website, and WhatsApp return/reattempt-returned/declined/broken orders, sum `productCost + adjusted designCost + freeShipping + paymentFee`, where adjusted design cost deducts 60 for Fine returned or reattempt-returned items. |
| Net Profit/Loss | Gross Profit minus Indirect Costs, enabled Advertisement Expense, enabled Damage Cost, and Returns for Daraz, Website, and WhatsApp. |
| To Receive | Sum of `paymentToReceive` for Delivered or Reattempt-Delivered orders. |
| Returned Orders Delivery Fee | Sum of `freeShipping` for Return, Reattempt Returned, Declined, or broken orders. |
| Reattempt Delivery Cost | Sum of positive `damageCost` from Reattempt-In-Progress, Reattempt-Delivered, and Reattempt Returned orders. |
| Final Amount | To Receive minus Returned Orders Delivery Fee minus Reattempt Delivery Cost. |
| Received | Sum of `amount` from payment records within the selected date range. |
| Pending | Final Amount minus Received. |

## Overview roll-up
