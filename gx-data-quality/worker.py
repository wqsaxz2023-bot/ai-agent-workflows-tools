"""Outbound-only GX worker. The private signing key never leaves this server."""
import base64,json,time,uuid,urllib.request,urllib.error
from pathlib import Path
from cryptography.hazmat.primitives import serialization
from app import validate

ROOT=Path(__file__).resolve().parent
KEY=serialization.load_pem_private_key((ROOT/'worker-key.pem').read_bytes(),None)
URL='https://<YOUR_SUPABASE_PROJECT>.supabase.co/functions/v1/gx-data-quality'

def call(payload):
    payload={**payload,'nonce':uuid.uuid4().hex}
    body=json.dumps(payload,separators=(',',':')).encode()
    stamp=str(int(time.time()))
    signature=base64.b64encode(KEY.sign(stamp.encode()+b'\n'+body)).decode()
    request=urllib.request.Request(URL,data=body,headers={
        'Content-Type':'application/json','x-gx-worker-time':stamp,'x-gx-worker-signature':signature},method='POST')
    with urllib.request.urlopen(request,timeout=30) as response:return json.load(response)

def work(job):
    reports=[]
    try:
        for source in job['payload']['sets']:
            result=validate(source['profile'],source['rows'][:300])
            reports.append({'profile':source['profile'],'source':source['source'],
              'sampled':source['sampled'],'limit':300,**result})
        result=call({'action':'complete','job_id':job['id'],'lease':job['lease_token'],'reports':reports})
        print(json.dumps({'event':'GX_JOB_COMPLETE','job_id':job['id'],'accepted':result.get('accepted')}),flush=True)
    except Exception as error:
        print(json.dumps({'event':'GX_JOB_FAILED','job_id':job['id'],'type':type(error).__name__}),flush=True)
        call({'action':'complete','job_id':job['id'],'lease':job['lease_token'],'reports':[], 'error':'GX_VALIDATION_FAILED'})

if __name__=='__main__':
    print('GX outbound worker started',flush=True)
    while True:
        try:
            job=call({'action':'claim'}).get('job')
            if job:work(job);continue
        except Exception as error:
            # Never log signatures, keys, business rows, or upstream response bodies.
            print(json.dumps({'event':'GX_WORKER_CONNECTION_ERROR','type':type(error).__name__}),flush=True)
        time.sleep(30)
