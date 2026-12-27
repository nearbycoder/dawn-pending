"""Build the trailer mix from the published, edited masters and game cues."""
from pathlib import Path
import json
import subprocess as sp
import re
import numpy as np

ROOT = Path(__file__).resolve().parents[1]
WORK = ROOT / '.report' / 'film'
AUDIO = ROOT / 'public' / 'audio'
HERE = ROOT / 'production'
RATE = 48000
LENGTH = 48
TOTAL = RATE * LENGTH
ffmpeg = ['ffmpeg', '-hide_banner', '-v', 'error', '-y']


def decode(filename):
    raw = sp.check_output(ffmpeg + ['-i', str(filename), '-f', 'f32le', '-ar', str(RATE), '-ac', '2', '-'])
    return np.frombuffer(raw, dtype='<f4').reshape(-1,2)


def cut(samples, start, end, rate=1, fade=.027):
    part = samples[round(start*RATE):round(end*RATE)].copy()
    if rate != 1:
        x = np.arange(len(part))
        indices = np.arange(0,len(part),rate)
        part = np.stack([np.interp(indices,x,v) for v in part.T],axis=1)
    attack = min(len(part)//2,round(RATE*.002))
    release = min(len(part)//2,round(RATE*fade))
    part[:attack] *= np.linspace(0,1,attack)[:,None]
    part[-release:] *= np.linspace(1,0,release)[:,None]
    return part


def gain(db):
    return 10**(db/20)


def add(bus, at, part, level=0, pan=0):
    start = round(at*RATE)
    n = min(len(part),TOTAL-start)
    bus[start:start+n] += part[:n] * gain(level) * np.sqrt([1-pan,1+pan])


def shape(points):
    x,db = np.array(points).T
    return gain(np.interp(np.arange(TOTAL),x*RATE,db))[:,None]


def spoken(clip):
    # Level each phrase using voiced frames only, with a soft peak ceiling.
    bins=RATE//50
    db = np.mean(clip[:len(clip)//bins*bins].reshape(-1,bins,2)**2,axis=(1,2))
    active = db[db>db.max()*.003]
    signal = clip * gain(-17.8) / np.sqrt(np.mean(active))
    return .85*np.tanh(signal/.85)


music = decode(HERE/'score.flac').copy()
speech = np.zeros((TOTAL,2),dtype=np.float32)
world = np.zeros_like(speech)
book = (AUDIO/'cues.js').read_text()
voice_index = json.loads(book.split('export const lines = ')[1].split('export const effects')[0])
effects = json.loads(book.split('export const effects = ')[1])
invitation = decode(HERE/'invitation.flac')
voice = decode(AUDIO/'voice.mp3')
foley = decode(AUDIO/'foley.mp3')
# The two halves of the warning straddle the aborted crow.
for dest,a,b in [(.72,.94,2.04),(1.89,2.11,4.28),(4.72,4.94,6.97),(7.60,7.82,8.8),
                  (18.60,9.22,11.63),(24.04,13.32,14.67)]:
    add(speech,dest,spoken(cut(invitation,a,b)))
for at,key,duration in [(26.89,'breakfast',None),(33.51,'catch',2.04),(36.83,'go',None)]:
    offset,length,_=voice_index[key]
    add(speech,at,spoken(cut(voice,offset,offset+(duration or length))))

music *= shape([(0,9),(5.9,9),(7.75,8),(8,-1),(8.65,-1),(9,2),(14,0),
                (15.9,-.5),(17,-3),(18.5,-8),(20.92,-8),(21.1,-5),(22.6,-3),
                (23.78,-3),(24,-9),(25.48,-9),(25.95,-1),(27.9,-1),(28.95,-8),
                (29.7,-8),(30,-4),(33.05,-3.6),(33.46,-9),(35.34,-9),
                (35.78,-4),(36.5,-4),(36.9,-9),(40.69,-9),(41,-4),(42.7,-1),
                (44.6,-.6),(45.15,-2),(46.9,-2),(47.76,-80)])

def effect(name,time,vol,rate=1,pan=0,limit=None):
    start,duration=effects[name]
    if limit:duration=min(duration,limit)
    add(world,time,cut(foley,start,start+duration,rate,fade=.014),vol,pan)

# Every visible kick, rack tick, retraction, landing and catch is timed by
# the Blood event on the corresponding edited frame. Add a harbour bed and
# stagger the window closures down the left and right banks of the shaft.
for sec,name,volume,rate in json.loads((WORK/'events.json').read_text()):
    level=20*np.log10(volume)-6.5
    if name=='crow':effect(name,sec,-5.2 if sec<25 else -12,limit=1.42 if sec<25 else 2.76)
    elif name=='splash':effect(name,sec,-5.7,1.18,0,1.83)
    elif name=='hook':effect(name,sec,-3.7)
    elif name=='windup':effect(name,sec,-6,1.15)
    else:effect(name,sec,level,rate)

for i in range(18):
    at=22.96+.192*i
    effect('shut',at,(-21 if 23.91<at<25.4 else -16)+(i%4)*1.1,1.71-(i%5)*.09,(-1)**i*.47,.56)
effect('shut',26.69,-6.5,1.35)
effect('tram',13.02,-9.4)
water=decode(AUDIO/'inlet.mp3')
wind=decode(AUDIO/'wind.mp3')
add(world,.04,cut(water,0,8,fade=2),-7.2)
add(world,26.49,cut(water,10,15.3,fade=.63),-7.2)
add(world,16.5,cut(wind,2.4,8.2,fade=1),-10)
add(world,22.57,cut(wind,12,16.32,fade=.46),-3.5)
add(world,31.75,cut(wind,4.2,12.5,fade=1),-9)

combined = (music+speech+world).astype('<f4')
wav = WORK/'mix.wav'
sp.run(ffmpeg + ['-f','f32le','-ar',str(RATE),'-ac','2','-i','-','-c:a','pcm_f32le',str(wav)],
       check=True,input=combined.tobytes())
# Preserve the score's silence. Measure first and use one static gain.
probe=sp.run(['ffmpeg','-hide_banner','-i',str(wav),'-af','ebur128=peak=true','-f','null','-'],
             capture_output=True,check=True,text=True)
loudness=float(re.findall(r'I:\s+(-?[0-9.]+) LUFS',probe.stderr)[-1])
increase=-16-loudness
print(f'Mix before trim {loudness} LUFS, trim {increase:.2f} dB')
for name,width,rate,crf in [('trailer',1920,6100,'20'),('trailer-small',1280,2650,'21')]:
    out=ROOT/'public'/(name+'.mp4')
    sp.run(ffmpeg+['-i',str(WORK/'cut.mp4'),'-i',str(wav),
        '-map','0:v:0','-map','1:a:0','-map_metadata','-1',
        '-vf',f'scale={width}:-2:flags=lanczos','-c:v','libx264','-pix_fmt','yuv420p',
        '-preset','slow','-crf',crf,'-threads','5','-g','60','-profile:v','high',
        '-maxrate',f'{rate}k','-bufsize',f'{rate*2}k',
        '-af',f'volume={increase}dB,alimiter=limit=.81:attack=5:release=90:level=false:latency=1',
        '-c:a','aac','-ar','48000','-b:a','192k','-movflags','+faststart',
        '-metadata','title=Dawn Pending | Gameplay trailer','-metadata','artist=nearbycoder',
        str(out)],check=True)
