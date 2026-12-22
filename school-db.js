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
CREATE TABLE IF NOT EXISTS sv_posts (slug text PRIMARY KEY, title text NOT NULL, excerpt text NOT NULL, body text NOT NULL, published integer NOT NULL, updated bigint NOT NULL);
CREATE TABLE IF NOT EXISTS sv_desks (code text PRIMARY KEY, revision integer NOT NULL, snapshot text NOT NULL, touched bigint NOT NULL);
CREATE INDEX IF NOT EXISTS sv_desks_recent ON sv_desks(touched DESC);
CREATE TABLE IF NOT EXISTS sv_buckets (bucket text PRIMARY KEY, hits integer NOT NULL, until_ms bigint NOT NULL);
CREATE TABLE IF NOT EXISTS sv_visits (day text PRIMARY KEY, hits integer NOT NULL);
`
function sqliteAdapter(db){
  db.exec(schema)
  db.exec('INSERT OR IGNORE INTO sv_profiles(actor) SELECT lower(name) FROM users')
  return async (text,args=[])=>db.prepare(text).all(...args)
}
function postgresAdapter(query){
  let ready
  return async(text,args=[])=>{
    ready??=query(`DO $setup$ BEGIN
      PERFORM pg_advisory_xact_lock(728531);
      ${schema}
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
