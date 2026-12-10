"""Offline VoxCPM2 narration using the user's selected synthesized C voice."""
from pathlib import Path
import argparse, json, os, re, time
ROOT = Path('$HOME/Documents/Codex/抖音工作流')
MODEL = ROOT/'runtime/voices/voxcpm2-4bit'
REFERENCE = ROOT/'runtime/voices/selected-C.wav'
os.environ.update(HF_HOME=str(ROOT/'runtime/huggingface'), HF_HUB_OFFLINE='1', TRANSFORMERS_OFFLINE='1', TOKENIZERS_PARALLELISM='false')

def main():
    parser = argparse.ArgumentParser(description='C女声本地配音')
    parser.add_argument('--text-file',type=Path,default=Path('$HOME/Desktop/川科特视频剪辑/配音文案.txt'))
    parser.add_argument('--groups-json',type=Path)
    parser.add_argument('--output-dir',type=Path,required=True)
    args=parser.parse_args()
    if args.groups_json:
        groups=json.loads(args.groups_json.read_text())
    else:
        text=args.text_file.read_text(encoding='utf-8-sig').strip()
        if not text or len(text)>300: raise SystemExit('请填写1–300字的文案。')
        phrases=re.findall(r'[^，。！？；\n]+[，。！？；\n]*',text)
        groups=[]; current=''
        for phrase in phrases:
            if len(phrase)>45: raise SystemExit('请在长句中增加标点；单段建议不超过45字。')
            if current and len(current)+len(phrase)>45: groups.append(current);current=''
            current+=phrase
        if current: groups.append(current)
    assert groups and all(0<len(text)<=55 for text in groups)
    assert (MODEL/'model.safetensors').is_file() and REFERENCE.is_file()
    args.output_dir.mkdir(parents=True,exist_ok=False)
    import mlx.core as mx
    import numpy as np
    import soundfile as sf
    from mlx_audio.tts.utils import load_model
    print('正在使用已选定的C女声，全部在本机生成。',flush=True)
    model=load_model(str(MODEL));rows=[];pieces=[]
    for i,text in enumerate(groups,1):
        mx.random.seed(512+i);mx.reset_peak_memory();started=time.monotonic()
        result=next(model.generate(text=text,ref_audio=str(REFERENCE),cfg_value=2.0,inference_timesteps=10,max_tokens=100))
        mx.eval(result.audio);data=np.asarray(result.audio,dtype=np.float32).reshape(-1)
        sr=result.sample_rate;seconds=len(data)/sr
        assert np.isfinite(data).all() and 1<seconds<15.85, '生成异常或达到长度上限'
        rms=float(np.sqrt(np.mean(data**2)));peak=float(np.max(np.abs(data)))
        assert rms>.0001
        gain=min(.94/max(peak,1e-6),.08/max(rms,1e-6));data*=gain
        path=args.output_dir/f'{i:02d}.wav';sf.write(path,data,sr,subtype='PCM_16')
        rows.append(dict(group=i,text=text,file=str(path),seconds=seconds,sample_rate=sr,seed=512+i,normalization_gain=gain,elapsed_seconds=time.monotonic()-started,peak_memory_gb=mx.get_peak_memory()/1e9,playback_speed=1.0))
        pieces.append(data.copy())
        (args.output_dir/'generation.json').write_text(json.dumps(dict(voice='C 清晰解说',model=str(MODEL),reference=str(REFERENCE),reference_source='User-selected synthesized audition, no third-party speaker',groups=rows),ensure_ascii=False,indent=2))
        print(json.dumps(rows[-1],ensure_ascii=False),flush=True)
        del result;mx.clear_cache()
    combined=[]
    for i,piece in enumerate(pieces):
        if i:combined.append(np.zeros(round(sr*.15),dtype=np.float32))
        combined.append(piece)
    sf.write(args.output_dir/'C女声_完整配音.wav',np.concatenate(combined),sr,subtype='PCM_16')
    print(f'已保存：{args.output_dir}',flush=True)

if __name__=='__main__':main()
