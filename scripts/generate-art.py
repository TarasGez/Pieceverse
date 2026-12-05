"""Generate 20 distinct, original 4:3 vector illustrations and WebP assets.
Requires Pillow and CairoSVG only to regenerate artwork; not needed by the app.
"""
from pathlib import Path
import math, random, io
from PIL import Image, ImageDraw
import cairosvg
OUT=Path(__file__).resolve().parent.parent/'public'
W,H=960,720

def rect(x,y,w,h,c,rx=0): return f'<rect x="{x}" y="{y}" width="{w}" height="{h}" rx="{rx}" fill="{c}"/>'
def circ(x,y,r,c): return f'<circle cx="{x}" cy="{y}" r="{r}" fill="{c}"/>'
def ell(x,y,rx,ry,c): return f'<ellipse cx="{x}" cy="{y}" rx="{rx}" ry="{ry}" fill="{c}"/>'
def path(d,c,stroke='none',sw=1):return f'<path d="{d}" fill="{c}" stroke="{stroke}" stroke-width="{sw}" stroke-linejoin="round" stroke-linecap="round"/>'
def line(x,y,x2,y2,c,sw=2):return path(f'M{x} {y}L{x2} {y2}','none',c,sw)
def poly(p,c):return f'<polygon points="{" ".join(f"{x},{y}" for x,y in p)}" fill="{c}"/>'
def sky(a,b):return f'<defs><linearGradient id="sky" x2="0" y2="1"><stop stop-color="{a}"/><stop offset="1" stop-color="{b}"/></linearGradient></defs>'+rect(0,0,W,H,'url(#sky)')
def stars(r,n=80,col='#e9e9c3'):return ''.join(circ(r.randrange(W),r.randrange(430),r.choice([1,1,2,3]),col) for _ in range(n))
def hills(r,y,col,step=110,amp=130):
    p=[(0,H),(0,y)]+[(x,y-r.randrange(0,amp)) for x in range(step//2,W,step)]+[(W,y),(W,H)];return poly(p,col)
def pine(x,y,h,c):return rect(x-3,y-h*.15,6,h*.15,c)+''.join(poly([(x,y-h+i*h*.23),(x-h*(.20+i*.025),y-h*.56+i*h*.22),(x+h*(.20+i*.025),y-h*.56+i*h*.22)],c) for i in range(3))
def tree(r,x,y,h,c,trunk='#45342c'):
    return rect(x-h*.035,y-h*.7,h*.07,h*.7,trunk)+''.join(circ(x+r.randint(-int(h*.25),int(h*.25)),y-h+r.randint(0,int(h*.4)),h*.22,c) for _ in range(7))
def city(r,y,col,lights,spacing=70):
    s='';x=0
    while x<W:
        w=r.randint(34,spacing);h=r.randint(80,270);s+=rect(x,y-h,w,h,col)
        for xx in range(x+8,x+w-5,13):
            for yy in range(y-h+12,y-8,20):
                if r.random()<.54:s+=rect(xx,yy,5,9,r.choice(lights),1)
        x+=w+r.randint(3,14)
    return s

def water(r,y,c,highlight):
    s=rect(0,y,W,H-y,c)
    for _ in range(120):
        x=r.randrange(W);yy=r.randrange(y,H);s+=line(x,yy,x+r.randrange(8,76),yy,highlight,r.choice([1,2,3]))
    return s

def mountains(r,cols,y=485):
    s=''
    for i,c in enumerate(cols):s+=hills(r,y+i*60,c,step=165-i*15,amp=270-i*55)
    return s

def scene(n):
    r=random.Random(8261+n*91);s=''
    if n==1:
        s=sky('#466f9a','#f7c7a2')+circ(725,165,73,'#ffe7b0')+mountains(r,['#8ca9bb','#5d7891','#294a63'],420)+water(r,500,'#406d82','#7da6af')
        for i in range(15):s+=pine(i*68+r.randrange(20),r.randint(555,735),r.randint(70,190),'#173a43')
        s+=path('M405 618 Q475 593 550 618L515 643H440Z','#bd6945')+line(480,615,480,555,'#e7d6a9',5)+poly([(482,555),(530,605),(482,605)],'#f1c98a')
    elif n==2:
        s=sky('#15183c','#8b396f')+circ(728,155,83,'#fa9db4')+city(r,510,'#252341',['#ed88d2','#9bf8ee','#f1be89'],85)+path('M0 720L360 450H600L960 720Z','#242946')
        for x in [80,250,650,830]:s+=line(x,720,480+(x-480)*.22,456,'#e759b0',5)
        for x,y in [(100,300),(740,360),(300,230)]:s+=rect(x,y,105,24,'#1ad3da',3)+line(x+8,y+12,x+97,y+12,'#253552',4)
        s+=path('M370 606L430 554H555L612 605L600 648H380Z','#d4c1ff')+rect(391,610,204,27,'#633d9b',7)+rect(409,617,50,8,'#ffb0dd')+rect(532,617,50,8,'#ffb0dd')
    elif n==3:
        s=sky('#090f28','#2b3264')+stars(r,140)+circ(720,440,275,'#668db8')+path('M480 350Q640 230 930 340L980 495Q740 395 500 510Z','#91c9c5')+ell(728,445,272,35,'#c2afbd')
        s+=line(120,390,730,270,'#95a8ba',18)+rect(330,310,250,75,'#dbe3da',12)+rect(400,280,100,140,'#9babc7',8)+circ(452,350,28,'#385276')
        for x in [130,590]:
            s+=rect(x,235,190,115,'#374d9a',4)
            for i in range(1,6):s+=line(x+i*31,235,x+i*31,350,'#7296db',2)
            for i in [1,2,3]:s+=line(x,235+i*29,x+190,235+i*29,'#7296db',2)
        s+=path('M450 400L480 510L510 400Z','#f4bd87')
    elif n==4:
        s=sky('#163c53','#53a9a2')+circ(480,130,95,'#b3dfc5')+city(r,550,'#285666',['#9db5a8','#80b9ae'],92)+water(r,480,'#24576b','#528c96')
        for i in range(12):
            x=r.randrange(W);y=r.randrange(470,710);s+=path(f'M{x} {y}q-30 -30 -18 -68q35 24 28 59q14 -22 38 -35q-2 44 -48 44Z','#477c68')
        s+=path('M370 510Q470 453 580 510L550 542H400Z','#c89055')+line(475,510,475,399,'#ddbe80',4)+poly([(478,401),(554,500),(478,500)],'#f6d79e')
    elif n==5:
        s=sky('#b56d63','#f8c17a')+circ(690,180,90,'#fff0b0')+hills(r,490,'#d69464',170,60)+rect(0,490,W,230,'#ca8452')
        for x,y,w,h in [(80,520,310,245),(335,530,360,315),(665,535,265,185)]:s+=poly([(x,y),(x+w/2,y-h),(x+w,y)],'#e4b475')+poly([(x+w/2,y-h),(x+w*.64,y),(x+w,y)],'#ad704c')
        for i in range(55):x=r.randrange(W);y=r.randrange(550,H);s+=line(x,y,x+r.randint(10,55),y,'#e9b87b',2)
        s+=path('M80 675L110 635L160 630L188 655L230 655L230 667H175L160 700H145L148 660H120L102 700H90Z','#563c3c')
    elif n==6:
        s=sky('#814a65','#edab98')+circ(670,220,114,'#ffcbb1')+poly([(0,520),(420,170),(860,520)],'#5d637c')+poly([(420,170),(334,274),(421,250),(489,280)],'#eedbcf')+hills(r,565,'#444a61',120,115)
        for x in [140,820]:s+=rect(x,330,16,270,'#753f42')
        s+=rect(96,325,790,23,'#b45d50',5)+rect(125,368,730,13,'#b45d50')+path('M0 720Q480 555 960 720Z','#b37e6e')
        s+=path('M450 580L466 500L480 481L498 501L515 580L550 700H410Z','#242c43')+circ(482,470,21,'#242c43')+poly([(443,468),(482,440),(524,468)],'#c4a28d')+line(510,570,605,470,'#d4c7bd',5)
        for i in range(65):x=r.randrange(W);y=r.randrange(280,H);s+=ell(x,y,4,2,'#efb1c7')
    elif n==7:
        s=sky('#382c58','#c96869')+circ(750,188,82,'#ffc396')+mountains(r,['#776384','#655071','#34364d'],460)+hills(r,650,'#252941',140,100)
        s+=path('M200 390Q340 100 495 230L550 170L532 260Q650 220 755 300L690 315L765 375Q615 345 555 400L500 475L480 387Q350 410 280 500L295 400Z','#20243d')+path('M490 350Q610 370 645 440T825 465Q750 570 650 500L570 425Q515 422 490 350Z','#20243d')+circ(711,306,5,'#ffb86b')
        for i in range(18):s+=pine(i*58,r.randint(590,735),r.randint(50,130),'#171f35')
    elif n==8:
        s=sky('#384f76','#aeb6aa')+circ(740,165,66,'#f1deb2')+mountains(r,['#84949f','#5b7680','#3d5a63'],485)+hills(r,650,'#476252',125,85)
        s+=rect(245,335,470,200,'#adaca1')+rect(380,235,200,300,'#bdb9ac')
        for x,y in [(215,285),(675,285),(375,185),(550,185)]:
            s+=rect(x,y,75,305 if y==185 else 225,'#d0c8b3')+poly([(x-12,y),(x+37,y-90),(x+87,y)],'#454b65')+rect(x+30,y+48,13,48,'#384252',5)
        s+=path('M440 535V455Q480 395 520 455V535Z','#394350')+path('M0 720Q400 520 470 535Q540 555 960 720Z','#b0a78c')
        for i in range(20):s+=pine(r.randrange(W),r.randint(600,730),r.randint(45,115),'#314c48')
    elif n==9:
        s=sky('#254a4a','#a7bc6c')+circ(480,180,100,'#dbe9a1')+hills(r,485,'#437e67',120,150)+hills(r,585,'#2c6e57',90,120)+path('M350 720Q560 490 480 430Q720 560 620 720Z','#5d9c8b')
        for i in range(27):x=r.randrange(W);y=r.randint(510,760);s+=tree(r,x,y,r.randint(85,250),r.choice(['#1e594b','#337254','#4d8560','#245e52']))
        for i in range(10):x=r.randrange(W);s+=path(f'M{x} 0Q{x-80} 180 {x+25} 360','none','#204d42',r.randint(4,10))
        s+=ell(620,560,55,26,'#d49148')+circ(664,545,22,'#d49148')+circ(670,542,3,'#222d2f')+path('M580 560Q535 535 530 570','none','#d49148',8)
    elif n==10:
        s=sky('#1d7181','#103648')
        for x in [70,280,490,700]:s+=poly([(x,0),(x+50,0),(x+250,700),(x+120,700)],'#358d9560')
        s+=hills(r,710,'#254e58',80,125)
        for i in range(45):x=r.randrange(W);y=r.randrange(75,680);s+=circ(x,y,r.randint(2,7),'#80bdba')
        for x,y,k,c in [(230,200,1.3,'#efb783'),(670,330,1.8,'#80c6d1'),(350,480,1.0,'#e79b9b'),(780,150,.7,'#f2d69a')]:s+=ell(x,y,55*k,24*k,c)+poly([(x-45*k,y),(x-88*k,y-30*k),(x-88*k,y+30*k)],c)+circ(x+30*k,y-5*k,4*k,'#172d44')
        for i in range(14):x=r.randrange(W);y=r.randint(650,730);c=r.choice(['#a56d93','#dc927f','#c4ae7c','#6cab9c']);s+=path(f'M{x} {y}Q{x-25} {y-85} {x-44} {y-120}M{x} {y}Q{x+20} {y-70} {x+45} {y-100}M{x} {y}L{x} {y-150}','none',c,12)
    elif n==11:
        s=sky('#526d91','#f1b58b')+circ(720,175,88,'#ffdfaa')+mountains(r,['#b18179','#986d69','#735e65'],470)+rect(0,490,W,230,'#bc8b68')+path('M0 720L260 490H620L960 720Z','#4a4b58')+path('M460 720L475 490H485L500 720Z','#e7c792')
        for x in [170,540]:
            y=590+r.randint(-20,25);s+=circ(x,y+58,53,'#242b39')+circ(x+210,y+58,53,'#242b39')+circ(x,y+58,33,'#8b9b9f')+circ(x+210,y+58,33,'#8b9b9f')+path(f'M{x} {y+58}L{x+65} {y-15}L{x+135} {y+58}L{x} {y+58}L{x+170} {y-10}L{x+210} {y+58}','none','#293441',11)+ell(x+125,y-10,52,21,'#9d4547')+rect(x+46,y-33,67,13,'#292d3a',5)+line(x+171,y-15,x+150,y-70,'#d6c3b2',6)+line(x+132,y-70,x+172,y-70,'#d6c3b2',6)
    elif n==12:
        s=sky('#30294c','#d6796f')+circ(470,270,180,'#f6c880')
        for i in range(12):s+=rect(270,270+i*15,400,5+i*.4,'#a85c69')
        s+=hills(r,480,'#4e4169',110,95)+rect(0,480,W,240,'#362f52')
        for x in range(-500,1600,125):s+=line(x,720,480+(x-480)*.08,480,'#c467a1',2)
        for y in [495,515,545,585,640,710]:s+=line(0,y,960,y,'#c467a1',2)
        s+=ell(470,380,215,42,'#8097bb')+ell(470,355,105,52,'#d6cde1')+ell(470,383,182,14,'#5a517e')
        for x in range(320,630,45):s+=circ(x,383,7,'#f5d490')
    elif n==13:
        s=sky('#10213f','#35446c')+stars(r,100)+path('M0 240Q180 40 400 205T960 105L960 185Q700 430 405 276T0 325Z','#3c8b88')+path('M0 255Q180 105 400 228T960 145L960 170Q680 350 405 253T0 300Z','#89dbb2')+mountains(r,['#657b97','#536782','#253f57'],505)+rect(0,600,W,120,'#92aab3')
        for i in range(25):s+=pine(r.randrange(W),r.randint(610,750),r.randint(50,155),'#29495b')
    elif n==14:
        s=sky('#7c9c9b','#e3c9a2')+circ(700,140,75,'#f4dfb8')+hills(r,455,'#6d8d85',160,170)+water(r,480,'#638e8a','#9cc0ad')+path('M0 720Q200 530 420 660Q610 510 960 640V720Z','#6e8061')
        s+=path('M260 595Q480 400 700 595','none','#ac574d',28)+path('M260 560Q480 370 700 560','none','#d17b63',12)
        for x in range(280,700,60):s+=line(x,560-85*math.sin((x-260)/440*math.pi),x,595-85*math.sin((x-260)/440*math.pi),'#a34f49',7)
        for x,y in [(130,600),(830,560),(730,430)]:s+=tree(r,x,y,220,'#c98e9a','#635353')
        for i in range(35):s+=ell(r.randrange(W),r.randrange(450,720),r.randint(4,8),3,'#e2b4b1')
    elif n==15:
        s=sky('#563c53','#d47e61')+circ(760,170,75,'#ffc08b')+water(r,510,'#4c6875','#789293')+poly([(75,550),(400,105),(540,105),(880,550)],'#494653')+poly([(400,105),(540,105),(640,280),(505,235),(445,310),(360,210)],'#8d625e')+path('M460 105L485 225L450 300L510 382L485 470L545 550','none','#f8ad65',22)
        for i in range(22):s+=circ(470+r.randint(-130,130),r.randint(15,100),r.randint(12,35),'#a9847e')
        s+=path('M0 720Q200 620 330 700T960 650V720Z','#2e4d59')
    elif n==16:
        s=sky('#233750','#6b7b92')+circ(735,140,77,'#c9d5d9')
        for i in range(70):x=r.randrange(W);y=r.randrange(400);s+=line(x,y,x-30,y+75,'#9eacbd',2)
        s+=water(r,420,'#345e76','#7196a7')
        s+=path('M200 530L780 530L690 650H330Z','#705458')+line(480,535,480,175,'#c1a68b',10)+line(650,535,650,310,'#c1a68b',7)+path('M470 205Q310 325 350 480H470Z','#d8cbb2')+path('M490 230Q620 350 585 480H490Z','#acb9b6')+path('M660 330Q760 405 725 490H660Z','#d8cbb2')
        for i in range(8):s+=path(f'M{-100+i*135} 655q90 -55 180 0t180 0','none','#a6bac4',9)
    elif n==17:
        s=sky('#bd7165','#f5c48d')+circ(680,210,115,'#ffe3a2')+hills(r,510,'#bd8b69',150,70)+rect(0,510,W,210,'#ad805b')
        for x,y,h in [(140,580,260),(800,580,220),(610,495,100)]:s+=rect(x-9,y-h,18,h,'#4d453f')+path(f'M{x} {y-h*.55}l{-h*.35} {-h*.35}M{x} {y-h*.5}l{h*.4} {-h*.35}','none','#4d453f',9)+ell(x,y-h,h*.56,h*.17,'#5a5d49')
        for x,y,k in [(420,590,1.0),(565,620,.7)]:s+=ell(x,y,54*k,29*k,'#61574d')+circ(x+49*k,y-12*k,24*k,'#61574d')+path(f'M{x+68*k} {y-12*k}q{35*k} {40*k} {6*k} {62*k}','none','#61574d',12*k)+rect(x-35*k,y+10*k,13*k,50*k,'#61574d')+rect(x+24*k,y+10*k,13*k,50*k,'#61574d')
        for i in range(80):x=r.randrange(W);y=r.randrange(580,H);s+=line(x,y,x+8,y-18,'#d5a773',2)
    elif n==18:
        s=sky('#78949e','#efc08b')+circ(700,160,79,'#f9dfad')+hills(r,550,'#a28c78',120,180)+rect(0,550,W,170,'#a48162')+path('M350 720Q500 570 470 530Q620 580 700 720Z','#d5aa7d')
        for i in range(26):x=r.randrange(W);y=r.randint(500,760);s+=tree(r,x,y,r.randint(90,250),r.choice(['#d79250','#bf684c','#d5ae60','#ad6250','#906c5d']))
        for i in range(70):x=r.randrange(W);y=r.randrange(500,H);s+=ell(x,y,5,2,r.choice(['#d9b47a','#e09d5b','#9c5948']))
    elif n==19:
        s=sky('#526da1','#e6b6bd')+circ(720,155,80,'#f9dfca')
        for x,y,k in [(240,320,.8),(650,370,1.1),(430,180,.55)]:
            s+=ell(x,y,170*k,40*k,'#c3b6cb')+poly([(x-150*k,y),(x+150*k,y),(x+40*k,y+130*k),(x-35*k,y+160*k)],'#827d9f')
            for j in range(5):xx=x-100*k+j*45*k;hh=r.randint(35,100)*k;s+=rect(xx,y-hh,32*k,hh,'#e3d3bd')+poly([(xx-5*k,y-hh),(xx+16*k,y-hh-32*k),(xx+37*k,y-hh)],'#937c9c')+rect(xx+10*k,y-hh+15*k,7*k,14*k,'#aa8ea9')
        for i in range(26):x=r.randrange(W);y=r.randrange(485,H);s+=ell(x,y,r.randint(70,220),r.randint(20,55),'#e2ccd1')
    else:
        s=sky('#111d42','#647d9f')+stars(r,100)+circ(710,125,65,'#d8e6e5')+mountains(r,['#9bafbf','#6e8aa3','#486580'],505)+rect(0,575,W,145,'#b1c6d2')
        s+=rect(350,440,260,175,'#d2dbe1')+path('M335 440A145 145 0 0 1 625 440Z','#b7c8d5')+path('M440 340L540 440H500L410 360Z','#3c5774')+rect(445,500,60,115,'#3f5871',3)+rect(370,470,46,34,'#e4bb83',3)+rect(550,470,46,34,'#e4bb83',3)
        for i in range(17):s+=pine(r.randrange(W),r.randint(620,740),r.randint(50,140),'#38536b')
    # Sparse small highlights and details help distinguish neighboring puzzle pieces.
    for i in range(70):
        x=r.randrange(W);y=r.randrange(H);s+=f'<circle cx="{x}" cy="{y}" r="{r.choice([1,1,2])}" fill="#ffffff" opacity=".20"/>'
    return f'<svg xmlns="http://www.w3.org/2000/svg" width="{W}" height="{H}" viewBox="0 0 {W} {H}">{s}</svg>'

if __name__=='__main__':
    (OUT/'worlds').mkdir(parents=True,exist_ok=True)
    for n in range(1,21):
        png=cairosvg.svg2png(bytestring=scene(n).encode());im=Image.open(io.BytesIO(png)).convert('RGB');im.save(OUT/'worlds'/f'{n:02}.webp','WEBP',quality=89,method=6)
    icon=Image.new('RGB',(512,512),'#101622');d=ImageDraw.Draw(icon)
    for x,y,c in [(132,132,'#82e0d0'),(262,132,'#468b9b'),(132,262,'#567ba0'),(262,262,'#e9bc83')]:
        d.rounded_rectangle((x,y,x+118,y+118),radius=22,fill=c)
    icon.save(OUT/'icon-512.png');icon.resize((192,192),Image.Resampling.LANCZOS).save(OUT/'icon-192.png')
    print('Generated 20 WebP illustrations and 2 icons')
