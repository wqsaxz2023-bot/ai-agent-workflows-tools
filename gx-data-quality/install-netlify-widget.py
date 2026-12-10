"""Install an additive Netlify response-time widget without redeploying functions."""
import argparse,importlib.util,json,hashlib
from pathlib import Path
base=Path(__file__).resolve().parent
spec=importlib.util.spec_from_file_location('gx_deploy',base/'netlify-gx-deploy.py')
client=importlib.util.module_from_spec(spec);spec.loader.exec_module(client)
p=argparse.ArgumentParser();p.add_argument('system',choices=client.TARGETS);args=p.parse_args()
site_id,expected=client.TARGETS[args.system]
site=client.api('/sites/'+site_id)
assert site['published_deploy']['id']==expected,'Production changed; review first'
title='GX read-only data quality v2'
existing=client.api('/sites/'+site_id+'/snippets')
code=(base/'ui/gx-widget.js').read_text().replace('__SYSTEM__',args.system)
assert '</script' not in code.lower()
current=[x for x in existing if x.get('title','').startswith('GX read-only data quality v')]
assert len(current)<=1,'Duplicate widget configuration; stop'
if current and current[0]['general']!='<script>'+code+'</script>':
    old=current[0]['general']
    assert old.startswith('<script>') and old.endswith('</script>')
    known={'ecommerce':'8cf964fe87d31045a04f44a3c409679a865c35b301da3aebbc5f1abeab06d9ed','crm':'ba66210088a89cd6b6c27fb11cecd18649bef273171c94f702ee07eb2d445564'}
    assert hashlib.sha256(old[8:-9].encode()).hexdigest()==known[args.system],'Existing widget differs from our known v1; review before replacing'
    client.api('/sites/'+site_id+'/snippets/'+str(current[0]['id']),{'title':title,'general_position':'body','general':'<script>'+code+'</script>','goal':'','goal_position':'body'},'PUT')
elif current:pass
else:client.api('/sites/'+site_id+'/snippets',{'title':title,'general_position':'body','general':'<script>'+code+'</script>','goal':'','goal_position':'body'},'POST')
readback=client.api('/sites/'+site_id+'/snippets')
added=[x for x in readback if x.get('title')==title]
assert len(added)==1 and added[0]['general']=='<script>'+code+'</script>'
assert client.api('/sites/'+site_id)['published_deploy']['id']==expected,'Unexpected deployment change'
assert len(readback)==len(existing)+(0 if current else 1)
print(json.dumps({'system':args.system,'snippet_id':added[0]['id'],'title':title,'source_sha256':hashlib.sha256(code.encode()).hexdigest(),'published_deploy_unchanged':expected,'existing_snippets_preserved':len(existing)-len(current),'url':site['ssl_url']},ensure_ascii=False))
