import { createClient } from "npm:@supabase/supabase-js@2.116.0";
const url=Deno.env.get("SUPABASE_URL")!;
const admin=createClient(url,Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,{auth:{persistSession:false}});
const headers={"content-type":"application/json","cache-control":"private, no-store","access-control-allow-origin":"*","access-control-allow-headers":"authorization,content-type","access-control-allow-methods":"POST,OPTIONS"};
const reply=(body:unknown,status=200)=>new Response(JSON.stringify(body),{status,headers});
const sha=async(s:string)=>[...new Uint8Array(await crypto.subtle.digest("SHA-256",new TextEncoder().encode(s)))].map(n=>n.toString(16).padStart(2,"0")).join("");
const checked=async(q:any)=>{const r=await q;if(r.error){console.error("GX_SOURCE_QUERY_FAILURE",String(r.error.code??"unknown"));throw Error("Source query failed");}return r.data??[];};

async function worker(req:Request,text:string,body:any){
  const stamp=req.headers.get("x-gx-worker-time")??"";
  const signature=req.headers.get("x-gx-worker-signature")??"";
  if(!/^\d{10}$/.test(stamp)||Math.abs(Date.now()/1000-Number(stamp))>120)return reply({error:"Unauthorized"},401);
  const cfg=await admin.rpc("gx_runtime_config");
  if(cfg.error||!cfg.data?.worker_public_key)return reply({error:"Worker not configured"},503);
  try{
    const key=await crypto.subtle.importKey("raw",Uint8Array.from(atob(cfg.data.worker_public_key),(c:string)=>c.charCodeAt(0)),{name:"Ed25519"},false,["verify"]);
    const valid=await crypto.subtle.verify("Ed25519",key,Uint8Array.from(atob(signature),(c:string)=>c.charCodeAt(0)),new TextEncoder().encode(stamp+"\n"+text));
    if(!valid)return reply({error:"Unauthorized"},401);
  }catch{return reply({error:"Unauthorized"},401);}
  if(body.action==="claim"){
    const jobs=await checked(admin.rpc("gx_claim_job"));
    const job=jobs[0];
    return reply({job:job?{id:job.id,system:job.system,payload:job.payload,lease_token:job.lease_token}:null});
  }
  if(body.action==="complete"){
    if(typeof body.job_id!=="string"||typeof body.lease!=="string"||!Array.isArray(body.reports)||body.reports.length>2)return reply({error:"Invalid result"},400);
    const reports=body.reports.map((p:any)=>({
      profile:p.profile,source:p.source,sampled:!!p.sampled,limit:300,status:p.status,row_count:p.row_count,
      engine:p.engine,mode:"report_only",
      checks:(p.checks??[]).map((c:any)=>({column:c.column,rule:c.rule,success:!!c.success,severity:c.severity,...(Number.isInteger(c.unexpected_count)?{unexpected_count:c.unexpected_count}:{})}))
    }));
    if(reports.some((p:any)=>!["ecommerce","product_costs","buyers"].includes(p.profile)||!["passed","warning","failed","no_data"].includes(p.status)||!Number.isInteger(p.row_count)||p.row_count<0||p.row_count>300||p.checks.length>40))return reply({error:"Invalid result"},400);
    const {data,error}=await admin.rpc("gx_complete_job",{p_job:body.job_id,p_lease:body.lease,p_reports:reports,p_error:body.error?"GX_VALIDATION_FAILED":null});
    if(error)throw Error("Completion failed");
    return reply({accepted:!!data});
  }
  return reply({error:"Invalid worker action"},400);
}

