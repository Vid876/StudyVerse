# StudyVerse owner guide

## Access

Open [StudyVerse](https://studyverse-self.vercel.app/). Sign in with your existing username and password, or register your own account. If the account predates student profiles, complete the fields in Settings and save them. Sign in again before activating if more than ten minutes have passed.

Open [the owner console](https://studyverse-self.vercel.app/#admin). Check the username before confirming. The initial activation code is in the local project file `data/StudyVerse-owner.txt`. Treat it as a credential. Never paste it into chat, commit it or put it in a browser URL. Only its digest is deployed. The first successful activation binds one signed-in username to the owner role for that database. Local SQLite and production Neon are independent. Keep the file private until production activation succeeds. Future visits use the same account. If private activation material is lost or exposed, replace the proof before onboarding.

## Daily controls

- **Overview** shows account totals, sessions that have not expired, tables updated within five minutes, confirmed end-of-round screens and manual INR receipts. Page opens are recorded per app load in UTC. They can include repeat visits. Sign-ups and event history begin when this version is installed.
- **Students** supports search and 20 records per page. Contact data is masked in the list. Opening a record creates an audit entry. Suspension revokes sign-in. Contact fields and age are self-reported. The permission checkbox is a declaration. Review the student privacy process, guardian verification, data retention and support channels before onboarding children at scale.
- **Games & rooms** changes timing, points, new-round availability, campus notices and included guides. It also lets the owner close running campus tables. Changes to round rules apply from the next round. Classic builds are a separate mode.
- **Subscriptions** sets a student's access end date relative to today. Zero ends the grant. Reopening E-Books refreshes entitlement status. Built-in practice guides are browser assets. Use access-controlled storage before selling confidential books.
- **Revenue** records manual payments and full refunds in paise, with unique receipt references. No money moves through these controls. Net receipts exclude operating costs and taxes. No payment provider, automated reconciliation or recurring billing is enabled. Keep card and banking details out of the reference field.
- **Blog** creates drafts and publishes plain-text articles under `/blog/<slug>`. Unpublishing removes the article from the public list and sitemap. The public blog and sitemap are served from the database. Use meaningful titles and original explanations. Follow the [Google search starter guide](https://developers.google.com/search/docs/fundamentals/seo-starter-guide). A specific search rank cannot be guaranteed.
- **Activity** shows the latest account and owner events. Never store login secrets in public fields.

## Providers and operations

Vercel uses the existing Neon connection. New tables and indexes are added on first use. Existing usernames are imported without copying password verifiers. The new account session replaces old browser sessions. The project uses the existing password hash format and an HTTP-only session cookie. Set `RESEND_API_KEY` and `STUDYVERSE_FROM` on the server to enable [email delivery](https://resend.com/docs/api-reference/emails/send-email). Use a verified domain. Set `STUDYVERSE_ORIGIN` for a custom site origin. Test delivery to a controlled mailbox before announcing recovery. Reset links have a 15-minute lifetime. Only their digests are stored. See the [OWASP recovery guidance](https://cheatsheetseries.owasp.org/cheatsheets/Forgot_Password_Cheat_Sheet.html).

Run `node --test test.js campus.test.js school.test.js` and `node tools/site.js` before release. The tests use temporary data and a simulated mailbox. Production credentials, PDF materials and the activation file stay outside the public build.

## Capacity and recovery

Campus games use an independent database row and revision for each table. Each claim, chat message and answer uses a conditional write to that room. A losing request reloads the latest state before retrying. Polls check session, profile, room and controls in one query. Practice runs on the device. Classic and sign-in still use the existing shared game state and can bottleneck under bursts. Existing pre-upgrade campus rooms need to be recreated.

`node tools/room-benchmark.js 2500` simulates 10,000 seats against an in-memory SQLite database in batches of 25 rooms. It measures game operations, excluding network, credential hashing, Vercel and Neon. It does not establish production capacity.

Before a large launch, measure login bursts, concurrent game actions, database CPU, retries, API p95/p99, provider quotas and error rates in a separate staging environment. Start with 25, then 100, 500 and 2,500 active rooms. At 650 ms polling, 10,000 active clients could request over 15,000 reads per second. Budget for managed realtime delivery, separate account session storage and regional capacity before claiming that scale. Pause new rounds if service degrades.

Maintain a recoverable database backup and test restoration on an isolated branch before a migration. For a frontend regression, restore the last known working deployment in Vercel. The pre-dashboard version lacks the account gate and suspension controls. Restrict access during any rollback to that version. Preserve the new tables for recovery. Investigate failed email events and avoid logging raw request bodies.
