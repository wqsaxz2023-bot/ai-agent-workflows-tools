"""Add GX UI using an exact live manifest; reuse all existing function artifacts.

The preview is verified before a separate production deploy is created. No old
deployment is restored. This script does not print credentials or write files.
"""
import argparse, hashlib, json, time, urllib.request, urllib.error
from pathlib import Path

BASE = Path(__file__).resolve().parent
TARGETS = {
    'ecommerce': ('4b89373e-b948-49f7-889f-e9bd77cd9134', '6ae6b2d8dd4f149bf91c6a19'),
    'crm': ('d9b2ed42-fa4f-49c5-b269-a4986e50b2ca', '6ae6afcd33fd3cc8b102d3fe'),
}
cfg = json.loads((Path.home()/'Library/Preferences/netlify/config.json').read_text())
auth = cfg['users'][cfg['userId']]['auth']['token']

def api(path, body=None, method=None, raw=False):
    headers={'Authorization':'Bearer '+auth}
    if body is not None:
        if raw: headers['Content-Type']='application/octet-stream'
        else: headers['Content-Type']='application/json';body=json.dumps(body).encode()
    request=urllib.request.Request('https://api.netlify.com/api/v1'+path,data=body,headers=headers,method=method)
    try:
        with urllib.request.urlopen(request,timeout=60) as r:
            return json.load(r)
    except urllib.error.HTTPError as error:
        detail=error.read().decode(errors='replace').replace(auth,'[redacted]')
        raise RuntimeError('Netlify API '+str(error.code)+': '+detail[:1200]) from None

def normalized_functions(deploy):
    return {f['n']:{'digest':f['d'],'routes':f.get('ro') or [],'memory':f.get('m'),'runtime':f.get('r'),'mode':f.get('im')} for f in deploy.get('available_functions',[])}

def verify(deploy, original, manifest):
    assert deploy['state']=='ready', 'Deploy is not ready'
    actual={f['path']:f['sha'] for f in api('/deploys/'+deploy['id']+'/files')}
    assert actual==manifest,'File manifest mismatch'
    assert normalized_functions(deploy)==normalized_functions(original),'Function metadata changed'
    assert deploy.get('function_schedules',[])==original.get('function_schedules',[]),'Existing schedules changed'

def main():
    parser=argparse.ArgumentParser()
    parser.add_argument('system',choices=TARGETS)
    parser.add_argument('--production',action='store_true')
    parser.add_argument('--verified-preview')
    args=parser.parse_args()
    site_id,old_id=TARGETS[args.system]
    site=api('/sites/'+site_id)
    assert site['published_deploy']['id']==old_id,'Production changed; stop and rebase from the new live manifest'
    assert not site.get('build_settings',{}).get('repo_url'),'Git CD now exists; review deployment policy first'
    original=api('/deploys/'+old_id)
    assert not original.get('edge_functions_present') and not original.get('server'),'Unmanaged runtime artifact; stop'
    old_files=api('/deploys/'+old_id+'/files')
    manifest={f['path']:f['sha'] for f in old_files}
    content=urllib.request.urlopen(site['ssl_url']+'/index.html',timeout=30).read()
    assert hashlib.sha1(content).hexdigest()==manifest['/index.html'],'Live HTML is not the authoritative deploy content'
    index=content.decode()
    assert '/gx-quality.html' not in index,'GX entry already exists; stop to avoid duplication'
    if args.system=='ecommerce':
        marker='<nav id="nav"></nav>'
        entry='<a href="/gx-quality.html" style="display:block;padding:12px;color:inherit;text-decoration:none">数据质量检查</a>'
        assert index.count(marker)==1
        index=index.replace(marker,marker+entry,1)
    else:
        assert '</nav>' in index
        index=index.replace('</nav>','<button type="button" onclick="window.location.href=\'/gx-quality.html\'">🔎 数据质量检查</button></nav>',1)
    page=(BASE/'ui/gx-quality.html').read_text().replace('__SYSTEM__',args.system)
    scripts='<script src="https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.116.0"></script><script src="/api/runtime-config"></script>' if args.system=='crm' else ''
    page=page.replace('__CRM_SCRIPTS__',scripts)
    changes={'/index.html':index.encode(),'/gx-quality.html':page.encode(),'/gx-quality.js':(BASE/'ui/gx-quality.js').read_bytes(),'/gx-quality.css':(BASE/'ui/gx-quality.css').read_bytes()}
    for name,body in changes.items():manifest[name]=hashlib.sha1(body).hexdigest()
    if args.production:
        assert args.verified_preview,'A verified preview is required'
        preview=api('/deploys/'+args.verified_preview)
        assert preview['site_id']==site_id
        verify(preview,original,manifest)
    config={}
    for f in original.get('available_functions',[]):
        # Existing artifacts retain the plan's default memory. Explicitly setting
        # that same default is rejected on this account's current plan.
        item={k:v for k,v in [('display_name',f.get('dn')),('generator',f.get('g')),('build_data',f.get('bd')),('priority',f.get('p'))] if v is not None}
        if f.get('ro'):
            item['routes']=[{k:v for k,v in [('pattern',r.get('p')),('literal',r.get('l')),('expression',r.get('e')),('methods',r.get('m')),('prefer_static',r.get('ps'))] if v is not None} for r in f['ro']]
        config[f['n']]=item
    payload={'files':manifest,'functions':{f['n']:f['d'] for f in original.get('available_functions',[])},'functions_config':config,'function_schedules':original.get('function_schedules',[]),'draft':not args.production}
    deployed=api('/sites/'+site_id+'/deploys',payload,'POST')
    assert not deployed.get('required_functions'),'Existing function artifact cannot be reused; stop before publishing'
    by_digest={hashlib.sha1(b).hexdigest():(n,b) for n,b in changes.items()}
    for digest in deployed.get('required',[]):
        assert digest in by_digest,'Unexpected missing original file; stop before publishing'
        name,body=by_digest[digest]
        api('/deploys/'+deployed['id']+'/files'+name,body,'PUT',True)
    for _ in range(25):
        deployed=api('/deploys/'+deployed['id'])
        if deployed['state'] in ('ready','error'):break
        time.sleep(1)
    verify(deployed,original,manifest)
    if args.production:assert api('/sites/'+site_id)['published_deploy']['id']==deployed['id']
    print(json.dumps({'system':args.system,'production':args.production,'deploy_id':deployed['id'],'url':deployed['deploy_ssl_url'],'original_deploy':old_id,'changed_files':list(changes),'file_count':len(manifest),'preserved_functions':len(original.get('available_functions',[])),'preserved_schedules':original.get('function_schedules',[]),'state':deployed['state']},ensure_ascii=False))

if __name__=='__main__':main()
