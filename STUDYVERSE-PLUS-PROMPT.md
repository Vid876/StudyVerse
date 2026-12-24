# Step By Step Study Plus frontend brief

Update the existing Step By Step Study student interface. Keep the current design, navigation, login flow and multiplayer rules intact. Limit backend changes to Plus pricing and duration handling. Use the existing stack without adding dependencies.

## Trial and access

- Let visitors browse the homepage, campus, room directory, games and pricing. Ask them to sign in or create an account when they try to play. Return them to the selected activity after authentication.
- Give each free learner three shared entries across solo games, study rooms and live rooms. Count a solo game when it starts, a practice room when it opens and an online room when the learner actually gets a seat. One room visit covers its discussion and questions. Show how many free entries remain.
- Do not charge an entry for browsing, signing in, refreshing an existing visit, waiting to join, a failed request or a reconnect. A new solo game or a fresh room visit counts again.
- On the fourth attempt and each subsequent attempt, block entry and open a keyboard-accessible dialog explaining that Step By Step Study Plus is required. Offer a clear path to compare plans and an option to return to browsing. Apply this rule to direct links and campus entrances as well as buttons.
- Let learners with an active pass enter without consuming free entries. Use the existing account's pass expiry. Keep trial usage separate for each account in this browser, including after sign-out. This client-side count cannot enforce a shared limit across devices or survive cleared browser storage.

## Plans and checkout

Show a free trial and exactly four Plus options in this order.

| Price | Access period |
| --- | --- |
| ₹11 | 3 months |
| ₹49 | 6 months |
| ₹99 | 1 year |
| ₹149 | 2 years |

Use the server catalogue for every price and duration. Give each offer a new plan ID. Show the same term in checkout, verification, order history and sales reports. Use the existing UPI flow and retain adult review and manual verification. Calculate calendar months from verification in India, clamping to the last day of the target month when necessary. Preserve existing passes, pending orders and receipts with their original terms. Retire the ₹99 30-day and ₹249 90-day offers from new purchases.

## Acceptance checks

Verify all four prices, free entries one through three, the fourth-entry dialog, direct links, different accounts, active and expired passes, page refresh and live admission. Check desktop and mobile layouts. Test all four orders using isolated data, including UPI amounts, manual verification and expiry. Keep live payment records and unrelated features unchanged. Push the tested code to the existing GitHub repository without changing its visibility and verify the Vercel deployment.
