"""Edit optional Sound source masters into the distributable game recordings.

The checked-in audio files are the source assets for normal builds. This is
the original edit list for artists who want to make their own voice pack.
Pass a directory containing the replacement 48 kHz stereo PCM16 recordings.
No generation credentials, continuation state or network requests are used.
"""
from pathlib import Path
import json
import subprocess
import sys
import tempfile
import wave
import numpy as np

ROOT = Path(__file__).resolve().parents[1]
DEST = ROOT / 'public' / 'audio'
SOURCE = Path(sys.argv[1]) if len(sys.argv) > 1 else ROOT / '.private' / 'sound'
RATE = 48000
DEST.mkdir(parents=True, exist_ok=True)

# Clean portions of the dialogue reels. The theatre of the scene lives in the
# pauses, but a long generation gap between thoughts needn't cost a player time.
LINES = [
    ('sky','watch','Oh, there you are. The sky’s been asking for you.',(.35,4.84)),
    ('lamp','watch','I’m the harbour light. I stay on till you get up there.',(5.28,6.89),(7.7,10.55)),
    ('rays','watch','Eight rays. You’d think they could take turns.',(11.07,12.41),(12.98,15.88)),
    ('cup','watch','The baker’s awake. There’s the first cup.',(16.36,17.98),(19.4,20.99)),
    ('breakfast','crumbs','You just undid breakfast.',(.68,3.42)),
    ('butter','crumbs','It took him three goes to butter that.',(4.05,6.62)),
    ('roof','crumbs','I saw that. The roof moved. I’ll swear to it.',(9.32,14.48)),
    ('minutes','crumbs','Well, somewhere up there, a very tired man just got five more minutes.',(15.23,21.52)),
    ('rivets','iron','See those brass dots? That’s where your rays come out.',(.22,2.44),(3.15,5.48)),
    ('rack','iron','Hold on to the teeth. Walk it up, one click at a time.',(5.95,11.11)),
    ('bridge','iron','Mind your head. Tuck everything in for the bridge.',(11.81,16.05)),
    ('catch','iron','Oh, lovely catch. You can come down with your eyes open now.',(16.75,18.75),(19.28,22.16)),
    ('second','table','There’s the other cup. He puts two out every morning.',(.56,2.25),(3.53,5.86)),
    ('woman','table','He thinks there’s a woman up here tending the light.',(6.45,8.49),(10.13,11.89)),
    ('wave','table','I blinked at him once. He waved back.',(12.55,14.6),(15.88,17.45)),
    ('oil','table','There isn’t anybody. Just me, and a little pool of oil.',(18.1,23.58)),
    ('fog','ferry','One foggy night, my wick went out. I couldn’t warn the boats.',(.19,5.61)),
    ('oven','ferry','He threw his oven door wide open.',(6.2,9.7)),
    ('boats','ferry','Every last one of them got home.',(14.63,16.98)),
    ('thanks','ferry','For forty years, I’ve been trying to thank him.',(19.24,22.51)),
    ('high','heights','You’re so high up. Can you still see my little light?',(1.07,2.6),(3.15,5.73)),
    ('out','heights','When you get there, I go out. That’s the arrangement.',(6.08,11.67)),
    ('miss','heights','I think I was beginning to hope you’d miss.',(12.17,15.57)),
    ('go','heights','You go on. I’d like to see the morning too.',(18.12,19.48),(20.66,23.27)),
    ('rooster','return','I know that sound. It’s a rooster changing his mind.',(5.86,11.24)),
    ('missed','return','Funny. I missed you, up there.',(12.45,16.64)),
    ('again','return','Let’s do it again. I’ll keep a light on for you.',(17.23,18.88),(20.47,22.97)),
    ('gulls','secrets','The gulls have started taking bets.',(2.15,4.97)),
    ('wire','secrets','That cable will hold you. Give it a tooth either side.',(5.32,7.28),(8.29,10.56)),
    ('regular','secrets','Another morning? You’re becoming a regular.',(11.08,12.62),(13.88,15.7)),
    ('hot','secrets','Look at that. His coffee’s still hot.',(16.42,17.69),(19.38,21.46)),
    ('view','lastCup','So that’s what it looks like.',(1.48,3.84)),
    ('steps','lastCup','Someone’s coming up the stairs. It’s the baker.',(3.95,6.22),(7.56,9.12)),
    ('brought','lastCup','He’s brought the second cup.',(10.73,12.46)),
    ('gold','lastCup','It’s full of lamp oil.',(14.65,16.52)),
    ('knew','lastCup','He knew. He always knew.',(17.72,20.61)),
]

