(() => {
  'use strict';
  if(document.getElementById('gx-quality-widget'))return;
  const system='__SYSTEM__';
  const host=document.createElement('div');host.id='gx-quality-widget';
  const root=host.attachShadow({mode:'open'});
  root.innerHTML=`<style>
  :host{font-family:-apple-system,BlinkMacSystemFont,"Segoe UI","PingFang SC",sans-serif;color:#183440}*{box-sizing:border-box}button{font:inherit;cursor:pointer}.launch{position:fixed;right:22px;bottom:26px;z-index:800;border:1px solid #b9cdd4;background:#fff;color:#185969;border-radius:7px;padding:11px 16px;box-shadow:0 3px 12px #18344016;font-size:14px}.launch:hover{background:#edf4f5}dialog{border:1px solid #cbd9df;border-radius:10px;width:min(940px,94vw);max-height:88vh;padding:0;color:#183440;background:#f7f9fa;box-shadow:0 14px 70px #132d3340}dialog::backdrop{background:#132d3366}.wrap{padding:30px;overflow:auto}.top{display:flex;justify-content:space-between;align-items:center;gap:20px}.top h2{font-size:26px;margin:0}.close{background:transparent;border:1px solid #bacbd1;color:#244854;border-radius:5px;padding:7px 12px}p{line-height:1.8}.intro{color:#4e6975;font-size:14px}.actions{display:flex;gap:16px;align-items:center;margin:22px 0}.run{background:#185969;color:white;border:0;border-radius:5px;padding:11px 18px}.run:disabled{opacity:.6;cursor:wait}.state{font-size:14px}.notice{padding:14px 17px;background:#eaf0f2;border-left:3px solid #66828f;color:#3d5966;font-size:13px}.reports{display:grid;grid-template-columns:repeat(auto-fit,minmax(240px,1fr));gap:16px;margin-top:24px}.report{padding:20px;background:white;border:1px solid #d9e3e7;border-radius:7px}.report h3{margin:0 0 14px;font-size:18px}.status{font-size:23px;margin:0 0 12px;font-weight:650}.passed{color:#236f48}.warning{color:#99601b}.failed,.error{color:#af3239}.muted{color:#637b87;font-size:13px}ul{padding-left:20px;line-height:1.8;font-size:14px}@media(max-width:600px){.launch{bottom:102px;right:14px}.wrap{padding:20px}.top h2{font-size:23px}.actions{align-items:flex-start;flex-direction:column;gap:10px}}
  </style><button type="button" class="launch">数据质量检查</button><dialog aria-labelledby="gx-title"><div class="wrap"><div class="top"><h2 id="gx-title">数据质量检查</h2><button type="button" class="close">关闭</button></div><p class="intro"></p><div class="actions"><button type="button" class="run">开始只读检查</button><span class="state" role="status" aria-live="polite">尚未运行</span></div><p class="notice">基础规则：必填字段、空白值与重复 ID。每类最多 300 条，经营日报取近 30 天。抽样通过不代表全量无异常，也不替代金额核算和真实性审核。检查不会修改业务数据。</p><section class="reports" aria-live="polite"></section><p class="checked muted"></p></div></dialog>`;
  document.body.append(host);
  const dialog=root.querySelector('dialog'),launcher=root.querySelector('.launch'),run=root.querySelector('.run'),state=root.querySelector('.state'),results=root.querySelector('.reports');
  root.querySelector('.intro').textContent=system==='ecommerce'?'Great Expectations · 按当前账号的店铺权限，检查经营日报与商品成本。未知成本会提醒补充，零成本按有效值处理。':'Great Expectations · 沿用现有组织和客户权限，检查当前账号可查看的客户资料；未填写网站只作提醒。';
  launcher.addEventListener('click',()=>dialog.showModal());
  root.querySelector('.close').addEventListener('click',()=>dialog.close());
  const names={ecommerce:'经营日报',product_costs:'商品成本',buyers:'客户资料'};
  const fields={id:'记录 ID',store_id:'店铺',metric_date:'经营日期',product_id:'商品',sku:'商品编码',bare_product_cost:'裸机成本',normal_outbound_shipping:'常规发货运费',company:'公司名称',website:'网站'};
  const statuses={passed:'基础检查通过',warning:'有待完善项',failed:'发现异常',no_data:'没有可检查的数据'};
  const rules={present:'字段缺失',not_null:'存在空值',not_blank:'存在空白内容',unique:'存在重复 ID'};
  const el=(tag,text,cls)=>{const e=document.createElement(tag);if(text)e.textContent=text;if(cls)e.className=cls;return e;};
  async function getToken(){
    if(system==='ecommerce')return localStorage.getItem('ec_token');
    // Reuse the existing CRM auth client: no new login, storage key, or refresh client.
    if(typeof sb==='undefined')throw Error('请先登录当前后台，再进行检查。');
    const {data,error}=await sb.auth.getSession();
    if(error)throw Error('无法读取登录状态，请重新登录当前后台。');
    return data.session?.access_token;
  }
  run.addEventListener('click',async()=>{
    run.disabled=true;state.className='state';state.textContent='正在检查，请稍候…';results.replaceChildren();root.querySelector('.checked').textContent='';
    try{
      const token=await getToken();if(!token)throw Error('请先登录当前后台，再进行检查。');
      const response=await fetch('https://<YOUR_SUPABASE_PROJECT>.supabase.co/functions/v1/gx-data-quality',{method:'POST',headers:{'content-type':'application/json',Authorization:'Bearer '+token},body:JSON.stringify({system}),signal:AbortSignal.timeout(170000)});
      if(response.status===401)throw Error('登录已失效，请重新登录当前后台。');
      if(!response.ok)throw Error('检查服务暂时不可用，请稍后重试。');
      let data=await response.json();
      if(data.job_id && data.status!=='completed'){
        const deadline=Date.now()+140000;
        state.textContent='任务已排队，云服务器通常会在 30 秒内开始检查…';
        while(Date.now()<deadline){
          await new Promise(resolve=>setTimeout(resolve,2000));
          const status=await fetch('https://<YOUR_SUPABASE_PROJECT>.supabase.co/functions/v1/gx-data-quality',{method:'POST',headers:{'content-type':'application/json',Authorization:'Bearer '+token},body:JSON.stringify({system,action:'status',job_id:data.job_id}),signal:AbortSignal.timeout(20000)});
          if(status.status===401)throw Error('登录已失效，请重新登录当前后台。');
          if(!status.ok)throw Error('暂时无法读取检查结果，请稍后重试。');
          data=await status.json();
          if(data.status==='failed')throw Error('本次检查未完成，请稍后重试。');
          if(data.status==='completed')break;
          state.textContent=data.status==='running'?'云服务器正在检查…':'任务已排队，等待云服务器领取…';
        }
        if(data.status!=='completed')throw Error('等待检查结果超时，请稍后重试。');
      }
      for(const report of data.reports){
        const card=el('article','','report');card.append(el('h3',names[report.profile]||report.profile),el('p',statuses[report.status]||'未知结果','status '+report.status),el('p',`检查 ${report.row_count} 条${report.sampled?' · 抽样，非全量':''}`));
        const issues=(report.checks||[]).filter(c=>!c.success);
        if(issues.length){const list=el('ul');for(const c of issues)list.append(el('li',`${fields[c.column]||c.column}：${rules[c.rule]||c.rule}${Number.isInteger(c.unexpected_count)?`（${c.unexpected_count} 条）`:''}${c.severity==='warning'?'，提醒项':''}`));card.append(list);}
        else if(report.status!=='no_data')card.append(el('p','本次已检查的基础规则未发现异常。','muted'));
        if(report.sampled)card.append(el('p','样本外的记录尚未检查。','muted'));
        results.append(card);
      }
      state.textContent='检查完成';root.querySelector('.checked').textContent='检查时间：'+new Date(data.checked_at).toLocaleString('zh-CN')+' · 仅生成报告';
    }catch(error){state.className='state error';state.textContent=error.name==='TimeoutError'?'检查超时，请稍后重试。':error.message;}
    finally{run.disabled=false;}
  });
})();
