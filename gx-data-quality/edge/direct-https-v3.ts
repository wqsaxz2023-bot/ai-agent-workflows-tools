import { createClient } from "npm:@supabase/supabase-js@2.116.0";

const url = Deno.env.get("SUPABASE_URL")!;
const admin = createClient(url, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, {auth:{persistSession:false}});
const headers = {"content-type":"application/json", "cache-control":"private, no-store", "access-control-allow-origin":"*", "access-control-allow-headers":"authorization,content-type,x-gx-worker-token", "access-control-allow-methods":"POST,OPTIONS"};
const reply = (body:unknown, status=200) => new Response(JSON.stringify(body),{status,headers});
const sha = async (s:string) => [...new Uint8Array(await crypto.subtle.digest("SHA-256",new TextEncoder().encode(s)))].map(n=>n.toString(16).padStart(2,"0")).join("");
const checked = async (query:any) => {const r=await query; if(r.error) {console.error("GX_SOURCE_QUERY_FAILURE",String(r.error.code??"unknown"));throw new Error("Source query failed");} return r.data ?? [];};

Deno.serve(async (req:Request) => {
  if(req.method==="OPTIONS") return reply({ok:true});
  if(req.method!=="POST") return reply({error:"Use POST"},405);
  let stage="input";
  try {
    const body=await req.json();
    if(!["ecommerce","crm"].includes(body.system)) return reply({error:"Unknown system"},400);
    const bearer=(req.headers.get("authorization")??"").replace(/^Bearer\s+/i,"");
    const workerToken=req.headers.get("x-gx-worker-token")??"";
    if(!bearer && !workerToken) return reply({error:"Unauthorized"},401);
    stage="configuration";
    const cfg=await admin.rpc("gx_runtime_config");
    if(cfg.error || !cfg.data?.token || cfg.data.url!=="https://gx.tutelaundry.com/validate") return reply({error:"GX connection is not configured"},503);
    const worker=workerToken.length>0 && await sha(workerToken)===await sha(cfg.data.token);
    if(workerToken && !worker) return reply({error:"Unauthorized"},401);
    let client=admin;
    let storeIds:string[]|null=null;
    if(!worker && body.system==="ecommerce") {
      const {data:s,error:se}=await admin.from("ec_app_sessions").select("user_id").eq("token_hash",await sha(bearer)).gt("expires_at",new Date().toISOString()).maybeSingle();
      if(se || !s) return reply({error:"Unauthorized"},401);
      const {data:user,error:ue}=await admin.from("ec_app_users").select("id,role,active").eq("id",s.user_id).eq("active",true).maybeSingle();
      if(ue || !user) return reply({error:"Unauthorized"},401);
      if(user.role!=="owner") storeIds=(await checked(admin.from("ec_user_stores").select("store_id").eq("user_id",user.id))).map((x:any)=>x.store_id);
    } else if(!worker) {
      stage="crm_authentication";
      const anon=Deno.env.get("SUPABASE_ANON_KEY");
      if(!anon) {console.error("GX_MISSING_CRM_ANON_KEY");return reply({error:"CRM authentication is not configured"},503);}
      client=createClient(url,anon,{global:{headers:{Authorization:"Bearer "+bearer}},auth:{persistSession:false}});
      const {data,error}=await client.auth.getUser(bearer);
      if(error || !data.user) return reply({error:"Unauthorized"},401);
      // All CRM reads use the caller's JWT and existing buyers RLS policies.
    }
    stage="source_query";
    const scope=(q:any)=>storeIds===null?q:q.in("store_id",storeIds);
    const limit=300;
    const sets: {profile:string;rows:any[];source:string}[]=[];
    if(body.system==="ecommerce") {
      const since=new Date(Date.now()-30*86400000).toISOString().slice(0,10);
      sets.push({profile:"ecommerce",source:"ec_daily_sku_metrics",rows:storeIds?.length===0?[]:await checked(scope(client.from("ec_daily_sku_metrics").select("id,store_id,metric_date,product_id").gte("metric_date",since)).order("metric_date",{ascending:false}).order("id").limit(limit+1))});
      sets.push({profile:"product_costs",source:"ec_products",rows:storeIds?.length===0?[]:await checked(scope(client.from("ec_products").select("id,store_id,sku,bare_product_cost,normal_outbound_shipping")).order("id").limit(limit+1))});
    } else {
      // No email addresses, phone numbers, notes, or outreach content leave Supabase.
      sets.push({profile:"buyers",source:"buyers",rows:await checked(client.from("buyers").select("id,company,website").order("id").limit(limit+1))});
    }
    const reports=[];
    stage="validation_service";
    for(const set of sets) {
      const response=await fetch(cfg.data.url,{method:"POST",headers:{"content-type":"application/json",Authorization:"Bearer "+cfg.data.token},body:JSON.stringify({profile:set.profile,rows:set.rows.slice(0,limit)}),signal:AbortSignal.timeout(75000)});
      if(!response.ok) {console.error("GX_UPSTREAM_FAILURE",response.status);return reply({error:"GX service unavailable",upstream_status:response.status},502);}
      const result=await response.json();
      reports.push({profile:set.profile,source:set.source,sampled:set.rows.length>limit,limit,...result});
    }
    return reply({system:body.system,checked_at:new Date().toISOString(),mode:"report_only",scope:worker?"authorized_service":body.system==="crm"?"existing_rls":"existing_store_assignments",reports});
  } catch(error) {
    console.error("GX_CHECK_FAILURE",stage,error instanceof Error?error.name:"unknown");
    if(stage==="validation_service" && error instanceof TypeError) console.error("GX_TRANSPORT_FAILURE",error.message.slice(0,300));
    // Never echo source rows, upstream payloads, tokens, or database error details.
    return reply({error:"Data quality check failed"},502);
  }
});

