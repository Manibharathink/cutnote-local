"""Generate the original silent demo. Run from repo root with Pillow and FFmpeg."""
import math
import random
import subprocess
from PIL import Image, ImageDraw

W,H=960,540
FPS=24
def color(hexcode):
    return bytes.fromhex(hexcode)
def gradient(d,y1,y2,lo,hi):
    for y in range(y1,y2):
        f=(y-y1)/(y2-y1)
        d.line((0,y,W,y),fill=tuple(round(a+(b-a)*f) for a,b in zip(color(lo),color(hi))))
sky=Image.new("RGB",(W,H))
pen=ImageDraw.Draw(sky)
gradient(pen,0,180,"683f78","f57861")
gradient(pen,180,317,"f57861","ffc474")
gradient(pen,317,H,"ed8660","392957")
rng=random.Random(28)
for _ in range(23):
    x,y=rng.randint(-140,W),rng.randint(4,274)
    size=rng.randint(24,180)
    pen.polygon([(x,y),(x+size*.5,y-4),(x+size*.8,y-2),(x+size,y+1),(x+12,y+1)],fill=tuple(min(255,b+14) for b in sky.getpixel((20,y))))
waves=[(rng.randrange(W),rng.randrange(318,H),rng.randrange(4,45),rng.random()*6) for _ in range(182)]
def frame(t):
    img=sky.copy()
    d=ImageDraw.Draw(img)
    y=208+t*2
    d.ellipse((552,y-98,748,y+98),"#ffed9c")
    for i in range(3):
        base=257+20*i
        pts=[(x,base+16*math.sin(x/70+i*1.9)+10*math.sin(x/27+i)+4*math.sin(x/10+3*i)) for x in range(-8,W+10,8)]
        d.polygon(pts+[(W,317),(0,317)],['#e67759','#bb5260','#7e4266'][i])
    for j in range(42):
        x=650+math.sin(t*1.9+j**2)*j*1.75
        length=8+78*(1-j/45)*(.76+.22*math.sin(3*t+j))
        h=318+j*4
        d.line((x-length,h,x+length,h),'#ffdc87' if j<24 else '#e88675',2)
    for x,y,l,a in waves:
        x=x+math.sin(t+a)*6
        d.line((x,y,x+l,y), '#ffa074' if y<407 else '#a75b75',1)
    # Headlands, lantern house and its prominent rotating beacon.
    d.polygon([(0,168),(67,196),(110,250),(142,266),(210,256),(284,281),(312,310),(394,334),(410,349),(0,353)],'#34234c')
    d.polygon([(0,195),(46,247),(56,307),(157,328),(181,367),(217,378),(0,392)],'#211c38')
    d.polygon([(W,219),(887,261),(854,301),(824,310),(796,337),(W,338)],'#47284f')
    d.polygon([(217,270),(226,166),(243,166),(255,279)],'#291c3b')
    d.polygon([(243,174),(255,277),(244,272),(238,174)],'#f79868')
    d.rectangle((220,152,249,173),'#301c37')
    d.polygon([(215,153),(235,137),(254,153)],'#241c3e')
    d.line((235,143,235,128),'#26163d',2)
    d.rectangle((224,155,246,166),'#ffba6a')
    d.rectangle((235,154,237,169),'#342046')
    d.rectangle((214,169,255,174),'#241c3e')
    for k in range(3): d.rectangle((231,190+26*k,234,197+26*k),'#ffb065')
    flash=(1+math.cos(t*math.pi/3))**6/64
    light=Image.new("RGBA",img.size)
    g=ImageDraw.Draw(light)
    g.polygon([(236,161),(W,70),(W,188)],(255,224,145,int(83*flash)))
    img.paste(light,mask=light)
    # A small moving boat, wake and rocking sail.
    x=355+t*24
    y=403+2*math.sin(t*3)
    sway=4*math.sin(2*t)
    d.polygon([(x-128,y+11),(x-18,y+4),(x+47,y+10)],'#f7a173')
    d.polygon([(x-38,y),(x+48,y-3),(x+29,y+10),(x-26,y+10)],'#211c37')
    d.line((x,y,x+sway,y-112),'#281f3b',3)
    d.polygon([(x+sway-3,y-108),(x-36,y-10),(x-4,y-8)],'#442342')
    d.polygon([(x+sway+3,y-93),(x+39,y-12),(x+5,y-9)],'#ffce83')
    for k in range(5):
        dx=415+k*34+t*19
        dy=116+24*math.sin(k*5)+8*math.sin(t+k)
        flap=math.sin(t*5+k)*5
        d.line([(dx-10,dy-flap),(dx-3,dy-2),(dx,dy+1),(dx+4,dy-3),(dx+11,dy-flap)],'#4b2946',2)
    d.polygon([(0,460),(110,492),(208,485),(240,519),(310,520),(378,H),(0,H)],'#181931')
    d.polygon([(W,395),(880,413),(844,469),(765,479),(711,516),(648,H),(W,H)],'#191932')
    return img

if __name__=='__main__':
    command=['ffmpeg','-v','error','-y','-f','rawvideo','-pix_fmt','rgb24','-s',f'{W}x{H}','-r',str(FPS),'-i','-','-an','-c:v','libvpx-vp9','-threads','2','-speed','4','-crf','27','-b:v','0','-g','24','-pix_fmt','yuv420p','examples/crossing.webm']
    with subprocess.Popen(command,stdin=subprocess.PIPE) as proc:
        for i in range(FPS*12): proc.stdin.write(frame(i/FPS).tobytes())
    if proc.returncode: raise SystemExit(proc.returncode)
