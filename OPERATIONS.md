# Step By Step Study owner guide

## Access

Open [Step By Step Study Admin Login](https://stepbystepstudy.vercel.app/admin). The admin ID and initial password are in the private local file `data/StudyVerse-admin.txt`. Enter them directly on that page. Save the password in a password manager and use **Change password** in the dashboard to set your own. A change ends the session and invalidates the initial password. The local file is not updated. Never share it, commit it or paste the password into a URL. There is no student email reset for the administrator.

The public login page is in the sitemap. The console data comes from authenticated, non-cacheable POST requests to `/api/admin`. Admin sessions expire after 30 minutes. Signing in again replaces the previous admin session. Signing out leaves student sessions alone. A student account cannot activate admin access. Old `/#admin` links redirect to the separate page and the old activation code is retired.

For development, use [the local admin page](http://127.0.0.1:3210/admin) with the separate `data/StudyVerse-admin-local.txt` credentials. Local SQLite and production Neon are independent. The private files are excluded from Git and deployment. Only salted scrypt verifiers for the initial credentials are in the server configuration. After first login the database row is authoritative. Back up that row with the database, and preserve the current password separately. Avoid rolling back to a build with student-linked owner access.

## Daily controls

- **Overview** shows account totals, sessions that have not expired, tables updated within five minutes, confirmed end-of-round screens and manual INR receipts. Page opens are recorded per app load in UTC. They can include repeat visits. Sign-ups and event history begin when this version is installed.
- **Students** supports search and 20 records per page. Contact data is masked in the list. Opening a record creates an audit entry. Suspension revokes sign-in. Contact fields and age are self-reported. The permission checkbox is a declaration. Review the student privacy process, guardian verification, data retention and support channels before onboarding children at scale.
- **Games & rooms** changes timing, points, new-round availability, campus notices and included guides. It also lets the owner close running campus tables. Changes to round rules apply from the next round. Classic builds are a separate mode.
- **Subscriptions** lists UPI orders for manual review. Verify the actual bank credit, UTR, amount, date and order note before activation. Request correction for an unmatched reference. Complimentary access is managed separately in the student profile. Setting it to zero ends the grant only. If a student gets access while a payment is under review, verification extends the existing expiry by the full purchased period and records income once on the verification date. Built-in practice guides are browser assets. Plus tests and reports require server-side access.
- **Free entries and book rewards** follow the student account. Back up `sv_trials` and `sv_book_rewards` with the orders. Previously shared mobile numbers remain on the original profiles. New signups and profile completion must use a different mobile number or leave the optional field blank.
- **Revenue** includes verified UPI orders and other recorded receipts in paise. Only record other income once. Issue refunds externally before recording them. Recording a refund ends the linked pass and removes its book points and redemptions. The calculator is hypothetical. No automatic reconciliation or recurring billing is enabled. See the [revenue guide](REVENUE-MODEL.md). Earlier ledger rows are retained and imported into sv_orders. Back up orders before rollback. The previous version cannot read new orders.
- **Blog** creates drafts and publishes plain-text articles under `/blog/<slug>`. Unpublishing removes the article from the public list and sitemap. The public blog and sitemap are served from the database. Use meaningful titles and original explanations. Follow the [Google search starter guide](https://developers.google.com/search/docs/fundamentals/seo-starter-guide). A specific search rank cannot be guaranteed.
- **Activity** shows the latest account and owner events. Never store login secrets in public fields.

## Providers and operations

Vercel uses the existing Neon connection. New tables and indexes are added on first use. Existing usernames are imported without copying password verifiers. The new account session replaces old browser sessions. The project uses the existing password hash format and an HTTP-only session cookie. Set `RESEND_API_KEY` and `STUDYVERSE_FROM` on the server to enable [email delivery](https://resend.com/docs/api-reference/emails/send-email). Use a verified domain. Set `STUDYVERSE_ORIGIN` for a custom site origin. Test delivery to a controlled mailbox before announcing recovery. Reset links have a 15-minute lifetime. Only their digests are stored. See the [OWASP recovery guidance](https://cheatsheetseries.owasp.org/cheatsheets/Forgot_Password_Cheat_Sheet.html).

Run `node --test test.js campus.test.js school.test.js sales.test.js` and `node tools/site.js` before release. The tests use temporary data and a simulated mailbox. Production credentials, PDF materials and the private credential files stay outside the public build.

## Capacity and recovery

Campus games use an independent database row and revision for each table. Each claim, chat message and answer uses a conditional write to that room. A losing request reloads the latest state before retrying. Polls check session, profile, room and controls in one query. Practice runs on the device. Classic and sign-in still use the existing shared game state and can bottleneck under bursts. Existing pre-upgrade campus rooms need to be recreated.

`node tools/room-benchmark.js 2500` simulates 10,000 seats against an in-memory SQLite database in batches of 25 rooms. It measures game operations, excluding network, credential hashing, Vercel and Neon. It does not establish production capacity.

Before a large launch, measure login bursts, concurrent game actions, database CPU, retries, API p95/p99, provider quotas and error rates in a separate staging environment. Start with 25, then 100, 500 and 2,500 active rooms. At 650 ms polling, 10,000 active clients could request over 15,000 reads per second. Budget for managed realtime delivery, separate account session storage and regional capacity before claiming that scale. Pause new rounds if service degrades.

Maintain a recoverable database backup and test restoration on an isolated branch before a migration. For a frontend regression, restore the last known working deployment in Vercel. The pre-dashboard version lacks the account gate and suspension controls. Restrict access during any rollback to that version. Preserve the new tables for recovery. Investigate failed email events and avoid logging raw request bodies.