Deno.serve(async(req:Request)=>{
  if(req.method==="OPTIONS")return reply({ok:true});
  if(req.method!=="POST")return reply({error:"Use POST"},405);
  try{
    if(Number(req.headers.get("content-length")||0)>131072)return reply({error:"Request too large"},413);
    const text=await req.text();
    if(new TextEncoder().encode(text).length>131072)return reply({error:"Request too large"},413);
    const body=JSON.parse(text);
    if(req.headers.has("x-gx-worker-signature")||req.headers.has("x-gx-worker-time"))return await worker(req,text,body);
    if(!["ecommerce","crm"].includes(body.system))return reply({error:"Unknown system"},400);
    if(!["start","status"].includes(body.action??"start"))return reply({error:"Unknown action"},400);
    const bearer=(req.headers.get("authorization")??"").replace(/^Bearer\s+/i,"");
    if(!bearer)return reply({error:"Unauthorized"},401);
    let client=admin,actor="",storeIds:string[]|null=null;
    if(body.system==="ecommerce"){
      const {data:s,error:se}=await admin.from("ec_app_sessions").select("user_id").eq("token_hash",await sha(bearer)).gt("expires_at",new Date().toISOString()).maybeSingle();
      if(se||!s)return reply({error:"Unauthorized"},401);
      const {data:user,error:ue}=await admin.from("ec_app_users").select("id,role,active").eq("id",s.user_id).eq("active",true).maybeSingle();
      if(ue||!user)return reply({error:"Unauthorized"},401);
      actor="ec:"+user.id;
      if(user.role!=="owner")storeIds=(await checked(admin.from("ec_user_stores").select("store_id").eq("user_id",user.id))).map((x:any)=>x.store_id);
    }else{
      const anon=Deno.env.get("SUPABASE_ANON_KEY")||JSON.parse(Deno.env.get("SUPABASE_PUBLISHABLE_KEYS")||"{}").default;
      if(!anon)return reply({error:"CRM authentication not configured"},503);
      client=createClient(url,anon,{global:{headers:{Authorization:"Bearer "+bearer}},auth:{persistSession:false}});
      const {data,error}=await client.auth.getUser(bearer);
      if(error||!data.user)return reply({error:"Unauthorized"},401);
      actor="crm:"+data.user.id;
    }
    const scopeLabel=body.system==="crm"?"existing_rls":"existing_store_assignments";
    if(body.action==="status"){
      if(typeof body.job_id!=="string")return reply({error:"Invalid job"},400);
      const {data:job,error}=await admin.from("gx_validation_jobs").select("id,system,status,reports,error_code,created_at,completed_at").eq("id",body.job_id).eq("requester_id",actor).eq("system",body.system).maybeSingle();
      if(error)throw Error("Status query failed");
      if(!job)return reply({error:"Not found"},404);
      return reply({system:job.system,job_id:job.id,status:job.status,reports:job.status==="completed"?job.reports:[],error:job.error_code,checked_at:job.completed_at,requested_at:job.created_at,scope:scopeLabel,mode:"report_only"});
    }
    const scope=(q:any)=>storeIds===null?q:q.in("store_id",storeIds);
    const limit=300,sets:{profile:string;rows:any[];source:string;sampled?:boolean}[]=[];
    if(body.system==="ecommerce"){
      const since=new Date(Date.now()-30*86400000).toISOString().slice(0,10);
      sets.push({profile:"ecommerce",source:"ec_daily_sku_metrics",rows:storeIds?.length===0?[]:await checked(scope(client.from("ec_daily_sku_metrics").select("id,store_id,metric_date,product_id").gte("metric_date",since)).order("metric_date",{ascending:false}).order("id").limit(limit+1))});
      sets.push({profile:"product_costs",source:"ec_products",rows:storeIds?.length===0?[]:await checked(scope(client.from("ec_products").select("id,store_id,sku,bare_product_cost,normal_outbound_shipping")).order("id").limit(limit+1))});
    }else sets.push({profile:"buyers",source:"buyers",rows:await checked(client.from("buyers").select("id,company,website").order("id").limit(limit+1))});
    for(const set of sets){set.sampled=set.rows.length>limit;set.rows=set.rows.slice(0,limit);}
    const {data:id,error}=await admin.rpc("gx_enqueue_job",{p_actor:actor,p_system:body.system,p_payload:{sets}});
    if(error)throw Error("Job enqueue failed");
    return reply({system:body.system,job_id:id,status:"queued",scope:scopeLabel,mode:"report_only"});
  }catch(error){console.error("GX_CHECK_FAILURE",error instanceof Error?error.name:"unknown");return reply({error:"Data quality check failed"},502);}
});
