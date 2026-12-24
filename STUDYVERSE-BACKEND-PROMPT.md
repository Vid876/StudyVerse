# Step By Step Study • Product and engineering brief

Build an operator dashboard and a reliable student account system for Step By Step Study, a learning campus for students from class 6 through graduation. Give the owner a clear view of activity, content, subscriptions and service health. Preserve existing Classic logins, saved builds, the practice experience and authenticated four-seat buzzer rooms. Ship in independently testable stages. Record evidence for each release and identify unconnected services clearly.

## Student experience

Create a responsive, keyboard-accessible sign-up form in English. Group the fields under Account, About you and Learning goals. Capture a public username, a private name, email, mobile number, age, current class or education level, study interest and password. Explain which fields classmates can see. Minimize collection from children and support guardian approval before collecting personal information where required. Use email or username to sign in. Preserve older accounts and offer a profile completion path.

Implement email-only password recovery with the same response for known and unknown email addresses. Use a short-lived, one-time token, rate limits, and session revocation after a reset. Keep credentials and reset links out of analytics, application logs and public APIs. Provide account-specific settings for clothing, avatar appearance, motion and study goals. Make the distinction between a local practice profile and an online account visible.

## Owner console

- Authenticate the owner independently. Check access on every privileged request. Deny production access when the owner secret is missing. Mask student contact details by default. Record sensitive reads and administrative changes in an audit trail.
- Show registered accounts, recent sign-ins, active players, online rooms, successful rounds, gross receipts, refunds, net receipts and active plans. Label the date range, currency and data source. Use real empty states when there is no activity.
- Search and paginate students. Show age, class, goals, account status, last login and subscription history. Allow the owner to suspend access, restore access, close a disruptive room, pause new games, adjust round rules and manage book benefits.
- Let an editor draft, publish, revise and unpublish study articles. Deliver public HTML with durable URLs, useful titles, descriptions, canonical links and a current sitemap. Keep private pages out of search. Measure search visibility without promising a particular rank.
- Treat subscriptions, book access and revenue as separate records. Grant complimentary books only during valid entitlements. Never count an unpaid grant, a failed checkout or in-game points as revenue. Deduplicate receipts and refunds by reference. Before enabling online billing, verify provider events on the server and reconcile settlements.

## Multiplayer and operations

The server owns room membership, one seat per account, synchronized countdowns, questions, buzzer claims, answer deadlines and score changes. Chat never submits an answer. Make one atomic decision per turn and reject stale actions. Isolate independent rooms so one hot table cannot serialize the whole campus. Keep personal data out of game snapshots. Use bounded inputs and histories, indexed queries, request limits, safe retries and reliable reconnects.

Plan capacity for 10,000 simultaneous learners across 2,500 independent four-seat tables. Benchmark a representative mix of sign-in, joining, discussion, buzzing, answering and reconnecting. Record throughput, p50/p95/p99 latency, incorrect double awards, error rate and database contention. Separate in-process benchmarks from full network and production measurements. Document capacity limits, alerts, backup and restore, migration and rollback steps. Never claim a load target has been met without a measured end-to-end test.

## Delivery

Use the existing Node, SQLite and Vercel/Neon stack where practical. Keep dependencies and credentials out of the repository. Provide a runnable local build, schema changes, a protected admin interface, an integration checklist, and automated tests covering permissions, privacy, reset replay, billing, book expiry, unpublished content and concurrent rooms. Report what works locally, what has been deployed and what requires provider setup. Keep private study materials outside the release.
