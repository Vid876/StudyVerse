'use strict'

// Neon SQL over HTTPS. The connection string comes only from Vercel's production
// integration. No password, session token or SQL is exposed to the browser.
function neon(connection,raw=true){
  const url=new URL(connection)
  if(!['postgresql:','postgres:'].includes(url.protocol)||!/^ep-[a-z0-9-]+\.[a-z0-9.-]+\.neon\.tech$/.test(url.hostname)){
    throw Error('Step By Step Study requires its Neon database.')
  }
  const endpoint='https://'+url.hostname.replace(/^[^.]+\./,'api.')+'/sql'
  return async function sql(query,params=[]){
    const response=await fetch(endpoint,{
      method:'POST',redirect:'error',signal:AbortSignal.timeout(12000),
      headers:{'Content-Type':'application/json','Neon-Connection-String':connection,
        'Neon-Raw-Text-Output':'true','Neon-Array-Mode':'true'},
      body:JSON.stringify({query,params})
    })
    const result=await response.json()
    if(!response.ok||!Array.isArray(result.rows)){
      // Never log the response body, which may contain SQL parameters.
      const code=/^[A-Z0-9]{5}$/.test(result.code)?result.code:'HTTP'+response.status
      throw Object.assign(Error('Database request failed.'),{code})
    }
    if(raw)return result.rows
    return result.rows.map(row=>Object.fromEntries(result.fields.map((field,i)=>{
      const value=row[i]
      return [field.name,value!==null&&[20,21,23,1700].includes(+field.dataTypeID)?Number(value):value]
    })))
  }
}

async function setup(sql){
  await sql(`CREATE TABLE IF NOT EXISTS sv_accounts (
    id text PRIMARY KEY, name text NOT NULL, salt text NOT NULL, verifier text NOT NULL,
    avatar jsonb NOT NULL, coins integer NOT NULL CHECK(coins>=0), earned integer NOT NULL,
    owned integer NOT NULL, resume jsonb
  )`)
  await sql('ALTER TABLE sv_accounts ADD COLUMN IF NOT EXISTS listed boolean NOT NULL DEFAULT false')
  await sql(`CREATE TABLE IF NOT EXISTS sv_builds (
    id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY, owner text NOT NULL REFERENCES sv_accounts(id),
    build jsonb NOT NULL
  )`)
  await sql('CREATE INDEX IF NOT EXISTS sv_personal ON sv_builds(owner,id DESC)')
  await sql(`CREATE TABLE IF NOT EXISTS sv_live (
    singleton boolean PRIMARY KEY CHECK(singleton), version bigint NOT NULL,
    world jsonb NOT NULL, views jsonb NOT NULL
  )`)
  await sql("INSERT INTO sv_live VALUES (true,0,'{}','{}') ON CONFLICT DO NOTHING")
}

// The revision check, seat changes, coin balance, checkpoint and build history
// commit as one SQL statement. Losing a race writes nothing, so callers can retry.
const commitSQL=`WITH tick AS (
    UPDATE sv_live SET version=version+1,world=$2::jsonb,views=$3::jsonb
    WHERE singleton AND version=$1 RETURNING version
  ), changes AS (
    SELECT x.* FROM tick CROSS JOIN jsonb_to_recordset($4::jsonb) AS x(
      id text,name text,salt text,verifier text,avatar jsonb,coins int,earned int,owned int,resume jsonb,listed boolean,enrollment jsonb)
  ), created AS (
    INSERT INTO sv_accounts(id,name,salt,verifier,avatar,coins,earned,owned,resume)
    SELECT id,name,salt,verifier,avatar,coins,earned,owned,resume FROM changes
    WHERE verifier IS NOT NULL RETURNING id
  ), enrolled AS (
    INSERT INTO sv_profiles(actor,email,details,joined,mobile_key)
    SELECT id,enrollment->>'email',(enrollment->'details')::text,(enrollment->>'joined')::bigint,enrollment->>'mobileKey'
    FROM changes WHERE verifier IS NOT NULL AND enrollment IS NOT NULL
  ), saved AS (
    UPDATE sv_accounts a SET avatar=c.avatar,coins=c.coins,earned=c.earned,owned=c.owned,resume=c.resume,listed=c.listed
    FROM changes c WHERE a.id=c.id AND c.verifier IS NULL RETURNING a.id
  ), history AS (
    INSERT INTO sv_builds(owner,build)
    SELECT b.owner,b.build FROM tick CROSS JOIN jsonb_to_recordset($5::jsonb) AS b(owner text,build jsonb)
    RETURNING id
  )
  SELECT version FROM tick`

function postgres(connection){
  const sql=neon(connection)
  let ready
  async function read(query,params){
    try{return await sql(query,params)}
    catch(err){
      if(!['42P01','42703'].includes(err.code))throw err
      ready??=setup(sql).finally(()=>{ready=null})
      await ready
      return sql(query,params)
    }
  }
  return {
    async poll(token){
      const [[value]]=await read('SELECT (views -> $1::text)::text FROM sv_live WHERE singleton',[token])
      return value&&JSON.parse(value)
    },
    async load(username){
      const [[version,world,account]]=await read(`SELECT version,world::text,
        (SELECT row_to_json(a)::text FROM (
          SELECT id,name,salt,verifier,avatar,coins,earned,owned,resume,listed
          FROM sv_accounts WHERE id=$1
        ) a) FROM sv_live WHERE singleton`,[username])
      return {version,world:JSON.parse(world),account:account&&JSON.parse(account)}
    },
    async commit({version,world,views,changes,builds}){
      const rows=await sql(commitSQL,[String(version),...[world,views,changes,builds].map(v=>JSON.stringify(v))])
      return rows.length===1
    },
    async library(uid){
      const rows=await sql('SELECT build::text FROM sv_builds WHERE owner=$1 ORDER BY id DESC LIMIT 50',[uid])
      return rows.map(([b])=>JSON.parse(b))
    },
    async ranks(){
      const rows=await read('SELECT name,earned,avatar::text FROM sv_accounts WHERE listed AND earned>0 ORDER BY earned DESC,id LIMIT 10')
      return rows.map(([name,earned,avatar])=>({name,earned:Number(earned),look:JSON.parse(avatar)}))
    }
  }
}
module.exports={postgres,neon}
