(() => {
  'use strict';
  const system = document.body.dataset.system;
  const state = document.querySelector('#state');
  const run = document.querySelector('#run');
  const results = document.querySelector('#results');
  const endpoint = 'https://<YOUR_SUPABASE_PROJECT>.supabase.co/functions/v1/gx-data-quality';
  const names = {ecommerce:'经营日报',product_costs:'商品成本',buyers:'客户资料'};
  const fields = {id:'记录 ID',store_id:'店铺',metric_date:'经营日期',product_id:'商品',sku:'商品编码',bare_product_cost:'裸机成本',normal_outbound_shipping:'常规发货运费',company:'公司名称',website:'网站'};
  const statuses = {passed:'基础检查通过',warning:'有待完善项',failed:'发现异常',no_data:'没有可检查的数据'};
  const rules = {present:'字段缺失',not_null:'存在空值',not_blank:'存在空白内容',unique:'存在重复 ID'};
  document.querySelector('#intro').textContent = system==='ecommerce' ? '检查当前账号有权查看的经营日报与商品成本记录。未知成本会提醒补充，零成本按有效值处理。' : '检查当前账号有权查看的客户资料，沿用原后台的组织与客户权限。未填写网站只作提醒。';
  let crm;
  async function token() {
    if(system==='ecommerce') return localStorage.getItem('ec_token');
    const cfg=window.__TC_RUNTIME_CONFIG__;
    if(!cfg?.supabaseUrl || !cfg.supabasePublishableKey || !window.supabase) throw Error('登录配置暂时不可用，请返回后台后重试。');
    crm ||= window.supabase.createClient(cfg.supabaseUrl,cfg.supabasePublishableKey,{auth:{detectSessionInUrl:false}});
    const {data,error}=await crm.auth.getSession();
    if(error) throw Error('无法读取登录状态，请返回后台重新登录。');
    return data.session?.access_token;
  }
  function element(tag,text,cls) {const e=document.createElement(tag);if(text)e.textContent=text;if(cls)e.className=cls;return e;}
  run.addEventListener('click',async()=>{
    run.disabled=true;state.className='';state.textContent='正在检查，通常需要几秒…';results.replaceChildren();document.querySelector('#checked').textContent='';
    try {
      const auth=await token();
      if(!auth) throw Error('请先返回原后台登录，再打开本页。');
      const response=await fetch(endpoint,{method:'POST',headers:{'content-type':'application/json',Authorization:'Bearer '+auth},body:JSON.stringify({system}),signal:AbortSignal.timeout(170000)});
      if(response.status===401)throw Error('登录已失效，请返回原后台重新登录。');
      if(!response.ok)throw Error('检查服务暂时不可用，请稍后重试。');
      const data=await response.json();
      for(const report of data.reports){
        const card=element('article','', 'report');
        card.append(element('h2',names[report.profile]||report.profile),element('p',statuses[report.status]||'未知结果','status '+report.status),element('p',`本次检查 ${report.row_count} 条${report.sampled?' · 抽样，非全量':''}`));
        const issues=(report.checks||[]).filter(c=>!c.success);
        if(issues.length){const list=element('ul');for(const c of issues)list.append(element('li',`${fields[c.column]||c.column}：${rules[c.rule]||c.rule}${Number.isInteger(c.unexpected_count)?`（${c.unexpected_count} 条）`:''}${c.severity==='warning'?'，提醒项':''}`));card.append(list);}
        else if(report.status!=='no_data')card.append(element('p','已检查的基础规则未发现异常。','muted'));
        if(report.sampled)card.append(element('p','样本以外的记录尚未检查，此结果不代表全部数据均无异常。','muted'));
        results.append(card);
      }
      state.textContent='检查完成';document.querySelector('#checked').textContent='检查时间：'+new Date(data.checked_at).toLocaleString('zh-CN')+' · 仅生成报告';
    } catch(error){state.className='error';state.textContent=error.name==='TimeoutError'?'检查超时，请稍后重试。':error.message;}
    finally{run.disabled=false;}
  });
})();