FX = [
    ('open','brass',.65,1.44,1.5),
    ('stow','brass',3.67,4.48,1.45),
    ('tick','brass',6.003,6.32,1.0),
    ('hook','brass',8.997,9.55,.74),
    ('windup','brass',12.0,14.9,1.0),
    ('crow','street',.23,3.07,1.0),
    ('shut','street',4.03,5.25,1.28),
    ('thud','street',6.98,8.5,1.35),
    ('tram','street',11.33,13.62,1.0),
    ('splash','plunge',.09,3.08,1.0)
]

def read(name):
    with wave.open(str(SOURCE / (name+'.wav')), 'rb') as stream:
        assert stream.getnchannels()==2 and stream.getframerate()==RATE and stream.getsampwidth()==2
        return np.frombuffer(stream.readframes(stream.getnframes()),dtype='<i2').reshape((-1,2)).astype(np.float32)/32768

def piece(a,start,end):
    b = a[round(start*RATE):round(end*RATE)].copy()
    # Click-free edits.
    b[:144] *= np.linspace(0,1,144)[:,None]
    b[-1200:] *= np.linspace(1,0,1200)[:,None]
    return b

def level(a, rms, peak):
    # The quiet gaps shouldn't cause big jumps between lines.
    power = np.mean(a*a,axis=1)
    blocks = power[:len(a)//2400*2400].reshape((-1,2400)).mean(axis=1)
    active = blocks[blocks>max(blocks.max()*.003,0.0000001)]
    return a * min(10**(rms/20)/(active.mean()**.5),10**(peak/20)/np.abs(a).max())

def encode(name, a, kbps):
    with tempfile.TemporaryDirectory() as tmp:
        path=Path(tmp)/'master.wav'
        with wave.open(str(path),'wb') as w:
            w.setnchannels(a.shape[1])
            w.setsampwidth(2)
            w.setframerate(RATE)
            assert np.abs(a).max()<1
            w.writeframes((a*32767).astype('<i2').tobytes())
        subprocess.run(['ffmpeg','-v','error','-y','-i',str(path),'-map_metadata','-1',
            '-c:a','libmp3lame','-b:a',str(kbps)+'k',str(DEST/(name+'.mp3'))],check=True)

def compile_bank(name,entries):
    parts=[]
    sheet={}
    pos=0
    for key,samples,text in entries:
        n=len(samples)
        sheet[key]=[round(pos/RATE,5),round(n/RATE,5)]+([text] if text else [])
        parts.extend([samples,np.zeros((12000,1),dtype=np.float32)])
        pos+=n+12000
        if key=='breakfast':encode('breakfast',samples,112)
    encode(name,np.concatenate(parts),96 if name=='voice' else 128)
    return sheet

def speech():
    for key,src,caption,*cuts in LINES:
        a=read(src)
        block=np.concatenate([piece(a,*cut) for cut in cuts]).mean(axis=1,keepdims=True)
        yield key,level(block,-20,-4),caption

def effects():
    for key,src,start,end,speed in FX:
        a=piece(read(src),start,end).mean(axis=1)
        a=np.interp(np.arange(0,len(a),speed),np.arange(len(a)),a)[:,None]
        yield key,level(a,-17,-3),''

def score():
    for name,length,seam,target in [('breakwater',71.93,.23,-21),('cable',61.4,.28,-21),
                                  ('orrery',71.9,.5,-22),('sunrise',32,0,-20),
                                  ('inlet',27.95,1.2,-24),('wind',22,1.5,-25)]:
        a=piece(read(name),0,length)
        if seam:
            n=round(seam*RATE)
            t=np.linspace(0,1,n)[:,None]
            a[-n:]=a[-n:]*np.sqrt(1-t)+a[:n]*np.sqrt(t)
            a=a[n:]
        encode(name,level(a,target,-4),144 if name not in ['wind','inlet'] else 96)

if __name__=='__main__':
    voice=compile_bank('voice',speech())
    fx=compile_bank('foley',effects())
    (DEST/'cues.js').write_text('// Offsets and durations are in seconds. Generated by scripts/master.py.\n'
        +'export const lines = '+json.dumps(voice,ensure_ascii=False,indent=2)+'\n'
        +'export const effects = '+json.dumps(fx,indent=2)+'\n')
    score()
