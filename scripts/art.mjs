// Deterministic cinematic illustration source. All assets are original and local.
import { mkdir, writeFile } from 'node:fs/promises';
const W=960,H=720;
const palettes=[
  [['#061d28','#176058','#e5ac70','#093b41','#8ed8ac'],['#080e30','#365d85','#9edffb','#142d51','#e4fdff'],['#142834','#57717c','#f0b777','#253f4c','#b9eeee'],['#1b102d','#783643','#ff9d59','#392238','#ffd0a1']],
  [['#12112f','#424d81','#ffb984','#2b294d','#ffdbaa'],['#090d24','#385573','#ff7a91','#182e50','#87eafa'],['#172943','#6a819f','#efbd82','#30475e','#d6f4f3'],['#2a1832','#93595b','#ffc17d','#4b3040','#ffe2ad']],
  [['#060a22','#36285b','#ffb77a','#221d45','#d2c8ff'],['#120d29','#60455e','#ed9c70','#382748','#ffe1b0'],['#070e2e','#254a74','#9ce9e9','#17395b','#ffb5ce'],['#081a34','#275a65','#93e49d','#153b46','#edccff']],
  [['#07122a','#19566c','#8ed6c4','#143344','#d1edc6'],['#110d2d','#2b4478','#d4a0f7','#1b3658','#90edec'],['#071c31','#307a84','#ebcf8a','#194457','#a5f2e6'],['#05203a','#26728f','#c3e9f4','#113d5e','#f4be90']],
  [['#180e27','#713b50','#ffbd84','#39243d','#ffe0ba'],['#1a142c','#5a3d60','#eab970','#392b42','#fbe6b2'],['#101932','#516391','#a5e1fc','#2b3a5b','#f4d0f0'],['#21132c','#8e5263','#fbc389','#473044','#ffe1ce']]
];
function rng(seed){return()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}}
const f=n=>Math.round(n*10)/10;
const rect=(x,y,w,h,fill,extra='')=>'<rect x="'+f(x)+'" y="'+f(y)+'" width="'+f(w)+'" height="'+f(h)+'" fill="'+fill+'" '+extra+'/>';
const circle=(x,y,r,fill,extra='')=>'<circle cx="'+f(x)+'" cy="'+f(y)+'" r="'+f(r)+'" fill="'+fill+'" '+extra+'/>';
const ellipse=(x,y,rx,ry,fill,extra='')=>'<ellipse cx="'+f(x)+'" cy="'+f(y)+'" rx="'+f(rx)+'" ry="'+f(ry)+'" fill="'+fill+'" '+extra+'/>';
const path=(d,fill,extra='')=>'<path d="'+d+'" fill="'+fill+'" '+extra+'/>';
const line=(x,y,X,Y,color,width=1,opacity=1)=>path('M'+f(x)+' '+f(y)+'L'+f(X)+' '+f(Y),'none','stroke="'+color+'" stroke-width="'+width+'" opacity="'+opacity+'" stroke-linecap="round"');
const group=(s,extra='')=>'<g '+extra+'>'+s+'</g>';
const repeat=(n,fn)=>Array.from({length:n},(_,i)=>fn(i)).join('');
function texture(r,n,y0=0,y1=H,color='#fff',max=.2){
  return repeat(n,()=>circle(r()*W,y0+r()*(y1-y0),.3+r()*1.7,color,'opacity="'+f(r()*max+.04)+'"'));
}
function ridge(r,y,amp,fill,extra=''){
  const points=Array.from({length:15},(_,i)=>[i*W/14,y-r()*amp]);
  return path('M0 '+H+' '+points.map(([x,Y])=>'L'+f(x)+' '+f(Y)).join(' ')+' L'+W+' '+H+'Z',fill,extra);
}
function fir(r,x,y,size,color,light){
  let s=path('M'+f(x-size*.045)+' '+y+'l'+f(size*.045)+' '+f(-size)+' '+f(size*.04)+' '+f(size)+'Z',color);
  for(let i=0;i<8;i++){const t=i/8,Y=y-size+t*size*.85,w=size*(.06+t*.29);s+=path('M'+f(x)+' '+f(Y-size*.13)+' Q'+f(x-w*.3)+' '+f(Y+size*.12)+' '+f(x-w)+' '+f(Y+size*.2)+' Q'+f(x)+' '+f(Y+size*.14)+' '+f(x+w)+' '+f(Y+size*.2)+'Z',color);s+=line(x,Y-size*.08,x-w*.62,Y+size*.12,light,.8,.25);}
  return s;
}
function glow(x,y,r){return circle(x,y,r,'url(#halo)')}
function terrain(r,p,v){
  let s=glow(v%2?705:240,190,250)+(v===0?circle(240,190,47,'url(#sun)'):v===2?repeat(10,i=>ellipse(80+i*94,100+i%3*34,100,35,p[1],'opacity=".32"')):'');
  for(let i=0;i<4;i++)s+=ridge(r,390+i*62,170-i*21,i===3?'url(#ground)':p[3],'opacity="'+(.32+i*.18)+'"');
  s+=path('M460 360 Q380 445 540 500 T460 720 L790 720 Q550 570 624 495 T460 360Z','url(#water)');
  s+=repeat(160,()=>{const y=365+r()*355,x=r()*W;return line(x,y,x+8+r()*55,y,p[4],.5+r()*1.8,.14)});
  if(v===0){
    for(let i=0;i<44;i++){const x=r()*W,y=420+r()*300;if(Math.abs(x-500)<110&&y<650)continue;s+=fir(r,x,y,60+(y-420)*.7,p[0],p[4]);}
    s+=repeat(65,()=>{const x=r()*W,y=400+r()*310;return glow(x,y,6+r()*10)+circle(x,y,1+r()*1.7,p[2]);});
    s+=path('M430 580 Q480 520 545 580 L545 605 430 605Z','url(#metal)')+path('M455 580Q485 543 515 580Z',p[2]);
  }else if(v===1){
    s+=repeat(17,i=>{const x=i*64-28,l=110+r()*185;return path('M'+x+' 0L'+f(x+37)+' 0 '+f(x+10)+' '+f(l)+'Z','url(#ice)','opacity=".83"')+line(x+8,2,x+10,l,p[4],2,.55)});
    s+=repeat(11,i=>{const x=i*100,y=720,h=90+r()*190;return path('M'+x+' '+y+'L'+f(x+25)+' '+f(y-h)+' '+f(x+68)+' '+y+'Z','url(#ice)')});
    s+=glow(470,360,200)+ellipse(470,365,45,92,'url(#portal)')+ellipse(470,365,32,75,p[0]);
  }else if(v===2){
    s+=path('M150 315L280 250 420 340 560 270 740 350 700 615 145 615Z','url(#rock)');
    s+=path('M420 305Q450 410 415 500T480 680L595 680Q505 540 550 460T520 315Z','url(#ice)');
    s+=repeat(110,()=>{const x=423+r()*110,y=315+r()*280;return line(x,y,x-5+r()*10,y+15+r()*65,p[4],1+r()*2,.45)});
    s+=repeat(42,()=>ellipse(400+r()*230,580+r()*115,12+r()*55,3+r()*12,p[4],'opacity=".12"'));
  }else{
    s+=path('M90 540L340 200 445 235 580 130 845 540Z','url(#rock)');
    s+=path('M580 138L530 260 590 310 520 410 600 530 550 650 690 720 745 720 650 630 690 535 595 410 650 310 570 240Z','url(#sun)');
    s+=repeat(130,()=>{const x=350+r()*400,y=120+r()*580;return circle(x,y,.5+r()*3,p[2],'opacity=".55"')});
  }
  return s;
}
function tower(r,x,y,w,h,p,kind){
  const front=x+w*.62,side=w*.38,top=y-h;
  let s=path('M'+x+' '+y+'V'+top+'L'+f(front)+' '+f(top-18)+'V'+f(y-18)+'Z','url(#rock)')
    +path('M'+f(front)+' '+f(y-18)+'V'+f(top-18)+'L'+f(x+w)+' '+f(top+4)+'V'+y+'Z',p[3])
    +path('M'+x+' '+top+'L'+f(front)+' '+f(top-18)+' '+f(x+w)+' '+f(top+4)+' '+f(x+side)+' '+f(top+22)+'Z','url(#metal)');
  for(let yy=top+20;yy<y-20;yy+=19)for(let xx=x+8;xx<front-7;xx+=13){s+=rect(xx,yy,5,8,r()>.38?p[2]:p[0],'opacity="'+(r()>.5?.85:.35)+'"');}
  for(let yy=top+20;yy<y-20;yy+=29)s+=line(x+2,yy,front-3,yy-14,p[4],1,.2);
  if(kind===1)s+=line(front,top-18,front,top-58,p[4],2,.75)+circle(front,top-58,4,p[2]);
  if(kind===2)s+=path('M'+f(x+side)+' '+top+'L'+f(x+w*.6)+' '+f(top-60)+' '+f(x+w*.88)+' '+top+'Z','url(#metal)');
  return s;
}
function city(r,p,v){
  let s=glow(640,170,300)+(v===0?circle(640,170,51,'url(#sun)'):v===2?repeat(7,i=>ellipse(80+i*150,145+i%3*48,100,23,p[4],'opacity=".12"')):'')+ridge(r,390,110,p[3],'opacity=".42"');
  for(let i=0;i<23;i++){const x=i*47-20,y=465+r()*75;s+=tower(r,x,y,35+r()*28,55+r()*195,p,v===1?1:0);}
  s+=path('M0 520L960 520 960 720 0 720Z','url(#water)');
  for(let i=0;i<10;i++){const x=i*104-38,y=610+r()*85;s+=tower(r,x,y,75+r()*50,160+r()*310,p,v===2?2:1);}
  if(v===0){
    s+=path('M0 580Q480 370 960 580L960 620Q480 420 0 620Z','url(#metal)');
    for(let i=0;i<12;i++){const x=i*87,y=580-145*Math.sin(i/11*Math.PI);s+=line(x,y,x,y-62,p[4],2,.8)+glow(x,y-62,26)+circle(x,y-62,7,p[2]);}
    s+=path('M380 660Q485 620 605 660L560 690 425 690Z','url(#rock)')+path('M457 653L485 590 520 655Z','url(#sun)');
  }else if(v===1){
    s+=path('M0 590L960 320 960 354 0 630Z','url(#metal)')+line(0,600,960,332,p[4],4,.9);
    s+=group(repeat(4,i=>rect(190+i*107,430,100,42,'url(#metal)','rx="9"')+repeat(4,j=>rect(200+i*107+j*21,439,15,12,p[4],'rx="2"'))),'transform="rotate(-16 480 450)"');
  }else if(v===2){
    s+=ellipse(480,505,208,65,p[0],'opacity=".7"')+path('M280 440L480 360 680 440 480 575Z','url(#rock)');
    for(let i=0;i<5;i++)s+=tower(r,350+i*59,440-i%2*34,68,130+i%3*70,p,2);
    s+=glow(480,300,120)+path('M455 446V380Q480 325 505 380V446Z','url(#portal)');
  }else{
    s+=path('M290 650V410Q480 140 670 410V650H610V430Q480 255 350 430V650Z','url(#metal)');
    s+=repeat(12,i=>{const x=300+i*33;return line(x,500,x,650,p[4],2,.35)});
    s+=repeat(9,i=>{const x=320+i*40;return glow(x,470,30)+ellipse(x,470,10,15,'url(#sun)')});
  }
  return s+repeat(110,()=>{const x=r()*W,y=525+r()*195;return line(x,y,x+8+r()*42,y,p[2],.8,.22)});
}
function planet(x,y,r,p){
  return circle(x,y,r+11,'url(#halo)')+circle(x,y,r,'url(#planet)')+
    group(repeat(13,i=>path('M'+f(x-r*1.1)+' '+f(y-r+i*r*.16)+' Q'+x+' '+f(y-r+i*r*.16+34)+' '+f(x+r*1.1)+' '+f(y-r+i*r*.16-5),'none','stroke="'+p[4]+'" stroke-width="'+(2+i%4)+'" opacity=".14"')),'clip-path="url(#planetClip)"');
}
function space(r,p,v){
  let s=texture(r,650,0,500,p[4],.8)+glow(330,170,260)+glow(820,310,230);
  if(v===0){
    s+='<defs><clipPath id="planetClip">'+circle(630,260,184,'#fff')+'</clipPath></defs>'+planet(630,260,184,p);
    s+=group(repeat(7,i=>ellipse(630,260,260+i*12,56+i*5,'none','stroke="'+p[2]+'" stroke-width="'+(1+i%3)+'" opacity=".55"')),'transform="rotate(-24 630 260)"');
    s+=ridge(r,650,125,'url(#rock)')+path('M150 720L240 400 270 400 355 720Z','url(#metal)')+ellipse(256,415,88,26,'url(#metal)')+ellipse(256,413,58,14,p[4]);
  }else if(v===1){
    s+=circle(220,190,85,'url(#planet)')+ridge(r,450,125,p[3])+ridge(r,680,130,'url(#rock)');
    s+=path('M260 620V335L480 190 700 335V620H625V365L480 265 335 365V620Z','url(#metal)');
    s+=ellipse(480,437,110,174,'url(#portal)')+ellipse(480,437,90,153,p[0])+glow(480,440,120);
    s+=path('M455 630L463 553 497 553 505 630 494 665 482 625 472 665Z','url(#metal)')+circle(480,540,20,'url(#ice)')+ellipse(480,538,13,9,p[0]);
  }else if(v===2){
    s+=ellipse(480,360,310,160,'none','stroke="'+p[4]+'" stroke-width="9" opacity=".45"');
    for(let i=0;i<8;i++){const a=i*Math.PI/4,x=480+Math.cos(a)*240,y=360+Math.sin(a)*145;s+=line(480,360,x,y,p[4],5,.65)+group(rect(x-54,y-27,108,54,'url(#metal)','rx="12"')+repeat(6,j=>rect(x-43+j*15,y-9,9,16,p[2],'rx="2"')));}
    s+=circle(480,360,80,'url(#metal)')+circle(480,360,57,'url(#planet)')+circle(480,360,44,p[0])+glow(480,360,90);
  }else{
    s+=circle(710,180,90,'url(#planet)')+ridge(r,440,130,p[3])+ridge(r,690,120,'url(#ground)');
    for(let i=0;i<24;i++){const x=r()*960,y=460+r()*260,h=45+r()*210;s+=path('M'+x+' '+y+'Q'+f(x-75)+' '+f(y-h*.6)+' '+f(x-12)+' '+f(y-h)+' Q'+f(x+60)+' '+f(y-h*.45)+' '+f(x+8)+' '+y+'Z','url(#ground)')+ellipse(x-12,y-h,25+r()*25,10+r()*12,'url(#portal)')+glow(x-12,y-h,30);}
    s+=path('M420 720L465 340 492 340 550 720Z','url(#metal)')+ellipse(480,350,68,25,'url(#ice)');
  }return s;
}
function coral(r,x,y,h,p){
  let s='';for(let i=0;i<6;i++){const dx=(r()-.5)*h,dy=-h*(.3+r()*.7);s+=path('M'+f(x)+' '+f(y)+' Q'+f(x+dx*.2)+' '+f(y+dy*.6)+' '+f(x+dx)+' '+f(y+dy),'none','stroke="'+p[4]+'" stroke-width="'+(3+i%3)+'" opacity=".7" stroke-linecap="round"')+circle(x+dx,y+dy,3,p[2]);}return s;
}
function depths(r,p,v){
  let s=repeat(8,i=>path('M'+(i*155-80)+' 0L'+(i*120+140)+' 0 '+(i*95+250)+' 720 '+(i*70-50)+' 720Z',p[4],'opacity=".035"'))+texture(r,300,0,650,p[4],.35)+ridge(r,610,100,p[3])+ridge(r,720,70,'url(#ground)');
  if(v===0){
    s+=group(path('M170 485Q480 520 740 460L650 590H290Z','url(#rock)')+path('M275 520L310 345 530 345 585 520Z','url(#metal)')+rect(405,230,14,285,p[3])+path('M419 240L605 400 419 400Z','url(#ice)','opacity=".65"')+repeat(10,i=>circle(335+i*34,555,10,p[0])),'transform="rotate(-12 480 490)"');
    s+=glow(515,475,105);
  }else if(v===1){
    for(let i=0;i<8;i++){const x=100+r()*760,y=90+r()*360,h=30+r()*65;s+=glow(x,y,h*2)+path('M'+f(x-h)+' '+y+'Q'+x+' '+f(y-h*2)+' '+f(x+h)+' '+y+'Q'+x+' '+f(y+h*.35)+' '+f(x-h)+' '+y+'Z','url(#portal)')+repeat(8,j=>path('M'+f(x-h*.7+j*h*.2)+' '+y+'q'+f(h*.6)+' '+f(h*.6)+' 0 '+f(h*1.8),'none','stroke="'+p[4]+'" opacity=".65" stroke-width="2"'));}
  }else if(v===2){
    s+=ellipse(480,530,250,90,p[3])+path('M240 620V390Q480 150 720 390V620H660V420Q480 230 300 420V620Z','url(#metal)');
    s+=repeat(6,i=>tower(r,260+i*75,620,60,130+(i%3)*36,p,2))+ellipse(480,450,70,120,'url(#portal)')+glow(480,450,150);
  }else{
    s+=path('M90 315Q330 150 620 270Q700 300 815 210L785 300 850 365Q720 345 620 410 400 520 155 400Q90 365 90 315Z','url(#ice)')+path('M160 372Q350 430 560 370L465 470Q260 445 160 372Z','url(#rock)')+circle(190,330,5,p[0])+path('M430 405Q430 525 350 535L370 420Z','url(#rock)');
    s+=repeat(35,()=>{const x=r()*W,y=100+r()*340;return path('M'+f(x)+' '+f(y)+'q25 -17 50 0l14 -9v18l-14 -9q-25 17 -50 0Z',p[4],'opacity=".45"')});
  }
  s+=repeat(48,()=>coral(r,r()*W,650+r()*70,25+r()*105,p));
  return s;
}
function legend(r,p,v){
  let s=glow(480,160,260)+(v===3?circle(480,160,54,'url(#sun)'):'')+ridge(r,400,150,p[3],'opacity=".5"')+ridge(r,690,130,'url(#rock)');
  if(v===0){
    s+=path('M150 635V300L480 90 810 300V635H740V330L480 170 220 330V635Z','url(#metal)');
    s+=path('M300 350Q360 210 470 320Q575 390 670 260L640 355 700 390 605 400Q560 490 465 425L400 560 370 450Q285 450 300 350Z','url(#ground)')+path('M375 345L255 230 310 410 430 380Z','url(#metal)')+path('M530 365L690 190 645 400Z','url(#metal)')+glow(628,362,34)+circle(628,362,7,p[2]);
  }else if(v===1){
    s+=rect(100,120,760,530,'url(#rock)','rx="20"');
    for(let i=0;i<5;i++){const x=135+i*145;s+=rect(x,200,125,380,p[0],'rx="5"');for(let j=0;j<7;j++){const y=215+j*52;s+=repeat(10,k=>rect(x+5+k*11,y,6+r()*5,18+r()*24,k%3?p[3]:p[2],'rx="1"'))+line(x,y+43,x+125,y+43,p[4],3,.6);}}
    s+=circle(480,340,122,'url(#metal)')+circle(480,340,101,p[0])+repeat(12,i=>{const a=i*Math.PI/6;return line(480+Math.cos(a)*83,340+Math.sin(a)*83,480+Math.cos(a)*96,340+Math.sin(a)*96,p[2],4)});
    s+=line(480,340,540,292,p[4],7)+line(480,340,455,275,p[2],5)+circle(480,340,12,p[2])+glow(480,340,170);
  }else if(v===2){
    s+=repeat(9,i=>{const x=100+i*86,y=600-i%3*55,h=120+r()*300;return path('M'+x+' '+y+'L'+f(x+35)+' '+f(y-h)+' '+f(x+76)+' '+y+'Z','url(#ice)')+line(x+35,y-h,x+42,y,p[4],3,.7)});
    s+=path('M350 630V370L480 150 610 370V630Z','url(#metal)')+path('M425 630V400Q480 260 535 400V630Z','url(#portal)')+glow(480,435,160);
  }else{
    s+=path('M110 660L480 365 850 660Z','url(#rock)')+repeat(9,i=>line(480-28*i,390+28*i,480+28*i,390+28*i,p[4],3,.4));
    for(let i=0;i<3;i++){const y=310+i*86,w=220-i*55;s+=rect(480-w*.72,y,22,280-i*48,'url(#metal)')+rect(480+w*.72,y,22,280-i*48,'url(#metal)')+path('M'+f(480-w)+' '+y+'Q480 '+f(y+35)+' '+f(480+w)+' '+y+'L'+f(480+w-22)+' '+f(y+30)+'Q480 '+f(y+56)+' '+f(480-w+22)+' '+f(y+30)+'Z','url(#sun)');}
    s+=repeat(55,()=>{const x=r()*W,y=r()*620;return ellipse(x,y,3+r()*4,1+r()*2,p[2],'transform="rotate(32 '+f(x)+' '+f(y)+')" opacity=".65"')});
  }
  return s;
}
// Distinct material and story details across the frame provide visual puzzle cues.
function details(r,p,i){
  const light=p[4],warm=p[2],dark=p[0];
  const stroke=(d,c=light,w=1,o=.45)=>path(d,'none','stroke="'+c+'" stroke-width="'+w+'" opacity="'+o+'" stroke-linecap="round" stroke-linejoin="round"');
  const jewel=(x,y,h,w)=>path('M'+f(x)+' '+f(y-h)+'L'+f(x-w)+' '+f(y-h*.38)+' '+f(x-w*.5)+' '+y+' '+f(x+w*.6)+' '+y+' '+f(x+w)+' '+f(y-h*.38)+'Z','url(#ice)')+stroke('M'+f(x)+' '+f(y-h)+'L'+f(x-w*.1)+' '+f(y-h*.3)+' '+f(x+w*.6)+' '+y,light,1.8,.8);
  const lantern=(x,y,k)=>glow(x,y,25*k)+rect(x-9*k,y-14*k,18*k,28*k,'url(#sun)','rx="'+f(5*k)+'"')+line(x-11*k,y-14*k,x+11*k,y-14*k,dark,2)+line(x-11*k,y+14*k,x+11*k,y+14*k,dark,2);
  if(i===0)return repeat(35,()=>{const x=r()*W,y=610+r()*105,h=8+r()*30;return line(x,y,x,y-h,light,1.5,.7)+glow(x,y-h,h*2)+ellipse(x,y-h,h*.7,h*.28,'url(#sun)')})+repeat(15,()=>{const x=r()*W,y=690+r()*30,h=20+r()*75;return coral(r,x,y,h,p)});
  if(i===1)return repeat(30,()=>{const x=r()*W,y=590+r()*130,h=12+r()*60;return jewel(x,y,h,h*.22)})+repeat(22,()=>{const x=r()*W,y=r()*125;return stroke('M'+f(x)+' '+f(y)+'l-12 30 25 24 -9 36',light,1,.4)});
  if(i===2)return repeat(25,()=>{const x=120+r()*640,y=350+r()*220;return stroke('M'+f(x)+' '+f(y)+'l'+f(12+r()*45)+' -8 19 5',light,.8,.42)})+repeat(60,()=>{const x=400+r()*190,y=585+r()*125;return ellipse(x,y,8+r()*24,1+r()*4,light,'opacity=".24"')})+repeat(5,j=>stroke('M'+(130+j*42)+' '+(140+j*9)+'q12 -10 24 0q12 -10 24 0',light,1.3,.65));
  if(i===3)return repeat(36,()=>{const x=180+r()*630,y=400+r()*280;return stroke('M'+f(x)+' '+f(y)+'l14 7 -8 13 27 9',r()>.55?warm:light,1+r()*1.7,.3)})+repeat(18,()=>{const x=r()*W,y=660+r()*60;return jewel(x,y,8+r()*25,5+r()*11)});
  if(i===4)return repeat(11,j=>{const x=44+j*87,y=580-145*Math.sin(j/11*Math.PI);return stroke('M'+x+' '+(y+18)+'q43 60 86 0',light,2,.52)})+repeat(18,j=>{const x=35+j*51;return line(x,650,x+28,653,warm,2,.5)});
  if(i===5)return repeat(9,j=>{const x=j*116,y=600-x*.28;return path('M'+x+' '+f(y)+'l12 0 15 '+f(720-y)+' -30 0Z','url(#rock)')})+repeat(7,j=>{const x=50+j*130,y=200+(j%3)*49;return stroke('M'+x+' '+y+'l35 -9 -12 12 -23 -3',light,2,.75)+glow(x+20,y,15)});
  if(i===6)return repeat(5,j=>{const x=75+j*200,y=180+(j%3)*40;return path('M'+x+' '+y+'l35 -12 44 14 -35 40Z','url(#rock)')+path('M'+x+' '+y+'l35 -12 44 14 -35 12Z','url(#metal)')+jewel(x+39,y+6,44,12)})+repeat(5,j=>ellipse(290+j*90,560+j%2*14,75,12,light,'opacity=".13"'));
  if(i===7)return repeat(9,j=>{const x=315+j*41,y=490;return stroke('M'+x+' '+y+'l18 -25 18 25 -18 25Z',light,1.5,.8)+lantern(x+18,y+52,.7)})+repeat(8,j=>stroke('M'+(240+j*65)+' 720L480 630',warm,1,.4));
  if(i===8)return repeat(22,()=>{const x=r()*W,y=605+r()*100;return ellipse(x,y,3+r()*16,2+r()*6,p[1])})+repeat(5,j=>stroke('M'+(95+j*132)+' '+(90+j%2*60)+'l45 -20',light,1.2,.65));
  if(i===9)return repeat(9,j=>{const x=275+j*49,y=360+Math.abs(j-4)*12;return stroke('M'+x+' '+y+'l8 -13 8 13 -8 9Z',warm,2,.65)})+repeat(12,()=>{const x=r()*W,y=630+r()*85;return path('M'+f(x)+' '+f(y)+'l24 -9 12 10 -36 2Z',p[1])});
  if(i===10)return repeat(8,j=>{const a=j*Math.PI/4,x=480+Math.cos(a)*240,y=360+Math.sin(a)*145;return group(rect(x-32,y+30,64,28,p[3],'rx="2"')+repeat(5,k=>line(x-28+k*13,y+32,x-28+k*13,y+56,light,.8,.7))+line(x-30,y+44,x+30,y+44,light,1,.65))})+ellipse(480,360,382,210,'none','stroke="'+light+'" stroke-width="1" stroke-dasharray="12 9" opacity=".3"');
  if(i===11)return repeat(22,()=>{const x=r()*W,y=630+r()*90,h=15+r()*65;return stroke('M'+f(x)+' '+f(y)+'q-35 -25 -5 '+f(-h),light,2,.6)+glow(x-5,y-h,15)+ellipse(x-5,y-h,8,4,warm)})+repeat(9,j=>stroke('M'+(50+j*108)+' 450q40 -40 80 0',light,1,.3));
  if(i===12)return group(repeat(9,j=>stroke('M'+(305+j*38)+' 514v54',light,1.5,.5))+repeat(5,j=>line(310+j*45,365,320+j*45,500,light,1,.5)),'transform="rotate(-12 480 490)"')+repeat(22,()=>{const x=r()*W,y=r()*520;return circle(x,y,2+r()*5,'none','stroke="'+light+'" opacity=".28"')});
  if(i===13)return repeat(18,()=>{const x=r()*W,y=r()*550,h=5+r()*12;return glow(x,y,h*3)+circle(x,y,h*.35,light)})+repeat(22,()=>{const x=r()*W,y=560+r()*155;return coral(r,x,y,15+r()*40,p)});
  if(i===14)return repeat(7,j=>{const x=285+j*63;return stroke('M'+x+' 600V450q20 -30 40 0v150',light,2,.6)+lantern(x+20,460,.8)})+repeat(5,j=>ellipse(480,640+j*14,110+j*27,6,'none','stroke="'+warm+'" opacity=".3"'));
  if(i===15)return repeat(26,()=>{const x=230+r()*340,y=310+r()*65;return circle(x,y,.8+r()*1.8,dark,'opacity=".3"')})+repeat(4,j=>stroke('M160 '+(375+j*10)+'Q300 '+(395+j*10)+' 430 '+(385+j*10),light,1.4,.4))+repeat(18,()=>circle(r()*W,r()*280,1+r()*3,'none','stroke="'+light+'" opacity=".3"'));
  if(i===16)return repeat(13,j=>{const x=255+j*34,y=260+Math.abs(j-6)*8;return stroke('M'+x+' '+y+'l12 11 12 -11 -12 -10Z',warm,1.7,.6)})+repeat(14,()=>{const x=310+r()*300,y=355+r()*75;return stroke('M'+f(x)+' '+f(y)+'q6 8 12 0',light,1,.42)})+lantern(220,430,1.6)+lantern(740,430,1.6);
  if(i===17)return repeat(24,j=>{const a=j*Math.PI/12;return line(480+Math.cos(a)*105,340+Math.sin(a)*105,480+Math.cos(a)*124,340+Math.sin(a)*124,warm,2,.75)})+repeat(7,j=>{const x=180+j*99;return circle(x,600,18,'none','stroke="'+warm+'" stroke-width="3" opacity=".55"')+circle(x,600,5,light)});
  if(i===18)return repeat(32,()=>{const x=r()*W,y=625+r()*95,h=15+r()*85;return jewel(x,y,h,h*.19)})+repeat(8,j=>stroke('M480 '+(205+j*26)+'l25 16 -25 16 -25 -16Z',light,1,.62));
  return repeat(14,j=>{const x=150+j*50,y=300+(j%4)*17;return glow(x,y,12)+ellipse(x,y,6,2,warm,'transform="rotate(-28 '+x+' '+y+')"')})+repeat(10,j=>lantern(390-j*15,450+j*27,.48+j*.05))+repeat(10,j=>lantern(570+j*15,450+j*27,.48+j*.05));
}
const painters=[terrain,city,space,depths,legend];
export function illustration(index){
  const family=Math.floor(index/4),v=index%4,p=palettes[family][v],r=rng(11381+index*7919);
  const defs='<defs>'+
  '<linearGradient id="sky" x2="0" y2="1"><stop stop-color="'+p[0]+'"/><stop offset=".58" stop-color="'+p[1]+'"/><stop offset="1" stop-color="'+p[3]+'"/></linearGradient>'+
  '<radialGradient id="halo"><stop stop-color="'+p[2]+'" stop-opacity=".58"/><stop offset=".5" stop-color="'+p[2]+'" stop-opacity=".14"/><stop offset="1" stop-color="'+p[2]+'" stop-opacity="0"/></radialGradient>'+
  '<radialGradient id="sun" cx=".28" cy=".2" r=".9"><stop stop-color="#fff5dd"/><stop offset=".45" stop-color="'+p[2]+'"/><stop offset="1" stop-color="'+p[1]+'"/></radialGradient>'+
  '<linearGradient id="ground" x2=".8" y2="1"><stop stop-color="'+p[1]+'"/><stop offset=".5" stop-color="'+p[3]+'"/><stop offset="1" stop-color="'+p[0]+'"/></linearGradient>'+
  '<linearGradient id="water" x2=".25" y2="1"><stop stop-color="'+p[4]+'" stop-opacity=".85"/><stop offset=".4" stop-color="'+p[1]+'"/><stop offset="1" stop-color="'+p[0]+'"/></linearGradient>'+
  '<linearGradient id="rock" x2=".95" y2=".8"><stop stop-color="'+p[1]+'"/><stop offset=".45" stop-color="'+p[3]+'"/><stop offset="1" stop-color="'+p[0]+'"/></linearGradient>'+
  '<linearGradient id="metal" x2="1" y2=".8"><stop stop-color="'+p[4]+'"/><stop offset=".23" stop-color="'+p[1]+'"/><stop offset=".52" stop-color="'+p[2]+'"/><stop offset=".62" stop-color="'+p[3]+'"/><stop offset="1" stop-color="'+p[0]+'"/></linearGradient>'+
  '<linearGradient id="ice" x2=".8" y2="1"><stop stop-color="#f6feff"/><stop offset=".3" stop-color="'+p[4]+'"/><stop offset=".72" stop-color="'+p[1]+'"/><stop offset="1" stop-color="'+p[3]+'"/></linearGradient>'+
  '<radialGradient id="portal"><stop stop-color="#fff"/><stop offset=".35" stop-color="'+p[4]+'"/><stop offset=".8" stop-color="'+p[1]+'"/><stop offset="1" stop-color="'+p[2]+'"/></radialGradient>'+
  '<radialGradient id="planet" cx=".3" cy=".25" r=".8"><stop stop-color="'+p[2]+'"/><stop offset=".42" stop-color="'+p[1]+'"/><stop offset=".85" stop-color="'+p[3]+'"/><stop offset="1" stop-color="'+p[0]+'"/></radialGradient>'+
  '<radialGradient id="vignette" cx=".5" cy=".48" r=".72"><stop offset=".44" stop-color="#050617" stop-opacity="0"/><stop offset="1" stop-color="#050617" stop-opacity=".65"/></radialGradient></defs>';
  return '<svg xmlns="http://www.w3.org/2000/svg" width="960" height="720" viewBox="0 0 960 720">'+defs+rect(0,0,W,H,'url(#sky)')+texture(r,240,0,380,p[4],.45)+painters[family](r,p,v)+details(r,p,index)+texture(r,500,0,H,p[4],.14)+rect(0,0,W,H,'url(#vignette)')+'</svg>';
}
export async function buildArt(root, sceneIndexes){
  await mkdir(root,{recursive:true});
  for(const i of sceneIndexes)await writeFile(root+'/'+String(i+1).padStart(2,'0')+'.svg',illustration(i));
}
