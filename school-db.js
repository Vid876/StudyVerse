'use strict'
// All timestamps are UTC milliseconds. No credentials or contact fields are
// replicated into the live room JSON.
const schema=`
CREATE TABLE IF NOT EXISTS sv_profiles (
  actor text PRIMARY KEY, email text UNIQUE, details text NOT NULL DEFAULT '{}',
  joined bigint, last_login bigint, blocked integer NOT NULL DEFAULT 0,
  sid text UNIQUE, expires bigint, room text, premium bigint NOT NULL DEFAULT 0,
  reset_hash text UNIQUE, reset_until bigint, verified integer NOT NULL DEFAULT 0
);
CREATE TABLE IF NOT EXISTS sv_admin (
  actor text PRIMARY KEY, salt text NOT NULL, verifier text NOT NULL, sid text UNIQUE, expires bigint NOT NULL
);
CREATE TABLE IF NOT EXISTS sv_control (setting text PRIMARY KEY, value text NOT NULL);
CREATE TABLE IF NOT EXISTS sv_activity (event_id text PRIMARY KEY, actor text, kind text NOT NULL, info text, created bigint NOT NULL);
CREATE INDEX IF NOT EXISTS sv_activity_recent ON sv_activity(created DESC);
CREATE INDEX IF NOT EXISTS sv_activity_person ON sv_activity(actor,created DESC);
CREATE INDEX IF NOT EXISTS sv_profiles_recent ON sv_profiles(last_login DESC);
CREATE INDEX IF NOT EXISTS sv_profiles_joined ON sv_profiles(joined);
CREATE INDEX IF NOT EXISTS sv_profiles_room ON sv_profiles(room);
CREATE TABLE IF NOT EXISTS sv_ledger (reference text PRIMARY KEY, actor text NOT NULL, amount integer NOT NULL, refund_of text UNIQUE, created bigint NOT NULL);
CREATE TABLE IF NOT EXISTS sv_orders (
  id text PRIMARY KEY, actor text NOT NULL, plan text NOT NULL, amount integer NOT NULL CHECK(amount>0),
  days integer NOT NULL, created bigint NOT NULL, state text NOT NULL, submitted text,
  receipt text UNIQUE, paid bigint, expires bigint, refunded bigint
);
CREATE UNIQUE INDEX IF NOT EXISTS sv_open_order ON sv_orders(actor) WHERE state IN ('pending','review','correct');
CREATE INDEX IF NOT EXISTS sv_order_actor ON sv_orders(actor,created DESC);
CREATE INDEX IF NOT EXISTS sv_order_status ON sv_orders(state,created);
CREATE INDEX IF NOT EXISTS sv_order_paid ON sv_orders(paid DESC);
CREATE TABLE IF NOT EXISTS sv_maths (
  id text PRIMARY KEY,actor text NOT NULL,level integer NOT NULL,started bigint NOT NULL,finished bigint,
  size integer NOT NULL,score integer,paper text NOT NULL,answers text
);
CREATE INDEX IF NOT EXISTS sv_math_student ON sv_maths(actor,finished DESC);
CREATE INDEX IF NOT EXISTS sv_math_open ON sv_maths(actor,started) WHERE finished IS NULL;
CREATE TABLE IF NOT EXISTS sv_posts (slug text PRIMARY KEY, title text NOT NULL, excerpt text NOT NULL, body text NOT NULL, published integer NOT NULL, updated bigint NOT NULL);
CREATE TABLE IF NOT EXISTS sv_desks (code text PRIMARY KEY, revision integer NOT NULL, snapshot text NOT NULL, touched bigint NOT NULL);
CREATE INDEX IF NOT EXISTS sv_desks_recent ON sv_desks(touched DESC);
CREATE TABLE IF NOT EXISTS sv_buckets (bucket text PRIMARY KEY, hits integer NOT NULL, until_ms bigint NOT NULL);
CREATE TABLE IF NOT EXISTS sv_visits (day text PRIMARY KEY, hits integer NOT NULL);
`
const views=`
CREATE VIEW IF NOT EXISTS sv_income AS
  SELECT receipt AS reference,actor,amount,CAST(NULL AS text) AS refund_of,paid AS created,refunded,plan FROM sv_orders WHERE paid IS NOT NULL
  UNION ALL SELECT id,actor,-amount,receipt,refunded,refunded,plan FROM sv_orders WHERE refunded IS NOT NULL;
CREATE VIEW IF NOT EXISTS sv_access AS
  SELECT p.actor,CASE WHEN p.premium>COALESCE(o.ends,0) THEN p.premium ELSE COALESCE(o.ends,0) END AS access_end
  FROM sv_profiles p LEFT JOIN (SELECT actor,MAX(expires) AS ends FROM sv_orders WHERE state='paid' AND days>0 GROUP BY actor) o ON p.actor=o.actor;
`
// Preserve prior manual receipts and full refunds. New operations use one order row
// for both access and income, so a partial write cannot grant unrecorded access.
const migrate=`INSERT INTO sv_orders(id,actor,plan,amount,days,created,state,receipt,paid,refunded)
  SELECT 'legacy-'||l.reference,l.actor,'manual',l.amount,0,l.created,
    CASE WHEN r.created IS NULL THEN 'paid' ELSE 'refunded' END,l.reference,l.created,r.created
  FROM sv_ledger l LEFT JOIN sv_ledger r ON r.refund_of=l.reference WHERE l.amount>0 ON CONFLICT DO NOTHING`
function sqliteAdapter(db){
  db.exec(schema)
  db.exec(views)
  db.exec(migrate)
  db.exec('INSERT OR IGNORE INTO sv_profiles(actor) SELECT lower(name) FROM users')
  return async (text,args=[])=>db.prepare(text).all(...args)
}
function postgresAdapter(query){
  let ready
  return async(text,args=[])=>{
    ready??=query(`DO $setup$ BEGIN
      PERFORM pg_advisory_xact_lock(728531);
      ${schema}
      IF to_regclass('sv_income') IS NULL OR to_regclass('sv_access') IS NULL THEN
        ${views.replaceAll('CREATE VIEW IF NOT EXISTS','CREATE OR REPLACE VIEW')}
      END IF;
      IF NOT EXISTS (SELECT 1 FROM sv_control WHERE setting='orders_imported') THEN
        ${migrate};
        INSERT INTO sv_control VALUES ('orders_imported','1');
      END IF;
      IF to_regclass('sv_accounts') IS NOT NULL AND NOT EXISTS (SELECT 1 FROM sv_control WHERE setting='imported') THEN
        INSERT INTO sv_profiles(actor) SELECT lower(name) FROM sv_accounts ON CONFLICT DO NOTHING;
        INSERT INTO sv_control VALUES ('imported','1') ON CONFLICT DO NOTHING;
      END IF;
    END; $setup$`).catch(e=>{ready=null;throw e})
    await ready
    let i=0
    return query(text.replace(/\?/g,()=>'$'+(++i)),args.map(v=>v==null?null:String(v)))
  }
}
module.exports={sqliteAdapter,postgresAdapter}
