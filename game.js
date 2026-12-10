// Tęczowe Miasteczko – gra 3D dla małych dzieci (Three.js). Ten plik jest pobierany jako aktualizacja z menu.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { Capacitor, registerPlugin } from '@capacitor/core';

export const VERSION = '0.9.6';
const UPDATE_URL = 'https://ruminsky.github.io/miasteczko/';
const NativeTTS = Capacitor.isNativePlatform() ? registerPlugin('TextToSpeech') : null;   // WebView nie ma speechSynthesis

// ================= WYGLĄD STRONY (HTML + CSS) =================
document.getElementById('boot')?.remove();
document.head.insertAdjacentHTML('beforeend', `<style>
  html,body{margin:0;height:100%;overflow:hidden;background:#cfe6ff;touch-action:none;overscroll-behavior:none;user-select:none;-webkit-user-select:none;-webkit-tap-highlight-color:transparent;-webkit-touch-callout:none;font-family:system-ui,Roboto,sans-serif}
  canvas{display:block} #gl{position:fixed;inset:0}
  #touch{position:fixed;inset:0}
  .hud{position:fixed;pointer-events:none}
  .coin{display:inline-block;width:min(38px,6.6vh);height:min(38px,6.6vh);border-radius:50%;background:radial-gradient(circle at 35% 35%,#fff3bf 0 14%,#ffd43b 15% 58%,#f59f00 59%);box-shadow:inset 0 0 0 4px #f08c00;flex:none}
  #coins{top:12px;left:12px;display:flex;align-items:center;gap:8px;background:rgba(255,255,255,.72);border-radius:40px;padding:4px 16px 4px 6px;box-shadow:0 3px 0 rgba(0,0,0,.1);font-size:min(30px,5.4vh);opacity:.88;transform-origin:left center;font-weight:900;color:#e8590c}
  #gems{top:calc(20px + min(46px,8vh));left:12px;display:flex;align-items:center;gap:6px;background:rgba(255,255,255,.72);border-radius:40px;padding:3px 14px 3px 8px;box-shadow:0 3px 0 rgba(0,0,0,.1);font-size:min(23px,4.2vh);opacity:.88;transform-origin:left center;font-weight:900;color:#1971c2}
  .bump{animation:bump .3s}
  #coins small{font-size:.5em;opacity:.55;margin-left:2px}
  #coins.full{background:#fff0f0;color:#e03131;animation:pulse 1s infinite}
  #coins.need{animation:shake .45s;background:#ffc9c9}
  #coins.got,#gems.got,#lvl.got,#dumpBtn.got{animation:gotGlow 1.5s ease-out;opacity:1}   /* właśnie zebrane: rośnie i świeci, żeby było widać, co się podniosło */
  @keyframes gotGlow{0%{transform:scale(1)}15%{transform:scale(1.45);box-shadow:0 0 0 5px #ffd43b,0 0 22px 8px rgba(255,212,59,.85)}65%{transform:scale(1.3);box-shadow:0 0 0 4px #ffd43b,0 0 16px 6px rgba(255,212,59,.6)}100%{transform:scale(1)}}
  #lvl{top:calc(28px + min(46px,8vh) + min(34px,6.2vh));left:12px;background:rgba(255,255,255,.72);border-radius:30px;padding:2px 11px;font-size:min(20px,3.8vh);opacity:.88;transform-origin:left center;font-weight:900;color:#f08c00;box-shadow:0 4px 0 rgba(0,0,0,.12)}
  .card .price.lv{color:#868e96;font-size:min(20px,3.4vh)}
  .card .bonus{position:absolute;top:6px;left:8px;font-size:min(16px,3vh);font-weight:900;color:#2f9e44}
  @keyframes bump{50%{transform:scale(1.25)}}
  #quest{top:14px;left:50%;transform:translateX(-50%);display:none;gap:6px;align-items:center;background:rgba(255,255,255,.92);border-radius:30px;padding:6px 16px;font-size:min(34px,6vh);box-shadow:0 4px 0 rgba(0,0,0,.12)}
  #quest span.off{opacity:.25;filter:grayscale(1)}
  #race{top:14px;left:50%;transform:translateX(-50%);display:none;gap:10px;align-items:center;background:rgba(255,255,255,.92);border-radius:30px;padding:6px 20px;font-size:min(36px,6.4vh);box-shadow:0 4px 0 rgba(0,0,0,.12)}
  #race .pl{font-size:1.5em}
  #quest.all{animation:pulse 1s infinite}
  #jump{right:4vh;bottom:4vh;width:min(112px,20vh);height:min(112px,20vh);border-radius:50%;background:radial-gradient(circle at 40% 35%,#fff59d,#ffb300);box-shadow:0 9px 0 #e08e00,0 12px 22px rgba(0,0,0,.25);display:flex;align-items:center;justify-content:center;font-size:min(56px,10vh);transition:transform .08s}
  #jump.on{transform:translateY(7px) scale(.95)}
  #jump svg{width:70%;height:70%;animation:hop 2.6s infinite}
  @keyframes hop{0%,70%,100%{transform:translateY(0)}79%{transform:translateY(-15%)}88%{transform:translateY(0)}93%{transform:translateY(-5%)}}
  #horn{right:calc(6vh + min(112px,20vh));bottom:calc(2vh + min(112px,20vh));width:min(62px,10vh);height:min(62px,10vh);border-radius:50%;background:radial-gradient(circle at 40% 35%,#fff0f6,#f783ac);box-shadow:0 6px 0 #d6336c,0 8px 16px rgba(0,0,0,.2);display:none;align-items:center;justify-content:center;font-size:min(42px,6.6vh);pointer-events:auto;cursor:pointer;transition:transform .08s}
  #horn.on{transform:translateY(5px) scale(.93)}
  .tab .badge{position:absolute;right:-7px;bottom:-5px;font-style:normal;font-size:.5em;background:#fff;border-radius:50%;width:1.55em;height:1.55em;display:flex;align-items:center;justify-content:center;box-shadow:0 1px 3px rgba(0,0,0,.25)}
  #modes{position:fixed;right:calc(6vh + min(112px,20vh));bottom:calc(4vh + (min(112px,20vh) - min(62px,10vh)) / 2);display:flex;gap:1.6vh}
  .mode{width:min(62px,10vh);height:min(62px,10vh);border-radius:50%;background:rgba(255,255,255,.88);font-size:min(34px,5.8vh);display:flex;align-items:center;justify-content:center;box-shadow:0 5px 0 rgba(0,0,0,.15);cursor:pointer}
  #jump,#horn,#modes{opacity:.8} #menuBtn,#music{opacity:.85}   /* mniejsze i lekko przezroczyste, żeby nie zasłaniały świata */
  .mode.on{background:#ffdeeb;box-shadow:0 0 0 5px #f06595,0 5px 0 rgba(0,0,0,.15)}
  #stick{width:170px;height:170px;margin:-85px 0 0 -85px;border-radius:50%;background:rgba(255,255,255,.35);border:5px solid rgba(255,255,255,.85);display:none}
  #knob{position:absolute;left:50%;top:50%;width:84px;height:84px;margin:-42px 0 0 -42px;border-radius:50%;background:#fff;box-shadow:0 4px 10px rgba(0,0,0,.25)}
  #stick.fast{border-color:#ffd43b;box-shadow:0 0 0 5px #ff8fc8,0 0 0 10px #74c0fc,0 0 0 15px rgba(255,212,59,.6)}   /* bez animacji cienia – przerysowanie co klatkę szarpało na tablecie */
  #stick,#knob{will-change:transform}
  @keyframes fastPulse{to{box-shadow:0 0 0 6px #b197fc,0 0 0 12px #69db7c,0 0 28px 16px rgba(255,143,200,.6)}}
  #map{top:calc(min(66px,11vh) + 26px);right:14px;width:min(130px,21vh);height:min(130px,21vh);border-radius:14px;box-shadow:0 3px 0 rgba(0,0,0,.12);border:2px solid rgba(255,255,255,.85);opacity:.72}
  body:not(.lefty) #jump{right:auto;left:4vh} body:not(.lefty) #horn,body:not(.lefty) #modes{right:auto;left:calc(6vh + min(112px,20vh))} body:not(.lefty) #dpad{left:auto;right:3vh}
  .btn{position:fixed;display:flex;align-items:center;justify-content:center;border-radius:50%;cursor:pointer}
  #music{top:14px;right:14px;width:min(66px,11vh);height:min(66px,11vh);background:rgba(255,255,255,.9);font-size:min(34px,6vh);box-shadow:0 4px 0 rgba(0,0,0,.12)}
  #music.off{opacity:.4}
  #menuBtn{top:14px;right:calc(min(66px,11vh) + 24px);width:min(54px,9vh);height:min(54px,9vh);background:rgba(255,255,255,.75);font-size:min(28px,4.8vh);box-shadow:0 3px 0 rgba(0,0,0,.1)}
  #menuBtn.new::after{content:'';position:absolute;top:-2px;right:-2px;width:16px;height:16px;border-radius:50%;background:#fa5252;box-shadow:0 0 0 2px #fff}
  #close{top:14px;right:calc(min(66px,11vh) + 26px);width:min(132px,23vh);height:min(132px,23vh);background:radial-gradient(circle at 40% 35%,#8ce99a,#2fb344);box-shadow:0 9px 0 #2b8a3e,0 12px 22px rgba(0,0,0,.25);display:none;animation:exitPulse 1.6s infinite}
  #close svg{width:70%;height:70%;overflow:visible}
  #close svg .ar{animation:exitNudge 1.6s infinite}
  #close .badge{position:absolute;left:-8px;bottom:-8px;width:46%;height:46%;border-radius:50%;background:#fff;display:flex;align-items:center;justify-content:center;font-size:min(34px,6vh);box-shadow:0 3px 6px rgba(0,0,0,.22)}
  #close:active{transform:translateY(6px) scale(.95)}
  @keyframes exitPulse{0%,100%{transform:scale(1)}50%{transform:scale(1.07)}}
  @keyframes exitNudge{0%,100%{transform:translateX(0)}50%{transform:translateX(8px)}}
  #shop{position:fixed;left:0;right:0;bottom:0;padding:22px 8px 8px;display:none;background:linear-gradient(rgba(255,255,255,0),rgba(255,255,255,.94) 18%)}
  #shop.boutique{background:linear-gradient(rgba(229,219,255,0),rgba(229,219,255,.95) 18%)} #shop.boutique .tab.on{box-shadow:0 0 0 5px #9775fa,0 4px 0 rgba(0,0,0,.12)}
  #tabs{display:flex;gap:min(10px,1.8vh);justify-content:center;margin-bottom:4px}
  .tab{position:relative;width:min(60px,9.6vh);height:min(60px,9.6vh);border-radius:50%;background:#fff;box-shadow:0 4px 0 rgba(0,0,0,.12);display:flex;align-items:center;justify-content:center;font-size:min(32px,5.4vh);cursor:pointer}
  .tab.on{background:#ffdeeb;box-shadow:0 0 0 4px #f06595}
  .tab.can::after{content:'';position:absolute;top:-2px;right:-2px;width:14px;height:14px;border-radius:50%;background:#fcc419;box-shadow:0 0 0 2px #fff;animation:pulse 1s infinite}
  #cards{display:flex;gap:10px;justify-content:safe center;overflow-x:auto;touch-action:pan-x;padding:9px 8px;scrollbar-width:none}
  .card{flex:none;position:relative;width:min(104px,17vh);height:min(124px,20vh);border-radius:min(26px,4vh);background:#fff;box-shadow:0 6px 0 rgba(0,0,0,.15);display:flex;flex-direction:column;align-items:center;justify-content:center;cursor:pointer}
  .silw{width:74%;height:56%;filter:drop-shadow(0 0 1px rgba(0,0,0,.6)) drop-shadow(0 2px 0 rgba(0,0,0,.12))}
  .sil{width:100%;height:100%;background-size:min(28px,4.5vh)}
  .emo{width:60%;aspect-ratio:1;border-radius:50%;display:flex;align-items:center;justify-content:center;font-size:min(44px,7vh);line-height:1}
  .card .price{display:flex;align-items:center;gap:4px;font-size:min(24px,4vh);font-weight:900;color:#e8590c;margin-top:4px}
  .card .price.g{color:#1971c2}
  .card .price .coin{width:min(22px,3.8vh);height:min(22px,3.8vh);box-shadow:inset 0 0 0 3px #f08c00}
  .card.locked .silw,.card.locked .emo,.card.locked .pimg{filter:grayscale(1);opacity:.45}
  .pimg{width:82%;max-height:58%;object-fit:contain}
  .card.on{box-shadow:0 0 0 6px #fcc419,0 6px 0 rgba(0,0,0,.15)}
  .card.try{box-shadow:0 0 0 6px #74c0fc,0 6px 0 rgba(0,0,0,.15)} .card.try .price{animation:pulse .9s infinite}
  .card .bar{position:absolute;left:14px;right:14px;bottom:7px;height:7px;border-radius:4px;background:#e9ecef;overflow:hidden}
  .card .bar i{display:block;height:100%;background:#fcc419}
  .card .ok{position:absolute;top:-7px;right:-7px;width:min(38px,6vh);height:min(38px,6vh);border-radius:50%;background:#51cf66;color:#fff;font-size:min(22px,3.6vh);font-weight:900;display:flex;align-items:center;justify-content:center}
  .card.shake{animation:shake .4s}
  @keyframes shake{25%{transform:translateX(-10px)}75%{transform:translateX(10px)}}
  body.inshop #jump,body.inshop #horn,body.inshop #stick,body.inshop #map,body.inshop #modes,body.inshop #menuBtn,body.inshop #quest,body.inshop #dpad{display:none!important}
  #dpad{left:3vh;bottom:3vh;width:min(250px,46vh);height:min(250px,46vh);display:none;pointer-events:auto;touch-action:none}
  body.ctl-arrows #dpad{display:block} body.ctl-arrows #stick{display:none!important}
  #dpad .ar{position:absolute;width:37%;height:37%;border-radius:24%;background:rgba(255,255,255,.22);border:3px solid rgba(255,255,255,.5);box-sizing:border-box;display:flex;align-items:center;justify-content:center;transition:background .08s,transform .08s}
  #dpad .ar svg{width:58%;height:58%;fill:rgba(255,255,255,.8);filter:drop-shadow(0 2px 2px rgba(0,0,0,.25))}
  #dpad .ar.on{background:rgba(255,143,200,.55);border-color:rgba(255,255,255,.85);transform:scale(1.06)}
  #dpad .dot{position:absolute;width:15%;height:15%;margin:-7.5% 0 0 -7.5%;border-radius:50%;background:rgba(255,255,255,.75);box-shadow:0 0 0 3px rgba(255,143,200,.7);display:none;pointer-events:none}
  #dpad .u{left:31.5%;top:0} #dpad .d{left:31.5%;bottom:0} #dpad .l{left:0;top:31.5%} #dpad .r{right:0;top:31.5%}
  #menu button.x{width:42px;height:42px;margin:0;padding:0;border-radius:50%;background:radial-gradient(circle at 35% 30%,#fff,#f1f3f5);color:#862e9c;font-size:22px;display:flex;align-items:center;justify-content:center;box-shadow:0 3px 0 rgba(90,20,90,.35),inset 0 -2px 3px rgba(0,0,0,.08);text-shadow:none}
  #quiz,#choice{position:fixed;left:0;right:0;bottom:0;padding:14px 8px 24px;display:none;text-align:center;background:linear-gradient(rgba(255,255,255,0),rgba(255,255,255,.95) 25%)}
  #quiz .qq,#choice .qq{font-size:min(54px,9vh);margin-bottom:8px;animation:pulse 1.2s infinite}
  #quiz .opts,#choice .opts{display:flex;gap:min(30px,4vw);justify-content:center;align-items:center}
  .qopt{width:min(150px,26vh);height:min(150px,26vh);border-radius:50%;background:#fff;box-shadow:0 7px 0 rgba(0,0,0,.15);display:flex;flex-direction:column;align-items:center;justify-content:center;cursor:pointer;transition:transform .1s}
  .qopt b{font-size:min(74px,12.5vh);line-height:1;color:#f06595}
  .qopt i{font-style:normal;font-size:min(15px,2.6vh);color:#f59f00;width:66%;line-height:1.05;word-break:break-all}
  .qopt.ok{background:#d3f9d8;box-shadow:0 0 0 7px #51cf66}
  .qopt.no{opacity:.4;transform:scale(.92)}
  .qopt.hint{animation:pulse .8s infinite;box-shadow:0 0 0 7px #fcc419}
  .card.cbig{width:min(180px,31vh);height:min(170px,30vh);border-radius:48% 52% 46% 54% / 55% 50% 50% 45%;box-shadow:0 0 0 6px #fff,-42px 26px 0 -14px #fff,44px 22px 0 -16px #fff,-20px -38px 0 -18px #fff,26px -36px 0 -20px #fff,0 10px 24px rgba(240,101,149,.35);animation:floaty 2.4s ease-in-out infinite;margin:0 30px}
  .card.cbig:nth-child(2){animation-delay:-1.2s}
  @keyframes floaty{50%{transform:translateY(-10px)}}
  #quest.counting span{animation:bump .5s both}
  #dumpBtn{top:calc(38px + min(46px,8vh) + min(34px,6.2vh) + min(28px,5vh));left:12px;width:min(54px,9.4vh);height:min(54px,9.4vh);background:rgba(255,255,255,.75);font-size:min(30px,5.2vh);opacity:.9;transform-origin:left center;box-shadow:0 4px 0 rgba(0,0,0,.12)}
  #dumpBtn span{position:absolute;right:-6px;bottom:-6px;min-width:1.6em;height:1.6em;padding:0 3px;box-sizing:border-box;border-radius:1em;background:#f06595;color:#fff;font-size:min(16px,2.8vh);font-weight:900;display:flex;align-items:center;justify-content:center;box-shadow:0 0 0 2px #fff}
  #gift{position:fixed;inset:0;display:none;align-items:center;justify-content:center;flex-direction:column;background:radial-gradient(circle,rgba(255,240,248,.92),rgba(214,234,255,.92))}
  #gift .gbox{width:min(300px,54vh);height:min(345px,62vh);animation:pulse 1.1s infinite;cursor:pointer}
  #gift .gbox svg{width:100%;height:100%;overflow:visible}
  #gift .gbox.shake{animation:gshake .45s}
  #gift .gbox g{transition:transform .65s cubic-bezier(.3,1.3,.5,1),opacity .6s;transform-box:fill-box;transform-origin:center}
  #gift .gbox .crack{opacity:0} #gift .gbox.c1 .k1,#gift .gbox.c2 .k2{opacity:1}
  #gift .gbox.c2 .lid{transform:translateY(-8px) rotate(-4deg)}
  #gift .gbox.boom .lid{transform:translate(30px,-190px) rotate(-35deg);opacity:0}
  #gift .gbox.boom .halfL,#gift .gbox.boom .k1{transform:translate(-200px,40px) rotate(-40deg);opacity:0}
  #gift .gbox.boom .halfR,#gift .gbox.boom .k2{transform:translate(200px,40px) rotate(40deg);opacity:0}
  #gift .gbox.boom .mark,#gift .gbox.boom .shadow{opacity:0}
  #gift .gbox .flash{opacity:0;transform:scale(.2)} #gift .gbox.boom .flash{animation:gflash .6s ease-out}
  @keyframes gflash{0%{opacity:0;transform:scale(.2)}30%{opacity:1}100%{opacity:0;transform:scale(9)}}
  @keyframes gshake{20%{transform:scale(var(--s,1)) rotate(-12deg)}40%{transform:scale(var(--s,1)) rotate(12deg)}60%{transform:scale(var(--s,1)) rotate(-8deg)}80%{transform:scale(var(--s,1)) rotate(8deg)}}
  #gift .rays{position:absolute;width:min(560px,100vh);height:min(560px,100vh);border-radius:50%;background:repeating-conic-gradient(rgba(255,212,59,.45) 0 10deg,rgba(255,255,255,0) 10deg 20deg);animation:spin 8s linear infinite}
  @keyframes spin{to{transform:rotate(360deg)}}
  #gift .gdump{position:relative;width:min(300px,52vh);height:min(300px,52vh);animation:popin .6s cubic-bezier(.2,1.6,.4,1)}
  @keyframes popin{from{transform:scale(.1) rotate(-30deg)}}
  #gift .gcat{position:relative;font-size:min(48px,8vh);margin-top:-1vh}
  #gift .gcat .new{margin-left:8px;animation:pulse .8s infinite;display:inline-block}
  #gift .gok{position:relative;margin-top:2vh;width:min(110px,19vh);height:min(110px,19vh);border-radius:50%;background:#51cf66;box-shadow:0 8px 0 #2f9e44;color:#fff;font-size:min(64px,11vh);font-weight:900;display:flex;align-items:center;justify-content:center;cursor:pointer;animation:pulse 1.2s infinite}
  #coll{position:fixed;inset:0;display:none;background:linear-gradient(#fff0f6,#e7f5ff);overflow:hidden}
  #coll .chead{height:min(96px,17vh);display:flex;align-items:center;gap:10px;padding:0 18px;font-size:min(44px,7.5vh);color:#f06595}
  #coll .chead small{font-size:.55em;opacity:.6} #coll .cico{font-size:1.2em}
  #coll .cexit{margin-left:auto;width:min(96px,16vh);height:min(96px,16vh);border-radius:50%;background:radial-gradient(circle at 40% 35%,#8ce99a,#2fb344);box-shadow:0 7px 0 #2b8a3e;display:flex;align-items:center;justify-content:center;cursor:pointer}
  #coll .cexit svg{width:62%;height:62%}
  #coll .crows{position:absolute;top:min(100px,18vh);left:0;right:0;bottom:0;overflow-y:auto;touch-action:pan-y;padding:4px 14px 30px}
  #coll .crow{display:flex;align-items:center;gap:min(12px,2vw);margin:6px 0;padding:6px 10px;background:rgba(255,255,255,.7);border-radius:24px}
  #coll .ccat{width:min(58px,10vh);font-size:min(40px,7vh);text-align:center;flex:none}
  #coll .ctile{position:relative;width:min(96px,16.5vh);height:min(96px,16.5vh);border-radius:22px;background:#fff;box-shadow:0 4px 0 rgba(0,0,0,.1);display:flex;align-items:center;justify-content:center;cursor:pointer}
  #coll .ctile img{width:92%;height:92%} #coll .ctile.off{background:#f1f3f5}
  #coll .ctile i{position:absolute;right:-4px;top:-4px;font-style:normal;background:#fcc419;color:#fff;font-weight:900;border-radius:1em;padding:0 6px;font-size:min(16px,2.8vh)}
  #coll .ctile.bump{animation:bump .35s}
  body.inshop #dumpBtn{display:none!important}
  /* menu rodzica (v0.9.5): karty w dwóch kolumnach, przyciski-„cukierki” z cieniem i połyskiem */
  #menu{position:fixed;inset:0;display:none;align-items:center;justify-content:center;background:radial-gradient(ellipse at 50% 40%,rgba(120,80,160,.35),rgba(30,20,60,.6))}
  #menu .box{position:relative;width:min(820px,95vw);max-height:94vh;overflow:auto;box-sizing:border-box;padding:0 18px 16px;border-radius:28px;background:linear-gradient(170deg,#fff 0%,#fff6fb 60%,#f6f0ff 100%);box-shadow:0 18px 50px rgba(40,10,60,.45),inset 0 0 0 3px rgba(255,255,255,.9),0 0 0 4px #ffc9e3;font-size:16px;color:#343a40;user-select:text;-webkit-user-select:text}
  #menu .mhead{position:sticky;top:0;z-index:2;display:flex;align-items:center;justify-content:space-between;margin:0 -18px 12px;padding:12px 18px;background:linear-gradient(100deg,#ff8fc8,#c084fc 55%,#74c0fc);border-radius:28px 28px 18px 18px;box-shadow:0 4px 12px rgba(160,60,160,.25)}
  #menu h2{margin:0;font-size:22px;color:#fff;font-weight:900;letter-spacing:.3px;text-shadow:0 2px 0 rgba(120,30,110,.35);display:flex;align-items:center;gap:10px}
  #menu .mico{display:inline-flex;align-items:center;justify-content:center;width:38px;height:38px;border-radius:50%;background:radial-gradient(circle at 35% 30%,#fff,#ffe3f1 60%,#fcc2d7);box-shadow:0 3px 0 rgba(120,30,110,.3),inset 0 -2px 4px rgba(200,80,140,.25);font-size:21px}
  #menu .mgrid{columns:2;column-gap:12px}
  @media (max-width:640px){#menu .mgrid{columns:1}}
  #menu .mcard{break-inside:avoid;-webkit-column-break-inside:avoid;display:inline-block;width:100%;box-sizing:border-box;margin:0 0 12px}
  #menu .mcard{background:linear-gradient(#ffffff,#fdf7ff);border-radius:20px;padding:10px 14px 12px;box-shadow:0 4px 0 #ecd8f5,0 8px 18px rgba(120,60,160,.12),inset 0 1px 0 #fff;border:1px solid #f1e3f8}
  #menu h3{margin:2px 0 6px;font-size:16px;font-weight:900;color:#862e9c;display:flex;align-items:center;gap:8px}
  #menu h3 i{font-style:normal;display:inline-flex;align-items:center;justify-content:center;width:30px;height:30px;border-radius:10px;background:linear-gradient(#fff0f6,#f3d9fa);box-shadow:0 2px 0 #e5c7f0;font-size:17px}
  #menu button{display:block;width:100%;margin:8px 0;padding:12px;border:0;border-radius:16px;background:linear-gradient(#ffa8d4,#f06595 55%,#e64980);color:#fff;font-size:17px;font-weight:800;text-shadow:0 1px 0 rgba(0,0,0,.18);box-shadow:0 5px 0 #a61e4d,0 7px 12px rgba(166,30,77,.25),inset 0 2px 0 rgba(255,255,255,.5);cursor:pointer;transition:transform .08s}
  #menu button.sec{background:linear-gradient(#ffffff,#f1f3f5);color:#343a40;text-shadow:none;box-shadow:0 4px 0 #ced4da,0 6px 10px rgba(0,0,0,.06),inset 0 2px 0 #fff}
  #menu .seg{display:flex;gap:8px} #menu .seg button{margin:4px 0}
  #menu .seg button.on{background:linear-gradient(#ffa8d4,#f06595 60%,#e64980);color:#fff;text-shadow:0 1px 0 rgba(0,0,0,.15);box-shadow:0 4px 0 #a61e4d,inset 0 2px 0 rgba(255,255,255,.45)}
  #menu button:active{transform:translateY(3px);box-shadow:0 1px 0 rgba(0,0,0,.2)}
  #menu button.danger{background:linear-gradient(#fff5f5,#ffe3e3);color:#c92a2a;text-shadow:none;box-shadow:0 4px 0 #ffa8a8,inset 0 2px 0 #fff}
  #menu button.go{background:linear-gradient(#8ce99a,#40c057 60%,#2f9e44);box-shadow:0 5px 0 #237032,0 7px 12px rgba(35,112,50,.3),inset 0 2px 0 rgba(255,255,255,.5)}
  #menu .mfoot{display:grid;grid-template-columns:1fr 2fr;gap:12px;margin-top:0}
  #menu label{display:block;margin:8px 0 4px;font-weight:700;font-size:14px;color:#5f3dc4}
  #menu input,#menu select{width:100%;box-sizing:border-box;padding:11px 12px;font-size:16px;border:2px solid #eadcf5;border-radius:14px;background:#fff;box-shadow:inset 0 2px 4px rgba(120,60,160,.08)}
  #menu input:focus,#menu select:focus{outline:none;border-color:#da77f2}
  #menu .msg{margin:4px 0;color:#1971c2;font-size:14px} #menu .msg:empty{display:none}
  #menu .msg.hint{color:#868e96;font-size:13px;line-height:1.35}
  #menu .msg a{color:#f06595;font-weight:700}
  #menu .ver{margin-top:4px;color:#868e96;font-size:13px}
  #menu h4{margin:12px 0 2px;padding-top:10px;border-top:2px dashed #f1e3f8;font-size:14px;font-weight:900;color:#862e9c}
  #menu textarea{width:100%;box-sizing:border-box;margin:6px 0 0;padding:8px 10px;font:12px/1.35 ui-monospace,monospace;word-break:break-all;border:2px solid #b2f2bb;border-radius:12px;background:#f4fff6;color:#2b8a3e;resize:none}
  #menu input#xferIn{margin-top:6px}
  /* ekran startowy (v0.9.5): tytuł z wypukłymi, oświetlonymi literami i przycisk-cukierek ze światłem i cieniem (SVG), tęcza i chmurki */
  #start{position:fixed;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;overflow:hidden;background:radial-gradient(ellipse at 50% 38%,rgba(255,255,255,.28),rgba(255,255,255,0) 60%),linear-gradient(rgba(120,180,255,.62),rgba(255,200,240,.78))}
  #start .stRain{position:absolute;left:50%;bottom:-9vh;width:min(1150px,160vh);transform:translateX(-50%);opacity:.8;pointer-events:none}
  #start .stLogo{position:relative;width:min(780px,90vw,120vh);margin-top:-6vh;overflow:visible;animation:stFloat 4.5s ease-in-out infinite;will-change:transform}
  #start .stFont{font-family:'sans-serif-black','Arial Black','Roboto',system-ui,sans-serif;font-weight:900;letter-spacing:2px}
  #play{position:relative;width:min(200px,34vh);height:min(215px,36.5vh);margin-top:-1vh;cursor:pointer;animation:stBob 1.7s ease-in-out infinite;will-change:transform;-webkit-tap-highlight-color:transparent}
  #play svg{width:100%;height:100%;overflow:visible}
  #play:active{animation:none;transform:translateY(9px) scale(.95)}
  #start .stSpark i{position:absolute;font-style:normal;color:#fff;font-size:min(34px,5.5vh);text-shadow:0 0 10px #fff,0 0 20px #ffd43b;animation:stTw 2.4s ease-in-out infinite;pointer-events:none}
  @keyframes stBob{0%,100%{transform:translateY(0) scale(1)}50%{transform:translateY(-9px) scale(1.04)}}
  @keyframes stFloat{0%,100%{transform:translateY(0) rotate(-1.2deg)}50%{transform:translateY(-7px) rotate(1.2deg)}}
  @keyframes stTw{0%,100%{opacity:.2;transform:scale(.7)}50%{opacity:1;transform:scale(1.15)}}
  @keyframes pulse{50%{transform:scale(1.08)}}
  #fps{left:16px;bottom:12px;font:14px monospace;color:#333;background:rgba(255,255,255,.7);padding:2px 6px;border-radius:4px;display:none}
</style>`);
const EXIT_SVG = '<svg viewBox="0 0 100 100" fill="none" stroke="#fff" stroke-linecap="round" stroke-linejoin="round"><path d="M46 17 H25 a7 7 0 0 0 -7 7 V76 a7 7 0 0 0 7 7 H46" stroke-width="9"/><g class="ar"><path d="M38 50 H78" stroke-width="12"/><path d="M62 31 L81 50 L62 69" stroke-width="12"/></g></svg>';   // wyjście: strzałka „na zewnątrz” z drzwi
const JUMP_SVG = '<svg viewBox="0 0 100 100" fill="none" stroke-linecap="round" stroke-linejoin="round"><path d="M27 17 L50 41 L73 17 M50 41 V60 M50 60 L36 70 L43 83 M50 60 L64 70 L57 83" stroke="#e67700" stroke-width="16"/><path d="M27 17 L50 41 L73 17 M50 41 V60 M50 60 L36 70 L43 83 M50 60 L64 70 L57 83" stroke="#fff" stroke-width="8"/><circle cx="50" cy="20" r="11" fill="#fff" stroke="#e67700" stroke-width="3.5"/><path d="M30 94 H70" stroke="#fff" stroke-width="5" opacity=".85"/></svg>';
document.body.insertAdjacentHTML('afterbegin', `
<div id="touch"></div>
<div id="coins" class="hud"><span class="coin"></span><span id="coinN">0</span></div>
<div id="gems" class="hud"><span>💎</span><span id="gemN">0</span></div>
<div id="lvl" class="hud">⭐<span id="lvlN">1</span></div>
<div id="dumpBtn" class="btn">🥟<span id="dumpN">0</span></div>
<div id="quest" class="hud"></div>
<div id="race" class="hud"></div>
<div id="jump" class="hud">${JUMP_SVG}</div>
<div id="horn" class="hud">📯</div>
<div id="modes"></div>
<div id="stick" class="hud"><div id="knob"></div></div>
<div id="dpad" class="hud">${['u', 'r', 'd', 'l'].map((d, i) => `<div class="ar ${d}"><svg viewBox="0 0 10 10" style="transform:rotate(${i * 90}deg)"><path d="M5 1.2 9 8.2H1z"/></svg></div>`).join('')}</div>
<canvas id="map" class="hud" width="320" height="320"></canvas>
<div id="fps" class="hud"></div>
<div id="music" class="btn">🎵</div>
<div id="menuBtn" class="btn">⚙️</div>
<div id="shop"><div id="tabs"></div><div id="cards"></div></div>
<div id="quiz"></div>
<div id="choice"></div>
<div id="gift"></div>
<div id="coll"></div>
<div id="close" class="btn">${EXIT_SVG}<span class="badge">🛴</span></div>
<div id="menu"><div class="box">
  <div class="mhead"><h2><span class="mico">⚙️</span>Menu rodzica</h2><button id="menuX" class="x" aria-label="Zamknij">✕</button></div>
  <div class="mgrid">
  <section class="mcard"><h3><i>🎮</i>Gra</h3>
    <button id="updBtn">🔄 Aktualizuj grę</button>
    <div class="msg" id="updMsg"></div>
    <div class="ver">Wersja gry <span id="verLbl"></span></div>
    <h4>📲 Przenieś na inne urządzenie</h4>
    <button id="xferMake" class="sec">📤 Pokaż kod postępów</button>
    <textarea id="xferOut" readonly rows="3" hidden aria-label="Kod postępów"></textarea>
    <div class="msg" id="xferMsg"></div>
    <input id="xferIn" placeholder="wklej kod postępów z innego urządzenia" autocomplete="off" aria-label="Kod postępów z innego urządzenia">
    <button id="xferLoad" class="sec">📥 Wczytaj postępy</button>
    <div class="msg" id="xferMsg2"></div>
  </section>
  <section class="mcard"><h3><i>🕹️</i>Sterowanie</h3>
    <div class="seg"><button id="ctlStick" class="sec">🕹️ Gałka</button><button id="ctlArrows" class="sec">⬆️ Strzałki</button></div>
    <div class="seg"><button id="handR" class="sec">👉 Po prawej</button><button id="handL" class="sec">👈 Po lewej</button></div>
    <div class="msg" id="ctlMsg"></div>
  </section>
  <section class="mcard"><h3><i>👨‍👩‍👧</i>Rodzina</h3>
    <label for="nameIn">Imię dziecka</label><input id="nameIn" placeholder="np. Hania" autocomplete="off">
    <label for="vocIn">Jak postacie mają wołać</label><input id="vocIn" placeholder="np. Haniu" autocomplete="off">
    <button id="nameSave" class="sec">💾 Zapisz imię</button>
    <div class="msg" id="nameMsg"></div>
    <label for="famIn">Kod rodziny</label><input id="famIn" placeholder="wklej kod rodziny" autocomplete="off">
    <button id="famBtn" class="sec">📋 Wczytaj kod rodziny</button>
    <div class="msg" id="famMsg"></div>
  </section>
  <section class="mcard"><h3><i>🔊</i>Głos postaci</h3>
    <select id="voiceSel" aria-label="Głos postaci"><option value="">Domyślny</option></select>
    <div class="seg"><button id="voiceLow" class="sec">🙂 Zwykły ton</button><button id="voiceHigh" class="sec">🧚 Bajkowy ton</button></div>
    <button id="ttsBtn" class="sec">🔈 Sprawdź głos</button>
    <div class="msg" id="ttsMsg"></div>
    <div class="msg hint" id="voiceMsg">Najbardziej ludzkie są głosy Google: w tablecie Ustawienia → Zarządzanie ogólne → Zamiana tekstu na mowę → Usługi mowy Google (i pobierz polski). Potem wybierz tu głos z listy.</div>
  </section>
  </div>
  <div class="mfoot"><button id="resetBtn" class="danger">🗑️ Zacznij od nowa</button><button id="menuClose" class="go">▶ Wróć do gry</button></div>
</div></div>
<div id="start">
  <div class="stSky"></div>
  <svg class="stRain" viewBox="0 0 1000 520" preserveAspectRatio="xMidYMid meet" aria-hidden="true">
    <defs><filter id="stGlow" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="6"/></filter>
      <radialGradient id="stCloud" cx=".4" cy=".35" r=".7"><stop offset="0" stop-color="#ffffff"/><stop offset=".7" stop-color="#f3f0ff"/><stop offset="1" stop-color="#dcd6ff"/></radialGradient></defs>
    <g fill="none" stroke-linecap="round" opacity=".9" filter="url(#stGlow)">
      <path d="M120 470 A380 380 0 0 1 880 470" stroke="#ff8787" stroke-width="26"/><path d="M146 470 A354 354 0 0 1 854 470" stroke="#ffc078" stroke-width="26"/>
      <path d="M172 470 A328 328 0 0 1 828 470" stroke="#ffe066" stroke-width="26"/><path d="M198 470 A302 302 0 0 1 802 470" stroke="#8ce99a" stroke-width="26"/>
      <path d="M224 470 A276 276 0 0 1 776 470" stroke="#74c0fc" stroke-width="26"/><path d="M250 470 A250 250 0 0 1 750 470" stroke="#b197fc" stroke-width="26"/>
    </g>
    <g fill="url(#stCloud)"><g transform="translate(60 380)"><circle cx="60" cy="60" r="55"/><circle cx="125" cy="45" r="65"/><circle cx="195" cy="70" r="48"/><rect x="40" y="70" width="175" height="50" rx="25"/></g>
      <g transform="translate(700 390)"><circle cx="60" cy="60" r="50"/><circle cx="120" cy="40" r="62"/><circle cx="185" cy="65" r="46"/><rect x="35" y="65" width="170" height="50" rx="25"/></g></g>
  </svg>
  <svg class="stLogo" viewBox="0 0 1000 400" aria-label="tytuł gry">
    <defs>
      <linearGradient id="stF1" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff0f6"/><stop offset=".42" stop-color="#ff8fc8"/><stop offset="1" stop-color="#d6336c"/></linearGradient>
      <linearGradient id="stF2" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff9db"/><stop offset=".45" stop-color="#ffd43b"/><stop offset="1" stop-color="#f76707"/></linearGradient>
      <filter id="stLit" x="-5%" y="-10%" width="110%" height="130%">
        <feGaussianBlur in="SourceAlpha" stdDeviation="4" result="b"/>
        <feSpecularLighting in="b" surfaceScale="6" specularConstant="1.05" specularExponent="22" lighting-color="#ffffff" result="s"><feDistantLight azimuth="225" elevation="48"/></feSpecularLighting>
        <feComposite in="s" in2="SourceAlpha" operator="in" result="s2"/>
        <feComposite in="SourceGraphic" in2="s2" operator="arithmetic" k1="0" k2="1" k3=".8" k4="0"/>
      </filter>
      <filter id="stDrop" x="-10%" y="-10%" width="120%" height="140%"><feDropShadow dx="0" dy="14" stdDeviation="10" flood-color="#5f3dc4" flood-opacity=".35"/></filter>
      <text id="stT1" x="500" y="170" text-anchor="middle" font-size="168">Tęczowe</text>
      <text id="stT2" x="500" y="345" text-anchor="middle" font-size="150">Miasteczko</text>
    </defs>
    <g class="stFont" filter="url(#stDrop)">
      <g fill="#a61e4d"><use href="#stT1" y="13"/><use href="#stT1" y="10"/><use href="#stT1" y="7"/><use href="#stT1" y="4"/></g>
      <use href="#stT1" fill="url(#stF1)" stroke="#ffffff" stroke-width="12" paint-order="stroke" stroke-linejoin="round" filter="url(#stLit)"/>
      <g fill="#c2410c"><use href="#stT2" y="13"/><use href="#stT2" y="10"/><use href="#stT2" y="7"/><use href="#stT2" y="4"/></g>
      <use href="#stT2" fill="url(#stF2)" stroke="#ffffff" stroke-width="12" paint-order="stroke" stroke-linejoin="round" filter="url(#stLit)"/>
    </g>
  </svg>
  <div id="play" role="button" aria-label="Graj">
    <svg viewBox="0 0 220 236">
      <defs>
        <radialGradient id="pbTop" cx=".34" cy=".28" r=".8"><stop offset="0" stop-color="#d3f9d8"/><stop offset=".35" stop-color="#69db7c"/><stop offset=".8" stop-color="#2f9e44"/><stop offset="1" stop-color="#2b8a3e"/></radialGradient>
        <linearGradient id="pbSide" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2b8a3e"/><stop offset="1" stop-color="#145a24"/></linearGradient>
        <linearGradient id="pbTri" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffffff"/><stop offset=".6" stop-color="#f1fff4"/><stop offset="1" stop-color="#c3fae8"/></linearGradient>
        <radialGradient id="pbGloss" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#fff" stop-opacity=".85"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient>
        <filter id="pbLit" x="-15%" y="-15%" width="130%" height="130%">
          <feGaussianBlur in="SourceAlpha" stdDeviation="7" result="b"/>
          <feSpecularLighting in="b" surfaceScale="7" specularConstant=".9" specularExponent="28" lighting-color="#ffffff" result="s"><feDistantLight azimuth="225" elevation="45"/></feSpecularLighting>
          <feComposite in="s" in2="SourceAlpha" operator="in" result="s2"/>
          <feComposite in="SourceGraphic" in2="s2" operator="arithmetic" k1="0" k2="1" k3=".7" k4="0"/>
        </filter>
        <filter id="pbTriSh" x="-30%" y="-30%" width="160%" height="160%"><feDropShadow dx="3" dy="5" stdDeviation="3" flood-color="#0b3d17" flood-opacity=".45"/></filter>
        <filter id="pbGroove"><feGaussianBlur stdDeviation="1.2"/></filter>
      </defs>
      <ellipse cx="110" cy="222" rx="80" ry="11" fill="#2b2140" opacity=".22"/>
      <circle cx="110" cy="122" r="96" fill="url(#pbSide)"/>
      <circle cx="110" cy="108" r="96" fill="url(#pbTop)" filter="url(#pbLit)"/>
      <circle cx="110" cy="108" r="76" fill="none" stroke="#1f6e32" stroke-width="7" opacity=".55" filter="url(#pbGroove)"/>
      <circle cx="111.5" cy="110.5" r="76" fill="none" stroke="#c3fae8" stroke-width="2.5" opacity=".7"/>
      <path d="M94 70 Q88 66 88 74 L88 142 Q88 150 94 146 L150 113 Q157 108 150 103 Z" fill="#1f6e32" opacity=".55" transform="translate(4 6)"/>
      <path d="M94 70 Q88 66 88 74 L88 142 Q88 150 94 146 L150 113 Q157 108 150 103 Z" fill="url(#pbTri)" filter="url(#pbTriSh)"/>
      <ellipse cx="78" cy="58" rx="42" ry="20" fill="url(#pbGloss)" transform="rotate(-28 78 58)"/>
    </svg>
  </div>
  <div class="stSpark" aria-hidden="true"><i style="left:12%;top:18%;animation-delay:0s">✦</i><i style="left:84%;top:14%;animation-delay:0.6s">✦</i><i style="left:22%;top:64%;animation-delay:1.1s">✦</i><i style="left:78%;top:58%;animation-delay:0.3s">✦</i><i style="left:8%;top:40%;animation-delay:1.6s">✦</i><i style="left:92%;top:36%;animation-delay:0.9s">✦</i><i style="left:35%;top:10%;animation-delay:1.3s">✦</i><i style="left:65%;top:8%;animation-delay:0.4s">✦</i></div>
</div>`);

// ================= USTAWIENIA =================
// Imiona (dziecka, rodziny i piesków) NIE są zapisane w plikach gry – rodzic wpisuje je w menu albo wkleja „kod rodziny”.
// Zostają tylko na urządzeniu (localStorage 'miasteczko-name').
// Prywatne APK rodziny ma w paczce plik family.json (imię, wołacz, rodzina, klucz do modeli) – wtedy nic nie trzeba wpisywać.
// Publiczna strona i publiczne APK go nie mają. Uzupełniamy tylko brakujące pola, więc zmiany z menu rodzica zostają.
try {
  const r = await fetch('./family.json', { cache: 'no-store' });
  if (r.ok) { const f = await r.json(), cur = JSON.parse(localStorage.getItem('miasteczko-name') || 'null') || {};
    localStorage.setItem('miasteczko-name', JSON.stringify({ name: cur.name || f.name, voc: cur.voc || f.voc, key: f.key || cur.key, fam: { ...(f.fam || {}), ...(cur.fam || {}) }, brands: { ...(f.brands || {}), ...(cur.brands || {}) }, title: cur.title || f.title })); }
} catch {}
const NAME = (() => { try { return JSON.parse(localStorage.getItem('miasteczko-name') || 'null') || {}; } catch { return {}; } })();
if (NAME.title) { const [a, ...b] = String(NAME.title).split(' '); const t1 = document.getElementById('stT1'), t2 = document.getElementById('stT2'); if (t1) t1.textContent = a; if (t2) t2.textContent = b.join(' '); document.title = NAME.title; }   // tytuł tylko z prywatnej konfiguracji
const FAM = { piekarz: 'Pan Piekarz', kwiaciarka: 'Pani Kwiaciarka', mechanik: 'Pan Mechanik', ratowniczka: 'Pani Ratowniczka', lodziarz: 'Pan Lodziarz', ogrodniczka: 'Pani Ogrodniczka', babcia1: 'Babcia', dziadek1: 'Dziadek', babcia2: 'Babcia', dziadek2: 'Dziadek', ciocia1: 'Ciocia', wujek1: 'Wujek', ciocia2: 'Ciocia', wujek2: 'Wujek',
  kol1: 'Koleżanka', kol2: 'Koleżanka', kol3: 'Koleżanka', pies1: 'Piesek', pies2: 'Sunia', ...(NAME.fam || {}) };
const CONFIG = {
  childName: NAME.name || '', childVoc: NAME.voc || NAME.name || '',
  kid: { skin: 0xffd9c4, hair: 0xa47551, eyes: 0x5a3a22, style: 'ponytail', shoes: 0xff6b9a },
  musicVolume: 0.05,
};
const nm = (pre = ', ') => CONFIG.childVoc ? pre + CONFIG.childVoc : '';
const callName = () => CONFIG.childVoc || 'Kochanie';

// ================= GARDEROBA I POJAZDY =================
// slot: dress (zastępuje bluzkę i dół) | top | bottom | head | jewel | bag | toy | car. gem: true = cena w diamencikach.
// lvl = od którego poziomu rzecz da się kupić; gem: true = cena w diamencikach
const I = (id, slot, name, price, color, extra = {}) => ({ id, slot, name, price, color, lvl: 1, ...extra });
const ITEMS = [
  I('d1', 'dress', 'Różowa sukienka', 5, 0xff8fc8, { len: 'short' }),
  I('d2', 'dress', 'Sukienka księżniczki', 10, 0xff6fb5, { len: 'long', pattern: 'sparkle' }),
  I('d3', 'dress', 'Fioletowa sukienka w kropki', 8, 0xb197fc, { len: 'short', pattern: 'dots' }),
  I('d9', 'dress', 'Sukienka baletnicy', 12, 0xffc9de, { len: 'short', pattern: 'sparkle' }),
  I('d4', 'dress', 'Żółta sukienka', 12, 0xffe066, { len: 'long' }),
  I('d5', 'dress', 'Miętowa sukienka w kwiatki', 10, 0x8ce99a, { len: 'short', pattern: 'flowers' }),
  I('d11', 'dress', 'Czerwona sukienka w kropki', 10, 0xff6b6b, { len: 'short', pattern: 'dots' }),
  I('d6', 'dress', 'Niebieska sukienka ze śnieżynkami', 15, 0x74c0fc, { len: 'long', pattern: 'snow', lvl: 2 }),
  I('d12', 'dress', 'Sukienka wróżki', 14, 0xd0bfff, { len: 'long', pattern: 'stars', lvl: 2 }),
  I('d7', 'dress', 'Tęczowa sukienka', 20, 0xffffff, { len: 'short', pattern: 'rainbow', lvl: 2 }),
  I('d8', 'dress', 'Czerwona sukienka w serduszka', 18, 0xff6b6b, { len: 'long', pattern: 'hearts', accent: '#ffffff', lvl: 2 }),
  I('d13', 'dress', 'Długa tęczowa sukienka', 2, 0xffffff, { len: 'long', pattern: 'rainbow', gem: true, lvl: 3 }),
  I('d10', 'dress', 'Złota sukienka', 3, 0xffd43b, { len: 'long', pattern: 'sparkle', gem: true, lvl: 4 }),
  I('t1', 'top', 'Bluzka w kwiatki', 0, 0xf1f3f5, { sleeve: 'short', pattern: 'flowers' }),
  I('t2', 'top', 'Różowa bluzka', 4, 0xffa8d9, { sleeve: 'long' }),
  I('t3', 'top', 'Miętowa koszulka', 4, 0x96f2d7, { sleeve: 'short' }),
  I('t8', 'top', 'Szara bluza', 5, 0xe9e4dc, { sleeve: 'long', pattern: 'heather' }),
  I('t4', 'top', 'Bluzka w paski', 6, 0xffffff, { sleeve: 'long', pattern: 'stripes' }),
  I('t5', 'top', 'Żółta koszulka w serduszka', 6, 0xffe066, { sleeve: 'short', pattern: 'hearts' }),
  I('t7', 'top', 'Bluzka w gwiazdki', 6, 0xffa8d9, { sleeve: 'long', pattern: 'stars', lvl: 2 }),
  I('t6', 'top', 'Fioletowa błyszcząca bluzka', 8, 0xb197fc, { sleeve: 'long', pattern: 'sparkle', lvl: 2 }),
  I('t9', 'top', 'Tęczowa koszulka', 8, 0xffffff, { sleeve: 'short', pattern: 'rainbow', lvl: 3 }),
  I('b1', 'bottom', 'Fioletowe spodenki', 0, 0xd0bfff, { len: 'short' }),
  I('b2', 'bottom', 'Dżinsy', 5, 0x4a7bd0, { len: 'long' }),
  I('b6', 'bottom', 'Krótkie dżinsy', 5, 0x6c9bd2, { len: 'short' }),
  I('b3', 'bottom', 'Szare dresy', 4, 0xadb5bd, { len: 'long' }),
  I('b4', 'bottom', 'Różowe dresy', 5, 0xffa8d9, { len: 'long' }),
  I('b7', 'bottom', 'Różowa spódniczka', 5, 0xff8fc8, { len: 'skirt' }),
  I('b8', 'bottom', 'Spódniczka w kropki', 6, 0xb197fc, { len: 'skirt', pattern: 'dots', lvl: 2 }),
  I('b5', 'bottom', 'Legginsy w kropki', 6, 0xf783ac, { len: 'long', pattern: 'dots', lvl: 2 }),
  I('b9', 'bottom', 'Tęczowe legginsy', 8, 0xffffff, { len: 'long', pattern: 'rainbow', lvl: 3 }),
  I('h1', 'head', 'Opaska z kokardą', 4, 0xff6b9a, { kind: 'bow', icon: '🎀' }),
  I('h2', 'head', 'Diadem', 6, 0xffd43b, { kind: 'tiara', icon: '👸' }),
  I('h3', 'head', 'Różowa czapka z daszkiem', 6, 0xff8fc8, { kind: 'cap', icon: '🧢', filter: 'hue-rotate(110deg) saturate(1.3)' }),
  I('h9', 'head', 'Wianek z kwiatków', 7, 0xff8fc8, { kind: 'flowers', icon: '🌸' }),
  I('h5', 'head', 'Kocie uszy', 8, 0xffc9de, { kind: 'cat', icon: '🐱' }),
  I('h4', 'head', 'Kapelusz', 8, 0xfff3bf, { kind: 'sunhat', icon: '👒', lvl: 2 }),
  I('h6', 'head', 'Róg jednorożca', 12, 0xfff3bf, { kind: 'unicorn', icon: '🦄', lvl: 2 }),
  I('h8', 'head', 'Kapelusz czarodziejki', 10, 0x9775fa, { kind: 'witch', icon: '🧙‍♀️', lvl: 3 }),
  I('h7', 'head', 'Korona', 15, 0xffd43b, { kind: 'crown', icon: '👑', lvl: 3 }),
  I('j4', 'jewel', 'Bransoletki', 4, 0xff6b9a, { kind: 'bracelets', icon: '💍' }),
  I('j1', 'jewel', 'Kolczyki', 5, 0xffd43b, { kind: 'earrings', icon: '💎' }),
  I('j2', 'jewel', 'Wisiorek z serduszkiem', 6, 0xff6b9a, { kind: 'heart', icon: '💖' }),
  I('j5', 'jewel', 'Okulary serduszka', 7, 0xf03e7d, { kind: 'glasses', icon: '🕶️', lvl: 2 }),
  I('j3', 'jewel', 'Korale', 8, 0xffffff, { kind: 'pearls', icon: '📿', lvl: 2 }),
  I('g1', 'bag', 'Różowa torebka', 6, 0xff8fc8, { kind: 'bag', icon: '👜', filter: 'hue-rotate(-45deg) saturate(1.8) brightness(1.2)' }),
  I('g2', 'bag', 'Fioletowa torebka', 6, 0xb197fc, { kind: 'bag', icon: '👜', filter: 'hue-rotate(-110deg) saturate(1.5) brightness(1.2)' }),
  I('g4', 'bag', 'Plecaczek', 8, 0x96f2d7, { kind: 'backpack', icon: '🎒' }),
  I('g3', 'bag', 'Torebka serduszko', 10, 0xff6b6b, { kind: 'heartbag', icon: '💝', lvl: 2 }),
  I('g5', 'bag', 'Skrzydełka wróżki', 2, 0xd0bfff, { kind: 'wings', icon: '🧚', gem: true, lvl: 3 }),
  I('m1', 'toy', 'Brązowy miś', 8, 0xc08552, { kind: 'bear', icon: '🧸' }),
  I('m2', 'toy', 'Różowy miś', 10, 0xffa8d9, { kind: 'bear', icon: '🧸', filter: 'hue-rotate(-50deg) saturate(1.6) brightness(1.25)' }),
  I('m3', 'toy', 'Biały miś', 10, 0xf8f9fa, { kind: 'bear', icon: '🧸', filter: 'grayscale(1) brightness(1.55)' }),
  I('m4', 'toy', 'Lalka', 9, 0xffd43b, { kind: 'doll', icon: '🪆', lvl: 2 }),
  I('m6', 'toy', 'Pluszowy kotek', 9, 0xffa94d, { kind: 'catplush', icon: '🐈', lvl: 2 }),
  I('m5', 'toy', 'Pluszowy jednorożec', 1, 0xffffff, { kind: 'uniplush', icon: '🦄', gem: true, lvl: 3 }),
  // ---- BUTIK (drugi sklep, v0.9.3): zupełnie inne rzeczy (shop: 'b') ----
  ...[
    I('pr1', 'dress', 'Czerwona sukienka księżniczki', 15, 0xe03131, { len: 'short', model: 'kid2', keep: true, need3d: true }),
    I('pr2', 'dress', 'Różowa sukienka księżniczki', 15, 0xff8fc8, { len: 'short', model: 'kid2', need3d: true }),
    I('pr3', 'dress', 'Lawendowa sukienka księżniczki', 15, 0xc5b3ff, { len: 'short', model: 'kid2', need3d: true }),
    I('pr4', 'dress', 'Miętowa sukienka księżniczki', 15, 0x8ce99a, { len: 'short', model: 'kid2', need3d: true }),
    I('pr5', 'dress', 'Błękitna sukienka księżniczki', 15, 0x8fd3ff, { len: 'short', model: 'kid2', need3d: true }),
    I('pr6', 'dress', 'Złota sukienka księżniczki', 4, 0xffd43b, { len: 'short', model: 'kid2', need3d: true, gem: true, lvl: 2 }),
    I('n1', 'dress', 'Lawendowa sukienka z falbanką', 7, 0xe5dbff, { len: 'short', pattern: 'sparkle' }),
    I('n2', 'dress', 'Cytrynowa sukienka', 6, 0xfff3bf, { len: 'short' }),
    I('n3', 'dress', 'Arbuzowa sukienka', 8, 0xff8787, { len: 'short', pattern: 'dots' }),
    I('n4', 'dress', 'Sukienka syrenki', 14, 0x63e6be, { len: 'long', pattern: 'sparkle' }),
    I('n5', 'dress', 'Brzoskwiniowa sukienka', 9, 0xffc078, { len: 'long' }),
    I('n6', 'dress', 'Błękitna sukienka w gwiazdki', 10, 0xa5d8ff, { len: 'short', pattern: 'stars' }),
    I('n7', 'dress', 'Miętowa sukienka w paski', 9, 0x96f2d7, { len: 'short', pattern: 'stripes' }),
    I('n8', 'dress', 'Truskawkowa sukienka', 10, 0xff6b9a, { len: 'short', pattern: 'dots' }),
    I('n9', 'dress', 'Różowa sukienka w serduszka', 12, 0xffc9de, { len: 'long', pattern: 'hearts', accent: '#ff6b9a' }),
    I('n10', 'dress', 'Granatowa sukienka ze śnieżynkami', 15, 0x4263eb, { len: 'long', pattern: 'snow', lvl: 2 }),
    I('n11', 'dress', 'Koralowa suknia balowa', 16, 0xff8787, { len: 'long', pattern: 'sparkle', lvl: 2 }),
    I('n12', 'dress', 'Srebrna suknia gwiazdka', 3, 0xdee2e6, { len: 'long', pattern: 'stars', gem: true, lvl: 3 }),
    I('n20', 'top', 'Lawendowa bluzka', 4, 0xd0bfff, { sleeve: 'long' }),
    I('n21', 'top', 'Koszulka w kropki', 5, 0xffd8a8, { sleeve: 'short', pattern: 'dots' }),
    I('n22', 'top', 'Cytrynowa koszulka', 4, 0xffec99, { sleeve: 'short' }),
    I('n23', 'top', 'Różowa bluza', 6, 0xff8fa3, { sleeve: 'long', pattern: 'heather' }),
    I('n24', 'top', 'Koszulka marynarska', 6, 0x74c0fc, { sleeve: 'short', pattern: 'stripes' }),
    I('n25', 'top', 'Fioletowa bluzka w kwiatki', 7, 0xe5dbff, { sleeve: 'long', pattern: 'flowers', lvl: 2 }),
    I('n26', 'top', 'Złota błyszcząca bluzka', 9, 0xffd43b, { sleeve: 'long', pattern: 'sparkle', lvl: 2 }),
    I('n27', 'top', 'Miętowa koszulka w serduszka', 6, 0x96f2d7, { sleeve: 'short', pattern: 'hearts' }),
    I('n30', 'bottom', 'Białe spodenki', 3, 0xf8f9fa, { len: 'short' }),
    I('n31', 'bottom', 'Lawendowe legginsy', 5, 0xd0bfff, { len: 'long' }),
    I('n32', 'bottom', 'Spódniczka tutu', 7, 0xffc9de, { len: 'skirt', pattern: 'sparkle' }),
    I('n33', 'bottom', 'Dżinsowa spódniczka', 5, 0x4a7bd0, { len: 'skirt' }),
    I('n34', 'bottom', 'Żółte spodenki', 4, 0xffe066, { len: 'short' }),
    I('n35', 'bottom', 'Spodnie w kwiatki', 7, 0xffa8a8, { len: 'long', pattern: 'flowers', lvl: 2 }),
    I('n36', 'bottom', 'Miętowa spódniczka w kropki', 6, 0x96f2d7, { len: 'skirt', pattern: 'dots' }),
    I('n37', 'bottom', 'Złote legginsy', 9, 0xffd43b, { len: 'long', pattern: 'sparkle', lvl: 3 }),
    I('n40', 'head', 'Fioletowa kokarda', 4, 0xb197fc, { kind: 'bow', icon: '🎀', filter: 'hue-rotate(-60deg)' }),
    I('n41', 'head', 'Miętowa czapka z daszkiem', 6, 0x63e6be, { kind: 'cap', icon: '🧢', filter: 'hue-rotate(-60deg) saturate(1.2)' }),
    I('n42', 'head', 'Słomkowy kapelusz', 7, 0xffe8cc, { kind: 'sunhat', icon: '👒' }),
    I('n43', 'head', 'Białe kocie uszy', 7, 0xffffff, { kind: 'cat', icon: '🐱', filter: 'grayscale(1) brightness(1.4)' }),
    I('n48', 'head', 'Uszy króliczka', 8, 0xffffff, { kind: 'bunny', icon: '🐰' }),
    I('n44', 'head', 'Różowy kapelusz czarodziejki', 10, 0xff8fc8, { kind: 'witch', icon: '🧙‍♀️', lvl: 2 }),
    I('n45', 'head', 'Pastelowy róg jednorożca', 12, 0xffc9de, { kind: 'unicorn', icon: '🦄', lvl: 2 }),
    I('n46', 'head', 'Złota kokarda', 6, 0xffd43b, { kind: 'bow', icon: '🎀', filter: 'hue-rotate(60deg) saturate(1.4)' }),
    I('n47', 'head', 'Lawendowy kapelusz', 8, 0xd0bfff, { kind: 'sunhat', icon: '👒', filter: 'hue-rotate(-90deg)', lvl: 2 }),
    I('n50', 'jewel', 'Złote bransoletki', 5, 0xffd43b, { kind: 'bracelets', icon: '💍' }),
    I('n51', 'jewel', 'Błękitne kolczyki', 5, 0x74c0fc, { kind: 'earrings', icon: '💎' }),
    I('n52', 'jewel', 'Miętowy wisiorek z serduszkiem', 6, 0x63e6be, { kind: 'heart', icon: '💚' }),
    I('n53', 'jewel', 'Złote okulary serduszka', 8, 0xffd43b, { kind: 'glasses', icon: '🕶️', lvl: 2 }),
    I('n54', 'jewel', 'Fioletowe bransoletki', 5, 0xb197fc, { kind: 'bracelets', icon: '💜' }),
    I('n60', 'bag', 'Miętowa torebka', 6, 0x63e6be, { kind: 'bag', icon: '👜', filter: 'hue-rotate(120deg) saturate(1.3) brightness(1.2)' }),
    I('n61', 'bag', 'Złota torebka', 8, 0xffd43b, { kind: 'bag', icon: '👜', filter: 'hue-rotate(20deg) saturate(1.8) brightness(1.4)' }),
    I('n62', 'bag', 'Plecaczek w kropki', 8, 0xff8fc8, { kind: 'backpack', icon: '🎒', filter: 'hue-rotate(-60deg) saturate(1.4)' }),
    I('n63', 'bag', 'Fioletowa torebka serduszko', 10, 0xb197fc, { kind: 'heartbag', icon: '💜', lvl: 2 }),
    I('n64', 'bag', 'Skrzydełka motyla', 2, 0xffc078, { kind: 'wings', icon: '🦋', gem: true, lvl: 3 }),
    I('n70', 'toy', 'Szary miś', 8, 0xadb5bd, { kind: 'bear', icon: '🧸', filter: 'grayscale(1)' }),
    I('n71', 'toy', 'Fioletowy miś', 10, 0xb197fc, { kind: 'bear', icon: '🧸', filter: 'hue-rotate(-120deg) saturate(1.4) brightness(1.2)' }),
    I('n72', 'toy', 'Lalka w niebieskiej sukience', 9, 0x74c0fc, { kind: 'doll', icon: '🪆', filter: 'hue-rotate(180deg)', lvl: 2 }),
    I('n73', 'toy', 'Szary pluszowy kotek', 9, 0xced4da, { kind: 'catplush', icon: '🐈', filter: 'grayscale(1) brightness(1.2)' }),
    I('n74', 'toy', 'Różowy pluszowy jednorożec', 2, 0xffc9de, { kind: 'uniplush', icon: '🦄', gem: true, lvl: 3 }),
  ].map(it => ({ ...it, shop: 'b' })),
  // plecaki na monetki: powiększają sakiewkę (od poziomu 3)
  I('k1', 'pack', 'Mały plecak na monetki', 20, 0x74c0fc, { icon: '🎒', bonus: 30, lvl: 3 }),
  I('k2', 'pack', 'Średni plecak na monetki', 40, 0xff8fc8, { icon: '🎒', bonus: 70, lvl: 4, filter: 'hue-rotate(-60deg) saturate(1.4)' }),
  I('k3', 'pack', 'Duży plecak na monetki', 60, 0x9775fa, { icon: '🎒', bonus: 130, lvl: 5, filter: 'hue-rotate(-120deg) saturate(1.4)' }),
  // warsztat samochodowy: autka, lakiery, koła i szyby
  I('c1', 'car', 'Niebieskie autko', 30, 0x74c0fc, { icon: '🚗', filter: 'hue-rotate(200deg) saturate(.8) brightness(1.2)' }),
  I('c2', 'car', 'Różowe autko', 40, 0xff8fc8, { icon: '🚗', filter: 'hue-rotate(-25deg) saturate(.7) brightness(1.35)' }),
  I('c5', 'car', 'Zielone autko', 35, 0x51cf66, { icon: '🚗', filter: 'hue-rotate(120deg) saturate(.9) brightness(1.2)', lvl: 2 }),
  I('c3', 'car', 'Fioletowe autko', 3, 0xb197fc, { icon: '🚗', filter: 'hue-rotate(-85deg) saturate(.8) brightness(1.2)', gem: true, lvl: 2 }),
  I('c4', 'car', 'Złote autko', 6, 0xffd43b, { icon: '🚗', filter: 'hue-rotate(45deg) brightness(1.25)', gem: true, lvl: 3 }),
  I('p1', 'paint', 'Czerwony lakier', 5, 0xfa5252), I('p2', 'paint', 'Różowy lakier', 5, 0xff8fc8), I('p3', 'paint', 'Fioletowy lakier', 5, 0xb197fc),
  I('p4', 'paint', 'Niebieski lakier', 5, 0x4dabf7), I('p5', 'paint', 'Miętowy lakier', 5, 0x63e6be), I('p6', 'paint', 'Zielony lakier', 6, 0x51cf66),
  I('p7', 'paint', 'Żółty lakier', 6, 0xffd43b), I('p8', 'paint', 'Pomarańczowy lakier', 6, 0xff922b), I('p9', 'paint', 'Biały lakier', 6, 0xf8f9fa),
  I('p10', 'paint', 'Czarny lakier', 8, 0x343a40), I('p20', 'paint', 'Czekoladowy lakier', 6, 0x8d5a3b),
  I('p11', 'paint', 'Brokatowy róż', 12, 0xff6fb5, { pattern: 'sparkle', lvl: 2 }), I('p12', 'paint', 'Lakier w kropki', 12, 0x74c0fc, { pattern: 'dots', lvl: 2 }),
  I('p13', 'paint', 'Lakier w serduszka', 15, 0xffc9de, { pattern: 'hearts', lvl: 2 }), I('p17', 'paint', 'Perłowy lakier', 12, 0xfff5f7, { pattern: 'sparkle', lvl: 2 }),
  I('p18', 'paint', 'Niebieski metalik', 12, 0x1c7ed6, { pattern: 'sparkle', lvl: 2 }),
  I('p14', 'paint', 'Lakier w gwiazdki', 15, 0x5f3dc4, { pattern: 'stars', lvl: 3 }), I('p19', 'paint', 'Neonowy zielony', 15, 0x94d82d, { pattern: 'sparkle', lvl: 3 }),
  I('p15', 'paint', 'Złoty lakier', 20, 0xffd43b, { pattern: 'sparkle', lvl: 3 }), I('p16', 'paint', 'Tęczowy lakier', 25, 0xffffff, { pattern: 'rainbow', lvl: 3 }),
  I('w1', 'wheel', 'Zwykłe koła', 0, 0xffffff, { kind: 'basic' }), I('w2', 'wheel', 'Różowe felgi', 5, 0xff8fc8, { kind: 'rim' }),
  I('w3', 'wheel', 'Złote felgi', 8, 0xffd43b, { kind: 'spokes' }), I('w4', 'wheel', 'Srebrne szprychy', 8, 0xdee2e6, { kind: 'spokes' }),
  I('w5', 'wheel', 'Koła w kwiatki', 10, 0xff8fc8, { kind: 'flower' }), I('w6', 'wheel', 'Koła w gwiazdki', 10, 0xffd43b, { kind: 'star' }),
  I('w7', 'wheel', 'Koła w serduszka', 10, 0xff4d6d, { kind: 'heart' }), I('w8', 'wheel', 'Tęczowe koła', 14, 0xffffff, { kind: 'rainbow', lvl: 2 }),
  I('w9', 'wheel', 'Świecące koła', 15, 0x3bc9db, { kind: 'neon', lvl: 2 }), I('w10', 'wheel', 'Koła pączki', 15, 0xff8fc8, { kind: 'donut', lvl: 2 }),
  I('w11', 'wheel', 'Koła cukierki', 15, 0xff6b6b, { kind: 'candy', lvl: 2 }), I('w12', 'wheel', 'Wielkie koła terenowe', 25, 0x495057, { kind: 'monster', lvl: 3 }),
  I('s1', 'glass', 'Zwykłe szyby', 0, 0xbfe9ff), I('s2', 'glass', 'Niebieskie szyby', 5, 0x4dabf7, { lvl: 2 }), I('s3', 'glass', 'Różowe szyby', 5, 0xff8fc8, { lvl: 2 }),
  I('s4', 'glass', 'Fioletowe szyby', 6, 0xb197fc, { lvl: 2 }), I('s5', 'glass', 'Zielone szyby', 6, 0x8ce99a, { lvl: 2 }), I('s6', 'glass', 'Przyciemniane szyby', 8, 0x495057, { lvl: 2 }),
  I('s7', 'glass', 'Złote lustrzane szyby', 12, 0xffd43b, { pattern: 'sparkle', lvl: 3 }), I('s8', 'glass', 'Tęczowe szyby', 15, 0xffffff, { pattern: 'rainbow', lvl: 3 }),
  // hulajnoga (w warsztacie): kolor, kółka z felgą i oponą, chorągiewka, trąbka
  I('sc1', 'sc', 'Fioletowa hulajnoga', 0, 0xcc5de8), I('sc2', 'sc', 'Różowa hulajnoga', 5, 0xff6fb5), I('sc3', 'sc', 'Błękitna hulajnoga', 5, 0x4dabf7),
  I('sc4', 'sc', 'Miętowa hulajnoga', 5, 0x38d9a9), I('sc5', 'sc', 'Żółta hulajnoga', 5, 0xffd43b), I('sc6', 'sc', 'Czerwona hulajnoga', 6, 0xfa5252),
  I('sc7', 'sc', 'Pomarańczowa hulajnoga', 6, 0xff922b), I('sc8', 'sc', 'Biała hulajnoga', 6, 0xf8f9fa),
  I('sc9', 'sc', 'Brokatowa hulajnoga', 12, 0xff6fb5, { pattern: 'sparkle', lvl: 2 }), I('sc10', 'sc', 'Hulajnoga w serduszka', 14, 0xffc9de, { pattern: 'hearts', lvl: 2 }),
  I('sc11', 'sc', 'Hulajnoga w gwiazdki', 14, 0x5f3dc4, { pattern: 'stars', lvl: 3 }), I('sc12', 'sc', 'Tęczowa hulajnoga', 20, 0xffffff, { pattern: 'rainbow', lvl: 3 }),
  I('sc13', 'sc', 'Złota hulajnoga', 3, 0xffd43b, { pattern: 'sparkle', gem: true, lvl: 3 }),
  I('sw1', 'sw', 'Zwykłe kółka', 0, 0xff6b9a, { kind: 'solid', R: 0.2 }), I('sw2', 'sw', 'Kółka ze szprychami', 6, 0xdee2e6, { kind: 'spokes', R: 0.2 }),
  I('sw3', 'sw', 'Kółka w gwiazdki', 8, 0xffd43b, { kind: 'star', R: 0.2 }), I('sw4', 'sw', 'Kółka w serduszka', 8, 0xff4d6d, { kind: 'heart', R: 0.2 }),
  I('sw5', 'sw', 'Kółka w kwiatki', 8, 0xff8fc8, { kind: 'flower', R: 0.2 }), I('sw6', 'sw', 'Świecące kółka', 12, 0x3bc9db, { kind: 'neon', R: 0.2, lvl: 2 }),
  I('sw7', 'sw', 'Wysokie kółka', 15, 0xff6fb5, { kind: 'spokes', R: 0.27, tyre: 0xf783ac, lvl: 2 }), I('sw8', 'sw', 'Wysokie tęczowe kółka', 20, 0xffffff, { kind: 'rainbow', R: 0.27, lvl: 3 }),
  I('sw9', 'sw', 'Wielkie kółka terenowe', 25, 0x868e96, { kind: 'monster', R: 0.33, lvl: 3 }),
  I('sf1', 'sf', 'Różowa chorągiewka', 8, 0xff6fb5, { kind: 'pennant' }), I('sf2', 'sf', 'Tęczowa flaga', 12, 0xffffff, { kind: 'rainbow' }),
  I('sf3', 'sf', 'Flaga z serduszkiem', 12, 0xffffff, { kind: 'heart' }), I('sf4', 'sf', 'Flaga z gwiazdką', 12, 0x4dabf7, { kind: 'star', lvl: 2 }),
  I('sf5', 'sf', 'Flaga z koroną', 15, 0xb197fc, { kind: 'crown', lvl: 2 }), I('sf6', 'sf', 'Flaga z jednorożcem', 3, 0xffdeeb, { kind: 'unicorn', gem: true, lvl: 3 }),
  I('sh1', 'sh', 'Trąbka z gruszką', 10, 0xfa5252, { kind: 'bulb', icon: '📯', snd: 'bulb' }), I('sh2', 'sh', 'Dzwonek', 8, 0xdee2e6, { kind: 'bell', icon: '🔔', snd: 'bell' }),
  I('sh3', 'sh', 'Kaczuszka', 12, 0xffd43b, { kind: 'duck', icon: '🦆', snd: 'quack' }), I('sh4', 'sh', 'Fanfara', 15, 0xfab005, { kind: 'trumpet', icon: '🎺', snd: 'fanfare', lvl: 2 }),
  I('sh5', 'sh', 'Magiczny dzwoneczek', 2, 0xd0bfff, { kind: 'magic', icon: '✨', snd: 'magic', gem: true, lvl: 3 }),
  // limitowane – nie ma ich w sklepiku, wybiera się je w nagrodę za misję
  I('x0', 'dress', 'Sukienka w kratę', 0, 0xc92a2a, { len: 'short', pattern: 'tartan', special: true }),
  I('x1', 'dress', 'Żółta sukienka słoneczko', 0, 0xffd43b, { len: 'short', pattern: 'sparkle', special: true }), I('x2', 'dress', 'Czerwona sukienka w kropki', 0, 0xfa5252, { len: 'short', pattern: 'dots', special: true }),
  I('x3', 'head', 'Różowa korona', 0, 0xff8fc8, { kind: 'crown', icon: '👑', special: true }), I('x4', 'head', 'Błękitny diadem', 0, 0x74c0fc, { kind: 'tiara', icon: '👸', special: true }),
  I('x5', 'dress', 'Morska sukienka w gwiazdki', 0, 0x66d9e8, { len: 'long', pattern: 'stars', special: true }), I('x6', 'dress', 'Koralowa sukienka w kwiatki', 0, 0xff8787, { len: 'long', pattern: 'flowers', special: true }),
  I('x7', 'bag', 'Różowe skrzydełka', 0, 0xffa8d6, { kind: 'wings', icon: '🧚', special: true }), I('x8', 'bag', 'Błękitne skrzydełka', 0, 0x99e9f2, { kind: 'wings', icon: '🧚', special: true }),
  I('x9', 'dress', 'Fioletowa suknia balowa', 0, 0xb197fc, { len: 'long', pattern: 'sparkle', special: true }), I('x10', 'dress', 'Różowa suknia balowa', 0, 0xff8fc8, { len: 'long', pattern: 'sparkle', special: true }),
  I('x11', 'dress', 'Złota sukienka z gwiazdkami', 0, 0xffd43b, { len: 'long', pattern: 'stars', special: true }), I('x12', 'dress', 'Srebrna sukienka śnieżynka', 0, 0xf1f3f5, { len: 'long', pattern: 'snow', special: true }),
  I('x13', 'dress', 'Tęczowa suknia księżniczki', 0, 0xffffff, { len: 'long', pattern: 'rainbow', special: true }), I('x14', 'dress', 'Suknia księżniczki w serduszka', 0, 0xffc9de, { len: 'long', pattern: 'hearts', special: true }),
  I('x15', 'head', 'Różowy wianek', 0, 0xff8fc8, { kind: 'flowers', icon: '🌸', special: true }), I('x16', 'head', 'Biały wianek', 0, 0xffffff, { kind: 'flowers', icon: '🌼', special: true }),
  I('x17', 'head', 'Żółty kapelusz plażowy', 0, 0xffd43b, { kind: 'sunhat', icon: '👒', special: true }), I('x18', 'head', 'Różowy kapelusz plażowy', 0, 0xff8fc8, { kind: 'sunhat', icon: '👒', special: true }),
];
ITEMS.forEach(it => it.sil = it.slot === 'dress' ? 'd' + it.len : it.slot === 'top' ? 't' + it.sleeve : it.slot === 'bottom' ? 'b' + it.len : null);
const ITEM = Object.fromEntries(ITEMS.map(i => [i.id, i]));
const CATS = [['dress', '👗', 'Sukienki'], ['top', '👚', 'Bluzki'], ['bottom', '👖', 'Spodnie i spódniczki'], ['head', '👑', 'Na głowę'], ['jewel', '💎', 'Ozdoby'], ['bag', '👜', 'Torebki i skrzydełka'], ['toy', '🧸', 'Zabawki'], ['pack', '🎒', 'Plecaki na monetki']];
const GARAGE_CATS = [['sc', '🎨', 'Kolory hulajnogi', '🛴'], ['sw', '🛞', 'Kółka hulajnogi', '🛴'], ['sf', '🚩', 'Chorągiewki', '🛴'], ['sh', '📯', 'Trąbki i dzwonki', '🛴'],
  ['car', '🚗', 'Autka'], ['paint', '🎨', 'Lakiery do autka', '🚗'], ['wheel', '🛞', 'Koła do autka', '🚗'], ['glass', '🪟', 'Szyby', '🚗']];
const GARAGE_SLOTS = GARAGE_CATS.map(c => c[0]), SC_SLOTS = ['sc', 'sw', 'sf', 'sh'], CAR_DEP = ['paint', 'wheel', 'glass'];

// ================= NARZĘDZIA =================
const $ = id => document.getElementById(id);
function mulberry32(a) { return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const rand = mulberry32(7);
const rr = (a, b) => a + (b - a) * rand();
const pickS = a => a[Math.floor(rand() * a.length)];
const pick = a => a[Math.floor(Math.random() * a.length)];
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const damp = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt));
const angDiff = (a, b) => { let d = (a - b) % (Math.PI * 2); if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2; return d; };
const dist2 = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const hex = c => '#' + c.toString(16).padStart(6, '0');
const easeBack = x => 1 + 2.70158 * Math.pow(x - 1, 3) + 1.70158 * Math.pow(x - 1, 2);
const cmpVer = (a, b) => { const x = String(a).split('.').map(Number), y = String(b).split('.').map(Number); for (let i = 0; i < 3; i++) if ((x[i] || 0) !== (y[i] || 0)) return (x[i] || 0) - (y[i] || 0); return 0; };
const Q = new URLSearchParams(location.search);

// ================= ZAPIS POSTĘPU =================
const SAVE_KEY = 'miasteczko-v2';
const save = { coins: 0, gems: 0, owned: ['t1', 'b1', 'w1', 's1', 'sc1', 'sw1'], wear: { dress: null, top: 't1', bottom: 'b1', head: null, jewel: null, bag: null, toy: null, car: null, paint: null, wheel: 'w1', glass: 's1', pack: null, sc: 'sc1', sw: 'sw1', sf: null, sh: null }, quests: {}, mode: 'scooter', level: 1 };
try { if (Q.has('reset')) localStorage.removeItem(SAVE_KEY); const s = JSON.parse(localStorage.getItem(SAVE_KEY) || '{}'); Object.assign(save.wear, s.wear || {}); delete s.wear; Object.assign(save, s); } catch {}
if (save.quest === 2) save.quests.kot = 3; delete save.quest;
save.gems = save.gems || 0; save.quests = save.quests || {};
for (const k in save.wear) if (save.wear[k] && !ITEM[save.wear[k]]) save.wear[k] = null;
for (const id of ['w1', 's1', 'sc1', 'sw1']) if (!save.owned.includes(id)) save.owned.push(id);
if (!save.wear.sc) save.wear.sc = 'sc1'; if (!save.wear.sw) save.wear.sw = 'sw1';
if (!save.wear.wheel) save.wear.wheel = 'w1'; if (!save.wear.glass) save.wear.glass = 's1'; save.level = save.level || 1;
if (!save.wear.top) save.wear.top = 't1'; if (!save.wear.bottom) save.wear.bottom = 'b1';
const WEAR_DEF = { top: 't1', bottom: 'b1', wheel: 'w1', glass: 's1', sc: 'sc1', sw: 'sw1' };
for (const k in save.wear) if (save.wear[k] && save.wear[k] !== 'x0' && !save.owned.includes(save.wear[k])) save.wear[k] = WEAR_DEF[k] || null;
if ((save.mode === 'car' && !save.wear.car) || save.mode === 'kart') save.mode = 'scooter';
let noSave = false;   // po wczytaniu postępów z innego urządzenia gra się przeładowuje i nie może nadpisać ich starym stanem
const persist = () => { if (noSave) return; try { localStorage.setItem(SAVE_KEY, JSON.stringify(save)); } catch {} };

// ================= RENDER, ŚWIATŁO, NIEBO =================
const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
let pixelRatio = Math.min(devicePixelRatio || 1, Q.has('low') ? 1 : 1.5);
renderer.setPixelRatio(pixelRatio);
renderer.setSize(innerWidth, innerHeight);
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.1;
renderer.shadowMap.enabled = !Q.has('low'); renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.domElement.id = "gl"; document.body.prepend(renderer.domElement);
const scene = new THREE.Scene();
const SKY_TOP = new THREE.Color(0x4f9cf0), SKY_HOR = new THREE.Color(0xd6eaff);
scene.background = SKY_HOR.clone();
scene.fog = new THREE.Fog(0xd6eaff, 38, 150);
const camera = new THREE.PerspectiveCamera(55, innerWidth / innerHeight, 0.3, 500);
scene.add(new THREE.HemisphereLight(0xe3f0ff, 0x9a8f78, 1.5));
const sun = new THREE.DirectionalLight(0xfff0d8, 3.2);
sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024);
Object.assign(sun.shadow.camera, { left: -34, right: 34, top: 34, bottom: -34, near: 5, far: 160 });
sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.04;
scene.add(sun, sun.target);
addEventListener('resize', () => { camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); renderer.setSize(innerWidth, innerHeight); });
// niebo (v0.9): bajkowe, malowane raz na starcie na płótnie (równoprostokątne): gradient, ciepła poświata przy horyzoncie,
// słońce z blaskiem (w stronę, z której pada światło) i puszyste chmury z różowawym spodem. Bez kosztu na klatkę.
function makeSkyTex() {
  const W = 2048, H = 1024, cv = document.createElement('canvas'); cv.width = W; cv.height = H; const x = cv.getContext('2d');
  const yAt = e => (90 - e) / 180 * H, sunU = 0.1137, sunE = 30, sx = sunU * W, sy = yAt(sunE);
  const g = x.createLinearGradient(0, 0, 0, H / 2);
  g.addColorStop(0, '#2c78dc'); g.addColorStop(0.3, '#4d9cf0'); g.addColorStop(0.62, '#8cc6ff'); g.addColorStop(0.86, '#c4e2ff'); g.addColorStop(1, '#d9ecff');
  x.fillStyle = g; x.fillRect(0, 0, W, H / 2 + 2); x.fillStyle = '#d9ecff'; x.fillRect(0, H / 2, W, H / 2);
  for (const off of [-W, 0, W]) {   // ciepła, różowo-brzoskwiniowa poświata nad horyzontem (najmocniejsza pod słońcem)
    const r = x.createRadialGradient(sx + off, H / 2, 10, sx + off, H / 2, W * 0.42); r.addColorStop(0, 'rgba(255,214,200,.55)'); r.addColorStop(0.5, 'rgba(255,206,226,.22)'); r.addColorStop(1, 'rgba(255,206,226,0)');
    x.save(); x.scale(1, 0.32); x.fillStyle = r; x.fillRect(0, 0, W, H / 2 / 0.32 + 4); x.restore();
  }
  const hz = x.createLinearGradient(0, yAt(14), 0, H / 2); hz.addColorStop(0, 'rgba(255,240,246,0)'); hz.addColorStop(1, 'rgba(255,240,246,.55)'); x.fillStyle = hz; x.fillRect(0, yAt(14), W, H / 2 - yAt(14) + 2);
  const k = 1 / Math.cos(sunE * Math.PI / 180);   // w tym rzucie koło trzeba rozciągnąć w poziomie
  const wrap = fn => { for (const off of [-W, 0, W]) { x.save(); x.translate(off, 0); fn(); x.restore(); } };   // bez szwu na krawędzi tekstury
  wrap(() => { x.translate(sx, sy); x.scale(k, 1);
    const r = x.createRadialGradient(0, 0, 0, 0, 0, 300); r.addColorStop(0, 'rgba(255,250,225,.95)'); r.addColorStop(0.12, 'rgba(255,240,190,.55)'); r.addColorStop(0.4, 'rgba(255,236,200,.18)'); r.addColorStop(1, 'rgba(255,236,200,0)');
    x.fillStyle = r; x.beginPath(); x.arc(0, 0, 300, 0, 7); x.fill(); x.fillStyle = '#fffdf0'; x.beginPath(); x.arc(0, 0, 30, 0, 7); x.fill(); });
  let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const puff = (cx, cy, rr, kx, col0, col1) => { const q = x.createRadialGradient(cx, cy - rr * 0.25, rr * 0.1, cx, cy, rr); q.addColorStop(0, col0); q.addColorStop(0.62, col1); q.addColorStop(1, 'rgba(255,255,255,0)'); x.save(); x.translate(cx, cy); x.scale(kx, 1); x.translate(-cx, -cy); x.fillStyle = q; x.beginPath(); x.arc(cx, cy, rr, 0, 7); x.fill(); x.restore(); };
  const cloud = (u, e, size) => {   // cumulus: płaski spód, kopułki u góry; najpierw cień (lawendowo-różowy), potem białe światło
    const kx = 1 / Math.cos(e * Math.PI / 180), cx = u * W, cy = yAt(e), w = size * 2.4, n = 9 + Math.floor(rnd() * 6), parts = [];
    for (let i = 0; i < n; i++) { const t = rnd() * 2 - 1, rr = size * (0.38 + rnd() * 0.32) * (1 - Math.abs(t) * 0.45); parts.push([cx + t * w * 0.5 * kx, cy - rr * 0.55 - (1 - Math.abs(t)) * size * 0.35 * rnd(), rr]); }
    wrap(() => { for (const [px, py, rr] of parts) puff(px, py + rr * 0.22, rr * 1.04, kx, 'rgba(226,218,240,.95)', 'rgba(236,220,236,.7)');
      for (const [px, py, rr] of parts) puff(px - rr * 0.08, py - rr * 0.1, rr * 0.9, kx, 'rgba(255,255,255,1)', 'rgba(255,255,255,.75)'); });
  };
  for (let i = 0; i < 26; i++) { const u = rnd(), e = 4 + rnd() * 26; if (Math.abs(u - sunU) < 0.04 && Math.abs(e - sunE) < 10) continue; cloud(u, e, 26 + rnd() * 34 * (1 - e / 45)); }
  x.globalAlpha = 0.35; for (let i = 0; i < 14; i++) { const u = rnd(), e = 38 + rnd() * 30, kx = 1 / Math.cos(e * Math.PI / 180); const rot = rnd() * 0.3 - 0.15, sc = kx * (4 + rnd() * 4); wrap(() => { x.translate(u * W, yAt(e)); x.rotate(rot); x.scale(sc, 1);
    const q = x.createRadialGradient(0, 0, 0, 0, 0, 14); q.addColorStop(0, 'rgba(255,255,255,.9)'); q.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = q; x.beginPath(); x.arc(0, 0, 14, 0, 7); x.fill(); }); }   // wysokie, cienkie smużki
  x.globalAlpha = 1;
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; t.wrapS = THREE.RepeatWrapping; return t;
}
const skyGeo = new THREE.SphereGeometry(400, 64, 32);
const sky = new THREE.Mesh(skyGeo, new THREE.MeshBasicMaterial({ map: makeSkyTex(), side: THREE.BackSide, fog: false, depthWrite: false, toneMapped: false }));
sky.renderOrder = -1; scene.add(sky);

const geos = new Map();
const GEO = (k, make) => { if (!geos.has(k)) geos.set(k, make()); return geos.get(k); };
const sph = r => GEO('s' + r, () => new THREE.SphereGeometry(r, 18, 12));
const cap = (r, l) => GEO(`c${r},${l}`, () => new THREE.CapsuleGeometry(r, l, 4, 10));
const cyl = (a, b, h, s = 16) => GEO(`y${a},${b},${h},${s}`, () => new THREE.CylinderGeometry(a, b, h, s));
const cone = (r, h, s = 16) => GEO(`k${r},${h},${s}`, () => new THREE.ConeGeometry(r, h, s));
const box = (w, h, d) => GEO(`b${w},${h},${d}`, () => new THREE.BoxGeometry(w, h, d));
const torus = (r, t, arc = Math.PI * 2) => GEO(`t${r},${t},${arc}`, () => new THREE.TorusGeometry(r, t, 8, 24, arc));
const LM = o => new THREE.MeshLambertMaterial(o);
const mats = new Map();
const MAT = (color, opts) => { const k = color + JSON.stringify(opts || ''); if (!mats.has(k)) mats.set(k, LM({ color, ...opts })); return mats.get(k); };
function mesh(geo, color, x = 0, y = 0, z = 0, parent = scene, opts) {
  const m = new THREE.Mesh(geo, color && color.isMaterial ? color : MAT(color, opts));
  m.position.set(x, y, z); parent.add(m); return m;
}
// rzeczy tuż przy kamerze i te, które zasłaniają postać (słupy, drzewa, auta) znikają w „stożku” kamera→postać
const occl = { value: new THREE.Vector3(0, 0, -7) };
function nearFade(m, r = 3) {
  m.onBeforeCompile = sh => {
    sh.uniforms.uP = occl;
    sh.fragmentShader = 'uniform vec3 uP;\n' + sh.fragmentShader.replace('#include <clipping_planes_fragment>', `#include <clipping_planes_fragment>
  vec3 fp = -vViewPosition;
  if (length(fp) < ${r.toFixed(1)}) discard;
  if (length(fp) < length(uP) - 0.8 && dot(normalize(fp), normalize(uP)) > 0.985) discard;`);
  };
  m.customProgramCacheKey = () => 'nearfade' + r; return m;
}
const castAll = g => { g.traverse(o => { if (o.isMesh) o.castShadow = true; }); return g; };
const tmpO = new THREE.Object3D();
function instanced(geo, mat, list, colorFn) {
  const im = new THREE.InstancedMesh(geo, mat, list.length);
  list.forEach((p, i) => {
    tmpO.position.set(p[0], p[1], p[2]); tmpO.rotation.set(0, p[3] || 0, 0); tmpO.scale.setScalar(p[4] || 1); tmpO.updateMatrix();
    im.setMatrixAt(i, tmpO.matrix); if (colorFn) im.setColorAt(i, new THREE.Color(colorFn(i)));
  });
  scene.add(im); return im;
}
function canvasTex(w, h, draw, repeat = false) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
}
const EMOJI_FONT = s => `${s}px "Noto Color Emoji","Apple Color Emoji","Segoe UI Emoji",sans-serif`;
const emojiCache = new Map();
function emojiTex(txt, bubble) {
  const k = txt + (bubble ? '#b' : ''); if (emojiCache.has(k)) return emojiCache.get(k);
  const t = canvasTex(256, 256, x => {
    if (bubble) { x.fillStyle = '#fff'; x.beginPath(); x.roundRect(14, 10, 228, 196, 64); x.fill(); x.beginPath(); x.moveTo(100, 200); x.lineTo(128, 248); x.lineTo(156, 200); x.fill(); }
    let s = 140; x.font = EMOJI_FONT(s); const w = x.measureText(txt).width; if (w > 196) { s *= 196 / w; x.font = EMOJI_FONT(s); }
    x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(txt, 128, bubble ? 112 : 132);
  });
  emojiCache.set(k, t); return t;
}
function sprite(txt, size, bubble = false, depthTest = true) {
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: emojiTex(txt, bubble), depthTest, transparent: true, toneMapped: false }));
  s.scale.set(size, size, 1); if (!depthTest) s.renderOrder = 10; return s;
}
// wzory na ubraniach (te same obrazki służą w sklepiku jako podgląd)
const patCache = new Map();
function patCanvas(it) {
  if (patCache.has(it.id)) return patCache.get(it.id);
  const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d');
  x.fillStyle = hex(it.color); x.fillRect(0, 0, 64, 64);
  const dot = (a, b, r, col) => { x.fillStyle = col; x.beginPath(); x.arc(a, b, r, 0, 7); x.fill(); };
  const heart = (a, b, s, col) => { x.fillStyle = col; x.beginPath(); x.moveTo(a, b + s * 0.9); x.bezierCurveTo(a - s * 1.3, b, a - s * 0.6, b - s, a, b - s * 0.35); x.bezierCurveTo(a + s * 0.6, b - s, a + s * 1.3, b, a, b + s * 0.9); x.fill(); };
  const star = (a, b, r, col) => { x.fillStyle = col; x.beginPath(); for (let k = 0; k < 10; k++) { const an = -Math.PI / 2 + k * Math.PI / 5, rad = k % 2 ? r * 0.45 : r; x.lineTo(a + Math.cos(an) * rad, b + Math.sin(an) * rad); } x.fill(); };
  switch (it.pattern) {
    case 'dots': dot(16, 16, 6, '#fff'); dot(48, 48, 6, '#fff'); break;
    case 'flowers': for (const [a, b, fc] of [[16, 18, '#f783ac'], [46, 46, '#b197fc']]) { for (let k = 0; k < 5; k++) { const an = k / 5 * 6.283; dot(a + Math.cos(an) * 5, b + Math.sin(an) * 5, 4, fc); } dot(a, b, 3, '#ffd43b'); } break;
    case 'stripes': x.fillStyle = '#ff8fc8'; x.fillRect(0, 4, 64, 12); x.fillRect(0, 36, 64, 12); break;
    case 'hearts': heart(16, 18, 9, it.accent || '#ff4d6d'); heart(48, 48, 9, it.accent || '#ff4d6d'); break;
    case 'sparkle': for (const [a, b, r] of [[10, 12, 2.5], [40, 8, 2], [26, 34, 3], [54, 30, 2], [14, 52, 2], [46, 54, 3]]) dot(a, b, r, 'rgba(255,255,255,.95)'); break;
    case 'stars': star(16, 18, 9, '#ffe066'); star(48, 46, 8, '#ffffff'); break;
    case 'heather': for (let k = 0; k < 220; k++) dot(Math.random() * 64, Math.random() * 64, 1, Math.random() < 0.5 ? 'rgba(0,0,0,.08)' : 'rgba(255,255,255,.5)'); break;
    case 'snow': x.strokeStyle = '#fff'; x.lineWidth = 2.5; for (const [a, b] of [[16, 16], [48, 46]]) for (let k = 0; k < 3; k++) { const an = k / 3 * Math.PI; x.beginPath(); x.moveTo(a - Math.cos(an) * 8, b - Math.sin(an) * 8); x.lineTo(a + Math.cos(an) * 8, b + Math.sin(an) * 8); x.stroke(); } break;
    case 'rainbow': ['#ff6b6b', '#ffa94d', '#ffe066', '#69db7c', '#4dabf7', '#9775fa'].forEach((cc, i) => { x.fillStyle = cc; x.fillRect(0, i * 64 / 6, 64, 64 / 6 + 1); }); break;
    case 'tartan': x.fillStyle = 'rgba(20,60,40,.55)'; for (const o of [8, 40]) { x.fillRect(o, 0, 12, 64); x.fillRect(0, o, 64, 12); } x.fillStyle = 'rgba(255,255,255,.7)'; for (const o of [26, 58]) { x.fillRect(o, 0, 2, 64); x.fillRect(0, o, 64, 2); } break;
  }
  patCache.set(it.id, c); return c;
}
const patURL = it => it._url || (it._url = patCanvas(it).toDataURL());
const clothMats = new Map();
function clothMat(it) {
  if (!it.pattern) return MAT(it.color);
  if (!clothMats.has(it.id)) {
    const t = new THREE.CanvasTexture(patCanvas(it)); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping;
    if (it.pattern !== 'rainbow') t.repeat.set(3, 2);
    clothMats.set(it.id, LM({ map: t }));
  }
  return clothMats.get(it.id);
}
const heartShape = new THREE.Shape();
heartShape.moveTo(0, -0.5); heartShape.bezierCurveTo(-0.15, -0.35, -0.5, -0.15, -0.5, 0.15); heartShape.bezierCurveTo(-0.5, 0.45, -0.12, 0.55, 0, 0.28);
heartShape.bezierCurveTo(0.12, 0.55, 0.5, 0.45, 0.5, 0.15); heartShape.bezierCurveTo(0.5, -0.15, 0.15, -0.35, 0, -0.5);
const heartGeo = new THREE.ExtrudeGeometry(heartShape, { depth: 0.3, bevelEnabled: true, bevelThickness: 0.08, bevelSize: 0.06, bevelSegments: 2, curveSegments: 8 }); heartGeo.center();

// ================= MIASTO =================
// 1 jednostka ≈ 1 m. Ulica: asfalt ±4 m, chodnik do ±8,5 m, dalej pierzeje kamienic.
const HALF = 64, ROADS = [-40, 0, 40], AS = 4, SW = 8.5;
const colliders = [], circles = [], treeSpots = [], lampSpots = [], trampolines = [], flowerSpots = [];
const onAsphalt = (x, z) => Math.abs(x) <= HALF && Math.abs(z) <= HALF && ROADS.some(r => Math.abs(z - r) < AS || Math.abs(x - r) < AS);
const trampolineAt = (x, z) => trampolines.find(t => (t.x - x) ** 2 + (t.z - z) ** 2 < 2.56);
const groundY = (x, z) => trampolineAt(x, z) ? 0.45 : onAsphalt(x, z) ? -0.06 : 0.15 + hillH(x, z);   // jezdnia niżej: wyraźny krawężnik
const segs = cut => { const out = []; let a = -HALF; for (const R of ROADS) { out.push([a, R - cut]); a = R + cut; } out.push([a, HALF]); return out; };
class GB {
  constructor() { this.p = []; this.n = []; this.uv = []; this.c = []; this.i = []; }
  quad(a, b, c, d, nrm, uvs, col) {
    const base = this.p.length / 3; this.p.push(...a, ...b, ...c, ...d);
    for (let k = 0; k < 4; k++) { this.n.push(...nrm); this.c.push(col.r, col.g, col.b); }
    this.uv.push(...uvs); this.i.push(base, base + 1, base + 2, base, base + 2, base + 3);
  }
  build() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(this.uv, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3));
    g.setIndex(this.i); g.computeBoundingSphere(); return g;
  }
}
const WHITE = new THREE.Color(1, 1, 1);
function flat(gb, x0, z0, x1, z1, y, tile = 1, col = WHITE) {
  gb.quad([x0, y, z1], [x1, y, z1], [x1, y, z0], [x0, y, z0], [0, 1, 0], [x0 / tile, -z1 / tile, x1 / tile, -z1 / tile, x1 / tile, -z0 / tile, x0 / tile, -z0 / tile], col);
}
function wall(gb, ax, az, bx, bz, y0, y1, U, V, col = WHITE) {
  const dx = bx - ax, dz = bz - az, L = Math.hypot(dx, dz);
  gb.quad([ax, y0, az], [bx, y0, bz], [bx, y1, bz], [ax, y1, az], [-dz / L, 0, dx / L], [0, 0, U, 0, U, V, 0, V], col);
}
const noiseFill = (x, w, h, base, n, amp) => { x.fillStyle = base; x.fillRect(0, 0, w, h); for (let i = 0; i < n; i++) { const v = (Math.random() - 0.5) * amp; x.fillStyle = v > 0 ? `rgba(255,255,255,${v})` : `rgba(0,0,0,${-v})`; x.fillRect(Math.random() * w, Math.random() * h, 2, 2); } };
const T_ASPH = canvasTex(256, 256, (x, w, h) => noiseFill(x, w, h, '#5a5f68', 5000, 0.22), true);
const T_WALK = canvasTex(256, 256, (x, w, h) => { noiseFill(x, w, h, '#d5cec2', 1500, 0.1); x.strokeStyle = '#b5ada0'; x.lineWidth = 3; for (let i = 0; i <= 4; i++) { x.beginPath(); x.moveTo(i * 64, 0); x.lineTo(i * 64, 256); x.moveTo(0, i * 64); x.lineTo(256, i * 64); x.stroke(); } }, true);
const T_GRASS = canvasTex(256, 256, (x, w, h) => { noiseFill(x, w, h, '#79bd55', 0, 0); for (let i = 0; i < 2600; i++) { x.fillStyle = Math.random() < 0.5 ? 'rgba(40,110,30,.3)' : 'rgba(200,245,150,.3)'; x.fillRect(Math.random() * 256, Math.random() * 256, 2, 4); } }, true);
const T_SAND = canvasTex(256, 256, (x, w, h) => { noiseFill(x, w, h, '#f3dca0', 4000, 0.12); for (let i = 0; i < 60; i++) { x.fillStyle = 'rgba(255,255,255,.35)'; x.beginPath(); x.arc(Math.random() * 256, Math.random() * 256, 1.5, 0, 7); x.fill(); } }, true);
const T_COBBLE = canvasTex(256, 256, (x, w, h) => { x.fillStyle = '#b9ad9c'; x.fillRect(0, 0, 256, 256);
  for (let r = 0; r < 8; r++) for (let c = 0; c < 8; c++) { const ox = (r % 2) * 16; x.fillStyle = ['#d8cdbd', '#cfc2b0', '#e2d8ca', '#c8baa6'][(r * 3 + c) % 4]; x.beginPath(); x.roundRect(c * 32 + ox - 14, r * 32 + 2, 28, 28, 7); x.fill(); } }, true);
const T_ROOF = canvasTex(128, 128, (x, w, h) => noiseFill(x, w, h, '#8d929b', 900, 0.2), true);
function pane(x, wx, wy, ww, wh) {
  const g = x.createLinearGradient(wx, wy, wx + ww, wy + wh); g.addColorStop(0, '#3b5673'); g.addColorStop(0.55, '#7f9fbe'); g.addColorStop(1, '#30455e');
  x.fillStyle = g; x.fillRect(wx, wy, ww, wh);
  x.fillStyle = 'rgba(255,255,255,.16)'; x.beginPath(); x.moveTo(wx, wy + wh * 0.7); x.lineTo(wx + ww * 0.5, wy); x.lineTo(wx + ww * 0.78, wy); x.lineTo(wx, wy + wh); x.fill();
}
const T_CLASSIC = canvasTex(256, 256, x => {
  x.fillStyle = '#fff'; x.fillRect(0, 0, 256, 256); x.fillStyle = '#e4e4e4'; x.fillRect(0, 242, 256, 14);
  x.fillStyle = '#f6f6f6'; x.fillRect(62, 28, 132, 192); pane(x, 74, 40, 108, 166);
  x.fillStyle = '#f6f6f6'; x.fillRect(124, 40, 8, 166); x.fillRect(74, 98, 108, 7);
  x.fillStyle = '#cfcfcf'; x.fillRect(56, 214, 144, 10); x.fillStyle = '#ececec'; x.fillRect(56, 14, 144, 14);
}, true);
const T_MODERN = canvasTex(256, 256, x => {
  x.fillStyle = '#fff'; x.fillRect(0, 0, 256, 256); pane(x, 26, 44, 204, 156); x.fillStyle = '#f0f0f0'; x.fillRect(126, 44, 5, 156);
  x.fillStyle = '#8f969d'; x.fillRect(16, 178, 224, 6); for (let i = 0; i < 12; i++) x.fillRect(22 + i * 19, 178, 3, 40); x.fillStyle = '#dadada'; x.fillRect(10, 218, 236, 16);
}, true);
const T_BRICK = canvasTex(256, 256, x => {
  x.fillStyle = '#d9c9b8'; x.fillRect(0, 0, 256, 256);
  for (let r = 0; r < 16; r++) for (let c = 0; c < 10; c++) { x.fillStyle = ['#b65a3e', '#a94f36', '#c0664a', '#9f4a33'][(r * 7 + c * 3) % 4]; x.fillRect(c * 32 - (r % 2 ? 16 : 0) + 1, r * 16 + 1, 30, 14); }
  x.fillStyle = '#f2efe9'; x.fillRect(66, 30, 124, 186); pane(x, 76, 40, 104, 166); x.fillStyle = '#f2efe9'; x.fillRect(124, 40, 8, 166); x.fillStyle = '#e6dfd4'; x.fillRect(60, 212, 136, 10);
}, true);
const T_SHOP = canvasTex(256, 256, x => {
  x.fillStyle = '#fff'; x.fillRect(0, 0, 256, 256); x.fillStyle = '#e8e8e8'; x.fillRect(0, 0, 256, 30);
  pane(x, 18, 46, 220, 184); x.fillStyle = '#f7f7f7'; x.fillRect(12, 40, 232, 6); x.fillRect(12, 40, 6, 192); x.fillRect(238, 40, 6, 192); x.fillRect(126, 46, 4, 184);
  x.fillStyle = '#b9b9b9'; x.fillRect(0, 232, 256, 24);
}, true);
const G = Object.fromEntries(['classic', 'modern', 'brick', 'shop', 'trim', 'roof', 'asph', 'walk', 'grass', 'curb', 'mark', 'sand', 'cobble'].map(k => [k, new GB()]));
const FACADE = [0xf6e7c8, 0xf8d2b4, 0xf7c4d2, 0xcbebd9, 0xf3e9a9, 0xcfe0f5, 0xe0d4f2, 0xf1eee6, 0xf4b9c9, 0xffd8a8];
function gbBox(gb, x0, y0, z0, x1, y1, z1, col) {   // prostopadłościan w scalonej geometrii miasta
  for (const [ax, az, bx, bz] of [[x0, z1, x1, z1], [x1, z0, x0, z0], [x1, z1, x1, z0], [x0, z0, x0, z1]]) wall(gb, ax, az, bx, bz, y0, y1, 1, 1, col);
  flat(gb, x0, z0, x1, z1, y1, 1, col);
}
const STONE = new THREE.Color(0xd9d2c5), CELLAR = new THREE.Color(0x353a42), DOORC = [0x6b4a33, 0x2f5d8a, 0x8a3f5a, 0x3f7a55].map(c => new THREE.Color(c));
function building(x0, z0, x1, z1, floors, style, color, face) {
  const H0 = 3.6, F = 3.2, h = H0 + (floors - 1) * F, c = new THREE.Color(color), trim = c.clone().lerp(WHITE, 0.45);
  for (const [ax, az, bx, bz] of [[x0, z1, x1, z1], [x1, z0, x0, z0], [x1, z1, x1, z0], [x0, z0, x0, z1]]) {
    const bays = Math.max(1, Math.round(Math.hypot(bx - ax, bz - az) / 3.2));
    wall(G.shop, ax, az, bx, bz, 0, H0, bays, 1, style === 'brick' ? new THREE.Color(0xefe6da) : c);
    if (floors > 1) wall(G[style], ax, az, bx, bz, H0, h, bays, floors - 1, c);
    wall(G.trim, ax, az, bx, bz, h, h + 0.7, 1, 1, trim);
  }
  flat(G.roof, x0, z0, x1, z1, h + 0.45, 4);
  colliders.push({ x0, x1, z0, z1, h: h + 0.7 });
  if (face) buildingBase(x0, z0, x1, z1, c, face);
  return h;
}
// cokół z okienkami piwnicy + drzwi z daszkiem i schodkami od ulicy (budynek nie „wyrasta” prosto z chodnika)
function buildingBase(x0, z0, x1, z1, c, face) {
  const PO = 0.14, PH = 0.62, pc = c.clone().lerp(new THREE.Color(0x6c6f75), 0.55), top = pc.clone().lerp(WHITE, 0.35);
  const sides = { s: [x0, z1, x1, z1], n: [x1, z0, x0, z0], e: [x1, z1, x1, z0], w: [x0, z0, x0, z1] };
  for (const k in sides) {
    const [ax, az, bx, bz] = sides[k], dx = bx - ax, dz = bz - az, L = Math.hypot(dx, dz), ux = dx / L, uz = dz / L, nx = -uz, nz = ux;
    wall(G.trim, ax + nx * PO - ux * PO, az + nz * PO - uz * PO, bx + nx * PO + ux * PO, bz + nz * PO + uz * PO, 0.1, PH, 1, 1, pc);
    const ex = [ax, bx, ax + nx * PO, bx + nx * PO], ez = [az, bz, az + nz * PO, bz + nz * PO];
    flat(G.trim, Math.min(...ex) - Math.abs(ux) * PO, Math.min(...ez) - Math.abs(uz) * PO, Math.max(...ex) + Math.abs(ux) * PO, Math.max(...ez) + Math.abs(uz) * PO, PH, 1, top);
    const bays = Math.max(1, Math.round(L / 3.2)), door = k === face;
    for (let i = 0; i < bays; i++) {
      const t = (i + 0.5) / bays; if (door && Math.abs(t - 0.5) * L < 1.4) continue;
      const cx = ax + dx * t + nx * (PO + 0.012), cz = az + dz * t + nz * (PO + 0.012);
      wall(G.trim, cx - ux * 0.36, cz - uz * 0.36, cx + ux * 0.36, cz + uz * 0.36, 0.22, 0.5, 1, 1, CELLAR);   // okienko piwnicy
      wall(G.trim, cx - ux * 0.02, cz - uz * 0.02, cx + ux * 0.02, cz + uz * 0.02, 0.22, 0.5, 1, 1, top);
    }
    if (!door) continue;
    const mx = (ax + bx) / 2, mz = (az + bz) / 2, dc = DOORC[Math.floor(Math.abs(mx * 7 + mz * 3)) % DOORC.length];
    const at = (a, n) => [mx + ux * a + nx * n, mz + uz * a + nz * n];
    const fr = (a0, a1, n, y0, y1, col) => { const [p, q] = at(a0, n), [r, w] = at(a1, n); wall(G.trim, p, q, r, w, y0, y1, 1, 1, col); };
    fr(-0.8, 0.8, PO + 0.01, PH, 3.15, top); fr(-0.62, 0.62, PO + 0.02, PH, 2.98, dc);   // framuga i drzwi
    fr(-0.5, -0.04, PO + 0.03, 1.9, 2.8, CELLAR); fr(0.04, 0.5, PO + 0.03, 1.9, 2.8, CELLAR);   // szybki w drzwiach
    const box3 = (a0, a1, n0, n1, y0, y1, col) => { const [p, q] = at(a0, n0), [r, w] = at(a1, n1); gbBox(G.trim, Math.min(p, r), y0, Math.min(q, w), Math.max(p, r), y1, Math.max(q, w), col); };
    box3(-1.05, 1.05, 0, 0.95, 3.25, 3.37, dc.clone().lerp(WHITE, 0.15));   // daszek nad wejściem
    for (let k2 = 0; k2 < 3; k2++) box3(-0.95, 0.95, PO, PO + 0.95 - k2 * 0.3, 0.1, 0.15 + (k2 + 1) * 0.155, STONE);   // trzy schodki
    const [p, q] = at(-0.95, PO), [r, w] = at(0.95, PO + 0.95);
    colliders.push({ x0: Math.min(p, r), x1: Math.max(p, r), z0: Math.min(q, w), z1: Math.max(q, w), h: 0.62 });
  }
}
function fillRow(a0, a1, reserve, make) {
  const free = []; let cur = a0;
  for (const [r0, r1] of reserve) { if (r0 > cur) free.push([cur, r0]); cur = Math.max(cur, r1); }
  if (cur < a1) free.push([cur, a1]);
  for (const [s0, s1] of free) { let x = s0; while (s1 - x > 0.5) { let w = rr(7, 11); if (s1 - x - w < 4) w = s1 - x; make(x, x + w); x += w; } }
}
function perimeter(b, res = {}, sides = 'nswe') {
  const D = Math.min(9, (b.x1 - b.x0) / 2, (b.z1 - b.z0) / 2);
  const mk = (x0, z0, x1, z1, face) => { const brick = rand() < 0.22; building(x0, z0, x1, z1, 2 + Math.floor(rand() * 4), brick ? 'brick' : pickS(['classic', 'classic', 'modern']), brick ? 0xffffff : pickS(FACADE), face); };
  if (sides.includes('s')) fillRow(b.x0, b.x1, res.s || [], (a, c) => mk(a, b.z1 - D, c, b.z1, 's'));
  if (sides.includes('n')) fillRow(b.x0, b.x1, res.n || [], (a, c) => mk(a, b.z0, c, b.z0 + D, 'n'));
  const za = b.z0 + (sides.includes('n') ? D : 0), zb = b.z1 - (sides.includes('s') ? D : 0);
  if (sides.includes('w')) fillRow(za, zb, [], (a, c) => mk(b.x0, a, b.x0 + D, c, 'w'));
  if (sides.includes('e')) fillRow(za, zb, [], (a, c) => mk(b.x1 - D, a, b.x1, c, 'e'));
}
for (const r of ROADS) {
  flat(G.asph, -HALF, r - AS, HALF, r + AS, -0.06, 6);
  for (const [a, b] of segs(AS)) flat(G.asph, r - AS, a, r + AS, b, -0.06, 6);
  for (const s of [-1, 1]) {
    const e = r + s * AS, f = r + s * SW, lo = Math.min(e, f), hi = Math.max(e, f), p0 = Math.min(r + s * 4.5, r + s * 5.7), p1 = Math.max(r + s * 4.5, r + s * 5.7);
    for (const [a, b] of segs(AS)) {
      flat(G.walk, a, lo, b, hi, 0.15, 2);
      if (s > 0) wall(G.curb, b, e, a, e, -0.06, 0.15, 1, 1); else wall(G.curb, a, e, b, e, -0.06, 0.15, 1, 1);
      flat(G.curb, a, Math.min(e, e + s * 0.32), b, Math.max(e, e + s * 0.32), 0.152);   // jaśniejszy wierzch krawężnika
      for (let t = a + 6; t + 8 <= b - 6; t += 13) {
        const front = x => (r === 0 && (s < 0 ? (Math.abs(x - 20) < 7 || Math.abs(x + 20) < 7) : Math.abs(x - 20) < 7)) || (r === -40 && s < 0 && Math.abs(x + 20) < 7);   // + butik   // wolne miejsce przed sklepikiem, domem i warsztatem
        if (!front(t + 4)) { flat(G.grass, t, p0, t + 8, p1, 0.17, 3); treeSpots.push([t + 4, (p0 + p1) / 2]); }
        if (!front(t + 10.5)) lampSpots.push({ x: t + 10.5, z: r + s * 7.7, dx: 0, dz: -s });
      }
    }
    for (const [a, b] of segs(SW)) {
      flat(G.walk, lo, a, hi, b, 0.15, 2);
      for (let t = a + 6; t + 8 <= b - 6; t += 13) { flat(G.grass, p0, t, p1, t + 8, 0.17, 3); treeSpots.push([(p0 + p1) / 2, t + 4]); lampSpots.push({ x: r + s * 7.7, z: t + 10.5, dx: -s, dz: 0 }); }
    }
    for (const [a, b] of segs(AS)) { if (s > 0) wall(G.curb, e, a, e, b, -0.06, 0.15, 1, 1); else wall(G.curb, e, b, e, a, -0.06, 0.15, 1, 1); flat(G.curb, Math.min(e, e + s * 0.32), a, Math.max(e, e + s * 0.32), b, 0.152); }
  }
  for (const [a, b] of segs(7.6)) for (let t = a + 1; t + 2 <= b - 1; t += 5) { flat(G.mark, t, r - 0.08, t + 2, r + 0.08, -0.05); flat(G.mark, r - 0.08, t, r + 0.08, t + 2, -0.05); }
}
for (const R of ROADS) for (const r of ROADS) for (const s of [-1, 1]) for (let k = 0; k < 8; k++) {
  const o = -AS + 0.35 + k * 0.95;
  flat(G.mark, Math.min(R + s * 4.6, R + s * 7.4), r + o, Math.max(R + s * 4.6, R + s * 7.4), r + o + 0.5, -0.05);
  flat(G.mark, R + o, Math.min(r + s * 4.6, r + s * 7.4), R + o + 0.5, Math.max(r + s * 4.6, r + s * 7.4), -0.05);
}
const parts = [];
function part(geo, color, px, py, pz, ry = 0, ox = 0, oy = 0, oz = 0) {
  geo.translate(ox, oy, oz); if (ry) geo.rotateY(ry); geo.translate(px, py, pz);
  const c = new THREE.Color(color), n = geo.attributes.position.count, arr = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { arr[i * 3] = c.r; arr[i * 3 + 1] = c.g; arr[i * 3 + 2] = c.b; }
  geo.setAttribute('color', new THREE.BufferAttribute(arr, 3)); parts.push(geo);
}
function car(x, z, ry, color) {
  const P_ = (g, c, ox, oy, oz) => part(g, c, x, 0.02, z, ry, ox, oy, oz);
  P_(new THREE.BoxGeometry(1.8, 0.72, 4.1), color, 0, 0.7, 0);
  P_(new THREE.BoxGeometry(1.6, 0.62, 2.1), 0x34465a, 0, 1.36, -0.2);
  P_(new THREE.BoxGeometry(1.66, 0.09, 1.95), color, 0, 1.7, -0.2);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) { const w = new THREE.CylinderGeometry(0.36, 0.36, 0.28, 12); w.rotateZ(Math.PI / 2); P_(w, 0x222222, sx * 0.86, 0.36, sz * 1.3); }
  for (const sx of [-1, 1]) { P_(new THREE.BoxGeometry(0.36, 0.16, 0.05), 0xfffbe6, sx * 0.6, 0.82, 2.06); P_(new THREE.BoxGeometry(0.36, 0.16, 0.05), 0xff4d4d, sx * 0.6, 0.86, -2.06); }
  const alongX = Math.abs(Math.sin(ry)) > 0.5;
  colliders.push(alongX ? { x0: x - 2.1, x1: x + 2.1, z0: z - 0.95, z1: z + 0.95, h: 1.8 } : { x0: x - 0.95, x1: x + 0.95, z0: z - 2.1, z1: z + 2.1, h: 1.8 });
}
function bench(x, z, ry) {
  part(new THREE.BoxGeometry(1.8, 0.08, 0.5), 0xb07a4a, x, 0.15, z, ry, 0, 0.5, 0); part(new THREE.BoxGeometry(1.8, 0.4, 0.07), 0xb07a4a, x, 0.15, z, ry, 0, 0.82, -0.24);
  for (const s of [-1, 1]) part(new THREE.BoxGeometry(0.08, 0.5, 0.45), 0x3d434b, x, 0.15, z, ry, s * 0.8, 0.25, 0);
}
const SHOP_POS = new THREE.Vector3(20, 0.15, -6.2), HOME_POS = new THREE.Vector3(-20, 0.15, -6.3), BOUT_POS = new THREE.Vector3(-20, 0.15, -46.3);
const E = [-HALF, ROADS[0] - SW, ROADS[0] + SW, ROADS[1] - SW, ROADS[1] + SW, ROADS[2] - SW, ROADS[2] + SW, HALF];
for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) {
  const b = { x0: E[i * 2], x1: E[i * 2 + 1], z0: E[j * 2], z1: E[j * 2 + 1] }, k = i + ',' + j;
  if (k === '2,1') perimeter(b, { s: [[14, 26]] });
  else if (k === '2,2') perimeter(b, { n: [[14, 26]] });
  else if (k === '1,1') perimeter(b, { s: [[-25, -15]] });
  else if (k === '1,0') perimeter(b, { s: [[-25, -15]] });   // Butik
  else if (k === '1,2') {   // park
    flat(G.grass, b.x0, b.z0, b.x1, b.z1, 0.15, 4);
    for (let t = b.x0 + 2; t <= b.x1 - 2; t += 4.6) treeSpots.push([t, b.z1 - 2]);
    for (let t = b.z0 + 5; t <= b.z1 - 6; t += 5.5) treeSpots.push([b.x0 + 2, t], [b.x1 - 2, t]);
    for (let q = 0; q < 90; q++) flowerSpots.push([rr(b.x0 + 3, b.x1 - 3), rr(b.z0 + 2, b.z1 - 3)]);
    part(new THREE.CylinderGeometry(2.3, 2.5, 0.6, 24), 0xd9d4ca, -24, 0.15, 21, 0, 0, 0.3, 0); part(new THREE.CylinderGeometry(2.05, 2.05, 0.05, 24), 0x6ec6f0, -24, 0.15, 21, 0, 0, 0.58, 0);
    part(new THREE.CylinderGeometry(0.3, 0.4, 1.6, 12), 0xd9d4ca, -24, 0.15, 21, 0, 0, 1.2, 0); part(new THREE.CylinderGeometry(0.85, 0.4, 0.3, 16), 0xd9d4ca, -24, 0.15, 21, 0, 0, 2.0, 0);
    circles.push({ x: -24, z: 21, r: 2.3 });
    bench(-13, 10.5, 0); bench(-28.5, 28, Math.PI / 2);
  } else if (k === '0,0') {   // ogród
    flat(G.grass, b.x0, b.z0, b.x1, b.z1, 0.15, 4);
    perimeter(b, {}, 'nw');
    for (let q = 0; q < 110; q++) flowerSpots.push([rr(b.x0 + 9, b.x1 - 1), rr(b.z0 + 9, b.z1 - 1)]);
    for (let t = b.x0 + 9.5; t < b.x1; t += 1.2) part(new THREE.BoxGeometry(0.1, 0.7, 0.1), 0xffffff, t, 0.15, b.z1 - 0.3, 0, 0, 0.35, 0);
    part(new THREE.BoxGeometry(b.x1 - b.x0 - 9, 0.08, 0.06), 0xffffff, (b.x0 + 9 + b.x1) / 2, 0.15, b.z1 - 0.3, 0, 0, 0.55, 0);
    treeSpots.push([b.x1 - 1.8, b.z0 + 10]);
  } else perimeter(b);
}
building(14, -18.5, 26, -8.5, 2, 'classic', 0xffdbe8);
for (let k = 0; k < 8; k++) mesh(box(1.5, 0.1, 1.7), k % 2 ? 0xffffff : 0xff6b9a, 14.75 + k * 1.5, 3.5, -7.75).rotation.x = 0.3;
mesh(box(2.2, 3.0, 0.15), 0x74c0fc, 20, 1.65, -8.45);
const sign = new THREE.Mesh(new THREE.PlaneGeometry(6, 1.4), new THREE.MeshBasicMaterial({ transparent: true, toneMapped: false, map: canvasTex(512, 128, x => {
  x.fillStyle = '#f06595'; x.beginPath(); x.roundRect(0, 0, 512, 128, 40); x.fill();
  x.fillStyle = '#fff'; x.font = 'bold 70px system-ui,sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('SKLEPIK', 200, 68);
  x.font = EMOJI_FONT(80); x.fillText('👗', 420, 70);
}) }));
sign.position.set(20, 5.0, -8.42); scene.add(sign);
const shopIcon = sprite('👗', 3.4); shopIcon.position.set(20, 10.5, -13); scene.add(shopIcon);
// ---------- wystrój sklepów (v0.9.3): widać je z daleka i każdy jest inny ----------
// Sklepik (różowy): chorągiewki, balony, donice z różami, wielka różowa sukienka na dachu
const pennants = (x0, x1, y, z, cols) => { for (let x = x0; x < x1 - 0.3; x += 0.6) { const g2 = new THREE.BufferGeometry(); g2.setAttribute('position', new THREE.Float32BufferAttribute([x, y, z, x + 0.5, y, z, x + 0.25, y - 0.5, z], 3)); g2.computeVertexNormals(); const m = new THREE.Mesh(g2, LM({ color: cols[Math.round(x / 0.6) % cols.length], side: THREE.DoubleSide })); scene.add(m); } rodP(V3(x0, y + 0.02, z), V3(x1, y + 0.02, z), 0.015, 0xffffff, 4); };
const balloons = (x, z, cols) => cols.forEach((c, i) => { const a = i / cols.length * Math.PI * 2, bx = x + Math.cos(a) * 0.35, bz = z + Math.sin(a) * 0.25, by = 3.2 + (i % 2) * 0.4; mesh(sph(0.32), c, bx, by, bz).scale.y = 1.2; rodP(V3(x, 1.2, z), V3(bx, by - 0.35, bz), 0.008, 0xffffff, 3); });
for (const x of [15.2, 24.8]) { mesh(cyl(0.38, 0.3, 0.6, 12), 0xffffff, x, 0.45, -7.9); mesh(sph(0.45), 0x51cf66, x, 1.05, -7.9); for (let k = 0; k < 5; k++) mesh(sph(0.12), 0xff6b9a, x + Math.cos(k) * 0.3, 1.25 + (k % 2) * 0.12, -7.9 + Math.sin(k) * 0.3); circles.push({ x, z: -7.9, r: 0.42 }); }
{ const dz = new THREE.Group(); dz.position.set(20, 7.3, -13.5); scene.add(dz); const bod = new THREE.Mesh(new THREE.ConeGeometry(1.5, 3.2, 20, 1, true), LM({ color: 0xff8fc8, side: THREE.DoubleSide })); bod.position.y = 0; dz.add(bod);
  const top = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.75, 1.1, 16), MAT(0xff6fb5)); top.position.y = 2.0; dz.add(top); for (const s of [-1, 1]) { const st = new THREE.Mesh(cyl(0.08, 0.08, 1.0, 6), MAT(0xff6fb5)); st.position.set(s * 0.38, 2.9, 0); dz.add(st); }
  const bowk = new THREE.Mesh(sph(0.3), MAT(0xffffff)); bowk.position.set(0, 1.45, 0.8); bowk.scale.set(1.6, 0.8, 0.5); dz.add(bowk); window.__shopDress = dz; }
// Butik (lawendowo-miętowy ze złotem): budynek, markiza w paski, szyld, złota korona na dachu, girlanda gwiazdek, latarenki
building(-25, -58.5, -15, -48.5, 2, 'modern', 0xe5dbff);
for (let k = 0; k < 7; k++) mesh(box(1.45, 0.1, 1.7), k % 2 ? 0xffffff : 0x9775fa, -24.35 + k * 1.45, 3.5, -47.75).rotation.x = 0.3;
mesh(box(2.2, 3.0, 0.15), 0x63e6be, -20, 1.65, -48.45);
for (const x of [-23.2, -16.8]) mesh(box(2.4, 2.2, 0.1), 0xd0ebff, x, 1.9, -48.45);   // witryny
const bsign = new THREE.Mesh(new THREE.PlaneGeometry(6, 1.4), new THREE.MeshBasicMaterial({ transparent: true, toneMapped: false, map: canvasTex(512, 128, x => {
  const gr = x.createLinearGradient(0, 0, 512, 0); gr.addColorStop(0, '#9775fa'); gr.addColorStop(1, '#63e6be'); x.fillStyle = gr; x.beginPath(); x.roundRect(0, 0, 512, 128, 40); x.fill();
  x.strokeStyle = '#ffd43b'; x.lineWidth = 8; x.beginPath(); x.roundRect(6, 6, 500, 116, 36); x.stroke();
  x.fillStyle = '#fff'; x.font = 'bold 76px system-ui,sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('BUTIK', 210, 68);
  x.font = EMOJI_FONT(80); x.fillText('👑', 420, 70);
}) }));
bsign.position.set(-20, 5.0, -48.42); scene.add(bsign);
const boutIcon = sprite('👑', 3.4); boutIcon.position.set(-20, 11.5, -53); scene.add(boutIcon);
{ const cr = new THREE.Group(); cr.position.set(-20, 7.6, -53.5); scene.add(cr); cr.add(new THREE.Mesh(new THREE.CylinderGeometry(1.5, 1.6, 0.9, 20, 1, true), LM({ color: 0xffd43b, side: THREE.DoubleSide, emissive: 0x5c4300 })));
  for (let i = 0; i < 7; i++) { const a = i / 7 * Math.PI * 2, sp = new THREE.Mesh(cone(0.32, 0.9, 6), LM({ color: 0xffd43b, emissive: 0x5c4300 })); sp.position.set(Math.cos(a) * 1.5, 0.85, Math.sin(a) * 1.5); cr.add(sp);
    const gem = new THREE.Mesh(sph(0.16), MAT([0xff6b9a, 0x74c0fc, 0x63e6be][i % 3])); gem.position.set(Math.cos(a) * 1.62, 0, Math.sin(a) * 1.62); cr.add(gem); } window.__boutCrown = cr; }
for (const x of [-24.6, -15.4]) { pcylM(x); }
function pcylM(x) { mesh(cyl(0.06, 0.06, 2.6, 8), 0x343a40, x, 1.45, -47.9); const lamp = mesh(sph(0.22), 0xfff3bf, x, 2.85, -47.9, scene, { emissive: 0xffd43b }); circles.push({ x, z: -47.9, r: 0.2 }); }
const bring = mesh(torus(1.8, 0.14), new THREE.MeshBasicMaterial({ color: 0xb197fc, toneMapped: false }), BOUT_POS.x, 0.22, BOUT_POS.z); bring.rotation.x = Math.PI / 2;
const bringIn = new THREE.Mesh(GEO('blob', () => new THREE.CircleGeometry(1, 20)), new THREE.MeshBasicMaterial({ color: 0xe5dbff, transparent: true, opacity: 0.55, depthWrite: false, toneMapped: false }));
bringIn.rotation.x = -Math.PI / 2; bringIn.position.set(BOUT_POS.x, 0.2, BOUT_POS.z); bringIn.scale.setScalar(1.7); scene.add(bringIn);

building(-25, -17.5, -15, -8.5, 3, 'classic', 0xf7bfd0);
mesh(box(1.8, 2.8, 0.15), 0xc08552, -20, 1.55, -8.45);
const hs = sprite('❤️', 2.6); hs.position.set(-20, 13.5, -13); scene.add(hs);
// warsztat samochodowy (brama od strony ulicy, czyli od -z)
const GARAGE_POS = new THREE.Vector3(20, 0.15, 6.2);
building(14, 8.5, 26, 18.5, 2, 'modern', 0xcfe0f5);
const gdoor = new THREE.Mesh(new THREE.PlaneGeometry(7, 3.2), LM({ map: canvasTex(256, 128, x => {
  x.fillStyle = '#9aa2ab'; x.fillRect(0, 0, 256, 128); x.fillStyle = '#7f8790'; for (let i = 6; i < 128; i += 12) x.fillRect(0, i, 256, 3);
  x.fillStyle = '#ffd43b'; x.fillRect(0, 0, 256, 6); x.fillStyle = '#343a40'; for (let i = 0; i < 256; i += 24) x.fillRect(i, 0, 12, 6);
}) }));
gdoor.position.set(20, 1.6, 8.44); gdoor.rotation.y = Math.PI; scene.add(gdoor);
const gsign = new THREE.Mesh(new THREE.PlaneGeometry(6, 1.4), new THREE.MeshBasicMaterial({ transparent: true, toneMapped: false, map: canvasTex(512, 128, x => {
  x.fillStyle = '#1c7ed6'; x.beginPath(); x.roundRect(0, 0, 512, 128, 40); x.fill();
  x.fillStyle = '#fff'; x.font = 'bold 66px system-ui,sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('WARSZTAT', 210, 68);
  x.font = EMOJI_FONT(78); x.fillText('🔧', 440, 70);
}) }));
gsign.position.set(20, 4.9, 8.43); gsign.rotation.y = Math.PI; scene.add(gsign);
const garageIcon = sprite('🔧', 3.2); garageIcon.position.set(20, 10, 13.5); scene.add(garageIcon);
function trampoline(x, z) {
  const g = new THREE.Group(); g.position.set(x, 0.15, z); scene.add(g);
  mesh(cyl(1.7, 1.7, 0.3, 24), 0x4dabf7, 0, 0.15, 0, g);
  const top = mesh(cyl(1.45, 1.45, 0.06, 24), 0xff6b9a, 0, 0.32, 0, g);
  castAll(g); trampolines.push({ x, z, top, boing: 0 });
}
trampoline(-25, 14); trampoline(-15, 14); trampoline(-20, 25);
['#ff6b6b', '#ffa94d', '#ffe066', '#69db7c', '#4dabf7', '#9775fa'].forEach((c, i) => mesh(torus(8.4 - i * 0.42, 0.22, Math.PI), new THREE.Color(c).getHex(), 0, 0.02, -24).castShadow = true);
const puddles = [[8.5, 6.4], [-6.3, -20], [-27, 28], [-12, 28], [-46.3, 20]].map(([x, z]) => {
  const m = mesh(GEO('blob', () => new THREE.CircleGeometry(1, 20)), 0x7d6352, x, 0.165, z); m.rotation.x = -Math.PI / 2; m.scale.set(1.8, 1.3, 1); m.receiveShadow = true;
  const s = mesh(GEO('blob', () => new THREE.CircleGeometry(1, 20)), 0x9fb7c9, x - 0.3, 0.17, z - 0.2); s.rotation.x = -Math.PI / 2; s.scale.set(0.8, 0.45, 1);
  return { x, z };
});
const puddleAt = (x, z) => puddles.some(p => (p.x - x) ** 2 / 3.24 + (p.z - z) ** 2 / 1.69 < 1);
for (const r of ROADS) for (const s of [-1, 1]) for (const [a, b] of segs(AS)) {
  if (rand() < 0.55) { const t = rr(a + 9, b - 9); if (!(r === 0 && s < 0 && ((t > 10 && t < 30) || (t > -29 && t < -11))) && !(r === 0 && s > 0 && t < 28 && t > -2)) car(t, r + s * 3, s > 0 ? -Math.PI / 2 : Math.PI / 2, pickS([0xe03131, 0xfcc419, 0x228be6, 0x63e6be, 0xf783ac, 0xff922b, 0xf1f3f5, 0x845ef7])); }
  if (rand() < 0.45) { const t = rr(a + 9, b - 9); car(r + s * 3, t, s > 0 ? 0 : Math.PI, pickS([0xe03131, 0xfcc419, 0x228be6, 0x63e6be, 0xf783ac, 0xff922b, 0xf1f3f5])); }
}
for (const l of lampSpots) {
  const ry = Math.atan2(l.dx, l.dz);
  part(new THREE.CylinderGeometry(0.07, 0.1, 5.6, 8), 0x3d434b, l.x, 0.15, l.z, 0, 0, 2.8, 0);
  part(new THREE.BoxGeometry(0.08, 0.08, 1.3), 0x3d434b, l.x, 0.15, l.z, ry, 0, 5.55, 0.6);
  part(new THREE.BoxGeometry(0.34, 0.14, 0.6), 0xfff3c4, l.x, 0.15, l.z, ry, 0, 5.45, 1.2);
  circles.push({ x: l.x, z: l.z, r: 0.2 });
}
for (const r of ROADS) for (const s of [-1, 1]) {
  if (r !== 0) part(new THREE.BoxGeometry(1.2, 1.3, 2 * SW), 0x3f8f3a, s * (HALF + 0.6), 0, r, 0, 0, 0.65, 0);   // ulica z = 0: tor gokartowy i rynek
  if (r !== 0 && !(r === 40 && s > 0)) part(new THREE.BoxGeometry(2 * SW, 1.3, 1.2), 0x3f8f3a, r, 0, s * (HALF + 0.6), 0, 0, 0.65, 0);   // od południa ulica x = 0 prowadzi na plac zabaw, ulica x = 40 do sklepu i na górę
}
for (let i = 0; i < 40; i++) {   // panorama dalszego miasta za mgłą
  const a = i / 40 * Math.PI * 2 + rr(-0.04, 0.04), d = rr(85, 130), cx = Math.cos(a) * d, cz = Math.sin(a) * d, w = rr(9, 18), dp = rr(9, 18);
  const bx0 = cx - w / 2, bx1 = cx + w / 2, bz0 = cz - dp / 2, bz1 = cz + dp / 2;   // tu stoją nowe dzielnice
  if ((bx1 > -40 && bx0 < 40 && bz1 > HALF && bz0 < 122) || (bx1 > 56 && bz1 > -62 && bz0 < 62) || (bx0 < -56 && bz1 > -62 && bz0 < 62) || (bz0 < -56 && bx1 > -78 && bx0 < 78) || (bx1 > 20 && bz1 > 56)) continue;   // ostatni warunek: osiedle ze sklepem i górą
  building(cx - w / 2, cz - dp / 2, cx + w / 2, cz + dp / 2, 4 + Math.floor(rand() * 8), pickS(['classic', 'modern', 'brick']), pickS(FACADE)); colliders.pop();
}

// ================= PLAC ZABAW: nowa dzielnica za miastem (wjazd ulicą x = 0 na południe) =================
// wieża z windą (12 pięter) i dwie spiralne zjeżdżalnie (zwykła + z wyrzutnią do basenu z kulkami),
// huśtawki, piaskownica i 4 domki na drzewach połączone mostkami z przeszkodami, na końcu zjeżdżalnia
const PG = { x0: -30, x1: 30, z0: HALF, z1: 112 }, TH = 4.5, TOP = 30, TW = { x: 16, z: 94 }, PITCH = 9, SR = 8.5;
const plats = [], rides = [], swings = [], ballPits = [], ladders = [];
const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
// chorągiewki i balony przed sklepami (tu, bo potrzebują V3 / rodP)
pennants(14.2, 25.8, 4.6, -8.2, [0xff6b9a, 0xffffff, 0xffd43b, 0x74c0fc]);
balloons(16.4, -7.8, [0xff8fc8, 0xffffff, 0xff6b9a, 0xffc9de]); balloons(23.6, -7.8, [0xff8fc8, 0xffd43b, 0xff6b9a, 0xffffff]);
pennants(-24.8, -15.2, 4.6, -48.2, [0x9775fa, 0x63e6be, 0xffd43b, 0xffffff]);

const pb = (w, h, d, c, x, y, z, ry = 0) => part(new THREE.BoxGeometry(w, h, d), c, x, y, z, ry);
const pcyl = (r1, r2, h, c, x, y, z, seg = 10) => part(new THREE.CylinderGeometry(r1, r2, h, seg), c, x, y, z);
function rodP(a, b, r, c, seg = 8) { const d = b.clone().sub(a), g = new THREE.CylinderGeometry(r, r, d.length(), seg); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(V3(0, 1, 0), d.normalize())); part(g, c, (a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2); }
const yc = (x0, x1, z0, z1, y0, y1, extra = {}) => { const c = { x0, x1, z0, z1, y0, y1, h: y1, ...extra }; colliders.push(c); return c; };
const vcMat = LM({ vertexColors: true });
function vcMesh(items) {   // [[geometria, kolor, x, y, z, obrótX]] → jedna siatka (mniej wywołań rysowania)
  const gs = items.map(([geo, c, x, y, z, rx]) => { const g = geo.clone(); if (rx) g.rotateX(rx); g.translate(x, y, z); const col = new THREE.Color(c), n = g.attributes.position.count, arr = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { arr[i * 3] = col.r; arr[i * 3 + 1] = col.g; arr[i * 3 + 2] = col.b; } g.setAttribute('color', new THREE.BufferAttribute(arr, 3)); return g; });
  const m = new THREE.Mesh(mergeGeometries(gs), vcMat); m.castShadow = true; return m;
}
const plat = (x0, x1, z0, z1, top) => { const p = { x0, x1, z0, z1, top }; plats.push(p); return p; };
function groundAt(x, z, y) {   // grunt pod stopami z uwzględnieniem podestów (wieża, domki, mostki, winda)
  let g = groundY(x, z);
  for (const p of plats) if (!p.off && x > p.x0 && x < p.x1 && z > p.z0 && z < p.z1 && p.top <= y + 0.3 && p.top > g) g = p.top;
  return g;
}
const lastOK = { x: 11, z: 1.6 };
const inWorld = (x, z) => ZONES.some(q => x > q.x0 && x < q.x1 && z > q.z0 && z < q.z1);
function clampWorld(p) {   // miasto + dzielnice; poza nimi wracamy do ostatniego dobrego miejsca (osobno w osi x i z, żeby ślizgać się po brzegu)
  if (inWorld(p.x, p.z)) { lastOK.x = p.x; lastOK.z = p.z; return; }
  if (inWorld(p.x, lastOK.z)) p.z = lastOK.z; else if (inWorld(lastOK.x, p.z)) p.x = lastOK.x; else { p.x = lastOK.x; p.z = lastOK.z; }
}
// poręcz (słupki + belki) i niewidzialna ścianka działająca tylko na tej wysokości
function railing(ax, az, bx, bz, y, c = 0xffffff, h = 1.0) {
  const L = Math.hypot(bx - ax, bz - az), n = Math.max(1, Math.round(L / 0.8));
  for (let i = 0; i <= n; i++) { const k = i / n; pcyl(0.045, 0.045, h, c, ax + (bx - ax) * k, y + h / 2, az + (bz - az) * k, 6); }
  rodP(V3(ax, y + h, az), V3(bx, y + h, bz), 0.06, c); rodP(V3(ax, y + h * 0.5, az), V3(bx, y + h * 0.5, bz), 0.035, c);
  yc(Math.min(ax, bx) - 0.1, Math.max(ax, bx) + 0.1, Math.min(az, bz) - 0.1, Math.max(az, bz) + 0.1, y - 0.3, y + h + 0.3);
}
// rynna zjeżdżalni (otwarta półrura) wzdłuż krzywej; paski co 2,5 m dają poczucie prędkości
function chuteGeo(curve, cA, cB, rs = 0.62) {
  const len = curve.getLength(), n = Math.ceil(len / 0.45), K = 11, pos = [], col = [], idx = [], up = V3(0, 1, 0), T = V3(0, 0, 0), S = V3(0, 0, 0), U = V3(0, 0, 0), p = V3(0, 0, 0);
  const ca = new THREE.Color(cA), cb = new THREE.Color(cB);
  for (let i = 0; i <= n; i++) {
    const u = i / n; curve.getPointAt(u, p); curve.getTangentAt(u, T);
    S.crossVectors(T, up); if (S.lengthSq() < 1e-6) S.set(1, 0, 0); S.normalize(); U.crossVectors(S, T).normalize();
    const c = Math.floor(u * len / 2.5) % 2 ? ca : cb;
    for (let k = 0; k < K; k++) { const f = -2 + 4 * k / (K - 1), sx = Math.sin(f) * rs, uy = rs - Math.cos(f) * rs;
      pos.push(p.x + S.x * sx + U.x * uy, p.y + S.y * sx + U.y * uy, p.z + S.z * sx + U.z * uy); col.push(c.r, c.g, c.b); }
  }
  for (let i = 0; i < n; i++) for (let k = 0; k < K - 1; k++) { const q = i * K + k; idx.push(q, q + K, q + 1, q + K, q + K + 1, q + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
}
const chuteMat = nearFade(LM({ vertexColors: true, side: THREE.DoubleSide }));
function addRide(pts, o) {
  const curve = new THREE.CatmullRomCurve3(pts, false, 'centripetal'); curve.arcLengthDivisions = Math.max(300, pts.length * 10);
  const m = new THREE.Mesh(chuteGeo(curve, o.cA, o.cB), chuteMat); m.castShadow = m.receiveShadow = true; scene.add(m);
  const len = curve.getLength(), samples = [];
  for (let d = 0; d < len - 1; d += 0.6) samples.push({ d, u: d / len, p: curve.getPointAt(d / len) });
  const r = { curve, len, samples, E: pts[0].clone(), vmin: o.vmin || 3, vmax: o.vmax || 11, v0: o.v0 || 3.5, launch: o.launch, lines: o.lines };
  rides.push(r); return r;
}
function ballPit(x, z, w, d) {
  pb(w, 0.1, d, 0x4dabf7, x, 0.2, z);
  [[w + 0.3, d / 2], [w + 0.3, -d / 2]].forEach(([ww, oz], i) => pb(ww, 0.5, 0.3, i ? 0xff6b9a : 0xffd43b, x, 0.4, z + oz));
  [[d, w / 2], [d, -w / 2]].forEach(([dd, ox], i) => pb(0.3, 0.5, dd, i ? 0x69db7c : 0x9775fa, x + ox, 0.4, z));
  const list = []; for (let i = 0; i < Math.round(w * d * 7); i++) list.push([x + rr(-w / 2 + 0.25, w / 2 - 0.25), rr(0.3, 0.58), z + rr(-d / 2 + 0.25, d / 2 - 0.25)]);
  instanced(GEO('ball', () => new THREE.SphereGeometry(0.16, 8, 6)), MAT(0xffffff), list, () => pickS(RAINBOW_PG));
  ballPits.push({ x0: x - w / 2, x1: x + w / 2, z0: z - d / 2, z1: z + d / 2 });
}
const BALL_PAL = [0xff6b6b, 0xffd43b, 0x74c0fc, 0xff8fc8, 0x8ce99a, 0xb197fc];
const RAINBOW_PG = [0xff6b6b, 0xffa94d, 0xffe066, 0x69db7c, 0x4dabf7, 0x9775fa, 0xff8fd1];
const pitAt = (x, z) => ballPits.find(b => x > b.x0 && x < b.x1 && z > b.z0 && z < b.z1);
function pitSplash() { SFX.balls(); burst(tmpV.copy(P.pos).setY(P.pos.y + 0.4), 45, RAINBOW_PG, 7, 7); say(pick(['Hurra! Basen z kulkami!', 'Plum! Ale miękko!', 'Hihi! Kuleczki!']), true); }

// teren, alejka, płot i brama
flat(G.grass, PG.x0, PG.z0, PG.x1, PG.z1, 0.15, 4);
flat(G.walk, -3.2, HALF, 3.2, 75, 0.16, 2);
wall(G.curb, AS, HALF, -AS, HALF, -0.06, 0.15, 1, 1);
const FENCE = [0xff8fc8, 0xffd43b, 0x74c0fc, 0x8ce99a, 0xb197fc];
function fence(ax, az, bx, bz) {
  const L = Math.hypot(bx - ax, bz - az), n = Math.round(L / 0.9), ry = Math.atan2(bx - ax, bz - az) + Math.PI / 2;
  for (let i = 0; i <= n; i++) { const k = i / n; pb(0.16, 1.0, 0.08, FENCE[i % 5], ax + (bx - ax) * k, 0.65, az + (bz - az) * k, ry); }
  rodP(V3(ax, 0.95, az), V3(bx, 0.95, bz), 0.05, 0xffffff); rodP(V3(ax, 0.45, az), V3(bx, 0.45, bz), 0.05, 0xffffff);
  colliders.push({ x0: Math.min(ax, bx) - 0.2, x1: Math.max(ax, bx) + 0.2, z0: Math.min(az, bz) - 0.2, z1: Math.max(az, bz) + 0.2, h: 1.2 });
}
fence(PG.x0, HALF, PG.x0, PG.z1); fence(PG.x1, HALF, PG.x1, PG.z1); fence(PG.x0, PG.z1, PG.x1, PG.z1);
for (const sx of [-1, 1]) { pb(0.7, 4.2, 0.7, 0xff6b9a, sx * 4.6, 2.25, 68); part(new THREE.SphereGeometry(0.5, 14, 10), 0xffd43b, sx * 4.6, 4.75, 68); circles.push({ x: sx * 4.6, z: 68, r: 0.45 }); }
pb(9.9, 0.8, 0.7, 0x74c0fc, 0, 4.1, 68);
const pgSign = new THREE.Mesh(new THREE.PlaneGeometry(7, 1.6), new THREE.MeshBasicMaterial({ transparent: true, toneMapped: false, map: canvasTex(512, 128, x => {
  x.fillStyle = '#9775fa'; x.beginPath(); x.roundRect(0, 0, 512, 128, 40); x.fill();
  x.fillStyle = '#fff'; x.font = 'bold 62px system-ui,sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('PLAC ZABAW', 214, 68);
  x.font = EMOJI_FONT(78); x.fillText('🛝', 450, 70);
}) }));
pgSign.position.set(0, 5.4, 67.55); pgSign.rotation.y = Math.PI; scene.add(pgSign);
for (let z = 70; z <= 108; z += 6.5) { if (z < 72 || z > 96) treeSpots.push([-28.2, z]); if (z < 84 || z > 104) treeSpots.push([28.2, z]); }
for (let x = -22; x <= 22; x += 7) if (Math.abs(x - 16) > 9) treeSpots.push([x, 110.2]);
bench(-5.2, 70, Math.PI / 2); bench(5.2, 72, -Math.PI / 2); bench(8, 108.8, Math.PI);
for (let q = 0; q < 70; q++) { const fx = rr(PG.x0 + 1.5, PG.x1 - 1.5), fz = rr(HALF + 2, PG.z1 - 1.5); if (Math.abs(fx) > 4 && (fx < -27 || fx > 26 || fz > 107 || (fz < 71 && Math.abs(fx) < 14))) flowerSpots.push([fx, fz]); }

// ---------- wieża: 12 kolorowych pięter, winda w szklanym szybie, taras na dachu ----------
const TCOL = [0xff8fc8, 0xffd43b, 0x74c0fc, 0x8ce99a, 0xb197fc, 0xffa94d];
for (let f = 0; f < 12; f++) {
  const y0 = f * 2.5; pb(6, 2.5, 6, TCOL[f % 6], TW.x, y0 + 1.25, TW.z); pb(6.3, 0.2, 6.3, 0xffffff, TW.x, y0 + 2.45, TW.z);
  for (const o of [-1.4, 1.4]) { pb(0.06, 1.2, 1.1, 0x3b5673, TW.x + 3.02, y0 + 1.3, TW.z + o); pb(0.06, 1.2, 1.1, 0x3b5673, TW.x - 3.02, y0 + 1.3, TW.z + o); pb(1.1, 1.2, 0.06, 0x3b5673, TW.x + o, y0 + 1.3, TW.z + 3.02); }
}
yc(TW.x - 3, TW.x + 3, TW.z - 3, TW.z + 3, -1, TOP - 0.3);
// taras: dach wieży + szyb windy (dziura) + dwa wysunięte pomosty do zjeżdżalni
const DECK = [[12, 14.5, 87.5, 98.5], [17.5, 20, 87.5, 98.5], [14.5, 17.5, 87.5, 88], [14.5, 17.5, 91, 98.5], [20, 25.3, 90.5, 93], [6.7, 12, 95, 97.5]];
for (const [x0, x1, z0, z1] of DECK) { pb(x1 - x0, 0.3, z1 - z0, 0xf3d9b1, (x0 + x1) / 2, TOP - 0.15, (z0 + z1) / 2); plat(x0, x1, z0, z1, TOP); }
for (const [ax, az, bx, bz] of [[12, 87.5, 20, 87.5], [12, 98.5, 20, 98.5], [20, 87.5, 20, 90.5], [20, 93, 20, 98.5], [12, 87.5, 12, 95], [12, 97.5, 12, 98.5],
  [20, 90.5, 25.3, 90.5], [20, 93, 23.8, 93], [25.3, 90.5, 25.3, 93], [6.7, 97.5, 12, 97.5], [8.2, 95, 12, 95], [6.7, 95, 6.7, 97.5]]) railing(ax, az, bx, bz, TOP, 0xff6b9a, 1.1);
for (const [ax, az, bx, bz] of [[19, 91.8, 23, 91.8], [13, 96.2, 9, 96.2]]) rodP(V3(ax, TOP - 4, az), V3(bx, TOP - 0.3, bz), 0.12, 0xffffff);   // zastrzały pod pomostami
rodP(V3(19.5, TOP, 98), V3(19.5, TOP + 6, 98), 0.06, 0xffffff);
const towerFlag = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 1.4), MAT(0xff6b9a, { side: THREE.DoubleSide })); towerFlag.position.set(18.4, TOP + 5.2, 98); scene.add(towerFlag);
const towerIcon = sprite('🛝', 5); towerIcon.position.set(TW.x, TOP + 9, TW.z); scene.add(towerIcon);
// szyb windy (północna ściana wieży) i kabina
for (const [x, z] of [[14.5, 88], [17.5, 88], [14.5, 91], [17.5, 91]]) pcyl(0.15, 0.15, TOP, 0xf06595, x, TOP / 2, z, 8);
yc(14.3, 14.5, 88, 91, -1, TOP - 0.35); yc(17.5, 17.7, 88, 91, -1, TOP - 0.35);
const glassG = mergeGeometries([new THREE.BoxGeometry(0.05, TOP, 3), new THREE.BoxGeometry(0.05, TOP, 3), new THREE.BoxGeometry(3, TOP - 3, 0.05)].map((g, i) => g.translate(i === 0 ? 14.5 : i === 1 ? 17.5 : 16, i === 2 ? (TOP + 3) / 2 : TOP / 2, i === 2 ? 88 : 89.5)));
const shaftGlass = new THREE.Mesh(glassG, LM({ color: 0xa5d8ff, transparent: true, opacity: 0.28, depthWrite: false })); scene.add(shaftGlass);
const elev = { y: 0.25, target: 0.25, moving: false, onT: 0, needLeave: false, x0: 14.5, x1: 17.5, z0: 88, z1: 91, g: new THREE.Group() };
elev.plat = plat(14.55, 17.45, 88.05, 90.95, 0.25);
elev.gates = [yc(14.5, 17.5, 87.95, 88.05, TOP - 0.3, TOP + 1.4), yc(14.5, 17.5, 90.95, 91.05, TOP - 0.3, TOP + 1.4), yc(14.45, 14.55, 88, 91, TOP - 0.3, TOP + 1.4), yc(17.45, 17.55, 88, 91, TOP - 0.3, TOP + 1.4)];
elev.g.add(vcMesh([[box(2.9, 0.2, 2.9), 0xffffff, 0, -0.1, 0], [box(3.0, 0.15, 3.0), 0xf06595, 0, 2.55, 0], ...[[-1, -1], [-1, 1], [1, -1], [1, 1]].map(([sx, sz]) => [cyl(0.06, 0.06, 2.5, 6), 0xf06595, sx * 1.38, 1.25, sz * 1.38])]));
elev.g.position.set(16, 0.25, 89.5); scene.add(elev.g);
const liftIcon = sprite('🛗', 2.2); liftIcon.position.set(16, 4.2, 87.4); scene.add(liftIcon);

// ---------- dwie spiralne zjeżdżalnie wokół wieży (przeplatają się, 4,5 m odstępu) ----------
function spiralPts(th0) {
  const pts = [], turns = (TOP - 1 - 1.2) / PITCH;
  for (let a = 0; a <= turns * Math.PI * 2 + 1e-6; a += Math.PI / 16) { const th = th0 + a; pts.push(V3(TW.x + SR * Math.cos(th), TOP - 1 - a / (Math.PI * 2) * PITCH, TW.z + SR * Math.sin(th))); }
  return pts;
}
const tailDir = pts => { const a = pts[pts.length - 2], b = pts[pts.length - 1]; return V3(b.x - a.x, 0, b.z - a.z).normalize(); };
{ // różowa: zwykła, kończy się łagodnym wyjazdem
  const pts = [V3(24.5, TOP + 0.05, 91.2), V3(24.5, TOP - 0.35, 92.7), ...spiralPts(0)], e = pts[pts.length - 1], d = tailDir(pts);
  pts.push(e.clone().addScaledVector(d, 2).setY(0.75), e.clone().addScaledVector(d, 4).setY(0.42), e.clone().addScaledVector(d, 6).setY(0.3));
  addRide(pts, { cA: 0xff6fb5, cB: 0xffb3d9, vmax: 12, lines: ['Wiiii! Zjeżdżamy!', 'Ale długa zjeżdżalnia!', 'Wiiiii! Kręci się!'] });
}
let launchRide;
{ // niebieska: na końcu wyrzutnia, która wystrzeliwuje do basenu z kulkami
  const pts = [V3(7.5, TOP + 0.05, 96.8), V3(7.5, TOP - 0.35, 95.3), ...spiralPts(Math.PI)], e = pts[pts.length - 1], d = tailDir(pts);
  pts.push(e.clone().addScaledVector(d, 2).setY(0.85), e.clone().addScaledVector(d, 3.6).setY(0.8), e.clone().addScaledVector(d, 4.8).setY(1.05), e.clone().addScaledVector(d, 5.6).setY(1.5));
  launchRide = addRide(pts, { cA: 0x339af0, cB: 0x99e9f2, vmax: 12, launch: [9, 12.5], lines: ['Wiiii! Ta ma wyrzutnię!', 'Trzymaj się! Zaraz polecimy!'] });
  const lip = pts[pts.length - 1], sg = new THREE.Group(); sg.position.set(lip.x, 0.15, lip.z); scene.add(sg);
  sg.add(vcMesh([[cyl(0.7, 0.8, 0.3, 16), 0xfa5252, 0, 0.15, 0]])); const coil = vcMesh([...[0, 1, 2, 3, 4].map(i => [torus(0.4, 0.05), 0xadb5bd, 0, 0.12 + i * 0.16, 0, Math.PI / 2]), [cyl(0.6, 0.6, 0.1, 16), 0xffd43b, 0, 0.95, 0]]);
  coil.position.y = 0.3; sg.add(coil); circles.push({ x: lip.x, z: lip.z, r: 0.8, h: 1.4 });   // h: wyżej (w locie) sprężyna nie zatrzymuje
  launchRide.spring = { m: coil, boing: 0 };
  // gdzie wyląduje: tam basen z kulkami (i diamencik w połowie lotu)
  const [vh, vy] = launchRide.launch, tf = (vy + Math.sqrt(vy * vy + 52 * (lip.y - 0.15))) / 26, ta = vy / 26;
  launchRide.land = V3(lip.x + d.x * vh * tf, 0.15, lip.z + d.z * vh * tf);
  launchRide.gem = V3(lip.x + d.x * vh * ta, lip.y + vy * vy / 52 + 1.1, lip.z + d.z * vh * ta);
  ballPit(Math.round(launchRide.land.x * 2) / 2, Math.round(launchRide.land.z * 2) / 2 - 0.5, 6.5, 7);
}
for (let k = 0; k < 4; k++) {   // słupy nośne z ramionami pod każdym zakrętem
  const th = Math.PI / 8 + k * Math.PI / 2, px = TW.x + 9.6 * Math.cos(th), pz = TW.z + 9.6 * Math.sin(th);
  pcyl(0.18, 0.24, TOP - 0.5, 0xf8f9fa, px, (TOP - 0.5) / 2, pz, 8); circles.push({ x: px, z: pz, r: 0.3 });
  for (const th0 of [0, Math.PI]) for (let dd = ((th - th0) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2); ; dd += Math.PI * 2) {
    const y = TOP - 1 - dd / (Math.PI * 2) * PITCH; if (y < 1.6) break;
    rodP(V3(TW.x + 9.0 * Math.cos(th), y + 0.25, TW.z + 9.0 * Math.sin(th)), V3(px, y + 0.25, pz), 0.07, 0xadb5bd, 6);
  }
}

// ---------- domki na drzewach: drabinka → mostek z kłodami → mostek z dziurą → chwiejny mostek z beczką → zjeżdżalnia ----------
const HS = 2.2, HOUSES = [[-24, 76, 0xff8fc8, { n: 0.7, s: 1.25 }], [-24, 92, 0x8ce99a, { n: 1.25, e: 1.25 }], [-10, 92, 0xb197fc, { w: 1.25, n: 1.25 }], [-10, 76, 0xffd43b, { s: 1.25, e: 0.8 }]];
function hwall(ax, az, bx, bz) {
  if (Math.hypot(bx - ax, bz - az) < 0.05) return;
  const alongX = Math.abs(bx - ax) > Math.abs(bz - az);
  pb(alongX ? Math.abs(bx - ax) : 0.14, 1.0, alongX ? 0.14 : Math.abs(bz - az), 0xd9a066, (ax + bx) / 2, TH + 0.5, (az + bz) / 2);
  yc(Math.min(ax, bx) - 0.08, Math.max(ax, bx) + 0.08, Math.min(az, bz) - 0.08, Math.max(az, bz) + 0.08, TH - 0.3, TH + 1.3);
}
for (const [hx, hz, rc, open] of HOUSES) {
  pb(2 * HS + 0.2, 0.3, 2 * HS + 0.2, 0xb07a4a, hx, TH - 0.15, hz); plat(hx - HS, hx + HS, hz - HS, hz + HS, TH);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    const lx = hx + sx * (HS - 0.25), lz = hz + sz * (HS - 0.25);
    pcyl(0.14, 0.16, TH, 0x8a5a36, lx, TH / 2, lz, 8); yc(lx - 0.18, lx + 0.18, lz - 0.18, lz + 0.18, -1, TH - 0.35);
    pcyl(0.09, 0.09, 2.5, 0x8a5a36, hx + sx * (HS - 0.1), TH + 1.25, hz + sz * (HS - 0.1), 6);
  }
  const rf = new THREE.ConeGeometry(HS * 1.6, 1.8, 4); rf.rotateY(Math.PI / 4); part(rf, rc, hx, TH + 3.4, hz);
  // ściany z otworami na mostki / drabinkę / zjeżdżalnię
  const edge = (w, ax, az, bx, bz, cx, cz, alongX) => { if (!w) return hwall(ax, az, bx, bz); if (alongX) { hwall(ax, az, cx - w, cz); hwall(cx + w, cz, bx, bz); } else { hwall(ax, az, cx, cz - w); hwall(cx, cz + w, bx, bz); } };
  edge(open.n, hx - HS, hz - HS, hx + HS, hz - HS, hx, hz - HS, true); edge(open.s, hx - HS, hz + HS, hx + HS, hz + HS, hx, hz + HS, true);
  edge(open.w, hx - HS, hz - HS, hx - HS, hz + HS, hx - HS, hz, false); edge(open.e, hx + HS, hz - HS, hx + HS, hz + HS, hx + HS, hz, false);
}
for (const [tx, tz, hx, hz] of [[-27.7, 76, -26.2, 76], [-27.7, 92, -26.2, 92], [-10, 95.7, -10, 94.2], [-10, 72.2, -10, 73.8]]) {   // drzewa, na których „siedzą” domki
  pcyl(0.42, 0.6, 9.5, 0x7a5236, tx, 4.75, tz, 10); circles.push({ x: tx, z: tz, r: 0.65 });
  rodP(V3(tx, TH - 0.6, tz), V3(hx, TH - 0.2, hz), 0.18, 0x7a5236, 7);
  part(new THREE.SphereGeometry(2.6, 10, 8), 0x5fae3e, tx, 9.4, tz); part(new THREE.SphereGeometry(1.9, 9, 7), 0x4f9e35, tx + (hx - tx) * 0.9, 8.4, tz + (hz - tz) * 0.9 + 0.8); part(new THREE.SphereGeometry(1.7, 9, 7), 0x6dbb47, tx - (hx - tx) * 0.5 + 0.9, 8.2, tz - (hz - tz) * 0.5 - 0.9);
}
// mostek: deski, belki, poręcze z liną; gaps = miejsca bez desek
function bridge(axis, c, a0, a1, gaps = []) {
  const W = 1.25, at = (al, ac) => axis === 'z' ? [c + ac, al] : [al, c + ac];
  for (let al = a0 + 0.22; al < a1 - 0.1; al += 0.45) { if (gaps.some(([g0, g1]) => al > g0 - 0.12 && al < g1 + 0.12)) continue; const [x, z] = at(al, 0); pb(axis === 'z' ? 2 * W : 0.36, 0.12, axis === 'z' ? 0.36 : 2 * W, 0xc8955f, x, TH - 0.06, z); }
  let cur = a0; for (const [g0, g1] of [...gaps, [a1, a1]]) { if (g0 > cur) { const [x0, z0] = at(cur, -W), [x1, z1] = at(g0, W); plat(Math.min(x0, x1), Math.max(x0, x1), Math.min(z0, z1), Math.max(z0, z1), TH); } cur = g1; }
  for (const sd of [-1, 1]) { const [ax, az] = at(a0, sd * W), [bx, bz] = at(a1, sd * W); railing(ax, az, bx, bz, TH, 0xf1e3c8, 1.0); rodP(V3(ax, TH - 0.16, az), V3(bx, TH - 0.16, bz), 0.08, 0x8a5a36, 6); }
}
// 1: kłody do przeskoczenia
bridge('z', -24, 78.2, 89.8);
for (const lz of [81.6, 84, 86.4]) { const lg = new THREE.CylinderGeometry(0.27, 0.27, 2.4, 12); lg.rotateZ(Math.PI / 2); part(lg, 0x9c6b3e, -24, TH + 0.27, lz); for (const sx of [-1, 1]) { const cp = new THREE.CylinderGeometry(0.22, 0.22, 0.02, 12); cp.rotateZ(Math.PI / 2); part(cp, 0xe8c39e, -24 + sx * 1.21, TH + 0.27, lz); }
  yc(-25.2, -22.8, lz - 0.27, lz + 0.27, TH - 0.2, TH + 0.5); plat(-25.2, -22.8, lz - 0.27, lz + 0.27, TH + 0.54); }
// 2: dziura do przeskoczenia (pod spodem miękki basen z kulkami)
bridge('x', 92, -21.8, -12.2, [[-17.9, -16.6]]);
ballPit(-17.2, 92, 4.4, 3.4);
// 3: chwiejne deski + tunel z beczki
bridge('z', -10, 78.2, 89.8, [[82, 86]]);
const wob = { g: new THREE.Group(), p: plat(-11.25, -8.75, 82, 86, TH) }; wob.g.position.set(-10, TH - 0.06, 84); scene.add(wob.g);
wob.g.add(vcMesh([0, 1, 2, 3, 4, 5, 6, 7, 8].map(i => [box(2.5, 0.12, 0.36), i % 2 ? 0xe599f7 : 0xd0bfff, 0, 0, -1.8 + i * 0.45])));
const barrel = new THREE.Mesh(new THREE.CylinderGeometry(1.5, 1.5, 2.2, 18, 1, true), nearFade(LM({ color: 0xff922b, side: THREE.DoubleSide }), 2)); barrel.rotation.x = Math.PI / 2; barrel.position.set(-10, TH + 1.1, 88.3); barrel.castShadow = true; scene.add(barrel);
for (const bz of [87.25, 89.35]) { const rg = new THREE.Mesh(torus(1.52, 0.07), MAT(0x8a5a36)); rg.position.set(-10, TH + 1.1, bz); scene.add(rg); }
// drabinka do pierwszego domku
for (const sx of [-1, 1]) rodP(V3(-24 + sx * 0.42, 0.15, 73.65), V3(-24 + sx * 0.42, TH + 0.9, 73.65), 0.05, 0xff6b9a, 6);
for (let y = 0.5; y < TH + 0.1; y += 0.38) rodP(V3(-24.42, y, 73.65), V3(-23.58, y, 73.65), 0.035, 0xffffff, 6);
ladders.push({ bx: -24, bz: 72.75, x: -24, z: 73.15, y0: 0.15, y1: TH + 0.02, h: 0, dur: 2.0, ox: -24, oz: 74.5 });
// zjeżdżalnia na koniec trasy (z ostatniego domku na wschód)
const yellowRide = addRide([V3(-8.4, TH + 0.05, 76), V3(-7.2, TH - 0.15, 76), V3(-5.6, TH - 1.05, 76), V3(-3.9, 2.0, 76), V3(-2.6, 0.75, 76), V3(-1.5, 0.3, 76), V3(-0.6, 0.22, 76)],
  { cA: 0xffd43b, cB: 0xfff3bf, vmax: 9, v0: 3, lines: ['Brawo! Zjeżdżalnia! Wiii!', 'Udało się! Zjeżdżamy!'] });
for (const [x, y] of [[-5.6, TH - 1.05], [-3.9, 2.0]]) pcyl(0.08, 0.08, y - 0.15, 0xffffff, x, (y + 0.15) / 2, 76, 6);

// ---------- huśtawki ----------
const SWZ = 104, SWY = 3.4, SWL = 2.6;
for (const x of [-6.6, 3.6]) for (const sz of [-1, 1]) { rodP(V3(x, 0.15, SWZ + sz * 1.4), V3(x, SWY + 0.1, SWZ), 0.1, 0xf06595); circles.push({ x, z: SWZ + sz * 1.4, r: 0.2 }); }
rodP(V3(-6.8, SWY, SWZ), V3(3.8, SWY, SWZ), 0.12, 0x4dabf7);
[-4.4, -1.5, 1.4].forEach((x, i) => {
  const g = new THREE.Group(); g.position.set(x, SWY, SWZ); scene.add(g);
  g.add(vcMesh([[cyl(0.025, 0.025, SWL, 5), 0xdee2e6, -0.3, -SWL / 2, 0], [cyl(0.025, 0.025, SWL, 5), 0xdee2e6, 0.3, -SWL / 2, 0], [box(0.8, 0.09, 0.44), [0xff6b9a, 0xffd43b, 0x74c0fc][i], 0, -SWL, 0]]));
  swings.push({ g, x, z: SWZ, py: SWY, L: SWL, ang: 0, cool: 0 });
});

// ---------- piaskownica (dla ozdoby) ----------
{ const x = -2, z = 86, w = 6;
  pb(w, 0.08, w, 0xf2d99a, x, 0.2, z);
  for (const sd of [-1, 1]) { pb(w + 0.3, 0.35, 0.25, 0xc08552, x, 0.3, z + sd * w / 2); pb(0.25, 0.35, w, 0xc08552, x + sd * w / 2, 0.3, z); }
  pcyl(0.75, 0.85, 0.5, 0xe9c46a, x + 1, 0.47, z + 0.8, 14);
  for (const [ox, oz] of [[-0.55, -0.55], [0.55, -0.55], [-0.55, 0.55], [0.55, 0.55]]) { pcyl(0.2, 0.22, 0.8, 0xe9c46a, x + 1 + ox, 0.72, z + 0.8 + oz, 10); part(new THREE.ConeGeometry(0.27, 0.42, 10), 0xff8fc8, x + 1 + ox, 1.33, z + 0.8 + oz); }
  pcyl(0.2, 0.15, 0.32, 0xfa5252, x - 1.6, 0.4, z - 1.1, 12); rodP(V3(x - 1.8, 0.55, z - 1.1), V3(x - 1.4, 0.55, z - 1.1), 0.02, 0x343a40);
  pb(0.3, 0.03, 0.36, 0xffd43b, x - 0.6, 0.26, z - 1.6, 0.4); rodP(V3(x - 0.55, 0.27, z - 1.4), V3(x - 0.35, 0.5, z - 0.8), 0.03, 0xffd43b);
  for (const [ox, oz, r] of [[-1.5, 1.3, 0.6], [-0.4, 1.9, 0.45], [1.9, -1.6, 0.5]]) { const mg = new THREE.SphereGeometry(r, 12, 6); mg.scale(1, 0.35, 1); part(mg, 0xe8cf8f, x + ox, 0.22, z + oz); }
  circles.push({ x: x + 1, z: z + 0.8, r: 0.95 });
}

// ================= NOWE DZIELNICE (v0.8): tor gokartowy (wschód), rynek + parking + park (zachód), plaża z molo (północ) =================
const ZE = { x0: HALF - 2, x1: 162, z0: -48, z1: 48 }, ZW = { x0: -162, x1: -HALF + 2, z0: -48, z1: 48 }, ZN = { x0: -64, x1: 64, z0: -124, z1: -HALF + 2 }, ZPIER = { x0: 28.2, x1: 31.8, z0: -143, z1: -110 };
const ZONES = [{ x0: -HALF + 0.8, x1: HALF - 0.8, z0: -HALF + 0.8, z1: HALF - 0.8 }, { x0: PG.x0 + 0.3, x1: PG.x1 - 0.3, z0: HALF - 2, z1: PG.z1 - 0.8 }, ZE, ZW, ZN, ZPIER];
function zoneFlush(from) { const list = parts.splice(from); if (!list.length) return; const m = new THREE.Mesh(mergeGeometries(list), nearFade(LM({ vertexColors: true }))); m.castShadow = m.receiveShadow = true; scene.add(m); }
const tyreStack = (x, z) => { pcyl(0.45, 0.45, 0.62, 0x2b2b2b, x, 0.46, z, 10); pcyl(0.46, 0.46, 0.1, 0xffffff, x, 0.5, z, 10); circles.push({ x, z, r: 0.5 }); };
// ---------- WSCHÓD: tor gokartowy ----------
let zs = parts.length;
flat(G.grass, HALF, ZE.z0, ZE.x1, ZE.z1, 0.15, 4);
flat(G.asph, HALF, -AS, 82.6, AS, 0.16, 6);
fence(HALF + 0.6, ZE.z0, HALF + 0.6, -SW); fence(HALF + 0.6, SW, HALF + 0.6, ZE.z1);
fence(HALF + 0.6, ZE.z0, ZE.x1, ZE.z0); fence(HALF + 0.6, ZE.z1, ZE.x1, ZE.z1); fence(ZE.x1, ZE.z0, ZE.x1, ZE.z1);
const TRK = (() => {
  const pts = [[86, 0], [86, -30], [96, -40], [140, -40], [150, -30], [150, -6], [138, 4], [150, 14], [150, 30], [140, 40], [96, 40], [86, 30]].map(([x, z]) => V3(x, 0.17, z));
  const curve = new THREE.CatmullRomCurve3(pts, true, 'centripetal'); curve.arcLengthDivisions = 2000;
  const len = curve.getLength(), N = Math.round(len), S = [];
  for (let i = 0; i < N; i++) { const u = i / N, p = curve.getPointAt(u), tg = curve.getTangentAt(u); S.push({ p, t: V3(tg.x, 0, tg.z).normalize(), s: i * len / N }); }
  for (let i = 0; i < N; i++) { const a = S[i].t, b = S[(i + 1) % N].t; S[i].k = Math.atan2(a.x * b.z - a.z * b.x, a.x * b.x + a.z * b.z) / (len / N); }
  for (let i = 0; i < N; i++) { let km = 0; for (let j = -4; j <= 9; j++) km = Math.max(km, Math.abs(S[(i + j + N) % N].k)); S[i].vmax = Math.min(14, Math.sqrt(15 / Math.max(km, 1e-3))); }
  return { curve, len, N, S, W: 3.4,
    at(s, lat, out) {   // płynnie między próbkami (co 1 m) – inaczej gokarty skaczą o metr i „zacinają się”
      const n = this.N, f = ((s / this.len) % 1 + 1) % 1 * n, i = Math.floor(f) % n, k = f - Math.floor(f), a = this.S[i], b = this.S[(i + 1) % n];
      const px = a.p.x + (b.p.x - a.p.x) * k, pz = a.p.z + (b.p.z - a.p.z) * k, tx = a.t.x + (b.t.x - a.t.x) * k, tz = a.t.z + (b.t.z - a.t.z) * k, tl = Math.hypot(tx, tz) || 1;
      return out.set(px - tz / tl * lat, 0.17, pz + tx / tl * lat);
    },
    yaw(s) { const n = this.N, f = ((s / this.len) % 1 + 1) % 1 * n, i = Math.floor(f) % n, k = f - Math.floor(f), a = this.S[i].t, b = this.S[(i + 1) % n].t; return Math.atan2(a.x + (b.x - a.x) * k, a.z + (b.z - a.z) * k); } };
})();
{ // nawierzchnia toru (asfalt) + krawężniki w czerwono-białe paski
  const pos = [], uv = [], idx = [], kpos = [], kcol = [], kidx = [], W = TRK.W, N = TRK.N;
  for (let i = 0; i <= N; i++) {
    const q = TRK.S[i % N], nx = -q.t.z, nz = q.t.x, v = i * TRK.len / N / 4;
    for (const [lat, uu] of [[-W, 0], [W, 1]]) { pos.push(q.p.x + nx * lat, 0.17, q.p.z + nz * lat); uv.push(uu * 1.7, v); }
    const kc = Math.floor(i / 2) % 2 ? [1, 1, 1] : [0.85, 0.1, 0.1];
    for (const [a, b] of [[-W - 0.7, -W], [W, W + 0.7]]) { kpos.push(q.p.x + nx * a, 0.185, q.p.z + nz * a, q.p.x + nx * b, 0.185, q.p.z + nz * b); kcol.push(...kc, ...kc); }
  }
  for (let i = 0; i < N; i++) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); for (const o of [0, 2]) { const q = i * 4 + o; kidx.push(q, q + 1, q + 4, q + 1, q + 5, q + 4); } }
  const tg = new THREE.BufferGeometry(); tg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); tg.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); tg.setIndex(idx); tg.computeVertexNormals();
  const tm = new THREE.Mesh(tg, LM({ map: T_ASPH })); tm.receiveShadow = true; scene.add(tm);
  const kg = new THREE.BufferGeometry(); kg.setAttribute('position', new THREE.Float32BufferAttribute(kpos, 3)); kg.setAttribute('color', new THREE.Float32BufferAttribute(kcol, 3)); kg.setIndex(kidx); kg.computeVertexNormals();
  const km = new THREE.Mesh(kg, LM({ vertexColors: true })); km.receiveShadow = true; scene.add(km);
  for (let i = 0; i < N; i += 3) { const q = TRK.S[i]; if (Math.abs(q.k) < 0.05) continue; const lat = -Math.sign(q.k) * (W + 2.4); tyreStack(q.p.x - q.t.z * lat, q.p.z + q.t.x * lat); }
}
// meta: szachownica, brama ze światłami startowymi, kółko startu
const checker = canvasTex(256, 64, x => { for (let i = 0; i < 16; i++) for (let j = 0; j < 4; j++) { x.fillStyle = (i + j) % 2 ? '#fff' : '#222'; x.fillRect(i * 16, j * 16, 16, 16); } });
const startLine = new THREE.Mesh(new THREE.PlaneGeometry(TRK.W * 2, 1.4), LM({ map: checker })); startLine.rotation.x = -Math.PI / 2; startLine.position.set(86, 0.19, 0); scene.add(startLine);
for (const sx of [-1, 1]) pb(0.5, 5.2, 0.5, 0xe03131, 86 + sx * (TRK.W + 1.4), 2.75, 0), circles.push({ x: 86 + sx * (TRK.W + 1.4), z: 0, r: 0.4 });
pb(TRK.W * 2 + 3.4, 0.9, 0.5, 0x343a40, 86, 5.3, 0);
const banner = new THREE.Mesh(new THREE.PlaneGeometry(TRK.W * 2 + 2, 0.8), new THREE.MeshBasicMaterial({ map: checker, side: THREE.DoubleSide, toneMapped: false })); banner.position.set(86, 6.2, 0); scene.add(banner);
const startLights = [-1.4, 0, 1.4].map(o => { const m = new THREE.Mesh(sph(0.32), LM({ color: 0x441111, emissive: 0x000000 })); m.position.set(86 + o, 5.3, 0.3); scene.add(m); return m; });
const KART_PAD = V3(79.5, 0.2, 7);
const kartPad = mesh(torus(1.6, 0.15), new THREE.MeshBasicMaterial({ color: 0xffd43b, toneMapped: false }), KART_PAD.x, 0.22, KART_PAD.z); kartPad.rotation.x = Math.PI / 2;
const kartIcon = sprite('🏎️', 3); kartIcon.position.set(KART_PAD.x, 4, KART_PAD.z); scene.add(kartIcon);
const trackIcon = sprite('🏁', 7); trackIcon.position.set(118, 14, 0); scene.add(trackIcon);
// trybuna i boks
for (let k = 0; k < 3; k++) { pb(4.4 - k * 1.3, 0.9, 16, 0xadb5bd, 77.8 - (2.2 - (4.4 - k * 1.3) / 2) + 0.3 * k, 0.6 + k * 0.9, -14); for (let j = 0; j < 10; j++) pb(0.6, 0.3, 1.1, [0xff6b9a, 0xffd43b, 0x74c0fc, 0x8ce99a][(j + k) % 4], 78.6 - k * 1.3, 1.2 + k * 0.9, -21 + j * 1.55); }
for (const z of [-22, -6]) pcyl(0.12, 0.12, 5.4, 0xffffff, 75.5, 2.85, z, 6);
pb(5, 0.2, 17, 0xff6b9a, 77.5, 5.5, -14); colliders.push({ x0: 75.4, x1: 80.2, z0: -22.2, z1: -5.8, h: 3.4 });
building(66.5, 12, 78, 22, 1, 'modern', 0xd0ebff);
for (const [x, z] of [[118, 0], [106, 22], [128, -22], [110, -14], [130, 18]]) treeSpots.push([x, z]);
zoneFlush(zs);

// ---------- ZACHÓD: rynek z ratuszem i straganami, duży parking, park ze stawem ----------
zs = parts.length;
flat(G.grass, ZW.x0, ZW.z0, -HALF, ZW.z1, 0.15, 4);
flat(G.asph, -82, -AS, -HALF, AS, 0.16, 6);
flat(G.cobble, -150, -26, -82, 26, 0.165, 3);
fence(-HALF - 0.6, ZW.z0, -HALF - 0.6, -SW); fence(-HALF - 0.6, SW, -HALF - 0.6, ZW.z1);
fence(ZW.x0, ZW.z0, -HALF - 0.6, ZW.z0); fence(ZW.x0, ZW.z1, -HALF - 0.6, ZW.z1); fence(ZW.x0, ZW.z0, ZW.x0, ZW.z1);
{ // ratusz z wieżą zegarową
  const h = building(-160, -9, -148, 9, 3, 'classic', 0xfff0d6);
  pb(4.4, 9, 4.4, 0xfff0d6, -154, h + 4.5, 0); pb(4.8, 0.5, 4.8, 0xe8d5b5, -154, h + 9.2, 0);
  const rf = new THREE.ConeGeometry(3.4, 4.2, 4); rf.rotateY(Math.PI / 4); part(rf, 0xc92a2a, -154, h + 11.5, 0);
  const clock = new THREE.Mesh(new THREE.CircleGeometry(1.6, 24), new THREE.MeshBasicMaterial({ toneMapped: false, map: canvasTex(128, 128, x => {
    x.fillStyle = '#fff'; x.beginPath(); x.arc(64, 64, 62, 0, 7); x.fill(); x.lineWidth = 6; x.strokeStyle = '#343a40'; x.stroke();
    x.fillStyle = '#343a40'; for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283; x.beginPath(); x.arc(64 + Math.cos(a) * 48, 64 + Math.sin(a) * 48, i % 3 ? 3 : 6, 0, 7); x.fill(); }
    x.lineCap = 'round'; x.lineWidth = 7; x.beginPath(); x.moveTo(64, 64); x.lineTo(64, 28); x.stroke(); x.lineWidth = 5; x.beginPath(); x.moveTo(64, 64); x.lineTo(92, 64); x.stroke(); }) }));
  clock.position.set(-151.75, h + 5, 0); clock.rotation.y = Math.PI / 2; scene.add(clock);
  building(-160, -26, -150, -12, 3, 'brick', 0xffffff); building(-160, 12, -150, 26, 4, 'classic', 0xf7c4d2);
}
function stall(x, z, c, goods) {
  pb(3.2, 0.9, 1.4, 0xc08552, x, 0.6, z);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) pcyl(0.06, 0.06, 2.6, 0xffffff, x + sx * 1.5, 1.45, z + sz * 0.65, 6);
  for (let i = 0; i < 6; i++) pb(0.56, 0.08, 1.9, i % 2 ? 0xffffff : c, x - 1.4 + i * 0.56, 2.8, z);
  for (let i = 0; i < 7; i++) part(new THREE.SphereGeometry(0.16, 8, 6), goods[i % goods.length], x - 1.3 + i * 0.43, 1.2, z + (i % 2 ? 0.25 : -0.2));
  colliders.push({ x0: x - 1.7, x1: x + 1.7, z0: z - 0.8, z1: z + 0.8, h: 2.4 });
}
[[-138, -13, 0xff6b9a, [0xfa5252, 0x51cf66]], [-126, -13, 0x4dabf7, [0xffd43b, 0xff922b]], [-98, -13, 0x8ce99a, [0xc68a4a, 0xe8b27a]],
 [-138, 13, 0xffd43b, [0xb197fc, 0x74c0fc]], [-126, 13, 0xb197fc, [0xfa5252, 0xffffff]], [-98, 13, 0xff922b, [0x51cf66, 0xffd43b]]].forEach(a => stall(...a));
const FOUNT = V3(-112, 0, 0);
pcyl(3.2, 3.4, 0.7, 0xd9d4ca, FOUNT.x, 0.5, FOUNT.z, 28); pcyl(2.9, 2.9, 0.06, 0x6ec6f0, FOUNT.x, 0.86, FOUNT.z, 28);
pcyl(0.35, 0.5, 2.2, 0xd9d4ca, FOUNT.x, 1.6, FOUNT.z, 12); pcyl(1.1, 0.5, 0.35, 0xd9d4ca, FOUNT.x, 2.75, FOUNT.z, 16); circles.push({ x: FOUNT.x, z: FOUNT.z, r: 3.3 });
for (const [x, z, ry] of [[-118, -6, 0], [-106, 6, Math.PI], [-118, 6, Math.PI], [-106, -6, 0]]) bench(x, z, ry);
for (const [x, z] of [[-140, -24], [-86, -24], [-140, 24], [-86, 24], [-112, -22], [-112, 22]]) { pcyl(0.55, 0.45, 0.7, 0xc08552, x, 0.5, z, 10); for (let k = 0; k < 5; k++) part(new THREE.SphereGeometry(0.2, 8, 6), BALL_PAL[k], x + Math.cos(k * 1.26) * 0.3, 1.0, z + Math.sin(k * 1.26) * 0.3); circles.push({ x, z, r: 0.6 }); }
for (const [x, z] of [[-144, -20], [-144, 20], [-92, -20], [-92, 20]]) { rodP(V3(x, 0.15, z), V3(x, 4.2, z), 0.08, 0x3d434b); part(new THREE.SphereGeometry(0.35, 10, 8), 0xfff3c4, x, 4.4, z); circles.push({ x, z, r: 0.2 }); }
// parking (3 czerwone autka – do misji z liczeniem)
flat(G.asph, -150, -46, -82, -30, 0.165, 6);
for (let x = -148; x <= -84; x += 3.2) for (const z of [-42.5, -33.5]) flat(G.mark, x - 0.06, z - 3, x + 0.06, z + 3, 0.175);
const PARK_COLS = [0xfcc419, 0x228be6, 0x63e6be, 0xf1f3f5, 0x845ef7, 0x51cf66, 0xadb5bd, 0x343a40, 0x74c0fc];   // bez czerwonych – czerwone są tylko 3
let ci = 0;
for (let x = -146.4; x <= -86; x += 3.2) for (const [z, ry] of [[-42.5, 0], [-33.5, Math.PI]]) { ci++; if (ci % 5 === 3) continue; const red = ci === 7 || ci === 21 || ci === 34; car(x, z, ry, red ? 0xe03131 : PARK_COLS[ci % PARK_COLS.length]); }
// park ze stawem i alejkami
flat(G.walk, -148, 29, -84, 31, 0.165, 2); flat(G.walk, -148, 45, -84, 47, 0.165, 2); flat(G.walk, -148, 29, -146, 47, 0.165, 2); flat(G.walk, -86, 29, -84, 47, 0.165, 2); flat(G.walk, -101, 26, -99, 47, 0.165, 2);
const POND = V3(-122, 0, 38);
{ const pg = new THREE.CircleGeometry(1, 28); pg.rotateX(-Math.PI / 2); pg.scale(9, 1, 4.6); part(pg, 0x5cc8f0, POND.x, 0.19, POND.z); const rim = new THREE.TorusGeometry(1, 0.06, 6, 28); rim.rotateX(Math.PI / 2); rim.scale(9.1, 1, 4.7); part(rim, 0xc9c1b2, POND.x, 0.2, POND.z); }
circles.push({ x: POND.x - 4.5, z: POND.z, r: 4.2 }, { x: POND.x + 4.5, z: POND.z, r: 4.2 }, { x: POND.x, z: POND.z, r: 4.4 });
for (const [x, z, ry] of [[-108, 33, Math.PI / 2], [-108, 43, Math.PI / 2], [-136, 33, -Math.PI / 2]]) bench(x, z, ry);
for (let x = -146; x <= -86; x += 7) { treeSpots.push([x, 27.5]); if (Math.abs(x + 122) > 11) treeSpots.push([x, 38 + (x % 2 ? 2 : -2)]); }
for (let q = 0; q < 50; q++) flowerSpots.push([rr(-146, -88), rr(32, 44)]);
for (let x = -80; x >= -146; x -= 8) treeSpots.push([x, -27.5], [x, 27.5]);
const rynekIcon = sprite('⛲', 4); rynekIcon.position.set(FOUNT.x, 7, FOUNT.z); scene.add(rynekIcon);
zoneFlush(zs);

// ---------- PÓŁNOC: promenada, plaża, morze i molo ----------
zs = parts.length;
flat(G.walk, -60, -75, 60, -HALF, 0.165, 2);
flat(G.sand, -64, -126, 64, -75, 0.165, 4);
fence(-HALF, -HALF - 0.6, -SW, -HALF - 0.6); fence(SW, -HALF - 0.6, HALF, -HALF - 0.6);
fence(-64, -124, -64, -HALF - 0.6); fence(64, -124, 64, -HALF - 0.6);
function palm(x, z) {
  for (let k = 0; k < 6; k++) pcyl(0.2 - k * 0.015, 0.24 - k * 0.015, 1.1, 0xb08052, x + Math.sin(k * 0.35) * 0.25, 0.7 + k * 1.05, z, 7);
  const tx = x + Math.sin(5 * 0.35) * 0.25, ty = 6.8;
  for (let k = 0; k < 7; k++) { const lf = new THREE.BoxGeometry(0.55, 0.06, 2.6); lf.translate(0, 0, 1.25); lf.rotateX(0.45); part(lf, k % 2 ? 0x37b24d : 0x51cf66, tx, ty, z, k / 7 * Math.PI * 2); }
  part(new THREE.SphereGeometry(0.28, 8, 6), 0x8d5a3b, tx, ty - 0.2, z); circles.push({ x, z, r: 0.35 });
}
for (let x = -56; x <= 56; x += 9) if (Math.abs(x) > 6) palm(x, -73.5);
{ // budka z lodami
  pb(3.4, 2.4, 2.2, 0xfff0f6, -22, 1.35, -69); for (let i = 0; i < 6; i++) pb(0.6, 0.1, 2.6, i % 2 ? 0xffffff : 0xff6b9a, -23.5 + i * 0.6, 2.7, -69);
  part(new THREE.ConeGeometry(0.6, 1.4, 12), 0xe8b27a, -22, 3.5, -69); part(new THREE.SphereGeometry(0.62, 12, 8), 0xffc9de, -22, 4.5, -69); colliders.push({ x0: -23.8, x1: -20.2, z0: -70.2, z1: -67.8, h: 2.6 });
}
const UMB = [0xff6b9a, 0x4dabf7, 0xffd43b, 0x8ce99a, 0xb197fc, 0xff922b];
[[-48, -86], [-34, -92], [-20, -84], [-6, -96], [12, -86], [44, -90], [52, -102], [-50, -104], [-26, -106], [0, -108], [18, -100], [40, -108]].forEach(([x, z], i) => {
  rodP(V3(x, 0.15, z), V3(x, 2.7, z), 0.05, 0xffffff); part(new THREE.ConeGeometry(1.7, 0.7, 10), UMB[i % 6], x, 2.75, z); circles.push({ x, z, r: 0.15 });
  pb(1.0, 0.03, 2.0, UMB[(i + 2) % 6], x + 1.2, 0.18, z + 0.6);
});
for (const [x, z] of [[-30, -90], [24, -94], [-8, -112]]) { pcyl(0.9, 1.0, 0.6, 0xe9c46a, x, 0.45, z, 12); for (const [ox, oz] of [[-0.6, -0.6], [0.6, -0.6], [-0.6, 0.6], [0.6, 0.6]]) { pcyl(0.22, 0.24, 0.9, 0xe9c46a, x + ox, 0.75, z + oz, 8); part(new THREE.ConeGeometry(0.28, 0.4, 8), 0xff8fc8, x + ox, 1.4, z + oz); } circles.push({ x, z, r: 1.1 }); }
for (const [x, z, c] of [[-40, -98, 0xff6b6b], [6, -90, 0x74c0fc], [34, -96, 0xffd43b]]) { part(new THREE.SphereGeometry(0.45, 12, 10), c, x, 0.6, z); circles.push({ x, z, r: 0.5 }); }
{ // wieża ratownika
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) rodP(V3(10 + sx * 1.1, 0.15, -100 + sz * 1.1), V3(10 + sx * 0.9, 2.6, -100 + sz * 0.9), 0.08, 0xffffff);
  pb(2.4, 0.2, 2.4, 0xffffff, 10, 2.7, -100); pb(2.0, 1.4, 2.0, 0xfa5252, 10, 3.5, -100); pb(2.6, 0.15, 2.6, 0xffffff, 10, 4.3, -100);
  rodP(V3(11.2, 4.3, -98.8), V3(11.2, 6.2, -98.8), 0.04, 0xffffff); pb(0.9, 0.6, 0.04, 0xffd43b, 11.65, 5.9, -98.8); circles.push({ x: 10, z: -100, r: 1.3 });
}
{ // siatka do siatkówki
  for (const x of [-38, -28]) rodP(V3(x, 0.15, -98), V3(x, 2.5, -98), 0.06, 0xffffff), circles.push({ x, z: -98, r: 0.15 });
  pb(10, 0.9, 0.03, 0xf8f9fa, -33, 2.0, -98);
}
// molo
for (let z = -110.4; z > -143; z -= 0.5) pb(4.0, 0.12, 0.42, 0xc8955f, 30, 0.39, z);
plat(28.2, 31.8, -143, -110, 0.45);
for (let z = -112; z > -143; z -= 3.5) for (const sx of [-1, 1]) pcyl(0.14, 0.14, 1.4, 0x8a5a36, 30 + sx * 1.9, -0.2, z, 6);
railing(28.1, -116, 28.1, -143, 0.45, 0xffffff, 0.9); railing(31.9, -116, 31.9, -143, 0.45, 0xffffff, 0.9); railing(28.1, -143, 31.9, -143, 0.45, 0xffffff, 0.9);
const beachIcon = sprite('🏖️', 5); beachIcon.position.set(0, 8, -96); scene.add(beachIcon);
zoneFlush(zs);
// ================= POŁUDNIE (v0.9.2): supermarket z parkingiem (dojazd ulicą x = 40 na południe) =================
const ZS = { x0: 26, x1: 140, z0: 62, z1: 160 }; ZONES.push(ZS);
const MK = { x0: 48, x1: 84, z0: 70, z1: 92, h: 4.6 }, MKDOOR = { z: 81, w: 4 }, martGoods = [];
zs = parts.length;
{
  const tA = T_ASPH.clone(); tA.wrapS = tA.wrapT = THREE.RepeatWrapping; tA.repeat.set(3, 6); tA.needsUpdate = true;
  const pk = new THREE.Mesh(new THREE.PlaneGeometry(17.6, 31.5), LM({ map: tA })); pk.rotation.x = -Math.PI / 2; pk.position.set(38.8, 0.165, 79.25); pk.receiveShadow = true; scene.add(pk);
  for (let z = 69; z <= 93; z += 3) { pb(5, 0.012, 0.12, 0xffffff, 33.5, 0.172, z); pb(5, 0.012, 0.12, 0xffffff, 44.6, 0.172, z); }
  car(33.4, 73.5, Math.PI / 2, 0xe64980); car(33.4, 82.5, Math.PI / 2, 0x4dabf7); car(44.6, 76.5, -Math.PI / 2, 0xffd43b); car(44.6, 88.5, -Math.PI / 2, 0x69db7c);
  // budynek: ściany z pasami w kolorach sklepu, wejście z rozsuwanymi drzwiami od parkingu (zachód)
  const WC = 0xf1f3f5, H = MK.h, wallB = (w, d, x, z) => { pb(w, H, d, WC, x, H / 2 + 0.15, z); pb(w + 0.02, 0.5, d + 0.02, 0x2f9e44, x, H - 0.2, z); pb(w + 0.03, 0.18, d + 0.03, 0xff922b, x, H - 0.6, z); yc(x - w / 2, x + w / 2, z - d / 2, z + d / 2, -1, H + 0.2); };
  wallB(36, 0.3, 66, MK.z0); wallB(36, 0.3, 66, MK.z1); wallB(0.3, 22, MK.x1, 81);
  wallB(0.3, MKDOOR.z - MKDOOR.w / 2 - MK.z0, MK.x0, (MK.z0 + MKDOOR.z - MKDOOR.w / 2) / 2); wallB(0.3, MK.z1 - MKDOOR.z - MKDOOR.w / 2, MK.x0, (MK.z1 + MKDOOR.z + MKDOOR.w / 2) / 2);
  pb(0.3, H - 3.1, MKDOOR.w, WC, MK.x0, 3.1 + (H - 3.1) / 2 + 0.15, MKDOOR.z);   // nad drzwiami
  for (const z of [73.5, 76.5, 85.5, 88.5]) pb(0.08, 2.2, 2.4, 0x8ecae6, MK.x0 - 0.17, 1.7, z);   // witryny
  for (let x = MK.x0; x <= MK.x1; x += 4) for (const z of [MK.z0, MK.z1]) pb(0.4, 0.8, 0.4, 0xffffff, x, H + 0.5, z);
  pb(2.6, 0.22, 7.5, 0x2f9e44, MK.x0 - 1.2, 3.55, MKDOOR.z); for (const sz of [-1, 1]) pcyl(0.08, 0.08, 3.4, 0xced4da, MK.x0 - 2.3, 1.85, MKDOOR.z + sz * 3.5, 8);   // daszek nad wejściem
  for (let i = 0; i < 6; i++) pb(0.95, 1.0, 0.6, 0xff922b, MK.x0 - 1.4, 0.65, 70.9 + i * 0.68);   // rząd wózków przy wejściu (ozdoba)
  // wnętrze: regały w 4 rzędach, ściana z pieczywem, lodówki z nabiałem, zamrażarki, stoiska z owocami i warzywami, kasy
  const gond = (x0, x1, zc) => { const L = x1 - x0, xc = (x0 + x1) / 2; pb(L, 0.15, 1.1, 0x495057, xc, 0.25, zc); pb(L, 2.1, 0.08, 0xdee2e6, xc, 1.2, zc);
    for (const y of [0.45, 1.0, 1.55]) for (const s of [-1, 1]) pb(L, 0.04, 0.48, 0xadb5bd, xc, y, zc + s * 0.3);
    for (const ex of [x0, x1]) pb(0.1, 2.2, 1.12, 0xff922b, ex, 1.25, zc); yc(x0 - 0.05, x1 + 0.05, zc - 0.56, zc + 0.56, -1, 2.3); };
  for (const zc of [74.2, 78.4, 82.6, 86.8]) gond(63, 80, zc);
  pb(17, 2.1, 0.4, 0xdee2e6, 71.5, 1.2, 70.45); for (const y of [0.45, 1.0, 1.55]) pb(17, 0.04, 0.6, 0xadb5bd, 71.5, y, 70.85); yc(63, 80, 70.1, 71.2, -1, 2.3);   // pieczywo
  for (let z = 71.6; z < 90.6; z += 2.4) { pb(0.9, 2.3, 2.3, 0xe7f5ff, 83.25, 1.3, z + 1.15); pb(0.05, 2.1, 2.2, 0xa5d8ff, 82.79, 1.3, z + 1.15); for (const y of [0.55, 1.1, 1.65]) pb(0.7, 0.04, 2.2, 0xffffff, 83.2, y, z + 1.15); }
  yc(82.7, 84, 71.4, 90.6, -1, 2.5);   // lodówki z nabiałem
  for (let x = 63.5; x < 80; x += 2.2) { pb(2.1, 0.85, 1.0, 0xffffff, x + 1.05, 0.6, 90.7); pb(2.0, 0.04, 0.9, 0x74c0fc, x + 1.05, 1.04, 90.7); }
  yc(63.4, 80.2, 90.1, 91.3, -1, 1.1);   // zamrażarki
  for (const [z0, z1] of [[71.6, 76.2], [85.8, 90.4]]) { pb(3.2, 0.7, z1 - z0, 0x8a5a36, 59.4, 0.5, (z0 + z1) / 2); const cr = new THREE.BoxGeometry(1.4, 0.12, z1 - z0); part(cr, 0xc8955f, 58.9, 0.98, (z0 + z1) / 2); part(new THREE.BoxGeometry(1.4, 0.12, z1 - z0), 0xc8955f, 60.1, 1.3, (z0 + z1) / 2); yc(57.8, 61, z0, z1, -1, 1.4); }
  for (const z of [73.4, 76.6]) { pb(3.6, 0.95, 0.8, 0x495057, 53.4, 0.62, z); pb(3.4, 0.04, 0.6, 0x212529, 53.4, 1.1, z); pb(0.5, 0.45, 0.4, 0xf8f9fa, 51.9, 1.35, z); yc(51.6, 55.2, z - 0.4, z + 0.4, -1, 1.3); }
  zoneFlush(zs);
}
// podłoga w płytki, dach (znika, gdy postać jest w środku), szyld widoczny z daleka
const martFloor = new THREE.Mesh(new THREE.PlaneGeometry(MK.x1 - MK.x0, MK.z1 - MK.z0), LM({ map: (() => { const t = canvasTex(128, 128, x => { x.fillStyle = '#f8f9fa'; x.fillRect(0, 0, 128, 128); x.fillStyle = '#e9ecef'; x.fillRect(0, 0, 64, 64); x.fillRect(64, 64, 64, 64); x.strokeStyle = '#dee2e6'; x.strokeRect(0, 0, 128, 128); }, true); t.repeat.set(18, 11); return t; })() }));
martFloor.rotation.x = -Math.PI / 2; martFloor.position.set((MK.x0 + MK.x1) / 2, 0.17, (MK.z0 + MK.z1) / 2); martFloor.receiveShadow = true; scene.add(martFloor);
const martRoof = new THREE.Mesh(new THREE.BoxGeometry(MK.x1 - MK.x0 + 0.6, 0.35, MK.z1 - MK.z0 + 0.6), LM({ color: 0xced4da })); martRoof.position.set((MK.x0 + MK.x1) / 2, MK.h + 0.32, (MK.z0 + MK.z1) / 2); martRoof.castShadow = true; scene.add(martRoof);
let martSignTex = null;
function martSign(name) {   // nazwę sklepu można zmienić w prywatnej konfiguracji (brands.market)
  return canvasTex(1024, 256, x => {
    x.fillStyle = '#ff922b'; x.beginPath(); x.roundRect(0, 0, 1024, 256, 60); x.fill(); x.fillStyle = '#2f9e44'; x.beginPath(); x.roundRect(14, 14, 996, 228, 50); x.fill();
    x.fillStyle = '#fff'; x.font = 'bold 132px system-ui,sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(name.toUpperCase().slice(0, 12), 440, 136);
    x.font = EMOJI_FONT(150); x.fillText('🛒', 880, 140);
  });
}
const martSignM = new THREE.MeshBasicMaterial({ transparent: true, toneMapped: false });
const martSign1 = new THREE.Mesh(new THREE.PlaneGeometry(12, 3), martSignM); martSign1.position.set(MK.x0 - 0.25, MK.h + 1.6, MKDOOR.z); martSign1.rotation.y = -Math.PI / 2; scene.add(martSign1);
const martPylon = new THREE.Group(); martPylon.position.set(38, 0, 66.6); scene.add(martPylon);
{ const pole = new THREE.Mesh(cyl(0.18, 0.22, 7.5, 10), MAT(0x868e96)); pole.position.y = 3.75; martPylon.add(pole); for (const r of [0, Math.PI]) { const s = new THREE.Mesh(new THREE.PlaneGeometry(5.2, 1.3), martSignM); s.position.y = 7.6; s.rotation.y = r; martPylon.add(s); } circles.push({ x: 38, z: 66.6, r: 0.3 }); }
for (const [ic, z] of [['🍬', 76.3], ['🍪', 80.5], ['🥖', 84.7], ['🥫', 88.9]]) { const s = sprite(ic, 1.1); s.position.set(71.5, 3.7, z); scene.add(s); }   // tabliczki nad alejkami
// towary na półkach: trzy kształty (kartony, butelki, paczki), kolory wg działu – po jednym wywołaniu rysowania na kształt
{
  const boxes = [], bottles = [], bags = [], cb = [], cbo = [], cba = [];
  const PAL = { chips: [0xffd43b, 0xfa5252, 0x4dabf7, 0x51cf66, 0xff922b], sweets: [0xf783ac, 0xcc5de8, 0xffd43b, 0x74c0fc, 0xff6b6b], choco: [0x8b5a2b, 0xa0522d, 0x6f4e37, 0xffffff, 0xfa5252], juice: [0xff922b, 0xffd43b, 0x69db7c, 0xff6b6b, 0x845ef7],
    cookies: [0xe8a85c, 0xd9480f, 0xffe066, 0x4dabf7, 0xf06595], bread: [0xd4a373, 0xc08552, 0xe6ccb2, 0xb07a4a], pasta: [0x339af0, 0xfab005, 0xf03e3e, 0x37b24d, 0xffffff], cans: [0xe03131, 0x1971c2, 0x2b8a3e, 0xf08c00, 0xadb5bd], dairy: [0xffffff, 0x74c0fc, 0xffe3e3, 0xfff3bf, 0xd3f9d8] };
  const fill = (x0, x1, z, side, cat, shape, step) => { for (const y of [0.47, 1.02, 1.57]) for (let x = x0 + step / 2; x < x1; x += step) { const p = PAL[cat][Math.floor(rand() * PAL[cat].length)];
    if (shape === 'box') { boxes.push([x, y + 0.13, z]); cb.push(p); } else if (shape === 'bottle') { bottles.push([x, y + 0.14, z]); cbo.push(p); } else { bags.push([x, y + 0.15, z]); cba.push(p); } } };
  const L = [[74.2, -1, 'chips', 'bag', 0.3], [74.2, 1, 'sweets', 'box', 0.2], [78.4, -1, 'juice', 'bottle', 0.16], [78.4, 1, 'cookies', 'box', 0.24], [82.6, -1, 'choco', 'box', 0.18], [82.6, 1, 'pasta', 'box', 0.22], [86.8, -1, 'cans', 'bottle', 0.14], [86.8, 1, 'chips', 'bag', 0.3]];
  for (const [zc, s, cat, shape, st] of L) for (const dz of [0.18, 0.42]) fill(63.1, 79.9, zc + s * dz, s, cat, shape, st);
  for (const dz of [0.7, 0.95]) fill(63.1, 79.9, 70.2 + dz, 1, 'bread', 'bag', 0.34);
  for (let z = 71.7; z < 90.6; z += 0.2) for (const y of [0.57, 1.12, 1.67]) { const p = PAL.dairy[Math.floor(rand() * 5)]; (z * 10 | 0) % 2 ? (boxes.push([83.05, y + 0.13, z]), cb.push(p)) : (bottles.push([83.05, y + 0.14, z]), cbo.push(p)); }
  const fr = [], cfr = [], FR = [[0xe03131, 0x2f9e44], [0xffd43b, 0xff922b], [0xff6b6b, 0x82c91e], [0xff922b, 0xf76707]];
  for (const [z0, z1, k] of [[71.7, 76.1, 0], [71.7, 76.1, 1], [85.9, 90.3, 2], [85.9, 90.3, 3]]) for (let z = z0; z < z1; z += 0.2) for (let j = 0; j < 4; j++) { fr.push([k % 2 ? 60.1 : 58.9, (k % 2 ? 1.42 : 1.1) + (j % 2) * 0.06, z + (j % 2) * 0.1, 0, 0.9 + rand() * 0.25]); cfr.push(FR[k][j % 2]); }
  const pm = LM({ color: 0xffffff });   // niski poziom szczegółów: tysiące towarów, a tablet ma liczyć mało trójkątów
  martGoods.push(instanced(box(0.16, 0.24, 0.2), pm, boxes, i => cb[i]), instanced(cyl(0.055, 0.055, 0.28, 6), pm, bottles, i => cbo[i]),
    instanced((() => { const g = new THREE.SphereGeometry(0.13, 6, 4); g.scale(1, 1.25, 0.55); return g; })(), pm, bags, i => cba[i]), instanced(new THREE.SphereGeometry(0.1, 6, 4), pm, fr, i => cfr[i]));
}
// ---------- GÓRA Z PUNKTEM WIDOKOWYM (v0.9.2): schody na szczyt, taras z lunetą, ośnieżony tor saneczkowy w dół ----------
const HILL = { x: 100, z: 125, R: 26, H: 16, top: 4.5 };
function hillH(x, z) {   // wysokość góry (liczby wpisane na sztywno, bo funkcja bywa wołana zanim powstanie stała HILL)
  const d = Math.hypot(x - 100, z - 125); if (d >= 26) return 0; if (d <= 4.5) return 16;
  return 16 * 0.5 * (1 + Math.cos(Math.PI * (d - 4.5) / 21.5));
}
{
  const prof = []; for (let i = 0; i <= 44; i++) { const d = HILL.R + 2 - i / 44 * (HILL.R + 2); prof.push(new THREE.Vector2(Math.max(d, 0.001), d > HILL.R ? -0.06 + (HILL.R + 2 - d) * 0.09 : hillH(HILL.x + d, HILL.z) + 0.12)); }
  const geo = new THREE.LatheGeometry(prof, 96), pos = geo.attributes.position, uv = geo.attributes.uv, col = [], cG = new THREE.Color(0x86b866), cS = new THREE.Color(0xf4f8ff);
  for (let i = 0; i < pos.count; i++) {   // kolor trawy jak podłoże świata (biały szum × kolor), śnieg na stoku z torem i na szczycie
    const x = pos.getX(i) + HILL.x, z = pos.getZ(i) + HILL.z, h = pos.getY(i); uv.setXY(i, x / 5, z / 5);
    const a = Math.atan2(z - HILL.z, x - HILL.x), snow = h > 0.5 && a > -0.3 && a < 2.9 ? Math.min(1, (h - 0.5) / 2.5) : h > 13 ? 1 : 0;
    const c = cG.clone().lerp(cS, snow); col.push(c.r, c.g, c.b);
  }
  geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); geo.computeVertexNormals();
  const tN = canvasTex(256, 256, (x, w, h) => noiseFill(x, w, h, '#ffffff', 1500, 0.15), true);
  const hill = new THREE.Mesh(geo, LM({ map: tN, vertexColors: true })); hill.position.set(HILL.x, 0, HILL.z); hill.receiveShadow = true; scene.add(hill);
  zs = parts.length;
  // schody od zachodu (od strony sklepu), z poręczami
  for (let x = HILL.x - HILL.R + 0.3; x < HILL.x - HILL.top; x += 0.45) { const h = hillH(x, HILL.z); pb(0.47, 0.5, 2.4, 0xd9d2c5, x, h + 0.12 - 0.2, HILL.z); }
  for (const sz of [-1.3, 1.3]) for (let x = HILL.x - HILL.R + 1; x < HILL.x - HILL.top - 0.5; x += 2) { const h = hillH(x, HILL.z); pcyl(0.04, 0.04, 1.0, 0x8a5a36, x, h + 0.65, HILL.z + sz, 6);
    const x2 = Math.min(x + 2, HILL.x - HILL.top - 0.5), h2 = hillH(x2, HILL.z); rodP(V3(x, h + 1.15, HILL.z + sz), V3(x2, h2 + 1.15, HILL.z + sz), 0.035, 0x8a5a36, 6); }
  // taras na szczycie: deski, barierka z wyjściami na schody (zachód) i na sanki (wschód), luneta, tabliczka
  const TY = HILL.H + 0.17; part(new THREE.CylinderGeometry(HILL.top + 0.3, HILL.top + 0.3, 0.2, 28), 0xc8955f, HILL.x, TY, HILL.z);
  for (let k = 0; k < 28; k++) { const a0 = k / 28 * Math.PI * 2, a1 = (k + 1) / 28 * Math.PI * 2, am = (a0 + a1) / 2; if (Math.abs(Math.cos(am)) > 0.93) continue;   // przerwy na schody i sanki
    const r = HILL.top + 0.2; railing(HILL.x + Math.cos(a0) * r, HILL.z + Math.sin(a0) * r, HILL.x + Math.cos(a1) * r, HILL.z + Math.sin(a1) * r, TY, 0xffffff, 1.0); }
  pcyl(0.06, 0.08, 1.1, 0x495057, HILL.x - 1.4, TY + 0.55, HILL.z - 3.3, 8); rodP(V3(HILL.x - 1.4, TY + 1.15, HILL.z - 3.3), V3(HILL.x - 1.2, TY + 1.3, HILL.z - 3.9), 0.1, 0x343a40, 10); circles.push({ x: HILL.x - 1.4, z: HILL.z - 3.3, r: 0.3, h: TY + 1.5 });   // luneta
  // bałwanek na dole toru
  part(new THREE.SphereGeometry(0.7, 14, 10), 0xffffff, 80, 0.75, 152); part(new THREE.SphereGeometry(0.5, 14, 10), 0xffffff, 80, 1.75, 152); part(new THREE.SphereGeometry(0.36, 14, 10), 0xffffff, 80, 2.45, 152);
  part(new THREE.ConeGeometry(0.08, 0.4, 8).rotateZ(-Math.PI / 2), 0xff922b, 80.45, 2.45, 152); circles.push({ x: 80, z: 152, r: 0.75 });
  zoneFlush(zs);
}
const viewSign = sprite('🔭', 3); viewSign.position.set(HILL.x, HILL.H + 6, HILL.z); scene.add(viewSign);
// tor saneczkowy: od tarasu na wschód, łukiem w dół po zboczu, wyjazd na równinie
const sledRide = (() => {
  const pts = [V3(HILL.x + HILL.top - 0.6, HILL.H + 0.2, HILL.z), V3(HILL.x + HILL.top + 0.6, HILL.H + 0.05, HILL.z + 0.05)];
  for (let i = 1; i <= 34; i++) { const t = i / 34, d = HILL.top + 1 + t * 26, a = 0.02 + Math.pow(t, 0.85) * 2.6 + Math.sin(t * Math.PI * 4) * 0.1, x = HILL.x + Math.cos(a) * d, z = HILL.z + Math.sin(a) * d; pts.push(V3(x, hillH(x, z) + 0.18, z)); }
  const e = pts[pts.length - 1], b = pts[pts.length - 2], dx = e.x - b.x, dz = e.z - b.z, L = Math.hypot(dx, dz);
  pts.push(V3(e.x + dx / L * 3, 0.32, e.z + dz / L * 3), V3(e.x + dx / L * 6, 0.3, e.z + dz / L * 6));
  return addRide(pts, { cA: 0xffffff, cB: 0xa5d8ff, vmax: 13, v0: 4, lines: ['Wiii! Sanki!', 'Ale szybko! Trzymaj się!', 'Juhuu! Z górki na pazurki!'] });
})();
sledRide.sled = true;
// ---------- WESOŁE MIASTECZKO (v0.9.4): brama, karuzela z konikami, diabelski młyn, budki z łakociami, girlandy świateł ----------
const FAIR = { x0: 90, x1: 138, z0: 64, z1: 97 }, CAR1 = { x: 104, z: 80, r: 5 }, FW = { x: 126, y: 11, z: 81, R: 9 };
{
  const tC = T_COBBLE.clone(); tC.wrapS = tC.wrapT = THREE.RepeatWrapping; tC.repeat.set(12, 8); tC.needsUpdate = true;
  const pl = new THREE.Mesh(new THREE.PlaneGeometry(FAIR.x1 - FAIR.x0, FAIR.z1 - FAIR.z0), LM({ map: tC })); pl.rotation.x = -Math.PI / 2; pl.position.set((FAIR.x0 + FAIR.x1) / 2, 0.165, (FAIR.z0 + FAIR.z1) / 2); pl.receiveShadow = true; scene.add(pl);
  zs = parts.length;
  // brama wejściowa od zachodu
  for (const z of [75.5, 84.5]) { pcyl(0.45, 0.5, 6, 0xff6b9a, FAIR.x0, 3.15, z, 12); part(new THREE.SphereGeometry(0.6, 14, 10), 0xffd43b, FAIR.x0, 6.6, z); circles.push({ x: FAIR.x0, z, r: 0.55 }); }
  pb(0.6, 1.4, 10, 0x9775fa, FAIR.x0, 5.4, 80);
  // budki z łakociami przy południowym brzegu placu (lada od strony placu)
  for (const [x, c1, c2] of [[100, 0xffd8a8, 0xff922b], [108, 0xffc9de, 0xff6b9a], [116, 0xfff3bf, 0xfab005], [124, 0xc3fae8, 0x20c997], [132, 0xe5dbff, 0x9775fa]]) {
    pb(3, 2.4, 0.2, 0xffffff, x, 1.35, 95.9); pb(3, 1.0, 1.0, c1, x, 0.65, 94.4); pb(3.1, 0.08, 1.1, 0xffffff, x, 1.2, 94.4);
    for (const sx of [-1.45, 1.45]) pcyl(0.06, 0.06, 2.6, 0xffffff, x + sx, 1.45, 93.95, 6);
    for (let k = 0; k < 6; k++) pb(0.52, 0.08, 1.6, k % 2 ? 0xffffff : c2, x - 1.3 + k * 0.52, 2.75, 94.6);   // markiza w paski
    yc(x - 1.6, x + 1.6, 93.8, 96.1, -1, 2.6);
  }
  // słupki z girlandami żarówek dookoła placu
  zoneFlush(zs);
}
const fairArch = new THREE.Mesh(new THREE.PlaneGeometry(9, 1.8), new THREE.MeshBasicMaterial({ transparent: true, toneMapped: false, side: THREE.DoubleSide, map: canvasTex(768, 160, x => {
  const g = x.createLinearGradient(0, 0, 768, 0); ['#ff6b9a', '#ffd43b', '#69db7c', '#4dabf7', '#9775fa'].forEach((c, i) => g.addColorStop(i / 4, c)); x.fillStyle = g; x.beginPath(); x.roundRect(0, 0, 768, 160, 70); x.fill();
  x.fillStyle = '#fff'; x.font = 'bold 76px system-ui,sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('WESOŁE MIASTECZKO', 340, 84); x.font = EMOJI_FONT(96); x.fillText('🎡', 700, 86);
}) }));
fairArch.position.set(FAIR.x0 - 0.35, 5.4, 80); fairArch.rotation.y = -Math.PI / 2; scene.add(fairArch);
for (const [x, ic] of [[100, '🧇'], [108, '🍦'], [116, '🍿'], [124, '🥤'], [132, '🍭']]) { const s = sprite(ic, 1.3); s.position.set(x, 3.6, 94.2); scene.add(s); }
const fairBulbs = (() => {   // girlandy: kolorowe żarówki zwisające między słupkami (jedna siatka instancji)
  const posts = [[91, 66], [114, 66], [137, 66], [137, 81], [137, 96], [91, 96]], list = [], cols = [];
  for (const [x, z] of posts) { const m = mesh(cyl(0.08, 0.1, 4.6, 8), 0xffffff, x, 2.45, z); circles.push({ x, z, r: 0.2 }); }
  for (let i = 0; i < posts.length; i++) { const [ax, az] = posts[i], [bx, bz] = posts[(i + 1) % posts.length]; if (i === posts.length - 1) continue;
    for (let k = 0; k <= 22; k++) { const u = k / 22; list.push([ax + (bx - ax) * u, 4.6 - Math.sin(u * Math.PI) * 0.9, az + (bz - az) * u]); cols.push([0xff6b6b, 0xffd43b, 0x69db7c, 0x4dabf7, 0xf783ac][k % 5]); } }
  for (let k = 0; k <= 14; k++) { const u = k / 14; list.push([FAIR.x0, 6.4 - Math.sin(u * Math.PI) * 0.3, 75.5 + 9 * u]); cols.push([0xff6b6b, 0xffd43b, 0x69db7c, 0x4dabf7, 0xf783ac][k % 5]); }
  return instanced(new THREE.SphereGeometry(0.11, 8, 6), new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: false }), list, i => cols[i]);
})();
// scalanie wielu prostych brył w JEDNĄ siatkę z kolorami wierzchołków (v0.9.5: mniej wywołań rysowania = płynniej na tablecie)
function mergeB() {
  const gs = [], M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), Pv = new THREE.Vector3(), Sv = new THREE.Vector3();
  return {
    add(geo, c, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1) {
      let g = geo.index ? geo.toNonIndexed() : geo.clone(); for (const k of Object.keys(g.attributes)) if (k !== 'position' && k !== 'normal') g.deleteAttribute(k);
      g.applyMatrix4(M4.compose(Pv.set(x, y, z), Q.setFromEuler(E.set(rx, ry, rz)), Sv.set(sx, sy, sz)));
      const col = new THREE.Color(c), n = g.attributes.position.count, arr = new Float32Array(n * 3); for (let i = 0; i < n; i++) { arr[i * 3] = col.r; arr[i * 3 + 1] = col.g; arr[i * 3 + 2] = col.b; }
      g.setAttribute('color', new THREE.BufferAttribute(arr, 3)); gs.push(g); return this;
    },
    geo() { return mergeGeometries(gs); },
    mesh(mat = vcMat) { const m = new THREE.Mesh(mergeGeometries(gs), mat); m.castShadow = true; return m; },
  };
}
// karuzela: obrotowy podest z konikami i jednorożcami (w górę i w dół), pasiasty daszek, płotek z furtką od zachodu
const carousel = (() => {
  const base = new THREE.Group(); base.position.set(CAR1.x, 0.17, CAR1.z); scene.add(base);
  base.add(new THREE.Mesh(cyl(CAR1.r + 0.4, CAR1.r + 0.5, 0.35, 40), MAT(0x9775fa)));
  const rot = new THREE.Group(); rot.position.y = 0.2; base.add(rot);
  const st = mergeB();   // wszystko, co się kręci, ale się nie rusza względem podestu: jedna siatka
  st.add(cyl(CAR1.r, CAR1.r, 0.14, 40), 0xfff0f6, 0, 0.1, 0).add(cyl(0.7, 0.8, 4.4, 20), 0xffd43b, 0, 2.3, 0).add(sph(0.45), 0xffd43b, 0, 6.5, 0)
    .add(new THREE.CylinderGeometry(CAR1.r + 0.62, CAR1.r + 0.62, 0.5, 40, 1, true), 0xffd43b, 0, 4.35, 0);
  for (let k = 0; k < 16; k++) { const a0 = k / 16 * Math.PI * 2, seg = new THREE.ConeGeometry(CAR1.r + 0.6, 1.8, 2, 1, true, a0, Math.PI * 2 / 16); st.add(seg, k % 2 ? 0xff6b9a : 0xffffff, 0, 5.4, 0); }   // pasiasty daszek
  const horses = [], HC = [[0xffffff, 0xff8fc8, 1], [0xffc9de, 0x9775fa, 0], [0xe5dbff, 0xffd43b, 1], [0xc3fae8, 0xff6b9a, 0], [0xffffff, 0x74c0fc, 1], [0xfff3bf, 0xff922b, 0], [0xffdeeb, 0x69db7c, 1], [0xd0ebff, 0xf783ac, 0]];
  for (let i = 0; i < 8; i++) {
    const b = i / 8 * Math.PI * 2, hr = 3.6, px = Math.cos(b) * hr, pz = Math.sin(b) * hr; st.add(cyl(0.035, 0.035, 4.1, 8), 0xffd43b, px, 2.2, pz);
    const [bodyC, maneC, uni] = HC[i], hb = mergeB();
    hb.add(cap(0.24, 0.7), bodyC, 0, 0, 0, Math.PI / 2).add(cap(0.12, 0.34), bodyC, 0, 0.3, 0.42, -0.6).add(box(0.2, 0.22, 0.44), bodyC, 0, 0.52, 0.62, 0.45)
      .add(box(0.07, 0.2, 0.4), maneC, 0, 0.47, 0.34, -0.65).add(cap(0.06, 0.32), maneC, 0, 0.05, -0.55, -0.9).add(box(0.36, 0.07, 0.38), 0xe03131, 0, 0.25, -0.02);
    for (const sx of [-1, 1]) { hb.add(cone(0.05, 0.12, 6), bodyC, sx * 0.07, 0.7, 0.55); for (const sz of [-1, 1]) hb.add(cyl(0.05, 0.04, 0.56, 6), bodyC, sx * 0.13, -0.38, sz * 0.3, sz > 0 ? -0.55 : 0.25); }
    if (uni) hb.add(cone(0.04, 0.3, 8), 0xffd43b, 0, 0.75, 0.7, 0.55);
    const h = hb.mesh(); h.position.set(px, 1.2, pz); h.rotation.y = Math.atan2(Math.sin(b), -Math.cos(b)); rot.add(h); horses.push({ g: h, b, r: hr });
  }
  const sm = st.mesh(); sm.receiveShadow = true; rot.add(sm);
  const bl = []; for (let k = 0; k < 24; k++) { const a = k / 24 * Math.PI * 2; bl.push([Math.cos(a) * (CAR1.r + 0.64), 4.15, Math.sin(a) * (CAR1.r + 0.64)]); }
  const bulbs = new THREE.InstancedMesh(new THREE.SphereGeometry(0.09, 6, 4), new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: false }), bl.length); bl.forEach((p, i) => { tmpO.position.set(...p); tmpO.rotation.set(0, 0, 0); tmpO.scale.setScalar(1); tmpO.updateMatrix(); bulbs.setMatrixAt(i, tmpO.matrix); bulbs.setColorAt(i, new THREE.Color([0xff6b6b, 0xffffff, 0x4dabf7][i % 3])); }); rot.add(bulbs);
  return { base, rot, horses, ang: 0 };
})();
for (let k = 0; k < 20; k++) { const a0 = k / 20 * Math.PI * 2, a1 = (k + 1) / 20 * Math.PI * 2, am = (a0 + a1) / 2; if (Math.cos(am) < -0.93) continue; const r = CAR1.r + 1.1;
  railing(CAR1.x + Math.cos(a0) * r, CAR1.z + Math.sin(a0) * r, CAR1.x + Math.cos(a1) * r, CAR1.z + Math.sin(a1) * r, 0.17, 0xffd43b, 0.9); }
circles.push({ x: CAR1.x, z: CAR1.z, r: CAR1.r + 0.5 });
// diabelski młyn: koło w płaszczyźnie YZ (widać je od wejścia), 8 gondoli zawsze pionowo
const wheel = (() => {
  const g = new THREE.Group(); g.position.set(FW.x, FW.y, FW.z); scene.add(g);
  const wb = mergeB();
  for (const sx of [-0.8, 0.8]) { wb.add(new THREE.TorusGeometry(FW.R, 0.12, 8, 64), 0xffffff, sx, 0, 0, 0, Math.PI / 2).add(new THREE.TorusGeometry(FW.R * 0.55, 0.08, 8, 48), 0xff8fc8, sx, 0, 0, 0, Math.PI / 2);
    for (let k = 0; k < 16; k++) { const a = k / 16 * Math.PI * 2; wb.add(cyl(0.05, 0.05, FW.R, 6), 0xdee2e6, sx, Math.cos(a) * FW.R / 2, Math.sin(a) * FW.R / 2, a); } }
  wb.add(cyl(0.6, 0.6, 2.2, 16), 0xffd43b, 0, 0, 0, 0, 0, Math.PI / 2); g.add(wb.mesh());
  const bl = []; for (let k = 0; k < 32; k++) { const a = k / 32 * Math.PI * 2; for (const sx of [-0.84, 0.84]) bl.push([sx, Math.cos(a) * FW.R, Math.sin(a) * FW.R, k % 4]); }
  const bulbs = new THREE.InstancedMesh(new THREE.SphereGeometry(0.12, 6, 4), new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: false }), bl.length); bl.forEach((p, i) => { tmpO.position.set(p[0], p[1], p[2]); tmpO.rotation.set(0, 0, 0); tmpO.scale.setScalar(1); tmpO.updateMatrix(); bulbs.setMatrixAt(i, tmpO.matrix); bulbs.setColorAt(i, new THREE.Color([0xff6b6b, 0xffd43b, 0x69db7c, 0x4dabf7][p[3]])); }); g.add(bulbs);
  const att = [], gond = [], GC = [0xff6b9a, 0xffd43b, 0x69db7c, 0x4dabf7, 0x9775fa, 0xff922b, 0x20c997, 0xf783ac];
  for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2, o = new THREE.Object3D(); o.position.set(0, -Math.cos(a) * FW.R, -Math.sin(a) * FW.R); g.add(o); att.push(o);
    const gb = mergeB(); gb.add(box(1.5, 0.1, 1.4), GC[i], 0, -1.55, 0); for (const sx of [-0.72, 0.72]) gb.add(box(0.06, 0.55, 1.4), GC[i], sx, -1.28, 0); for (const sz of [-0.67, 0.67]) gb.add(box(1.5, 0.55, 0.06), GC[i], 0, -1.28, sz);
    gb.add(box(1.6, 0.12, 1.5), 0xffffff, 0, -0.45, 0); for (const sx of [-0.7, 0.7]) for (const sz of [-0.62, 0.62]) gb.add(cyl(0.025, 0.025, 1.0, 5), 0xffffff, sx, -0.95, sz);
    gb.add(box(1.2, 0.08, 0.4), 0xffffff, 0, -1.22, 0.42).add(cyl(0.05, 0.05, 0.45, 6), 0xadb5bd, 0, -0.2, 0);
    const gg = gb.mesh(); scene.add(gg); gond.push(gg); }
  // nogi (litera A z obu stron) i podest do wsiadania
  for (const sx of [-1.5, 1.5]) for (const sz of [-1, 1]) rodP(V3(FW.x + sx, 0.17, FW.z + sz * 6), V3(FW.x + sx * 0.8, FW.y, FW.z), 0.22, 0xffffff, 10);
  for (const sx of [-1.5, 1.5]) for (const sz of [-1, 1]) circles.push({ x: FW.x + sx, z: FW.z + sz * 6, r: 0.4 });
  return { g, att, gond, ang: 0 };
})();
{ const pad = new THREE.Mesh(cyl(1.6, 1.6, 0.12, 24), MAT(0xffd43b)); pad.position.set(FW.x - 2.6, 0.22, FW.z); scene.add(pad); }
const fwIcon = sprite('🎡', 3.2); fwIcon.position.set(FW.x, FW.y + FW.R + 3.5, FW.z); scene.add(fwIcon);
// morze: animowana tekstura fal + piana przy brzegu (woda zaczyna się na z = -117, do z = -124 można brodzić)
const waveTex = canvasTex(256, 256, (x, w, h) => { const g = x.createLinearGradient(0, 0, 0, 256); g.addColorStop(0, '#3aa6e8'); g.addColorStop(1, '#58bff2'); x.fillStyle = g; x.fillRect(0, 0, 256, 256);
  x.strokeStyle = 'rgba(255,255,255,.45)'; x.lineWidth = 3; for (let r = 0; r < 8; r++) { x.beginPath(); for (let i = 0; i <= 256; i += 8) x.lineTo(i, r * 32 + 10 + Math.sin(i / 20 + r) * 4); x.stroke(); } }, true);
waveTex.repeat.set(30, 12);
const sea = new THREE.Mesh(new THREE.PlaneGeometry(400, 160), LM({ map: waveTex, transparent: true, opacity: 0.92 })); sea.rotation.x = -Math.PI / 2; sea.position.set(0, 0.3, -197); sea.receiveShadow = true; scene.add(sea);
const foam = new THREE.Mesh(new THREE.PlaneGeometry(130, 1.4), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.7, toneMapped: false })); foam.rotation.x = -Math.PI / 2; foam.position.set(0, 0.32, -117.6); scene.add(foam);
for (let i = 0; i < 3; i++) { const t = new THREE.TorusGeometry(0.42, 0.17, 8, 16); t.rotateX(Math.PI / 2); part(t, 0x2b2b2b, 14.9, 0.15, 7.6, 0, 0, 0.17 + i * 0.33, 0); }   // opony przy warsztacie
part(new THREE.BoxGeometry(0.9, 0.6, 0.5), 0xe03131, 25.2, 0.15, 7.7, 0, 0, 0.3, 0); part(new THREE.BoxGeometry(0.5, 0.08, 0.1), 0x343a40, 25.2, 0.15, 7.7, 0, 0, 0.66, 0);
circles.push({ x: 14.9, z: 7.6, r: 0.6 }, { x: 25.2, z: 7.7, r: 0.5 });
const decor = new THREE.Mesh(mergeGeometries(parts), nearFade(LM({ vertexColors: true }))); decor.castShadow = decor.receiveShadow = true; scene.add(decor);
const FAC_MATS = { classic: LM({ map: T_CLASSIC, vertexColors: true }), modern: LM({ map: T_MODERN, vertexColors: true }), brick: LM({ map: T_BRICK, vertexColors: true }), shop: LM({ map: T_SHOP, vertexColors: true }),
  trim: LM({ vertexColors: true }), roof: LM({ map: T_ROOF }), asph: LM({ map: T_ASPH }), walk: LM({ map: T_WALK }), grass: LM({ map: T_GRASS }), curb: LM({ color: 0xc4c4c4 }), mark: LM({ color: 0xf2f2f2 }), sand: LM({ map: T_SAND }), cobble: LM({ map: T_COBBLE }) };
for (const k in G) { if (!G[k].i.length) continue; const m = new THREE.Mesh(G[k].build(), FAC_MATS[k]); m.receiveShadow = true; m.castShadow = ['classic', 'modern', 'brick', 'shop', 'trim'].includes(k); scene.add(m); }
const ground = new THREE.Mesh(new THREE.PlaneGeometry(600, 600), LM({ map: canvasTex(256, 256, (x, w, h) => noiseFill(x, w, h, '#86b866', 1500, 0.15), true) }));
ground.material.map.repeat.set(120, 120); ground.rotation.x = -Math.PI / 2; ground.position.y = -0.08; ground.receiveShadow = true; scene.add(ground);   // pod obniżoną jezdnią
const trunks = instanced(cyl(0.16, 0.24, 2.6, 7), nearFade(LM({ color: 0x7a5236 })), treeSpots.map(([x, z]) => [x, 1.45, z]));
const crowns = instanced(new THREE.IcosahedronGeometry(1.9, 1), nearFade(LM({ color: 0xffffff }), 3.5), treeSpots.map(([x, z]) => [x, 4.0, z, rand() * 6, rr(0.85, 1.15)]), () => pickS([0x5fae3e, 0x4f9e35, 0x6dbb47, 0x7cc552, 0x5aa83a, 0xf2a7c3]));
trunks.castShadow = crowns.castShadow = true; crowns.receiveShadow = true;
treeSpots.forEach(([x, z]) => circles.push({ x, z, r: 0.45 }));
const KITTEN_START = [-53.5, -51.5];
const flowerOK = ([x, z]) => !trampolineAt(x, z) && !puddleAt(x, z) && !pitAt(x, z) && ((x - POND.x) / 10) ** 2 + ((z - POND.z) / 5.6) ** 2 > 1 && Math.hypot(x + 24, z - 21) > 2.6 && Math.hypot(x - KITTEN_START[0], z - KITTEN_START[1]) > 1.6;
instanced(new THREE.SphereGeometry(0.18, 8, 6), MAT(0xffffff), flowerSpots.filter(flowerOK).map(([x, z]) => [x, 0.3, z]), () => pickS([0xff6b9a, 0xffd43b, 0xffffff, 0xb197fc, 0xff8787, 0x74c0fc]));
const puffs = []; for (let c = 0; c < 10; c++) { const a = rr(0, Math.PI * 2), d = rr(170, 260), y = rr(32, 55); for (let k = 0; k < 5; k++) puffs.push([Math.cos(a) * d + (k - 2) * 9, y + (k % 2) * 4, Math.sin(a) * d + rr(-3, 3), 0, rr(7, 11)]); }
// (chmury z kul usunięte w v0.9 – są namalowane na niebie)

// ================= POSTACIE =================
const hairMat = c => MAT(c, { side: THREE.DoubleSide });
function capMesh(head, c, patch) {
  mesh(GEO('capc', () => new THREE.SphereGeometry(0.47, 20, 10, 0, Math.PI * 2, 0, 1.45)), MAT(c, { side: THREE.DoubleSide }), 0, 0.04, 0, head);
  const bill = mesh(cyl(0.32, 0.32, 0.035, 20), c, 0, 0.12, 0.4, head); bill.scale.set(1, 1, 0.75); bill.rotation.x = 0.12;
  mesh(sph(0.04), c, 0, 0.51, 0, head);
  if (patch) mesh(cyl(0.12, 0.12, 0.02, 16), patch, 0, 0.33, 0.375, head).rotation.x = Math.PI / 2 - 0.66;
}
function teddy(color, parent, x, y, z) {
  const g = new THREE.Group(); g.position.set(x, y, z); parent.add(g);
  mesh(sph(0.15), color, 0, 0, 0, g).scale.set(1, 1.1, 0.9); mesh(sph(0.12), color, 0, 0.2, 0.02, g);
  mesh(sph(0.05), color === 0xf8f9fa ? 0xffc9de : 0xf1d3a8, 0, 0.18, 0.11, g);
  for (const s of [-1, 1]) { mesh(sph(0.05), color, 0.09 * s, 0.3, 0, g); mesh(sph(0.022), 0x222222, 0.045 * s, 0.23, 0.11, g); mesh(sph(0.055), color, 0.13 * s, -0.02, 0.06, g); mesh(sph(0.06), color, 0.07 * s, -0.15, 0.06, g); }
  return g;
}
function toyItem(g, it) {
  if (!it) return;
  if (it.kind === 'bear') return teddy(it.color, g, -0.46, 0.82, 0.14);
  const t = new THREE.Group(); t.position.set(-0.46, 0.82, 0.14); g.add(t);
  if (it.kind === 'doll') { mesh(cone(0.16, 0.28, 12), 0xff8fc8, 0, -0.04, 0, t); mesh(sph(0.1), 0xffd9c4, 0, 0.17, 0, t); mesh(GEO('dollhair', () => new THREE.SphereGeometry(0.11, 12, 8, 0, Math.PI * 2, 0, 1.7)), it.color, 0, 0.18, -0.01, t); for (const s of [-1, 1]) mesh(sph(0.018), 0x222222, 0.035 * s, 0.18, 0.09, t); }
  if (it.kind === 'uniplush') { mesh(cap(0.1, 0.16), 0xffffff, 0, 0, 0, t).rotation.x = Math.PI / 2; mesh(sph(0.1), 0xffffff, 0, 0.12, 0.13, t); mesh(cone(0.025, 0.12, 8), 0xffd43b, 0, 0.24, 0.16, t).rotation.x = 0.4; mesh(sph(0.05), 0xff8fc8, 0, 0.14, 0.03, t); mesh(sph(0.045), 0xb197fc, 0, 0.06, -0.14, t); }
  if (it.kind === 'catplush') { mesh(sph(0.13), it.color, 0, 0, 0, t); mesh(sph(0.11), it.color, 0, 0.17, 0.02, t); for (const s of [-1, 1]) { mesh(cone(0.04, 0.08, 4), it.color, 0.06 * s, 0.27, 0.02, t); mesh(sph(0.018), 0x222222, 0.04 * s, 0.19, 0.11, t); } }
}
function headItem(head, it) {
  if (!it) return; const c = it.color, GOLD = 0xffd43b;
  if (it.kind === 'bow') { mesh(torus(0.445, 0.03, Math.PI), c, 0, 0.02, 0.04, head); const b = new THREE.Group(); b.position.set(0.24, 0.37, 0.14); b.rotation.z = -0.5; head.add(b);
    for (const s of [-1, 1]) mesh(sph(0.1), c, 0.1 * s, 0, 0, b).scale.set(1, 0.7, 0.45); mesh(sph(0.05), 0xff4d6d, 0, 0, 0.02, b); }
  if (it.kind === 'tiara') { mesh(torus(0.445, 0.025, Math.PI), GOLD, 0, 0.02, 0.06, head).rotation.x = 0.25;
    [[0, 0.47, 0.2, 0.07, 0.2], [-0.13, 0.44, 0.18, 0.05, 0.14], [0.13, 0.44, 0.18, 0.05, 0.14]].forEach(([x, y, z, r, h]) => mesh(cone(r, h, 6), GOLD, x, y, z, head).rotation.x = 0.25);
    mesh(sph(0.045), 0xff6b9a, 0, 0.42, 0.24, head); }
  if (it.kind === 'crown') { const cr = new THREE.Group(); cr.position.y = 0.4; head.add(cr); mesh(cyl(0.24, 0.27, 0.14, 12), GOLD, 0, 0, 0, cr);
    for (let i = 0; i < 5; i++) { const a = i / 5 * Math.PI * 2; mesh(cone(0.07, 0.2, 6), GOLD, Math.sin(a) * 0.24, 0.16, Math.cos(a) * 0.24, cr); mesh(sph(0.045), [0xff6b6b, 0x4dabf7, 0x69db7c][i % 3], Math.sin(a) * 0.265, 0.01, Math.cos(a) * 0.265, cr); } }
  if (it.kind === 'cap') capMesh(head, c, null);
  if (it.kind === 'sunhat') { mesh(cyl(0.78, 0.78, 0.04, 24), c, 0, 0.28, 0, head).rotation.x = -0.12; mesh(cyl(0.36, 0.42, 0.3, 20), c, 0, 0.44, 0, head);
    mesh(cyl(0.425, 0.425, 0.07, 20), 0xff8fc8, 0, 0.33, 0, head); mesh(sph(0.08), 0xff6b9a, 0.38, 0.36, 0.14, head); }
  if (it.kind === 'witch') { mesh(cyl(0.68, 0.68, 0.04, 24), c, 0, 0.3, 0, head); const h = mesh(cone(0.36, 0.9, 20), c, 0, 0.75, -0.04, head); h.rotation.x = -0.18;
    for (const [x, y, z] of [[0.12, 0.6, 0.27], [-0.14, 0.8, 0.2], [0.05, 0.98, 0.1]]) mesh(sph(0.045), GOLD, x, y, z, head); }
  if (it.kind === 'flowers') for (let i = 0; i < 9; i++) { const a = i / 9 * Math.PI * 2; mesh(sph(0.075), [0xff8fc8, 0xffd43b, 0xffffff, 0xb197fc][i % 4], Math.sin(a) * 0.4, 0.3, Math.cos(a) * 0.4, head); }
  if (it.kind === 'cat') for (const s of [-1, 1]) { mesh(cone(0.14, 0.28, 4), c, 0.24 * s, 0.38, 0, head).rotation.z = -0.35 * s; mesh(cone(0.08, 0.18, 4), 0xffffff, 0.235 * s, 0.37, 0.05, head).rotation.z = -0.35 * s; }
  if (it.kind === 'bunny') for (const s2 of [-1, 1]) { const e = mesh(cap(0.085, 0.42), c, 0.15 * s2, 0.68, -0.02, head); e.rotation.z = -0.18 * s2; const ii = mesh(cap(0.045, 0.32), 0xffb3c6, 0.15 * s2 + 0.005 * s2, 0.68, 0.05, head); ii.rotation.z = -0.18 * s2; }
  if (it.kind === 'unicorn') { mesh(cone(0.08, 0.42, 12), c, 0, 0.5, 0.18, head).rotation.x = 0.4; for (const s of [-1, 1]) mesh(cone(0.1, 0.2, 8), 0xffc9de, 0.28 * s, 0.33, -0.05, head).rotation.z = -0.5 * s;
    [0xff8787, 0xffd43b, 0x74c0fc].forEach((cc, i) => mesh(sph(0.11), cc, 0, 0.3 - i * 0.2, -0.44, head)); }
}
const wingMat = LM({ color: 0xe5dbff, transparent: true, opacity: 0.75, side: THREE.DoubleSide });
function extras(g, head, o, u) {
  const j = o.jewel;
  if (j && j.kind === 'earrings') for (const s of [-1, 1]) { mesh(sph(0.04), j.color, 0.43 * s, -0.1, 0.04, head); mesh(sph(0.03), 0xff6b9a, 0.43 * s, -0.17, 0.04, head); }
  if (j && j.kind === 'heart') { mesh(torus(0.31, 0.016), 0xffd43b, 0, 1.19, 0, g).rotation.x = Math.PI / 2; mesh(heartGeo, j.color, 0, 1.0, 0.37, g).scale.setScalar(0.14); }
  if (j && j.kind === 'pearls') for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; mesh(sph(0.045), 0xffffff, Math.sin(a) * 0.31, 1.18 - Math.max(0, Math.cos(a)) * 0.06, Math.cos(a) * 0.31, g); }
  if (j && j.kind === 'bracelets') u.arms.forEach((a, i) => mesh(torus(0.1, 0.028), i ? 0xffd43b : j.color, 0, -0.37, 0, a).rotation.x = Math.PI / 2);
  if (j && j.kind === 'glasses') { for (const s of [-1, 1]) mesh(heartGeo, j.color, 0.15 * s, 0.04, 0.44, head).scale.set(0.2, 0.2, 0.06); mesh(box(0.08, 0.02, 0.02), j.color, 0, 0.06, 0.45, head); }
  const b = o.bag;
  if (b && b.kind === 'wings') { u.wings = [-1, 1].map(s => { const p = new THREE.Group(); p.position.set(0.06 * s, 1.05, -0.33); g.add(p); const w = mesh(GEO('wingG', () => new THREE.CircleGeometry(0.5, 20)), wingMat, 0.32 * s, 0.1, 0, p); w.scale.set(0.65, 1, 1); return p; }); }
  else if (b && b.kind === 'backpack') { mesh(box(0.48, 0.52, 0.24), b.color, 0, 0.95, -0.42, g); mesh(heartGeo, 0xff8fc8, 0, 0.98, -0.55, g).scale.set(0.16, 0.16, 0.06); for (const s of [-1, 1]) mesh(box(0.05, 0.5, 0.04), b.color, 0.2 * s, 1.0, 0.33, g); }
  else if (b) { mesh(box(0.035, 0.95, 0.035), b.color, 0.02, 1.0, 0.37, g).rotation.z = 0.62;
    if (b.kind === 'heartbag') mesh(heartGeo, b.color, 0.42, 0.66, 0.12, g).scale.setScalar(0.3);
    else { mesh(box(0.28, 0.22, 0.1), b.color, 0.43, 0.68, 0.08, g); mesh(torus(0.07, 0.015, Math.PI), b.color, 0.43, 0.79, 0.08, g); mesh(sph(0.03), 0xffd43b, 0.43, 0.7, 0.14, g); } }
  if (o.pack) { const k = o.pack.bonus > 100 ? 1.25 : o.pack.bonus > 50 ? 1.12 : 1; mesh(box(0.46 * k, 0.5 * k, 0.24 * k), o.pack.color, 0, 0.95, -0.42 - 0.05 * k, g);
    mesh(cyl(0.09, 0.09, 0.03, 16), 0xffd43b, 0, 0.95, -0.55 - 0.08 * k, g).rotation.x = Math.PI / 2; for (const s of [-1, 1]) mesh(box(0.05, 0.5, 0.04), o.pack.color, 0.2 * s, 1.0, 0.33, g); }
  toyItem(g, o.toy);
}
function buildFigure(o) {
  const g = new THREE.Group(), skin = o.skin ?? 0xffd8b8, u = { tails: [], eyes: [] };
  const topM = o.dress ? clothMat(o.dress) : o.top ? clothMat(o.top) : MAT(o.shirt);
  const sleeve = o.dress ? 'puff' : o.top ? o.top.sleeve : (o.sleeve || 'long');
  const legKind = o.dress ? 'bare' : o.bottom ? o.bottom.len : 'long';
  const botM = o.bottom ? clothMat(o.bottom) : MAT(o.pants ?? skin);
  u.legs = [-1, 1].map(s => { const p = new THREE.Group(); p.position.set(0.14 * s, 0.58, 0); g.add(p);
    mesh(cap(0.12, 0.3), legKind === 'long' ? botM : MAT(skin), 0, -0.27, 0, p); mesh(sph(0.14), o.shoes ?? 0xffffff, 0, -0.5, 0.05, p).scale.set(1, 0.7, 1.3); return p; });
  if (legKind === 'short') mesh(cyl(0.33, 0.37, 0.3), botM, 0, 0.55, 0, g);
  if (legKind === 'skirt') mesh(cone(0.52, 0.5, 24), botM, 0, 0.66, 0, g);
  mesh(cyl(0.3, 0.36, 0.62), topM, 0, 0.9, 0, g);
  if (o.skirtC) mesh(cone(0.6, 0.75, 20), o.skirtC, 0, 0.78, 0, g);
  if (o.dress) mesh(o.dress.len === 'long' ? cone(0.72, 1.1, 24) : cone(0.58, 0.6, 24), topM, 0, o.dress.len === 'long' ? 0.62 : 0.8, 0, g);
  u.arms = [-1, 1].map(s => { const p = new THREE.Group(); p.position.set(0.37 * s, 1.12, 0); g.add(p);
    mesh(cap(0.09, 0.3), sleeve === 'long' ? topM : MAT(skin), 0, -0.22, 0, p);
    if (sleeve !== 'long') mesh(sph(sleeve === 'puff' ? 0.15 : 0.125), topM, 0, -0.04, 0, p);
    mesh(sph(0.1), skin, 0, -0.46, 0, p); return p; });
  const head = new THREE.Group(); head.position.y = 1.6; g.add(head); u.head = head;
  mesh(sph(0.42), skin, 0, 0, 0, head);
  for (const s of [-1, 1]) {
    const e = new THREE.Group(); e.position.set(0.15 * s, 0.03, 0.39); head.add(e); u.eyes.push(e);
    mesh(sph(0.065), o.eyes ?? 0x222222, 0, 0, 0, e).scale.z = 0.5; mesh(sph(0.024), 0xffffff, -0.02, 0.03, 0.035, e);
    mesh(sph(0.075), 0xffa8a8, 0.25 * s, -0.09, 0.33, head).scale.set(1, 0.6, 0.4);
  }
  mesh(torus(0.07, 0.02, Math.PI), 0x9c2c2c, 0, -0.13, 0.405, head).rotation.z = Math.PI;
  const hm = hairMat(o.hair ?? 0x5a3825), style = o.style || 'short';
  mesh(GEO('hcap', () => new THREE.SphereGeometry(0.455, 24, 12, 0, Math.PI * 2, 0, 1.25)), hm, 0, 0.02, -0.02, head);
  if (style === 'long' || style === 'ponytail') {
    mesh(GEO('hb' + style, () => new THREE.SphereGeometry(0.47, 24, 12, Math.PI, Math.PI, 0, style === 'long' ? 2.5 : 2.25)), hm, 0, 0, -0.02, head);
    for (const s of [-1, 1]) mesh(style === 'long' ? cap(0.09, 0.55) : cap(0.09, 0.28), hm, 0.41 * s, style === 'long' ? -0.3 : -0.14, 0.06, head);
  }
  if (style === 'long') mesh(box(0.74, 0.7, 0.14), hm, 0, -0.5, -0.3, head);
  if (style === 'ponytail') { const p = new THREE.Group(); p.position.set(0, 0.32, -0.38); head.add(p); u.tails.push(p);
    mesh(torus(0.075, 0.035), 0xff6b9a, 0, 0, 0, p).rotation.x = 1.2; mesh(sph(0.13), hm, 0, -0.06, -0.06, p); mesh(cap(0.1, 0.25), hm, 0, -0.3, -0.09, p); }
  if (style === 'pigtails') for (const s of [-1, 1]) { const p = new THREE.Group(); p.position.set(0.44 * s, 0.12, -0.1); head.add(p); u.tails.push(p);
    mesh(sph(0.14), hm, 0, 0, 0, p); mesh(cap(0.1, 0.22), hm, 0.05 * s, -0.24, 0, p); mesh(sph(0.05), 0xff6b9a, 0.02 * s, 0.07, 0.07, p); }
  if (style === 'bob') mesh(GEO('hbbob', () => new THREE.SphereGeometry(0.475, 24, 12, Math.PI * 0.85, Math.PI * 1.3, 0, 2.0)), hm, 0, 0, -0.02, head);
  if (style === 'bun') { mesh(GEO('hbbun', () => new THREE.SphereGeometry(0.47, 24, 12, Math.PI, Math.PI, 0, 1.9)), hm, 0, 0, -0.02, head); mesh(sph(0.2), hm, 0, 0.4, -0.2, head); }
  if (o.glasses) { for (const s of [-1, 1]) mesh(torus(0.09, 0.016), o.glasses, 0.15 * s, 0.03, 0.43, head); mesh(box(0.1, 0.02, 0.02), o.glasses, 0, 0.04, 0.44, head); }
  if (o.mustache) for (const s of [-1, 1]) mesh(cap(0.04, 0.1), o.mustache, 0.07 * s, -0.07, 0.41, head).rotation.z = Math.PI / 2 + 0.35 * s;
  if (o.beard) { mesh(GEO('beard', () => new THREE.SphereGeometry(0.445, 20, 8, 0, Math.PI, 1.95, 0.85)), hairMat(o.beard), 0, 0, 0, head); mesh(cap(0.035, 0.14), o.beard, 0, -0.085, 0.415, head).rotation.z = Math.PI / 2; }
  if (o.capColor) capMesh(head, o.capColor, o.capPatch);
  headItem(head, o.head);
  extras(g, head, o, u);
  g.userData = u; return castAll(g);
}
function buildDog() {
  const g = new THREE.Group(), B = 0xd9a066, D = 0x8b5a2b, u = { eyes: [] };
  mesh(cap(0.32, 0.55), B, 0, 0.62, 0, g).rotation.x = Math.PI / 2;
  const head = new THREE.Group(); head.position.set(0, 1.0, 0.55); g.add(head); u.head = head;
  mesh(sph(0.36), B, 0, 0, 0, head); mesh(sph(0.17), 0xf1d3a8, 0, -0.08, 0.3, head).scale.set(1.1, 0.8, 1); mesh(sph(0.07), 0x222222, 0, -0.02, 0.46, head);
  for (const s of [-1, 1]) { u.eyes.push(mesh(sph(0.055), 0x222222, 0.13 * s, 0.09, 0.31, head)); const ear = mesh(sph(0.16), D, 0.31 * s, -0.02, -0.02, head); ear.scale.set(0.5, 1.2, 0.8); ear.rotation.z = 0.3 * s; }
  mesh(torus(0.3, 0.05), 0xfa5252, 0, 0.85, 0.42, g).rotation.x = 1.2;
  u.legs = [[-0.18, 0.3], [0.18, 0.3], [-0.18, -0.3], [0.18, -0.3]].map(([x, z]) => { const p = new THREE.Group(); p.position.set(x, 0.5, z); g.add(p); mesh(cap(0.09, 0.22), B, 0, -0.24, 0, p); return p; });
  const tp = new THREE.Group(); tp.position.set(0, 0.75, -0.55); g.add(tp); mesh(cap(0.06, 0.3), D, 0, 0.2, 0, tp); tp.rotation.x = -0.7; u.tail = tp;
  g.userData = u; return castAll(g);
}
function buildBunny() {
  const g = new THREE.Group(), W = 0xffffff, u = { eyes: [] };
  mesh(sph(0.38), W, 0, 0.45, 0, g).scale.set(1, 1, 1.1); mesh(sph(0.13), W, 0, 0.45, -0.42, g);
  const head = new THREE.Group(); head.position.set(0, 0.98, 0.16); g.add(head); u.head = head;
  mesh(sph(0.3), W, 0, 0, 0, head); mesh(sph(0.05), 0xff8fab, 0, -0.04, 0.29, head);
  u.ears = [-1, 1].map(s => { const p = new THREE.Group(); p.position.set(0.11 * s, 0.22, -0.02); head.add(p); mesh(cap(0.07, 0.38), W, 0, 0.28, 0, p); mesh(cap(0.035, 0.3), 0xffc9de, 0, 0.28, 0.05, p); p.rotation.z = -0.15 * s; return p; });
  for (const s of [-1, 1]) { u.eyes.push(mesh(sph(0.05), 0x222222, 0.11 * s, 0.05, 0.25, head)); mesh(sph(0.12), W, 0.16 * s, 0.1, 0.25, g).scale.set(1, 0.6, 1.5); }
  g.userData = u; return castAll(g);
}
function buildCat() {
  const g = new THREE.Group(), O = 0xffa94d, u = { eyes: [] };
  mesh(cap(0.2, 0.3), O, 0, 0.35, 0, g).rotation.x = Math.PI / 2;
  const head = new THREE.Group(); head.position.set(0, 0.64, 0.3); g.add(head); u.head = head;
  mesh(sph(0.25), O, 0, 0, 0, head);
  for (const s of [-1, 1]) { mesh(cone(0.09, 0.18, 4), O, 0.13 * s, 0.22, 0, head); u.eyes.push(mesh(sph(0.04), 0x222222, 0.09 * s, 0.04, 0.22, head)); }
  mesh(sph(0.03), 0xff8fab, 0, -0.03, 0.25, head);
  u.legs = [[-0.1, 0.18], [0.1, 0.18], [-0.1, -0.18], [0.1, -0.18]].map(([x, z]) => { const p = new THREE.Group(); p.position.set(x, 0.25, z); g.add(p); mesh(cap(0.06, 0.12), O, 0, -0.12, 0, p); return p; });
  const tp = new THREE.Group(); tp.position.set(0, 0.42, -0.3); g.add(tp); mesh(cap(0.05, 0.35), O, 0, 0.22, 0, tp); tp.rotation.x = -0.6; u.tail = tp;
  g.userData = u; return castAll(g);
}
function buildHedgehog() {
  const g = new THREE.Group(), u = { eyes: [] }, F = 0xe0c3a0;
  const geo = GEO('hedge', () => { const q = new THREE.IcosahedronGeometry(0.42, 2), pos = q.attributes.position, v = new THREE.Vector3();
    for (let i = 0; i < pos.count; i++) { v.fromBufferAttribute(pos, i); const h = Math.abs(Math.sin(v.x * 37.1 + v.y * 17.3 + v.z * 29.7)); if (v.z < 0.22 && v.y > -0.18 && h > 0.45) v.multiplyScalar(1.35); pos.setXYZ(i, v.x, v.y, v.z); }
    q.computeVertexNormals(); return q; });
  mesh(geo, 0x7a5c45, 0, 0.36, 0, g).scale.set(1, 0.85, 1.15);
  const head = new THREE.Group(); head.position.set(0, 0.32, 0.38); g.add(head); u.head = head;
  mesh(cone(0.2, 0.36, 12), F, 0, 0, 0.12, head).rotation.x = Math.PI / 2; mesh(sph(0.05), 0x222222, 0, 0, 0.31, head);
  for (const s of [-1, 1]) { u.eyes.push(mesh(sph(0.04), 0x222222, 0.1 * s, 0.08, 0.06, head)); mesh(sph(0.06), F, 0.16 * s, 0.14, -0.04, head); }
  u.legs = [[-0.15, 0.15], [0.15, 0.15], [-0.15, -0.15], [0.15, -0.15]].map(([x, z]) => { const p = new THREE.Group(); p.position.set(x, 0.14, z); g.add(p); mesh(cap(0.05, 0.06), F, 0, -0.07, 0, p); return p; });
  g.userData = u; return castAll(g);
}
const shadowMat = new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.2, depthWrite: false });
const blobs = [];
function blob(r) { const m = new THREE.Mesh(GEO('blob', () => new THREE.CircleGeometry(1, 20)), shadowMat); m.rotation.x = -Math.PI / 2; m.scale.setScalar(r); m.visible = !renderer.shadowMap.enabled; scene.add(m); blobs.push(m); return m; }

// ================= POSTAĆ GRACZA: PIESZO, NA HULAJNODZE, W AUCIE =================
// KS: skala postaci względem świata (v0.9). Postacie, pojazdy gracza i zwierzaki są mniejsze, więc ulice, chodniki i budynki wyglądają przestronniej.
const KS = 0.8;
let martNear = null, martIn = false;   // supermarket: najbliższy produkt (żółty guzik pokazuje jego ikonkę)
const avatar = new THREE.Group(); avatar.scale.setScalar(KS); scene.add(avatar);
avatar.rotation.order = 'YXZ';   // obrót + pochylenie (zjeżdżalnia, huśtawka)
const scooter = new THREE.Group(); avatar.add(scooter);   // zawartość buduje rebuildScooter()
let carG = null;
// koła z warsztatu: s = -1 lewa, 1 prawa strona; dekoracja felgi leży w płaszczyźnie XY grupy „hub” (patrzy na zewnątrz)
const starShape = new THREE.Shape(); for (let k = 0; k < 10; k++) { const an = Math.PI / 2 + k * Math.PI / 5, rad = k % 2 ? 0.09 : 0.22; k ? starShape.lineTo(Math.cos(an) * rad, Math.sin(an) * rad) : starShape.moveTo(Math.cos(an) * rad, Math.sin(an) * rad); }
const starGeo = new THREE.ShapeGeometry(starShape);
const candyMat = LM({ map: canvasTex(128, 128, x => { for (let k = 0; k < 12; k++) { x.fillStyle = k % 2 ? '#ffffff' : '#ff6b6b'; x.beginPath(); x.moveTo(64, 64); x.arc(64, 64, 64, k / 12 * 6.283, (k + 1) / 12 * 6.283); x.fill(); } }) });
function wheelMesh(it, s) {
  const w = new THREE.Group(), k = it.kind, c = it.color, big = k === 'monster', R = big ? 0.46 : 0.33, W = big ? 0.36 : 0.25;
  if (k === 'donut') { const d = mesh(torus(0.23, 0.11), 0xe8b27a, 0, 0, 0, w); d.rotation.y = Math.PI / 2; const ic = mesh(torus(0.23, 0.085), c, 0.05 * s, 0, 0, w); ic.rotation.y = Math.PI / 2;
    for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2; mesh(box(0.03, 0.06, 0.03), RAINBOW[i % RAINBOW.length], 0.13 * s, Math.sin(a) * 0.23, Math.cos(a) * 0.23, w); } return w; }
  mesh(cyl(R, R, W, 18), 0x2b2b2b, 0, 0, 0, w).rotation.z = Math.PI / 2;
  if (big) for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; const tb = mesh(box(W + 0.02, 0.1, 0.12), 0x1e1e1e, 0, Math.sin(a) * R, Math.cos(a) * R, w); tb.rotation.x = -a; }
  const hub = new THREE.Group(); hub.position.x = (W / 2 + 0.012) * s; hub.rotation.y = s * Math.PI / 2; w.add(hub);
  const disc = (r, col, z = 0, mat) => { const m = mesh(cyl(r, r, 0.02, 20), mat || col, 0, 0, z, hub); m.rotation.x = Math.PI / 2; return m; };
  if (k === 'basic') disc(0.15, 0xffffff);
  if (k === 'rim') { disc(0.22, c); disc(0.06, 0xffffff, 0.012); }
  if (k === 'spokes') { mesh(torus(0.21, 0.03), c, 0, 0, 0, hub); for (let i = 0; i < 6; i++) mesh(box(0.035, 0.4, 0.02), c, 0, 0, 0, hub).rotation.z = i * Math.PI / 6; mesh(sph(0.05), c, 0, 0, 0.01, hub); }
  if (k === 'flower') { disc(0.24, 0xffffff); for (let i = 0; i < 5; i++) { const a = i / 5 * Math.PI * 2; mesh(sph(0.075), c, Math.cos(a) * 0.12, Math.sin(a) * 0.12, 0.02, hub).scale.z = 0.3; } mesh(sph(0.06), 0xffd43b, 0, 0, 0.03, hub).scale.z = 0.3; }
  if (k === 'star') { disc(0.24, 0xffffff); mesh(starGeo, MAT(c, { side: THREE.DoubleSide }), 0, 0, 0.015, hub); }
  if (k === 'heart') { disc(0.24, 0xffffff); mesh(heartGeo, c, 0, 0, 0.02, hub).scale.set(0.36, 0.36, 0.06); }
  if (k === 'rainbow') ['#ff6b6b', '#ffa94d', '#ffe066', '#69db7c', '#4dabf7', '#9775fa'].forEach((cc, i) => mesh(torus(0.25 - i * 0.035, 0.018), new THREE.Color(cc).getHex(), 0, 0, 0, hub));
  if (k === 'neon') { mesh(torus(0.22, 0.04), MAT(c, { emissive: c, emissiveIntensity: 0.9 }), 0, 0, 0, hub); disc(0.07, c, 0, MAT(c, { emissive: c })); }
  if (k === 'candy') disc(0.25, 0, 0, candyMat);
  if (k === 'monster') { disc(0.22, 0x868e96); for (let i = 0; i < 5; i++) { const a = i / 5 * Math.PI * 2; mesh(sph(0.035), 0xdee2e6, Math.cos(a) * 0.12, Math.sin(a) * 0.12, 0.02, hub); } }
  return w;
}
function buildPlayerCar() {
  const carIt = ITEM[save.wear.car], paint = save.wear.paint && ITEM[save.wear.paint], wheel = ITEM[save.wear.wheel || 'w1'];
  const bodyM = paint ? clothMat(paint) : MAT(carIt.color), big = wheel.kind === 'monster', lift = big ? 0.14 : 0, R = big ? 0.46 : 0.33;
  const g = new THREE.Group(), b = new THREE.Group(); b.position.y = lift; g.add(b);
  mesh(box(1.5, 0.45, 2.7), bodyM, 0, 0.5, 0, b);
  mesh(box(1.44, 0.24, 0.95), bodyM, 0, 0.84, 0.82, b); mesh(box(1.44, 0.24, 0.72), bodyM, 0, 0.84, -0.96, b);
  const gl = ITEM[save.wear.glass || 's1']; mesh(box(1.3, 0.42, 0.06), gl.pattern ? clothMat(gl) : MAT(gl.color), 0, 1.12, 0.32, b).rotation.x = -0.35;
  mesh(box(1.0, 0.18, 0.55), 0xffffff, 0, 0.82, -0.35, b); mesh(box(1.0, 0.5, 0.12), 0xffffff, 0, 1.02, -0.62, b);
  mesh(torus(0.15, 0.03), 0x343a40, 0, 1.08, 0.12, b).rotation.x = -1.0;
  for (const sx of [-1, 1]) { mesh(sph(0.11), 0xfffbe6, 0.5 * sx, 0.62, 1.36, b); mesh(box(0.25, 0.12, 0.05), 0xff4d4d, 0.5 * sx, 0.6, -1.36, b);
    const h = mesh(heartGeo, 0xffffff, 0.765 * sx, 0.55, 0.1, b); h.scale.set(0.35, 0.35, 0.2); h.rotation.y = sx * Math.PI / 2; }
  const wheels = [];
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) { const w = wheelMesh(wheel, sx); w.position.set((big ? 0.84 : 0.78) * sx, R, 0.9 * sz); g.add(w); wheels.push(w); }
  g.userData = { wheels, R, lift };
  return castAll(g);
}
// podglądy do kart w warsztacie (rysowane na canvasie)
function paintIcon(it) {
  if (it._img) return it._img;
  const c = document.createElement('canvas'); c.width = 120; c.height = 80; const x = c.getContext('2d');
  x.fillStyle = x.createPattern(patCanvas(it), 'repeat');
  x.beginPath(); x.moveTo(6, 58); x.lineTo(8, 40); x.quadraticCurveTo(10, 34, 18, 33); x.lineTo(34, 31); x.lineTo(46, 14); x.quadraticCurveTo(48, 12, 53, 12); x.lineTo(80, 12); x.quadraticCurveTo(84, 12, 86, 15);
  x.lineTo(98, 31); x.lineTo(110, 34); x.quadraticCurveTo(116, 36, 116, 42); x.lineTo(116, 58); x.closePath(); x.fill(); x.strokeStyle = 'rgba(0,0,0,.35)'; x.lineWidth = 2; x.stroke();
  x.fillStyle = '#d6f1ff'; x.beginPath(); x.moveTo(51, 17); x.lineTo(79, 17); x.lineTo(90, 30); x.lineTo(41, 30); x.closePath(); x.fill();
  for (const wx of [30, 92]) { x.fillStyle = '#2b2b2b'; x.beginPath(); x.arc(wx, 60, 12, 0, 7); x.fill(); x.fillStyle = '#ddd'; x.beginPath(); x.arc(wx, 60, 5, 0, 7); x.fill(); }
  return it._img = c.toDataURL();
}
function wheelIcon(it) {
  if (it._img) return it._img;
  const c = document.createElement('canvas'); c.width = c.height = 96; const x = c.getContext('2d'), col = hex(it.color), k = it.kind;
  const circ = (r, f, cx = 48, cy = 48) => { x.fillStyle = f; x.beginPath(); x.arc(cx, cy, r, 0, 7); x.fill(); };
  if (k === 'donut') { circ(44, '#e8b27a'); circ(37, col); for (let i = 0; i < 14; i++) { const a = i / 14 * 6.283; x.fillStyle = hex(RAINBOW[i % RAINBOW.length]); x.fillRect(48 + Math.cos(a) * 26 - 3, 48 + Math.sin(a) * 26 - 2, 6, 4); } circ(14, '#fff'); return it._img = c.toDataURL(); }
  circ(k === 'monster' ? 47 : 42, '#2b2b2b');
  if (k === 'monster') for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283; circ(5, '#111', 48 + Math.cos(a) * 43, 48 + Math.sin(a) * 43); }
  if (k === 'basic') circ(18, '#fff');
  if (k === 'rim') { circ(27, col); circ(7, '#fff'); }
  if (k === 'spokes') { x.strokeStyle = col; x.lineWidth = 5; x.beginPath(); x.arc(48, 48, 26, 0, 7); x.stroke(); for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI; x.beginPath(); x.moveTo(48 - Math.cos(a) * 26, 48 - Math.sin(a) * 26); x.lineTo(48 + Math.cos(a) * 26, 48 + Math.sin(a) * 26); x.stroke(); } circ(7, col); }
  if (k === 'flower') { circ(29, '#fff'); for (let i = 0; i < 5; i++) { const a = i / 5 * 6.283; circ(10, col, 48 + Math.cos(a) * 14, 48 + Math.sin(a) * 14); } circ(8, '#ffd43b'); }
  if (k === 'star') { circ(29, '#fff'); x.fillStyle = col; x.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? 11 : 26; x.lineTo(48 + Math.cos(a) * r, 48 + Math.sin(a) * r); } x.fill(); }
  if (k === 'heart') { circ(29, '#fff'); x.fillStyle = col; x.beginPath(); x.moveTo(48, 68); x.bezierCurveTo(22, 52, 30, 30, 48, 40); x.bezierCurveTo(66, 30, 74, 52, 48, 68); x.fill(); }
  if (k === 'rainbow') ['#ff6b6b', '#ffa94d', '#ffe066', '#69db7c', '#4dabf7', '#9775fa'].forEach((cc, i) => { x.strokeStyle = cc; x.lineWidth = 4.5; x.beginPath(); x.arc(48, 48, 30 - i * 4.6, 0, 7); x.stroke(); });
  if (k === 'neon') { x.shadowColor = col; x.shadowBlur = 14; x.strokeStyle = col; x.lineWidth = 7; x.beginPath(); x.arc(48, 48, 26, 0, 7); x.stroke(); circ(9, col); x.shadowBlur = 0; }
  if (k === 'candy') for (let i = 0; i < 12; i++) { x.fillStyle = i % 2 ? '#fff' : col; x.beginPath(); x.moveTo(48, 48); x.arc(48, 48, 30, i / 12 * 6.283, (i + 1) / 12 * 6.283); x.fill(); }
  if (k === 'monster') { circ(25, '#868e96'); for (let i = 0; i < 5; i++) { const a = i / 5 * 6.283; circ(4, '#dee2e6', 48 + Math.cos(a) * 14, 48 + Math.sin(a) * 14); } }
  return it._img = c.toDataURL();
}

// ================= HULAJNOGA: kolor, kółka (opona + felga z wzorem), chorągiewka, trąbka =================
const Y_UP = new THREE.Vector3(0, 1, 0);
function rodM(a, b, r, mat, parent) {   // walec między dwoma punktami
  const d = new THREE.Vector3().subVectors(b, a), m = mesh(cyl(r, r, 1, 8), mat, (a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2, parent);
  m.scale.y = d.length(); m.quaternion.setFromUnitVectors(Y_UP, d.normalize()); return m;
}
function scWheel(it, parent, z) {
  const R = it.R || 0.2, t = R * 0.26, w = new THREE.Group(), sp = new THREE.Group(); w.position.set(0, R, z); w.add(sp); parent.add(w);
  const tyre = mesh(GEO('sctyre' + R, () => new THREE.TorusGeometry(R - t, t, 10, 30)), it.tyre ?? 0x2b2b2b, 0, 0, 0, sp); tyre.rotation.y = Math.PI / 2;
  if (it.kind === 'monster') for (let i = 0; i < 14; i++) { const a = i / 14 * Math.PI * 2, b = mesh(box(0.13, 0.05, 0.06), 0x1e1e1e, 0, Math.sin(a) * R, Math.cos(a) * R, sp); b.rotation.x = -a; }
  const rimR = R - t * 1.55, k = it.kind, c = it.color, sc = rimR / 0.13;
  mesh(cyl(rimR, rimR, 0.09, 20), 0xe9ecef, 0, 0, 0, sp).rotation.z = Math.PI / 2;   // bęben felgi między oponą
  for (const s of [-1, 1]) {   // wzór felgi po obu stronach koła
    const hub = new THREE.Group(); hub.position.x = s * 0.047; hub.rotation.y = s * Math.PI / 2; sp.add(hub);
    const disc = (r, col, zz = 0, mat) => { const m = mesh(cyl(r, r, 0.012, 20), mat || col, 0, 0, zz, hub); m.rotation.x = Math.PI / 2; return m; };
    if (k === 'solid') { disc(rimR, c); for (let i = 0; i < 5; i++) { const a = i / 5 * 6.283; disc(rimR * 0.2, 0x495057, 0.004).position.set(Math.cos(a) * rimR * 0.58, Math.sin(a) * rimR * 0.58, 0.004); } disc(rimR * 0.3, 0xffffff, 0.008); }
    if (k === 'spokes') { mesh(torus(rimR * 0.93, 0.014), c, 0, 0, 0, hub); for (let i = 0; i < 6; i++) mesh(box(0.016, rimR * 1.86, 0.01), c, 0, 0, 0.002, hub).rotation.z = i * Math.PI / 6; disc(rimR * 0.3, c, 0.006); }
    if (k === 'star') { disc(rimR, 0xffffff); mesh(starGeo, MAT(c, { side: THREE.DoubleSide }), 0, 0, 0.008, hub).scale.setScalar(rimR / 0.22 * 0.95); }
    if (k === 'heart') { disc(rimR, 0xffffff); mesh(heartGeo, c, 0, 0, 0.01, hub).scale.set(rimR * 1.5, rimR * 1.5, 0.03); }
    if (k === 'flower') { disc(rimR, 0xffffff); for (let i = 0; i < 5; i++) { const a = i / 5 * 6.283; mesh(sph(0.05), c, Math.cos(a) * rimR * 0.5, Math.sin(a) * rimR * 0.5, 0.008, hub).scale.set(sc * 0.75, sc * 0.75, 0.25); } mesh(sph(0.04), 0xffd43b, 0, 0, 0.01, hub).scale.set(sc * 0.7, sc * 0.7, 0.3); }
    if (k === 'neon') { mesh(torus(rimR * 0.85, 0.022), MAT(c, { emissive: c, emissiveIntensity: 0.9 }), 0, 0, 0, hub); disc(rimR * 0.35, c, 0.004, MAT(c, { emissive: c })); }
    if (k === 'rainbow') { disc(rimR, 0xffffff); ['#ff6b6b', '#ffa94d', '#ffe066', '#69db7c', '#4dabf7', '#9775fa'].forEach((cc, i) => mesh(torus(rimR * (0.92 - i * 0.14), 0.011), new THREE.Color(cc).getHex(), 0, 0, 0.007, hub)); }
    if (k === 'monster') { disc(rimR, 0x868e96); for (let i = 0; i < 5; i++) { const a = i / 5 * 6.283; mesh(sph(0.022), 0xdee2e6, Math.cos(a) * rimR * 0.55, Math.sin(a) * rimR * 0.55, 0.01, hub); } }
  }
  return sp;
}
const flagCache = new Map();
function flagCanvas(it) {
  if (flagCache.has(it.id)) return flagCache.get(it.id);
  const c = document.createElement('canvas'); c.width = 128; c.height = 96; const x = c.getContext('2d'), k = it.kind;
  if (k === 'pennant') { x.fillStyle = hex(it.color); x.beginPath(); x.moveTo(0, 0); x.lineTo(128, 48); x.lineTo(0, 96); x.closePath(); x.fill(); x.fillStyle = '#fff'; x.beginPath(); x.moveTo(0, 36); x.lineTo(70, 48); x.lineTo(0, 60); x.closePath(); x.fill(); }
  else if (k === 'rainbow') ['#ff6b6b', '#ffa94d', '#ffe066', '#69db7c', '#4dabf7', '#9775fa'].forEach((cc, i) => { x.fillStyle = cc; x.fillRect(0, i * 16, 128, 17); });
  else { x.fillStyle = hex(it.color); x.fillRect(0, 0, 128, 96); x.strokeStyle = 'rgba(255,255,255,.9)'; x.lineWidth = 7; x.strokeRect(4, 4, 120, 88);
    x.font = EMOJI_FONT(60); x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText({ heart: '❤️', star: '⭐', crown: '👑', unicorn: '🦄' }[k] || '❤️', 64, 52); }
  flagCache.set(it.id, c); return c;
}
function buildScooter() {
  const w = save.wear, col = ITEM[w.sc] || ITEM.sc1, wi = ITEM[w.sw] || ITEM.sw1, R = wi.R || 0.2, lift = R - 0.2;
  const g = new THREE.Group(), bodyM = col.pattern ? clothMat(col) : MAT(col.color), metal = MAT(0xced4da), dark = MAT(0x343a40);
  const dy = 0.38 + lift, zf = 0.76 + lift * 0.7, zr = -0.82 - lift * 0.7, H = new THREE.Vector3(0, 1.35 + lift, 0.36), V = (x, y, z) => new THREE.Vector3(x, y, z);
  // deska: zaokrąglone rogi, fazowane krawędzie, szara nakładka antypoślizgowa
  mesh(GEO('scdeck', () => { const sh = new THREE.Shape(), a = 0.25, l = 0.62, r = 0.13;
    sh.moveTo(-a + r, -l); sh.lineTo(a - r, -l); sh.quadraticCurveTo(a, -l, a, -l + r); sh.lineTo(a, l - r); sh.quadraticCurveTo(a, l, a - r, l); sh.lineTo(-a + r, l); sh.quadraticCurveTo(-a, l, -a, l - r); sh.lineTo(-a, -l + r); sh.quadraticCurveTo(-a, -l, -a + r, -l);
    const e = new THREE.ExtrudeGeometry(sh, { depth: 0.05, bevelEnabled: true, bevelThickness: 0.02, bevelSize: 0.02, bevelSegments: 2, curveSegments: 6 }); e.rotateX(Math.PI / 2); e.translate(0, 0.035, 0); return e; }), bodyM, 0, dy, -0.06, g);
  mesh(box(0.4, 0.012, 1.0), dark, 0, dy + 0.058, -0.08, g);
  mesh(box(0.14, 0.05, 0.03), 0xff4d4d, 0, dy, -0.7, g);   // odblask z tyłu
  // tył: widelec i błotnik nad kołem
  for (const sx of [-1, 1]) rodM(V(sx * 0.075, dy - 0.02, -0.55), V(sx * 0.075, R, zr), 0.02, metal, g);
  const fender = mesh(GEO('fend' + R, () => new THREE.TorusGeometry(R + 0.035, 0.03, 6, 14, Math.PI * 0.62)), bodyM, 0, R, zr, g); fender.rotation.y = Math.PI / 2;
  // przód: widelec, kolumna kierownicy, kierownica z chwytami i frędzlami, lampka
  const top = V(0, R + 0.44, zf - 0.09);
  for (const sx of [-1, 1]) rodM(V(sx * 0.075, R, zf), V(sx * 0.075, top.y, top.z), 0.022, metal, g);
  mesh(box(0.2, 0.06, 0.08), metal, 0, top.y, top.z, g);
  rodM(V(0, dy, 0.5), top, 0.05, bodyM, g);
  rodM(top, H, 0.045, bodyM, g);
  rodM(V(-0.42, H.y, H.z), V(0.42, H.y, H.z), 0.034, metal, g);
  for (const sx of [-1, 1]) { mesh(cap(0.05, 0.14), 0xff6b9a, 0.44 * sx, H.y, H.z, g).rotation.z = Math.PI / 2;
    [0xffffff, 0xff8fc8, 0xb197fc].forEach((tc, i) => { const t2 = mesh(cone(0.018, 0.22, 5), tc, sx * (0.53 + i * 0.012), H.y - 0.1, H.z + (i - 1) * 0.025, g); t2.rotation.x = Math.PI; t2.rotation.z = sx * 0.25; }); }
  mesh(sph(0.055), MAT(0xfff3bf, { emissive: 0xffe066, emissiveIntensity: 0.6 }), 0, R + 0.66, zf - 0.04, g);
  const wheels = [scWheel(wi, g, zf), scWheel(wi, g, zr)];
  // chorągiewka na tyczce (macha na wietrze)
  let flag = null;
  const fi = w.sf && ITEM[w.sf];
  if (fi) {
    rodM(V(0.2, dy + 0.04, -0.62), V(0.2, dy + 1.8, -0.66), 0.014, MAT(0xffffff), g); mesh(sph(0.035), 0xffd43b, 0.2, dy + 1.82, -0.66, g);
    if (!fi._tex) { fi._tex = new THREE.CanvasTexture(flagCanvas(fi)); fi._tex.colorSpace = THREE.SRGBColorSpace; }
    const fg = new THREE.PlaneGeometry(0.62, 0.44, 8, 1); fg.translate(0.31, -0.22, 0);
    const fm = mesh(fg, LM({ map: fi._tex, side: THREE.DoubleSide, alphaTest: 0.5, transparent: fi.kind === 'pennant' }), 0.2, dy + 1.77, -0.66, g); fm.rotation.y = Math.PI / 2;
    flag = { geo: fg, base: Float32Array.from(fg.attributes.position.array) };
  }
  // trąbka / dzwonek / kaczuszka na kierownicy
  const hi = w.sh && ITEM[w.sh];
  if (hi) {
    const hb = new THREE.Group(); hb.position.copy(H); g.add(hb); const k = hi.kind;
    if (k === 'bulb') { mesh(sph(0.075), 0xfa5252, -0.3, 0.07, -0.05, hb); const c = mesh(cone(0.06, 0.22, 14), 0xfab005, -0.3, 0.07, 0.1, hb); c.rotation.x = -Math.PI / 2; }
    if (k === 'bell') { mesh(sph(0.07), 0xdee2e6, 0.27, 0.05, 0, hb).scale.y = 0.65; mesh(sph(0.02), 0x868e96, 0.27, 0.1, 0, hb); mesh(box(0.08, 0.015, 0.02), 0x868e96, 0.2, 0.05, 0.05, hb); }
    if (k === 'duck') { mesh(sph(0.085), 0xffd43b, 0, 0.1, 0.02, hb).scale.set(1, 0.8, 1.25); mesh(sph(0.058), 0xffd43b, 0, 0.2, 0.08, hb); const bk = mesh(cone(0.028, 0.07, 8), 0xff922b, 0, 0.19, 0.155, hb); bk.rotation.x = Math.PI / 2; for (const sx of [-1, 1]) mesh(sph(0.013), 0x222222, 0.027 * sx, 0.225, 0.125, hb); }
    if (k === 'trumpet') { rodM(V(0.28, 0.06, -0.1), V(0.28, 0.06, 0.1), 0.018, MAT(0xfab005), hb); const c = mesh(cone(0.07, 0.18, 14), 0xfab005, 0.28, 0.06, 0.18, hb); c.rotation.x = -Math.PI / 2; }
    if (k === 'magic') { rodM(V(0.27, 0, 0), V(0.27, 0.22, 0.04), 0.012, MAT(0xffffff), hb); const st = mesh(starGeo, MAT(0xffd43b, { emissive: 0xffd43b, emissiveIntensity: 0.6, side: THREE.DoubleSide }), 0.27, 0.27, 0.05, hb); st.scale.setScalar(0.5); }
  }
  g.userData = { wheels, R, lift, flag };
  return castAll(g);
}
function rebuildScooter(fx) {
  while (scooter.children.length) scooter.remove(scooter.children[0]);
  const b = bake(buildScooter()); scooter.add(b); scooter.userData = b.userData;
  if (fx) { P.spin = 0; burst(tmpV.copy(P.pos).setY(P.pos.y + 1.2), 40, RAINBOW, 7, 6); }
}
function waveFlag(t, sp) {
  const f = scooter.userData.flag; if (!f) return;
  const a = f.geo.attributes.position, amp = 0.035 + Math.min(sp, 10) * 0.006;
  for (let i = 0; i < a.count; i++) { const x = f.base[i * 3]; a.array[i * 3 + 2] = Math.sin(x * 10 - t * (7 + sp * 0.8)) * amp * (x / 0.62); }
  a.needsUpdate = true;
}
// podglądy do kart w warsztacie
function scIcon(it) {
  if (it._img) return it._img;
  const c = document.createElement('canvas'); c.width = 120; c.height = 80; const x = c.getContext('2d'), pat = x.createPattern(patCanvas(it), 'repeat');
  x.lineCap = 'round'; x.strokeStyle = 'rgba(0,0,0,.35)'; x.lineWidth = 10; x.beginPath(); x.moveTo(92, 58); x.lineTo(82, 12); x.stroke();
  x.strokeStyle = pat; x.lineWidth = 7; x.beginPath(); x.moveTo(92, 58); x.lineTo(82, 12); x.stroke();
  x.strokeStyle = '#adb5bd'; x.lineWidth = 5; x.beginPath(); x.moveTo(70, 12); x.lineTo(94, 12); x.stroke();
  x.fillStyle = pat; x.beginPath(); x.roundRect(16, 50, 78, 11, 5); x.fill(); x.strokeStyle = 'rgba(0,0,0,.35)'; x.lineWidth = 1.5; x.stroke();
  for (const wx of [22, 96]) { x.fillStyle = '#2b2b2b'; x.beginPath(); x.arc(wx, 66, 11, 0, 7); x.fill(); x.fillStyle = '#ff6b9a'; x.beginPath(); x.arc(wx, 66, 5, 0, 7); x.fill(); }
  return it._img = c.toDataURL();
}
function swIcon(it) {
  if (it._img) return it._img;
  const c = document.createElement('canvas'); c.width = c.height = 96; const x = c.getContext('2d'), col = hex(it.color), R = 46 * (it.R || 0.2) / 0.33, k = it.kind, r = R * 0.6;
  const circ = (rr, f, cx = 48, cy = 48) => { x.fillStyle = f; x.beginPath(); x.arc(cx, cy, rr, 0, 7); x.fill(); };
  circ(R, hex(it.tyre ?? 0x2b2b2b));
  if (k === 'monster') for (let i = 0; i < 14; i++) { const a = i / 14 * 6.283; circ(R * 0.12, '#111', 48 + Math.cos(a) * R * 0.96, 48 + Math.sin(a) * R * 0.96); }
  x.strokeStyle = 'rgba(255,255,255,.2)'; x.lineWidth = 2; x.beginPath(); x.arc(48, 48, R * 0.82, 0, 7); x.stroke();
  if (k === 'solid') { circ(r, col); for (let i = 0; i < 5; i++) { const a = i / 5 * 6.283; circ(r * 0.2, '#495057', 48 + Math.cos(a) * r * 0.58, 48 + Math.sin(a) * r * 0.58); } circ(r * 0.3, '#fff'); }
  if (k === 'spokes') { circ(r, '#e9ecef'); x.strokeStyle = col; x.lineWidth = 3.5; x.beginPath(); x.arc(48, 48, r * 0.92, 0, 7); x.stroke(); for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI; x.beginPath(); x.moveTo(48 - Math.cos(a) * r * 0.92, 48 - Math.sin(a) * r * 0.92); x.lineTo(48 + Math.cos(a) * r * 0.92, 48 + Math.sin(a) * r * 0.92); x.stroke(); } circ(r * 0.28, col); }
  if (k === 'star') { circ(r, '#fff'); x.fillStyle = col; x.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? r * 0.42 : r * 0.92; x.lineTo(48 + Math.cos(a) * rr, 48 + Math.sin(a) * rr); } x.fill(); }
  if (k === 'heart') { circ(r, '#fff'); const q = r / 26; x.fillStyle = col; x.beginPath(); x.moveTo(48, 48 + 18 * q); x.bezierCurveTo(48 - 26 * q, 48 + 2 * q, 48 - 18 * q, 48 - 20 * q, 48, 48 - 8 * q); x.bezierCurveTo(48 + 18 * q, 48 - 20 * q, 48 + 26 * q, 48 + 2 * q, 48, 48 + 18 * q); x.fill(); }
  if (k === 'flower') { circ(r, '#fff'); for (let i = 0; i < 5; i++) { const a = i / 5 * 6.283; circ(r * 0.32, col, 48 + Math.cos(a) * r * 0.5, 48 + Math.sin(a) * r * 0.5); } circ(r * 0.26, '#ffd43b'); }
  if (k === 'neon') { circ(r, '#e9ecef'); x.shadowColor = col; x.shadowBlur = 12; x.strokeStyle = col; x.lineWidth = 6; x.beginPath(); x.arc(48, 48, r * 0.8, 0, 7); x.stroke(); circ(r * 0.32, col); x.shadowBlur = 0; }
  if (k === 'rainbow') { circ(r, '#fff'); ['#ff6b6b', '#ffa94d', '#ffe066', '#69db7c', '#4dabf7', '#9775fa'].forEach((cc, i) => { x.strokeStyle = cc; x.lineWidth = 3.5; x.beginPath(); x.arc(48, 48, r * (0.92 - i * 0.14), 0, 7); x.stroke(); }); }
  if (k === 'monster') { circ(r, '#868e96'); for (let i = 0; i < 5; i++) { const a = i / 5 * 6.283; circ(r * 0.13, '#dee2e6', 48 + Math.cos(a) * r * 0.55, 48 + Math.sin(a) * r * 0.55); } }
  return it._img = c.toDataURL();
}
function flagIcon(it) {
  if (it._img) return it._img;
  const c = document.createElement('canvas'); c.width = 120; c.height = 80; const x = c.getContext('2d');
  x.strokeStyle = '#868e96'; x.lineWidth = 5; x.lineCap = 'round'; x.beginPath(); x.moveTo(18, 78); x.lineTo(18, 6); x.stroke();
  x.fillStyle = '#ffd43b'; x.beginPath(); x.arc(18, 6, 5, 0, 7); x.fill();
  x.drawImage(flagCanvas(it), 21, 9, 86, 64); if (it.kind !== 'pennant') { x.strokeStyle = 'rgba(0,0,0,.2)'; x.lineWidth = 1.5; x.strokeRect(21, 9, 86, 64); }
  return it._img = c.toDataURL();
}
const pShadow = blob(0.95);
let kid;
const P = { pos: avatar.position, vx: 0, vz: 0, vy: 0, spd: 0, turnV: 0, heading: Math.PI / 2, grounded: true, coyote: 0, jumpBuf: 0, squash: 0, kick: 0, spin: 1, splashT: 0, walkT: 0, mode: save.mode || 'scooter', lock: null, fly: false };
avatar.position.set(11, 0.02, 1.6);
const MODES = { walk: { icon: '🚶‍♀️', v: 5, acc: 5, r: 0.6, line: 'Idziemy pieszo!' }, scooter: { icon: '🛴', v: 9, acc: 3.2, r: 0.85, line: 'Hulajnoga! Jedziemy!' }, car: { icon: '🚗', v: 13, acc: 2.3, r: 1.35, line: 'Brum, brum! Jedziemy autkiem!' }, kart: { icon: '🏎️', v: 13.5, acc: 3.4, r: 0.95, line: 'Gokart!' } };
for (const m of Object.values(MODES)) m.r *= KS;   // promień kolizji pasuje do mniejszej postaci
function kidLook() {
  const w = save.wear, it = id => id ? ITEM[id] : null, dress = it(w.dress);
  if (w.pack) w.pack = it(w.pack) ? w.pack : null;
  return { ...CONFIG.kid, dress, top: dress ? null : it(w.top), bottom: dress ? null : it(w.bottom), head: it(w.head), jewel: it(w.jewel), bag: it(w.bag), toy: it(w.toy), pack: it(w.pack) };
}
function rebuildKid(fx) {
  if (kid) { avatar.remove(kid); if (kid.userData.glb) glbRigs.delete(kid.userData); }
  const lk = kidLook(), mp = lk.dress && lk.dress.model && charProtos[lk.dress.model] || charProtos.kid;   // sukienka z własnym modelem 3D (np. księżniczki)
  kid = mp ? makeGlbFigure(mp, null, lk) : bake(buildFigure(lk)); avatar.add(kid);
  if (typeof state !== 'undefined' && state === 'shop' && kid.userData.glb) pickShopAnim(kid.userData, 'cheer');   // nowa rzecz w sklepie = radość   // scalone kawałki = mniej rysowania
  if (fx) { P.spin = 0; burst(tmpV.copy(P.pos).setY(P.pos.y + 1.5), 40, RAINBOW, 7, 6); }
}
function rebuildCar(fx) {
  if (carG) { avatar.remove(carG); carG = null; }
  if (save.wear.car) { carG = bake(buildPlayerCar()); avatar.add(carG); }
  if (fx) { P.spin = 0; burst(tmpV.copy(P.pos).setY(P.pos.y + 1.2), 50, RAINBOW, 8, 6); }
}
function renderModes() {
  const el = $('modes'); el.innerHTML = '';
  for (const m of ['walk', 'scooter', ...(save.wear.car ? ['car'] : [])]) {
    const b = document.createElement('div'); b.className = 'mode' + (P.mode === m ? ' on' : ''); b.textContent = MODES[m].icon;
    b.addEventListener('pointerdown', e => { e.stopPropagation(); setMode(m); }); el.appendChild(b);
  }
}
let jumpIcon = '', shopAnim = 'wave', shopAnimT = 0;
const SHOP_ANIMS = ['wave', 'cheer', 'dance', 'squat', 'jumpjack'];
function pickShopAnim(u, want) {   // sklep: co kilka sekund inny ruch (losowo), po przymierzeniu radość
  const av = SHOP_ANIMS.filter(a => u.actions && u.actions[a]); if (!av.length) return;
  let n = want && av.includes(want) ? want : shopAnim; for (let k = 0; k < 5 && n === shopAnim && !want; k++) n = av[Math.floor(Math.random() * av.length)];
  shopAnim = n; shopAnimT = 0;
}
function syncJumpIcon() { const j = martNear ? 'buy' + martNear.icon : P.cart === 'push' ? 'cartIn' : P.mode === 'car' ? 'car' : 'jump'; if (j !== jumpIcon) { jumpIcon = j; $('jump').innerHTML = j === 'car' ? '📯' : j === 'cartIn' ? '🛒' : j.startsWith('buy') ? `<span style="font-size:1.15em">${j.slice(3)}</span>` : JUMP_SVG; } }   // klakson w autku, produkt w sklepie
function setMode(m, quiet) {
  if (m === 'car' && !save.wear.car) m = 'scooter';
  const changed = P.mode !== m; P.mode = m; save.mode = m; persist(); renderModes();
  syncJumpIcon(); updateHornBtn();
  engineSet((m === 'car' || m === 'kart') && state !== 'start');
  if (changed && !quiet) { SFX.pop(); say(MODES[m].line); P.spin = 0; burst(tmpV.copy(P.pos).setY(P.pos.y + 1.2), 25, RAINBOW, 6, 5); }
}
function equip(it) {
  const w = save.wear, s = it.slot;
  if (s === 'car') { w.car = it.id; rebuildCar(); P.mode = 'car'; save.mode = 'car'; renderModes(); return; }
  if (s === 'paint' || s === 'wheel' || s === 'glass') { w[s] = it.id; rebuildCar(true); return; }
  if (s === 'pack') { w.pack = it.id; rebuildKid(true); hud(true); return; }
  if (SC_SLOTS.includes(s)) { w[s] = (s === 'sf' || s === 'sh') && w[s] === it.id ? null : it.id; rebuildScooter(true); updateHornBtn(); return; }
  if (s === 'top' || s === 'bottom') { w[s] = it.id; w.dress = null; }
  else w[s] = w[s] === it.id ? null : it.id;   // drugie dotknięcie zdejmuje rzecz
  rebuildKid(true);
}
function updateHornBtn() { const it = save.wear.sh && ITEM[save.wear.sh], on = P.mode === 'scooter' && !!it; $('horn').style.display = on ? 'flex' : 'none'; if (it) $('horn').textContent = it.icon; }
const isWorn = it => it.slot === 'dress' ? save.wear.dress === it.id : (it.slot === 'top' || it.slot === 'bottom') ? !save.wear.dress && save.wear[it.slot] === it.id : save.wear[it.slot] === it.id;

// ================= MONETY I DIAMENCIKI =================
const coinSpots = [];
const coinLine = (x0, z0, x1, z1, n, y = 1.05) => { for (let i = 0; i < n; i++) { const t = i / (n - 1); coinSpots.push(new THREE.Vector3(x0 + (x1 - x0) * t, y, z0 + (z1 - z0) * t)); } };
[[-60, -46], [-33, -7], [7, 33], [46, 60]].forEach(([a, b], k) => { for (const r of ROADS) { const lane = k % 2 ? 1.4 : -1.4; coinLine(a, r + lane, b, r + lane, 5); coinLine(r - lane, a, r - lane, b, 5); } });
for (const x of ROADS) for (const z of ROADS) [2.2, 3.1, 2.2].forEach((y, i) => coinSpots.push(new THREE.Vector3(x - 1.4 + i * 1.4, y, z)));
for (const t of trampolines) [2.9, 4.4, 5.9].forEach(y => coinSpots.push(new THREE.Vector3(t.x, y, t.z)));
// plac zabaw: alejka, nad kłodami i dziurą w mostku, chwiejny mostek, taras wieży, wzdłuż spiralnych zjeżdżalni
coinLine(0, 66.5, 0, 74, 4);
for (const lz of [81.6, 84, 86.4]) coinSpots.push(new THREE.Vector3(-24, TH + 1.75, lz));
[-17.7, -17.25, -16.8].forEach(x => coinSpots.push(new THREE.Vector3(x, TH + 1.6, 92)));
coinLine(-10, 88.6, -10, 79.6, 4, TH + 1.05);
for (let k = 0; k < 8; k++) { const a = k / 8 * Math.PI * 2; coinSpots.push(new THREE.Vector3(16 + Math.cos(a) * 2.6, TOP + 1.05, 94.6 + Math.sin(a) * 2.6)); }
for (const r of rides) if (r.len > 60) for (let u = 0.1; u < 0.95; u += 0.075) coinSpots.push(r.curve.getPointAt(u).add(new THREE.Vector3(0, 1.0, 0)));
// nowe dzielnice: na torze (zbiera się też w wyścigu), przy fontannie na rynku, w parku, na promenadzie i na molo
for (let s0 = 20; s0 < TRK.len - 10; s0 += 12) { const p = TRK.at(s0, 0, new THREE.Vector3()); p.y = 1.05; coinSpots.push(p); }
for (let k = 0; k < 10; k++) { const a = k / 10 * Math.PI * 2; coinSpots.push(new THREE.Vector3(FOUNT.x + Math.cos(a) * 5, 1.05, FOUNT.z + Math.sin(a) * 5)); }
coinLine(-140, 30, -90, 30, 6); coinLine(-50, -69, 50, -69, 11); coinLine(30, -116, 30, -138, 5, 1.5);
// diamenciki: rzadsze, w ciekawych miejscach (na trampolinach wysoko, pod tęczą, na końcach ulic, w parku i ogrodzie)
const gemSpots = [
  ...trampolines.map(t => new THREE.Vector3(t.x, 7.6, t.z)),
  [0, 1.3, -24], [61, 1.3, 0], [-62, 1.3, 40], [0, 1.3, 62], [40, 1.3, -62], [-40, 1.3, 61],
  [-50, 1.4, -54.5], [-30, 1.4, 10.5], [-10, 1.4, 30], [6.5, 1.4, 6.5], [-6.5, 1.4, -32], [46.3, 1.4, -32], [33, 1.4, 46.5], [-46.3, 1.4, 46.3],
].map(p => p.isVector3 ? p : new THREE.Vector3(...p));
gemSpots.push(new THREE.Vector3(30, 1.9, -141), new THREE.Vector3(-30, 2.6, -90), new THREE.Vector3(FOUNT.x, 4.2, FOUNT.z), new THREE.Vector3(118, 1.4, 0), new THREE.Vector3(16, TOP + 1.4, 97.6), new THREE.Vector3(-10.6, TH + 1.4, 77.2), launchRide.gem.clone());
// monetka: wypukły, zaokrąglony rant + dwie tarcze z wytłoczonym serduszkiem, perełkami i obwódką (mapa normalnych liczona z canvasu)
function coinFace() {
  const S = 256, c = document.createElement('canvas'); c.width = c.height = S; const h = c.getContext('2d');
  const heart = (x, cx, cy, s) => { x.beginPath(); x.moveTo(cx, cy + s * 0.95); x.bezierCurveTo(cx - s * 1.45, cy + s * 0.05, cx - s * 0.7, cy - s * 1.05, cx, cy - s * 0.35); x.bezierCurveTo(cx + s * 0.7, cy - s * 1.05, cx + s * 1.45, cy + s * 0.05, cx, cy + s * 0.95); x.fill(); };
  // mapa wysokości: jasne = wypukłe
  h.fillStyle = '#000'; h.fillRect(0, 0, S, S);
  h.filter = 'blur(2.5px)'; h.fillStyle = '#fff'; heart(h, 128, 132, 52);
  for (let i = 0; i < 18; i++) { const a = i / 18 * Math.PI * 2; h.beginPath(); h.arc(128 + Math.cos(a) * 100, 128 + Math.sin(a) * 100, 6, 0, 7); h.fill(); }
  h.strokeStyle = '#bbb'; h.lineWidth = 4; h.beginPath(); h.arc(128, 128, 86, 0, 7); h.stroke();
  h.fillStyle = '#888'; for (const [x, y] of [[84, 70], [176, 76], [180, 182]]) { h.beginPath(); for (let k = 0; k < 10; k++) { const a = -Math.PI / 2 + k * Math.PI / 5, r = k % 2 ? 4 : 10; h.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r); } h.fill(); }
  h.filter = 'none';
  const H = h.getImageData(0, 0, S, S).data, at = (x, y) => H[((Math.min(S - 1, Math.max(0, y)) * S) + Math.min(S - 1, Math.max(0, x))) * 4] / 255;
  const nc = document.createElement('canvas'), cc = document.createElement('canvas'); nc.width = nc.height = cc.width = cc.height = S;
  const nx = nc.getContext('2d'), cx = cc.getContext('2d'), N = nx.createImageData(S, S), C = cx.createImageData(S, S);
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    const dx = (at(x + 1, y) - at(x - 1, y)) * 3.2, dy = (at(x, y - 1) - at(x, y + 1)) * 3.2, l = Math.hypot(dx, dy, 1), i = (y * S + x) * 4;
    const n0 = -dx / l, n1 = -dy / l, n2 = 1 / l;
    N.data[i] = (n0 * 0.5 + 0.5) * 255; N.data[i + 1] = (n1 * 0.5 + 0.5) * 255; N.data[i + 2] = (n2 * 0.5 + 0.5) * 255; N.data[i + 3] = 255;
    const r = Math.hypot(x - 128, y - 128) / 128, ht = at(x, y), sh = 0.78 + 0.4 * (n0 * -0.5 + n1 * 0.6 + n2 * 0.62) + ht * 0.08 - r * 0.12;
    C.data[i] = Math.min(255, 255 * sh); C.data[i + 1] = Math.min(255, 196 * sh); C.data[i + 2] = Math.min(255, 40 * sh + ht * 30); C.data[i + 3] = 255;
  }
  nx.putImageData(N, 0, 0); cx.putImageData(C, 0, 0);
  const tex = cv => { const t = new THREE.CanvasTexture(cv); t.anisotropy = 4; return t; }, map = tex(cc); map.colorSpace = THREE.SRGBColorSpace;
  // ikonka do licznika i cen w sklepiku: ta sama tarcza + złoty rant
  const ic = document.createElement('canvas'); ic.width = ic.height = 128; const ix = ic.getContext('2d');
  const g = ix.createLinearGradient(0, 0, 128, 128); g.addColorStop(0, '#ffe066'); g.addColorStop(0.5, '#f5b400'); g.addColorStop(1, '#c47f00');
  ix.fillStyle = g; ix.beginPath(); ix.arc(64, 64, 63, 0, 7); ix.fill();
  ix.save(); ix.beginPath(); ix.arc(64, 64, 53, 0, 7); ix.clip(); ix.drawImage(cc, 64 - 53 * 1.1, 64 - 53 * 1.1, 106 * 1.1, 106 * 1.1); ix.restore();
  ix.strokeStyle = 'rgba(255,255,255,.75)'; ix.lineWidth = 3; ix.beginPath(); ix.arc(64, 64, 58, Math.PI * 1.05, Math.PI * 1.6); ix.stroke();
  return { map, normal: tex(nc), icon: ic.toDataURL() };
}
const COIN = coinFace();
document.head.insertAdjacentHTML('beforeend', `<style>.coin{background:url(${COIN.icon}) center/100% no-repeat!important;box-shadow:0 2px 3px rgba(0,0,0,.25)!important}</style>`);
const coinGeo = (() => {
  const R = 0.55, t = 0.075, rim = new THREE.TorusGeometry(R - t, t, 5, 18), f1 = new THREE.CircleGeometry(R - t + 0.005, 18), f2 = new THREE.CircleGeometry(R - t + 0.005, 18);   // mniej trójkątów (setki monet)
  f1.translate(0, 0, 0.035); f2.rotateY(Math.PI); f2.translate(0, 0, -0.035);
  return mergeGeometries([rim, f1, f2], true);
})();
const faceMat = LM({ map: COIN.map, normalMap: COIN.normal, normalScale: new THREE.Vector2(1.3, 1.3), emissive: 0x3a2600 });
const coinsIM = new THREE.InstancedMesh(coinGeo, [LM({ color: 0xffc61a, emissive: 0x5a3c00 }), faceMat, faceMat], coinSpots.length);
coinsIM.instanceMatrix.setUsage(THREE.DynamicDrawUsage); coinsIM.frustumCulled = false; coinsIM.castShadow = true; scene.add(coinsIM);
// diamencik w szlifie brylantowym: korona z tafelką na górze, ostry spód (płaskie ścianki błyszczą przy obrocie)
const gemGeo = new THREE.LatheGeometry([[0, -0.62], [0.47, -0.02], [0.47, 0.06], [0.3, 0.3], [0, 0.3]].map(([x, y]) => new THREE.Vector2(x, y)), 10);
const gemsIM = new THREE.InstancedMesh(gemGeo, new THREE.MeshPhongMaterial({ color: 0x8fe3ff, emissive: 0x1a6aa0, specular: 0xffffff, shininess: 90, flatShading: true }), gemSpots.length);
gemsIM.instanceMatrix.setUsage(THREE.DynamicDrawUsage); gemsIM.frustumCulled = false; gemsIM.castShadow = true; scene.add(gemsIM);
const coinState = coinSpots.map(() => ({ gone: 0, pop: 1 })), gemState = gemSpots.map(() => ({ gone: 0, pop: 1 }));
let combo = 0, comboT = 0, dirty = false;

// ================= CZĄSTECZKI (konfetti) =================
const RAINBOW = [0xff6b6b, 0xffa94d, 0xffe066, 0x69db7c, 0x4dabf7, 0x9775fa, 0xff8fd1];
const PN = 260, parts3 = [];
const partIM = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.22, 0.32), new THREE.MeshBasicMaterial({ side: THREE.DoubleSide, toneMapped: false }), PN);
partIM.frustumCulled = false; scene.add(partIM);
const tmpC = new THREE.Color(), tmpV = new THREE.Vector3();
for (let i = 0; i < PN; i++) { parts3.push({ life: 0, p: new THREE.Vector3(), v: new THREE.Vector3(), r: new THREE.Euler() }); partIM.setColorAt(i, tmpC.set(0xffffff)); }
let partIdx = 0;
function burst(pos, n, colors, speed = 6, up = 6) {
  for (let k = 0; k < n; k++) {
    const q = parts3[partIdx]; partIM.setColorAt(partIdx, tmpC.set(pick(colors))); partIdx = (partIdx + 1) % PN;
    q.life = 1 + Math.random() * 0.7; q.p.copy(pos); q.v.set((Math.random() - 0.5) * speed, up * (0.5 + Math.random()), (Math.random() - 0.5) * speed); q.r.set(Math.random() * 6, Math.random() * 6, 0);
  }
  partIM.instanceColor.needsUpdate = true;
}

// ================= DŹWIĘK I GŁOS =================
let AC = null, master = null, musicOn = true, nextT = 0, step = 0, engine = null;
function initAudio() {
  if (AC) return;
  try { AC = new (window.AudioContext || window.webkitAudioContext)(); master = AC.createGain(); master.gain.value = 0.7; master.connect(AC.destination); nextT = AC.currentTime + 0.3; } catch {}
}
function tone(f, dur, type = 'sine', vol = 0.2, slide, delay = 0) {
  if (!AC) return; const t = AC.currentTime + delay, o = AC.createOscillator(), g = AC.createGain();
  o.type = type; o.frequency.setValueAtTime(f, t); if (slide) o.frequency.exponentialRampToValueAtTime(slide, t + dur);
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(master); o.start(t); o.stop(t + dur + 0.05);
}
function noise(dur, f0, f1, vol) {
  if (!AC) return; const n = dur * AC.sampleRate | 0, b = AC.createBuffer(1, n, AC.sampleRate), d = b.getChannelData(0);
  for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n);
  const s = AC.createBufferSource(), f = AC.createBiquadFilter(), g = AC.createGain(); s.buffer = b; f.type = 'lowpass';
  f.frequency.setValueAtTime(f0, AC.currentTime); f.frequency.exponentialRampToValueAtTime(f1, AC.currentTime + dur); g.gain.value = vol;
  s.connect(f).connect(g).connect(master); s.start();
}
function engineSet(on) {
  if (on && !engine && AC) { const o = AC.createOscillator(), f = AC.createBiquadFilter(), g = AC.createGain(); o.type = 'sawtooth'; o.frequency.value = 55; f.type = 'lowpass'; f.frequency.value = 420; g.gain.value = 0.03; o.connect(f).connect(g).connect(master); o.start(); engine = { o, g }; }
  if (!on && engine) { try { engine.o.stop(); } catch {} engine = null; }
}
const SFX = {
  coin: c => { const f = 880 * Math.pow(2, Math.min(c, 12) / 12); tone(f, 0.1, 'square', 0.06); tone(f * 1.5, 0.2, 'sine', 0.14, null, 0.05); },
  gem: () => [1318, 1568, 2093, 2637].forEach((f, i) => tone(f, 0.25, 'sine', 0.14, null, i * 0.06)),
  jump: () => tone(320, 0.25, 'sine', 0.22, 760),
  boing: () => tone(170, 0.45, 'sine', 0.32, 640),
  buy: () => [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.28, 'triangle', 0.22, null, i * 0.1)),
  nope: () => tone(220, 0.22, 'sawtooth', 0.06, 150),
  pop: () => tone(600, 0.09, 'sine', 0.2, 1200),
  meow: () => { tone(700, 0.3, 'sine', 0.18, 1050); tone(1000, 0.3, 'sine', 0.14, 520, 0.22); },
  woof: () => { tone(320, 0.11, 'square', 0.1, 200); tone(300, 0.11, 'square', 0.1, 180, 0.17); },
  splash: () => noise(0.4, 2200, 250, 0.45),
  sniff: () => { noise(0.08, 3000, 1500, 0.15); setTimeout(() => noise(0.08, 3000, 1500, 0.15), 140); },
  horn: () => { tone(440, 0.16, 'square', 0.1); tone(554, 0.16, 'square', 0.1); tone(440, 0.16, 'square', 0.1, null, 0.22); tone(554, 0.16, 'square', 0.1, null, 0.22); },
  bulb: () => { tone(340, 0.14, 'sawtooth', 0.11, 300); noise(0.1, 2600, 900, 0.06); tone(340, 0.18, 'sawtooth', 0.11, 290, 0.22); },
  bell: () => [0, 0.2].forEach(d => { tone(2350, 0.55, 'sine', 0.13, null, d); tone(3520, 0.35, 'sine', 0.06, null, d); }),
  quack: () => [0, 0.24].forEach(d => { tone(640, 0.17, 'sawtooth', 0.09, 380, d); tone(920, 0.12, 'square', 0.035, 520, d); }),
  fanfare: () => [523, 659, 784, 1047].forEach((f, i) => tone(f, i === 3 ? 0.55 : 0.14, 'square', 0.07, null, i * 0.13)),
  magic: () => [1568, 1976, 2349, 2794, 3136, 3951].forEach((f, i) => tone(f, 0.32, 'sine', 0.08, null, i * 0.05)),
  whee: () => tone(480, 0.8, 'triangle', 0.15, 1150),
  zoom: () => { noise(0.3, 3000, 500, 0.14); tone(380, 0.3, 'triangle', 0.1, 1000); },
  ding: () => { tone(1318, 0.5, 'sine', 0.15); tone(1047, 0.8, 'sine', 0.13, null, 0.25); },
  launch: () => { tone(150, 0.55, 'sine', 0.3, 950); noise(0.3, 3200, 400, 0.18); },
  balls: () => { for (let i = 0; i < 9; i++) tone(380 + Math.random() * 900, 0.09, 'sine', 0.09, null, i * 0.045); },
};
const MEL = [0, 4, 7, 4, 9, 7, 4, 2, 0, 2, 4, 7, 4, 2, 0, null, 5, 9, 12, 9, 7, 4, 2, 4, 7, 4, 2, 0, 2, 4, 0, null], BASS = [0, -3, -7, -5];
const FAIR_MEL = [0, 4, 7, 12, 7, 4, 2, 5, 9, 14, 9, 5, 0, 4, 7, 12, 11, 7, 5, 4, 2, 7, 11, 14, 12, null, 7, null, 0, null, 4, null];   // katarynka w wesołym miasteczku
function music() {
  if (!AC) return; if (nextT < AC.currentTime) nextT = AC.currentTime + 0.05;
  while (nextT < AC.currentTime + 0.3) {
    if (musicOn) {
      const fm = typeof nearFair !== 'undefined' && nearFair, n = (fm ? FAIR_MEL : MEL)[step % MEL.length], noteAt = (f, d, type, v) => { const o = AC.createOscillator(), g = AC.createGain(); o.type = type; o.frequency.value = f; g.gain.setValueAtTime(0.0001, nextT); g.gain.exponentialRampToValueAtTime(v, nextT + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, nextT + d); o.connect(g).connect(master); o.start(nextT); o.stop(nextT + d + 0.05); };
      if (n != null) noteAt(523.25 * 2 ** (n / 12), 0.2, fm ? 'square' : 'triangle', CONFIG.musicVolume * (fm ? 0.55 : 1));
      if (step % 8 === 0) noteAt(130.81 * 2 ** (BASS[(step / 8 | 0) % 4] / 12), 1.4, 'sine', CONFIG.musicVolume * 1.4);
    }
    nextT += 0.22; step++;
  }
}
document.addEventListener('visibilitychange', () => { if (AC) document.hidden ? AC.suspend() : AC.resume(); });
let plVoice = null, VOICE = {}; try { VOICE = JSON.parse(localStorage.getItem('miasteczko-voice') || '{}') || {}; } catch {}   // wybrany w menu głos: idx (Android) albo name (przeglądarka)
const pickVoice = () => { try { const vs = speechSynthesis.getVoices(); plVoice = (VOICE.name && vs.find(v => v.name === VOICE.name)) || vs.find(v => /^pl/i.test(v.lang)) || null; } catch {} };
if (!NativeTTS && 'speechSynthesis' in window) { pickVoice(); speechSynthesis.onvoiceschanged = pickVoice; }
// Głos: w aplikacji systemowy syntezator Androida (musi mieć zainstalowany język polski – sprawdza to menu ⚙️)
let ttsPL = null, ttsErr = '', lastBigSay = -99;
if (NativeTTS) NativeTTS.isLanguageSupported({ lang: 'pl-PL' }).then(r => { ttsPL = !!(r && r.supported); if (!ttsPL) $('menuBtn').classList.add('new'); }).catch(e => { ttsErr = String(e && e.message || e); });
function say(text, low) {
  const now = performance.now() / 1000;
  if (low && now - lastBigSay < 4) return;   // krótkie komunikaty nie przerywają tego, co mówią postacie
  if (!low) lastBigSay = now;
  if (NativeTTS) { NativeTTS.speak({ text, lang: 'pl-PL', rate: VOICE.rate || 1.0, pitch: VOICE.pitch || 1.15, volume: 1.0, category: 'ambient', queueStrategy: 0, ...(VOICE.idx != null ? { voice: VOICE.idx } : {}) }).catch(e => { ttsErr = String(e && e.message || e); $('menuBtn').classList.add('new'); }); return; }
  try { if (!('speechSynthesis' in window)) return; speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(text); u.lang = 'pl-PL'; if (plVoice) u.voice = plVoice; u.pitch = VOICE.pitch || 1.15; u.rate = VOICE.rate || 1; speechSynthesis.speak(u); } catch {}
}

// ================= RODZINA, ZNAJOMI I ZWIERZAKI =================
// lvl = od którego poziomu postać pojawia się w miasteczku; imiona z FAM (ustawiane w menu rodzica)
const NPC_DEFS = [
  { id: 'mama', lvl: 1, face: '👩', o: { skin: 0xffd9c4, hair: 0x6b4632, eyes: 0x4a2f1f, style: 'long', shirt: 0x2b2b2b, sleeve: 'short', pants: 0x7aa6d8, shoes: 0x222222 }, scale: 1.35, bubY: 4.0,
    fixed: [HOME_POS.x, HOME_POS.z], heading: 0, line: () => pick([`Kocham cię${nm()}!`, 'Moja księżniczka!', save.wear.dress ? 'Ale piękna sukienka!' : 'Pięknie wyglądasz!']), bubble: '❤️' },
  { id: 'tata', lvl: 1, face: '👨', o: { skin: 0xf2c6a6, hair: 0x2b211c, eyes: 0x3b2a1a, style: 'short', shirt: 0x1f2a44, pants: 0x5c5f66, shoes: 0x333333, beard: 0x2b211c, capColor: 0x1a1a1a, capPatch: 0xffffff }, scale: 1.45, bubY: 4.2,
    path: [[-6.3, -30], [-6.3, 30]], speed: 2.2,
    line: () => pick([`Hej${nm()}! Ale szybko jedziesz!`, `${callName()}, pokaż jak wysoko skaczesz!`, 'Pięknie wyglądasz, księżniczko!', 'Kocham cię, córeczko!', P.mode === 'car' ? 'Super autko!' : 'Brawo, córeczko!']), bubble: '👋' },
  { id: 'babcia1', lvl: 2, face: '👵', o: { skin: 0xffdcc8, hair: 0xdee2e6, eyes: 0x4a2f1f, style: 'bun', shirt: 0xe599f7, sleeve: 'long', pants: 0x7048e8, skirtC: 0x9775fa, shoes: 0x5c3d2e, glasses: 0x868e96 }, scale: 1.28, bubY: 3.8,
    fixed: [-27, 10], heading: Math.PI, line: () => pick([`Kocham cię${nm()}!`, 'Ale z ciebie zuch!', 'Upiekę ci szarlotkę!']), bubble: '🥧' },
  { id: 'dziadek1', lvl: 2, face: '👴', o: { skin: 0xf2c6a6, hair: 0xced4da, eyes: 0x3b2a1a, style: 'short', shirt: 0x74b816, sleeve: 'long', pants: 0x6c5b4b, shoes: 0x3b2a1a, glasses: 0x343a40, mustache: 0xced4da }, scale: 1.4, bubY: 4.1,
    fixed: [-19.5, 20.5], heading: Math.atan2(-4.5, 0.5), line: () => pick([`Dzień dobry${nm()}!`, 'Ale pięknie jeździsz!', 'Zobacz, jak pluska fontanna!']), bubble: '🎣' },
  { id: 'babcia2', lvl: 3, face: '👵', o: { skin: 0xffdcc8, hair: 0xadb5bd, eyes: 0x4a2f1f, style: 'bob', shirt: 0xff8787, sleeve: 'long', pants: 0x495057, skirtC: 0xe64980, shoes: 0x343a40, glasses: 0xc92a2a }, scale: 1.28, bubY: 3.8,
    fixed: [-30, -88], heading: Math.PI, line: () => pick([`Moja kochana${nm()}!`, 'Robię ci na drutach sweterek!', 'Jaka piękna sukienka!']), bubble: '🧶' },
  { id: 'dziadek2', lvl: 3, face: '👴', o: { skin: 0xf0c4a0, hair: 0x868e96, eyes: 0x3b2a1a, style: 'short', shirt: 0x1c7ed6, sleeve: 'short', pants: 0x343a40, shoes: 0x212529, beard: 0xadb5bd, capColor: 0x2b8a3e }, scale: 1.42, bubY: 4.1,
    path: [[-140, -2], [-92, -2]], speed: 1.4, line: () => pick([`Cześć${nm()}!`, 'Jedziemy na zakupy?', 'Brawo, mistrzyni kierownicy!']), bubble: '🛒' },
  { id: 'ciocia1', lvl: 4, face: '👩‍🦰', o: { skin: 0xffe0cc, hair: 0x9c3f1f, eyes: 0x2f6b3b, style: 'long', shirt: 0xf783ac, sleeve: 'short', pants: 0x5c7cfa, shoes: 0xffffff }, scale: 1.33, bubY: 3.95,
    fixed: [28, -6.4], heading: 0, line: () => pick([`Hej${nm()}! Ale wyglądasz!`, 'Kocham przyjęcia!', 'Zatańczymy?']), bubble: '🎉' },
  { id: 'wujek1', lvl: 4, face: '🧔', o: { skin: 0xf2c6a6, hair: 0x3b2a1a, eyes: 0x3b2a1a, style: 'short', shirt: 0xfa5252, sleeve: 'short', pants: 0x1971c2, shoes: 0xffffff, beard: 0x3b2a1a }, scale: 1.45, bubY: 4.2,
    path: [[14, -84], [44, -84]], speed: 2.0, line: () => pick([`Siema${nm()}! Piątka!`, 'Gramy w piłkę?', 'Ale szybka jesteś!']), bubble: '⚽' },
  { id: 'ciocia2', lvl: 5, face: '👱‍♀️', o: { skin: 0xffe3d0, hair: 0xf2d17a, eyes: 0x1971c2, style: 'ponytail', shirt: 0x96f2d7, sleeve: 'short', pants: 0xffffff, skirtC: 0x63e6be, shoes: 0xff8fc8 }, scale: 1.3, bubY: 3.9,
    fixed: [-112, 29], heading: -Math.PI / 2, line: () => pick([`Cześć${nm()}! Lubię motylki!`, 'Jaki piękny dzień!', 'Ale masz fajne autko!']), bubble: '🦋' },
  { id: 'wujek2', lvl: 5, face: '👨', o: { skin: 0xf2c6a6, hair: 0x212529, eyes: 0x3b2a1a, style: 'short', shirt: 0x343a40, sleeve: 'long', pants: 0x495057, shoes: 0xfa5252, capColor: 0xfa5252, capPatch: 0xffffff }, scale: 1.45, bubY: 4.2,
    fixed: [84, -12], heading: -Math.PI / 2, line: () => pick([`Hej${nm()}! Ścigamy się?`, 'Brum, brum!', 'Ale masz szybkie autko!']), bubble: '🏁' },
  { id: 'kol1', lvl: 6, face: '👧', o: { skin: 0xffe3d0, hair: 0xf2d17a, eyes: 0x1971c2, style: 'pigtails', shirt: 0xff8fc8, sleeve: 'short', pants: 0xffffff, skirtC: 0xf06595, shoes: 0xffffff }, scale: 0.98, bubY: 3.0,
    fixed: [2, 70], heading: Math.PI, line: () => pick([`Cześć${nm()}! Pobawimy się?`, 'Jesteś moją najlepszą przyjaciółką!', 'Hihi!']), bubble: '🙈' },
  { id: 'kol2', lvl: 6, face: '👧', o: { skin: 0xf3c9a5, hair: 0x3b2a1a, eyes: 0x3b2a1a, style: 'long', shirt: 0xffd43b, sleeve: 'short', pants: 0x845ef7, shoes: 0xff6b9a }, scale: 0.98, bubY: 3.0,
    fixed: [-14, 68], heading: Math.PI, line: () => pick([`Cześć${nm()}! Lubię rysować!`, 'Narysuję ci jednorożca!', 'Hej, hej!']), bubble: '🖍️' },
  { id: 'kol3', lvl: 6, face: '👧', o: { skin: 0xffe0cc, hair: 0xc0582a, eyes: 0x2f6b3b, style: 'bob', shirt: 0x69db7c, sleeve: 'short', pants: 0x228be6, shoes: 0xffffff }, scale: 0.98, bubY: 3.0,
    path: [[-24, 68], [24, 68]], speed: 1.6, line: () => pick([`Cześć${nm()}! Złap mnie!`, 'Ale fajnie!', 'Hihi, berek!']), bubble: '🏃‍♀️' },
  { id: 'dog', lvl: 1, face: '🐶', type: 'dog', path: [[-33.5, 6.5], [-6.3, 6.5], [-6.3, 33.5], [-33.5, 33.5]], speed: 3.2, bubY: 2.5, line: () => 'Hau hau! Jestem Bąbel!', sfx: 'woof', bubble: '🦴' },
  { id: 'bunny', lvl: 1, face: '🐰', type: 'bunny', path: [[-58, -33.6], [-10, -33.6]], speed: 2.4, bubY: 2.6, line: () => 'Hop, hop!', bubble: '🥕' },
  { id: 'hedgehog', lvl: 1, face: '🦔', type: 'hedgehog', scale: 1.4, path: [[-28, 28], [-13, 28], [-13, 18.5], [-28, 18.5]], speed: 1.2, bubY: 2.1, line: () => `Cześć${nm()}! Jestem jeżyk Kolec!`, sfx: 'sniff', bubble: '🍎' },
  // nowe dzielnice (v0.8)
  { id: 'piekarz', lvl: 7, face: '👨‍🍳', o: { skin: 0xf5cfae, hair: 0x6b4632, eyes: 0x3b2a1a, style: 'short', shirt: 0xffffff, sleeve: 'long', pants: 0x495057, shoes: 0x343a40, mustache: 0x6b4632, capColor: 0xffffff }, scale: 1.42, bubY: 4.1,
    fixed: [-126, -10.3], heading: 0, line: () => pick(['Świeże bułeczki!', 'Dzień dobry! Pachnie chlebkiem!', `Smacznego${nm()}!`]), bubble: '🥐' },
  { id: 'kwiaciarka', lvl: 7, face: '👩', o: { skin: 0xffe0cc, hair: 0xc0582a, eyes: 0x2f6b3b, style: 'bun', shirt: 0xffa8d6, sleeve: 'short', pants: 0xffffff, skirtC: 0x8ce99a, shoes: 0xff8fc8 }, scale: 1.3, bubY: 3.9,
    fixed: [-98, 10.2], heading: Math.PI, line: () => pick(['Kwiatki dla księżniczki!', 'Jakie piękne kolory!', `Cześć${nm()}!`]), bubble: '💐' },
  { id: 'mechanik', lvl: 8, face: '🧑‍🔧', o: { skin: 0xf2c6a6, hair: 0x2b211c, eyes: 0x3b2a1a, style: 'short', shirt: 0x1c7ed6, sleeve: 'short', pants: 0x1c7ed6, shoes: 0x343a40, capColor: 0xe03131, capPatch: 0xffffff }, scale: 1.42, bubY: 4.1,
    fixed: [82, 10], heading: -Math.PI / 2, line: () => pick(['Brum! Gokarty gotowe!', 'Stań w żółtym kółku i ścigamy się!', 'Ale szybka z ciebie zawodniczka!']), bubble: '🏎️' },
  { id: 'ratowniczka', lvl: 9, face: '👩', o: { skin: 0xf3c9a5, hair: 0xf2d17a, eyes: 0x1971c2, style: 'ponytail', shirt: 0xfa5252, sleeve: 'short', pants: 0xfa5252, shoes: 0xffd43b, glasses: 0x343a40 }, scale: 1.32, bubY: 3.9,
    fixed: [8, -96.6], heading: Math.PI, line: () => pick(['Uważaj na fale!', 'Ale piękny dzień na plaży!', `Hej${nm()}! Pluskamy się?`]), bubble: '🛟' },
  { id: 'lodziarz', lvl: 9, face: '👨', o: { skin: 0xffdcc8, hair: 0x343a40, eyes: 0x3b2a1a, style: 'short', shirt: 0xffc9de, sleeve: 'short', pants: 0xffffff, shoes: 0xffffff, capColor: 0xff8fc8, capPatch: 0xffffff }, scale: 1.4, bubY: 4.1,
    fixed: [-22, -66.4], heading: 0, line: () => pick(['Lody, lody dla ochłody!', 'Truskawkowe czy waniliowe?', `Cześć${nm()}!`]), bubble: '🍦' },
  { id: 'ogrodniczka', lvl: 10, face: '👩‍🌾', o: { skin: 0xffe3d0, hair: 0x6b4632, eyes: 0x4a2f1f, style: 'long', shirt: 0x8ce99a, sleeve: 'short', pants: 0x2b8a3e, shoes: 0x7a5236, capColor: 0xffd43b }, scale: 1.3, bubY: 3.9,
    fixed: [-104, 34.5], heading: -Math.PI / 2, line: () => pick(['W parku rosną piękne kwiaty!', 'Kaczuszki lubią chlebek!', `Dzień dobry${nm()}!`]), bubble: '🌻' },
];
// postacie zbudowane z kawałków łączymy w kilka siatek (mniej draw calli = płynniej na tablecie)
const bakedMat = LM({ vertexColors: true, side: THREE.DoubleSide });
function bake(root) {
  const groups = []; root.traverse(o => { if (o === root || o.isGroup) groups.push(o); });
  for (const grp of groups) {
    const ms = grp.children.filter(c => c.isMesh && c.material && !c.material.map && !c.material.transparent && !(c.material.emissive && c.material.emissive.getHex()));
    if (ms.length < 2) continue;
    const list = ms.map(m => {
      m.updateMatrix(); const g2 = m.geometry.index ? m.geometry.toNonIndexed() : m.geometry.clone(); g2.applyMatrix4(m.matrix);
      for (const k of Object.keys(g2.attributes)) if (k !== 'position' && k !== 'normal') g2.deleteAttribute(k);
      const c = m.material.color, n = g2.attributes.position.count, arr = new Float32Array(n * 3);
      for (let i = 0; i < n; i++) { arr[i * 3] = c.r; arr[i * 3 + 1] = c.g; arr[i * 3 + 2] = c.b; }
      g2.setAttribute('color', new THREE.BufferAttribute(arr, 3)); g2.morphAttributes = {}; g2.clearGroups(); return g2;
    });
    const merged = mergeGeometries(list); if (!merged) continue;
    ms.forEach(m => grp.remove(m));
    const bm = new THREE.Mesh(merged, bakedMat); bm.castShadow = true; grp.add(bm);
  }
  return root;
}
const npcs = NPC_DEFS.map((d, i) => {
  const g = bake(d.type === 'dog' ? buildDog() : d.type === 'bunny' ? buildBunny() : d.type === 'hedgehog' ? buildHedgehog() : buildFigure(d.o));
  g.scale.setScalar((d.scale || 1) * KS); scene.add(g);
  const p0 = d.fixed || d.path[0]; g.position.set(p0[0], 0.15, p0[1]);
  const bub = sprite(d.bubble, 1.6, true, false); bub.scale.setScalar(0.001); scene.add(bub);
  return { d, g, pos: g.position, wp: 1, heading: d.heading ?? 0, lastTalk: -99, phase: i * 1.7, bub, bubS: 0, cur: d.bubble, shadow: blob(0.7 * KS * (d.scale || 1)), hide: null };
});
const npcById = id => npcs.find(n => n.d.id === id);
const npcOn = n => (n.d.lvl || 1) <= save.level;
const kitten = bake(buildCat()); kitten.scale.setScalar(KS); scene.add(kitten);
const kShadow = blob(0.45);
const KITTEN_HOME = [-18.3, -6.0];
// psy dziecka: jamniczki – drugi jeździ na wózku (tylne łapki)
function buildDachshund(c, c2, cart) {
  const g = new THREE.Group(), u = { eyes: [] };
  mesh(cap(0.2, 0.85), c, 0, 0.42, 0, g).rotation.x = Math.PI / 2;
  mesh(sph(0.17), c2, 0, 0.32, 0.38, g).scale.set(1, 0.8, 1.2);
  const head = new THREE.Group(); head.position.set(0, 0.64, 0.62); g.add(head); u.head = head;
  mesh(sph(0.21), c, 0, 0, 0, head); mesh(cap(0.1, 0.2), c2, 0, -0.06, 0.2, head).rotation.x = Math.PI / 2; mesh(sph(0.05), 0x222222, 0, -0.05, 0.36, head);
  for (const s of [-1, 1]) { u.eyes.push(mesh(sph(0.045), 0x222222, 0.09 * s, 0.07, 0.16, head)); const ear = mesh(sph(0.13), c, 0.19 * s, -0.06, -0.02, head); ear.scale.set(0.35, 1.3, 0.85); ear.rotation.z = 0.25 * s; }
  mesh(torus(0.2, 0.035), 0xff6b9a, 0, 0.52, 0.5, g).rotation.x = 1.25;
  const legPos = cart ? [[-0.12, 0.42], [0.12, 0.42]] : [[-0.12, 0.42], [0.12, 0.42], [-0.12, -0.42], [0.12, -0.42]];
  u.legs = legPos.map(([x, z]) => { const p = new THREE.Group(); p.position.set(x, 0.3, z); g.add(p); mesh(cap(0.06, 0.12), c, 0, -0.14, 0, p); return p; });
  const tp = new THREE.Group(); tp.position.set(0, 0.5, -0.6); g.add(tp); mesh(cap(0.04, 0.28), c, 0, 0.18, 0, tp); tp.rotation.x = -0.9; u.tail = tp;
  if (cart) {   // wózek: rama, oś i dwa kółka z tyłu
    mesh(cyl(0.025, 0.025, 0.66, 6), 0xadb5bd, 0, 0.2, -0.45, g).rotation.z = Math.PI / 2;
    for (const s of [-1, 1]) { mesh(box(0.03, 0.03, 0.55), 0xadb5bd, 0.24 * s, 0.38, -0.25, g); mesh(box(0.03, 0.22, 0.03), 0xadb5bd, 0.3 * s, 0.3, -0.45, g); }
    u.cart = [-1, 1].map(s => { const w = new THREE.Group(); w.position.set(0.33 * s, 0.2, -0.45); g.add(w); mesh(cyl(0.2, 0.2, 0.05, 16), 0xff6b9a, 0, 0, 0, w).rotation.z = Math.PI / 2; mesh(cyl(0.07, 0.07, 0.06, 10), 0xffffff, 0, 0, 0, w).rotation.z = Math.PI / 2; return w; });
    for (const s of [-1, 1]) mesh(sph(0.07), c, 0.1 * s, 0.3, -0.5, g);   // podwinięte tylne łapki
  }
  g.userData = u; return castAll(g);
}
const PETS = [
  { name: () => FAM.pies1, col: 0x3b2a1f, col2: 0xc08552, cart: false, home: [-22.6, -6.9] },
  { name: () => FAM.pies2, col: 0xb5651d, col2: 0xe0a96d, cart: true, home: [-24.4, -5.6] },
].map((d, i) => { const g = bake(buildDachshund(d.col, d.col2, d.cart)); g.scale.setScalar(KS); g.position.set(d.home[0], 0.15, d.home[1]); scene.add(g); return { d, g, pos: g.position, i, state: 'idle', heading: 0, lastBark: -99, hopV: 0, hopY: 0, spin: 0, walkT: 0, shadow: blob(0.5) }; });

// ================= DZIECI NA PLACU ZABAW (v0.9.2) =================
// Bez imion i zadań – po prostu bawią się obok: huśtawka (schodzi, gdy podchodzi gracz), spiralna i żółta zjeżdżalnia, basen z kulkami, piaskownica.
const PGK = [
  { o: { skin: 0xffe0cc, hair: 0x6b4632, eyes: 0x4a2f1f, style: 'ponytail', shirt: 0x74c0fc, sleeve: 'short', pants: 0xffffff, skirtC: 0x4dabf7, shoes: 0xffffff }, job: 'swing' },
  { o: { skin: 0xf3c9a5, hair: 0x2b211c, eyes: 0x3b2a1a, style: 'short', shirt: 0xffa94d, sleeve: 'short', pants: 0x495057, shoes: 0x343a40 }, job: 'spiral' },
  { o: { skin: 0xffe3d0, hair: 0xf2d17a, eyes: 0x1971c2, style: 'pigtails', shirt: 0xb197fc, sleeve: 'short', pants: 0xffffff, skirtC: 0x9775fa, shoes: 0xff8fc8 }, job: 'slide' },
  { o: { skin: 0xf0c4a0, hair: 0xc0582a, eyes: 0x2f6b3b, style: 'bob', shirt: 0x69db7c, sleeve: 'short', pants: 0x1971c2, shoes: 0xffffff }, job: 'pit' },
  { o: { skin: 0xffdcc8, hair: 0x3b2a1a, eyes: 0x3b2a1a, style: 'short', shirt: 0xffd43b, sleeve: 'short', pants: 0xe03131, shoes: 0x343a40 }, job: 'sand' },
].map((d, i) => {
  const g = new THREE.Group(), f = bake(buildFigure(d.o)); g.add(f); g.scale.setScalar(0.9 * KS); scene.add(g);
  f.traverse(m => { if (m.isMesh) m.castShadow = true; });
  return { ...d, g, f, u: f.userData, t: i * 3.1, st: 'play', off: 0, u0: i * 0.3, prevPh: 0 };
});
const kT = new THREE.Vector3(), kV = new THREE.Vector3();
let kidSayT = -99;
function kidLimbs(k, legs, arms, armZ = 0) { (k.u.legs || []).forEach(l => l.rotation.x = legs); (k.u.arms || []).forEach((a, i) => { a.rotation.x = arms; a.rotation.z = i ? armZ : -armZ; }); }
function updatePgKids(dt, t) {
  if (P.pos.z < HALF - 25) { for (const k of PGK) k.g.visible = false; return; }   // daleko od placu zabaw: nic nie liczymy
  for (const k of PGK) {
    k.t += dt; const g = k.g, f = k.f; g.visible = true; f.position.set(0, 0, 0);
    if (k.job === 'swing') {
      const sw = swings[0], d = Math.hypot(P.pos.x - sw.x, P.pos.z - sw.z), mine = swingRide && swingRide.s === sw;
      if (k.st === 'play' && (d < 2.4 || mine)) { k.st = 'off'; k.off = 0; sw.npc = false; sw.cool = 0; say(pick(['Proszę, pohuśtaj się!', 'Teraz twoja kolej!']), true); }
      if (k.st === 'off' && (k.off += dt) > 10 && !mine && d > 5) k.st = 'play';
      if (k.st === 'play') {
        sw.npc = true; sw.cool = 0.5; const a = 0.42 * Math.sin(k.t * 1.95); sw.ang = a; sw.g.rotation.x = a;
        g.position.set(sw.x, sw.py - sw.L * Math.cos(a) + 0.05, sw.z - sw.L * Math.sin(a)); g.rotation.set(a, 0, 0);
        f.position.y = SIT_Y; kidLimbs(k, -1.25 - Math.cos(k.t * 1.95) * 0.45, -2.75);
      } else {
        g.position.set(sw.x - 1.7, 0.15, sw.z + 1.5); g.rotation.set(0, Math.atan2(P.pos.x - g.position.x, P.pos.z - g.position.z), 0);
        kidLimbs(k, 0, 0); if (k.u.arms) k.u.arms[1].rotation.z = 2.6 + Math.sin(t * 10) * 0.35;
      }
    } else if (k.job === 'spiral' || k.job === 'slide') {
      const r = k.job === 'spiral' ? rides[0] : yellowRide;
      if (k.st === 'play') {
        k.u0 += (k.job === 'spiral' ? 7.5 : 5) * dt / r.len;
        if (k.u0 >= 1) { k.st = 'off'; k.off = 0; }
        else { r.curve.getPointAt(k.u0, g.position); r.curve.getTangentAt(k.u0, kT); g.rotation.set(0, Math.atan2(kT.x, kT.z), 0); f.position.y = SIT_Y; kidLimbs(k, -1.45, -2.6 + Math.sin(t * 7) * 0.15); }
      } else {
        k.off += dt; r.curve.getTangentAt(1, kT); const e = r.curve.getPointAt(1, kV);
        if (k.off < 2.6) { g.position.set(e.x + kT.x * (0.6 + k.off * 1.3), 0.15, e.z + kT.z * (0.6 + k.off * 1.3)); g.rotation.set(0, Math.atan2(kT.x, kT.z), 0); const sw2 = Math.sin(k.t * 9); kidLimbs(k, 0, 0); (k.u.legs || []).forEach((l, i) => l.rotation.x = sw2 * 0.6 * (i ? -1 : 1)); }
        else g.visible = false;   // „biegnie” z powrotem na górę
        if (k.off > (k.job === 'spiral' ? 10 : 5)) { k.st = 'play'; k.u0 = 0; }
      }
    } else if (k.job === 'pit') {
      const ph = (k.t * 3.2) % Math.PI, x = launchRide.land.x - 1.3, z = launchRide.land.z + 0.6;
      g.position.set(x, 0.25 + Math.sin(ph) * 0.85, z); g.rotation.set(0, k.t * 0.8, 0); kidLimbs(k, -0.3, -2.7, 0.3);
      if (ph < k.prevPh && Math.hypot(P.pos.x - x, P.pos.z - z) < 40) burst(tmpV.set(x, 0.5, z), 5, RAINBOW_PG, 3, 4); k.prevPh = ph;
    } else if (k.job === 'sand') {
      g.position.set(-3.1, 0.24, 85.4); g.rotation.set(0, 0.9, 0); f.position.y = SIT_Y * 0.55;
      kidLimbs(k, -1.45, -0.9); if (k.u.arms) k.u.arms[0].rotation.x = -0.7 + Math.sin(t * 4) * 0.55;
    }
    k.u.eyes && k.u.eyes.forEach(e => e.scale.y = ((t + k.t) % 3.2) < 0.12 ? 0.15 : 1);
    if (g.visible && state === 'play' && t - kidSayT > 40 && Math.hypot(P.pos.x - g.position.x, P.pos.z - g.position.z) < 2.6 && Math.abs(P.pos.y - g.position.y) < 2) {
      kidSayT = t; say(pick(['Cześć! Pobawimy się?', 'Hej! Fajnie, że jesteś!', 'Chodź na zjeżdżalnię!', 'Ale super plac zabaw!']), true);
    }
  }
}
circles.push({ x: -3.1, z: 85.4, r: 0.35 });

// ================= SUPERMARKET: zakupy przy półkach, wózek (pchanie i jazda w środku), mniam mniam / gul gul =================
// Nazwy firm tylko w prywatnej konfiguracji (family.json → brands: { market, juice, choco }); publiczna gra ma nazwy ogólne.
const BR = NAME.brands || {};
const MART_NAME = BR.market || 'Market';
martSignM.map = martSign(MART_NAME); martSignM.needsUpdate = true;
const MART = [
  { x: 57.2, z: 72.6, icon: '🍎', name: 'jabłuszko', kind: 'eat', price: 1 }, { x: 57.2, z: 75.2, icon: '🍌', name: 'banan', kind: 'eat', price: 1 },
  { x: 57.2, z: 86.6, icon: '🥕', name: 'marchewka', kind: 'eat', price: 1 }, { x: 57.2, z: 89.4, icon: '🍓', name: 'truskawki', kind: 'eat', price: 1 },
  { x: 66, z: 72.4, icon: '🥔', name: 'chipsy', kind: 'crunch', price: 2 }, { x: 74, z: 72.4, icon: '🥖', name: 'bułeczka', kind: 'eat', price: 1 },
  { x: 66, z: 76.3, icon: '🍬', name: 'żelki', kind: 'eat', price: 2 }, { x: 72, z: 76.3, icon: '🧃', name: BR.juice ? 'soczek ' + BR.juice : 'soczek w kartoniku', kind: 'drink', price: 2 },
  { x: 78, z: 76.3, icon: '🥤', name: 'lemoniada', kind: 'drink', price: 2 }, { x: 66, z: 80.5, icon: '🍪', name: 'ciasteczka', kind: 'crunch', price: 2 },
  { x: 72, z: 80.5, icon: '🍿', name: 'popcorn', kind: 'crunch', price: 2 }, { x: 78, z: 80.5, icon: '🍫', name: BR.choco ? 'czekoladka ' + BR.choco : 'czekoladka', kind: 'eat', price: 2 },
  { x: 66, z: 84.7, icon: '🥨', name: 'precelki', kind: 'crunch', price: 1 }, { x: 74, z: 84.7, icon: '🧁', name: 'babeczka', kind: 'eat', price: 2 },
  { x: 81.6, z: 74, icon: '🥛', name: 'mleko', kind: 'drink', price: 1 }, { x: 81.6, z: 79.5, icon: '🍮', name: 'serek z owocami', kind: 'eat', price: 1 },
  { x: 81.6, z: 85, icon: '🧀', name: 'serek', kind: 'eat', price: 1 }, { x: 67, z: 89.2, icon: '🍦', name: 'lody', kind: 'cold', price: 3 },
  { x: 74, z: 89.2, icon: '🍕', name: 'pizza', kind: 'eat', price: 3 }, { x: 55.6, z: 75, icon: '🍭', name: 'lizak', kind: 'eat', price: 1 },
  { x: 100, z: 92.9, icon: '🧇', name: 'gofry z bitą śmietaną', kind: 'eat', price: 2, zone: 'fair' }, { x: 108, z: 92.9, icon: '🍦', name: 'lody w rożku', kind: 'cold', price: 2, zone: 'fair' },
  { x: 116, z: 92.9, icon: '🍿', name: 'słodki popcorn', kind: 'crunch', price: 2, zone: 'fair' }, { x: 124, z: 92.9, icon: '🥤', name: 'lemoniada', kind: 'drink', price: 1, zone: 'fair' }, { x: 132, z: 92.9, icon: '🍭', name: 'wielki lizak', kind: 'eat', price: 1, zone: 'fair' },
].map(d => { const s = sprite(d.icon, 0.7); s.position.set(d.x, 2.45, d.z); scene.add(s); return { ...d, s, d: 9 }; });
const cashier = bake(buildFigure({ skin: 0xffe0cc, hair: 0x9c3f1f, eyes: 0x2f6b3b, style: 'bun', shirt: 0x2f9e44, sleeve: 'short', pants: 0x343a40, shoes: 0x343a40 }));
cashier.scale.setScalar(1.3 * KS); cashier.position.set(53.6, 0.17, 72.3); scene.add(cashier);
// wózek: kosz z siatki, rączka, foteli­k, kółka
const gridTex = canvasTex(64, 64, x => { x.clearRect(0, 0, 64, 64); x.strokeStyle = '#ced4da'; x.lineWidth = 5; for (let i = 0; i <= 64; i += 16) { x.beginPath(); x.moveTo(i, 0); x.lineTo(i, 64); x.stroke(); x.beginPath(); x.moveTo(0, i); x.lineTo(64, i); x.stroke(); } });
function makeCart() {
  const g = new THREE.Group(), wm = LM({ map: gridTex, transparent: true, alphaTest: 0.4, side: THREE.DoubleSide }), W = 0.62, D = 0.9, Hh = 0.45, y0 = 0.55;
  const pl = (w, h, x, y, z, ry, rx = 0) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), wm); m.position.set(x, y, z); m.rotation.set(rx, ry, 0); g.add(m); };
  pl(W, Hh, 0, y0 + Hh / 2, D / 2, 0); pl(W, Hh, 0, y0 + Hh / 2, -D / 2, 0); pl(D, Hh, W / 2, y0 + Hh / 2, 0, Math.PI / 2); pl(D, Hh, -W / 2, y0 + Hh / 2, 0, Math.PI / 2); pl(W, D, 0, y0, 0, 0, -Math.PI / 2);
  const add = (geo, c, x, y, z, rx = 0, rz = 0) => { const m = new THREE.Mesh(geo, MAT(c)); m.position.set(x, y, z); m.rotation.set(rx, 0, rz); m.castShadow = true; g.add(m); return m; };
  add(cyl(0.025, 0.025, W + 0.1, 8), 0xe03131, 0, y0 + Hh + 0.12, -D / 2 - 0.12, 0, Math.PI / 2);   // rączka
  for (const sx of [-1, 1]) { add(cyl(0.015, 0.015, 0.62, 6), 0xadb5bd, sx * W / 2, y0 + 0.1, -D / 2 - 0.05, 0.35); add(cyl(0.015, 0.015, 0.6, 6), 0xadb5bd, sx * W / 2, 0.3, 0, Math.PI / 2); }
  add(box(W - 0.06, 0.05, 0.22), 0xe03131, 0, y0 + Hh - 0.05, -D / 2 + 0.13);   // fotelik dla dziecka
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) add(cyl(0.06, 0.06, 0.05, 10), 0x212529, sx * (W / 2 - 0.04), 0.06, sz * (D / 2 - 0.08), 0, Math.PI / 2);
  g.traverse(m => { if (m.isMesh) m.frustumCulled = true; }); return g;
}
const cart = { g: makeCart(), mode: 'park', x: 51.4, z: 86.6, h: Math.PI / 2, cool: 0 }; scene.add(cart.g);
const martDoor = { o: 0, col: yc(MK.x0 - 0.15, MK.x0 + 0.15, MKDOOR.z - 2, MKDOOR.z + 2, -1, 3.2) };
{ const gm = LM({ color: 0xbfe3ff, transparent: true, opacity: 0.45 }); martDoor.l = new THREE.Mesh(box(0.06, 2.9, 2), gm); martDoor.r = new THREE.Mesh(box(0.06, 2.9, 2), gm); for (const d of [martDoor.l, martDoor.r]) { d.position.set(MK.x0, 1.6, MKDOOR.z); scene.add(d); } }
let martEat = null, martNearSaid = null, cashSaid = false;
SFX.chomp = () => { noise(0.07, 2600, 700, 0.28); setTimeout(() => noise(0.06, 2200, 600, 0.22), 110); };
SFX.gulp = () => { tone(230, 0.13, 'sine', 0.28, 120); tone(250, 0.13, 'sine', 0.24, 130, 0.17); tone(240, 0.13, 'sine', 0.22, 125, 0.34); };
function buyMart(sp) {
  if (martEat) return;
  if (save.coins < sp.price) { say('Brakuje monetek! Zbierz jeszcze kilka i wróć!', true); const c = $('coins'); c.classList.remove('need'); void c.offsetWidth; c.classList.add('need'); return; }
  save.coins -= sp.price; hud(true); persist();
  const s = sprite(sp.icon, 0.6); s.position.copy(sp.s.position); s.renderOrder = 5; scene.add(s);
  martEat = { s, t: 0, b: -1, kind: sp.kind, from: sp.s.position.clone() };
  say(sp.kind === 'drink' ? `Gul, gul, gul! Pyszny ${sp.name}!` : sp.kind === 'cold' ? 'Brrr, zimne! Mniam, mniam!' : sp.kind === 'crunch' ? `Chrup, chrup! Pyszne ${sp.name}!` : `Mniam, mniam! Pyszne!`);
  if (P.cart !== 'ride') { P.vy = 4.5; P.grounded = false; }   // podskok z radości
}
function martJump() {   // żółty guzik w sklepie: kup / wskocz do wózka / wyskocz z wózka
  if (martNear) { buyMart(martNear); return true; }
  if (P.cart === 'push') { cart.mode = 'ride'; P.cart = 'ride'; SFX.jump(); say('Hop do wózka! Wiooo!', true); return true; }
  if (P.cart === 'ride') { cart.mode = 'park'; P.cart = null; cart.cool = 2.5; P.pos.x -= Math.cos(P.heading) * 0.8; P.pos.z += Math.sin(P.heading) * 0.8; P.vy = 5; P.grounded = false; SFX.jump(); return true; }
  return false;
}
function updateMart(dt, t) {
  const far = P.pos.x < 20 || P.pos.z < 50;
  const inside = !far && P.pos.x > MK.x0 + 0.2 && P.pos.x < MK.x1 - 0.2 && P.pos.z > MK.z0 + 0.2 && P.pos.z < MK.z1 - 0.2;
  martRoof.visible = !inside;
  const nearM = inside || Math.hypot(P.pos.x - MK.x0, P.pos.z - MKDOOR.z) < 7;   // towar i ikonki rysujemy tylko w środku / przy drzwiach
  if (martGoods[0] && martGoods[0].visible !== nearM) martGoods.forEach(m => m.visible = nearM);
  const dd = Math.hypot(P.pos.x - MK.x0, P.pos.z - MKDOOR.z) * (far ? 9 : 1);
  martDoor.o = damp(martDoor.o, dd < 4.6 ? 1 : 0, 6, dt); martDoor.l.position.z = MKDOOR.z - 1 - martDoor.o * 1.9; martDoor.r.position.z = MKDOOR.z + 1 + martDoor.o * 1.9; martDoor.col.off = martDoor.o > 0.6;
  if (inside && !martIn && state === 'play') say(`Witamy w sklepie ${MART_NAME}! Weź wózek i wybierz coś pysznego!`);
  if (!inside && martIn) cashSaid = false;
  martIn = inside;
  // stoiska: ikonki skaczą, przy podejściu rosną; żółty guzik pokazuje produkt
  martNear = null;
  const inFairP = P.pos.x > FAIR.x0 && P.pos.x < FAIR.x1 && P.pos.z > FAIR.z0 && P.pos.z < FAIR.z1;
  if ((inside || inFairP) && state === 'play' && !P.lock) for (const sp of MART) { if ((sp.zone === 'fair') !== inFairP) continue; sp.d = Math.hypot(P.pos.x - sp.x, P.pos.z - sp.z); if (sp.d < 1.5 && !martEat && (!martNear || sp.d < martNear.d)) martNear = sp; }
  const nearF = Math.hypot(P.pos.x - 114, P.pos.z - 90) < 40;
  for (const sp of MART) { sp.s.visible = sp.zone === 'fair' ? nearF : nearM; if (!sp.s.visible) continue; const n = sp === martNear; sp.s.position.y = (sp.zone === 'fair' ? 2.1 : 2.45) + Math.sin(t * 3 + sp.x) * 0.08 - (n ? 0.5 : 0); sp.s.scale.setScalar(n ? 1.05 + Math.sin(t * 8) * 0.08 : 0.7); }
  if (martNear && martNear !== martNearSaid) { martNearSaid = martNear; say(`${martNear.name[0].toUpperCase() + martNear.name.slice(1)}! Naciśnij guzik, żeby kupić!`, true); }
  if (!martNear) martNearSaid = null;
  // kasjerka macha i wita
  const cd = Math.hypot(P.pos.x - 53.6, P.pos.z - 74.5); const cu = cashier.userData;
  if (cu.arms) cu.arms[1].rotation.z = cd < 5 ? 2.6 + Math.sin(t * 10) * 0.35 : 0; cashier.rotation.y = cd < 8 ? Math.atan2(P.pos.x - 53.6, P.pos.z - 72.3) : 0;
  if (cd < 4 && !cashSaid && inside) { cashSaid = true; say('Dzień dobry! Smacznych zakupów!', true); }
  // jedzenie / picie: produkt leci do buzi, trzy gryzy, serduszka
  if (martEat) {
    const e = martEat; e.t += dt; const head = tmpV.set(P.pos.x + Math.sin(P.heading) * 0.25, P.pos.y + 1.45 * KS + (P.cart === 'ride' ? 0.5 : 0), P.pos.z + Math.cos(P.heading) * 0.25);
    if (e.t < 0.5) e.s.position.lerpVectors(e.from, head, e.t / 0.5);
    else { e.s.position.copy(head); const b = Math.floor((e.t - 0.5) / 0.4); if (b !== e.b && b < 3) { e.b = b; e.s.scale.setScalar(0.6 * (1 - b * 0.3)); e.kind === 'drink' ? SFX.gulp() : SFX.chomp(); burst(head, 6, e.kind === 'drink' ? [0x74c0fc, 0xa5d8ff, 0xffffff] : [0xf4a259, 0xffd43b, 0xffffff], 2, 2); } }
    if (e.t > 1.75) { scene.remove(e.s); e.s.material.dispose(); burst(head, 16, [0xff6b9a, 0xff8fc8, 0xffd43b], 4, 4); SFX.gem(); martEat = null; }
  }
  // wózek: podejdź → pchasz; guzik → wskakujesz do środka i jeździsz; guzik → wyskakujesz
  cart.cool -= dt;
  if (P.cart && (P.mode !== 'walk' || P.lock || state !== 'play' && state !== 'menu')) { if (P.cart === 'ride') P.vy = 0; P.cart = null; cart.mode = 'park'; cart.cool = 2; }
  if (cart.mode === 'park' && inside && P.mode === 'walk' && !P.lock && cart.cool <= 0 && Math.hypot(P.pos.x - cart.x, P.pos.z - cart.z) < 1.05) { cart.mode = 'push'; P.cart = 'push'; SFX.pop(); say('Mamy wózek! Pchamy! Naciśnij guzik, żeby wskoczyć do środka!', true); }
  if (cart.mode !== 'park') {
    if (!inside) { cart.mode = 'park'; cart.cool = 3; cart.x = MK.x0 + 1.6; cart.z = clamp(P.pos.z, MK.z0 + 1, MK.z1 - 1); if (P.cart === 'ride') P.vy = 4; P.cart = null; say('Wózek zostaje w sklepie!', true); }
    else {
      const sx = Math.sin(P.heading), sz = Math.cos(P.heading), off = cart.mode === 'push' ? 0.85 : 0;
      P.spd = Math.min(P.spd, cart.mode === 'push' ? 3.4 : 4.2);
      cart.x = P.pos.x + sx * off; cart.z = P.pos.z + sz * off; cart.h = P.heading;
      if (cart.mode === 'push') { tmpV.set(cart.x, 0.5, cart.z); collide(tmpV, 0.45); const dx = tmpV.x - cart.x, dz = tmpV.z - cart.z; if (dx || dz) { P.pos.x += dx; P.pos.z += dz; cart.x += dx; cart.z += dz; P.spd *= 0.6; } }
    }
  }
  cart.g.position.set(cart.x, 0.17, cart.z); cart.g.rotation.y = cart.h;
}


// góra: sanki pod postacią na torze saneczkowym, panorama (kamera dalej i wyżej, mgła dalej) na tarasie widokowym
const sledMesh = (() => {
  const g = new THREE.Group(), m = (geo, c, x, y, z) => { const o = new THREE.Mesh(geo, MAT(c)); o.position.set(x, y, z); o.castShadow = true; g.add(o); return o; };
  m(box(0.78, 0.08, 1.5), 0xe03131, 0, 0.27, 0.05); m(box(0.78, 0.22, 0.08), 0xe03131, 0, 0.38, -0.66);
  for (const sx of [-1, 1]) { m(box(0.07, 0.07, 1.7), 0xced4da, sx * 0.33, 0.06, 0.05); m(new THREE.TorusGeometry(0.12, 0.035, 6, 10, Math.PI), 0xced4da, sx * 0.33, 0.18, 0.9).rotation.set(0, Math.PI / 2, -Math.PI / 2);
    for (const z of [-0.5, 0.45]) m(box(0.05, 0.2, 0.05), 0xced4da, sx * 0.33, 0.16, z); }
  g.visible = false; avatar.add(g); return g;
})();
let panoSaid = false, panoOn = false;
function updateHill(dt, t) {
  sledMesh.visible = !!(ride && ride.r.sled);
  const onTop = P.pos.y > HILL.H - 1 && Math.hypot(P.pos.x - HILL.x, P.pos.z - HILL.z) < HILL.top + 1.5;
  panoOn = (onTop && state === 'play' && !ride) || (P.lock === 'wheel' && P.pos.y > 7);
  scene.fog.far = damp(scene.fog.far, panoOn ? 420 : 150, 1.2, dt); scene.fog.near = damp(scene.fog.near, panoOn ? 120 : 38, 1.2, dt);
  if (panoOn && !panoSaid) { panoSaid = true; say(`Ale widok${nm()}! Widać całe miasteczko! Na sankach zjedziesz na dół!`); }
  if (!onTop && P.pos.y < HILL.H - 4) panoSaid = false;
  viewSign.position.y = HILL.H + 6 + Math.sin(t * 2) * 0.4;
}

// ================= WESOŁE MIASTECZKO: jazda na karuzeli i diabelskim młynie, katarynka =================
const CAR_GATE = { x: CAR1.x - CAR1.r - 1.9, z: CAR1.z }, WH_PAD = { x: FW.x - 2.6, z: FW.z };
const fair = { h: -1, travel: 0, g: -1, wt: 0, cool: 0, waitSaid: false, saidIn: false };
let nearFair = false;
const vendors = [[100, 0xff922b], [108, 0xff6b9a], [116, 0xfab005], [124, 0x20c997], [132, 0x9775fa]].map(([x, c], i) => {
  const v = bake(buildFigure({ skin: [0xffe0cc, 0xf3c9a5, 0xffdcc8][i % 3], hair: [0x6b4632, 0x2b211c, 0xf2d17a][i % 3], eyes: 0x3b2a1a, style: ['bun', 'short', 'ponytail'][i % 3], shirt: c, sleeve: 'short', pants: 0x343a40, shoes: 0x343a40 }));
  v.scale.setScalar(1.3 * KS); v.position.set(x, 0.17, 95.2); v.rotation.y = Math.PI; scene.add(v); return v;
});
function startCarousel() {
  if (P.mode !== 'walk') setMode('walk', true);
  let best = 0, bd = 9; carousel.horses.forEach((h, i) => { const d = Math.abs(angDiff(h.b - carousel.ang, Math.PI)); if (d < bd) { bd = d; best = i; } });
  fair.h = best; fair.travel = 0; P.lock = 'carousel'; P.spd = 0; P.vy = 0; P.fly = false; SFX.pop(); say(pick(['Hop na konika! Wiooo!', 'Karuzela! Trzymaj się mocno!', 'Jedziemy na jednorożcu!']), true);
}
function endCarousel() {
  P.lock = null; fair.h = -1; fair.cool = 3; P.pos.set(CAR_GATE.x - 0.8, 0.17, CAR_GATE.z); P.heading = -Math.PI / 2; P.vy = 3.5; P.grounded = false; avatar.rotation.x = 0; SFX.jump(); say(pick(['Ale było fajnie!', 'Jeszcze raz?', 'Hura! Karuzela!']), true);
}
function updateCarRide(dt, t) {
  const h = carousel.horses[fair.h]; if (!h) { endCarousel(); return; }
  h.g.getWorldPosition(P.pos); P.pos.y += 0.3; const phi = h.b - carousel.ang; P.heading = Math.atan2(Math.sin(phi), -Math.cos(phi));
  pose('swing', dt, t, 0); fair.travel += 0.55 * dt; if (fair.travel > Math.PI * 4) endCarousel();
}
function startWheel(i) {
  if (P.mode !== 'walk') setMode('walk', true);
  fair.g = i; fair.wt = 0; P.lock = 'wheel'; P.spd = 0; P.vy = 0; P.fly = false; SFX.pop(); say('Wsiadamy do gondoli! Jedziemy wysoko, wysoko!', true);
}
function endWheel() {
  P.lock = null; fair.g = -1; fair.cool = 3; P.pos.set(WH_PAD.x - 1.5, 0.17, WH_PAD.z); P.heading = -Math.PI / 2; P.vy = 3; P.grounded = false; SFX.jump(); say('Ale widoki! Wszystko było widać!', true);
}
function updateWheelRide(dt, t) {
  const g = wheel.gond[fair.g]; if (!g) { endWheel(); return; }
  P.pos.set(g.position.x, g.position.y - 1.18, g.position.z); P.heading = -Math.PI / 2;
  pose('swing', dt, t, 0); fair.wt += 0.2 * dt;
  if (fair.wt > Math.PI && !fair.topSaid) { fair.topSaid = true; say(`Jesteśmy na samej górze${nm()}! Widać całe miasteczko!`); }
  if (fair.wt > Math.PI * 2 - 0.15 && g.position.y < FW.y - FW.R + 0.8) { fair.topSaid = false; endWheel(); }
}
function updateFair(dt, t) {
  const dx = P.pos.x - (FAIR.x0 + FAIR.x1) / 2, dz = P.pos.z - (FAIR.z0 + FAIR.z1) / 2; nearFair = Math.hypot(dx, dz) < 45;
  if (!nearFair && !P.lock) { carousel.ang += 0.55 * dt; wheel.ang += 0.2 * dt; carousel.rot.rotation.y = carousel.ang; wheel.g.rotation.x = wheel.ang; for (let i = 0; i < 8; i++) wheel.att[i].getWorldPosition(wheel.gond[i].position); return; }
  carousel.ang += 0.55 * dt; carousel.rot.rotation.y = carousel.ang;
  carousel.horses.forEach((h, i) => { h.g.position.y = 1.2 + Math.sin(t * 2.2 + i * 0.8) * 0.28; });
  wheel.ang += 0.2 * dt; wheel.g.rotation.x = wheel.ang; wheel.g.updateMatrixWorld(true);
  for (let i = 0; i < 8; i++) { wheel.att[i].getWorldPosition(wheel.gond[i].position); wheel.gond[i].rotation.z = Math.sin(t * 1.3 + i) * 0.03; }
  fwIcon.position.y = FW.y + FW.R + 3.5 + Math.sin(t * 2) * 0.4;
  const inFair = P.pos.x > FAIR.x0 && P.pos.x < FAIR.x1 && P.pos.z > FAIR.z0 && P.pos.z < FAIR.z1;
  if (inFair && !fair.saidIn && state === 'play') { fair.saidIn = true; say(`Wesołe miasteczko${nm()}! Karuzela, diabelski młyn i pyszne gofry!`); }
  if (!inFair) fair.saidIn = false;
  fair.cool -= dt;
  if (state !== 'play' || P.lock || fair.cool > 0) return;
  if (Math.hypot(P.pos.x - CAR_GATE.x, P.pos.z - CAR_GATE.z) < 1.3) { if (P.mode === 'car') carOut(); startCarousel(); return; }
  if (Math.hypot(P.pos.x - WH_PAD.x, P.pos.z - WH_PAD.z) < 1.6) {
    let low = -1, ly = 99; wheel.gond.forEach((g, i) => { if (g.position.y < ly) { ly = g.position.y; low = i; } });
    if (ly < FW.y - FW.R + 0.5) { if (P.mode === 'car') carOut(); startWheel(low); fair.waitSaid = false; }
    else if (!fair.waitSaid) { fair.waitSaid = true; say('Poczekaj chwilkę, gondola zaraz przyjedzie!', true); }
  } else fair.waitSaid = false;
}

// ================= MISJE I POZIOMY =================
// kind: 'follow' (kotek idzie za graczem), 'collect' (zbierz i zanieś), 'race' (bramki po kolei), 'hide' (chowany), 'chase' (berek)
const fishSpots = [0.6, 2.4, 4.2].map(a => [-24 + Math.cos(a) * 2.0, 0.75, 21 + Math.sin(a) * 2.0]);
const QUESTS = [
  { id: 'kot', lvl: 1, giver: 'mama', icon: '🐱', kind: 'follow', reward: { coins: 15 },
    intro: () => `${callName()}! Nasz kotek Mruczek uciekł! Znajdziesz go? Chyba jest w ogródku!`, got: 'Miau! Mruczek jedzie z tobą! Zawieź go do mamy!', done: () => `Dziękuję${nm()}! Jesteś super! Masz nagrodę!` },
  { id: 'balony', lvl: 1, giver: 'tata', icon: '🎈', kind: 'collect', reward: { coins: 10, gems: 2 }, item: 'balloon',
    items: [[32, 2.4, -6.3], [-30, 3.3, 6.5], [6.3, 2.4, 30], [-46, 3.3, -20], [46.3, 2.4, 12]],
    intro: () => `${callName()}! Moje baloniki odleciały! Złapiesz je? Niektóre wiszą wysoko, trzeba podskoczyć!`, got: 'Mam balonik!', all: () => 'Wszystkie baloniki! Zawieź je tacie!', done: () => 'Hura! Dziękuję, córeczko! Masz diamenciki!' },
  { id: 'kwiatki', lvl: 1, giver: 'mama', after: 'kot', icon: '🌷', kind: 'collect', reward: { coins: 15, gems: 1 }, item: 'flower',
    items: [[-28, 0.15, 13], [-11, 0.15, 11], [-27, 0.15, 27], [-11, 0.15, 24], [-20, 0.15, 17.5]],
    intro: () => 'Zerwiesz dla mnie kwiatki w parku? Zrobimy bukiet!', got: 'Piękny kwiatek!', all: () => 'Bukiet gotowy! Zanieś go mamie!', done: () => `Jakie piękne kwiatki! Dziękuję${nm()}!` },
  { id: 'jajka', lvl: 2, giver: 'babcia1', icon: '🥚', kind: 'collect', reward: { coins: 15, gems: 1 }, item: 'egg',
    items: [[-23, 0.15, 30], [-9.6, 0.15, 16], [-51, 0.15, -53.5], [-16, 0.15, 21]],
    intro: () => `Cześć${nm()}! To ja, ${FAM.babcia1}! Kurki pogubiły jajka. Pomożesz mi je zebrać? Upiekę ciasto!`, got: 'Jest jajko!', all: () => `Wszystkie jajka! ${FAM.babcia1} czeka!`, done: () => 'Dziękuję, kochanie! Będzie pyszne ciasto!' },
  { id: 'rybki', lvl: 2, giver: 'dziadek1', icon: '🐟', kind: 'collect', reward: { coins: 15, gems: 1 }, item: 'fish', items: fishSpots,
    intro: () => `Cześć${nm()}! To ja, ${FAM.dziadek1}! W fontannie skaczą rybki. Złapiesz trzy?`, got: 'Złapana rybka!', all: () => `Trzy rybki! ${FAM.dziadek1} czeka!`, done: () => 'Brawo! Ale z ciebie rybaczka!' },
  { id: 'kosc', lvl: 2, giver: 'dog', icon: '🦴', kind: 'collect', reward: { gems: 1, coins: 5 }, item: 'bone', items: [[-61, 0.02, -1.5]],
    intro: () => 'Hau! Zgubiłem kostkę na końcu długiej ulicy! Poszukasz?', got: 'Jest kostka!', all: () => 'Zanieś kostkę pieskowi!', done: () => 'Hau hau! Dziękuję! Jesteś moją przyjaciółką!' },
  { id: 'welna', lvl: 3, giver: 'babcia2', icon: '🧶', kind: 'collect', reward: { coins: 15, gems: 1 }, item: 'yarn',
    items: [[6.4, 0.15, -50], [-33.6, 0.15, -20], [46.4, 0.15, 46.4], [-6.4, 0.15, 55], [55, 0.15, 33.6]],
    intro: () => `Cześć${nm()}! To ja, ${FAM.babcia2}! Robię ci sweterek, a kotek rozrzucił kłębki wełny po całym mieście!`, got: 'Kłębek wełny!', all: () => `Wszystkie kłębki! ${FAM.babcia2} czeka!`, done: () => 'Dziękuję, skarbie! Sweterek będzie gotowy!' },
  { id: 'zakupy', lvl: 3, giver: 'dziadek2', icon: '🛒', kind: 'collect', reward: { coins: 15, gems: 1 }, item: 'grocery',
    items: [[33.6, 0.15, -20], [-46.4, 0.15, -30], [20, 0.15, 46.4]],
    intro: () => `Cześć${nm()}! To ja, ${FAM.dziadek2}! Zrobisz ze mną zakupy? Przywieź chlebek, mleko i serek!`, got: 'Mam zakupy!', all: () => `Wszystkie zakupy! ${FAM.dziadek2} czeka!`, done: () => 'Brawo! Zjemy razem śniadanie!' },
  { id: 'marchewki', lvl: 3, giver: 'bunny', icon: '🥕', kind: 'collect', reward: { gems: 1, coins: 5 }, item: 'carrot',
    items: [[-50.5, 0.15, -50], [-55, 0.15, -50.5], [-51, 0.15, -55]],
    intro: () => 'Hop, hop! Jestem głodny! Przyniesiesz mi marchewki z ogródka?', got: 'Marchewka!', all: () => 'Zanieś marchewki króliczkowi!', done: () => 'Mniam, mniam! Dziękuję!' },
  { id: 'prezenty', lvl: 4, giver: 'ciocia1', icon: '🎁', kind: 'collect', reward: { coins: 20, gems: 1 }, item: 'gift',
    items: [[-60, 0.02, 40], [60, 0.02, -40], [1.5, 0.02, 60], [-40, 0.02, -60]],
    intro: () => `Cześć${nm()}! To ja, ${FAM.ciocia1}! Robimy przyjęcie! Prezenty leżą na końcach ulic. Pozbierasz?`, got: 'Prezent!', all: () => `Wszystkie prezenty! ${FAM.ciocia1} czeka!`, done: () => 'Hura! Będzie super przyjęcie!' },
  { id: 'pilki', lvl: 4, giver: 'wujek1', icon: '⚽', kind: 'collect', reward: { coins: 20, gems: 1 }, item: 'ball',
    items: [[-20, 0.02, 40], [20, 0.02, -40], [-40, 0.02, -15], [40, 0.02, 25]],
    intro: () => `Siema${nm()}! To ja, ${FAM.wujek1}! Moje piłki potoczyły się na ulice! Przywieziesz je?`, got: 'Piłka!', all: () => `Wszystkie piłki! ${FAM.wujek1} czeka!`, done: () => 'Piątka! Super z ciebie zawodniczka!' },
  { id: 'jablka', lvl: 4, giver: 'hedgehog', icon: '🍎', kind: 'collect', reward: { gems: 1, coins: 5 }, item: 'apple',
    items: [[-28.5, 0.15, 16.5], [-10.5, 0.15, 19], [-18, 0.15, 28.5]],
    intro: () => 'Prych, prych! Pod drzewami w parku leżą jabłuszka. Pozbierasz?', got: 'Jabłuszko!', all: () => 'Zanieś jabłka jeżykowi!', done: () => 'Prych! Dziękuję! Ale pyszne!' },
  { id: 'motylki', lvl: 5, giver: 'ciocia2', icon: '🦋', kind: 'collect', reward: { coins: 20, gems: 2 }, item: 'butterfly',
    items: [[-22, 1.7, 12], [-12, 1.9, 27], [-52, 1.7, -52], [-28, 1.9, 24], [-14, 1.6, 17]],
    intro: () => `Cześć${nm()}! To ja, ${FAM.ciocia2}! Złapiesz ze mną motylki? Latają w parku i w ogródku!`, got: 'Motylek!', all: () => `Wszystkie motylki! ${FAM.ciocia2} czeka!`, done: () => 'Jakie piękne! Wypuścimy je razem na łąkę!' },
  { id: 'wyscig', lvl: 5, giver: 'wujek2', icon: '🏁', kind: 'race', reward: { coins: 20, gems: 2 }, item: 'gate',
    items: [[-10, 0.02, 40, Math.PI / 2], [20, 0.02, 40, Math.PI / 2], [40, 0.02, 20, 0], [40, 0.02, -10, 0], [10, 0.02, 0, Math.PI / 2], [-20, 0.02, 0, Math.PI / 2]],
    intro: () => `Hej${nm()}! To ja, ${FAM.wujek2}! Wyścig! Przejedź przez wszystkie tęczowe bramki, jedna po drugiej! Najlepiej autkiem!`, got: 'Bramka!', done: () => 'Meta! Brawo, jesteś mistrzynią wyścigów!' },
  { id: 'chowany', lvl: 6, giver: 'kol1', icon: '🙈', kind: 'hide', reward: { coins: 20, gems: 2 },
    spots: [[-55, 0.15, -55], [60, 0.02, 2], [-60, 0.02, -38], [6.4, 0.15, 60]],
    intro: () => `Cześć${nm()}! To ja, ${FAM.kol1}! Zabawa w chowanego! Raz, dwa, trzy... szukaj mnie!`, done: () => 'Znalazłaś mnie! Hihi! Super!' },
  { id: 'kredki', lvl: 6, giver: 'kol2', icon: '🖍️', kind: 'collect', reward: { coins: 20, gems: 1 }, item: 'crayon',
    items: [[-55, 0.02, -1.4], [-46.4, 0.15, 10], [-40, 0.02, -50], [-33.6, 0.02, 2.5], [-58, 0.02, -41.4]],
    intro: () => `Cześć${nm()}! To ja, ${FAM.kol2}! Zgubiłam kredki! Pomożesz mi je znaleźć? Narysujemy tęczę!`, got: 'Kredka!', all: () => `Wszystkie kredki! ${FAM.kol2} czeka!`, done: () => 'Dziękuję! Narysuję ci piękny obrazek!' },
  { id: 'berek', lvl: 6, giver: 'kol3', icon: '🏃‍♀️', kind: 'chase', reward: { coins: 20, gems: 2 },
    intro: () => `Cześć${nm()}! To ja, ${FAM.kol3}! Gramy w berka! Złap mnie!`, done: () => 'Złapałaś mnie! Ale szybka jesteś!' },

  // ===== v0.8: poziomy 7–15 – liczenie do 10, quiz „ile?”, wybór limitowanej nagrody =====
  // kind 'count': przynieś dokładnie N (leży więcej), potem pytanie „ile przyniosłaś?”; 'look': idź i policz; 'kart': wyścig gokartów (miejsce ≤ place)
  { id: 'bulki', lvl: 7, giver: 'piekarz', icon: '🥐', kind: 'count', item: 'roll', need: 3, reward: { coins: 15, gems: 1 },
    items: [[-138, 0.15, -10.5], [-126, 0.15, -10.5], [-98, 0.15, -10.5], [-138, 0.15, 10.5], [-126, 0.15, 15.8], [-98, 0.15, 15.8]],
    intro: () => `Dzień dobry${nm()}! Jestem piekarzem. Bułeczki rozsypały się po rynku! Przynieś mi trzy bułeczki. Tylko trzy!`, all: () => 'Masz trzy bułeczki! Zanieś je piekarzowi!', quiz: 'Ile bułeczek przyniosłaś?', done: () => 'Dziękuję! Trzy pyszne bułeczki!' },
  { id: 'bukiet2', lvl: 7, giver: 'kwiaciarka', icon: '🌷', kind: 'count', item: 'flower', need: 5, reward: { coins: 10 }, choice: ['x1', 'x2'], choiceAsk: 'W nagrodę możesz wybrać sukienkę! Wolisz żółtą czy czerwoną?',
    items: [[-140, 0.15, -18], [-86, 0.15, -18], [-140, 0.15, 18], [-86, 0.15, 18], [-118, 0.15, -20], [-104, 0.15, 20], [-132, 0.15, 0]],
    intro: () => `Cześć${nm()}! Robię bukiet. Przynieś mi pięć kwiatków z rynku!`, all: () => 'Pięć kwiatków! Zanieś je kwiaciarce!', quiz: 'Ile kwiatków przyniosłaś?', done: () => 'Jaki piękny bukiet! Dziękuję!' },
  { id: 'zupa', lvl: 7, giver: 'babcia1', icon: '🥕', kind: 'count', item: 'carrot', need: 4, reward: { coins: 15, gems: 1 },
    items: [[-136, 0.15, -15.8], [-124, 0.15, -15.8], [-100, 0.15, -15.8], [-136, 0.15, 15.8], [-124, 0.15, 10.5], [-100, 0.15, 10.5]],
    intro: () => `${callName()}! To ja, ${FAM.babcia1}! Ugotuję zupkę. Przynieś mi cztery marchewki ze straganów na rynku!`, all: () => `Cztery marchewki! ${FAM.babcia1} czeka!`, quiz: 'Ile marchewek przyniosłaś?', done: () => 'Brawo! Będzie pyszna zupka!' },
  { id: 'podium', lvl: 8, giver: 'mechanik', icon: '🏆', kind: 'kart', place: 3, reward: { gems: 2 }, choice: ['x3', 'x4'], choiceAsk: 'Wolisz różową koronę czy błękitny diadem?',
    intro: () => `Cześć${nm()}! Jestem mechanikiem. Stań w żółtym kółku przy torze i ścigaj się gokartem! Zajmij pierwsze, drugie albo trzecie miejsce!`, all: () => 'Jesteś na podium! Wróć do mechanika!', done: () => 'Brawo! Prawdziwa zawodniczka!' },
  { id: 'opony', lvl: 8, giver: 'mechanik', after: 'podium', icon: '🛞', kind: 'count', item: 'tyre', need: 6, reward: { coins: 20, gems: 1 },
    items: [[66, 0.15, 26], [70, 0.15, 30], [74, 0.15, 34], [78, 0.15, 28], [66, 0.15, 38], [72, 0.15, 42], [78, 0.15, 40], [68, 0.15, -20]],
    intro: () => 'Opony potoczyły się koło toru! Przynieś mi sześć opon!', all: () => 'Sześć opon! Zawieź je mechanikowi!', quiz: 'Ile opon przyniosłaś?', done: () => 'Super! Gokarty mają nowe opony!' },
  { id: 'flagi', lvl: 8, giver: 'wujek1', icon: '🏁', kind: 'race', reward: { coins: 20, gems: 1 }, item: 'gate',
    items: [40, 95, 150, 205, 260].map(s0 => { const p = TRK.at(s0, 0, new THREE.Vector3()), q = TRK.S[Math.round(s0) % TRK.N]; return [p.x, 0.02, p.z, Math.atan2(q.t.x, q.t.z)]; }),
    intro: () => `Siema${nm()}! To ja, ${FAM.wujek1}! Na torze gokartowym stoją tęczowe bramki. Przejedź przez wszystkie po kolei!`, got: 'Bramka!', done: () => 'Meta! Ale z ciebie rajdowiec!' },
  { id: 'muszelki', lvl: 9, giver: 'ratowniczka', icon: '🐚', kind: 'count', item: 'shell', need: 5, reward: { coins: 15 }, choice: ['x5', 'x6'], choiceAsk: 'Wolisz morską sukienkę w gwiazdki czy koralową w kwiatki?',
    items: [[-44, 0.15, -110], [-30, 0.15, -100], [-14, 0.15, -88], [2, 0.15, -104], [16, 0.15, -112], [36, 0.15, -84], [48, 0.15, -96], [-52, 0.15, -92]],
    intro: () => `Cześć${nm()}! Jestem ratowniczką. Na plaży leżą muszelki. Przynieś mi pięć muszelek!`, all: () => 'Pięć muszelek! Zanieś je ratowniczce!', quiz: 'Ile muszelek przyniosłaś?', done: () => 'Jakie piękne muszelki! Dziękuję!' },
  { id: 'lody', lvl: 9, giver: 'lodziarz', icon: '🍨', kind: 'count', item: 'scoop', need: 4, reward: { coins: 15, gems: 1 },
    items: [[-50, 0.15, -69], [-36, 0.15, -70.5], [-8, 0.15, -69], [10, 0.15, -70.5], [28, 0.15, -69], [46, 0.15, -70.5]],
    intro: () => 'Lody, lody! Gałki lodów sturlały się na promenadę! Przynieś mi cztery gałki!', all: () => 'Cztery gałki! Zanieś je lodziarzowi!', quiz: 'Ile gałek lodów przyniosłaś?', done: () => 'Dziękuję! Zrobię ci wielkiego loda!' },
  { id: 'zamek', lvl: 9, giver: 'kol1', icon: '🪣', kind: 'count', item: 'bucket', need: 3, reward: { coins: 15, gems: 1 },
    items: [[-24, 0.15, -96], [-4, 0.15, -90], [20, 0.15, -108], [44, 0.15, -100]],
    intro: () => `Cześć${nm()}! To ja, ${FAM.kol1}! Zbudujemy zamek z piasku? Przynieś trzy wiaderka z plaży!`, all: () => `Trzy wiaderka! ${FAM.kol1} czeka!`, quiz: 'Ile wiaderek przyniosłaś?', done: () => 'Hura! Zbudujemy najpiękniejszy zamek!' },
  { id: 'zoledzie', lvl: 10, giver: 'ogrodniczka', icon: '🌰', kind: 'count', item: 'acorn', need: 7, reward: { coins: 20 },
    items: [[-142, 0.15, 33], [-136, 0.15, 44], [-108, 0.15, 32], [-104, 0.15, 44], [-94, 0.15, 36], [-90, 0.15, 42], [-128, 0.15, 31], [-112, 0.15, 45], [-140, 0.15, 40]],
    intro: () => `Dzień dobry${nm()}! Posadzimy nowe drzewka. Przynieś mi siedem żołędzi z parku!`, all: () => 'Siedem żołędzi! Zanieś je ogrodniczce!', quiz: 'Ile żołędzi przyniosłaś?', done: () => 'Dziękuję! Wyrosną piękne dęby!' },
  { id: 'kaczki', lvl: 10, giver: 'kol2', icon: '🦆', kind: 'look', obj: 'duck', answer: 5, spot: [POND.x, POND.z], r: 11, reward: { coins: 15, gems: 1 },
    intro: () => `Cześć${nm()}! To ja, ${FAM.kol2}! W stawie w parku pływają kaczuszki. Pójdź tam i policz je!`, quiz: 'Ile kaczuszek pływa w stawie?', done: () => 'Brawo! Umiesz świetnie liczyć!' },
  { id: 'motyle2', lvl: 10, giver: 'ciocia2', icon: '🦋', kind: 'count', item: 'butterfly', need: 4, reward: { coins: 15 }, choice: ['x7', 'x8'], choiceAsk: 'Wolisz różowe skrzydełka czy błękitne?',
    items: [[-140, 1.7, 36], [-132, 1.9, 44], [-106, 1.7, 40], [-96, 1.9, 32], [-90, 1.7, 44], [-110, 1.8, 30]],
    intro: () => `Cześć${nm()}! To ja, ${FAM.ciocia2}! W parku latają motylki. Złap cztery!`, all: () => `Cztery motylki! ${FAM.ciocia2} czeka!`, quiz: 'Ile motylków złapałaś?', done: () => 'Jakie śliczne! Dziękuję!' },
  { id: 'czerwone', lvl: 11, giver: 'tata', icon: '🚗', kind: 'look', answer: 3, spot: [-116, -38], r: 12, reward: { coins: 15, gems: 1 },
    intro: () => `${callName()}! Pojedź na duży parking koło rynku i policz czerwone autka!`, quiz: 'Ile czerwonych autek stoi na parkingu?', done: () => 'Brawo, córeczko! Ale z ciebie bystrzacha!' },
  { id: 'jablka2', lvl: 11, giver: 'mama', icon: '🍎', kind: 'count', item: 'apple', need: 5, reward: { coins: 15 }, choice: ['x9', 'x10'], choiceAsk: 'Wolisz fioletową suknię balową czy różową?',
    items: [[-136, 0.15, -10.5], [-124, 0.15, -15.8], [-96, 0.15, -10.5], [-136, 0.15, 15.8], [-124, 0.15, 10.5], [-96, 0.15, 15.8], [-112, 0.15, -8]],
    intro: () => `${callName()}! Upiekę szarlotkę. Przynieś mi pięć jabłek z rynku!`, all: () => 'Pięć jabłek! Zanieś je mamie!', quiz: 'Ile jabłek przyniosłaś?', done: () => `Dziękuję${nm()}! Kocham cię!` },
  { id: 'ryby2', lvl: 11, giver: 'dziadek1', icon: '🐟', kind: 'count', item: 'fish', need: 4, reward: { coins: 20, gems: 1 },
    items: [[26.9, 0.75, -121], [33.1, 0.75, -126], [26.9, 0.75, -131], [33.1, 0.75, -136], [26.9, 0.75, -140]],
    intro: () => `${FAM.dziadek1} tu! Przy molo skaczą rybki. Złap cztery rybki!`, all: () => `Cztery rybki! ${FAM.dziadek1} czeka!`, quiz: 'Ile rybek złapałaś?', done: () => 'Brawo! Ale z ciebie rybaczka!' },
  { id: 'guziki', lvl: 12, giver: 'babcia2', icon: '🔘', kind: 'count', item: 'button', need: 8, reward: { coins: 20, gems: 1 },
    items: [[-146, 0.15, -22], [-140, 0.15, -4], [-132, 0.15, 20], [-120, 0.15, -24], [-116, 0.15, 8], [-106, 0.15, -8], [-94, 0.15, 22], [-90, 0.15, -2], [-86, 0.15, -22], [-128, 0.15, 4]],
    intro: () => `${callName()}! To ja, ${FAM.babcia2}! Zgubiłam guziki do sweterka na rynku. Przynieś mi osiem guzików!`, all: () => `Osiem guzików! ${FAM.babcia2} czeka!`, quiz: 'Ile guzików przyniosłaś?', done: () => 'Dziękuję, skarbie! Sweterek będzie gotowy!' },
  { id: 'balony2', lvl: 12, giver: 'dziadek2', icon: '🎈', kind: 'count', item: 'balloon', need: 6, reward: { coins: 20, gems: 1 },
    items: [[-46, 2.4, -80], [-28, 1.6, -86], [-10, 2.4, -80], [6, 1.6, -94], [22, 2.4, -82], [40, 1.6, -88], [54, 2.4, -80], [-54, 1.6, -100]],
    intro: () => `${FAM.dziadek2} tu! Nad plażą latają baloniki. Złap sześć baloników! Wysokie trzeba przeskoczyć!`, all: () => `Sześć baloników! ${FAM.dziadek2} czeka!`, quiz: 'Ile baloników złapałaś?', done: () => 'Hura! Brawo!' },
  { id: 'chowany2', lvl: 12, giver: 'kol3', icon: '🙈', kind: 'hide', reward: { coins: 20, gems: 2 },
    spots: [[-100, 0.15, 44], [40, 0.15, -108], [72, 0.15, 32], [-140, 0.15, -20]],
    intro: () => `Cześć${nm()}! To ja, ${FAM.kol3}! Chowany! Schowam się w nowym miejscu. Szukaj mnie!`, done: () => 'Znalazłaś mnie! Hihi!' },
  { id: 'swieczki', lvl: 13, giver: 'ciocia1', icon: '🕯️', kind: 'count', item: 'candle', need: 10, reward: { coins: 25 }, choice: ['x11', 'x12'], choiceAsk: 'Wolisz złotą sukienkę czy srebrną?',
    items: [-144, -132, -120, -104, -92, -86].flatMap(x => [[x, 0.15, -20], [x, 0.15, 20]]),
    intro: () => `${callName()}! To ja, ${FAM.ciocia1}! Robimy tort urodzinowy! Przynieś mi dziesięć świeczek z rynku!`, all: () => `Dziesięć świeczek! ${FAM.ciocia1} czeka!`, quiz: 'Ile świeczek przyniosłaś?', done: () => 'Sto lat! Ale piękny tort!' },
  { id: 'mistrz', lvl: 13, giver: 'wujek2', icon: '🥇', kind: 'kart', place: 1, reward: { gems: 3 },
    intro: () => `Hej${nm()}! To ja, ${FAM.wujek2}! Wygrasz wyścig gokartów? Bądź pierwsza!`, all: () => `Pierwsze miejsce! Wróć do ${FAM.wujek2 === 'Wujek' ? 'wujka' : FAM.wujek2}!`, done: () => 'Mistrzyni! Piątka!' },
  { id: 'pierniki', lvl: 13, giver: 'piekarz', icon: '🍪', kind: 'count', item: 'cookie', need: 9, reward: { coins: 20, gems: 1 },
    items: [[-146, 0.15, -38], [-136, 0.15, -38], [-126, 0.15, -38], [-116, 0.15, -38], [-106, 0.15, -38], [-96, 0.15, -38], [-86, 0.15, -38], [-144, 0.15, -28], [-120, 0.15, -28], [-100, 0.15, -28], [-88, 0.15, -28]],
    intro: () => 'Ojej! Pierniczki wysypały się na parking! Przynieś mi dziewięć pierniczków!', all: () => 'Dziewięć pierniczków! Zanieś je piekarzowi!', quiz: 'Ile pierniczków przyniosłaś?', done: () => 'Dziękuję! Jeden jest dla ciebie!' },
  { id: 'kaczki2', lvl: 14, giver: 'ogrodniczka', icon: '🦆', kind: 'look', obj: 'duck', answer: 7, spot: [POND.x, POND.z], r: 11, reward: { coins: 15, gems: 1 },
    intro: () => 'Przypłynęły nowe kaczuszki! Policz je w stawie!', quiz: 'Ile kaczuszek pływa teraz w stawie?', done: () => 'Brawo! Siedem kaczuszek!' },
  { id: 'rakiety', lvl: 14, giver: 'tata', icon: '🎆', kind: 'count', item: 'rocket', need: 7, reward: { coins: 25 },
    items: [[-50, 0.15, -84], [-38, 0.15, -108], [-20, 0.15, -100], [-6, 0.15, -84], [8, 0.15, -110], [22, 0.15, -90], [34, 0.15, -104], [50, 0.15, -86], [56, 0.15, -110]],
    intro: () => `${callName()}! Zrobimy pokaz fajerwerków! Przynieś mi siedem rakiet z plaży!`, all: () => 'Siedem rakiet! Zanieś je tacie!', quiz: 'Ile rakiet przyniosłaś?', done: () => 'Patrz nad morze! Fajerwerki!' },
  { id: 'wianek', lvl: 14, giver: 'kwiaciarka', icon: '🌼', kind: 'count', item: 'flower', need: 6, reward: { coins: 15 }, choice: ['x15', 'x16'], choiceAsk: 'Uplotę ci wianek! Wolisz różowy czy biały?',
    items: [[-144, 0.15, 30], [-138, 0.15, 46], [-130, 0.15, 32], [-108, 0.15, 46], [-102, 0.15, 30], [-96, 0.15, 40], [-88, 0.15, 32], [-90, 0.15, 46]],
    intro: () => 'Uplotę wianek dla księżniczki! Przynieś mi sześć kwiatków z parku!', all: () => 'Sześć kwiatków! Zanieś je kwiaciarce!', quiz: 'Ile kwiatków przyniosłaś?', done: () => 'Gotowe! Najpiękniejszy wianek!' },
  { id: 'gwiazdki', lvl: 15, giver: 'mama', icon: '⭐', kind: 'count', item: 'star', need: 5, reward: { gems: 3 }, choice: ['x13', 'x14'], choiceAsk: 'Na wielką paradę! Wolisz tęczową suknię księżniczki czy w serduszka?',
    items: [[-112, 1.4, -20], [118, 1.4, 10], [0, 1.4, -100], [-8, 1.4, 80], [-100, 1.4, 40]],
    intro: () => `${callName()}! Na wielką paradę potrzebujemy pięciu gwiazdek! Jedna jest na rynku, jedna na torze, jedna na plaży, jedna na placu zabaw i jedna w parku!`, all: () => 'Pięć gwiazdek! Zanieś je mamie!', quiz: 'Ile gwiazdek przyniosłaś?', done: () => `Jesteś naszą gwiazdą${nm()}!` },
  { id: 'muszelki2', lvl: 15, giver: 'ratowniczka', icon: '🐚', kind: 'count', item: 'shell', need: 10, reward: { coins: 25 }, choice: ['x17', 'x18'], choiceAsk: 'Wolisz żółty kapelusz plażowy czy różowy?',
    items: [[-56, 0.15, -86], [-46, 0.15, -100], [-36, 0.15, -112], [-24, 0.15, -88], [-12, 0.15, -104], [0, 0.15, -92], [12, 0.15, -114], [22, 0.15, -98], [38, 0.15, -112], [46, 0.15, -82], [54, 0.15, -94], [-4, 0.15, -78]],
    intro: () => 'Fale wyrzuciły dużo muszelek! Przynieś mi dziesięć muszelek!', all: () => 'Dziesięć muszelek! Zanieś je ratowniczce!', quiz: 'Ile muszelek przyniosłaś?', done: () => 'Dziesięć! Jesteś mistrzynią liczenia!' },
  { id: 'pilki2', lvl: 15, giver: 'wujek1', icon: '🏐', kind: 'count', item: 'ball', need: 6, reward: { coins: 20, gems: 2 },
    items: [[-40, 0.15, -94], [-36, 0.15, -102], [-30, 0.15, -92], [-26, 0.15, -102], [-44, 0.15, -100], [-34, 0.15, -88], [-22, 0.15, -96], [-48, 0.15, -96]],
    intro: () => `${FAM.wujek1} tu! Gramy w siatkówkę na plaży! Przynieś mi sześć piłek!`, all: () => `Sześć piłek! ${FAM.wujek1} czeka!`, quiz: 'Ile piłek przyniosłaś?', done: () => 'Piątka! Gramy!' },
];
const MAX_LVL = 16;
const qDone = id => save.quests[id] === 3;
let AQ = null;   // aktywna misja
const availableFor = id => {
  if (AQ) return null; const n = npcById(id); if (!n || !npcOn(n)) return null;
  return QUESTS.find(q => q.giver === id && q.lvl <= save.level && !qDone(q.id) && (!q.after || qDone(q.after))) || null;
};
function levelProgress() {   // podnosi poziom, gdy wszystkie misje bieżącego poziomu są zrobione
  let up = false;
  while (save.level < MAX_LVL && QUESTS.filter(q => q.lvl === save.level).every(q => qDone(q.id))) { save.level++; up = true; }
  return up;
}
const BALL_COLS = [0xff6b6b, 0xffd43b, 0x74c0fc, 0xff8fc8, 0x8ce99a, 0xb197fc];
function questItemMesh(kind, i) {
  const g = new THREE.Group(), c = BALL_COLS[i % BALL_COLS.length];
  if (kind === 'balloon') { mesh(sph(0.45), c, 0, 0.55, 0, g).scale.set(1, 1.15, 1); mesh(cone(0.08, 0.12, 8), c, 0, 0.02, 0, g).rotation.x = Math.PI; mesh(cyl(0.012, 0.012, 1.1, 4), 0xffffff, 0, -0.55, 0, g); }
  if (kind === 'flower') { mesh(cyl(0.04, 0.04, 0.7, 6), 0x4f9e35, 0, 0.35, 0, g); for (let k = 0; k < 5; k++) { const a = k / 5 * Math.PI * 2; mesh(sph(0.13), c, Math.cos(a) * 0.15, 0.78, Math.sin(a) * 0.15, g); } mesh(sph(0.1), 0xffd43b, 0, 0.8, 0, g); g.scale.setScalar(1.6); }
  if (kind === 'bone') { mesh(cyl(0.08, 0.08, 0.6, 8), 0xfff9db, 0, 0.3, 0, g).rotation.z = Math.PI / 2; for (const s of [-1, 1]) for (const t of [-1, 1]) mesh(sph(0.1), 0xfff9db, 0.32 * s, 0.3 + 0.06 * t, 0, g); g.scale.setScalar(1.4); }
  if (kind === 'carrot') { mesh(cone(0.13, 0.55, 10), 0xff922b, 0, 0.3, 0, g).rotation.x = Math.PI; for (let k = 0; k < 3; k++) mesh(cone(0.04, 0.25, 5), 0x51cf66, (k - 1) * 0.05, 0.68, 0, g).rotation.z = (k - 1) * 0.4; g.scale.setScalar(1.5); }
  if (kind === 'apple') { mesh(sph(0.22), 0xfa5252, 0, 0.25, 0, g); mesh(cyl(0.02, 0.02, 0.12, 4), 0x7a5236, 0, 0.5, 0, g); mesh(sph(0.06), 0x51cf66, 0.07, 0.5, 0, g).scale.set(1.4, 0.5, 0.8); g.scale.setScalar(1.5); }
  if (kind === 'egg') { mesh(torus(0.22, 0.07), 0xc8a165, 0, 0.08, 0, g).rotation.x = Math.PI / 2; mesh(sph(0.2), [0xffffff, 0xffe8cc, 0xd0ebff, 0xffdeeb][i % 4], 0, 0.3, 0, g).scale.set(1, 1.3, 1); g.scale.setScalar(1.6); }
  if (kind === 'fish') { const f = mesh(sph(0.25), 0xff922b, 0, 0, 0, g); f.scale.set(0.55, 0.6, 1.2); mesh(cone(0.18, 0.26, 4), 0xffa94d, 0, 0, -0.36, g).rotation.x = -Math.PI / 2; for (const s of [-1, 1]) mesh(sph(0.035), 0x222222, 0.1 * s, 0.06, 0.2, g); g.scale.setScalar(1.4); }
  if (kind === 'yarn') { mesh(sph(0.3), c, 0, 0.3, 0, g); for (const r of [0, 1.1, 2.2]) { const t = mesh(torus(0.3, 0.02), 0xffffff, 0, 0.3, 0, g); t.rotation.set(r, r * 0.7, 0); } g.scale.setScalar(1.4); }
  if (kind === 'grocery') {
    if (i === 0) mesh(cap(0.16, 0.35), 0xc68a4a, 0, 0.2, 0, g).rotation.z = Math.PI / 2;
    else if (i === 1) { mesh(box(0.28, 0.5, 0.28), 0xffffff, 0, 0.25, 0, g); mesh(box(0.29, 0.12, 0.29), 0x4dabf7, 0, 0.42, 0, g); mesh(cone(0.2, 0.15, 4), 0xffffff, 0, 0.57, 0, g).rotation.y = Math.PI / 4; }
    else { const ch = mesh(cyl(0.3, 0.3, 0.25, 3, 1), 0xffd43b, 0, 0.13, 0, g); ch.rotation.y = 0.5; for (const [x, z] of [[0.05, 0.05], [-0.1, -0.02]]) mesh(sph(0.04), 0xf2b705, x, 0.26, z, g); }
    g.scale.setScalar(1.6);
  }
  if (kind === 'gift') { mesh(box(0.6, 0.5, 0.6), c, 0, 0.25, 0, g); mesh(box(0.62, 0.52, 0.12), 0xffffff, 0, 0.25, 0, g); mesh(box(0.12, 0.52, 0.62), 0xffffff, 0, 0.25, 0, g); for (const s of [-1, 1]) mesh(sph(0.1), 0xffffff, 0.08 * s, 0.55, 0, g).scale.set(1, 0.6, 0.6); g.scale.setScalar(1.5); }
  if (kind === 'ball') { mesh(sph(0.35), 0xffffff, 0, 0.35, 0, g); for (const [k, col] of [[0, c], [1, BALL_COLS[(i + 2) % 6]]]) { const t = mesh(torus(0.35, 0.05), col, 0, 0.35, 0, g); t.rotation.y = k * Math.PI / 2; } g.scale.setScalar(1.3); }
  if (kind === 'butterfly') { mesh(cap(0.03, 0.22), 0x343a40, 0, 0, 0, g).rotation.x = Math.PI / 2; g.userData.wings = [-1, 1].map(s => { const p = new THREE.Group(); g.add(p); const w = mesh(GEO('bwing', () => new THREE.CircleGeometry(0.22, 12)), MAT(c, { side: THREE.DoubleSide }), 0.2 * s, 0, 0, p); w.rotation.x = -Math.PI / 2; w.scale.set(1, 1.3, 1); return p; }); g.scale.setScalar(1.7); }
  if (kind === 'gate') { const a = mesh(torus(2.7, 0.2), 0xff6b9a, 0, 2.7, 0, g); const b = mesh(torus(2.4, 0.14), 0xffd43b, 0, 2.7, 0, g); a.material = MAT(0xff6b9a, { emissive: 0x551133 }); b.material = MAT(0xffd43b, { emissive: 0x554400 }); }
  if (kind === 'crayon') { const k = mesh(cyl(0.08, 0.08, 0.6, 8), c, 0, 0.12, 0, g); k.rotation.z = Math.PI / 2; mesh(cone(0.08, 0.16, 8), c, 0.38, 0.12, 0, g).rotation.z = -Math.PI / 2; mesh(cyl(0.085, 0.085, 0.3, 8), 0xffffff, -0.05, 0.12, 0, g).rotation.z = Math.PI / 2; g.scale.setScalar(1.7); }
  if (kind === 'roll') { mesh(cap(0.17, 0.3), 0xd9a066, 0, 0.2, 0, g).rotation.z = Math.PI / 2; for (const x of [-0.12, 0, 0.12]) mesh(box(0.03, 0.04, 0.3), 0xf3d9b1, x, 0.36, 0, g); g.scale.setScalar(1.6); }
  if (kind === 'tyre') { mesh(torus(0.38, 0.15), 0x2b2b2b, 0, 0.55, 0, g); mesh(cyl(0.24, 0.24, 0.1, 14), 0xdee2e6, 0, 0.55, 0, g).rotation.x = Math.PI / 2; g.scale.setScalar(1.2); }
  if (kind === 'shell') { mesh(sph(0.3), [0xffc9de, 0xfff3bf, 0xffd8a8][i % 3], 0, 0.12, 0, g).scale.set(1, 0.42, 0.85); for (let k = -2; k <= 2; k++) mesh(box(0.03, 0.05, 0.5), 0xffffff, k * 0.1, 0.24, 0, g).rotation.y = k * 0.25; g.scale.setScalar(1.5); }
  if (kind === 'scoop') { mesh(cone(0.18, 0.42, 10), 0xe8b27a, 0, 0.28, 0, g).rotation.x = Math.PI; mesh(sph(0.22), [0xffc9de, 0xfff3bf, 0x8ce99a, 0xd0bfff][i % 4], 0, 0.6, 0, g); g.scale.setScalar(1.5); }
  if (kind === 'bucket') { mesh(cyl(0.26, 0.2, 0.42, 14), c, 0, 0.21, 0, g); mesh(torus(0.26, 0.02, Math.PI), 0x343a40, 0, 0.42, 0, g); g.scale.setScalar(1.4); }
  if (kind === 'acorn') { mesh(sph(0.17), 0xb07a4a, 0, 0.22, 0, g).scale.set(1, 1.25, 1); mesh(GEO('acap', () => new THREE.SphereGeometry(0.19, 12, 6, 0, Math.PI * 2, 0, 1.4)), 0x7a5236, 0, 0.34, 0, g); mesh(cyl(0.025, 0.025, 0.12, 5), 0x7a5236, 0, 0.55, 0, g); g.scale.setScalar(1.7); }
  if (kind === 'button') { const b = mesh(cyl(0.26, 0.26, 0.08, 18), c, 0, 0.4, 0, g); b.rotation.x = Math.PI / 2; for (const [x, y] of [[-0.07, 0.07], [0.07, 0.07], [-0.07, -0.07], [0.07, -0.07]]) mesh(sph(0.03), 0x343a40, x, 0.4 + y, 0.04, g); g.scale.setScalar(1.4); }
  if (kind === 'candle') { mesh(cyl(0.08, 0.08, 0.55, 10), c, 0, 0.28, 0, g); mesh(cone(0.06, 0.16, 8), MAT(0xffd43b, { emissive: 0xffa94d, emissiveIntensity: 0.9 }), 0, 0.65, 0, g); g.scale.setScalar(1.5); }
  if (kind === 'cookie') { const ck = mesh(cyl(0.3, 0.3, 0.08, 16), 0xb5651d, 0, 0.4, 0, g); ck.rotation.x = Math.PI / 2; const ic = mesh(torus(0.22, 0.02), 0xffffff, 0, 0.4, 0.045, g); for (const [x, y] of [[-0.08, 0.07], [0.08, 0.07]]) mesh(sph(0.035), 0xffffff, x, 0.4 + y, 0.05, g); mesh(torus(0.07, 0.015, Math.PI), 0xffffff, 0, 0.36, 0.05, g).rotation.z = Math.PI; g.scale.setScalar(1.5); }
  if (kind === 'star') { mesh(GEO('star3d', () => { const e = new THREE.ExtrudeGeometry(starShape, { depth: 0.08, bevelEnabled: true, bevelThickness: 0.03, bevelSize: 0.02, bevelSegments: 1 }); e.center(); return e; }), MAT(0xffd43b, { emissive: 0x996600 }), 0, 0.5, 0, g).scale.setScalar(3); }
  if (kind === 'rocket') { mesh(cyl(0.12, 0.12, 0.6, 10), c, 0, 0.5, 0, g); mesh(cone(0.12, 0.28, 10), 0xfa5252, 0, 0.94, 0, g); for (let k = 0; k < 3; k++) { const f = mesh(box(0.03, 0.22, 0.16), 0xffd43b, Math.cos(k * 2.09) * 0.13, 0.28, Math.sin(k * 2.09) * 0.13, g); f.rotation.y = -k * 2.09; } g.scale.setScalar(1.5); }
  if (kind === 'duck') { mesh(sph(0.3), 0xffd43b, 0, 0.2, 0, g).scale.set(1, 0.75, 1.3); mesh(sph(0.19), 0xffd43b, 0, 0.5, 0.25, g); mesh(cone(0.07, 0.16, 8), 0xff922b, 0, 0.47, 0.47, g).rotation.x = Math.PI / 2; for (const sx of [-1, 1]) mesh(sph(0.03), 0x222222, 0.08 * sx, 0.56, 0.38, g); }
  scene.add(g); return castAll(g);
}
const ITEM_ANIM = {
  star: (it, t) => { it.m.rotation.y = t * 2 + it.i; it.pos.y = it.base + Math.sin(t * 2 + it.i) * 0.2; },
  fish: (it, t) => { const ph = t * 2.2 + it.i * 2.1; it.pos.y = 0.75 + Math.abs(Math.sin(ph)) * 1.2; it.m.rotation.set(Math.cos(ph) * 0.8, it.i * 2.1, 0); },
  butterfly: (it, t) => { const a = t * 1.2 + it.i * 2; it.pos.x = it.c[0] + Math.cos(a) * 1.3; it.pos.z = it.c[2] + Math.sin(a) * 1.3; it.pos.y = it.c[1] + Math.sin(t * 3 + it.i) * 0.3; it.m.rotation.y = -a; it.m.userData.wings.forEach((w, k) => w.rotation.z = (k ? -1 : 1) * Math.sin(t * 14) * 0.7); },
  ball: (it, t) => { it.pos.y = it.base + Math.abs(Math.sin(t * 3 + it.i)) * 0.9; it.m.rotation.y = t * 2; },
  gate: (it, t) => { it.m.scale.setScalar(1 + Math.sin(t * 4) * 0.03); },
};
function startQuest(q, n, t, direct) {
  AQ = { q, phase: q.kind === 'follow' ? (direct ? 'return' : 'find') : q.kind === 'hide' ? 'seek' : q.kind, items: [], next: 0 };
  if (q.kind === 'look' && q.obj) AQ.objs = Array.from({ length: q.answer }, (_, i) => questItemMesh(q.obj, i));
  if (q.kind === 'collect' || q.kind === 'race' || q.kind === 'count') AQ.items = q.items.map((p, i) => {
    const m = questItemMesh(q.item, i); m.position.set(p[0], p[1], p[2]); if (q.kind === 'race') { m.rotation.y = p[3] || 0; m.visible = i === 0; }
    return { m, pos: m.position, base: p[1], c: p, got: false, i, anim: ITEM_ANIM[q.item] };
  });
  if (q.kind === 'hide') { const s = pick(q.spots); n.hide = s; n.pos.set(s[0], s[1], s[2]); }
  if (n) { n.lastTalk = t; say(q.intro()); } else say(q.got);
  SFX.pop(); renderQuestHud();
}
function completeQuest(n, t) {
  const q = AQ.q;
  if (q.quiz && !AQ.quizOK) { if (state === 'play') openQuiz(q, () => { if (!AQ) return; AQ.quizOK = true; completeQuest(n, T); }); return; }
  save.quests[q.id] = 3;
  const room = Math.max(0, coinCap() - save.coins), add = Math.min(q.reward.coins || 0, room);
  save.coins += add; save.gems += q.reward.gems || 0; persist(); hud(true);
  SFX.buy(); burst(tmpV.copy(n.pos).setY(3), 120, RAINBOW, 11, 9); n.lastTalk = t; say(q.done());
  for (const it of AQ.items) scene.remove(it.m);
  if (AQ.objs) AQ.objs.forEach(o => scene.remove(o));
  if (q.id === 'rakiety') fireworks();
  if (q.id === 'kot') { kitten.position.set(KITTEN_HOME[0], 0.15, KITTEN_HOME[1]); kitten.rotation.y = 0; SFX.meow(); }
  if (n.hide) { n.hide = null; const p0 = n.d.fixed || n.d.path[0]; n.pos.set(p0[0], 0.15, p0[1]); }
  AQ = null; renderQuestHud();
  const after = () => { if (levelProgress()) setTimeout(celebrateLevel, 1200); else checkAffordable(true); };
  if (q.choice) setTimeout(() => openChoice(q, after), 2600);
  else if (levelProgress()) setTimeout(celebrateLevel, 2600); else checkAffordable(true);
}
// ----- liczenie, quiz „ile?” i wybór nagrody -----
const NUMC = ['Zero', 'Jeden', 'Dwa', 'Trzy', 'Cztery', 'Pięć', 'Sześć', 'Siedem', 'Osiem', 'Dziewięć', 'Dziesięć'];
const countAloud = n => NUMC.slice(1, n + 1).map(w => w.toLowerCase()).join(', ');
function openQuiz(q, ok) {
  const N = q.answer || q.need, el = $('quiz'); let done = false;
  const opts = N <= 1 ? [1, 2, 3] : N >= 10 ? [8, 9, 10] : [N - 1, N, N + 1];
  opts.sort(() => Math.random() - 0.5);
  state = 'quiz'; stickRelease(); el.innerHTML = `<div class="qq">${q.icon}❓</div><div class="opts"></div>`; el.style.display = 'block';
  for (const v of opts) {
    const b = document.createElement('div'); b.className = 'qopt'; b.dataset.v = v; b.innerHTML = `<b>${v}</b><i>${'●'.repeat(v)}</i>`;
    b.addEventListener('pointerdown', e => {
      e.stopPropagation(); if (done) return;
      if (v === N) { done = true; SFX.buy(); b.classList.add('ok'); say(`Brawo! ${NUMC[N]}!`); setTimeout(() => { el.style.display = 'none'; state = 'play'; ok(); }, 1700); }
      else {   // bez kar: liczymy razem i podpowiadamy właściwą liczbę
        SFX.nope(); b.classList.add('no'); say(`To jest ${NUMC[v].toLowerCase()}. Policzmy razem: ${countAloud(N)}!`);
        const hq = $('quest'); hq.querySelectorAll('span').forEach((sp, i) => sp.style.animationDelay = (0.8 + i * 0.55) + 's'); hq.classList.remove('counting'); void hq.offsetWidth; hq.classList.add('counting');
        setTimeout(() => el.querySelectorAll('.qopt').forEach(x => x.classList.toggle('hint', +x.dataset.v === N)), 1200 + N * 450);
      }
    });
    el.querySelector('.opts').appendChild(b);
  }
  say(q.quiz);
}
function itemPreview(it) {
  const pv = document.createElement('div');
  if (it.sil) { const w = document.createElement('div'); w.className = 'silw'; pv.className = 'sil'; pv.style.backgroundImage = `url(${patURL(it)})`; if (it.pattern === 'rainbow') pv.style.backgroundSize = '100% 100%';
    const m = silURL(it.sil) + ' center/contain no-repeat'; pv.style.setProperty('-webkit-mask', m); pv.style.setProperty('mask', m); w.appendChild(pv); return w; }
  pv.className = 'emo'; pv.style.background = hex(it.color) + '88'; const sp = document.createElement('span'); sp.textContent = it.icon; if (it.filter) sp.style.filter = it.filter; pv.appendChild(sp); return pv;
}
function openChoice(q, then) {
  if (state !== 'play') { setTimeout(() => openChoice(q, then), 1000); return; }
  const el = $('choice'); state = 'choice'; stickRelease(); el.innerHTML = '<div class="qq">🎁</div><div class="opts"></div>'; el.style.display = 'block';
  for (const id of q.choice) {
    const it = ITEM[id], c = document.createElement('div'); c.className = 'card cbig'; c.appendChild(itemPreview(it));
    c.addEventListener('pointerdown', e => {
      e.stopPropagation(); if (!save.owned.includes(id)) save.owned.push(id);
      el.style.display = 'none'; state = 'play'; equip(it); persist(); SFX.buy(); say(`Wybrałaś: ${it.name}! Pięknie!`); if (then) setTimeout(then, 2600);
    });
    el.querySelector('.opts').appendChild(c);
  }
  say(q.choiceAsk);
}
function fireworks() {
  for (let i = 0; i < 12; i++) setTimeout(() => { burst(new THREE.Vector3((Math.random() - 0.5) * 80, 14 + Math.random() * 10, -125 - Math.random() * 20), 70, RAINBOW, 16, 3); SFX.boing(); }, 1500 + i * 420);
}
function celebrateLevel() {
  persist(); hud(true); SFX.buy(); setTimeout(() => SFX.buy(), 350); burst(tmpV.copy(P.pos).setY(P.pos.y + 2.5), 200, RAINBOW, 14, 11);
  const fresh = npcs.filter(n => n.d.lvl === save.level);
  fresh.forEach(n => burst(tmpV.copy(n.pos).setY(2), 60, RAINBOW, 8, 7));
  const who = fresh.map(n => n.d.type ? '' : (FAM[n.d.id] || '')).filter(Boolean);
  if (save.level >= MAX_LVL) say(`Brawo${nm()}! Wszystkie zadania zrobione! Jesteś mistrzynią miasteczka!`);
  else say(`Brawo${nm()}! Poziom ${save.level}!` + (who.length ? ` Przyjechali do miasteczka: ${who.join(' i ')}!` : '') + ' W sklepiku są nowe rzeczy!');
  $('lvl').classList.remove('bump'); void $('lvl').offsetWidth; $('lvl').classList.add('bump');
  setTimeout(() => openGift('level'), 6000);
}
function renderQuestHud() {
  const el = $('quest');
  if (!AQ) { el.style.display = 'none'; return; }
  el.style.display = 'flex';
  const k = AQ.q.kind, n = k === 'count' ? AQ.q.need : k === 'collect' || k === 'race' ? AQ.items.length : 1;
  const got = k === 'race' ? AQ.next : k === 'collect' || k === 'count' ? Math.min(n, AQ.items.filter(i => i.got).length) : AQ.phase === 'return' ? 1 : 0;
  el.innerHTML = Array.from({ length: n }, (_, i) => `<span class="${i < got ? '' : 'off'}">${AQ.q.icon}</span>`).join('') + (AQ.phase === 'return' ? `<span>➡️</span><span>${npcById(AQ.q.giver).d.face}</span>` : '');
  el.classList.toggle('all', AQ.phase === 'return');
}
const npcBubble = n => {
  if (AQ && AQ.q.giver === n.d.id) return AQ.phase === 'return' ? AQ.q.icon + '❤️' : AQ.phase === 'seek' ? '🙈' : AQ.phase === 'chase' ? '😝' : AQ.q.icon + '❓';
  const q = availableFor(n.d.id); if (q) return q.icon + '❓';
  return n.d.bubble;
};
const npcAlways = n => (AQ && AQ.q.giver === n.d.id && AQ.phase !== 'seek') || !!availableFor(n.d.id);
if (qDone('kot')) kitten.position.set(KITTEN_HOME[0], 0.15, KITTEN_HOME[1]); else kitten.position.set(KITTEN_START[0], 0.15, KITTEN_START[1]);

const beam = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 40, 20, 1, true), new THREE.MeshBasicMaterial({ color: 0xfff08a, transparent: true, opacity: 0.35, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, fog: false, toneMapped: false }));
beam.position.y = 20; scene.add(beam);
const arrowGeo = new THREE.ShapeGeometry(new THREE.Shape([[0, -1.1], [0.75, -0.2], [0.3, -0.2], [0.3, 0.7], [-0.3, 0.7], [-0.3, -0.2], [-0.75, -0.2]].map(([x, y]) => new THREE.Vector2(x, y))));
arrowGeo.rotateX(-Math.PI / 2);
const arrow = new THREE.Mesh(arrowGeo, new THREE.MeshBasicMaterial({ color: 0xffd43b, transparent: true, opacity: 0.95, depthWrite: false, side: THREE.DoubleSide, toneMapped: false })); scene.add(arrow);
const ring = mesh(torus(1.8, 0.14), new THREE.MeshBasicMaterial({ color: 0xffd43b, toneMapped: false }), SHOP_POS.x, 0.22, SHOP_POS.z); ring.rotation.x = Math.PI / 2;
const ringIn = new THREE.Mesh(GEO('blob', () => new THREE.CircleGeometry(1, 20)), new THREE.MeshBasicMaterial({ color: 0xfff3bf, transparent: true, opacity: 0.5, depthWrite: false, toneMapped: false }));
ringIn.rotation.x = -Math.PI / 2; ringIn.position.set(SHOP_POS.x, 0.2, SHOP_POS.z); ringIn.scale.setScalar(1.7); scene.add(ringIn);
const gring = mesh(torus(2.4, 0.14), new THREE.MeshBasicMaterial({ color: 0x4dabf7, toneMapped: false }), GARAGE_POS.x, 0.22, GARAGE_POS.z); gring.rotation.x = Math.PI / 2;
const gringIn = new THREE.Mesh(GEO('blob', () => new THREE.CircleGeometry(1, 20)), new THREE.MeshBasicMaterial({ color: 0xd0ebff, transparent: true, opacity: 0.55, depthWrite: false, toneMapped: false }));
gringIn.rotation.x = -Math.PI / 2; gringIn.position.set(GARAGE_POS.x, 0.2, GARAGE_POS.z); gringIn.scale.setScalar(2.3); scene.add(gringIn);

function animFigure(n, moving, waving, t) {
  const u = n.g.userData, sw = moving ? Math.sin(t * 9) : 0;
  if (u.glb) { u.play(moving ? 'walk' : waving ? 'wave' : 'idle'); n.g.position.y = groundY(n.g.position.x, n.g.position.z); return; }
  if (u.legs) u.legs.forEach((l, i) => l.rotation.x = sw * 0.6 * (i % 2 ? -1 : 1) * (u.legs.length === 4 && i > 1 ? -1 : 1));
  if (u.arms) { u.arms[0].rotation.x = -sw * 0.5; u.arms[1].rotation.x = waving ? 0 : sw * 0.5; u.arms[1].rotation.z = waving ? 2.6 + Math.sin(t * 10) * 0.35 : 0; }
  if (u.tail) u.tail.rotation.z = Math.sin(t * (moving || waving ? 14 : 4)) * 0.5;
  if (u.ears) u.ears.forEach((e, i) => e.rotation.x = Math.sin(t * 6 + i) * 0.15);
  u.eyes.forEach(e => e.scale.y = (t % 3.4) < 0.13 ? 0.15 : 1);
  const hop = n.d && n.d.type === 'bunny' && moving ? Math.abs(Math.sin(t * 6)) * 0.45 : moving ? Math.abs(Math.sin(t * 9)) * 0.06 : 0;
  n.g.position.y = groundY(n.g.position.x, n.g.position.z) + hop;
}

// ================= STEROWANIE =================
const keys = {}, stick = { x: 0, y: 0, id: null, ox: 0, oy: 0 };
let state = 'start', shopLock = false, lastSave = 0, shopCat = 'dress', lastHint = -99, shopKind = 'shop', lastGarageHint = -99;
function pressJump() {
  if (P.lock === 'swing') { pumpSwing(); return; }
  if (P.lock === 'carousel') { endCarousel(); return; }   // z karuzeli można zeskoczyć guzikiem
  if (P.lock === 'wheel') return;
  if (P.lock === 'ride') { P.boostT = 0.8; SFX.zoom(); $('jump').classList.add('on'); setTimeout(() => $('jump').classList.remove('on'), 120); return; }
  if (P.lock) return;
  if (state === 'play' && martJump()) return;   // supermarket: kup / wózek
  if (P.mode === 'car' || P.mode === 'kart') honk(); else P.jumpBuf = 0.15;
  $('jump').classList.add('on'); setTimeout(() => $('jump').classList.remove('on'), 120);
}
// klakson: autko trąbi swoim, hulajnoga tym, co kupione w warsztacie; ludzie i zwierzaki przed nami odsuwają się z drogi
let lastHonkSay = -99;
function honk() {
  const car = P.mode === 'car' || P.mode === 'kart', it = !car && save.wear.sh ? ITEM[save.wear.sh] : null;
  if (!car && !it) return;
  if (car) SFX.horn(); else { SFX[it.snd](); if (it.kind === 'magic') burst(tmpV.copy(P.pos).setY(P.pos.y + 1.6), 25, [0xffd43b, 0xd0bfff, 0xffffff, 0xff8fc8], 5, 4); }
  const b = $('horn'); b.classList.add('on'); setTimeout(() => b.classList.remove('on'), 120);
  const hx = Math.sin(P.heading), hz = Math.cos(P.heading); let moved = null;
  for (const n of npcs) {
    if (!n.g.visible || n.dodge) continue;
    const dx = n.pos.x - P.pos.x, dz = n.pos.z - P.pos.z, d = Math.hypot(dx, dz);
    if (d > 13 || Math.abs(n.pos.y - P.pos.y) > 3) continue;
    if (d > 4 && (dx * hx + dz * hz) / d < 0.25) continue;   // tylko ci przed nami (albo tuż obok)
    if (AQ && AQ.q.giver === n.d.id && (AQ.phase === 'seek' || AQ.phase === 'chase')) continue;
    const side = Math.sign(dx * hz - dz * hx) || 1;
    let vx = hz * side * 0.85 + hx * 0.45, vz = -hx * side * 0.85 + hz * 0.45; const l = Math.hypot(vx, vz); vx /= l; vz /= l;
    n.dodge = { t: 0, x: vx, z: vz, hx: n.pos.x, hz: n.pos.z }; moved = n;
  }
  for (const p of PETS) if (p.state === 'follow' && p.hopY <= 0.001) { if (p.d.cart) p.spin = 1; else p.hopV = 6; }
  if (moved && T - lastHonkSay > 8) { lastHonkSay = T; setTimeout(() => say(moved.d.type ? pick(['Ojej! Już uciekam!', 'Hop, z drogi!']) : pick(['Ojej! Już schodzę z drogi!', 'Proszę, przejeżdżaj!', 'Ale głośna trąbka!', 'Uwaga, jedzie księżniczka!']), true), 250); }
}
addEventListener('keydown', e => { keys[e.code] = true; if (e.code === 'Space' && state === 'play') pressJump(); if (e.code === 'KeyH' && state === 'play') honk(); });
$('horn').addEventListener('pointerdown', e => { e.stopPropagation(); if (state === 'play') honk(); });
addEventListener('keyup', e => keys[e.code] = false);
const touchEl = $('touch'), stickEl = $('stick'), knob = $('knob');
touchEl.addEventListener('pointerdown', e => {
  if (state !== 'play') return;
  if (HAND === 'right' ? e.clientX > innerWidth * 0.45 : e.clientX < innerWidth * 0.55) {   // strona gałki: domyślnie prawa (prawa ręka), przyciski po lewej
    if (CTL === 'arrows') return;   // tryb strzałek: ta strona należy do strzałek
    if (stick.id === null) { stick.id = e.pointerId; stick.ox = e.clientX; stick.oy = e.clientY; stick.x = stick.y = 0; stick.ref = stick.want = null; stickEl.style.display = 'block'; stickEl.style.left = e.clientX + 'px'; stickEl.style.top = e.clientY + 'px'; knob.style.transform = ''; try { touchEl.setPointerCapture(e.pointerId); } catch {} }
  } else pressJump();
});
touchEl.addEventListener('pointermove', e => {
  if (e.pointerId !== stick.id) return;
  let dx = e.clientX - stick.ox, dy = e.clientY - stick.oy; const R = 70, d = Math.hypot(dx, dy);
  if (d > R) { stick.ox += dx * (1 - R / d); stick.oy += dy * (1 - R / d); dx *= R / d; dy *= R / d; stickEl.style.left = stick.ox + 'px'; stickEl.style.top = stick.oy + 'px'; }
  stick.x = dx / R; stick.y = dy / R;
  const p = clamp((Math.hypot(dx, dy) / R - 0.12) / 0.43, 0, 1);   // ile „gazu”: gałka rośnie i różowieje, przy pełnej prędkości obręcz świeci tęczą
  knob.style.transform = `translate(${dx}px,${dy}px) scale(${1 + p * 0.22})`; stickFast(p);
});
// strzałki (opcja w menu rodzica): jeden palec, można przesuwać między strzałkami, ukosy działają (▲+▶)
let CTL = 'stick', HAND = 'right'; try { CTL = localStorage.getItem('miasteczko-ctl') || 'stick'; HAND = localStorage.getItem('miasteczko-hand') || 'right'; } catch {}
function setHand(h) { HAND = h === 'left' ? 'left' : 'right'; try { localStorage.setItem('miasteczko-hand', HAND); } catch {} document.body.classList.toggle('lefty', HAND === 'left'); stickRelease(); padOff(); $('handR').classList.toggle('on', HAND === 'right'); $('handL').classList.toggle('on', HAND === 'left'); }
// Płynnie: palec na ▲ trochę w prawo = jazda lekko w prawo (im dalej w bok, tym mocniejszy skręt); ◀ ▶ = obrót; ▼ = zawrotka.
const pad = { u: false, d: false, l: false, r: false, id: null, tx: 0, fwd: false, back: false }, dpadEl = $('dpad');
function padSet(e) {
  const b = dpadEl.getBoundingClientRect(), dx = clamp((e.clientX - b.left) / b.width * 2 - 1, -1, 1), dy = clamp((e.clientY - b.top) / b.height * 2 - 1, -1, 1), far = Math.hypot(dx, dy) > 0.14;
  pad.back = far && dy > 0.32 && Math.abs(dx) < 0.45;
  pad.fwd = far && !pad.back && dy < -0.12;
  pad.tx = !far || pad.back ? 0 : pad.fwd ? (Math.abs(dx) < 0.07 ? 0 : clamp((dx - Math.sign(dx) * 0.07) / 0.6, -1, 1)) : Math.abs(dx) > 0.2 ? Math.sign(dx) : 0;
  pad.u = pad.fwd; pad.d = pad.back; pad.l = pad.tx < -0.1; pad.r = pad.tx > 0.1;
  for (const k of ['u', 'd', 'l', 'r']) { const a = dpadEl.querySelector('.' + k); a.classList.toggle('on', pad[k]); a.style.opacity = (k === 'l' || k === 'r') && pad[k] ? 0.55 + 0.45 * Math.abs(pad.tx) : ''; }
  padDot.style.display = 'block'; padDot.style.left = (dx + 1) * 50 + '%'; padDot.style.top = (dy + 1) * 50 + '%';
}
const padDot = document.createElement('div'); padDot.className = 'dot'; dpadEl.appendChild(padDot);
function padOff() { pad.u = pad.d = pad.l = pad.r = pad.fwd = pad.back = false; pad.tx = 0; pad.id = null; dpadEl.querySelectorAll('.ar').forEach(a => { a.classList.remove('on'); a.style.opacity = ''; }); padDot.style.display = 'none'; }
dpadEl.addEventListener('pointerdown', e => { e.stopPropagation(); if (state !== 'play' || pad.id !== null) return; pad.id = e.pointerId; try { dpadEl.setPointerCapture(e.pointerId); } catch {} padSet(e); initAudio(); });
dpadEl.addEventListener('pointermove', e => { if (e.pointerId === pad.id) padSet(e); });
for (const ev of ['pointerup', 'pointercancel', 'lostpointercapture']) dpadEl.addEventListener(ev, e => { if (e.pointerId === pad.id) padOff(); });
function setCtl(c) {
  CTL = c === 'arrows' ? 'arrows' : 'stick'; try { localStorage.setItem('miasteczko-ctl', CTL); } catch {}
  document.body.classList.toggle('ctl-arrows', CTL === 'arrows'); stickRelease(); padOff();
  $('ctlStick').classList.toggle('on', CTL === 'stick'); $('ctlArrows').classList.toggle('on', CTL === 'arrows');
}
let stickP = -1;
function stickFast(p) {
  const q = Math.round(p * 10) / 10; if (q === stickP) return; stickP = q;
  knob.style.background = `rgb(255,${Math.round(255 - 112 * q)},${Math.round(255 - 55 * q)})`; stickEl.classList.toggle('fast', q >= 1);
}
const stickRelease = e => { if (e && e.pointerId !== stick.id) return; stick.id = null; stick.x = stick.y = 0; stick.ref = stick.want = null; stickEl.style.display = 'none'; stickFast(0); };
touchEl.addEventListener('pointerup', stickRelease); touchEl.addEventListener('pointercancel', stickRelease);
addEventListener('contextmenu', e => e.preventDefault());
$('music').addEventListener('pointerdown', () => { musicOn = !musicOn; $('music').classList.toggle('off', !musicOn); });
$('close').addEventListener('pointerdown', () => closeShop());
$('play').addEventListener('pointerdown', () => {
  initAudio(); $('start').remove(); state = 'play'; engineSet(P.mode === 'car');
  if (!NativeTTS && matchMedia('(pointer: coarse)').matches) document.documentElement.requestFullscreen?.().then(() => screen.orientation?.lock?.('landscape')).catch(() => {});
  setTimeout(() => say(`Cześć${nm()}! Jedziemy na wycieczkę! Zbieraj monetki i diamenciki!`), 300);
  if (save.giftDay !== todayKey() || Q.has('gift')) setTimeout(() => openGift('day'), 4200);
});
if (Q.has('fps')) $('fps').style.display = 'block';

// ================= MENU RODZICA I AKTUALIZACJE =================
let SHELL_APK = 0;   // wersja „skorupki” aplikacji (z wbudowanego version.json)
fetch('./version.json', { cache: 'no-store' }).then(r => r.json()).then(v => { SHELL_APK = v.apk || 0; }).catch(() => {});
$('verLbl').textContent = VERSION;
function openMenu() { if (state !== 'play') return; state = 'menu'; stickRelease(); $('menu').style.display = 'flex'; $('nameIn').value = CONFIG.childName; $('vocIn').value = CONFIG.childVoc; $('updMsg').textContent = ''; $('nameMsg').textContent = ''; }
function closeMenu() { $('menu').style.display = 'none'; state = 'play'; document.activeElement?.blur?.(); }
$('menuBtn').addEventListener('pointerdown', e => { e.stopPropagation(); openMenu(); });
$('menuClose').addEventListener('click', closeMenu);
$('menuX').addEventListener('click', closeMenu);
$('nameSave').addEventListener('click', () => {
  const name = $('nameIn').value.trim(), voc = $('vocIn').value.trim() || name;
  CONFIG.childName = name; CONFIG.childVoc = voc;
  try { const cur = JSON.parse(localStorage.getItem('miasteczko-name') || 'null') || {}; localStorage.setItem('miasteczko-name', JSON.stringify({ ...cur, name, voc })); } catch {}
  $('nameMsg').textContent = name ? `Zapisane ✅ Postacie będą mówić „Cześć, ${voc}!”` : 'Imię usunięte.';
  if (name) say(`Cześć, ${voc}!`);
});
async function checkUpdate(manual) {
  const msg = $('updMsg');
  try {
    if (manual) msg.textContent = 'Sprawdzam…';
    const v = await (await fetch(UPDATE_URL + 'version.json?t=' + Date.now(), { cache: 'no-store' })).json();
    if (cmpVer(v.version, VERSION) <= 0) { $('menuBtn').classList.remove('new'); if (manual) msg.textContent = `Masz najnowszą wersję (${VERSION}) ✅`; return; }
    $('menuBtn').classList.add('new');
    if (!manual) return;
    if (NativeTTS && (v.apk || 0) > SHELL_APK) { msg.innerHTML = `Jest nowa wersja aplikacji ${v.version}. <a href="${UPDATE_URL}m.apk">Pobierz i zainstaluj</a>`; return; }
    msg.textContent = `Pobieram wersję ${v.version}…`;
    const code = await (await fetch(UPDATE_URL + 'game.js?v=' + v.version, { cache: 'no-store' })).text();
    if (!code.includes('export const VERSION')) throw new Error('zły plik');
    localStorage.setItem('miasteczko-update', JSON.stringify({ version: v.version, code }));
    msg.textContent = 'Gotowe! Uruchamiam nową wersję… 🎉'; setTimeout(() => location.reload(), 900);
  } catch (e) { if (manual) msg.textContent = 'Nie udało się sprawdzić (brak internetu?) 🙁'; }
}
$('updBtn').addEventListener('click', () => checkUpdate(true));
// wybór głosu: lista polskich głosów z tabletu (Android) albo przeglądarki
async function fillVoices() {
  const sel = $('voiceSel'); let list = [];
  try {
    if (NativeTTS) { const r = await NativeTTS.getSupportedVoices(); list = (r.voices || []).map((v, i) => ({ key: String(i), name: v.name || '', uri: v.voiceURI || '', net: v.localService === false, lang: v.lang || '' })); }
    else list = speechSynthesis.getVoices().map(v => ({ key: v.name, name: v.name, uri: v.voiceURI || '', net: !v.localService, lang: v.lang }));
  } catch {}
  list = list.filter(v => /^pl/i.test(v.lang));
  // systemowe nazwy często są takie same („polski”), więc numerujemy i dokładamy rozróżniający fragment (np. „oda” z pl-pl-x-oda-local)
  const tag = v => { const m = /-x-([a-z0-9]+)/i.exec(v.uri || v.name) || /-x-([a-z0-9]+)/i.exec(v.name); return m ? m[1] : (v.name !== v.uri && v.uri ? v.uri.split(/[#/]/).pop() : ''); };
  sel.innerHTML = '<option value="">Domyślny</option>' + list.map((v, i) => `<option value="${v.key.replace(/"/g, '')}">${`Głos ${i + 1}${tag(v) ? ' – ' + tag(v) : ''}${v.net ? ' (lepszy, z internetem)' : ''}`.replace(/</g, '')}</option>`).join('');
  sel.value = NativeTTS ? (VOICE.idx != null ? String(VOICE.idx) : '') : (VOICE.name || '');
  if (!list.length) $('voiceMsg').textContent = 'Nie widzę polskich głosów. W tablecie: Ustawienia → Zarządzanie ogólne → Zamiana tekstu na mowę → Usługi mowy Google → pobierz język polski.';
}
const saveVoice = () => { try { localStorage.setItem('miasteczko-voice', JSON.stringify(VOICE)); } catch {} pickVoice(); say(`Cześć${nm()}! Tak teraz mówię. Podoba ci się?`); };
$('voiceSel').addEventListener('change', e => { const v = e.target.value; if (NativeTTS) VOICE.idx = v === '' ? null : +v; else VOICE.name = v || null; saveVoice(); });
$('voiceLow').addEventListener('click', () => { VOICE.pitch = 1.0; VOICE.rate = 0.95; saveVoice(); });
$('voiceHigh').addEventListener('click', () => { VOICE.pitch = 1.2; VOICE.rate = 1.0; saveVoice(); });
$('menuBtn').addEventListener('pointerdown', () => fillVoices());
$('ctlStick').addEventListener('click', () => { setCtl('stick'); $('ctlMsg').textContent = 'Gałka: palec w stronę, w którą ma iść. Pełna prędkość już przy małym wychyleniu.'; });
$('ctlArrows').addEventListener('click', () => { setCtl('arrows'); $('ctlMsg').textContent = 'Strzałki w lewym dolnym rogu: ▲ jedź, ◀ ▶ skręcaj, ▼ zawróć.'; });
setCtl(CTL);
$('handR').addEventListener('click', () => { setHand('right'); $('ctlMsg').textContent = 'Gałka i strzałki po prawej, skok i tryby jazdy po lewej.'; });
$('handL').addEventListener('click', () => { setHand('left'); $('ctlMsg').textContent = 'Gałka i strzałki po lewej, skok i tryby jazdy po prawej.'; });
setHand(HAND);
// ---------- przeniesienie na inne urządzenie: jeden kod = postępy + rodzina + sterowanie + głos (skompresowany) ----------
const XFER_KEYS = [SAVE_KEY, 'miasteczko-name', 'miasteczko-ctl', 'miasteczko-hand', 'miasteczko-voice'];
const b64uEnc = u8 => { let t = ''; for (let i = 0; i < u8.length; i += 0x8000) t += String.fromCharCode.apply(null, u8.subarray(i, i + 0x8000)); return btoa(t).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); };
const b64uDec = t => Uint8Array.from(atob(t.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
const zipBytes = async (u8, pack) => new Uint8Array(await new Response(new Blob([u8]).stream().pipeThrough(new (pack ? CompressionStream : DecompressionStream)('deflate-raw'))).arrayBuffer());
async function xferMake() {
  persist(); const o = { v: 1, t: Date.now() }; for (const k of XFER_KEYS) { try { const v = localStorage.getItem(k); if (v != null) o[k] = v; } catch {} }
  const raw = new TextEncoder().encode(JSON.stringify(o));
  if (typeof CompressionStream === 'function') { try { return 'P1.' + b64uEnc(await zipBytes(raw, true)); } catch {} }
  return 'P0.' + b64uEnc(raw);
}
async function xferRead(code) {
  const [h, d] = code.replace(/\s+/g, '').split('.'); if (!d || (h !== 'P0' && h !== 'P1')) throw new Error('kod');
  let u8 = b64uDec(d); if (h === 'P1') u8 = await zipBytes(u8, false);
  const o = JSON.parse(new TextDecoder().decode(u8)); if (!o || o.v !== 1 || !o[SAVE_KEY]) throw new Error('kod'); JSON.parse(o[SAVE_KEY]); return o;
}
async function xferLoad(code, msg) {
  let o; try { o = await xferRead(code); } catch { msg.textContent = 'Ten kod postępów nie działa 🙁 Sprawdź, czy skopiowany jest w całości.'; return; }
  const s2 = JSON.parse(o[SAVE_KEY]), when = new Date(o.t || Date.now()).toLocaleString('pl-PL', { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' });
  if (!confirm(`Wczytać postępy z innego urządzenia (zapisane ${when})?\n\nPoziom ${s2.level || 1}, monety ${s2.coins || 0}, diamenciki ${s2.gems || 0}, rzeczy ${(s2.owned || []).length}.\nTo, co jest teraz na tym urządzeniu, zostanie zastąpione.`)) return;
  noSave = true; try { for (const k of XFER_KEYS) if (o[k] != null) localStorage.setItem(k, o[k]); } catch { noSave = false; msg.textContent = 'Nie udało się zapisać 🙁'; return; }
  msg.textContent = 'Wczytane ✅ Uruchamiam grę ponownie…'; setTimeout(() => location.reload(), 700);
}
$('xferMake').addEventListener('click', async () => {
  const out = $('xferOut'), msg = $('xferMsg'); msg.textContent = '';
  let code; try { code = await xferMake(); } catch { msg.textContent = 'Nie udało się przygotować kodu 🙁'; return; }
  out.hidden = false; out.value = code; out.focus(); out.select();
  let ok = false; try { await navigator.clipboard.writeText(code); ok = true; } catch {}
  msg.textContent = (ok ? 'Skopiowane ✅ ' : 'Zaznacz i skopiuj kod z pola powyżej. ') + 'Na drugim urządzeniu: ⚙️ → Gra → wklej kod → „Wczytaj postępy”. Kod jest prywatny (są w nim imiona i klucz do modeli).';
});
$('xferLoad').addEventListener('click', () => { const c = $('xferIn').value.trim(); if (c) xferLoad(c, $('xferMsg2')); });
$('famBtn').addEventListener('click', () => {
  const code = $('famIn').value.trim(); if (!code) return;
  if (/^P[01]\./.test(code)) { xferLoad(code, $('famMsg')); return; }   // kod postępów wklejony w pole kodu rodziny też zadziała
  try {
    const j = JSON.parse(decodeURIComponent(escape(atob(code.replace(/-/g, '+').replace(/_/g, '/')))));
    const cur = JSON.parse(localStorage.getItem('miasteczko-name') || 'null') || {};
    localStorage.setItem('miasteczko-name', JSON.stringify({ name: j.name ?? cur.name, voc: j.voc ?? cur.voc, key: j.key ?? cur.key, fam: { ...(cur.fam || {}), ...(j.fam || {}) }, brands: { ...(cur.brands || {}), ...(j.brands || {}) }, title: j.title ?? cur.title }));
    $('famMsg').textContent = 'Wczytane ✅ Uruchamiam grę ponownie…'; setTimeout(() => location.reload(), 900);
  } catch { $('famMsg').textContent = 'Ten kod nie działa 🙁 Sprawdź, czy skopiowany jest w całości.'; }
});
$('resetBtn').addEventListener('click', () => {
  if (!confirm('Na pewno zacząć grę od nowa?\n\nZnikną monety, diamenciki, kupione rzeczy, misje i poziomy. Imiona zostaną.')) return;
  try { localStorage.removeItem(SAVE_KEY); } catch {}
  location.reload();
});
$('ttsBtn').addEventListener('click', async () => {
  const m = $('ttsMsg'); say(`Cześć${nm()}! Tak brzmi mój głos.`);
  if (!NativeTTS) { m.textContent = 'W przeglądarce głos zależy od przeglądarki i systemu.'; return; }
  try { ttsPL = !!(await NativeTTS.isLanguageSupported({ lang: 'pl-PL' })).supported; } catch (e) { ttsErr = String(e && e.message || e); }
  if (ttsPL) m.textContent = 'Polski głos jest w tablecie ✅ Jeśli nic nie słychać, podgłośnij tablet (przyciskiem głośności).';
  else {
    m.innerHTML = 'Tablet nie ma polskiego głosu ❗ Ustawienia → Zarządzanie ogólne → Zamiana tekstu na mowę → wybierz „Usługi mowy Google” i pobierz język polski. ';
    const a = document.createElement('a'); a.href = '#'; a.textContent = 'Otwórz instalację głosu'; a.onclick = e => { e.preventDefault(); NativeTTS.openInstall().catch(() => {}); }; m.appendChild(a);
  }
  if (ttsErr) { const sm = document.createElement('div'); sm.style.cssText = 'font-size:13px;color:#868e96'; sm.textContent = 'Komunikat: ' + ttsErr; m.appendChild(sm); }
});
setTimeout(() => checkUpdate(false), 4000);

// ================= SKLEPIK =================
const SIL = {
  dshort: 'M38 8h24l3 22 22 52H13l22-52z', dlong: 'M38 4h24l3 20 24 72H11l24-72z',
  tshort: 'M32 14l13-5c2 6 8 6 10 0l13 5 18 15-10 12-8-6v50H32V35l-8 6-10-12z', tlong: 'M32 14l13-5c2 6 8 6 10 0l13 5 14 46-10 3-4-24v46H32V39l-4 24-10-3z',
  blong: 'M27 8h46l4 86H56L50 38l-6 56H23z', bshort: 'M25 20h50l5 44H56l-6-18-6 18H20z', bskirt: 'M32 24h36l16 46H16z',
};
const silURL = k => `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 100'><path d='${SIL[k]}'/></svg>`)}")`;
const lvlOK = it => (it.lvl || 1) <= save.level;
const canAfford = it => lvlOK(it) && (it.gem ? save.gems >= it.price : save.coins >= it.price);
const usable = i => !CAR_DEP.includes(i.slot) || !!save.wear.car;   // lakier, koła i szyby mają sens dopiero z autkiem
const affordableAny = () => ITEMS.some(i => !i.special && !save.owned.includes(i.id) && usable(i) && canAfford(i));
const affordableIn = slot => ITEMS.some(i => i.slot === slot && !i.special && !save.owned.includes(i.id) && usable(i) && canAfford(i));
const inShop = (i, kind) => kind === 'garage' || (i.shop || 'a') === (kind === 'boutique' ? 'b' : 'a') || (kind === 'shop' && i.special);   // Sklepik: rzeczy 'a', Butik: 'b'
const shopCats = kind => (kind === 'garage' ? GARAGE_CATS : kind === 'boutique' ? CATS.filter(([s]) => s !== 'pack') : CATS).filter(([s]) => catVisible(s) && ITEMS.some(i => i.slot === s && inShop(i, kind)));
const affordIn = (slot, kind) => ITEMS.some(i => i.slot === slot && inShop(i, kind) && !i.special && !save.owned.includes(i.id) && usable(i) && canAfford(i));
const affShop = () => CATS.some(([s]) => affordIn(s, 'shop')), affBout = () => CATS.some(([s]) => affordIn(s, 'boutique')), affGarage = () => GARAGE_SLOTS.some(s => affordableIn(s));
// sakiewka: 50 monet na poziomie 1, +20 na każdy kolejny poziom, plecak na monetki dokłada miejsca
const coinCap = () => 50 + (save.level - 1) * 20 + Math.max(0, ...save.owned.map(id => ITEM[id]).filter(i => i && i.slot === 'pack').map(i => i.bonus));
if (!save.fix084) { save.fix084 = 1; if (save.owned.some(id => ITEM[id] && ITEM[id].price > 0 && !ITEM[id].special)) save.coins = Math.max(save.coins, coinCap()); persist(); }
const plural = (n, one, few, many) => n === 1 ? one : (n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 12 || n % 100 > 14)) ? few : many;
function hudFlash(id) { const e = $(id); if (!e) return; e.classList.remove('got'); void e.offsetWidth; e.classList.add('got'); clearTimeout(e._gt); e._gt = setTimeout(() => e.classList.remove('got'), 1500); }
function hud(bump) {
  const cap = coinCap();
  $('coinN').innerHTML = `${save.coins}<small>/${cap}</small>`; $('coins').classList.toggle('full', save.coins >= cap);
  const full = save.coins >= cap;
  try { if (coinsIM.userData.full !== full) { coinsIM.userData.full = full; for (const m of coinsIM.material) { m.transparent = full; m.opacity = full ? 0.1 : 1; m.depthWrite = !full; m.needsUpdate = true; } } } catch {}
  $('gemN').textContent = save.gems; $('lvlN').textContent = save.level;
  if (bump) for (const id of ['coins', 'gems']) { const c = $(id); c.classList.remove('bump'); void c.offsetWidth; c.classList.add('bump'); }
}
let lastFullHint = -99;
function fullHint() {
  if (T - lastFullHint < 240) return; lastFullHint = T;   // rzadko: najwyżej co 4 minuty
  say(save.level >= 3 ? 'Sakiewka jest pełna! Kup coś w sklepiku albo większy plecak na monetki!' : 'Sakiewka jest pełna! Kup coś w sklepiku albo w warsztacie!', true);
}
function checkAffordable(force) {
  if (state === 'play' && affordableAny() && (force || T - lastHint > 300)) { lastHint = T; const where = affShop() ? 'w sklepiku' : 'w warsztacie'; setTimeout(() => say(`Hura! Możesz kupić coś nowego ${where}!`, true), 600); }
}
const catVisible = slot => ITEMS.some(i => i.slot === slot && lvlOK(i)) && usable({ slot });
function glassIcon(it) {
  if (it._img) return it._img;
  const c = document.createElement('canvas'); c.width = 120; c.height = 80; const x = c.getContext('2d');
  x.fillStyle = '#dee2e6'; x.beginPath(); x.moveTo(6, 58); x.lineTo(8, 40); x.quadraticCurveTo(10, 34, 18, 33); x.lineTo(34, 31); x.lineTo(46, 14); x.quadraticCurveTo(48, 12, 53, 12); x.lineTo(80, 12); x.quadraticCurveTo(84, 12, 86, 15);
  x.lineTo(98, 31); x.lineTo(110, 34); x.quadraticCurveTo(116, 36, 116, 42); x.lineTo(116, 58); x.closePath(); x.fill(); x.strokeStyle = 'rgba(0,0,0,.3)'; x.lineWidth = 2; x.stroke();
  x.fillStyle = it.pattern ? x.createPattern(patCanvas(it), 'repeat') : hex(it.color); x.beginPath(); x.moveTo(49, 15); x.lineTo(81, 15); x.lineTo(94, 31); x.lineTo(38, 31); x.closePath(); x.fill(); x.stroke();
  for (const wx of [30, 92]) { x.fillStyle = '#2b2b2b'; x.beginPath(); x.arc(wx, 60, 12, 0, 7); x.fill(); x.fillStyle = '#ddd'; x.beginPath(); x.arc(wx, 60, 5, 0, 7); x.fill(); }
  return it._img = c.toDataURL();
}
function renderShop() {
  const cats = shopCats(shopKind);
  if (!cats.some(([s]) => s === shopCat)) shopCat = cats[0][0];
  const tabs = $('tabs'); tabs.innerHTML = '';
  for (const [slot, icon, word, badge] of cats) {
    const t = document.createElement('div'); t.className = 'tab' + (slot === shopCat ? ' on' : '') + (affordIn(slot, shopKind) ? ' can' : ''); t.innerHTML = icon + (badge ? `<i class="badge">${badge}</i>` : '');
    t.addEventListener('click', () => { if (shopCat !== slot) { shopCat = slot; SFX.pop(); say(word + '!'); renderShop(); $('cards').scrollLeft = 0; } });
    tabs.appendChild(t);
  }
  const cards = $('cards'); cards.innerHTML = '';
  for (const it of ITEMS.filter(i => i.slot === shopCat && inShop(i, shopKind) && (!i.need3d || charProtos[i.model]) && (!i.special || save.owned.includes(i.id))).sort((a, b) => (b.id === 'x0') - (a.id === 'x0') || (!!b.model) - (!!a.model))) {   // model 3D dziecka na początku, potem sukienki księżniczki
    const owned = save.owned.includes(it.id), lock = !lvlOK(it), el = document.createElement('div');
    el.className = 'card' + (isWorn(it) ? ' on' : '') + (!owned && !canAfford(it) ? ' locked' : '') + (!owned && isWorn(it) ? ' try' : '');
    const pv = document.createElement('div');
    const ico = { paint: paintIcon, wheel: wheelIcon, glass: glassIcon, sc: scIcon, sw: swIcon, sf: flagIcon }[it.slot];
    if (ico) { const im = document.createElement('img'); im.className = 'pimg'; im.src = ico(it); el.appendChild(im); }
    else if (it.sil) {
      const w = document.createElement('div'); w.className = 'silw'; pv.className = 'sil';
      pv.style.backgroundImage = `url(${patURL(it)})`; if (it.pattern === 'rainbow') pv.style.backgroundSize = '100% 100%';
      const m = silURL(it.sil) + ' center/contain no-repeat'; pv.style.setProperty('-webkit-mask', m); pv.style.setProperty('mask', m);
      w.appendChild(pv); el.appendChild(w);
    } else {
      pv.className = 'emo'; pv.style.background = hex(it.color) + '66';
      const sp = document.createElement('span'); sp.textContent = it.icon; if (it.filter) sp.style.filter = it.filter; pv.appendChild(sp); el.appendChild(pv);
    }
    const have = it.gem ? save.gems : save.coins;
    el.insertAdjacentHTML('beforeend', owned ? '<div class="ok">✓</div>' : lock ? `<div class="price lv">🔒⭐${it.lvl}</div>`
      : `<div class="price${it.gem ? ' g' : ''}">${it.gem ? '💎' : '<span class="coin"></span>'}${it.price}</div><div class="bar"><i style="width:${Math.min(100, have / it.price * 100)}%"></i></div>`);
    if (it.slot === 'pack') el.insertAdjacentHTML('beforeend', `<div class="bonus">+${it.bonus}</div>`);
    el.addEventListener('click', () => tapItem(it, el));
    cards.appendChild(el);
  }
}
function needMore(el) { el.classList.remove('shake'); void el.offsetWidth; el.classList.add('shake'); SFX.nope(); const c = $('coins'); c.classList.remove('need'); void c.offsetWidth; c.classList.add('need'); }
let tryOn = null;   // przymierzanie: { id, wear: kopia ubrań sprzed przymierzania, mode }
const owns = id => !id || id === 'x0' || save.owned.includes(id);
function tryItem(it) {
  if (!tryOn) tryOn = { wear: { ...save.wear }, mode: P.mode };
  tryOn.id = it.id;
  const w = save.wear, sl = it.slot;
  if (w[sl] === it.id) return;   // już przymierzone – nie zdejmujemy
  equip(it);
  if (sl === 'sh') setTimeout(() => SFX[it.snd](), 250);
}
function endTry(keep) {   // zdejmuje niekupione rzeczy; keep = id właśnie kupionej rzeczy
  if (!tryOn) return; const b = tryOn.wear, w = save.wear; let car = false;
  for (const k in w) if (w[k] && w[k] !== keep && !owns(w[k])) {
    w[k] = owns(b[k]) ? b[k] : WEAR_DEF[k] || null;
    if ((k === 'top' || k === 'bottom') && !w.dress && owns(b.dress)) w.dress = b.dress;
    if (k === 'car' || k === 'paint' || k === 'wheel' || k === 'glass') car = true;
  }
  const m = tryOn.mode; tryOn = null;
  if (P.mode === 'car' && !w.car) P.mode = save.mode = m === 'car' ? 'scooter' : m;
  rebuildKid(); if (car) rebuildCar(); rebuildScooter(); renderModes(); updateHornBtn(); hud(); persist();
}
function tapItem(it, el) {
  if (!save.owned.includes(it.id) && !(tryOn && tryOn.id === it.id)) {   // pierwsze dotknięcie: przymierzamy
    tryItem(it); SFX.pop(); burst(tmpV.copy(P.pos).setY(P.pos.y + 2), 20, RAINBOW, 5, 5);
    const miss = it.price - (it.gem ? save.gems : save.coins);
    say(!lvlOK(it) ? `${it.name}! Ładnie? Kupisz to na poziomie ${it.lvl}!`
      : canAfford(it) ? `${it.name}! Podoba ci się? Dotknij jeszcze raz, żeby kupić!`
      : `${it.name}! Ładnie! Brakuje ci jeszcze ${miss} ${it.gem ? plural(miss, 'diamencika', 'diamencików', 'diamencików') : plural(miss, 'monetki', 'monetek', 'monetek')}.`, true);
    const sl = $('cards').scrollLeft; renderShop(); $('cards').scrollLeft = sl; return;
  }
  if (save.owned.includes(it.id)) { const was = isWorn(it); equip(it); SFX.pop(); if (!was) say(it.name + '!'); if (it.slot === 'sh' && isWorn(it)) setTimeout(() => SFX[it.snd](), 250); }
  else if (!lvlOK(it)) { needMore(el); say(`To będzie można kupić na poziomie ${it.lvl}! Wykonuj zadania!`); return; }
  else if (canAfford(it)) {
    if (it.gem) save.gems -= it.price; else save.coins -= it.price;
    save.owned.push(it.id); if (!isWorn(it)) equip(it); if (tryOn) endTry(it.id); SFX.buy(); burst(tmpV.copy(P.pos).setY(P.pos.y + 2.5), 90, RAINBOW, 9, 8);
    say('Brawo! ' + it.name + '!' + (it.slot === 'car' ? ' Wyjedź z warsztatu i jedź!' : it.slot === 'pack' ? ' Zmieści się więcej monetek!' : it.slot === 'sh' ? ' Naciśnij różowy guzik, żeby zatrąbić!' : '')); hud(true);
    if (it.slot === 'sh') setTimeout(() => SFX[it.snd](), 700);
  }
  else {
    needMore(el); const miss = it.price - (it.gem ? save.gems : save.coins);
    say(it.gem ? `Masz za mało diamencików! Potrzebujesz jeszcze ${miss} ${plural(miss, 'diamencik', 'diamenciki', 'diamencików')}.`
      : `Masz za mało monetek! Potrzebujesz jeszcze ${miss} ${plural(miss, 'monetkę', 'monetki', 'monetek')}.`);
    return;
  }
  persist(); const sl = $('cards').scrollLeft; renderShop(); $('cards').scrollLeft = sl;
}
function openShop(kind = 'shop') {
  if (tryOn) endTry();
  state = 'shop'; shopKind = kind; P.vx = P.vz = 0; P.spd = 0; stickRelease(); document.body.classList.add('inshop'); engineSet(false);
  const cats = shopCats(kind);
  if (kind === 'garage' && !GARAGE_SLOTS.includes(shopCat)) shopCat = P.mode === 'car' && save.wear.car ? 'paint' : 'sc';
  if (!cats.some(([s]) => s === shopCat)) shopCat = cats[0][0];
  const can = cats.find(([s]) => affordIn(s, kind)); if (can && !affordIn(shopCat, kind)) shopCat = can[0];
  $('shop').classList.toggle('boutique', kind === 'boutique');
  $('close').querySelector('.badge').textContent = kind === 'garage' && save.wear.car && P.mode === 'car' ? '🚗' : MODES[P.mode].icon;
  $('shop').style.display = 'block'; $('close').style.display = 'flex'; renderShop(); SFX.pop();
  say(kind === 'boutique' ? 'Butik! Tu są zupełnie inne ubrania i ozdoby!' : kind === 'garage' ? (save.wear.car ? 'Warsztat! Tu zmienisz hulajnogę i autko!' : 'Warsztat! Tu zmienisz kolor hulajnogi, kółka, chorągiewkę i trąbkę! Kupisz też autko!') : 'Sklepik! Wybierz, co chcesz!');
  setTimeout(() => { if (state === 'shop') say('Kiedy skończysz, naciśnij zieloną strzałkę!', true); }, 5500);
}
function closeShop() { endTry(); state = 'play'; shopLock = shopKind; document.body.classList.remove('inshop'); $('shop').style.display = 'none'; $('close').style.display = 'none'; SFX.pop(); setMode(P.mode, true); }


// ================= PLAC ZABAW: winda, huśtawki, chwiejny mostek, wejścia na zjeżdżalnie =================
let pgSaid = false, topSaid = false, carHintT = -99;
function rideHit(all) {
  for (const r of rides) for (const sm of r.samples) {
    if (!all && sm.d > 5) break;
    if (Math.hypot(P.pos.x - sm.p.x, P.pos.z - sm.p.z) < (all ? 1.0 : 1.2) && Math.abs(P.pos.y - sm.p.y) < (all ? 1.3 : 1.0)) return [r, sm.u];
  }
  return null;
}
function carHint(t) { if (t - carHintT > 15) { carHintT = t; say('Wysiądź z autka, żeby się pobawić!', true); } }
function carOut() { setMode('walk', true); P.spd = 0; SFX.pop(); say('Wysiadamy z autka! Dalej pieszo!', true); }   // winda, zjeżdżalnia, drabinka, huśtawka: autko zostaje, idziemy pieszo
function updatePG(dt, t) {
  rideCool -= dt;
  towerIcon.position.y = TOP + 9 + Math.sin(t * 2) * 0.5; towerFlag.rotation.y = Math.sin(t * 2.2) * 0.25;
  // winda: stań na podłodze kabiny i chwilę poczekaj – jedzie na drugi koniec; z dołu można ją przywołać
  const onLift = P.pos.x > elev.x0 + 0.1 && P.pos.x < elev.x1 - 0.1 && P.pos.z > elev.z0 + 0.1 && P.pos.z < elev.z1 - 0.1 && Math.abs(P.pos.y - elev.y) < 0.35;
  if (elev.moving) {
    const sp = elev.fast ? 10 : 5, dy = elev.target - elev.y;
    elev.y += Math.sign(dy) * Math.min(Math.abs(dy), sp * dt);
    if (P.lock === 'lift') { P.pos.x = damp(P.pos.x, 16, 3, dt); P.pos.z = damp(P.pos.z, 89.5, 3, dt); }
    if (Math.abs(elev.target - elev.y) < 1e-3) {
      elev.moving = false; elev.fast = false;
      if (P.lock === 'lift') { P.lock = null; elev.needLeave = true; SFX.ding(); if (elev.y > 1) say(topSaid ? 'Jesteśmy na górze!' : 'Ale wysoko! Widać całe miasteczko! Wskocz na zjeżdżalnię!', true); topSaid = true; }
    }
  } else if (state === 'play' && !P.lock) {
    if (!onLift) { elev.onT = 0; elev.needLeave = false; }
    else if (!elev.needLeave && P.grounded) {
      if (P.mode === 'car') carOut();
      else if ((elev.onT += dt) > 0.6) { elev.moving = true; elev.target = elev.y < 1 ? TOP : 0.25; P.lock = 'lift'; P.spd = 0; SFX.ding(); say(elev.target > 1 ? 'Jedziemy windą do góry! Dwanaście pięter!' : 'Zjeżdżamy windą na dół!', true); }
    }
    if (elev.y > 1 && P.pos.y < 1.5 && P.pos.x > elev.x0 && P.pos.x < elev.x1 && P.pos.z > elev.z0 - 1.5 && P.pos.z < elev.z1) { elev.moving = true; elev.fast = true; elev.target = 0.25; say('Winda już jedzie!', true); }
  }
  elev.plat.top = elev.y; elev.g.position.y = elev.y; elev.gates.forEach(g => g.off = elev.y > TOP - 0.05);
  // huśtawki bez dziecka powoli się uspokajają
  for (const sw of swings) { sw.cool -= dt; if ((!swingRide || swingRide.s !== sw) && !sw.npc) { sw.ang = damp(sw.ang, 0, 1.2, dt); sw.g.rotation.x = sw.ang; } }
  // chwiejny mostek
  wob.p.top = TH + Math.sin(t * 2.6) * 0.22; wob.g.position.y = wob.p.top - 0.06; wob.g.rotation.z = Math.sin(t * 2.6 + 1) * 0.06;
  for (const r of rides) if (r.spring) { r.spring.boing = damp(r.spring.boing, 0, 4, dt); r.spring.m.scale.y = 1 + Math.sin(r.spring.boing * Math.PI * 4) * 0.45 * r.spring.boing; }
  if (state !== 'play' || P.lock) return;
  if (!pgSaid && P.pos.z > HALF + 2) { pgSaid = true; say('Plac zabaw! Wjedź windą na wysoką wieżę albo wejdź po drabince do domków na drzewie!'); }
  // wejście: cały początek rynny (5 m), a w locie łapie nas każde miejsce zjeżdżalni – nie da się przez nią „przelecieć”
  if (rideCool <= 0 && !P.launch) { const hit = rideHit(false) || (!P.grounded && P.vy < 0 && P.pos.y > 1.5 ? rideHit(true) : null); if (hit) { if (P.mode === 'car') carOut(); startRide(hit[0], hit[1]); return; } }
  for (const L of ladders) if (Math.hypot(P.pos.x - L.bx, P.pos.z - L.bz) < 1.0 && P.pos.y < L.y0 + 0.8) {
    if (P.mode === 'car') carOut(); { climb = { l: L, t: 0 }; P.lock = 'climb'; P.spd = 0; P.fly = false; SFX.pop(); say('Wspinamy się po drabince!', true); }
    return;
  }
  for (const sw of swings) if (sw.cool <= 0 && P.pos.y < 1 && Math.hypot(P.pos.x - sw.x, P.pos.z - sw.z) < 0.85) {
    if (P.mode === 'car') carOut(); { swingRide = { s: sw, amp: 0.15, ph: 0, t0: t, kick: 0 }; P.lock = 'swing'; P.spd = 0; P.fly = false; say(swingSaid ? 'Huśtawka! Wiiii!' : 'Huśtawka! Naciskaj żółty guzik, żeby się rozbujać! Przesuń palcem, żeby zeskoczyć!', true); swingSaid = true; }
    return;
  }
}

// ================= MODELE 3D Z GENERATORA AI (GLB) =================
// models/models.json: { "version": N, "chars": { "<id postaci>": { "file": "kid.bin", "enc": true, "height": 2.05, "rotY": 0,
//   "anims": { "idle": "plik.glb#Nazwa", "walk": "...", "run": "...", "ride": "...", "sit": "...", "jump": "...", "wave": "...", "climb": "..." } } } }
// Postacie rodziny są zaszyfrowane (AES-GCM) – klucz jest tylko na tablecie (w „kodzie rodziny”), więc publiczna strona nie zdradza twarzy.
// Brak modelu / klucza / internetu = zostaje dotychczasowa postać z klocków.
const FIG_H = 2.05, glbRigs = new Set(), charProtos = {}, animFiles = new Map();
const A_FALL = { run: 'walk', walk: 'idle', ride: 'idle', sit: 'idle', slide: 'sit', climb: 'walk', jump: 'idle', wave: 'idle' };
let GL3 = null;
const imp = async p => { try { return await import('three/addons/' + p); } catch { return await import(UPDATE_URL + 'lib/addons/' + p); } };   // starsze APK nie mają tych plików – wtedy z sieci
async function gl3() {
  if (GL3) return GL3;
  const [L, SU] = await Promise.all([imp('loaders/GLTFLoader.js'), imp('utils/SkeletonUtils.js')]);
  const loader = new L.GLTFLoader();
  try { const mo = await imp('libs/meshopt_decoder.module.js'); await mo.MeshoptDecoder.ready; loader.setMeshoptDecoder(mo.MeshoptDecoder); } catch {}
  return GL3 = { loader, clone: SU.clone };
}
const famKey = () => { try { return (JSON.parse(localStorage.getItem('miasteczko-name') || 'null') || {}).key || (Q.get('model') === 'test' ? Q.get('key') : null); } catch { return null; } };
async function decrypt(buf) {
  const k = famKey(); if (!k || !crypto.subtle) return null;
  const raw = Uint8Array.from(atob(k.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
  const key = await crypto.subtle.importKey('raw', raw, 'AES-GCM', false, ['decrypt']), b = new Uint8Array(buf);
  return crypto.subtle.decrypt({ name: 'AES-GCM', iv: b.slice(0, 12) }, key, b.slice(12));
}
let MODELS_REMOTE = false;   // serwer ma nowsze modele niż wbudowane w APK (aktualizacja z menu przynosi też modele)
async function fetchAsset(path, ver) {
  const local = async () => { try { const r = await fetch('./' + path, { cache: 'no-cache' }); if (r.ok) return await r.arrayBuffer(); } catch {} return null; };
  if (!MODELS_REMOTE) { const b = await local(); if (b) return b; }
  const url = UPDATE_URL + path + '?v=' + (ver || 1);
  try {
    const c = await caches.open('miasteczko-modele'); let r = await c.match(url);
    if (!r) { r = await fetch(url); if (r.ok) { await c.put(url, r.clone()); for (const k of await c.keys()) if (k.url.startsWith(UPDATE_URL + path + '?') && k.url !== url) c.delete(k); } }
    if (r.ok) return await r.arrayBuffer();
  } catch {}
  try { const r = await fetch(url); if (r.ok) return await r.arrayBuffer(); } catch {}
  return MODELS_REMOTE ? local() : null;
}
async function loadManifest() {
  const tryJ = async u => { try { const r = await fetch(u, { cache: 'no-store' }); if (r.ok) return await r.json(); } catch {} return null; };
  if (Q.get('model') === 'test') return tryJ('./models/test/models.json');
  const loc = await tryJ('./models/models.json'), rem = await tryJ(UPDATE_URL + 'models/models.json?t=' + Date.now());
  let st = null; try { st = JSON.parse(localStorage.getItem('miasteczko-models') || 'null'); } catch {}
  const best = rem || st;   // bez internetu: ostatni manifest z serwera (pliki są w pamięci podręcznej)
  MODELS_REMOTE = !!(best && (best.version || 0) > ((loc && loc.version) || 0));
  let m = MODELS_REMOTE ? best : loc || best;
  try { if (m) localStorage.setItem('miasteczko-models', JSON.stringify(m)); else m = JSON.parse(localStorage.getItem('miasteczko-models') || 'null'); } catch {}
  return m;
}
async function parseGLB(path, enc, ver) {
  let buf = await fetchAsset(path, ver); if (!buf) return null;
  if (enc) { buf = await decrypt(buf); if (!buf) return null; }
  return (await gl3()).loader.parseAsync(buf, '');
}
async function loadChar(def, base, ver) {
  const g = await parseGLB(base + def.file, def.enc, ver); if (!g) return null;
  const clips = {};
  for (const [state, ref] of Object.entries(def.anims || {})) {
    const [file, name] = String(ref).split('#');
    let src = !file || file === def.file ? g : animFiles.get(base + file);
    if (src === undefined) { src = await parseGLB(base + file, def.enc, ver).catch(() => null); animFiles.set(base + file, src); }
    const clip = src && (name ? src.animations.find(a => a.name === name) || src.animations[+name] : src.animations[0]);
    if (clip) clips[state] = state === 'jump' ? new THREE.AnimationClip('jump', clip.duration, clip.tracks.filter(tr => !/^Hips\.position/.test(tr.name))) : clip;   // skok robi fizyka gry – bez podnoszenia bioder w animacji
  }
  if (!clips.idle && g.animations[0]) clips.idle = g.animations[0];
  if (clips.wave && clips.idle) {
    const LOW = /^(Hips|(Left|Right)(UpLeg|Leg|Foot|ToeBase))\./, still = tr => { const T0 = tr.constructor; return new T0(tr.name, [0], Array.from(tr.values.slice(0, tr.getValueSize()))); };
    clips.wave = new THREE.AnimationClip('wave', clips.wave.duration, [...clips.wave.tracks.filter(tr => !LOW.test(tr.name)), ...clips.idle.tracks.filter(tr => LOW.test(tr.name)).map(still)]);
  }
  if (clips.sit && clips.idle) {   // siedzenie z generatora jest przesunięte o ~1 m w tył i w bok (krzesło za postacią) – cofamy biodra pod postać
    const hs = clips.sit.tracks.find(tr => tr.name === 'Hips.position'), hi = clips.idle.tracks.find(tr => tr.name === 'Hips.position');
    if (hs && hi) {
      const v = hs.values.slice(), dx = v[0] - hi.values[0], dz = v[2] - hi.values[2];
      for (let i = 0; i < v.length; i += 3) { v[i] -= dx; v[i + 2] -= dz; }
      clips.sit = new THREE.AnimationClip('sit', clips.sit.duration, clips.sit.tracks.map(tr => tr === hs ? new tr.constructor(tr.name, tr.times, v) : tr));
    }
    // zjeżdżalnia: to samo siedzenie, ale z prostymi kolanami (nogi wyciągnięte przed siebie, nie przez rynnę)
    const KNEE = /^(Left|Right)Leg\.quaternion$/, still = tr => new tr.constructor(tr.name, [0], Array.from(tr.values.slice(0, tr.getValueSize())));
    clips.slide = new THREE.AnimationClip('slide', clips.sit.duration, [...clips.sit.tracks.filter(tr => !KNEE.test(tr.name)), ...clips.idle.tracks.filter(tr => KNEE.test(tr.name)).map(still)]);
  }
  const aniso = Math.min(8, renderer.capabilities.getMaxAnisotropy());   // ostrzejsza twarz, gdy patrzymy z góry pod kątem
  g.scene.traverse(o => { if (o.material) for (const m of [].concat(o.material)) { if (m.map) m.map.anisotropy = aniso; if (m.emissiveMap) m.emissiveMap.anisotropy = aniso; } });
  return { scene: g.scene, clips, def };
}
function makeGlbFigure(proto, root, look) {
  const inner = GL3.clone(proto.scene), wrap = new THREE.Group(), g = new THREE.Group(), d = proto.def;
  inner.updateMatrixWorld(true);
  // wymiary w pozie spoczynkowej z uwzględnieniem kości (modele z generatora mają szkielet w cm pod węzłem ze skalą 0,01)
  inner.traverse(o => { if (o.isSkinnedMesh) o.skeleton.update(); });
  const box = new THREE.Box3().setFromObject(inner, true);
  const s = (d.height || FIG_H) / Math.max(0.01, box.max.y - box.min.y);
  inner.scale.setScalar(s); inner.position.set(-(box.min.x + box.max.x) / 2 * s, -box.min.y * s, -(box.min.z + box.max.z) / 2 * s);
  wrap.rotation.y = d.rotY || 0; wrap.add(inner); g.add(wrap);
  inner.traverse(o => {   // materiały PBR → lżejsze Lamberty (jak reszta miasteczka)
    if (!o.isMesh) return; o.castShadow = true; o.frustumCulled = false;
    o.material = [].concat(o.material).map(m => { const L = LM({ map: m.map || null, color: m.color ? m.color.clone() : 0xffffff, normalMap: m.normalMap || null, vertexColors: !!m.vertexColors, transparent: m.transparent, alphaTest: m.alphaTest || 0, side: m.side });
      const fd = m.userData && m.userData.faceDecal; if (fd && m.emissiveMap) { L.userData.face = { map: m.emissiveMap, p: new THREE.Vector4(...fd) }; L.onBeforeCompile = sh => facePatch(sh, L); L.customProgramCacheKey = () => 'face1'; }
      return L; });
    if (o.material.length === 1) o.material = o.material[0];
    if (look && o.isSkinnedMesh && o.material.map) outfitOn(o, look);
  });
  const mixer = new THREE.AnimationMixer(inner), actions = {};
  for (const [k, clip] of Object.entries(proto.clips)) actions[k] = mixer.clipAction(clip);
  const u = { glb: true, mixer, actions, cur: null, root: root || g, arms: [], legs: [], eyes: [], tails: [], wings: null,
    play(name, fade = 0.25) {
      let n = name; while (n && !actions[n]) n = A_FALL[n]; const a = actions[n || 'idle']; if (!a || a === this.cur) return;
      a.reset().fadeIn(fade).play(); if (this.cur) this.cur.fadeOut(fade); this.cur = a;
    } };
  if (look) { g.updateMatrixWorld(true); glbAttach(inner, u, look); }
  if (proto.seat === undefined) [proto.seat, proto.seatZ] = glbSeat(inner, g, actions.sit, mixer);
  u.seat = proto.seat; u.seatZ = proto.seatZ; u.wrap = wrap;
  u.lean = th => { const s = u.seat, z = u.seatZ, c = Math.cos(th), sn = Math.sin(th); wrap.rotation.x = th; wrap.position.set(0, s - (s * c - z * sn), z - (s * sn + z * c)); };   // odchylenie w tył wokół pupy
  u.play('idle', 0); g.userData = u; glbRigs.add(u); return g;
}
function glbSeat(inner, g, act, mixer) {   // wysokość spodu ud w pozie siedzącej (od stóp), żeby usiąść dokładnie na zjeżdżalni / huśtawce
  if (!act) return [0.7, 0];   // (bez dołu sukienki: tył spódniczki zwisa pod siedzisko i zakrywa go rynna / zwisa z huśtawki)
  act.play(); mixer.update(0); g.updateMatrixWorld(true);
  const v = new THREE.Vector3(), A = new THREE.Vector3(), B = new THREE.Vector3(), AB = new THREE.Vector3(); let mn = Infinity, hz = 0, nh = 0;
  inner.traverse(o => {
    if (!o.isSkinnedMesh) return; o.skeleton.update();
    const b = o.skeleton.bones, si = o.geometry.attributes.skinIndex, sw = o.geometry.attributes.skinWeight, n = o.geometry.attributes.position.count;
    for (const side of ['Left', 'Right']) {
      const up = b.findIndex(x => x.name === side + 'UpLeg'), kn = b.find(x => x.name === side + 'Leg'); if (up < 0 || !kn) continue;
      b[up].getWorldPosition(A); g.worldToLocal(A); kn.getWorldPosition(B); g.worldToLocal(B); AB.subVectors(B, A); const L2 = AB.lengthSq(), L = Math.sqrt(L2); hz += A.z; nh++;
      for (let i = 0; i < n; i++) {
        let bi = 0, bw = -1; for (let k = 0; k < 4; k++) { const w = sw.getComponent(i, k); if (w > bw) { bw = w; bi = si.getComponent(i, k); } }
        if (bi !== up) continue;
        o.getVertexPosition(i, v); o.localToWorld(v); g.worldToLocal(v);
        const t = v.clone().sub(A).dot(AB) / L2; if (t < 0.2 || t > 0.8) continue;
        if (v.distanceTo(A.clone().addScaledVector(AB, t)) < L * 0.45 && v.y < mn) mn = v.y;
      }
    }
  });
  act.stop(); mixer.update(0);
  return [mn < Infinity ? mn : 0.7, nh ? hz / nh : 0];   // [wysokość, gdzie w przód/tył są biodra]
}


// ---------- ubrania na modelu 3D: kolor kupionej sukienki / bluzki / spódniczki nakładany na strój z modelu ----------
// Strój z modelu: czerwone rękawy + sukienka w kratę z paskiem + białe rajstopy. Czerwone miejsca stroju dostają kolor rzeczy
// (zostają biało-zielone paski kratki, cienie i fałdy), białe rajstopy – kolor długich spodni/legginsów. Twarz, włosy, dłonie i buty bez zmian.
const GLB_SKIP = /^(Head|head_end|headfront|neck|(Left|Right)(Hand|Foot|ToeBase))$/, GLB_ARM = /^(Left|Right)(Shoulder|Arm|ForeArm)$/, GLB_BELT = 0.555, GLB_HEM = 0.24;
function glbRegions(o) {   // na wierzchołek: [góra stroju, dół stroju] i wysokość 0–1 w pozie spoczynkowej (raz na geometrię)
  const geo = o.geometry; if (geo.attributes.aReg) return;
  const pos = geo.attributes.position, si = geo.attributes.skinIndex, sw = geo.attributes.skinWeight, n = pos.count, bones = o.skeleton.bones, v = new THREE.Vector3();
  const ys = new Float32Array(n), reg = new Float32Array(n * 2), hh = new Float32Array(n); let y0 = Infinity, y1 = -Infinity;
  for (let i = 0; i < n; i++) { o.getVertexPosition(i, v); o.localToWorld(v); ys[i] = v.y; if (v.y < y0) y0 = v.y; if (v.y > y1) y1 = v.y; }
  for (let i = 0; i < n; i++) {
    let bw = -1, bi = 0; for (let k = 0; k < 4; k++) { const w = sw.getComponent(i, k); if (w > bw) { bw = w; bi = si.getComponent(i, k); } }
    const nm = bones[bi] ? bones[bi].name : '', h = (ys[i] - y0) / Math.max(1e-6, y1 - y0); hh[i] = h;
    if (!GLB_SKIP.test(nm)) { if (GLB_ARM.test(nm) || h > GLB_BELT) reg[i * 2] = 1; else reg[i * 2 + 1] = 1; }
  }
  geo.setAttribute('aReg', new THREE.BufferAttribute(reg, 2)); geo.setAttribute('aH', new THREE.BufferAttribute(hh, 1));
}
function outfitColors(look) {   // [góra, dół, rajstopy] – null = kolor z modelu
  const c = it => it ? (it.pattern === 'rainbow' ? 'rainbow' : it.color) : null, d = look.dress;
  if (d) return d.id === 'x0' || d.keep ? [null, null, null] : [c(d), c(d), null];
  const b = look.bottom; return [c(look.top), c(b), b && b.len === 'long' ? c(b) : null];
}
function outfitOn(o, look) {
  glbRegions(o);
  const cols = outfitColors(look); if (!cols.some(Boolean)) return;
  const uni = { uTop: { value: new THREE.Color() }, uBot: { value: new THREE.Color() }, uLeg: { value: new THREE.Color() }, uOn: { value: new THREE.Vector3() } };
  const set = (k, c, i) => { if (c === null) return; uni.uOn.value.setComponent(i, 1); if (c !== 'rainbow') uni[k].value.setHex(c); };
  set('uTop', cols[0], 0); set('uBot', cols[1], 1); set('uLeg', cols[2], 2);
  if (cols.includes('rainbow')) o.onBeforeRender = () => { const h = (T * 0.12) % 1; cols.forEach((c, i) => { if (c === 'rainbow') uni[['uTop', 'uBot', 'uLeg'][i]].value.setHSL((h + i * 0.33) % 1, 0.85, 0.62); }); };
  const m = o.material;
  m.onBeforeCompile = sh => {
    Object.assign(sh.uniforms, uni);
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 aReg; attribute float aH; varying vec2 vReg; varying float vH;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvReg = aReg; vH = aH;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec3 uTop; uniform vec3 uBot; uniform vec3 uLeg; uniform vec3 uOn; varying vec2 vReg; varying float vH;')
      .replace('#include <map_fragment>', `#include <map_fragment>
  {
    vec3 c0 = diffuseColor.rgb; float mx = max(c0.r, max(c0.g, c0.b));
    float red = (1.0 - smoothstep(0.12, 0.3, max(c0.g, c0.b) / max(c0.r, 1e-4))) * smoothstep(0.004, 0.02, c0.r);
    float shd = pow(clamp(mx / 0.3, 0.0, 1.3), 0.6);
    vec3 c = mix(c0, uTop * shd, red * vReg.x * uOn.x);
    c = mix(c, uBot * shd, red * vReg.y * uOn.y);
    float wht = smoothstep(0.35, 0.6, min(c0.r, min(c0.g, c0.b))) * (1.0 - smoothstep(${GLB_HEM.toFixed(3)} - 0.03, ${GLB_HEM.toFixed(3)} + 0.01, vH));
    c = mix(c, c0 * uLeg, wht * vReg.y * uOn.z);
    diffuseColor.rgb = c;
  }`);
    facePatch(sh, m);
  };
  m.customProgramCacheKey = () => m.userData.face ? 'outfit1f' : 'outfit1';
}
// ostra twarz z rysunku (scripts/face-decal.py): rzut z przodu w pozie spoczynkowej, więc jedzie razem z głową; miękki brzeg (owal + tylko przód głowy)
const FACE_SELF = 0.5;
function facePatch(sh, m) {
  const f = m.userData.face; if (!f) return;
  sh.uniforms.uFaceMap = { value: f.map }; sh.uniforms.uFaceP = { value: f.p };
  sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nuniform vec4 uFaceP; varying vec2 vFaceUv; varying float vFaceW;')
    .replace('#include <begin_vertex>', '#include <begin_vertex>\nvFaceUv = vec2(position.x * uFaceP.x + uFaceP.y, position.y * uFaceP.z + uFaceP.w); vFaceW = smoothstep(0.2, 0.6, normal.z);');
  sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D uFaceMap; varying vec2 vFaceUv; varying float vFaceW;')
    .replace('#include <color_fragment>', `{
    float r = length((vFaceUv - vec2(0.5, 0.48)) / vec2(0.44, 0.48));
    float fw = vFaceW * (1.0 - smoothstep(0.7, 1.0, r));
    if (fw > 0.001) {   // część światła „z rysunku” (emisja): kanciaste normalne z generatora nie robią szarych trójkątów
      vec3 fc = texture2D(uFaceMap, vFaceUv).rgb;
      totalEmissiveRadiance += fc * fw * ${FACE_SELF.toFixed(2)};
      diffuseColor.rgb = mix(diffuseColor.rgb, fc, fw) * (1.0 - fw * ${FACE_SELF.toFixed(2)});
    }
  }
  #include <color_fragment>`);
}
// ---------- dodatki na modelu 3D: te same rzeczy z klocków, przypięte do kości (głowa, klatka piersiowa, dłonie) ----------
function glbAttach(inner, u, o) {
  const bones = {}, sk = []; inner.traverse(b => { if (b.isBone) bones[b.name] = b; if (b.isSkinnedMesh) sk.push(b); });
  if (!bones.Head || !bones.Spine02) return;
  const v = new THREE.Vector3(), wp = n => bones[n] ? bones[n].getWorldPosition(new THREE.Vector3()) : null;
  const boxOf = re => { const bx = new THREE.Box3(); for (const m of sk) { const si = m.geometry.attributes.skinIndex, sw = m.geometry.attributes.skinWeight, bs = m.skeleton.bones;
    for (let i = 0; i < si.count; i++) { let bw = -1, bi = 0; for (let k = 0; k < 4; k++) { const w = sw.getComponent(i, k); if (w > bw) { bw = w; bi = si.getComponent(i, k); } }
      if (bs[bi] && re.test(bs[bi].name)) { m.getVertexPosition(i, v); m.localToWorld(v); bx.expandByPoint(v); } } } return bx; };
  const pin = (bone, M) => { const a = new THREE.Group(); a.matrixAutoUpdate = false; a.matrix.copy(bone.matrixWorld).invert().multiply(M); bone.add(a); return a; };
  // głowa: kula z klocków (r 0,42, z włosami ~0,9 wysokości, twarz z przodu na z ≈ 0,44) → głowa modelu (węższa i wyższa niż kula)
  const hb = boxOf(/^(Head|head_end|headfront)$/), hp = wp('Head'), kxz = Math.max(0.05, hb.max.z - hp.z) / 0.44, khy = Math.min((hb.max.y - hb.min.y) / 0.9, kxz * 1.3);
  // czapki: środek czaszki z włosami na wysokości czapki (górne 25% głowy) leży ~10 cm za kością głowy – bez tego wszystko siedziało na czole
  const zs = []; for (const m of sk) { const si = m.geometry.attributes.skinIndex, sw = m.geometry.attributes.skinWeight, bs = m.skeleton.bones, y0 = hb.max.y - 0.25 * (hb.max.y - hb.min.y);
    for (let i = 0; i < si.count; i++) { let bw = -1, bi = 0; for (let k = 0; k < 4; k++) { const w = sw.getComponent(i, k); if (w > bw) { bw = w; bi = si.getComponent(i, k); } }
      if (bs[bi] && /^(Head|head_end|headfront)$/.test(bs[bi].name)) { m.getVertexPosition(i, v); m.localToWorld(v); if (v.y > y0) zs.push(v.z); } } }
  zs.sort((a, b) => a - b); const z0 = zs.length ? zs[Math.floor(zs.length * 0.02)] : hp.z - 0.2, z1 = zs.length ? zs[Math.floor(zs.length * 0.98)] : hp.z + 0.2;
  const hz = (z0 + z1) / 2, khx = Math.max(kxz, (z1 - z0) / 2 / 0.42 * 1.04);
  const hf = { cap: [1.16, 1.04, 0.07], cat: [1.2, 1.15, 0] }[o.head && o.head.kind] || [1, 1, 0];   // czapka obejmuje bujne włosy (inaczej przebijają), uszy kota trochę większe
  const hy = hb.max.y - 0.475 * khy, head = pin(bones.Head, new THREE.Matrix4().makeScale(khx * hf[0], khy * hf[1], khx * hf[0]).setPosition(hp.x, hy + hf[2] * khy, hz));
  const face = pin(bones.Head, new THREE.Matrix4().makeScale(kxz, khy, kxz).setPosition(hp.x, hy - 0.07 * khy, hp.z));   // okulary i kolczyki: oczy modelu są niżej niż w kuli
  // tułów: ramiona na x ±0,37 i y 1,12, biodra na y 0,58, głębokość ~0,66 → model
  const L = wp('LeftArm'), R = wp('RightArm'), H = wp('LeftUpLeg') || wp('Hips');
  const kx = L && R ? Math.abs(L.x - R.x) / 0.74 : 1, sy = L && R ? (L.y + R.y) / 2 : 1.12, ky = (sy - H.y) / 0.54;
  // grubość tułowia: przekrój środka tułowia między biodrami a ramionami (kości Spine mają w tym modelu tylko kilkadziesiąt wierzchołków)
  const tz = [], cx = L && R ? (L.x + R.x) / 2 : 0, hw = L && R ? Math.abs(L.x - R.x) / 2 : 0.2;
  for (const m of sk) { const pos = m.geometry.attributes.position; for (let i = 0; i < pos.count; i++) { m.getVertexPosition(i, v); m.localToWorld(v);
    if (v.y > H.y + 0.15 * (sy - H.y) && v.y < sy - 0.03 && Math.abs(v.x - cx) < hw * 0.55) tz.push(v.z); } }
  tz.sort((a, b) => a - b); const tb = tz.length > 20 ? { min: { z: tz[Math.floor(tz.length * 0.02)] }, max: { z: tz[Math.floor(tz.length * 0.98)] } } : boxOf(/^(Spine01|Spine02)$/);
  const kz = (tb.max.z - tb.min.z) / 0.66;
  const body = pin(bones.Spine02, new THREE.Matrix4().makeScale(kx, ky, kz).setPosition(L && R ? (L.x + R.x) / 2 : 0, H.y - 0.58 * ky, (tb.min.z + tb.max.z) / 2));
  headItem(head, o.head);
  const fake = { arms: [], wings: null }, side = o.bag && (o.bag.kind === 'bag' || o.bag.kind === 'heartbag'), wg = o.bag && o.bag.kind === 'wings';
  extras(body, face, { ...o, toy: null, bag: side || wg ? null : o.bag }, fake);
  if (wg) {   // skrzydełka: bez rozciągania, tuż za plecami (łopatki)
    const kw = (kx + ky) / 2, wa = pin(bones.Spine02, new THREE.Matrix4().makeScale(kw, kw, kw).setPosition(L && R ? (L.x + R.x) / 2 : 0, H.y + 0.5 * ky, tb.min.z - 0.03));
    u.wings = [1, -1].map(s => { const p = new THREE.Group(); p.position.x = 0.05 * s; wa.add(p);   // kolejność [1, -1]: machanie odchyla je do tyłu (V za plecami)
      const w = mesh(GEO('wingG', () => new THREE.CircleGeometry(0.5, 20)), wingMat, 0.36 * s, 0.12, 0, p); w.scale.set(0.7, 1, 1); return p; });
  }
  if (side) { const mir = new THREE.Group(); mir.scale.x = -1; body.add(mir); extras(mir, face, { bag: o.bag }, fake); }   // torebka na prawym boku – lewa ręka trzyma zabawkę
  // dłonie: bransoletki na nadgarstkach, zabawka w prawej ręce (z boku -x, jak w postaci z klocków)
  const hands = ['LeftHand', 'RightHand'].filter(n => bones[n]).map(n => ({ n, p: wp(n), f: wp(n.replace('Hand', 'ForeArm')) }));
  const k = kx;
  if (o.jewel && o.jewel.kind === 'bracelets') hands.forEach((h, i) => {
    const d = h.f ? h.p.clone().sub(h.f).normalize() : new THREE.Vector3(0, -1, 0), q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), d);
    const a = pin(bones[h.n], new THREE.Matrix4().compose(h.p.clone().addScaledVector(d, -0.04 * k), q, new THREE.Vector3(k, k, k)));
    mesh(torus(0.085, 0.026), i ? 0xffd43b : o.jewel.color, 0, 0, 0, a);
  });
  const rh = hands.slice().sort((a, b) => b.p.x - a.p.x)[0];   // lewa ręka (prawą dziecko macha w sklepiku)
  if (o.toy && rh) { const a = pin(bones[rh.n], new THREE.Matrix4().makeScale(k, k, k).setPosition(rh.p.x, rh.p.y - 0.06, rh.p.z + 0.1)); const tmp = new THREE.Group(); toyItem(tmp, o.toy);
    for (const c of [...tmp.children]) { c.position.set(0, 0, 0.06); a.add(c); } }
  for (const a of [head, face, body]) { bake(a); a.traverse(m => { if (m.isMesh) { m.castShadow = true; m.frustumCulled = false; } }); }
}

const MODEL_INFO = { loaded: [], failed: [] };
async function initModels() {
  try {
    const man = await loadManifest(); if (!man || !man.chars) return;
    const base = Q.get('model') === 'test' ? 'models/test/' : 'models/';
    for (const [id, def] of Object.entries(man.chars)) {
      try { const p = await loadChar(def, base, man.version); if (p) { charProtos[id] = p; MODEL_INFO.loaded.push(id); } else MODEL_INFO.failed.push(id); }
      catch (e) { MODEL_INFO.failed.push(id + ': ' + (e && e.message)); }
    }
    if (charProtos.kid) { if (!save.owned.includes('x0')) { save.owned.push('x0'); save.wear.dress = 'x0'; persist(); } rebuildKid(false); }   // pierwszy raz: dziecko od razu widzi siebie
    for (const n of npcs) { const p = charProtos[n.d.id]; if (!p) continue;
      const fg = makeGlbFigure(p, n.g); n.g.clear(); n.g.add(fg); n.g.userData = fg.userData; }
  } catch (e) { MODEL_INFO.failed.push(String(e && e.message || e)); }
}

// ================= DZIELNICE: fale, powitanie głosem, brodzenie w morzu =================
const zoneSaid = {};
const zoneAt = (x, z) => x > HALF && Math.abs(z) < 48 ? 'east' : x < -HALF && Math.abs(z) < 48 ? 'west' : z < -HALF ? 'north' : null;
function updateZones(dt, t) {
  waveTex.offset.set(t * 0.01, t * 0.03); foam.scale.y = 1 + Math.sin(t * 1.6) * 0.4; foam.material.opacity = 0.45 + Math.sin(t * 1.6) * 0.25;
  kartPad.scale.setScalar(1 + Math.sin(t * 4) * 0.06); kartIcon.position.y = 4 + Math.sin(t * 2) * 0.3; trackIcon.position.y = 14 + Math.sin(t * 1.5) * 0.5;
  if (state !== 'play') return;
  const zn = zoneAt(P.pos.x, P.pos.z);
  if (zn && !zoneSaid[zn]) { zoneSaid[zn] = true; say({ east: 'Tor gokartowy! Stań w żółtym kółku przy mecie, a zaczniemy wyścig!', west: 'Rynek! Tu są kolorowe stragany, fontanna i ratusz z zegarem!', north: 'Plaża! Ale piękne morze! Możesz pochodzić po wodzie i po molo!' }[zn]); }
  if (zn === 'north' && P.pos.z < -117 && P.grounded && Math.abs(P.spd) > 2 && P.splashT <= 0) { P.splashT = 0.45; splash(false); }
}

// ================= WYŚCIG GOKARTÓW: gracz + 4 gokarty komputera, 2 okrążenia, nagrody za podium =================
function buildKart(color, driver) {
  const wg = new THREE.CylinderGeometry(0.25, 0.25, 0.22, 12); wg.rotateZ(Math.PI / 2);
  const it = [[box(1.3, 0.22, 2.0), color, 0, 0.32, 0], [box(1.0, 0.26, 0.7), color, 0, 0.42, 0.95], [box(1.6, 0.12, 0.35), 0x343a40, 0, 0.34, 1.2],
    [box(0.7, 0.5, 0.12), 0x343a40, 0, 0.62, -0.55], [box(0.8, 0.32, 0.5), 0x495057, 0, 0.5, -0.85], [box(1.6, 0.08, 0.32), color, 0, 0.8, -1.08],
    [box(0.06, 0.32, 0.06), 0x343a40, -0.6, 0.62, -1.08], [box(0.06, 0.32, 0.06), 0x343a40, 0.6, 0.62, -1.08],
    [cyl(0.03, 0.03, 0.5, 6), 0x222222, 0, 0.62, 0.42, -0.9], [torus(0.16, 0.03), 0x222222, 0, 0.82, 0.32, -0.9],
    ...[[-0.72, 0.68], [0.72, 0.68], [-0.75, -0.68], [0.75, -0.68]].map(([x, z]) => [wg, 0x222222, x, 0.25, z])];
  if (driver) it.push([cap(0.22, 0.3), driver, 0, 0.85, -0.3], [sph(0.2), 0xffd8b8, 0, 1.32, -0.28], [sph(0.26), driver, 0, 1.4, -0.3], [box(0.36, 0.12, 0.1), 0x343a40, 0, 1.36, -0.06]);
  return vcMesh(it);
}
const kartG = new THREE.Group(); kartG.add(buildKart(0xff6b9a, 0)); kartG.visible = false; avatar.add(kartG);
const KART_COLS = [0x4dabf7, 0x51cf66, 0xffd43b, 0xb197fc];
const karts = KART_COLS.map((c, i) => { const g = new THREE.Group(); g.add(buildKart(c, [0x1c7ed6, 0x2b8a3e, 0xf08c00, 0x7048e8][i])); g.scale.setScalar(KS); scene.add(g);
  const k = { g, s: 0, lat: 0, latT: 0, v: 0, base: [11.4, 11.9, 12.3, 12.7][i], done: false, shadow: blob(1.1 * KS) }; return k; });
const parkKarts = () => karts.forEach((k, i) => { k.g.position.set(68.5 + i * 2.4, 0.15, -7.5); k.g.rotation.y = Math.PI / 2; k.v = 0; k.done = false; k.shadow.position.set(k.g.position.x, 0.18, k.g.position.z); });
parkKarts();
let race = null, padLock = false;
const PLACE_W = ['Pierwsze', 'Drugie', 'Trzecie', 'Czwarte', 'Piąte'];
const GEM_W = ['', 'jeden diamencik', 'dwa diamenciki', 'trzy diamenciki'], COIN_W = { 2: 'dwie monetki', 5: 'pięć monetek', 10: 'dziesięć monetek', 15: 'piętnaście monetek' };
const RACE_PRIZE = [{ gems: 3, coins: 15 }, { gems: 2, coins: 10 }, { gems: 1, coins: 5 }, { gems: 0, coins: 2 }, { gems: 0, coins: 2 }];
const trkIdx = (x, z, near) => {   // najbliższa próbka toru (szukamy wokół poprzedniej)
  const N = TRK.N; let best = near ?? 0, bd = 1e9;
  const from = near == null ? 0 : near - 40, to = near == null ? N : near + 40;
  for (let j = from; j < to; j++) { const i = (j + N) % N, q = TRK.S[i].p, d = (q.x - x) ** 2 + (q.z - z) ** 2; if (d < bd) { bd = d; best = i; } }
  return best;
};
function startRace() {
  const slots = [[4, -1.6], [4, 1.6], [8, 1.6], [12, -1.6], [12, 1.6]], me = [8, -1.6];   // gracz w drugim rzędzie
  karts.forEach((k, i) => { k.s = -slots[i === 2 ? 4 : i][0]; k.lat = k.latT = slots[i === 2 ? 4 : i][1]; k.v = 0; k.done = false; });
  const q = TRK.S[TRK.N - me[0]]; TRK.at(-me[0], me[1], P.pos); P.pos.y = 0.17; lastOK.x = P.pos.x; lastOK.z = P.pos.z;
  race = { phase: 'count', t: 0, prevMode: P.mode, idx: TRK.N - me[0], lap: 0, half: false, prog: -me[0], order: [], said: -1 };
  setMode('kart', true); P.heading = Math.atan2(q.t.x, q.t.z); camYaw = P.heading; P.spd = 0; P.lock = 'race'; P.fly = false;
  say('Wyścig gokartów! Dwa okrążenia! Uwaga, odliczamy!'); SFX.pop(); $('race').style.display = 'flex';
}
function endRace(place, quit) {
  const r = race; race = null; P.lock = null; padLock = true;
  startLights.forEach(m => { m.material.color.setHex(0x441111); m.material.emissive.setHex(0); });
  $('race').style.display = 'none';
  setTimeout(() => { parkKarts(); if (P.mode === 'kart') setMode(r.prevMode === 'kart' ? 'scooter' : r.prevMode, true); }, quit ? 0 : 4500);
  if (quit) { say('Wyścig przerwany. Wróć na tor, kiedy zechcesz!', true); return; }
  const pr = RACE_PRIZE[place - 1], room = Math.max(0, coinCap() - save.coins), add = Math.min(pr.coins, room);
  save.coins += add; save.gems += pr.gems; persist(); hud(true);
  SFX.buy(); burst(tmpV.copy(P.pos).setY(P.pos.y + 2.5), place <= 3 ? 160 : 50, RAINBOW, 12, 10);
  say(`${PLACE_W[place - 1]} miejsce! ${place === 1 ? 'Jesteś mistrzynią!' : place <= 3 ? 'Brawo, jesteś na podium!' : 'Super jazda! Spróbuj jeszcze raz!'} Dostajesz ${pr.gems ? GEM_W[pr.gems] + ' i ' : ''}${COIN_W[pr.coins]}!`);
  if (AQ && AQ.q.kind === 'kart' && AQ.phase === 'kart' && place <= (AQ.q.place || 3)) { AQ.phase = 'return'; renderQuestHud(); setTimeout(() => say(AQ ? AQ.q.all() : '', true), 5000); }
}
function updateRace(dt, t) {
  // gokarty komputera
  if (race) {
    const N = TRK.N, L = TRK.len;
    for (const k of karts) {
      if (race.phase === 'go' && !k.done) {
        const i = ((Math.floor(k.s / L * N) % N) + N) % N, q = TRK.S[i];
        let tv = Math.min(k.base, q.vmax); const gap = k.s - race.prog;
        if (gap > 14) tv *= 0.8; else if (gap > 6) tv *= 0.92; else if (gap < -22) tv *= 1.12;
        k.v = damp(k.v, tv, 1.4, dt); k.s += k.v * dt;
        for (const o of karts) if (o !== k && Math.abs(o.latT - k.latT) < 1 && o.s - k.s > 0 && o.s - k.s < 5 && o.v < k.v) k.latT = k.latT > 0 ? -1.6 : 1.6;   // wyprzedzanie
        if (k.s >= 2 * L) { k.done = true; race.order.push(k); }
      } else if (k.done) { k.v = damp(k.v, 0, 1.5, dt); k.s += k.v * dt; }
      k.lat = damp(k.lat, k.latT, 2.2, dt);
      TRK.at(k.s, k.lat, k.g.position);
      k.g.rotation.y = TRK.yaw(k.s) - (k.latT - k.lat) * 0.15; k.shadow.position.set(k.g.position.x, 0.18, k.g.position.z);
      const dx = P.pos.x - k.g.position.x, dz = P.pos.z - k.g.position.z, d = Math.hypot(dx, dz);   // zderzenie z postacią: odpycha
      const kr = 1.9 * KS; if (d < kr && d > 1e-3) { P.pos.x += dx / d * (kr - d); P.pos.z += dz / d * (kr - d); }
    }
    race.t += dt;
    if (race.phase === 'count') {
      const c = Math.floor(race.t - 1.5);
      if (c >= 0 && c < 3 && race.said < c) { race.said = c; say(['Trzy!', 'Dwa!', 'Jeden!'][c]); SFX.pop(); startLights[c].material.color.setHex(0xff2020); startLights[c].material.emissive.setHex(0xaa0000); }
      if (race.t >= 4.5) { race.phase = 'go'; P.lock = null; say('Start!'); SFX.buy(); startLights.forEach(m => { m.material.color.setHex(0x40ff40); m.material.emissive.setHex(0x00aa00); }); }
    } else if (race.phase === 'go') {
      // postęp gracza na torze
      const i = trkIdx(P.pos.x, P.pos.z, race.idx), N = TRK.N;
      if (race.idx > N - 25 && i < 25) { if (race.half) { race.lap++; race.half = false; if (race.lap < 2) { say('Ostatnie okrążenie!'); SFX.gem(); } } }
      else if (race.idx < 25 && i > N - 25 && race.lap > 0 && !race.half) race.lap--;
      if (i > N * 0.4 && i < N * 0.6) race.half = true;
      race.idx = i; race.prog = race.lap * L + (race.lap === 0 && !race.half && i > N / 2 ? TRK.S[i].s - L : TRK.S[i].s);
      // poza torem trawa hamuje, a daleko – delikatnie ściąga z powrotem
      const q = TRK.S[i], lat = (P.pos.x - q.p.x) * -q.t.z + (P.pos.z - q.p.z) * q.t.x, al = Math.abs(lat);
      if (al > TRK.W + 0.8) P.spd = Math.min(P.spd, 7);
      if (al > TRK.W + 7) { P.pos.x -= -q.t.z * Math.sign(lat) * 4 * dt; P.pos.z -= q.t.x * Math.sign(lat) * 4 * dt; }
      const place = 1 + karts.filter(k => k.done || k.s > race.prog).length;
      const hudKey = place * 10 + Math.min(race.lap, 1); if (race.hudKey !== hudKey) { race.hudKey = hudKey;   // tylko przy zmianie (przerysowanie co klatkę spowalnia tablet)
        $('race').innerHTML = `<span class="pl">${['1️⃣', '2️⃣', '3️⃣', '4️⃣', '5️⃣'][place - 1]}</span><span>${race.lap >= 1 ? '🏁' : '⚪'}</span><span>⚪</span>`; }
      if (race.lap >= 2) endRace(1 + race.order.length);
      else if (P.mode !== 'kart' || P.pos.x < HALF + 1 || state !== 'play' && state !== 'menu') endRace(0, true);
    }
  } else {
    if (padLock && dist2(P.pos, KART_PAD) > 3.5) padLock = false;
    if (state === 'play' && !padLock && !P.lock && dist2(P.pos, KART_PAD) < 1.8 && P.pos.y < 1) startRace();
  }
}

// ================= DUMPLINGI: rysunki (20 kategorii × 5) =================
/* ===== Miasteczko: 100 kawaii dumplingów (Canvas 2D, bez obrazków i fontów) =====
   API: DUMPLING_CATS, drawDumpling(ctx, size, cat, v), drawDumplingSilhouette(ctx, size).
   Rysujemy w układzie 100x100 ze środkiem w (0,0). Bazowy kształt: pulchny pieróg-półksiężyc
   z falbanką (zaszczypany brzeg) na górze. Pomocnicze nazwy mają prefiks dp_. */

const DUMPLING_CATS = [
  { id: 'wojsko', name: 'Wojskowe', icon: '🪖', items: ['Dumpling Żołnierz', 'Dumpling Generał', 'Dumpling Komandos', 'Dumpling Zwiadowca', 'Dumpling Chorąży'] },
  { id: 'szpital', name: 'Szpitalne', icon: '🩺', items: ['Dumpling Lekarz', 'Dumpling Pielęgniarka', 'Dumpling Chirurg', 'Dumpling Pacjent', 'Dumpling Ratownik'] },
  { id: 'policja', name: 'Policyjne', icon: '🚓', items: ['Dumpling Policjant', 'Dumpling Policjantka', 'Dumpling Drogówka', 'Dumpling Detektyw', 'Dumpling Policyjny Piesek'] },
  { id: 'ksiezniczki', name: 'Księżniczki', icon: '👑', items: ['Dumpling Księżniczka', 'Dumpling Królowa', 'Dumpling Panna Młoda', 'Dumpling Królewna', 'Dumpling Różana Księżniczka'] },
  { id: 'kolorowe', name: 'Kolorowe', icon: '🌈', items: ['Dumpling Tęczowy', 'Dumpling Pasiasty', 'Dumpling w Kropki', 'Dumpling Neonowy', 'Dumpling Pastelowy'] },
  { id: 'bizuteria', name: 'Z biżuterią', icon: '💎', items: ['Dumpling z Perłami', 'Dumpling z Kolczykami', 'Dumpling z Diademem', 'Dumpling z Bransoletkami', 'Dumpling z Pierścionkiem'] },
  { id: 'zakrecone', name: 'Zakręcone', icon: '🌀', items: ['Dumpling Spiralka', 'Dumpling Loczek', 'Dumpling Wirek', 'Dumpling Śmieszek', 'Dumpling Do Góry Nogami'] },
  { id: 'straz', name: 'Strażackie', icon: '🚒', items: ['Dumpling Strażak', 'Dumpling z Wężem', 'Dumpling Komendant', 'Dumpling z Drabiną', 'Dumpling z Gaśnicą'] },
  { id: 'kosmos', name: 'Kosmiczne', icon: '🚀', items: ['Dumpling Astronauta', 'Dumpling Kosmita', 'Dumpling Planeta', 'Dumpling Rakieta', 'Dumpling Galaktyka'] },
  { id: 'zwierzatka', name: 'Zwierzątka', icon: '🐾', items: ['Dumpling Kotek', 'Dumpling Króliczek', 'Dumpling Miś', 'Dumpling Lisek', 'Dumpling Panda'] },
  { id: 'slodycze', name: 'Słodkie', icon: '🧁', items: ['Dumpling Babeczka', 'Dumpling Lizak', 'Dumpling Lodzik', 'Dumpling Pączek', 'Dumpling Cukierek'] },
  { id: 'owoce', name: 'Owocowe', icon: '🍓', items: ['Dumpling Truskawka', 'Dumpling Arbuz', 'Dumpling Cytrynka', 'Dumpling Brzoskwinka', 'Dumpling Jagódka'] },
  { id: 'plaza', name: 'Plażowe', icon: '🏖️', items: ['Dumpling Plażowicz', 'Dumpling Pływak', 'Dumpling Surfer', 'Dumpling z Łopatką', 'Dumpling Syrenka'] },
  { id: 'zima', name: 'Zimowe', icon: '❄️', items: ['Dumpling Bałwanek', 'Dumpling w Czapce', 'Dumpling Narciarz', 'Dumpling Mikołaj', 'Dumpling Śnieżynka'] },
  { id: 'sport', name: 'Sportowe', icon: '⚽', items: ['Dumpling Piłkarz', 'Dumpling Koszykarz', 'Dumpling Tenisistka', 'Dumpling Gimnastyczka', 'Dumpling Mistrz'] },
  { id: 'muzyka', name: 'Muzyczne', icon: '🎵', items: ['Dumpling Gitarzysta', 'Dumpling Piosenkarka', 'Dumpling Perkusista', 'Dumpling Didżej', 'Dumpling Trębacz'] },
  { id: 'magia', name: 'Czarodziejskie', icon: '🪄', items: ['Dumpling Czarownica', 'Dumpling Czarodziej', 'Dumpling Wróżka', 'Dumpling Jednorożec', 'Dumpling Magik'] },
  { id: 'kucharze', name: 'Kucharskie', icon: '🧑‍🍳', items: ['Dumpling Kucharz', 'Dumpling Piekarz', 'Dumpling Cukiernik', 'Dumpling z Patelnią', 'Dumpling Kelner'] },
  { id: 'piraci', name: 'Pirackie', icon: '🦜', items: ['Dumpling Pirat', 'Dumpling Kapitan', 'Dumpling z Papugą', 'Dumpling z Mapą', 'Dumpling ze Skarbem'] },
  { id: 'dino', name: 'Dinozaury', icon: '🦖', items: ['Dumpling Dinuś', 'Dumpling Triceratops', 'Dumpling Stegozaur', 'Dumpling w Jajku', 'Dumpling Pterodaktyl'] },
];

const dp_OL = '#5a3640';   // kolor konturu
const dp_INK = '#2b1b24';  // oczy, usta
const dp_PI = Math.PI;
const dp_REG = [];         // dp_REG[cat] = function (v) -> spec

/* ---------- kolory ---------- */
function dp_hex(h) { const n = parseInt(h.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; }
function dp_mix(a, b, t) {
  const x = dp_hex(a), y = dp_hex(b);
  const r = Math.round(x[0] + (y[0] - x[0]) * t), g = Math.round(x[1] + (y[1] - x[1]) * t), bl = Math.round(x[2] + (y[2] - x[2]) * t);
  return '#' + ((1 << 24) | (r << 16) | (g << 8) | bl).toString(16).slice(1);
}

/* ---------- prymitywy (stroke: undefined = kontur, 0 = bez konturu) ---------- */
function dp_fs(ctx, fill, stroke, lw) {
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
  if (stroke !== 0) { ctx.strokeStyle = stroke || dp_OL; ctx.lineWidth = lw || 2; ctx.stroke(); }
}
function dp_st(ctx, col, lw) { ctx.strokeStyle = col; ctx.lineWidth = lw; ctx.stroke(); }
function dp_ell(ctx, x, y, rx, ry, rot, fill, stroke, lw) { ctx.beginPath(); ctx.ellipse(x, y, rx, ry, rot || 0, 0, dp_PI * 2); dp_fs(ctx, fill, stroke, lw); }
function dp_circ(ctx, x, y, r, fill, stroke, lw) { dp_ell(ctx, x, y, r, r, 0, fill, stroke, lw); }
function dp_poly(ctx, p, fill, stroke, lw, open) {
  ctx.beginPath(); ctx.moveTo(p[0], p[1]);
  for (let i = 2; i < p.length; i += 2) ctx.lineTo(p[i], p[i + 1]);
  if (!open) ctx.closePath();
  dp_fs(ctx, fill, stroke, lw);
}
function dp_line(ctx, p, col, lw) { dp_poly(ctx, p, null, col || dp_OL, lw || 2, true); }
function dp_rr(ctx, x, y, w, h, r, fill, stroke, lw) {
  ctx.beginPath(); ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
  dp_fs(ctx, fill, stroke, lw);
}
function dp_star(ctx, x, y, r, fill, stroke, lw, n, inner, rot) {
  n = n || 5; inner = inner || 0.48; rot = rot == null ? -dp_PI / 2 : rot;
  ctx.beginPath();
  for (let i = 0; i < n * 2; i++) {
    const a = rot + i * dp_PI / n, rr = i % 2 ? r * inner : r;
    i ? ctx.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr) : ctx.moveTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr);
  }
  ctx.closePath(); dp_fs(ctx, fill, stroke, lw);
}
function dp_heart(ctx, x, y, s, fill, stroke, lw) {
  ctx.beginPath(); ctx.moveTo(x, y + s * 0.95);
  ctx.bezierCurveTo(x - s * 1.35, y + s * 0.05, x - s * 0.95, y - s * 1.05, x, y - s * 0.38);
  ctx.bezierCurveTo(x + s * 0.95, y - s * 1.05, x + s * 1.35, y + s * 0.05, x, y + s * 0.95);
  ctx.closePath(); dp_fs(ctx, fill, stroke, lw);
}
function dp_spark(ctx, x, y, r, col) { // 4-ramienna iskierka
  ctx.beginPath(); ctx.moveTo(x, y - r);
  ctx.quadraticCurveTo(x, y, x + r, y); ctx.quadraticCurveTo(x, y, x, y + r);
  ctx.quadraticCurveTo(x, y, x - r, y); ctx.quadraticCurveTo(x, y, x, y - r);
  ctx.fillStyle = col || '#fff'; ctx.fill();
}
function dp_note(ctx, x, y, col) { // nutka
  dp_ell(ctx, x, y, 3.2, 2.5, -0.4, col, dp_OL, 1.3);
  dp_line(ctx, [x + 2.8, y - 0.8, x + 2.8, y - 11, x + 7, y - 8], dp_OL, 1.6);
}
function dp_hand(ctx, x, y, t) {
  dp_ell(ctx, x, y, 5.4, 4.8, 0, t, dp_OL, 2.2);
  dp_ell(ctx, x - 1.6, y - 1.7, 1.8, 1.1, -0.5, 'rgba(255,255,255,0.6)', 0);
}

/* ---------- wzory na ciele (rysowane z clipem ciała) ---------- */
function dp_bands(ctx, cols, y0, h) { for (let i = 0; i < cols.length; i++) { ctx.fillStyle = cols[i]; ctx.fillRect(-45, y0 + i * h, 90, h + 0.6); } }
function dp_dots(ctx, col, r, step, ox, oy) {
  ctx.fillStyle = col; ctx.beginPath();
  for (let y = -24 + (oy || 0), row = 0; y < 44; y += step, row++)
    for (let x = -44 + (ox || 0) + (row % 2) * step / 2; x < 44; x += step) { ctx.moveTo(x + r, y); ctx.arc(x, y, r, 0, dp_PI * 2); }
  ctx.fill();
}
function dp_lowerBand(ctx, y, col) { ctx.fillStyle = col; ctx.fillRect(-45, y, 90, 50); }

/* ---------- ciało ---------- */
const dp_CRIMP = (function () {
  const p = [], n = 11;
  for (let i = 0; i < n; i++) { const a = dp_PI * (1.07 + 0.86 * i / (n - 1)); p.push([Math.cos(a) * 37, 24 + Math.sin(a) * 39, a]); }
  return p;
})();
function dp_bodyPath(ctx) {
  ctx.beginPath();
  ctx.ellipse(0, 24, 38, 40, 0, dp_PI, dp_PI * 2);
  ctx.bezierCurveTo(38, 35, 31, 40, 0, 40);
  ctx.bezierCurveTo(-31, 40, -38, 35, -38, 24);
  ctx.closePath();
}
function dp_crimps(ctx, fill, stroke) {
  ctx.beginPath();
  for (const q of dp_CRIMP) { ctx.moveTo(q[0] + 6, q[1]); ctx.arc(q[0], q[1], 6, 0, dp_PI * 2); }
  ctx.lineWidth = 4.6; ctx.strokeStyle = stroke; ctx.stroke();
  ctx.fillStyle = fill; ctx.fill();
}
function dp_pleats(ctx, col) {
  ctx.beginPath();
  for (let i = 0; i < dp_CRIMP.length - 1; i++) {
    const a = (dp_CRIMP[i][2] + dp_CRIMP[i + 1][2]) / 2, c = Math.cos(a), s = Math.sin(a);
    ctx.moveTo(c * 37.6, 24 + s * 39.6); ctx.quadraticCurveTo(c * 35 + 1.2, 24 + s * 37, c * 33, 24 + s * 35);
  }
  ctx.strokeStyle = col; ctx.lineWidth = 1.5; ctx.stroke();
}

/* ---------- twarz ---------- */
function dp_eye(ctx, x, y, t, f, side) {
  const D = dp_INK;
  if (t === 'n' || t === 'big') {
    const k = t === 'big' ? 1.2 : 1;
    dp_ell(ctx, x, y, 4.7 * k, 5.8 * k, 0, D, 0);
    if (f.iris) dp_ell(ctx, x, y + 2.7 * k, 3.3 * k, 2.4 * k, 0, f.iris, 0);
    dp_circ(ctx, x - 1.6 * k, y - 2.3 * k, 2.0 * k, '#fff', 0);
    dp_circ(ctx, x + 1.8 * k, y + 2.0 * k, 0.95 * k, '#fff', 0);
    if (f.lashes) { ctx.beginPath(); ctx.moveTo(x + side * 4.0, y - 3.4); ctx.lineTo(x + side * 6.9, y - 5.8); ctx.moveTo(x + side * 4.7, y - 1.0); ctx.lineTo(x + side * 7.8, y - 2.2); dp_st(ctx, D, 1.5); }
  } else if (t === 'h') { ctx.beginPath(); ctx.arc(x, y + 2.8, 4.4, dp_PI * 1.15, dp_PI * 1.85); dp_st(ctx, D, 2.4); }
  else if (t === 'c') {
    ctx.beginPath(); ctx.arc(x, y - 1.6, 4.3, dp_PI * 0.12, dp_PI * 0.88); dp_st(ctx, D, 2.4);
    if (f.lashes) { ctx.beginPath(); ctx.moveTo(x + side * 3.8, y + 0.6); ctx.lineTo(x + side * 6.4, y + 2.2); dp_st(ctx, D, 1.5); }
  } else if (t === 'star') { dp_star(ctx, x, y, 6.4, '#ffd23f', D, 1.5); dp_circ(ctx, x - 1.4, y - 1.4, 1.2, '#fff', 0); }
  else if (t === 'heart') { dp_heart(ctx, x, y, 5.8, '#ff4f8b', D, 1.4); dp_circ(ctx, x - 2.1, y - 1.9, 1.2, '#fff', 0); }
  else if (t === 'spiral') {
    ctx.beginPath();
    for (let i = 0; i <= 30; i++) { const a = i * 0.45 * side, r = 0.23 * i, px = x + Math.cos(a) * r, py = y + Math.sin(a) * r; i ? ctx.lineTo(px, py) : ctx.moveTo(px, py); }
    dp_st(ctx, D, 1.7);
  } else if (t === 'x') { ctx.beginPath(); ctx.moveTo(x + side * 3, y - 3.6); ctx.lineTo(x - side * 2.6, y); ctx.lineTo(x + side * 3, y + 3.6); dp_st(ctx, D, 2.4); }
  else if (t === 'pw') { dp_circ(ctx, x, y, 4.8, '#ffffff', 0); dp_circ(ctx, x + side * 0.6, y + 0.6, 3.2, D, 0); dp_circ(ctx, x - 0.6, y - 0.8, 1.2, '#fff', 0); }
  else if (t === 'dot') { dp_circ(ctx, x, y, 3.1, D, 0); dp_circ(ctx, x - 1, y - 1.1, 1, '#fff', 0); }
}
function dp_mouth(ctx, x, y, t, f) {
  const D = f.mc || dp_INK, R = '#8a2f45', P = '#ff8fa8';
  ctx.lineCap = 'round';
  if (t === 's') { ctx.beginPath(); ctx.arc(x, y - 2.2, 3.4, dp_PI * 0.18, dp_PI * 0.82); dp_st(ctx, D, 2.1); }
  else if (t === 'cat') {
    ctx.beginPath(); ctx.arc(x - 2.5, y - 1.4, 2.5, dp_PI * 0.05, dp_PI * 0.95); dp_st(ctx, D, 1.9);
    ctx.beginPath(); ctx.arc(x + 2.5, y - 1.4, 2.5, dp_PI * 0.05, dp_PI * 0.95); dp_st(ctx, D, 1.9);
  } else if (t === 'open' || t === 'grin') {
    const w = t === 'grin' ? 6 : 4.6, d = t === 'grin' ? 6.5 : 5.6;
    const path = () => { ctx.beginPath(); ctx.moveTo(x - w, y - 2); ctx.bezierCurveTo(x - w * 0.95, y + d, x + w * 0.95, y + d, x + w, y - 2); ctx.closePath(); };
    path(); ctx.fillStyle = R; ctx.fill();
    ctx.save(); path(); ctx.clip();
    if (t === 'grin') { ctx.fillStyle = '#fff'; ctx.fillRect(x - w, y - 2.5, w * 2, 2.6); }
    dp_ell(ctx, x, y + 3.8, w * 0.72, 2.3, 0, P, 0);
    ctx.restore(); path(); dp_st(ctx, D, 1.8);
  } else if (t === 'o') { dp_ell(ctx, x, y, 2.6, 3.2, 0, R, D, 1.7); }
  else if (t === 'tongue') {
    dp_ell(ctx, x + 1.3, y + 1.4, 2.5, 3.1, 0, P, D, 1.3);
    ctx.beginPath(); ctx.arc(x, y - 2.4, 3.8, dp_PI * 0.14, dp_PI * 0.86); dp_st(ctx, D, 2.1);
  } else if (t === 'flat') { dp_line(ctx, [x - 3, y, x + 3, y], D, 2); }
  else if (t === 'wavy') { dp_line(ctx, [x - 5, y, x - 2.5, y - 1.6, x, y, x + 2.5, y - 1.6, x + 5, y], D, 1.8); }
  else if (t === 'teeth') {
    dp_rr(ctx, x - 2.4, y - 0.6, 4.8, 3.6, 0.8, '#fff', D, 1.2);
    dp_line(ctx, [x, y - 0.6, x, y + 3], D, 1);
    ctx.beginPath(); ctx.arc(x - 2.5, y - 1.4, 2.5, dp_PI * 0.05, dp_PI * 0.95); dp_st(ctx, D, 1.9);
    ctx.beginPath(); ctx.arc(x + 2.5, y - 1.4, 2.5, dp_PI * 0.05, dp_PI * 0.95); dp_st(ctx, D, 1.9);
  }
}
function dp_face(ctx, f) {
  const y = f.y != null ? f.y : 13, dx = f.dx || 12.5;
  if (f.blush !== 0) { const bc = f.blushC || 'rgba(255,105,145,0.5)'; dp_ell(ctx, -22, y + 8, 5, 3, 0, bc, 0); dp_ell(ctx, 22, y + 8, 5, 3, 0, bc, 0); }
  ctx.lineCap = 'round';
  if (f.eyes !== 'none') {
    dp_eye(ctx, -dx, y, f.eyeL || f.eyes || 'n', f, -1);
    dp_eye(ctx, dx, y, f.eyeR || f.eyes || 'n', f, 1);
  }
  if (f.brows) {
    ctx.beginPath();
    if (f.brows === 'det') { ctx.moveTo(-dx - 4.5, y - 10); ctx.lineTo(-dx + 3.5, y - 8); ctx.moveTo(dx + 4.5, y - 10); ctx.lineTo(dx - 3.5, y - 8); }
    else { ctx.moveTo(-dx - 4, y - 8.5); ctx.quadraticCurveTo(-dx, y - 12, -dx + 4, y - 8.5); ctx.moveTo(dx - 4, y - 8.5); ctx.quadraticCurveTo(dx, y - 12, dx + 4, y - 8.5); }
    dp_st(ctx, dp_INK, 1.8);
  }
  if (f.mouth !== 'none') dp_mouth(ctx, f.mx || 0, y + 8.5, f.mouth || 's', f);
}

/* ---------- składanie postaci ----------
   spec: { tint, crimp, noCrimp, flip, back, pattern, under, face, deco, hold, arms:[[x,y]|null,..], top }
   Każda funkcja dostaje (ctx, tint). */
function dp_render(ctx, s) {
  const t = s.tint || '#fff4e2';
  dp_ell(ctx, 0, 42, 31, 4.5, 0, 'rgba(70,40,50,0.14)', 0);
  ctx.save();
  if (s.flip) { ctx.translate(0, 11); ctx.rotate(dp_PI); ctx.translate(0, -11); }
  ctx.lineJoin = 'round'; ctx.lineCap = 'round';
  if (s.back) s.back(ctx, t);
  if (!s.noCrimp) dp_crimps(ctx, s.crimp || dp_mix(t, '#d9a071', 0.2), dp_OL);
  dp_bodyPath(ctx);
  ctx.fillStyle = t; ctx.fill();
  ctx.save(); ctx.clip();
  if (s.pattern) s.pattern(ctx, t);
  const g = ctx.createRadialGradient(-13, 4, 2, 0, 16, 52);
  g.addColorStop(0, 'rgba(255,255,255,0.55)'); g.addColorStop(0.32, 'rgba(255,255,255,0)');
  g.addColorStop(0.78, 'rgba(120,60,50,0.05)'); g.addColorStop(1, 'rgba(120,60,50,0.26)');
  ctx.fillStyle = g; ctx.fillRect(-40, -18, 80, 60);
  ctx.restore();
  dp_bodyPath(ctx); dp_st(ctx, dp_OL, 2.4);
  if (!s.noCrimp) dp_pleats(ctx, dp_mix(t, '#7a4a3a', 0.3));
  dp_ell(ctx, -21, 3, 6.5, 3.2, -0.75, 'rgba(255,255,255,0.7)', 0);
  if (s.under) s.under(ctx, t);
  if (s.face !== null) dp_face(ctx, s.face || {});
  if (s.deco) s.deco(ctx, t);
  if (s.hold) s.hold(ctx, t);
  if (s.arms) for (const a of s.arms) if (a) dp_hand(ctx, a[0], a[1], s.handTint || t);
  if (s.top) s.top(ctx, t);
  ctx.restore();
}

function drawDumpling(ctx, size, cat, v) {
  const fn = dp_REG[cat | 0];
  const s = fn ? (fn(v | 0) || {}) : {};
  ctx.save();
  ctx.translate(size / 2, size / 2 + size * 0.02);
  ctx.scale(size / 100, size / 100);
  dp_render(ctx, s);
  ctx.restore();
}

function drawDumplingSilhouette(ctx, size) {
  ctx.save();
  ctx.translate(size / 2, size / 2 + size * 0.02);
  ctx.scale(size / 100, size / 100);
  ctx.lineJoin = 'round'; ctx.lineCap = 'round';
  dp_ell(ctx, 0, 42, 31, 4.5, 0, 'rgba(60,60,90,0.12)', 0);
  dp_crimps(ctx, '#b3b7c6', '#9095a7');
  dp_bodyPath(ctx); dp_fs(ctx, '#bfc3d0', '#9095a7', 2.4);
  dp_pleats(ctx, '#a3a8b8');
  ctx.font = 'bold 42px Arial, Helvetica, sans-serif';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.lineWidth = 5; ctx.strokeStyle = '#9095a7'; ctx.strokeText('?', 0, 15);
  ctx.fillStyle = '#ffffff'; ctx.fillText('?', 0, 15);
  ctx.restore();
}

/* ===================== KATEGORIE ===================== */
/* wspólne akcesoria */
function dp_peakCap(ctx, col, band, badge) {
  dp_poly(ctx, [-23, -11, -30, -29, 30, -29, 23, -11], col, dp_OL, 2.3);
  dp_ell(ctx, 0, -29, 31, 6.5, 0, dp_mix(col, '#ffffff', 0.15), dp_OL, 2.3);
  dp_rr(ctx, -24, -17, 48, 6.5, 2.5, band, dp_OL, 2);
  ctx.beginPath(); ctx.ellipse(0, -10.5, 25, 6, 0, 0, dp_PI); ctx.closePath(); dp_fs(ctx, '#2e2a3a', dp_OL, 2);
  if (badge) dp_star(ctx, 0, -24, 5.6, badge, dp_OL, 1.4);
}
function dp_crown(ctx, x, y, w, h, col, gems) {
  const l = x - w / 2, r = x + w / 2;
  const tips = [[l, y - h], [x - w / 4, y - h * 0.6], [x, y - h * 1.12], [x + w / 4, y - h * 0.6], [r, y - h]];
  ctx.beginPath(); ctx.moveTo(l, y);
  for (const p of tips) ctx.lineTo(p[0], p[1]);
  ctx.lineTo(r, y); ctx.closePath(); dp_fs(ctx, col, dp_OL, 2.2);
  dp_rr(ctx, l - 1, y - 5, w + 2, 6, 2, dp_mix(col, '#c98a00', 0.25), dp_OL, 1.8);
  for (const p of tips) dp_circ(ctx, p[0], p[1], 2.4, '#fff7c2', dp_OL, 1.3);
  if (gems) for (let i = 0; i < gems.length; i++) dp_circ(ctx, x + (i - (gems.length - 1) / 2) * (w / gems.length), y - 2, 2.1, gems[i], dp_OL, 1.1);
  ctx.beginPath(); ctx.moveTo(l + 3, y - h + 5); ctx.lineTo(l + 3, y - 7); dp_st(ctx, 'rgba(255,255,255,0.6)', 1.6);
}
function dp_rose(ctx, x, y, r, col) {
  dp_circ(ctx, x, y, r, col, dp_OL, 1.4);
  ctx.beginPath(); ctx.arc(x, y, r * 0.55, 0.3, 5.2); ctx.moveTo(x + r * 0.2, y); ctx.arc(x, y, r * 0.2, 0, 4.5);
  dp_st(ctx, dp_mix(col, '#8a2f45', 0.45), 1.1);
}
function dp_leaf(ctx, x, y, r, rot, col) { dp_ell(ctx, x, y, r, r * 0.45, rot, col || '#7cc96b', dp_OL, 1.3); }
function dp_shades(ctx, col, heart) { // okulary przeciwsłoneczne na oczach
  const c = col || '#2e2a3a';
  for (const s of [-1, 1]) {
    if (heart) dp_heart(ctx, s * 12.5, 13.5, 7.8, c, dp_OL, 1.8);
    else dp_rr(ctx, s * 12.5 - 7.5, 8, 15, 11, 4.5, c, dp_OL, 1.8);
    dp_line(ctx, [s * 12.5 - 4, 11.5, s * 12.5 - 1, 9.5], 'rgba(255,255,255,0.75)', 1.6);
  }
  dp_line(ctx, [-5, 11, 5, 11], dp_OL, 2);
  dp_line(ctx, [-20, 11, -30, 8], dp_OL, 1.8); dp_line(ctx, [20, 11, 30, 8], dp_OL, 1.8);
}
function dp_domeCap(ctx, col, band, ry) { // czapka-kopułka na czubku
  ctx.beginPath(); ctx.ellipse(0, -7, 32, ry || 23, 0, dp_PI, dp_PI * 2); ctx.closePath(); dp_fs(ctx, col, dp_OL, 2.3);
  dp_rr(ctx, -34, -10, 68, 6.5, 3.2, band, dp_OL, 2);
  dp_ell(ctx, -13, -19, 7, 3.2, -0.55, 'rgba(255,255,255,0.35)', 0);
}

/* 1. Wojskowe — zabawkowe żołnierzyki, bez broni */
dp_REG[0] = function (v) {
  if (v === 0) return { tint: '#f6f1da', arms: [[-40, 30], [27, 1]], face: { mouth: 'open' },
    top: (c) => { dp_helmet(c); } };
  if (v === 1) return { tint: '#fff0d6', face: { brows: 'det' },
    deco: (c) => { for (const [x, cs] of [[-26, ['#ff6b8a', '#5aa0ff']], [-17, ['#ffd23f', '#3fbf7f']]]) {
      dp_rr(c, x - 3, 25, 3, 5.5, 0.5, cs[0], 0); dp_rr(c, x, 25, 3, 5.5, 0.5, cs[1], 0); dp_rr(c, x - 3, 25, 6, 5.5, 1, null, dp_OL, 1.2);
      dp_circ(c, x, 33, 3.4, '#ffd23f', dp_OL, 1.3); dp_star(c, x, 33, 1.8, '#fff3a8', 0); } },
    top: (c) => dp_peakCap(c, '#6f8f45', '#4a6230', '#ffd23f') };
  if (v === 2) return { tint: '#c4d89c', face: { eyeR: 'h', mouth: 'grin', blush: 0 },
    pattern: (c) => { const cs = ['#8fab63', '#6b8a45', '#d8c895'];
      [[-26, -2, 10, 6, 0.4], [10, -9, 11, 6, -0.3], [26, 12, 8, 7, 0.8], [-12, 31, 12, 6, 0.1], [20, 33, 10, 5, -0.5], [-31, 20, 6, 9, 0.2], [2, 4, 7, 4, 0.9], [-4, -14, 8, 4, 0.2]]
        .forEach((b, i) => dp_ell(c, b[0], b[1], b[2], b[3], b[4], cs[i % 3], 0)); },
    deco: (c) => { for (const s of [-1, 1]) { dp_line(c, [s * 19, 20, s * 26, 19], '#4f6b33', 2); dp_line(c, [s * 19, 23.5, s * 26, 22.5], '#4f6b33', 2); } },
    top: (c) => { dp_ell(c, 5, -17, 29, 9.5, -0.12, '#c2416b', dp_OL, 2.3); dp_circ(c, 7, -26, 2.6, '#a83258', dp_OL, 1.5);
      dp_ell(c, 5, -11.5, 27, 3.5, -0.12, '#a83258', dp_OL, 1.8); dp_star(c, -12, -16, 4.2, '#ffd23f', dp_OL, 1.2); } };
  if (v === 3) return { tint: '#f7efd8', face: { eyes: 'none', mouth: 'o' }, arms: [[-22, 22], [22, 22]],
    hold: (c) => { dp_rr(c, -20, 1, 15, 15, 4.5, '#4c5c4a', dp_OL, 2); dp_rr(c, 5, 1, 15, 15, 4.5, '#4c5c4a', dp_OL, 2);
      dp_rr(c, -6, 5, 12, 6, 2, '#3a4738', dp_OL, 1.6);
      for (const x of [-12.5, 12.5]) { dp_circ(c, x, 8.5, 5, '#a7dcff', dp_OL, 1.6); dp_spark(c, x - 1.8, 6.6, 2.4, '#fff'); } },
    top: (c) => { dp_ell(c, 0, -10, 37, 7, 0, '#9a8a55', dp_OL, 2.2);
      c.beginPath(); c.ellipse(0, -11, 22, 16, 0, dp_PI, dp_PI * 2); c.closePath(); dp_fs(c, '#b3a46a', dp_OL, 2.2);
      dp_rr(c, -22, -15, 44, 4.5, 1.5, '#6e6236', dp_OL, 1.5);
      dp_leaf(c, -15, -24, 7, -0.9, '#7cc96b'); dp_leaf(c, -7, -29, 6.5, -1.4, '#5fae56'); dp_leaf(c, 16, -22, 7, 0.8, '#8fd67a'); } };
  return { tint: '#fff3e3', arms: [[-40, 30], [40, 28]], face: { eyes: 'h', mouth: 'open' },
    deco: (c) => { dp_circ(c, 0, 31, 1.9, '#ffd23f', dp_OL, 1.1); dp_circ(c, 0, 36.5, 1.9, '#ffd23f', dp_OL, 1.1); },
    hold: (c) => { dp_line(c, [41, 30, 44, -40], dp_OL, 4.4); dp_line(c, [41, 30, 44, -40], '#c99059', 2.4);
      c.beginPath(); c.moveTo(44, -40); c.quadraticCurveTo(34, -45, 22, -40); c.lineTo(22, -26); c.quadraticCurveTo(34, -31, 44, -26); c.closePath(); dp_fs(c, '#ff9cc6', dp_OL, 2);
      dp_heart(c, 33, -33, 4, '#ff4f8b', dp_OL, 1.1); dp_circ(c, 44, -41, 2.2, '#ffd23f', dp_OL, 1.2); },
    top: (c) => { dp_poly(c, [-17, -12, -15, -38, 15, -38, 17, -12], '#e8476a', dp_OL, 2.3);
      dp_ell(c, 0, -38, 15, 3.6, 0, '#c8304f', dp_OL, 1.8); dp_rr(c, -18, -18, 36, 5, 2, '#ffd23f', dp_OL, 1.6);
      dp_star(c, 0, -28, 5, '#ffd23f', dp_OL, 1.3);
      c.beginPath(); c.ellipse(0, -11.5, 19, 4.5, 0, 0, dp_PI); c.closePath(); dp_fs(c, '#2e2a3a', dp_OL, 1.8);
      dp_ell(c, 0, -43.5, 5, 5.5, 0, '#ffffff', dp_OL, 1.6); dp_ell(c, 1.5, -44.5, 2, 2.4, 0, '#ffc2dd', 0); } };
};
function dp_helmet(c) { // pomocnik dla Żołnierza
  c.beginPath(); c.ellipse(0, -8, 31, 27, 0, dp_PI, dp_PI * 2); c.closePath(); dp_fs(c, '#86a856', dp_OL, 2.4);
  dp_rr(c, -35, -11, 70, 7, 3.5, '#5f7f3a', dp_OL, 2.2);
  dp_ell(c, -12, -24, 8, 3.5, -0.55, 'rgba(255,255,255,0.35)', 0);
  dp_heart(c, 6, -21, 4.6, '#ff7aa8', dp_OL, 1.2);
}

/* 2. Szpitalne — bez czerwonego krzyża (serduszka) */
dp_REG[1] = function (v) {
  if (v === 0) return { tint: '#eef6ff', face: {},
    deco: (c) => { for (const s of [-1, 1]) dp_circ(c, s * 12.5, 13, 7.4, 'rgba(255,255,255,0.15)', '#6d7fc0', 1.8); dp_line(c, [-5.3, 12, 5.3, 12], '#6d7fc0', 1.8);
      c.beginPath(); c.moveTo(-27, 17); c.bezierCurveTo(-26, 40, 16, 41, 20, 31); c.moveTo(27, 17); c.quadraticCurveTo(29, 27, 20, 31);
      dp_st(c, dp_OL, 4.2); c.beginPath(); c.moveTo(-27, 17); c.bezierCurveTo(-26, 40, 16, 41, 20, 31); c.moveTo(27, 17); c.quadraticCurveTo(29, 27, 20, 31); dp_st(c, '#ff7aa8', 2.4);
      dp_circ(c, 20, 31, 4.6, '#dfe5ee', dp_OL, 1.8); dp_circ(c, 20, 31, 2.2, '#b8c2d2', 0); },
    top: (c) => { c.beginPath(); c.ellipse(0, 24, 38.5, 40.5, 0, dp_PI * 1.22, dp_PI * 1.78); dp_st(c, dp_OL, 5.6); c.beginPath(); c.ellipse(0, 24, 38.5, 40.5, 0, dp_PI * 1.22, dp_PI * 1.78); dp_st(c, '#9fb3c8', 3.2);
      dp_circ(c, 0, -18, 10, '#e6eef6', dp_OL, 2.2); dp_circ(c, 0, -18, 6.6, '#cfe6ff', dp_OL, 1.2); dp_circ(c, 0, -18, 1.8, '#7d8fa3', 0); dp_spark(c, -3, -21, 3, '#fff'); } };
  if (v === 1) return { tint: '#ffe3ec', face: { iris: '#ff7aa8', lashes: 1, mouth: 'cat' },
    back: (c) => { dp_ell(c, -38, 6, 6.5, 10, 0.35, '#c98a5a', dp_OL, 2); dp_ell(c, 38, 6, 6.5, 10, -0.35, '#c98a5a', dp_OL, 2);
      dp_circ(c, -35, -3, 3, '#ff7aa8', dp_OL, 1.3); dp_circ(c, 35, -3, 3, '#ff7aa8', dp_OL, 1.3); },
    deco: (c) => dp_heart(c, -22, 31, 3.8, '#ff5c93', dp_OL, 1.2),
    top: (c) => { dp_poly(c, [-20, -11, -17, -29, 17, -29, 20, -11], '#ffffff', dp_OL, 2.2); dp_line(c, [-17, -29, 0, -24, 17, -29], '#e8d8e0', 1.4);
      dp_rr(c, -21, -15, 42, 5, 2, '#ff9cc0', dp_OL, 1.6); dp_heart(c, 0, -21, 5, '#ff5c93', dp_OL, 1.3); } };
  if (v === 2) return { tint: '#d7f3ec', face: { iris: '#3fb5a5', brows: 'up', mouth: 'none' },
    deco: (c) => { dp_line(c, [-14, 21, -31, 12], '#ffffff', 1.6); dp_line(c, [14, 21, 31, 12], '#ffffff', 1.6);
      dp_rr(c, -14, 19, 28, 11, 4, '#cfe8ff', dp_OL, 1.8); dp_line(c, [-10, 23, 10, 23], '#9cc4e6', 1.3); dp_line(c, [-10, 26.5, 10, 26.5], '#9cc4e6', 1.3); },
    top: (c) => { dp_domeCap(c, '#5cc0b4', '#45a89c', 22); for (const p of [[-18, -14], [-6, -22], [8, -19], [19, -12], [0, -12]]) dp_circ(c, p[0], p[1], 1.8, '#ffffff', 0); } };
  if (v === 3) return { tint: '#fff6ea', face: { brows: 'up', mouth: 'o', blushC: 'rgba(255,80,115,0.6)' },
    deco: (c) => { for (const r of [0.65, -0.65]) { c.save(); c.translate(-23, 22); c.rotate(r); dp_rr(c, -6, -2, 12, 4, 1.5, '#ffd9a8', dp_OL, 1.2); c.restore(); }
      dp_line(c, [3, 22.5, 18, 29], dp_OL, 4.6); dp_line(c, [3, 22.5, 18, 29], '#ffffff', 2.6); dp_circ(c, 18, 29, 2, '#ff5c7a', dp_OL, 1); },
    top: (c) => { c.save(); c.translate(0, -8); c.rotate(-0.16); dp_rr(c, -37, -6, 74, 11, 5, '#ffffff', dp_OL, 2.2);
      dp_line(c, [-28, -2, -20, 2], '#e4e4ee', 1.2); dp_line(c, [-6, -2, 2, 2], '#e4e4ee', 1.2); dp_line(c, [14, -2, 22, 2], '#e4e4ee', 1.2);
      dp_ell(c, 36, -6, 5, 3.5, -0.6, '#ffffff', dp_OL, 1.6); dp_ell(c, 37, 3, 5, 3.5, 0.6, '#ffffff', dp_OL, 1.6); c.restore(); } };
  return { tint: '#ffe6cc', face: { brows: 'det', mouth: 'open' }, arms: [[-40, 30], [35, 19]],
    pattern: (c) => { dp_lowerBand(c, 27, '#ff9a52'); dp_bands(c, ['#fff27a', '#e8e8f0', '#fff27a'], 30, 1.6); },
    hold: (c) => { dp_rr(c, 30, 16, 12, 8, 3, null, dp_OL, 2.4); dp_rr(c, 24, 21, 24, 18, 4, '#ffffff', dp_OL, 2.2); dp_heart(c, 36, 30, 5, '#ff5c93', dp_OL, 1.3); },
    top: (c) => { dp_domeCap(c, '#ff9a52', '#e87a35', 19); dp_heart(c, 0, -16, 4.5, '#ffffff', dp_OL, 1.2); } };
};

/* 3. Policyjne — ogólne czapki z gwiazdką, bez prawdziwych insygniów */
dp_REG[2] = function (v) {
  if (v === 0) return { tint: '#e4efff', face: { brows: 'det' },
    deco: (c) => { dp_poly(c, [-28, 26, -16, 26, -16, 32, -22, 37.5, -28, 32], '#ffd23f', dp_OL, 1.5); dp_star(c, -22, 30.5, 2.8, '#fff3a8', 0); },
    top: (c) => dp_peakCap(c, '#34508f', '#22346a', '#ffd23f') };
  if (v === 1) return { tint: '#ffe3ef', face: { iris: '#ff7aa8', lashes: 1, mouth: 'o' },
    hold: (c) => { c.beginPath(); c.moveTo(14, 26); c.quadraticCurveTo(16, 36, 26, 34); dp_st(c, '#ff7aa8', 1.6);
      dp_rr(c, 2, 19, 12, 5.6, 2.6, '#ffd23f', dp_OL, 1.6); dp_circ(c, 14, 23.5, 4, '#ffd23f', dp_OL, 1.6); dp_circ(c, 14, 23.5, 1.4, dp_OL, 0);
      c.beginPath(); c.arc(17, 18, 6, -1.2, -0.3); c.moveTo(19.5, 11.5); c.arc(17, 18, 10, -1.2, -0.3); dp_st(c, '#7aa0ff', 1.5); },
    top: (c) => { dp_peakCap(c, '#5a78c4', '#ff8fbf', '#ffd23f');
      dp_poly(c, [26, -24, 18, -29, 18, -19], '#ff7aa8', dp_OL, 1.4); dp_poly(c, [26, -24, 34, -29, 34, -19], '#ff7aa8', dp_OL, 1.4); dp_circ(c, 26, -24, 2.4, '#ff4f8b', dp_OL, 1.2); } };
  if (v === 2) return { tint: '#fff3e6', face: { mouth: 'grin' }, arms: [[-40, 30], [40, 27]],
    pattern: (c) => { dp_lowerBand(c, 26, '#d9f24a'); dp_bands(c, ['#f0f0f8'], 30.5, 3.4); },
    deco: (c) => dp_shades(c),
    hold: (c) => { dp_line(c, [40, 27, 40, -5], dp_OL, 4.6); dp_line(c, [40, 27, 40, -5], '#ffffff', 2.6);
      dp_circ(c, 40, -13, 9, '#ffffff', dp_OL, 2.2); dp_circ(c, 40, -13, 6.4, null, '#ff4f6d', 3); dp_circ(c, 40, -13, 2.2, '#3fbf7f', 0); },
    top: (c) => dp_peakCap(c, '#ffffff', '#34508f', '#ffd23f') };
  if (v === 3) return { tint: '#f6ead6', face: { brows: 'up', mouth: 'cat' }, arms: [[-40, 30], [33, 35]],
    hold: (c) => { dp_line(c, [21, 23, 33, 35], dp_OL, 6.4); dp_line(c, [21, 23, 33, 35], '#a8703f', 4);
      c.save(); c.beginPath(); c.arc(13.5, 14, 10, 0, dp_PI * 2); c.clip();
      c.fillStyle = 'rgba(200,235,255,0.55)'; c.fillRect(2, 2, 24, 24);
      dp_ell(c, 12.5, 13.5, 6.8, 8.2, 0, dp_INK, 0); dp_circ(c, 10, 10, 2.8, '#fff', 0); dp_circ(c, 15, 17, 1.3, '#fff', 0); c.restore();
      dp_circ(c, 13.5, 14, 10, null, '#c9a23a', 2.6); dp_circ(c, 13.5, 14, 11.4, null, dp_OL, 1.2); dp_spark(c, 8, 8, 2.6, '#fff'); },
    top: (c) => { dp_ell(c, 0, -11, 36, 6.5, 0, '#a7774f', dp_OL, 2.2);
      c.beginPath(); c.moveTo(-20, -11); c.bezierCurveTo(-23, -36, 23, -36, 20, -11); c.closePath(); dp_fs(c, '#b8865a', dp_OL, 2.2);
      dp_line(c, [-6, -28, 0, -24, 6, -28], '#8a5f3c', 1.6); dp_rr(c, -21, -17, 42, 5, 1.5, '#5e3f2a', dp_OL, 1.5); } };
  return { tint: '#fff1dd', face: { mouth: 'tongue' },
    under: (c) => dp_ell(c, -12.5, 12, 9.5, 9, 0.2, '#e2b07c', 0),
    deco: (c) => { dp_ell(c, 0, 17.6, 3.6, 2.5, 0, dp_INK, 0); dp_ell(c, -1, 16.9, 1.2, 0.7, 0, '#fff', 0); },
    top: (c) => { dp_ell(c, -32, 3, 8, 15, 0.45, '#b07a4f', dp_OL, 2.2); dp_ell(c, 32, 3, 8, 15, -0.45, '#b07a4f', dp_OL, 2.2);
      c.save(); c.translate(3, -10); c.rotate(0.12); c.scale(0.62, 0.62); dp_peakCap(c, '#34508f', '#22346a', '#ffd23f'); c.restore(); } };
};

/* 4. Księżniczki */
dp_REG[3] = function (v) {
  if (v === 0) return { tint: '#ffd9e8', face: { iris: '#ff7aa8', lashes: 1 },
    pattern: (c) => { c.fillStyle = '#ff9cc6'; c.beginPath(); c.moveTo(-45, 30);
      for (let x = -40; x <= 44; x += 8) c.arc(x, 30, 4, dp_PI, 0); c.lineTo(45, 50); c.lineTo(-45, 50); c.fill();
      c.save(); c.beginPath(); c.rect(-45, 29, 90, 20); c.clip(); dp_dots(c, 'rgba(255,255,255,0.85)', 1.2, 7, 0, 3); c.restore(); },
    deco: (c) => { c.save(); dp_bodyPath(c); c.clip(); c.beginPath(); for (let x = -40; x <= 44; x += 8) c.arc(x, 30, 4, dp_PI, 0); dp_st(c, '#e86aa3', 1.3); c.restore(); dp_heart(c, 0, 33, 3.2, '#ff4f8b', dp_OL, 1.1); },
    top: (c) => dp_crown(c, 0, -12, 34, 19, '#ffd23f', ['#ff5c93', '#7ad7ff', '#ff5c93']) };
  if (v === 1) return { tint: '#efe2ff', face: { eyes: 'c', lashes: 1 }, arms: [[-40, 28], null],
    back: (c) => { c.beginPath(); c.moveTo(-26, 2); c.bezierCurveTo(-44, 10, -49, 30, -48, 40); c.lineTo(48, 40); c.bezierCurveTo(49, 30, 44, 10, 26, 2); c.closePath(); dp_fs(c, '#8e5cc9', dp_OL, 2.2);
      dp_rr(c, -49, 35, 98, 7, 3.5, '#ffffff', dp_OL, 1.8); for (let x = -42; x <= 42; x += 12) dp_ell(c, x, 38.5, 1, 1.8, 0, '#2b1b24', 0); },
    hold: (c) => { dp_line(c, [-40, 30, -44, -6], dp_OL, 4.4); dp_line(c, [-40, 30, -44, -6], '#ffd23f', 2.4); dp_circ(c, -44, -10, 5, '#ff5c93', dp_OL, 1.8); dp_spark(c, -45.5, -11.5, 2.2, '#fff'); },
    top: (c) => { dp_crown(c, 0, -12, 40, 25, '#ffd23f', ['#ff3d6e', '#3d8bff', '#3fcf8e', '#ff3d6e']); } };
  if (v === 2) return { tint: '#fffaf3', face: { eyes: 'h', mouth: 'open' }, arms: [[16, 34], [30, 34]],
    back: (c) => { c.beginPath(); c.moveTo(-14, -24); c.bezierCurveTo(-40, -18, -50, 20, -47, 41); c.lineTo(47, 41); c.bezierCurveTo(50, 20, 40, -18, 14, -24); c.closePath(); dp_fs(c, 'rgba(236,228,255,0.92)', '#b9a6dc', 1.8);
      c.beginPath(); c.moveTo(-30, 0); c.quadraticCurveTo(-42, 20, -40, 38); c.moveTo(30, 0); c.quadraticCurveTo(42, 20, 40, 38); dp_st(c, '#e6ddf0', 1.3); },
    hold: (c) => { dp_leaf(c, 16, 34, 6, 0.9, '#7cc96b'); dp_leaf(c, 32, 35, 6, -0.9, '#7cc96b');
      dp_rose(c, 19, 28, 4.6, '#ff9cc0'); dp_rose(c, 28, 28, 4.6, '#ffffff'); dp_rose(c, 23.5, 22, 4.6, '#ff6b9a'); },
    top: (c) => { const a0 = dp_PI * 1.25; for (let i = 0; i < 7; i++) { const a = a0 + i * dp_PI * 0.5 / 6; const x = Math.cos(a) * 33, y = 24 + Math.sin(a) * 36;
      if (i % 2) dp_circ(c, x, y, 3.4, '#fffdf6', dp_OL, 1.2); else dp_rose(c, x, y, 4.4, i === 3 ? '#ff9cc0' : '#ffffff'); } } };
  if (v === 3) return { tint: '#fff0f6', face: { iris: '#6fa8ff', lashes: 1, mouth: 'cat' }, arms: [null, [40, 28]],
    back: (c) => { c.beginPath(); c.moveTo(-36, 36); c.bezierCurveTo(-52, 6, -34, -30, 0, -26); c.bezierCurveTo(34, -30, 52, 6, 36, 36); c.closePath(); dp_fs(c, '#ffd36e', dp_OL, 2.2); },
    hold: (c) => { dp_line(c, [40, 28, 42, -2], dp_OL, 4.2); dp_line(c, [40, 28, 42, -2], '#ff9cc6', 2.2); dp_star(c, 42, -7, 7, '#ffe14d', dp_OL, 1.8); dp_spark(c, 34, -15, 3, '#ffd23f'); },
    top: (c) => { c.beginPath(); c.moveTo(-34, 6); c.bezierCurveTo(-34, -22, 34, -22, 34, 6); c.quadraticCurveTo(26, -2, 18, 2); c.quadraticCurveTo(10, -6, 0, -2); c.quadraticCurveTo(-10, -6, -18, 2); c.quadraticCurveTo(-26, -2, -34, 6); c.closePath(); dp_fs(c, '#ffd36e', dp_OL, 2.2);
      dp_line(c, [-18, -10, -12, -4], '#f0b84a', 1.4); dp_line(c, [14, -10, 9, -4], '#f0b84a', 1.4);
      c.beginPath(); c.moveTo(0, -46); c.quadraticCurveTo(24, -40, 30, -24); dp_st(c, '#c7a3ff', 2.4);
      dp_poly(c, [-12, -15, 0, -46, 12, -15], '#ff9cc6', dp_OL, 2.2); dp_line(c, [-6, -26, 6, -30], '#ffffff', 2); dp_line(c, [-9, -19, 9, -23], '#ffffff', 2);
      dp_rr(c, -13, -18, 26, 4.5, 2, '#ffd23f', dp_OL, 1.5); dp_circ(c, 0, -46, 2.2, '#ffd23f', dp_OL, 1.2); } };
  return { tint: '#ffe6ea', face: { eyes: 'heart', mouth: 'open' },
    deco: (c) => { dp_rose(c, -26, 32, 3.4, '#ff6b9a'); dp_leaf(c, -21, 34, 3.4, 0.4, '#7cc96b'); },
    top: (c) => { const n = 9, cols = ['#ff5c8a', '#ff9cc0', '#fff0a8'];
      for (let i = 0; i < n; i++) { const a = dp_PI * (1.13 + 0.74 * i / (n - 1)); dp_leaf(c, Math.cos(a + 0.05) * 37, 24 + Math.sin(a + 0.05) * 40, 5, a + dp_PI / 2, '#6cc56b'); }
      for (let i = 0; i < n; i++) { const a = dp_PI * (1.13 + 0.74 * i / (n - 1)); dp_rose(c, Math.cos(a) * 35, 24 + Math.sin(a) * 38, 5.4, cols[i % 3]); } } };
};

/* 5. Kolorowe */
dp_REG[4] = function (v) {
  if (v === 0) return { tint: '#ffffff', face: { eyes: 'h', mouth: 'open' },
    pattern: (c) => dp_bands(c, ['#ff8a9a', '#ffb36b', '#ffe66b', '#8fe08a', '#7ac8ff', '#b79bff'], -22, 10.4),
    deco: (c) => { dp_spark(c, -28, -4, 3.4, '#fff'); dp_spark(c, 27, 30, 2.8, '#fff'); } };
  if (v === 1) return { tint: '#ffffff', face: { mouth: 'tongue' },
    pattern: (c) => { const cs = ['#ffc2dd', '#c9f2e3', '#fff1a8', '#dccbff']; c.save(); c.rotate(-0.6);
      for (let i = 0; i < 16; i++) { c.fillStyle = cs[i % 4]; c.fillRect(-72 + i * 9, -70, 9.2, 140); } c.restore(); } };
  if (v === 2) return { tint: '#bfe6ff', face: { eyeR: 'h', mouth: 'cat' },
    pattern: (c) => { dp_dots(c, '#ffffff', 3.2, 12); dp_dots(c, '#ff9cc6', 2, 12, 6, 6); },
    top: (c) => { dp_ell(c, -10, -20, 10, 6.5, 0.35, '#ff5c93', dp_OL, 2); dp_ell(c, 10, -20, 10, 6.5, -0.35, '#ff5c93', dp_OL, 2);
      dp_circ(c, 0, -19, 4, '#ff3d7f', dp_OL, 1.8); for (const p of [[-13, -21], [-7, -18], [8, -22], [13, -18]]) dp_circ(c, p[0], p[1], 1.4, '#ffffff', 0); } };
  if (v === 3) return { tint: '#c6ff4d', crimp: '#a8f03a', face: { eyes: 'star', mouth: 'grin' },
    back: (c) => { const g = c.createRadialGradient(0, 12, 24, 0, 12, 50); g.addColorStop(0, 'rgba(255,60,200,0.55)'); g.addColorStop(1, 'rgba(255,60,200,0)');
      c.fillStyle = g; c.fillRect(-50, -38, 100, 88); },
    pattern: (c) => { dp_line(c, [-40, 30, -28, 24, -16, 30, -4, 24, 8, 30, 20, 24, 32, 30, 44, 24], '#ff3dbb', 2.6); dp_line(c, [-40, -4, -28, -10, -16, -4], '#00e5ff', 2.4); dp_line(c, [16, -8, 28, -2, 40, -8], '#00e5ff', 2.4); },
    deco: (c) => { dp_spark(c, -42, -18, 4, '#00e5ff'); dp_spark(c, 42, -12, 3.4, '#ff3dbb'); dp_spark(c, 40, 34, 3, '#00e5ff'); } };
  return { tint: '#ffd6ec', face: { eyes: 'c', lashes: 1 },
    pattern: (c) => { const g = c.createLinearGradient(-38, -20, 38, 40); g.addColorStop(0, '#ffc2dd'); g.addColorStop(0.35, '#e0c8ff'); g.addColorStop(0.68, '#bfe3ff'); g.addColorStop(1, '#c8f5dc');
      c.fillStyle = g; c.fillRect(-45, -25, 90, 70); },
    top: (c) => { dp_heart(c, -20, -12, 5.5, '#ff9cc6', dp_OL, 1.6); dp_spark(c, -20, -13, 1.8, '#fff'); } };
};

/* 6. Z biżuterią */
dp_REG[5] = function (v) {
  if (v === 0) return { tint: '#fff0f4', face: { iris: '#c58bff', lashes: 1 },
    deco: (c) => { for (let i = 0; i <= 12; i++) { const t = i / 12, u = 1 - t;
        const x = u * u * -31 + 2 * u * t * 0 + t * t * 31, y = u * u * 23 + 2 * u * t * 40 + t * t * 23;
        dp_circ(c, x, y, 2.6, '#fffaf2', dp_OL, 1); dp_circ(c, x - 0.8, y - 0.9, 0.8, '#ffffff', 0); }
      c.beginPath(); c.moveTo(0, 32); c.quadraticCurveTo(4, 36, 0, 39.5); c.quadraticCurveTo(-4, 36, 0, 32); dp_fs(c, '#ff7aa8', dp_OL, 1.2); },
    top: (c) => { dp_circ(c, -24, -6, 3, '#fffaf2', dp_OL, 1.2); dp_circ(c, -18, -10, 3, '#fffaf2', dp_OL, 1.2); dp_circ(c, -12, -13, 3, '#fffaf2', dp_OL, 1.2); } };
  if (v === 1) return { tint: '#e8f7ff', face: { eyeR: 'h', mouth: 'cat' },
    top: (c) => { for (const s of [-1, 1]) { dp_circ(c, s * 39, 25, 6.2, null, dp_OL, 4.6); dp_circ(c, s * 39, 25, 6.2, null, '#ffd23f', 2.6);
      dp_poly(c, [s * 39, 30, s * 39 + 3.6, 34.5, s * 39, 40, s * 39 - 3.6, 34.5], '#ff5c93', dp_OL, 1.3); dp_spark(c, s * 39 - 0.8, 34, 1.5, '#fff'); } } };
  if (v === 2) return { tint: '#f2e6ff', face: { eyes: 'star', mouth: 'open' },
    top: (c) => { c.beginPath(); c.ellipse(0, 24, 37, 39, 0, dp_PI * 1.24, dp_PI * 1.76); dp_st(c, dp_OL, 6); c.beginPath(); c.ellipse(0, 24, 37, 39, 0, dp_PI * 1.24, dp_PI * 1.76); dp_st(c, '#e3e7f2', 3.6);
      for (const [a, col, r] of [[1.36, '#ff7aa8', 3.6], [1.64, '#ff7aa8', 3.6], [1.43, '#7ad7ff', 2.8], [1.57, '#7ad7ff', 2.8]]) dp_circ(c, Math.cos(dp_PI * a) * 37, 24 + Math.sin(dp_PI * a) * 39, r, col, dp_OL, 1.2);
      dp_poly(c, [0, -29, 7, -20, 0, -10, -7, -20], '#5ee0d0', dp_OL, 1.8); dp_poly(c, [0, -29, 3, -20, 0, -10, -3, -20], 'rgba(255,255,255,0.35)', 0);
      dp_spark(c, -16, -26, 3.5, '#ffe14d'); dp_spark(c, 17, -27, 3, '#ffe14d'); dp_spark(c, 0, -35, 2.6, '#ffffff'); } };
  if (v === 3) return { tint: '#fff4d6', face: { eyes: 'h', mouth: 'open' }, arms: [[-42, 8], [42, 8]],
    top: (c) => { for (const s of [-1, 1]) { const cs = ['#ffd23f', '#ff7aa8', '#5ee0d0'];
      for (let i = 0; i < 3; i++) dp_ell(c, s * 41.5, 12.5 + i * 3.3, 5.6, 1.9, s * 0.15, cs[i], dp_OL, 1.1);
      dp_heart(c, s * 45, 24, 2.6, '#ff4f8b', dp_OL, 1); } dp_spark(c, -30, -14, 3, '#ffd23f'); dp_spark(c, 32, -16, 2.6, '#ffd23f'); } };
  return { tint: '#ffe9f0', face: { eyes: 'big', iris: '#ff7aa8' }, arms: [[-10, 36], [10, 36]],
    hold: (c) => { dp_circ(c, 0, 35, 7, null, dp_OL, 5.6); dp_circ(c, 0, 35, 7, null, '#ffd23f', 3.4);
      dp_poly(c, [-5.5, 26, -3, 23.5, 3, 23.5, 5.5, 26, 0, 31], '#bff3ff', dp_OL, 1.4); dp_line(c, [-5.5, 26, 5.5, 26], dp_OL, 1);
      dp_spark(c, -10, 23, 3, '#ffffff'); dp_spark(c, 11, 22, 2.4, '#ffe14d'); },
    deco: (c) => { dp_spark(c, -32, -8, 3, '#ffd23f'); dp_spark(c, 33, -5, 3.4, '#ff9cc6'); } };
};

/* 7. Zakręcone */
dp_REG[6] = function (v) {
  if (v === 0) return { tint: '#e0f7d9', face: { eyes: 'spiral', mouth: 'wavy' },
    top: (c) => { c.beginPath(); c.ellipse(0, -24, 23, 6, 0, 0, dp_PI * 2); dp_st(c, '#c9b3ff', 1.6);
      dp_star(c, -19, -25, 4.4, '#ffd23f', dp_OL, 1.2); dp_star(c, 5, -31, 4.4, '#ff9cc6', dp_OL, 1.2); dp_star(c, 19, -20, 4.4, '#7ad7ff', dp_OL, 1.2); } };
  if (v === 1) return { tint: '#fff1dc', face: { mouth: 'grin' },
    top: (c) => { const pts = [];
      for (let i = 0; i < 9; i++) { const a = dp_PI * (1.12 + 0.76 * i / 8); pts.push([Math.cos(a) * 34, 24 + Math.sin(a) * 37]); }
      pts.push([-13, -21], [0, -25], [13, -21], [-6, -14], [7, -14]);
      for (const p of pts) { dp_circ(c, p[0], p[1], 6.6, '#ee9050', dp_OL, 1.8); c.beginPath(); c.arc(p[0], p[1], 3.4, 0.5, 5.6); dp_st(c, '#c46a32', 1.4); } } };
  if (v === 2) return { tint: '#ffffff', face: { eyes: 'h', mouth: 'open' },
    pattern: (c) => { for (const [off, col] of [[0, '#d8c4ff'], [dp_PI, '#a8ece4']]) { c.beginPath();
        for (let i = 0; i <= 90; i++) { const a = i * 0.21, r = a * 2.3, x = Math.cos(a + off) * r, y = 14 + Math.sin(a + off) * r; i ? c.lineTo(x, y) : c.moveTo(x, y); }
        dp_st(c, col, 5.5); } } };
  if (v === 3) return { tint: '#fff2a8', face: { eyeL: 'big', eyeR: 'dot', brows: 'up', mouth: 'tongue' },
    top: (c) => { c.beginPath(); c.ellipse(0, -11, 21, 13, 0, dp_PI, dp_PI * 2); c.closePath(); dp_fs(c, '#ff6b8a', dp_OL, 2.2);
      c.beginPath(); c.moveTo(0, -24); c.lineTo(-7, -11); c.lineTo(7, -11); c.closePath(); dp_fs(c, '#7ac8ff', 0); c.beginPath(); c.ellipse(0, -11, 21, 13, 0, dp_PI, dp_PI * 2); c.closePath(); dp_st(c, dp_OL, 2.2);
      dp_rr(c, -22, -13, 44, 4.5, 2, '#ffd23f', dp_OL, 1.6);
      dp_line(c, [0, -24, 0, -31], dp_OL, 2.2); dp_ell(c, -8, -32, 8.5, 2.8, 0.15, '#ffd23f', dp_OL, 1.5); dp_ell(c, 8, -32, 8.5, 2.8, -0.15, '#3fbf7f', dp_OL, 1.5); dp_circ(c, 0, -32, 2.2, '#ff5c93', dp_OL, 1.2); } };
  return { tint: '#d9ecff', flip: true, face: { eyes: 'x', mouth: 'open' }, arms: [[-41, 26], [41, 26]],
    hold: (c) => { for (const s of [-1, 1]) { dp_ell(c, s * 14, 43, 7.5, 5.5, s * 0.2, '#d9ecff', dp_OL, 2.2); dp_ell(c, s * 14, 44.6, 4.6, 2.6, s * 0.2, '#ffb3cf', 0); }
      dp_spark(c, -30, 44, 3, '#ffd23f'); dp_spark(c, 30, 46, 2.6, '#ff9cc6'); } };
};

/* 8. Strażackie */
function dp_fireHelmet(c, col, shield) {
  dp_ell(c, 0, -8, 38, 6.5, 0, dp_mix(col, '#7a2030', 0.22), dp_OL, 2.2);
  c.beginPath(); c.ellipse(0, -9, 29, 25, 0, dp_PI, dp_PI * 2); c.closePath(); dp_fs(c, col, dp_OL, 2.4);
  dp_rr(c, -3.5, -35, 7, 26, 3.5, dp_mix(col, '#7a2030', 0.15), dp_OL, 1.8);
  dp_poly(c, [-8, -26, 8, -26, 8, -18, 0, -11, -8, -18], shield, dp_OL, 1.8); dp_heart(c, 0, -20, 3, '#ffffff', 0);
  dp_ell(c, -15, -22, 6, 3, -0.6, 'rgba(255,255,255,0.4)', 0);
}
dp_REG[7] = function (v) {
  if (v === 0) return { tint: '#fff3e0', face: { mouth: 'open' }, top: (c) => dp_fireHelmet(c, '#ff5a5a', '#ffd23f') };
  if (v === 1) return { tint: '#ffe9d6', face: { eyeR: 'h', mouth: 'grin' }, arms: [[-40, 30], [37, 28]],
    hold: (c) => { c.beginPath(); c.moveTo(-34, 40); c.bezierCurveTo(-10, 46, 20, 44, 37, 30); dp_st(c, dp_OL, 6.4); c.beginPath(); c.moveTo(-34, 40); c.bezierCurveTo(-10, 46, 20, 44, 37, 30); dp_st(c, '#ff7a7a', 4);
      dp_poly(c, [36, 28, 44, 20, 47, 23, 40, 31], '#c0c6d2', dp_OL, 1.6);
      c.beginPath(); c.moveTo(46, 20); c.quadraticCurveTo(52, -6, 40, -24); dp_st(c, '#7ac8ff', 3.6);
      for (const p of [[37, -28], [45, -27], [42, -34], [34, -22]]) dp_ell(c, p[0], p[1], 2, 2.8, 0, '#7ac8ff', dp_OL, 1); },
    top: (c) => dp_fireHelmet(c, '#ffd23f', '#ff5a5a') };
  if (v === 2) return { tint: '#fff6ea', face: { brows: 'det', mouth: 'open' }, arms: [[-40, 30], [21, 31]],
    hold: (c) => { dp_rr(c, 17, 24, 5, 9, 1.5, '#3a3a46', dp_OL, 1.4); dp_poly(c, [12, 17, 31, 9, 31, 33, 12, 26], '#ff5a5a', dp_OL, 2);
      dp_ell(c, 31, 21, 3.2, 12, 0, '#ffffff', dp_OL, 1.8); c.beginPath(); c.arc(34, 21, 7, -0.7, 0.7); c.moveTo(40.5, 15.5); c.arc(34, 21, 11, -0.6, 0.6); dp_st(c, '#ffb36b', 1.8); },
    top: (c) => dp_fireHelmet(c, '#ffffff', '#ffd23f') };
  if (v === 3) return { tint: '#ffe2d6', face: { eyes: 'h', mouth: 's' },
    back: (c) => { for (const x of [-43, -31]) { dp_line(c, [x, 40, x + 22, -44], dp_OL, 5); dp_line(c, [x, 40, x + 22, -44], '#ff5a5a', 3); }
      for (let i = 0; i < 9; i++) { const t = i / 8.5, y = 36 - t * 78, x = -43 + t * 22; dp_line(c, [x, y, x + 12, y], '#d9dde8', 2.6); } },
    pattern: (c) => { dp_lowerBand(c, 27, '#3b4f8c'); dp_bands(c, ['#ffe14d', '#d9dde8', '#ffe14d'], 31, 1.5); },
    top: (c) => { dp_domeCap(c, '#3b4f8c', '#ffe14d', 20); dp_heart(c, 0, -16, 4, '#ffe14d', dp_OL, 1.2); } };
  return { tint: '#ffd6d6', face: { brows: 'det' }, arms: [[-40, 30], [27, 26]],
    hold: (c) => { c.beginPath(); c.moveTo(38, 7); c.quadraticCurveTo(48, 4, 46, -8); dp_st(c, dp_OL, 4.2); c.beginPath(); c.moveTo(38, 7); c.quadraticCurveTo(48, 4, 46, -8); dp_st(c, '#3a3a46', 2.4);
      dp_rr(c, 28, 10, 14, 29, 6.5, '#ff4d5e', dp_OL, 2.2); dp_rr(c, 31, 5, 8, 6, 1.5, '#3a3a46', dp_OL, 1.5); dp_rr(c, 29, 19, 12, 8, 1.5, '#ffffff', dp_OL, 1.2); dp_heart(c, 35, 23, 2.6, '#ff4d5e', 0);
      dp_ell(c, 31.5, 15, 1.3, 3, 0, 'rgba(255,255,255,0.6)', 0); },
    top: (c) => dp_fireHelmet(c, '#ff8fbf', '#ffffff') };
};

/* 9. Kosmiczne */
dp_REG[8] = function (v) {
  if (v === 0) return { tint: '#fff6ea', face: { mouth: 'open' },
    pattern: (c) => dp_lowerBand(c, 30, '#eef1f8'),
    deco: (c) => { dp_rr(c, -9, 34, 18, 6, 2, '#c9d3e6', dp_OL, 1.3); dp_circ(c, -4.5, 37, 1.4, '#ff5c93', 0); dp_circ(c, 0, 37, 1.4, '#ffd23f', 0); dp_circ(c, 4.5, 37, 1.4, '#3fbf7f', 0); },
    top: (c) => { dp_line(c, [0, -24, 0, -35], dp_OL, 2.2); dp_circ(c, 0, -37, 3.6, '#ff5c93', dp_OL, 1.6);
      c.beginPath(); c.ellipse(0, 31, 46, 55, 0, dp_PI, dp_PI * 2); c.closePath(); c.fillStyle = 'rgba(150,215,255,0.33)'; c.fill(); dp_st(c, dp_OL, 2.2);
      c.beginPath(); c.ellipse(0, 31, 40, 49, 0, dp_PI * 1.15, dp_PI * 1.38); dp_st(c, 'rgba(255,255,255,0.9)', 3);
      dp_rr(c, -47, 29, 94, 7, 3.5, '#d9dde8', dp_OL, 2); } };
  if (v === 1) return { tint: '#c9f5b0', crimp: '#b2e897', face: { iris: '#5fd08a', mouth: 'open' },
    pattern: (c) => { for (const p of [[-26, 26, 4], [24, 30, 3], [28, 4, 2.6], [-30, 6, 2.4]]) dp_circ(c, p[0], p[1], p[2], '#a6e38c', 0); },
    deco: (c) => { dp_ell(c, 0, 0, 3.6, 4.4, 0, dp_INK, 0); dp_circ(c, -1.2, -1.6, 1.4, '#fff', 0); },
    top: (c) => { for (const s of [-1, 1]) { c.beginPath(); c.moveTo(s * 9, -14); c.quadraticCurveTo(s * 12, -28, s * 19, -33); dp_st(c, dp_OL, 4); c.beginPath(); c.moveTo(s * 9, -14); c.quadraticCurveTo(s * 12, -28, s * 19, -33); dp_st(c, '#9fe07f', 2);
      dp_circ(c, s * 19, -34, 4.2, '#ff9cc6', dp_OL, 1.6); dp_circ(c, s * 18, -35.5, 1.2, '#fff', 0); } } };
  if (v === 2) return { tint: '#ffd7a8', face: { eyes: 'c' },
    back: (c) => { c.beginPath(); c.ellipse(0, 30, 49, 9, -0.12, dp_PI, dp_PI * 2); dp_st(c, dp_OL, 6.5); c.beginPath(); c.ellipse(0, 30, 49, 9, -0.12, dp_PI, dp_PI * 2); dp_st(c, '#c9a3ff', 4);
      dp_circ(c, -36, -22, 5.5, '#eceaf4', dp_OL, 1.6); dp_circ(c, -37.5, -23, 1.5, '#cfcbe0', 0); dp_circ(c, -34, -20, 1, '#cfcbe0', 0); },
    pattern: (c) => { dp_bands(c, ['#ffcf9a', '#ffb98a', '#ffe0b8', '#ffc59a', '#ffdcb0'], -22, 13); },
    deco: (c) => { c.beginPath(); c.ellipse(0, 30, 49, 9, -0.12, 0, dp_PI); dp_st(c, dp_OL, 6.5); c.beginPath(); c.ellipse(0, 30, 49, 9, -0.12, 0, dp_PI); dp_st(c, '#c9a3ff', 4);
      c.beginPath(); c.ellipse(0, 30, 49, 9, -0.12, 0.3, 1.2); dp_st(c, '#efe2ff', 1.6); dp_spark(c, 30, -16, 3, '#fff3a8'); } };
  if (v === 3) return { tint: '#e8eefc', face: { brows: 'up', mouth: 'open' },
    back: (c) => { dp_poly(c, [-35, 16, -48, 38, -32, 36], '#ff5a6e', dp_OL, 2.2); dp_poly(c, [35, 16, 48, 38, 32, 36], '#ff5a6e', dp_OL, 2.2); },
    pattern: (c) => dp_bands(c, ['#ff5a6e'], 30, 3.5),
    top: (c) => { c.beginPath(); c.moveTo(-21, -10); c.quadraticCurveTo(-15, -36, 0, -46); c.quadraticCurveTo(15, -36, 21, -10); c.closePath(); dp_fs(c, '#ff5a6e', dp_OL, 2.3);
      dp_rr(c, -23, -14, 46, 5.5, 2.5, '#d9dde8', dp_OL, 1.8); dp_circ(c, 0, -27, 5.5, '#7ac8ff', dp_OL, 2); dp_circ(c, 0, -27, 5.5, null, '#d9dde8', 1.4); dp_spark(c, -1.6, -28.6, 2, '#fff');
      dp_spark(c, -36, -24, 3, '#ffd23f'); dp_spark(c, 34, -30, 2.4, '#ffd23f'); } };
  return { tint: '#3b2d6e', crimp: '#5a4a9a', face: { eyes: 'star', mc: '#ffffff', blushC: 'rgba(255,120,200,0.6)' },
    pattern: (c) => { for (const [x, y, r, col] of [[-18, 0, 20, 'rgba(255,110,200,0.45)'], [20, 26, 22, 'rgba(90,170,255,0.45)'], [16, -8, 12, 'rgba(180,120,255,0.5)']]) {
        const g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, col); g.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2); }
      dp_dots(c, 'rgba(255,255,255,0.8)', 0.7, 8, 2, 1); },
    deco: (c) => { dp_spark(c, -24, -6, 2.6, '#fff'); dp_spark(c, 26, 2, 2.2, '#fff3a8'); dp_spark(c, -4, 33, 2, '#fff'); } };
};

/* 10. Zwierzątka */
dp_REG[9] = function (v) {
  const ears = (c, col, inner, tip) => { for (const s of [-1, 1]) { dp_poly(c, [s * 31, -2, s * 26, -28, s * 9, -15], col, dp_OL, 2.2);
    if (tip) dp_poly(c, [s * 27.5, -20, s * 26, -28, s * 21, -23.5], tip, 0);
    dp_poly(c, [s * 27, -6, s * 25.5, -21, s * 15, -14], inner, 0); } };
  if (v === 0) return { tint: '#ffe7c7', face: { mouth: 'cat' },
    back: (c) => ears(c, '#ffcf9a', '#ffb3c6'),
    pattern: (c) => { for (const x of [-9, 0, 9]) dp_line(c, [x, -18, x * 0.8, -8], '#f2b070', 3); },
    deco: (c) => { dp_poly(c, [-2, 17, 2, 17, 0, 19.3], '#ff7aa0', dp_OL, 1);
      for (const s of [-1, 1]) { dp_line(c, [s * 24, 18.5, s * 35, 16.5], dp_OL, 1.3); dp_line(c, [s * 24, 21.5, s * 35, 22.5], dp_OL, 1.3); } } };
  if (v === 1) return { tint: '#fff7fb', face: { iris: '#ff9cc6', mouth: 'teeth' },
    back: (c) => { for (const s of [-1, 1]) { dp_ell(c, s * 12, -27, 7.5, 18, s * 0.16, '#fff7fb', dp_OL, 2.2); dp_ell(c, s * 12, -27, 3.8, 13, s * 0.16, '#ffc2d6', 0); } },
    deco: (c) => dp_ell(c, 0, 17.3, 2.2, 1.6, 0, '#ff8fb0', dp_OL, 1) };
  if (v === 2) return { tint: '#d9a878', crimp: '#c99665', face: { mouth: 'cat' },
    back: (c) => { for (const s of [-1, 1]) { dp_circ(c, s * 26, -11, 9.5, '#c48f5e', dp_OL, 2.2); dp_circ(c, s * 26, -11, 5, '#f0c9a0', 0); } },
    under: (c) => dp_ell(c, 0, 20.5, 9.5, 6.8, 0, '#f3dcc0', 0),
    deco: (c) => { dp_ell(c, 0, 17.2, 3.4, 2.4, 0, '#3a2020', 0); dp_ell(c, -1, 16.5, 1.1, 0.6, 0, '#fff', 0); } };
  if (v === 3) return { tint: '#ffb36b', crimp: '#f09a50', face: { eyes: 'h', mouth: 'cat' },
    back: (c) => { c.beginPath(); c.moveTo(30, 36); c.bezierCurveTo(56, 36, 54, 0, 42, -10); c.bezierCurveTo(46, 8, 40, 22, 28, 28); c.closePath(); dp_fs(c, '#ffa456', dp_OL, 2.2);
      dp_ell(c, 43.5, -5, 5, 6, 0.4, '#ffffff', dp_OL, 1.4); ears(c, '#ffa456', '#fff0e0', '#5a3640'); },
    under: (c) => { dp_ell(c, -12, 24, 15, 9, 0.3, '#fff3e6', 0); dp_ell(c, 12, 24, 15, 9, -0.3, '#fff3e6', 0); },
    deco: (c) => { dp_ell(c, 0, 17.4, 3, 2.1, 0, dp_INK, 0); } };
  return { tint: '#ffffff', crimp: '#eef0f4', face: { eyes: 'pw', mouth: 'cat' }, arms: [[-40, 30], [37, 24]],
    back: (c) => { dp_circ(c, -25, -11, 8.5, '#2e2a33', dp_OL, 2); dp_circ(c, 25, -11, 8.5, '#2e2a33', dp_OL, 2); },
    under: (c) => { dp_ell(c, -13, 13.5, 7.6, 9.4, 0.5, '#2e2a33', 0); dp_ell(c, 13, 13.5, 7.6, 9.4, -0.5, '#2e2a33', 0); },
    deco: (c) => dp_ell(c, 0, 18.2, 3, 2.1, 0, '#2e2a33', 0),
    hold: (c) => { dp_rr(c, 34, -6, 6, 42, 3, '#8fd67a', dp_OL, 1.8); dp_line(c, [34, 6, 40, 6], '#5fae56', 1.6); dp_line(c, [34, 20, 40, 20], '#5fae56', 1.6);
      dp_leaf(c, 44, -6, 6, -0.6, '#6cc56b'); dp_leaf(c, 31, -9, 5, 0.7, '#8fd67a'); } };
};

/* 11. Słodkie */
function dp_sprinkles(c, pts) { const cs = ['#ff5c93', '#7ac8ff', '#ffe14d', '#7cd67a', '#b79bff'];
  pts.forEach((p, i) => { c.save(); c.translate(p[0], p[1]); c.rotate(p[2] || i * 1.3); dp_rr(c, -2.2, -0.8, 4.4, 1.6, 0.8, cs[i % 5], 0); c.restore(); }); }
dp_REG[10] = function (v) {
  if (v === 0) return { tint: '#fff1e0', crimp: '#ffd0e6', face: { mouth: 'open' },
    pattern: (c) => { dp_lowerBand(c, 25, '#ff9cc6'); c.fillStyle = '#ff7ab0'; for (let x = -42; x < 44; x += 7) c.fillRect(x, 25, 3, 20); dp_bands(c, ['#e86aa3'], 25, 1.4); },
    top: (c) => { dp_ell(c, 0, -17, 20, 8, 0, '#ffe3f0', dp_OL, 2); dp_ell(c, 0, -24, 13, 6.5, 0, '#ffe3f0', dp_OL, 2); dp_ell(c, 0, -29.5, 6.5, 4.5, 0, '#ffe3f0', dp_OL, 1.8);
      dp_sprinkles(c, [[-12, -16], [-4, -19], [8, -17], [14, -14], [-6, -25], [5, -26]]);
      c.beginPath(); c.moveTo(0, -37); c.quadraticCurveTo(2, -44, 7, -45); dp_st(c, '#5a8a3a', 1.8); dp_circ(c, 0, -36, 5, '#ff3d5e', dp_OL, 1.8); dp_circ(c, -1.6, -37.6, 1.4, '#fff', 0); } };
  if (v === 1) return { tint: '#e8f6ff', face: { eyes: 'h', mouth: 'open' }, arms: [[-40, 30], [40, 28]],
    hold: (c) => { dp_line(c, [40, 28, 40, -4], dp_OL, 4.4); dp_line(c, [40, 28, 40, -4], '#ffffff', 2.6);
      dp_circ(c, 40, -14, 10, '#ffffff', 0); c.save(); c.beginPath(); c.arc(40, -14, 10, 0, dp_PI * 2); c.clip();
      for (const [off, col] of [[0, '#ff5c93'], [2.1, '#7ac8ff'], [4.2, '#ffd23f']]) { c.beginPath(); for (let i = 0; i <= 40; i++) { const a = i * 0.3, r = a * 0.85; const x = 40 + Math.cos(a + off) * r, y = -14 + Math.sin(a + off) * r; i ? c.lineTo(x, y) : c.moveTo(x, y); } dp_st(c, col, 2.8); }
      c.restore(); dp_circ(c, 40, -14, 10, null, dp_OL, 2.2); dp_spark(c, 36, -18, 2.4, '#fff'); } };
  if (v === 2) return { tint: '#d8f7ea', face: { mouth: 'tongue' }, arms: [[-39, 29], [40, 30]],
    hold: (c) => { dp_poly(c, [-47, 5, -31, 5, -39, 31], '#f0c27a', dp_OL, 2); dp_line(c, [-44, 10, -37, 20], '#d9a256', 1.2); dp_line(c, [-36, 9, -42, 19], '#d9a256', 1.2);
      dp_circ(c, -39, 1, 7.5, '#ffb3cf', dp_OL, 2); dp_circ(c, -39, -9, 6.5, '#fff3c4', dp_OL, 2); dp_circ(c, -39, -16.5, 2.8, '#ff3d5e', dp_OL, 1.4);
      dp_sprinkles(c, [[-42, -1, 0.4], [-36, 2, 2], [-41, -10, 1]]); } };
  if (v === 3) return { tint: '#f2c38b', crimp: '#e8aa6a', face: { mouth: 'open' },
    top: (c) => { c.beginPath(); c.ellipse(0, 24, 43.5, 45.5, 0, dp_PI * 1.12, dp_PI * 1.88);
      const pts = [[36, 4], [32, 9], [26, 3], [18, 6], [10, 2], [4, 0], [0, 6], [-4, 0], [-10, 2], [-18, 6], [-26, 3], [-32, 9], [-36, 4]];
      for (let i = 0; i < pts.length - 1; i += 2) c.quadraticCurveTo(pts[i + 1][0], pts[i + 1][1] + 5, pts[i + 1][0] - 1, pts[i + 1][1]);
      c.closePath(); dp_fs(c, '#ff9cc6', dp_OL, 2.2);
      c.beginPath(); c.ellipse(0, 24, 37, 39, 0, dp_PI * 1.25, dp_PI * 1.45); dp_st(c, 'rgba(255,255,255,0.7)', 2.6);
      dp_sprinkles(c, [[-24, -6], [-14, -14], [-2, -18], [10, -14], [22, -8], [-8, -6], [16, -2], [28, 0, 2], [-28, 1, 0.5], [4, -8]]); } };
  return { tint: '#ffd0e6', face: { eyeR: 'h' },
    back: (c) => { for (const s of [-1, 1]) { dp_poly(c, [s * 35, 22, s * 50, 9, s * 46, 24, s * 50, 39], '#c9a3ff', dp_OL, 2); dp_line(c, [s * 40, 20, s * 47, 15], '#a37ee8', 1.3); dp_line(c, [s * 40, 25, s * 47, 33], '#a37ee8', 1.3); } },
    pattern: (c) => { c.save(); c.rotate(0.6); for (let i = -6; i < 7; i++) { c.fillStyle = 'rgba(255,255,255,0.75)'; c.fillRect(i * 12, -70, 4, 140); } c.restore(); } };
};

/* 12. Owocowe */
dp_REG[11] = function (v) {
  if (v === 0) return { tint: '#ff6b7f', crimp: '#ff8494', face: { blushC: 'rgba(255,210,220,0.7)' },
    pattern: (c) => { c.fillStyle = '#ffe27a'; c.beginPath(); for (let y = -14, r = 0; y < 42; y += 8, r++) for (let x = -40 + (r % 2) * 5; x < 42; x += 10) { if (Math.abs(x) < 20 && y > 4 && y < 28) continue; c.moveTo(x, y); c.ellipse(x, y, 0.9, 1.6, 0, 0, dp_PI * 2); } c.fill(); },
    top: (c) => { dp_star(c, 0, -14, 17, '#6cc56b', dp_OL, 2, 7, 0.42, dp_PI / 2); dp_rr(c, -2, -30, 4, 12, 2, '#4f9a4a', dp_OL, 1.6); } };
  if (v === 1) return { tint: '#ff8fa3', crimp: '#ff9fb0', face: { eyes: 'h', mouth: 'open' },
    pattern: (c) => { dp_lowerBand(c, 31, '#f6ffe8'); dp_lowerBand(c, 34.5, '#5fbf5a'); dp_bands(c, ['#8fd67a'], 36.5, 1.4);
      for (const p of [[-24, -4, 0.4], [-8, -10, 0], [8, -10, 0], [24, -4, -0.4], [-30, 22, 0.3], [30, 22, -0.3], [-16, 30, 0], [16, 30, 0]]) dp_ell(c, p[0], p[1], 1.3, 2.4, p[2], '#3a2a2a', 0); } };
  if (v === 2) return { tint: '#fff176', crimp: '#ffe55a', face: { eyes: 'x', mouth: 'wavy', blushC: 'rgba(255,120,120,0.55)' },
    pattern: (c) => dp_dots(c, 'rgba(240,200,40,0.55)', 0.9, 7),
    top: (c) => { dp_rr(c, -1.5, -26, 3, 9, 1.5, '#6b8a3a', dp_OL, 1.4); dp_leaf(c, 8, -24, 8.5, -0.45, '#7cc96b'); dp_line(c, [2, -22, 13, -26], '#5fae56', 1.1); } };
  if (v === 3) return { tint: '#ffc4a3', crimp: '#ffb592', face: { eyes: 'c', mouth: 'cat' },
    pattern: (c) => { const g = c.createRadialGradient(18, 4, 2, 18, 4, 32); g.addColorStop(0, 'rgba(255,110,140,0.5)'); g.addColorStop(1, 'rgba(255,110,140,0)'); c.fillStyle = g; c.fillRect(-20, -30, 70, 70);
      c.beginPath(); c.moveTo(0, -17); c.quadraticCurveTo(-7, -6, -3, 3); dp_st(c, 'rgba(200,90,90,0.45)', 1.8); },
    top: (c) => { dp_rr(c, -1.5, -27, 3.4, 10, 1.6, '#8a5a3a', dp_OL, 1.4); dp_leaf(c, -9, -24, 8, 0.5, '#7cc96b'); dp_leaf(c, 9, -26, 7, -0.6, '#8fd67a'); } };
  return { tint: '#8fa8ff', crimp: '#7d95f0', face: {},
    pattern: (c) => { dp_ell(c, 16, 0, 9, 4, -0.5, 'rgba(255,255,255,0.22)', 0); dp_dots(c, 'rgba(255,255,255,0.18)', 1, 9); },
    top: (c) => { dp_star(c, 0, -17, 11, '#4a5fc9', dp_OL, 1.8, 5, 0.5); dp_circ(c, 0, -17, 4, '#34449e', dp_OL, 1.2); dp_leaf(c, 12, -26, 6, -0.6, '#7cc96b'); } };
};

/* 13. Plażowe */
function dp_shell(c, x, y, r, col) {
  c.beginPath(); c.moveTo(x, y + r * 0.35); c.arc(x, y, r, dp_PI * 1.08, dp_PI * 1.92); c.closePath(); dp_fs(c, col, dp_OL, 1.4);
  c.beginPath(); for (const a of [1.3, 1.5, 1.7]) { c.moveTo(x, y + r * 0.3); c.lineTo(x + Math.cos(dp_PI * a) * r * 0.85, y + Math.sin(dp_PI * a) * r * 0.85); } dp_st(c, dp_mix(col, '#8a2f45', 0.35), 1);
}
function dp_ring(c, front, col, stripe) { // dmuchane kółko wokół brzuszka
  const a0 = front ? 0 : dp_PI, a1 = front ? dp_PI : dp_PI * 2;
  c.beginPath(); c.ellipse(0, 31, 45, 10, 0, a0, a1); dp_st(c, dp_OL, 11);
  c.beginPath(); c.ellipse(0, 31, 45, 10, 0, a0, a1); dp_st(c, col, 8.2);
  c.save(); c.setLineDash([7, 9]); c.beginPath(); c.ellipse(0, 31, 45, 10, 0, a0, a1); dp_st(c, stripe, 8.2); c.restore();
}
dp_REG[12] = function (v) {
  if (v === 0) return { tint: '#ffe9cf', face: { mouth: 'grin' }, deco: (c) => dp_shades(c, '#ff5c93', true),
    top: (c) => { dp_ell(c, 0, -10, 40, 8, 0, '#f3d58a', dp_OL, 2.2); c.beginPath(); c.ellipse(0, -11, 20, 15, 0, dp_PI, dp_PI * 2); c.closePath(); dp_fs(c, '#f7df9c', dp_OL, 2.2);
      dp_rr(c, -20, -16, 40, 5, 1.5, '#ff7aa8', dp_OL, 1.5); dp_line(c, [-34, -10, -26, -8], '#e0bd6a', 1.2); dp_line(c, [26, -8, 34, -10], '#e0bd6a', 1.2);
      for (let i = 0; i < 5; i++) dp_circ(c, 16 + Math.cos(i * 1.257) * 3.4, -14 + Math.sin(i * 1.257) * 3.4, 2.6, '#ffffff', dp_OL, 1); dp_circ(c, 16, -14, 1.8, '#ffd23f', 0); } };
  if (v === 1) return { tint: '#d6f0ff', face: { mouth: 'open' },
    back: (c) => dp_ring(c, false, '#ff7aa8', '#ffffff'), deco: (c) => dp_ring(c, true, '#ff7aa8', '#ffffff'),
    top: (c) => { c.beginPath(); c.ellipse(0, 24, 38.5, 40.5, 0, dp_PI * 1.14, dp_PI * 1.86); dp_st(c, dp_OL, 5); c.beginPath(); c.ellipse(0, 24, 38.5, 40.5, 0, dp_PI * 1.14, dp_PI * 1.86); dp_st(c, '#3fbfbf', 3);
      for (const s of [-1, 1]) { dp_circ(c, s * 10, -11, 6.4, '#7ad7ff', dp_OL, 2); dp_circ(c, s * 10, -11, 6.4, null, '#3fbfbf', 1.4); dp_spark(c, s * 10 - 2, -13, 2.2, '#fff'); } } };
  if (v === 2) return { tint: '#ffdcb8', face: { eyeR: 'h', mouth: 'grin' },
    back: (c) => { dp_ell(c, -31, 2, 10, 41, -0.32, '#5ee0d0', dp_OL, 2.2); dp_ell(c, -31, 2, 3, 36, -0.32, '#ffffff', 0); dp_ell(c, -31, 2, 1.2, 36, -0.32, '#ff7aa8', 0); },
    top: (c) => { for (let i = 0; i < 5; i++) { const a = i * 1.257 - 1.57; dp_ell(c, 22 + Math.cos(a) * 5, -14 + Math.sin(a) * 5, 4.8, 3.6, a, '#ff5c8a', dp_OL, 1.2); }
      dp_circ(c, 22, -14, 2.4, '#ffd23f', dp_OL, 1); } };
  if (v === 3) return { tint: '#fff2d0', face: { mouth: 'open' }, arms: [[-39, 14], [40, 29]],
    hold: (c) => { c.beginPath(); c.arc(-39, 18, 8, dp_PI * 1.1, dp_PI * 1.9); dp_st(c, dp_OL, 1.8);
      dp_poly(c, [-48, 18, -30, 18, -32, 37, -46, 37], '#ff7aa8', dp_OL, 2); dp_ell(c, -39, 18, 9, 2.6, 0, '#f3d58a', dp_OL, 1.5); dp_star(c, -39, 28, 3.4, '#ffffff', 0);
      dp_line(c, [40, 29, 44, -4], dp_OL, 4.2); dp_line(c, [40, 29, 44, -4], '#ffd23f', 2.4); dp_poly(c, [38.5, -4, 49.5, -4, 48.5, -12, 44, -17, 39.5, -12], '#7ac8ff', dp_OL, 1.8); },
    top: (c) => { dp_star(c, 13, -17, 8.5, '#ffb36b', dp_OL, 1.6, 5, 0.5, -1.2); for (const p of [[12, -17], [14, -21], [10, -14]]) dp_circ(c, p[0], p[1], 0.9, '#fff3e0', 0); } };
  return { tint: '#d9f7f1', face: { iris: '#3fb5a5', lashes: 1 },
    back: (c) => { c.beginPath(); c.moveTo(22, 37); c.quadraticCurveTo(46, 37, 42, 10); dp_st(c, dp_OL, 12.5); c.beginPath(); c.moveTo(22, 37); c.quadraticCurveTo(46, 37, 42, 10); dp_st(c, '#6fd6c6', 9.5);
      dp_poly(c, [42, 12, 33, -3, 42, 2, 49, -6], '#9fe8dc', dp_OL, 1.8); },
    pattern: (c) => { c.beginPath(); for (let y = 28, r = 0; y < 44; y += 5, r++) for (let x = -42 + (r % 2) * 3.5; x < 44; x += 7) { c.moveTo(x + 3.5, y); c.arc(x, y, 3.5, 0, dp_PI); } dp_st(c, '#5cc5b5', 1.3); },
    top: (c) => { dp_shell(c, -12, -15, 6, '#ffb3cf'); dp_shell(c, 12, -15, 6, '#ffb3cf'); dp_shell(c, 0, -19, 8, '#ff8fb8'); dp_circ(c, 0, -14, 2.4, '#fffaf2', dp_OL, 1); } };
};

/* 14. Zimowe */
function dp_flake(c, x, y, r) { c.beginPath(); for (let i = 0; i < 3; i++) { const a = i * dp_PI / 3; c.moveTo(x - Math.cos(a) * r, y - Math.sin(a) * r); c.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r); } dp_st(c, '#ffffff', 1.4); }
dp_REG[13] = function (v) {
  if (v === 0) return { tint: '#ffffff', crimp: '#eef4ff', face: { eyes: 'dot' },
    deco: (c) => { dp_poly(c, [-1, 15.5, 10, 18, -1, 20.5], '#ff9a3c', dp_OL, 1.2); dp_circ(c, 0, 31, 2, '#3a3540', 0); dp_circ(c, 0, 37, 2, '#3a3540', 0);
      for (const s of [-1, 1]) { dp_line(c, [s * 37, 24, s * 48, 12], '#8a5a3a', 2.4); dp_line(c, [s * 44, 16, s * 47, 21], '#8a5a3a', 2); } },
    top: (c) => { dp_ell(c, 0, -14, 25, 5, 0, '#2e2a33', dp_OL, 2); dp_rr(c, -15, -41, 30, 28, 3, '#3a3540', dp_OL, 2.2); dp_rr(c, -15, -21, 30, 5, 1, '#ff5a6e', 0);
      dp_leaf(c, 9, -23, 4.5, -0.5, '#3fbf7f'); dp_circ(c, 5, -20, 1.8, '#ff3d5e', 0); dp_line(c, [-10, -37, -10, -26], 'rgba(255,255,255,0.3)', 2); } };
  if (v === 1) return { tint: '#fff3e6', face: { eyes: 'c' },
    deco: (c) => { dp_rr(c, -36, 26, 72, 7.5, 3.5, '#8fe0c8', dp_OL, 2); for (let x = -28; x < 34; x += 10) dp_rr(c, x, 26.5, 4, 6.5, 0, '#ffffff', 0);
      dp_rr(c, 16, 29, 9, 14, 3, '#8fe0c8', dp_OL, 2); dp_rr(c, 18, 33, 5, 3, 0, '#ffffff', 0); dp_line(c, [17, 43, 17, 46], dp_OL, 1.4); dp_line(c, [20.5, 43, 20.5, 46], dp_OL, 1.4); dp_line(c, [24, 43, 24, 46], dp_OL, 1.4); },
    top: (c) => { c.beginPath(); c.ellipse(0, -6, 33, 27, 0, dp_PI, dp_PI * 2); c.closePath(); dp_fs(c, '#ff9cc6', dp_OL, 2.3);
      for (let x = -20; x <= 20; x += 10) dp_line(c, [x, -30 + Math.abs(x) * 0.35, x, -12], '#ff86b8', 2);
      dp_rr(c, -35, -11, 70, 9, 4, '#ff7ab0', dp_OL, 2); for (let x = -30; x <= 30; x += 5) dp_line(c, [x, -9.5, x, -3.5], '#ff5ca0', 1.2);
      dp_circ(c, 0, -34, 7.5, '#ffffff', dp_OL, 2); dp_circ(c, -2.5, -36, 2.4, '#fff', 0); } };
  if (v === 2) return { tint: '#e6f3ff', face: { eyes: 'none', mouth: 'open' }, arms: [[-40, 29], [40, 29]],
    back: (c) => { for (const s of [-1, 1]) { dp_line(c, [s * 40, 29, s * 47, 44], dp_OL, 3.6); dp_line(c, [s * 40, 29, s * 47, 44], '#c9d3e6', 1.8); }
      dp_rr(c, -46, 38, 42, 4.5, 2.2, '#ff5c93', dp_OL, 1.6); dp_rr(c, 4, 38, 42, 4.5, 2.2, '#ff5c93', dp_OL, 1.6); },
    deco: (c) => { dp_line(c, [-21, 12, -36, 8], '#4a9fe0', 3); dp_line(c, [21, 12, 36, 8], '#4a9fe0', 3);
      const g = c.createLinearGradient(0, 5, 0, 19); g.addColorStop(0, '#ffd56b'); g.addColorStop(1, '#ff8a4c');
      dp_rr(c, -21, 5, 42, 14, 7, g, dp_OL, 2.2); dp_line(c, [-14, 9, -8, 9], 'rgba(255,255,255,0.8)', 2); },
    top: (c) => { dp_domeCap(c, '#7ac8ff', '#4a9fe0', 22); dp_star(c, 0, -18, 4, '#ffffff', 0); } };
  if (v === 3) return { tint: '#ffe6d6', face: { eyes: 'h', mouth: 'none' },
    deco: (c) => { const pts = [[-25, 23], [-20, 31], [-11, 36], [0, 38], [11, 36], [20, 31], [25, 23]];
      for (const p of pts) dp_circ(c, p[0], p[1], 6.4, '#ffffff', dp_OL, 1.8); for (const p of pts) dp_circ(c, p[0], p[1], 5.2, '#ffffff', 0);
      dp_ell(c, 0, 29, 16, 7, 0, '#ffffff', 0);
      dp_ell(c, -5, 20.5, 6, 3.6, 0.3, '#ffffff', dp_OL, 1.6); dp_ell(c, 5, 20.5, 6, 3.6, -0.3, '#ffffff', dp_OL, 1.6); dp_ell(c, 0, 26, 2.2, 1.8, 0, '#d9566b', 0); },
    top: (c) => { c.beginPath(); c.moveTo(-30, -8); c.quadraticCurveTo(-12, -42, 18, -38); c.quadraticCurveTo(34, -34, 38, -16); c.lineTo(28, -8); c.closePath(); dp_fs(c, '#ff4d5e', dp_OL, 2.3);
      dp_rr(c, -34, -13, 68, 9, 4.5, '#ffffff', dp_OL, 2); dp_circ(c, 38, -14, 5.5, '#ffffff', dp_OL, 1.8); } };
  return { tint: '#d6ecff', crimp: '#c4e0fb', face: { iris: '#6fa8ff', lashes: 1, mouth: 'cat' },
    pattern: (c) => { for (const p of [[-24, -2, 5], [22, -6, 4], [-28, 26, 4], [26, 28, 5], [0, 34, 3.5]]) dp_flake(c, p[0], p[1], p[2]); },
    top: (c) => { c.beginPath(); c.ellipse(0, 24, 39, 41, 0, dp_PI * 1.15, dp_PI * 1.85); dp_st(c, dp_OL, 5.4); c.beginPath(); c.ellipse(0, 24, 39, 41, 0, dp_PI * 1.15, dp_PI * 1.85); dp_st(c, '#ff9cc6', 3.4);
      for (const s of [-1, 1]) { dp_circ(c, s * 36, 4, 8.5, '#ffc2dd', dp_OL, 2); dp_circ(c, s * 36, 4, 5, '#ffe3ef', 0); dp_circ(c, s * 34, 1.5, 1.8, '#fff', 0); } } };
};

/* 15. Sportowe */
function dp_band(c, col, lw) { // opaska na czole (wzdłuż górnego brzegu)
  c.beginPath(); c.ellipse(0, 24, 38.6, 40.6, 0, dp_PI * 1.12, dp_PI * 1.88); dp_st(c, dp_OL, (lw || 5) + 2.4);
  c.beginPath(); c.ellipse(0, 24, 38.6, 40.6, 0, dp_PI * 1.12, dp_PI * 1.88); dp_st(c, col, lw || 5);
}
dp_REG[14] = function (v) {
  if (v === 0) return { tint: '#f0fff0', face: { brows: 'det', mouth: 'grin' },
    pattern: (c) => { dp_lowerBand(c, 27, '#6ec6ff'); dp_bands(c, ['#ffffff'], 31, 2.6); },
    hold: (c) => { dp_circ(c, 35, 33, 9.5, '#ffffff', dp_OL, 2.2); dp_star(c, 35, 33, 3.8, '#2e2a33', 0, 5, 0.8);
      for (let i = 0; i < 5; i++) { const a = -dp_PI / 2 + i * 1.2566; dp_line(c, [35 + Math.cos(a) * 3.4, 33 + Math.sin(a) * 3.4, 35 + Math.cos(a) * 8.6, 33 + Math.sin(a) * 8.6], '#2e2a33', 1.3); } },
    top: (c) => dp_band(c, '#ff5c93') };
  if (v === 1) return { tint: '#ffe8d1', face: { eyeR: 'h', mouth: 'open' }, arms: [[-40, 30], [33, -8]],
    pattern: (c) => { dp_lowerBand(c, 27, '#b79bff'); dp_bands(c, ['#ffe14d'], 27, 2); },
    hold: (c) => { dp_line(c, [33, -12, 33, -14], dp_OL, 2.4);
      dp_circ(c, 33, -24, 10, '#ff9a3c', dp_OL, 2.2); c.beginPath(); c.moveTo(23, -24); c.lineTo(43, -24); c.moveTo(33, -34); c.lineTo(33, -14);
      c.moveTo(26, -31); c.quadraticCurveTo(31, -24, 26, -17); c.moveTo(40, -31); c.quadraticCurveTo(35, -24, 40, -17); dp_st(c, '#7a3a1a', 1.4);
      c.beginPath(); c.arc(33, -24, 14, 3.6, 4.4); dp_st(c, '#c9b3ff', 1.6); } };
  if (v === 2) return { tint: '#fff4f8', face: { lashes: 1, mouth: 'open' }, arms: [[-40, 30], null],
    back: (c) => { dp_ell(c, 31, -12, 6.5, 12, 0.7, '#ffd36e', dp_OL, 2); dp_circ(c, 26, -16, 3, '#ff7ab0', dp_OL, 1.2); },
    hold: (c) => { dp_line(c, [-40, 30, -42, 12], dp_OL, 4.6); dp_line(c, [-40, 30, -42, 12], '#ff7ab0', 2.6);
      c.save(); c.beginPath(); c.ellipse(-42, -1, 9, 12, -0.12, 0, dp_PI * 2); c.fillStyle = 'rgba(255,255,255,0.65)'; c.fill(); c.clip();
      c.beginPath(); for (let k = -12; k <= 12; k += 4) { c.moveTo(-52, k - 1); c.lineTo(-32, k - 1); c.moveTo(-42 + k, -14); c.lineTo(-42 + k, 12); } dp_st(c, '#c9d3e6', 1); c.restore();
      c.beginPath(); c.ellipse(-42, -1, 9, 12, -0.12, 0, dp_PI * 2); dp_st(c, dp_OL, 4.4); c.beginPath(); c.ellipse(-42, -1, 9, 12, -0.12, 0, dp_PI * 2); dp_st(c, '#7ac8ff', 2.4);
      dp_circ(c, -26, -30, 5, '#d7f24a', dp_OL, 1.6); c.beginPath(); c.arc(-30, -30, 4, -0.9, 0.9); dp_st(c, '#ffffff', 1.2); },
    top: (c) => { dp_band(c, '#ff9cc6', 5); c.beginPath(); c.ellipse(0, -12, 24, 6.5, 0, 0, dp_PI); c.closePath(); dp_fs(c, '#ff7ab0', dp_OL, 2); } };
  if (v === 3) return { tint: '#f3e6ff', face: { eyes: 'c', lashes: 1 }, arms: [[-40, 30], [40, 28]],
    back: (c) => { c.beginPath(); c.moveTo(44, 6); c.bezierCurveTo(46, -34, -18, -44, -34, -26); c.bezierCurveTo(-50, -10, -54, 26, -40, 44); dp_st(c, dp_OL, 5.6);
      c.beginPath(); c.moveTo(44, 6); c.bezierCurveTo(46, -34, -18, -44, -34, -26); c.bezierCurveTo(-50, -10, -54, 26, -40, 44); dp_st(c, '#ff7ab0', 3.4); },
    pattern: (c) => { for (const p of [[-24, 28], [22, 30], [0, 36], [-30, 8], [28, 6]]) dp_star(c, p[0], p[1], 2.6, '#ffd23f', 0); },
    hold: (c) => { dp_line(c, [40, 28, 44, 6], dp_OL, 3.6); dp_line(c, [40, 28, 44, 6], '#ffffff', 1.8); },
    top: (c) => { dp_circ(c, 0, -21, 8, '#c98a5a', dp_OL, 2); c.beginPath(); c.arc(0, -21, 4.5, 0.4, 4.8); dp_st(c, '#a86c3e', 1.4);
      dp_ell(c, -7, -14, 5, 3, 0.5, '#ff7ab0', dp_OL, 1.3); dp_ell(c, 7, -14, 5, 3, -0.5, '#ff7ab0', dp_OL, 1.3); dp_circ(c, 0, -14, 2, '#ff4f8b', dp_OL, 1); } };
  return { tint: '#fff6da', face: { eyes: 'h', mouth: 'open' }, arms: [[-37, -2], [40, 30]],
    deco: (c) => { dp_line(c, [-15, 23, -3, 32, 3, 32, 15, 23], '#5aa0ff', 3); dp_line(c, [-11, 23, 0, 31, 11, 23], '#ff5c93', 1.6); dp_circ(c, 0, 34, 5, '#ffd23f', dp_OL, 1.6); dp_star(c, 0, 34, 2.6, '#fff3a8', 0); },
    hold: (c) => { dp_rr(c, -44, -5, 14, 3.5, 1, '#e8b830', dp_OL, 1.4); dp_rr(c, -40, -9, 6, 5, 1, '#ffd23f', dp_OL, 1.4);
      c.beginPath(); c.moveTo(-47, -27); c.lineTo(-27, -27); c.quadraticCurveTo(-28, -12, -37, -10); c.quadraticCurveTo(-46, -12, -47, -27); c.closePath(); dp_fs(c, '#ffd23f', dp_OL, 2);
      c.beginPath(); c.arc(-47, -21, 4, 1.6, 4.7); c.moveTo(-27, -25); c.arc(-27, -21, 4, -1.5, 1.6); dp_st(c, dp_OL, 1.8); dp_star(c, -37, -20, 3.4, '#fff3a8', 0); dp_spark(c, -24, -34, 3, '#ffd23f'); },
    top: (c) => { for (let i = 0; i < 6; i++) for (const s of [-1, 1]) { const a = dp_PI * (1.5 + s * (0.1 + i * 0.065)); dp_leaf(c, Math.cos(a) * 36, 24 + Math.sin(a) * 38, 5, a + s * 0.9, i % 2 ? '#7cc96b' : '#5fae56'); } } };
};

/* 16. Muzyczne */
dp_REG[15] = function (v) {
  if (v === 0) return { tint: '#e9e4ff', face: { eyes: 'h', mouth: 'open' }, arms: [[-34, 19], [16, 36]],
    hold: (c) => { dp_line(c, [14, 32, -44, 16], dp_OL, 6); dp_line(c, [14, 32, -44, 16], '#a8703f', 4); dp_rr(c, -49, 11, 8, 7, 2, '#7a4a2a', dp_OL, 1.4);
      dp_ell(c, 24, 33, 11, 8.5, -0.3, '#ff7aa8', dp_OL, 2.2); dp_ell(c, 15, 30, 8, 6.5, -0.3, '#ff7aa8', dp_OL, 2.2); dp_ell(c, 24, 33, 10, 7.4, -0.3, '#ff7aa8', 0);
      dp_circ(c, 19, 31.5, 2.8, '#5a3640', 0); dp_line(c, [27, 35, 30, 35.5], '#ffffff', 1.6);
      dp_note(c, 32, -18, '#ff9cc6'); dp_note(c, -30, -22, '#7ac8ff'); } };
  if (v === 1) return { tint: '#ffe0f0', face: { eyes: 'c', lashes: 1, mouth: 'open' }, arms: [[-40, 28], [22, 35]],
    hold: (c) => { dp_line(c, [22, 35, 14, 27], dp_OL, 5); dp_line(c, [22, 35, 14, 27], '#3a3540', 3); dp_circ(c, 12, 24.5, 4.6, '#d9dde8', dp_OL, 1.8);
      dp_line(c, [9, 23, 15, 23], '#9aa3b5', 1); dp_line(c, [9, 26, 15, 26], '#9aa3b5', 1); dp_note(c, 28, -4, '#ff7ab0'); dp_note(c, 36, -22, '#b79bff'); dp_spark(c, -32, -16, 3, '#ffd23f'); },
    top: (c) => { dp_star(c, -18, -12, 6.5, '#ffd23f', dp_OL, 1.6); } };
  if (v === 2) return { tint: '#fff0d6', face: { brows: 'det', mouth: 'open' }, arms: [[-36, 8], [36, 8]],
    hold: (c) => { for (const s of [-1, 1]) { dp_line(c, [s * 36, 8, s * 28, -16], dp_OL, 4); dp_line(c, [s * 36, 8, s * 28, -16], '#e8c48a', 2.2); dp_circ(c, s * 28, -17, 2.4, '#e8c48a', dp_OL, 1.2); }
      dp_rr(c, -23, 32, 46, 12, 3, '#ff5a6e', dp_OL, 2.2); dp_line(c, [-20, 34, -12, 42, -4, 34, 4, 42, 12, 34, 20, 42], '#ffffff', 1.6);
      dp_ell(c, 0, 32, 23, 4.5, 0, '#fffaf0', dp_OL, 2); },
    top: (c) => { dp_spark(c, -20, -26, 3, '#ffd23f'); dp_spark(c, 22, -28, 3, '#ffd23f'); } };
  if (v === 3) return { tint: '#d9f4ff', face: { eyes: 'c', mouth: 'cat' },
    top: (c) => { c.beginPath(); c.ellipse(0, 24, 41, 43, 0, dp_PI * 1.12, dp_PI * 1.88); dp_st(c, dp_OL, 7.4); c.beginPath(); c.ellipse(0, 24, 41, 43, 0, dp_PI * 1.12, dp_PI * 1.88); dp_st(c, '#b79bff', 4.8);
      for (const s of [-1, 1]) { dp_rr(c, s * 38 - 6, -1, 12, 19, 5, '#ff7aa8', dp_OL, 2); dp_rr(c, s * 38 - 3, 2, 6, 13, 3, '#ffc2dd', 0); }
      dp_note(c, -22, -24, '#ff7aa8'); dp_note(c, 16, -30, '#7ac8ff'); } };
  return { tint: '#fff3e0', face: { eyes: 'h', mouth: 'none', blushC: 'rgba(255,90,130,0.6)' }, arms: [[17, 29], null],
    hold: (c) => { dp_rr(c, 2, 19, 31, 5, 2.5, '#ffd23f', dp_OL, 1.6); for (const x of [12, 17, 22]) dp_rr(c, x, 14, 3, 5, 1, '#ffd23f', dp_OL, 1.2);
      dp_poly(c, [31, 18, 45, 9, 45, 35, 31, 25], '#ffd23f', dp_OL, 1.8); dp_ell(c, 45, 22, 3, 13, 0, '#f0b820', dp_OL, 1.8); dp_circ(c, 1, 21.5, 2.2, '#e8b830', dp_OL, 1.2);
      dp_note(c, 40, -8, '#ff7aa8'); dp_note(c, 30, -20, '#7ac8ff'); },
    top: (c) => { dp_domeCap(c, '#5a78c4', '#ffd23f', 18); dp_ell(c, 0, -27, 4, 6, 0, '#ff5c93', dp_OL, 1.4); } };
};

/* 17. Czarodziejskie */
function dp_wand(c, x0, y0, x1, y1, star, stick) {
  dp_line(c, [x0, y0, x1, y1], dp_OL, 4.2); dp_line(c, [x0, y0, x1, y1], stick || '#ff9cc6', 2.2);
  dp_star(c, x1, y1 - 4, 6.5, star || '#ffe14d', dp_OL, 1.7); dp_spark(c, x1 - 9, y1 - 12, 2.8, '#ffd23f'); dp_spark(c, x1 - 3, y1 + 6, 2.2, '#ffffff');
}
dp_REG[16] = function (v) {
  if (v === 0) return { tint: '#e9ffe0', crimp: '#d4f2c6', face: { eyeR: 'h', mouth: 'open' },
    top: (c) => { dp_ell(c, 0, -11, 38, 7, 0, '#8e5cc9', dp_OL, 2.2);
      c.beginPath(); c.moveTo(-19, -12); c.lineTo(-6, -36); c.quadraticCurveTo(3, -47, 19, -43); c.quadraticCurveTo(8, -39, 7, -32); c.lineTo(19, -12); c.closePath(); dp_fs(c, '#9b6ad6', dp_OL, 2.3);
      dp_rr(c, -19, -18, 38, 5.5, 2, '#ff9cc6', dp_OL, 1.6); dp_rr(c, -4, -19.5, 8, 8, 1.5, '#ffd23f', dp_OL, 1.4); dp_rr(c, -1.6, -17, 3.2, 3, 0.5, '#ff9cc6', 0);
      dp_spark(c, -28, -26, 3.2, '#ffd23f'); dp_spark(c, 30, -28, 2.6, '#ff9cc6'); } };
  if (v === 1) return { tint: '#e3ecff', face: { brows: 'up' }, arms: [[-40, 28], null],
    deco: (c) => { dp_star(c, -24, 30, 3.2, '#ffe14d', 0); dp_star(c, 22, 32, 2.8, '#ffe14d', 0); dp_star(c, 2, 36, 2.2, '#ffffff', 0); },
    hold: (c) => { dp_line(c, [-40, 34, -43, -18], dp_OL, 4.6); dp_line(c, [-40, 34, -43, -18], '#a8703f', 2.8); dp_circ(c, -43, -23, 6.4, '#c9a3ff', dp_OL, 1.8); dp_spark(c, -45, -25, 2.6, '#fff'); },
    top: (c) => { dp_ell(c, 0, -11, 36, 6.5, 0, '#3d5fc9', dp_OL, 2.2); c.beginPath(); c.moveTo(-18, -12); c.quadraticCurveTo(-6, -30, 3, -47); c.quadraticCurveTo(8, -30, 18, -12); c.closePath(); dp_fs(c, '#4a6fd8', dp_OL, 2.3);
      dp_star(c, -5, -22, 3.4, '#ffe14d', 0); dp_star(c, 7, -30, 2.6, '#ffe14d', 0); dp_star(c, 6, -17, 2.2, '#ffffff', 0);
      c.beginPath(); c.arc(-2, -33, 3.2, 0.6, 4.6); c.arc(-0.6, -33.8, 2.6, 4.2, 0.9, true); c.closePath(); dp_fs(c, '#ffe14d', 0); } };
  if (v === 2) return { tint: '#fff0fa', face: { lashes: 1, iris: '#ff7ab0', mouth: 'cat' }, arms: [null, [40, 28]],
    back: (c) => { for (const s of [-1, 1]) { dp_ell(c, s * 36, -6, 15, 10, s * -0.6, 'rgba(190,230,255,0.85)', dp_OL, 1.8); dp_ell(c, s * 38, 14, 10, 7, s * 0.5, 'rgba(255,200,235,0.9)', dp_OL, 1.8);
      dp_spark(c, s * 40, -8, 2.4, '#ffffff'); } },
    hold: (c) => dp_wand(c, 40, 28, 43, 4),
    top: (c) => { for (const [x, col] of [[-10, '#ff9cc0'], [0, '#c9a3ff'], [10, '#ff9cc0']]) { for (let i = 0; i < 5; i++) dp_circ(c, x + Math.cos(i * 1.257) * 2.8, -17 + Math.sin(i * 1.257) * 2.8, 2.2, col, dp_OL, 0.9); dp_circ(c, x, -17, 1.4, '#ffe14d', 0); } } };
  if (v === 3) return { tint: '#ffffff', crimp: '#f4eefc', face: { eyes: 'c', lashes: 1 },
    back: (c) => { for (const s of [-1, 1]) dp_poly(c, [s * 15, -12, s * 22, -26, s * 27, -8], '#ffffff', dp_OL, 2); },
    top: (c) => { const cs = ['#ff9cc0', '#c9a3ff', '#9fd3ff', '#9fe8c8', '#ffe27a', '#ff9cc0'];
      for (let i = 0; i < 6; i++) { const a = dp_PI * (1.1 + i * 0.075); dp_circ(c, Math.cos(a) * 34, 24 + Math.sin(a) * 37, 6.4, cs[i], dp_OL, 1.6); }
      dp_poly(c, [-6, -15, 0, -42, 6, -15], '#ffd96b', dp_OL, 2); dp_line(c, [-4.5, -21, 4, -24], '#e8b830', 1.4); dp_line(c, [-3.2, -28, 2.8, -30.5], '#e8b830', 1.4); dp_line(c, [-1.8, -35, 1.6, -36.5], '#e8b830', 1.4);
      dp_spark(c, 22, -26, 3, '#ffd23f'); dp_spark(c, 30, -12, 2.4, '#ff9cc6'); } };
  return { tint: '#fff6ea', face: { mouth: 'grin' }, arms: [[-40, 30], [40, 28]],
    deco: (c) => { dp_poly(c, [0, 30, -9, 25.5, -9, 34.5], '#ff4d5e', dp_OL, 1.6); dp_poly(c, [0, 30, 9, 25.5, 9, 34.5], '#ff4d5e', dp_OL, 1.6); dp_circ(c, 0, 30, 2.3, '#d93a4c', dp_OL, 1.2); },
    hold: (c) => dp_wand(c, 40, 28, 45, 6, '#ffffff', '#2e2a33'),
    top: (c) => { dp_ell(c, 0, -14, 27, 5.5, 0, '#4a3470', dp_OL, 2); dp_rr(c, -16, -42, 32, 29, 3, '#5a3d8a', dp_OL, 2.2); dp_rr(c, -16, -21, 32, 5, 1, '#ff5c93', 0);
      dp_star(c, -7, -31, 3, '#ffe14d', 0); dp_star(c, 6, -35, 2.4, '#ffe14d', 0); dp_star(c, 5, -27, 2, '#ffffff', 0); } };
};

/* 18. Kucharskie */
function dp_toque(c, col, s) { s = s || 1;
  for (const [x, y, r] of [[-12, -28, 10], [12, -28, 10], [0, -33, 11.5]]) dp_circ(c, x * s, -17 + (y + 17) * s, r * s, col, dp_OL, 2.2);
  for (const [x, y, r] of [[-12, -28, 10], [12, -28, 10], [0, -33, 11.5]]) dp_circ(c, x * s, -17 + (y + 17) * s, r * s - 1.2, col, 0);
  dp_rr(c, -20 * s, -21, 40 * s, 9, 3, col, dp_OL, 2.2); dp_line(c, [-7 * s, -20, -7 * s, -14], dp_mix(col, '#9a8aa0', 0.3), 1.2); dp_line(c, [7 * s, -20, 7 * s, -14], dp_mix(col, '#9a8aa0', 0.3), 1.2);
}
dp_REG[17] = function (v) {
  if (v === 0) return { tint: '#fff6ea', face: { eyes: 'h', mouth: 'open' }, arms: [[-40, 30], [40, 28]],
    deco: (c) => { dp_rr(c, -31, 28, 62, 5.5, 2.7, '#ff5a6e', dp_OL, 1.8); dp_poly(c, [-4, 31, 4, 31, 0, 39], '#ff5a6e', dp_OL, 1.6); dp_circ(c, 0, 31, 2.4, '#d93a4c', dp_OL, 1.2); },
    hold: (c) => { dp_line(c, [40, 30, 44, -4], dp_OL, 4.6); dp_line(c, [40, 30, 44, -4], '#e0b070', 2.8); dp_ell(c, 44.5, -9, 4.8, 6.8, 0.08, '#e0b070', dp_OL, 2); dp_ell(c, 44.5, -9, 2.6, 4.2, 0.08, '#c99050', 0); },
    top: (c) => dp_toque(c, '#ffffff') };
  if (v === 1) return { tint: '#ffe9c9', face: { mouth: 'open' }, arms: [[15, 33], [36, 13]],
    deco: (c) => { dp_circ(c, -25, 15, 1.6, '#ffffff', 0); dp_circ(c, -21.5, 13, 1.1, '#ffffff', 0); dp_circ(c, -27, 19, 1.1, '#ffffff', 0); },
    hold: (c) => { dp_ell(c, 26, 22, 6.5, 19, 0.72, '#e8a85a', dp_OL, 2.2); for (const t of [-0.5, 0, 0.5]) { const x = 26 + Math.sin(0.72) * -t * 22, y = 22 + Math.cos(0.72) * t * 22; dp_line(c, [x - 3, y - 2.5, x + 3, y + 1], '#c07a32', 1.6); } },
    top: (c) => { dp_ell(c, 0, -17, 27, 8.5, 0, '#ffffff', dp_OL, 2.2); dp_rr(c, -22, -15, 44, 6, 3, '#f1ece4', dp_OL, 1.8); } };
  if (v === 2) return { tint: '#ffe4ef', face: { eyes: 'c', mouth: 'tongue' }, arms: [[-40, 31], [40, 29]],
    hold: (c) => { dp_rr(c, -49, 20, 17, 11, 2, '#fff3c4', dp_OL, 1.8); c.beginPath(); c.moveTo(-49, 23); for (let x = -49; x <= -32; x += 4.25) c.quadraticCurveTo(x + 2.1, 27, x + 4.25, 23); c.lineTo(-32, 20); c.lineTo(-49, 20); c.closePath(); dp_fs(c, '#ff9cc6', 0);
      dp_rr(c, -49, 20, 17, 11, 2, null, dp_OL, 1.8); dp_circ(c, -40.5, 17.5, 2.8, '#ff3d5e', dp_OL, 1.3);
      dp_line(c, [40, 29, 42, 12], dp_OL, 4.6); dp_line(c, [40, 29, 42, 12], '#ff7ab0', 2.6); for (const r of [3, 5.5]) dp_ell(c, 43, 2, r, 10, 0.08, null, '#b8c2d2', 1.6); },
    top: (c) => dp_toque(c, '#ffc2dd', 0.82) };
  if (v === 3) return { tint: '#fff3d6', face: { brows: 'up', mouth: 'o' }, arms: [[-40, 30], [40, 30]],
    hold: (c) => { dp_line(c, [40, 30, 37, 5], dp_OL, 5.4); dp_line(c, [40, 30, 37, 5], '#5a4a5a', 3.4);
      dp_ell(c, 37, -3, 12, 7.5, 0, '#3a3540', dp_OL, 2.2); dp_ell(c, 37, -4, 9.5, 5.5, 0, '#55505e', 0);
      dp_ell(c, 36, -5, 7, 4, 0.2, '#ffffff', 0); dp_circ(c, 37, -5.5, 2.6, '#ffc93f', dp_OL, 1); },
    top: (c) => { dp_domeCap(c, '#ff5a6e', '#e8475c', 21); for (const p of [[-16, -15], [-4, -23], [9, -20], [20, -12], [-24, -7]]) dp_circ(c, p[0], p[1], 2, '#ffffff', 0);
      dp_ell(c, -35, -5, 5, 3, -0.6, '#ff5a6e', dp_OL, 1.5); dp_ell(c, -36, 2, 4.5, 3, 0.4, '#ff5a6e', dp_OL, 1.5); } };
  return { tint: '#f6f6ff', face: { eyes: 'c' }, arms: [[-40, 30], [37, -5]],
    deco: (c) => { dp_poly(c, [-6, 27, -14, 32, -6, 37], '#ffffff', dp_OL, 1.3); dp_poly(c, [6, 27, 14, 32, 6, 37], '#ffffff', dp_OL, 1.3);
      dp_poly(c, [0, 30, -7, 26.5, -7, 33.5], '#2e2a33', dp_OL, 1.3); dp_poly(c, [0, 30, 7, 26.5, 7, 33.5], '#2e2a33', dp_OL, 1.3); dp_circ(c, 0, 30, 1.8, '#2e2a33', 0); },
    hold: (c) => { dp_rr(c, -45, 31, 9, 13, 1.5, '#ffffff', dp_OL, 1.6);
      dp_ell(c, 36, -10.5, 13, 3.2, 0, '#d9dde8', dp_OL, 1.8); c.beginPath(); c.ellipse(36, -13, 10, 9, 0, dp_PI, dp_PI * 2); c.closePath(); dp_fs(c, '#e6eaf2', dp_OL, 2);
      dp_circ(c, 36, -23, 2, '#c9d3e6', dp_OL, 1.2); dp_line(c, [30, -19, 33, -21], '#ffffff', 1.6); } };
};

/* 19. Pirackie — przyjazne, bez czaszek */
function dp_tricorn(c) {
  c.beginPath(); c.moveTo(-38, -8); c.quadraticCurveTo(-34, -34, 0, -36); c.quadraticCurveTo(34, -34, 38, -8);
  c.quadraticCurveTo(20, -17, 0, -13); c.quadraticCurveTo(-20, -17, -38, -8); c.closePath(); dp_fs(c, '#3a3540', dp_OL, 2.3);
  c.beginPath(); c.moveTo(38, -8); c.quadraticCurveTo(20, -17, 0, -13); c.quadraticCurveTo(-20, -17, -38, -8); dp_st(c, '#ffd23f', 2.4);
  dp_heart(c, 0, -24, 5.5, '#ff5c93', dp_OL, 1.4); dp_spark(c, -1.8, -25.5, 1.6, '#fff');
}
function dp_bandana(c, col, dots) {
  c.beginPath(); c.ellipse(0, -7, 32, 22, 0, dp_PI, dp_PI * 2); c.closePath(); dp_fs(c, col, dp_OL, 2.3);
  for (const p of [[-18, -12], [-6, -21], [8, -19], [20, -11], [-2, -11]]) dp_circ(c, p[0], p[1], 2, dots, 0);
  dp_poly(c, [31, -8, 42, -14, 40, -4], col, dp_OL, 1.8); dp_poly(c, [31, -8, 43, -2, 36, 3], col, dp_OL, 1.8); dp_circ(c, 31, -8, 3, col, dp_OL, 1.6);
}
dp_REG[18] = function (v) {
  if (v === 0) return { tint: '#ffe9d3', face: { eyeR: 'none', mouth: 'grin' },
    deco: (c) => { dp_line(c, [8, 8, -24, -4], '#2e2a33', 1.8); dp_ell(c, 12.5, 13, 6.8, 6.4, 0, '#2e2a33', dp_OL, 1.4); dp_heart(c, 12.5, 13, 2.2, '#ff5c93', 0);
      dp_circ(c, -38, 24, 4, null, dp_OL, 3.6); dp_circ(c, -38, 24, 4, null, '#ffd23f', 2); },
    top: (c) => dp_bandana(c, '#ff5a6e', '#ffffff') };
  if (v === 1) return { tint: '#fff3e3', face: { brows: 'det' }, arms: [[-38, 26], null],
    pattern: (c) => { dp_lowerBand(c, 28, '#3b4f8c'); for (const x of [-6, 6]) { c.fillStyle = '#ffd23f'; c.beginPath(); c.arc(x, 33, 1.6, 0, dp_PI * 2); c.arc(x, 38.5, 1.6, 0, dp_PI * 2); c.fill(); } },
    hold: (c) => { dp_line(c, [-36, 28, -47, 4], dp_OL, 7.4); dp_line(c, [-36, 28, -47, 4], '#d9a256', 5.2); dp_line(c, [-40, 19, -44, 11], '#ffd23f', 5.2);
      dp_ell(c, -47.5, 3, 4, 2.2, 0.42, '#7ac8ff', dp_OL, 1.3); },
    top: (c) => dp_tricorn(c) };
  if (v === 2) return { tint: '#fff4e0', face: { mouth: 'open' },
    pattern: (c) => { for (let y = 24; y < 44; y += 6) { c.fillStyle = '#5aa0ff'; c.fillRect(-45, y, 90, 3); } },
    top: (c) => { c.beginPath(); c.moveTo(4, -17); c.quadraticCurveTo(16, -6, 22, -8); c.quadraticCurveTo(14, -12, 12, -20); c.closePath(); dp_fs(c, '#ff5a6e', dp_OL, 1.6);
      dp_ell(c, 3, -25, 9, 11, -0.2, '#3fcf6e', dp_OL, 2); dp_ell(c, 6, -24, 4.5, 8, -0.4, '#2fae58', dp_OL, 1.3); dp_circ(c, 2, -35, 7.2, '#3fcf6e', dp_OL, 2);
      c.beginPath(); c.moveTo(7, -38); c.quadraticCurveTo(15, -37, 12, -29); c.quadraticCurveTo(10, -33, 7, -32); c.closePath(); dp_fs(c, '#ffb33f', dp_OL, 1.4);
      dp_circ(c, 3, -36.5, 1.9, dp_INK, 0); dp_circ(c, 2.4, -37.2, 0.7, '#fff', 0); dp_ell(c, -2, -33, 2, 1.3, 0, 'rgba(255,120,150,0.6)', 0);
      dp_ell(c, -4, -42, 2, 4, -0.3, '#ffd23f', dp_OL, 1.2); dp_line(c, [-2, -15, -2, -13], dp_OL, 1.6); dp_line(c, [6, -15, 6, -13], dp_OL, 1.6); } };
  if (v === 3) return { tint: '#fff0dc', face: { brows: 'up', mouth: 'o' }, arms: [[-25, 33], [25, 33]],
    hold: (c) => { dp_rr(c, -23, 27, 46, 15, 2, '#f6e3b4', dp_OL, 1.8); dp_ell(c, -23, 34.5, 3, 7.5, 0, '#ead19a', dp_OL, 1.6); dp_ell(c, 23, 34.5, 3, 7.5, 0, '#ead19a', dp_OL, 1.6);
      c.save(); c.setLineDash([2.4, 2.4]); c.beginPath(); c.moveTo(-14, 38); c.quadraticCurveTo(-6, 28, 2, 36); c.quadraticCurveTo(8, 40, 11, 32); dp_st(c, '#d9566b', 1.5); c.restore();
      dp_line(c, [11, 29.5, 16, 34.5], '#ff3d5e', 2); dp_line(c, [16, 29.5, 11, 34.5], '#ff3d5e', 2); dp_leaf(c, -15, 31, 2.6, 0.5, '#7cc96b'); },
    top: (c) => dp_bandana(c, '#5aa0ff', '#ffffff') };
  return { tint: '#ffeed6', face: { eyes: 'star', mouth: 'open' }, arms: [[-23, 34], [23, 34]],
    hold: (c) => { for (const p of [[-12, 28], [-4, 26.5], [5, 27], [13, 28.5], [-8, 29.5], [9, 30]]) { dp_ell(c, p[0], p[1], 4, 3, 0, '#ffd23f', dp_OL, 1.2); dp_ell(c, p[0], p[1] - 0.4, 2, 1.3, 0, '#ffe98a', 0); }
      dp_poly(c, [0, 24, 3, 27, 0, 30, -3, 27], '#ff5c93', dp_OL, 1); dp_rr(c, -21, 31, 42, 13, 3, '#b07a4f', dp_OL, 2); dp_rr(c, -21, 31, 42, 3.5, 1.5, '#ffd23f', dp_OL, 1.3);
      dp_rr(c, -3.5, 33, 7, 6, 1.5, '#ffd23f', dp_OL, 1.2); dp_spark(c, -16, 20, 3, '#ffe14d'); dp_spark(c, 17, 21, 2.6, '#ffffff'); },
    top: (c) => { c.save(); c.translate(0, -3); c.scale(0.8, 0.8); dp_tricorn(c); c.restore(); } };
};

/* 20. Dinozaury */
dp_REG[19] = function (v) {
  if (v === 0) return { tint: '#fff4e2', face: { mouth: 'open' },
    back: (c) => { for (let i = 0; i < 6; i++) { const a = dp_PI * (1.22 + i * 0.112), cx = Math.cos(a), sy = Math.sin(a);
        dp_poly(c, [cx * 41 - sy * 5, 24 + sy * 43 + cx * 5, cx * 52, 24 + sy * 53, cx * 41 + sy * 5, 24 + sy * 43 - cx * 5], '#ffb3cf', dp_OL, 1.8); }
      c.beginPath(); c.moveTo(30, 36); c.quadraticCurveTo(48, 36, 50, 24); c.quadraticCurveTo(44, 30, 32, 28); c.closePath(); dp_fs(c, '#8fd67a', dp_OL, 2); },
    top: (c) => { c.beginPath(); c.ellipse(0, 24, 42, 44, 0, dp_PI * 1.08, dp_PI * 1.92); c.quadraticCurveTo(0, -12, -40.6, 13.4); c.closePath(); dp_fs(c, '#8fd67a', dp_OL, 2.3);
      for (const t of [0.12, 0.26, 0.74, 0.88]) { const x = 40.6 * (1 - 2 * t), y = (1 - t) * (1 - t) * 13.4 + 2 * t * (1 - t) * -12 + t * t * 13.4; dp_poly(c, [x - 2.6, y - 0.6, x + 2.6, y - 0.6, x, y + 3.6], '#ffffff', dp_OL, 1); }
      dp_circ(c, -14, -8, 2.4, '#7cc96b', 0); dp_circ(c, 16, -10, 3, '#7cc96b', 0); dp_circ(c, 2, -17, 2, '#7cc96b', 0); } };
  if (v === 1) return { tint: '#ffe0b3', crimp: '#ffd196', face: {},
    back: (c) => { c.beginPath(); c.ellipse(0, 6, 46, 35, 0, dp_PI, dp_PI * 2); c.closePath(); dp_fs(c, '#ff9f68', dp_OL, 2.2);
      for (let i = 0; i <= 8; i++) { const a = dp_PI * (1.04 + i * 0.115); dp_circ(c, Math.cos(a) * 44, 6 + Math.sin(a) * 33, 3, '#ffd23f', dp_OL, 1.2); }
      for (const s of [-1, 1]) dp_poly(c, [s * 8, -13, s * 15, -38, s * 19, -11], '#fff6e0', dp_OL, 2); },
    deco: (c) => dp_poly(c, [-3.2, 4.5, 0, -3, 3.2, 4.5], '#fff6e0', dp_OL, 1.5) };
  if (v === 2) return { tint: '#c8efc0', noCrimp: true, face: { eyes: 'h', mouth: 'tongue' },
    back: (c) => { const cs = ['#ffb3cf', '#ffd96b', '#b79bff']; for (let i = 0; i < 7; i++) { const a = dp_PI * (1.14 + i * 0.12), cx = Math.cos(a), sy = Math.sin(a), h = i === 3 ? 15 : (i === 2 || i === 4 ? 13 : 10), w = 6.5;
      dp_poly(c, [cx * 36 - sy * w, 24 + sy * 38 + cx * w, cx * (38 + h * 0.6) - sy * w * 0.9, 24 + sy * (40 + h * 0.6) + cx * w * 0.9, cx * (38 + h), 24 + sy * (40 + h), cx * (38 + h * 0.6) + sy * w * 0.9, 24 + sy * (40 + h * 0.6) - cx * w * 0.9, cx * 36 + sy * w, 24 + sy * 38 - cx * w], cs[i % 3], dp_OL, 1.8); } },
    pattern: (c) => { for (const p of [[-24, 0, 3], [-30, 20, 2.4], [26, 4, 3], [30, 24, 2.2], [-12, 33, 2.6], [14, 34, 2]]) dp_circ(c, p[0], p[1], p[2], '#a8dc9e', 0); } };
  if (v === 3) return { tint: '#d7f5c8', crimp: '#c5ebb3', face: { eyes: 'big', iris: '#5fd08a', mouth: 'open' },
    deco: (c) => { c.beginPath(); c.moveTo(-45, 30); const xs = [-45, -36, -27, -18, -9, 0, 9, 18, 27, 36, 45]; xs.forEach((x, i) => c.lineTo(x, i % 2 ? 26.5 : 32));
      c.bezierCurveTo(47, 42, 30, 47, 0, 47); c.bezierCurveTo(-30, 47, -47, 42, -45, 30); c.closePath(); dp_fs(c, '#fffaf0', dp_OL, 2.2);
      for (const p of [[-28, 38, 3], [-10, 42, 2.4], [12, 39, 3.2], [30, 37, 2.4]]) dp_circ(c, p[0], p[1], p[2], '#9fd3ff', 0); },
    top: (c) => { c.beginPath(); c.moveTo(-19, -11); c.quadraticCurveTo(0, -38, 19, -11); [[13, -15], [7, -10], [1, -15], [-5, -10], [-11, -15]].forEach((p) => c.lineTo(p[0], p[1])); c.closePath(); dp_fs(c, '#fffaf0', dp_OL, 2.2);
      dp_circ(c, -6, -20, 2, '#9fd3ff', 0); dp_circ(c, 6, -23, 2.4, '#9fd3ff', 0); } };
  return { tint: '#ffd9c7', crimp: '#ffc8b0', face: { mouth: 'cat' },
    back: (c) => { for (const s of [-1, 1]) { c.beginPath(); c.moveTo(s * 30, 4); c.lineTo(s * 49, -24); c.quadraticCurveTo(s * 43, -9, s * 48, 1); c.quadraticCurveTo(s * 40, 3, s * 43, 14); c.quadraticCurveTo(s * 36, 14, s * 34, 26); c.closePath(); dp_fs(c, '#b79bff', dp_OL, 2);
      dp_line(c, [s * 32, 8, s * 47, -18], '#9a7ee8', 1.4); dp_line(c, [s * 33, 12, s * 45, 0], '#9a7ee8', 1.2); } },
    top: (c) => { c.beginPath(); c.moveTo(8, -14); c.quadraticCurveTo(-4, -32, -27, -35); c.quadraticCurveTo(-16, -24, -10, -12); c.closePath(); dp_fs(c, '#9a7ee8', dp_OL, 2); c.beginPath(); c.moveTo(1, -15); c.quadraticCurveTo(-8, -27, -20, -31); dp_st(c, '#c9b3ff', 1.4); } };
};

// ================= CODZIENNY PREZENT I KOLEKCJA DUMPLINGÓW =================
const todayKey = () => { const d = new Date(); return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate(); };
save.dumps = save.dumps || {};
const dKey = (c, v) => c + '-' + v, dumpCount = () => Object.keys(save.dumps).length, DUMP_TOTAL = DUMPLING_CATS.reduce((a, c) => a + c.items.length, 0);
const dumpImgs = new Map();
function dumpURL(c, v, size = 112) {
  const k = c + '-' + v + '-' + size;
  if (!dumpImgs.has(k)) { const cv = document.createElement('canvas'); cv.width = cv.height = size; const x = cv.getContext('2d'); if (c < 0) drawDumplingSilhouette(x, size); else drawDumpling(x, size, c, v); dumpImgs.set(k, cv.toDataURL()); }
  return dumpImgs.get(k);
}
function rollDumpling() {   // najpierw te, których jeszcze nie ma w kolekcji
  const all = []; DUMPLING_CATS.forEach((cat, c) => cat.items.forEach((_, v) => all.push([c, v])));
  const fresh = all.filter(([c, v]) => !save.dumps[dKey(c, v)]), pool = fresh.length ? fresh : all;
  const r = (crypto.getRandomValues ? crypto.getRandomValues(new Uint32Array(1))[0] / 4294967296 : Math.random());   // prawdziwy los
  return pool[Math.floor(r * pool.length)];
}
function dumpHud(bump) { $('dumpN').textContent = dumpCount(); if (bump) { const b = $('dumpBtn'); b.classList.remove('bump'); void b.offsetWidth; b.classList.add('bump'); } }
function openGift(reason) {
  if (state !== 'play') { setTimeout(() => openGift(reason), 1500); return; }
  const el = $('gift'), [c, v] = rollDumpling(); let taps = 0;
  state = 'gift'; stickRelease(); el.innerHTML = `<div class="gbox">${boxSVG(reason === 'day' ? 'pink' : 'gold')}</div>`; el.style.display = 'flex';
  say(reason === 'found' ? 'Znalazłaś ukryte pudełko z dumplingiem! Stuknij je trzy razy!' : reason === 'level' ? 'Za nowy poziom masz złote pudełko! Stuknij je trzy razy!' : `${callName()}! Pudełko z dumplingiem! Stuknij je trzy razy, żeby je rozbić!`);
  const box = el.querySelector('.gbox');
  el.onpointerdown = e => {   // 1. i 2. stuknięcie: pęknięcia, 3.: pudełko się rozpada
    e.stopPropagation(); if (taps >= 3) return; taps++; say(NUMC[taps] + '!');
    box.classList.remove('shake'); void box.offsetWidth; box.classList.add('shake', 'c' + taps);
    if (taps < 3) { SFX.pop(); noise(0.12, 4000, 1500, 0.25); }
    else { box.classList.add('boom'); noise(0.45, 5000, 300, 0.5); SFX.boing(); setTimeout(reveal, 650); }
  };
  function reveal() {
    const k = dKey(c, v), isNew = !save.dumps[k]; save.dumps[k] = (save.dumps[k] || 0) + 1;
    if (reason === 'day') save.giftDay = todayKey(); persist(); dumpHud(true);
    SFX.buy(); setTimeout(() => SFX.gem(), 350);
    const cat = DUMPLING_CATS[c], name = cat.items[v];
    el.innerHTML = `<div class="rays"></div><img class="gdump" src="${dumpURL(c, v, 256)}"><div class="gcat">${cat.icon}${isNew ? '<span class="new">✨</span>' : ''}</div><div class="gok">✓</div>`;
    say((reason === 'found' ? 'Znalazłaś ukrytego dumplinga! ' : '') + `Wylosowałaś: ${name}! ` + (isNew ? 'Nowy w twojej kolekcji!' : `Masz już takiego! Teraz masz ${['', '', 'dwa', 'trzy', 'cztery', 'pięć'][Math.min(5, save.dumps[k])] || 'dużo'}!`));
    el.onpointerdown = e => { e.stopPropagation(); if (e.target.closest('.gok')) { el.style.display = 'none'; el.onpointerdown = null; state = 'play'; SFX.pop();
      if (reason === 'day') setTimeout(() => { const n = hiddenLeft(); if (n) say(`Dziś w miasteczku ukryło się ${['', 'jedno', 'dwa', 'trzy', 'cztery', 'pięć'][n]} ${n === 1 ? 'złote ciasteczko' : n < 5 ? 'złote ciasteczka' : 'złotych ciasteczek'} z dumplingiem! Poszukaj ich!`, true); }, 900); } };
  }
}
// pudełko-niespodzianka (własny projekt): wieczko z kokardą, dwie połówki z pęknięciem pośrodku, znak zapytania
function boxSVG(kind) {
  const [a, b, lid] = kind === 'gold' ? ['#ffe066', '#f59f00', '#e67700'] : ['#ffa8d6', '#f06595', '#d6336c'];
  const dots = (x0, x1) => Array.from({ length: 7 }, (_, i) => `<circle cx="${x0 + ((i * 37) % (x1 - x0 - 16)) + 8}" cy="${90 + ((i * 53) % 100)}" r="${5 + (i % 3) * 2}" fill="#fff" opacity=".55"/>`).join('');
  const jag = 'L92,95 L106,120 L94,148 L108,172 L100,200';
  return `<svg viewBox="0 0 200 230"><defs><linearGradient id="bg${kind}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient></defs>
    <ellipse class="shadow" cx="100" cy="214" rx="78" ry="10" fill="rgba(0,0,0,.15)"/>
    <g class="halfL"><path d="M44,70 H100 ${jag} H44 Q30,200 30,186 V84 Q30,70 44,70 Z" fill="url(#bg${kind})" stroke="${lid}" stroke-width="3"/>${dots(30, 96)}</g>
    <g class="halfR"><path d="M100,70 H156 Q170,70 170,84 V186 Q170,200 156,200 H100 L108,172 L94,148 L106,120 L92,95 Z" fill="url(#bg${kind})" stroke="${lid}" stroke-width="3"/>${dots(104, 170)}</g>
    <g class="mark"><text x="100" y="160" text-anchor="middle" font-size="86" font-weight="900" font-family="system-ui,sans-serif" fill="#fff" stroke="${lid}" stroke-width="4" paint-order="stroke">?</text></g>
    <g class="crack k1"><path d="M100,72 L90,98 L104,118" fill="none" stroke="#5c2a3d" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/></g>
    <g class="crack k2"><path d="M104,118 L93,147 L107,171 L99,198" fill="none" stroke="#5c2a3d" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/><path d="M93,147 L70,140 M107,171 L132,180" fill="none" stroke="#5c2a3d" stroke-width="3" stroke-linecap="round"/></g>
    <g class="lid"><path d="M22,52 H178 Q186,52 186,60 V74 Q186,82 178,82 H22 Q14,82 14,74 V60 Q14,52 22,52 Z" fill="${lid}"/><rect x="91" y="52" width="18" height="30" fill="#fff"/>
      <ellipse cx="80" cy="40" rx="20" ry="12" fill="#fff" transform="rotate(-20 80 40)"/><ellipse cx="120" cy="40" rx="20" ry="12" fill="#fff" transform="rotate(20 120 40)"/><circle cx="100" cy="46" r="9" fill="#fff" stroke="${lid}" stroke-width="2"/></g>
    <circle class="flash" cx="100" cy="135" r="20" fill="#fff"/></svg>`;
}
// ----- ukryte dumplingi: codziennie 5 złotych „ciasteczek” w innych zakamarkach (nie ma ich na mapie) -----
const HIDE_SPOTS = [
  [9, 0.15, 101.5], [13.2, TOP, 98], [-10, TH, 93.2], [-26, TH, 77], [12.5, 0.15, 74], [-17.2, 0.15, 92.6], [-6.6, 0.15, 107.5], [27.5, 0.15, 110],   // plac zabaw
  [-60, 0.15, -60], [-30.5, 0.15, 30.5], [6, 0.15, -21], [-62.5, 0.15, 46.5],                                                                  // miasto
  [-155, 0.17, 10.5], [-149, 0.17, -47], [-132, 0.17, 44.5], [-92, 0.17, 26.5],                                                                // rynek, parking, park
  [30, 0.45, -142], [-22, 0.17, -71.6], [52, 0.17, -103.5], [-40, 0.17, -121], [60, 0.17, -78],                                                // plaża
  [77.5, 0.17, -23.6], [72, 0.17, 23.5], [130, 0.17, -24.5], [158, 0.17, 44],                                                                  // tor gokartowy
  [79, 0.17, 91], [62, 0.17, 71.2], [31.5, 0.17, 94], [100, 16.17, 121.5], [72, 0.17, 140], [124, 0.17, 108], [86, 0.17, 157],                    // sklep, parking, góra (taras), tor saneczkowy (v0.9.3)
  [-27.5, 0.15, -46], [-34, 0.15, -34], [43, 0.15, 58.5], [-46, 0.15, -12],                                                                 // przy butiku i w zaułkach miasta
];
const hash32 = str => { let h = 2166136261; for (const ch of str) h = Math.imul(h ^ ch.charCodeAt(0), 16777619); return h >>> 0; };
function hiddenToday() {   // ta sama piątka przez cały dzień
  const day = todayKey(); if (save.hidden?.day !== day) save.hidden = { day, found: [] };
  const rnd = mulberry32(hash32('ukryte-' + day)), idx = HIDE_SPOTS.map((_, i) => i);
  for (let i = idx.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [idx[i], idx[j]] = [idx[j], idx[i]]; }
  return idx.slice(0, 5);
}
const hiddenLeft = () => hiddenToday().filter(i => !save.hidden.found.includes(i)).length;
const mysteryTex = (() => {   // złoty dumpling ze znakiem zapytania
  const cv = document.createElement('canvas'); cv.width = cv.height = 128; const x = cv.getContext('2d');
  drawDumplingSilhouette(x, 128); x.globalCompositeOperation = 'source-atop';
  const g = x.createLinearGradient(0, 20, 0, 120); g.addColorStop(0, '#fff3bf'); g.addColorStop(0.5, '#ffd43b'); g.addColorStop(1, '#f08c00'); x.fillStyle = g; x.globalAlpha = 0.85; x.fillRect(0, 0, 128, 128);
  x.globalCompositeOperation = 'source-over'; x.globalAlpha = 1; x.fillStyle = '#fff'; x.strokeStyle = '#e67700'; x.lineWidth = 5; x.font = 'bold 54px system-ui,sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.strokeText('?', 64, 74); x.fillText('?', 64, 74);
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; return t;
})();
const hiddenSprites = [];
// złoty pieróg 3D (v0.9.3): pękaty półksiężyc z grzbietem i zakładkami, złoty blask
const goldMat = LM({ color: 0xffd43b, emissive: 0x7a4f00 }), goldGlow = canvasTex(128, 128, x => { const g = x.createRadialGradient(64, 64, 4, 64, 64, 64); g.addColorStop(0, 'rgba(255,244,180,.95)'); g.addColorStop(0.4, 'rgba(255,212,59,.45)'); g.addColorStop(1, 'rgba(255,212,59,0)'); x.fillStyle = g; x.fillRect(0, 0, 128, 128); });
function makeGoldDumpling() {
  const g = new THREE.Group(), d = new THREE.Group(); g.add(d);
  const body = new THREE.Mesh(GEO('dumpAll', () => { const mb = mergeB(); mb.add(new THREE.SphereGeometry(0.5, 20, 12), 0xffffff, 0, 0, 0, 0, 0, 0, 1.3, 0.62, 0.72).add(new THREE.TorusGeometry(0.5, 0.075, 6, 22, Math.PI), 0xffffff, 0, 0, 0, 0, 0, 0, 1.3, 0.66, 1);
    for (let k = 0; k <= 8; k++) { const a = k / 8 * Math.PI; mb.add(new THREE.SphereGeometry(0.085, 8, 6), 0xffffff, Math.cos(a) * 0.65, Math.sin(a) * 0.33 + 0.02, 0, 0, 0, 0, 0.8, 1.2, 1.1); } return mb.geo(); }), goldMat);   // jedna siatka zamiast jedenastu
  body.castShadow = true; d.add(body);
  const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: goldGlow, transparent: true, depthWrite: false, toneMapped: false })); glow.scale.setScalar(2.6); glow.renderOrder = 2; g.add(glow);
  return g;
}
let hiddenDay = '', hintSaid = new Set();
function updateHidden(dt, t) {
  if (hiddenDay !== todayKey()) {   // nowy dzień = nowe kryjówki
    hiddenDay = todayKey(); hiddenSprites.forEach(sp => scene.remove(sp)); hiddenSprites.length = 0; hintSaid.clear();
    for (const i of hiddenToday()) { const sp = makeGoldDumpling(); const [x, y, z] = HIDE_SPOTS[i]; sp.position.set(x, y + 0.9, z); sp.userData = { i, y: y + 0.9 }; scene.add(sp); hiddenSprites.push(sp); }
  }
  for (const sp of hiddenSprites) {
    const u = sp.userData; if (save.hidden.found.includes(u.i)) { sp.visible = false; continue; }
    sp.visible = true; sp.position.y = u.y + Math.sin(t * 2.5 + u.i) * 0.18; sp.rotation.y = t * 1.2 + u.i; sp.children[0].rotation.z = Math.sin(t * 2 + u.i) * 0.12; sp.scale.setScalar(0.85 + Math.sin(t * 5 + u.i) * 0.04);
    if (((t + u.i * 0.37) % 1.4) < dt && Math.hypot(P.pos.x - sp.position.x, P.pos.z - sp.position.z) < 45) burst(sp.position, 3, [0xffd43b, 0xfff3bf, 0xffffff], 1.5, 1.6);   // iskierki widać z daleka
    if (state !== 'play') continue;
    const d = Math.hypot(P.pos.x - sp.position.x, P.pos.z - sp.position.z), dy = Math.abs(P.pos.y + 1.1 - sp.position.y);
    if (d < 10 && dy < 4 && !hintSaid.has(u.i)) { hintSaid.add(u.i); SFX.magic(); say('Coś tu błyszczy! Może to ukryty dumpling?', true); }
    if (d < 1.9 && dy < 2) { save.hidden.found.push(u.i); persist(); hudFlash('dumpBtn'); burst(sp.position, 50, [0xffd43b, 0xfff3bf, 0xff8fc8, 0xffffff], 7, 6); SFX.gem(); openGift('found'); }
  }
}
function openColl() {
  if (state !== 'play') return;
  state = 'coll'; stickRelease(); const el = $('coll');
  let h = `<div class="chead"><span class="cico">🥟</span><b>${dumpCount()}</b><small>/${DUMP_TOTAL}</small><div class="cexit">${EXIT_SVG}</div></div><div class="crows">`;
  DUMPLING_CATS.forEach((cat, c) => {
    h += `<div class="crow"><div class="ccat">${cat.icon}</div>`;
    cat.items.forEach((_, v) => { const n = save.dumps[dKey(c, v)] || 0; h += `<div class="ctile${n ? '' : ' off'}" data-c="${c}" data-v="${v}"><img src="${dumpURL(n ? c : -1, n ? v : 0)}">${n > 1 ? `<i>${n}</i>` : ''}</div>`; });
    h += '</div>';
  });
  el.innerHTML = h + '</div>'; el.style.display = 'block'; SFX.pop();
  say(dumpCount() ? `Twoja kolekcja dumplingów! Masz już ${dumpCount()}!` : 'Tu będzie twoja kolekcja dumplingów! Codziennie dostaniesz prezent!');
  el.onpointerdown = e => {
    e.stopPropagation();
    if (e.target.closest('.cexit')) { el.style.display = 'none'; el.onpointerdown = null; state = 'play'; SFX.pop(); return; }
    const t = e.target.closest('.ctile'); if (!t) return;
    const c = +t.dataset.c, v = +t.dataset.v, n = save.dumps[dKey(c, v)] || 0;
    t.classList.remove('bump'); void t.offsetWidth; t.classList.add('bump'); SFX.pop();
    say(n ? DUMPLING_CATS[c].items[v] + '!' : 'Tego jeszcze nie masz! Może jutro go wylosujesz!', true);
  };
}
$('dumpBtn').addEventListener('pointerdown', e => { e.stopPropagation(); openColl(); });
dumpHud(false);
// ================= PĘTLA GRY =================
function collide(p, r) {
  for (const b of colliders) {
    if (b.off || (b.y0 !== undefined && (p.y > b.y1 - 0.05 || p.y + 1.2 < b.y0))) continue;
    const cx = clamp(p.x, b.x0, b.x1), cz = clamp(p.z, b.z0, b.z1), dx = p.x - cx, dz = p.z - cz, d2 = dx * dx + dz * dz;
    if (d2 >= r * r) continue;
    if (d2 > 1e-6) { const d = Math.sqrt(d2), k = (r - d) / d; p.x += dx * k; p.z += dz * k; }
    else { const m = Math.min(p.x - b.x0, b.x1 - p.x, p.z - b.z0, b.z1 - p.z); if (m === p.x - b.x0) p.x = b.x0 - r; else if (m === b.x1 - p.x) p.x = b.x1 + r; else if (m === p.z - b.z0) p.z = b.z0 - r; else p.z = b.z1 + r; }
  }
  for (const c of circles) { if (c.h !== undefined && p.y > c.h) continue; const dx = p.x - c.x, dz = p.z - c.z, d = Math.hypot(dx, dz), m = r + c.r; if (d < m && d > 1e-4) { p.x += dx / d * (m - d); p.z += dz / d * (m - d); } }
  for (const n of npcs) { if (!n.g.visible) continue; const s = (n.d.scale || 1) * KS, dx = p.x - n.pos.x, dz = p.z - n.pos.z, d = Math.hypot(dx, dz), m = r + 0.45 * s; if (d < m && d > 1e-4) { p.x += dx / d * (m - d); p.z += dz / d * (m - d); } }
}
function splash(big) {
  SFX.splash(); burst(tmpV.copy(P.pos).setY(P.pos.y + 0.3), big ? 40 : 12, [0x8d6e63, 0xa1887f, 0x74c0fc], big ? 8 : 4, big ? 6 : 3);
  if (big && Math.random() < 0.4) say(pick(['Chlup! Kałuża!', 'Chlup, chlup!', 'Ale pluska!']), true);
}
let camYaw = P.heading, camRate = 2.2;
const camT = new THREE.Vector3(), camB = new THREE.Vector3();
const SIT_Y = -0.5;   // przy siedzeniu (zjeżdżalnia, huśtawka) biodra postaci są na wysokości punktu P.pos
function updatePlayer(dt, t) {
  if (ride || P.lock === 'climb' || P.lock === 'swing' || P.lock === 'carousel' || P.lock === 'wheel') stick.ref = stick.want = null;
  if (P.lock === 'carousel') return updateCarRide(dt, t);
  if (P.lock === 'wheel') return updateWheelRide(dt, t);
  if (ride) return updateRide(dt, t);
  if (P.lock === 'climb') return updateClimb(dt, t);
  if (P.lock === 'swing') return updateSwing(dt, t);
  let ix = 0, iz = 0, aU = false, aD = false, aL = false, aR = false;
  if (state === 'play' && !P.lock) {
    ix = stick.x; iz = stick.y;
    aU = pad.fwd || !!(keys.ArrowUp || keys.KeyW); aD = pad.back || !!(keys.ArrowDown || keys.KeyS); aL = !!(keys.ArrowLeft || keys.KeyA); aR = !!(keys.ArrowRight || keys.KeyD);
  } else stick.want = null;
  // GAŁKA (v0.8.8): kierunek palca na ekranie = kierunek ruchu na ekranie. Palec w bok → kamera stoi, postać idzie w tę stronę prosto
  // (nie krąży wokół celu, nie trzeba wodzić palcem po ekranie); palec prawie w górę → kamera łagodnie wraca za plecy (łuk).
  // Pełna prędkość już przy ~55% promienia gałki. Zwalnia tylko przy ostrym skręcie (zawracanie), zwykły skręt nie hamuje.
  // STRZAŁKI (opcja w menu): ▲ jedź, ◀ ▶ skręcaj (bez ▲ obrót w miejscu), ▼ zawróć i jedź. Klawiatura działa tak samo.
  const turnIn = pad.id !== null ? pad.tx : (aR ? 1 : 0) - (aL ? 1 : 0);   // strzałki na ekranie: płynny skręt; klawiatura: pełny
  const M = MODES[P.mode], smag = Math.min(1, Math.hypot(ix, iz)), arrows = aU || aD || turnIn !== 0;
  let pw = clamp((smag - 0.12) / 0.43, 0, 1), slow = 1; camRate = 2.2;
  if (state === 'play' && !P.lock && !P.launch) {   // w locie z wyrzutni bez skręcania – zawsze do basenu z kulkami
    const TM = P.mode === 'car' ? 2.2 : P.mode === 'kart' ? 2.6 : P.mode === 'walk' ? 4.2 : 3.0;   // najszybszy obrót (rad/s) – płynny, nie szarpie
    if (smag > 0.12 && P.mode === 'kart') {   // gokart na torze: kierownica (kąt palca = tempo skrętu), łagodna przy małych wychyleniach
      const a = Math.atan2(ix, -iz), want = Math.abs(a) < 0.08 ? 0 : -Math.sign(a) * 2.1 * Math.min(1, Math.pow(Math.abs(a) / (Math.PI / 2), 1.4));
      P.turnV = damp(P.turnV, want, 6, dt);
    } else if (smag > 0.12) {
      const th = Math.atan2(ix, -iz) * clamp((smag - 0.12) / 0.2, 0, 1);   // przy samym dotknięciu (małe wychylenie) skręt jest mały
      camRate = Math.abs(th) < 0.6 ? 1.8 : 0.85;   // kamera obraca się za postacią (wolniej przy mocnym skręcie, żeby nie kręcić w kółko)
      stick.want = camYaw - th;
      let err = angDiff(stick.want, P.heading);
      if (Math.abs(err) > 2.6 && Math.abs(P.turnV) > 0.3) err = Math.sign(P.turnV) * Math.abs(err);   // zawrotka: nie zmieniamy strony w połowie
      P.turnV = damp(P.turnV, clamp(err * 4, -TM, TM), 10, dt);
      slow = clamp(1 - (Math.abs(err) - 0.7) / 1.1, P.mode === 'car' ? 0.2 : 0.3, 1);   // ostry skręt (cel z boku / za plecami) = chwilowe zwolnienie, więc nie krąży wokół celu
    } else if (arrows) {
      const turn = turnIn;
      if (aD) {   // zawrotka o 180° w prawo, potem dalej prosto, dopóki ▼ wciśnięta
        if (P.uturn == null) P.uturn = P.heading - Math.PI;
        const e = clamp(P.uturn - P.heading, -Math.PI, Math.PI);
        P.turnV = damp(P.turnV, clamp(e * 4, -TM, TM), 10, dt); slow = clamp(1 - (Math.abs(e) - 0.7) / 1.1, 0.3, 1); pw = 1;
      } else {
        P.uturn = null; P.turnV = damp(P.turnV, -turn * TM * 0.65, 8, dt);
        pw = aU ? 1 : turn && P.mode !== 'walk' ? 0.3 : 0;
      }
    } else P.turnV = damp(P.turnV, 0, 10, dt);
    if (!aD) P.uturn = null;
    P.heading += P.turnV * dt;
  } else P.turnV = damp(P.turnV, 0, 10, dt);
  const moving = pw > 0, garage = state === 'shop' && shopKind === 'garage';
  if (!P.fly) P.spd = damp(P.spd, state === 'play' && !P.lock ? pw * M.v * slow : 0, moving ? M.acc : 2.4, dt);
  speedFx(dt, M);
  P.vx = Math.sin(P.heading) * P.spd; P.vz = Math.cos(P.heading) * P.spd;
  const ex = P.pos.x + P.vx * dt, ez = P.pos.z + P.vz * dt;
  P.pos.x = ex; P.pos.z = ez;
  if (state === 'shop') { const SP = garage ? GARAGE_POS : shopKind === 'boutique' ? BOUT_POS : SHOP_POS; P.pos.x = damp(P.pos.x, SP.x, 5, dt); P.pos.z = damp(P.pos.z, SP.z, 5, dt); }
  collide(P.pos, state === 'shop' ? (garage && carG ? 1.35 : 0.6) * KS : M.r);
  if (state === 'play' && Math.hypot(P.pos.x - ex, P.pos.z - ez) > 0.01) P.spd *= Math.pow(0.15, dt);   // hamowanie na ścianie
  clampWorld(P.pos);
  const sp = Math.abs(P.spd);
  if (state === 'shop') P.heading += angDiff(garage ? Math.PI : 0, P.heading) * Math.min(1, dt * 6);
  const turn = -P.turnV * 0.5;
  P.jumpBuf -= dt; P.coyote -= dt; P.splashT -= dt;
  if (state === 'play' && !P.lock && P.mode !== 'car' && P.mode !== 'kart' && P.jumpBuf > 0 && (P.grounded || P.coyote > 0)) { P.vy = P.mode === 'walk' ? 8.5 : 9.5; P.grounded = false; P.coyote = 0; P.jumpBuf = 0; SFX.jump();
    if (P.pos.y > TH - 0.6 && P.pos.x > -30 && P.pos.x < -6 && P.pos.z > 70 && P.pos.z < 98) { P.spd = Math.max(P.spd, 4.6); P.fly = true; } }   // domki na drzewach: skok zawsze niesie do przodu (kłody, dziura)
  const yPrev = P.pos.y;
  P.vy -= 26 * dt; P.pos.y += P.vy * dt;
  const tr = trampolineAt(P.pos.x, P.pos.z), gy = groundAt(P.pos.x, P.pos.z, yPrev), inPuddle = gy < 0.5 && puddleAt(P.pos.x, P.pos.z);
  if (P.pos.y <= gy) {
    if (!P.grounded && P.vy < -5) { P.squash = 1; if (inPuddle) splash(true); const pit = gy < 0.5 && pitAt(P.pos.x, P.pos.z); if (pit) pitSplash(); }
    P.pos.y = gy; P.fly = false; P.launch = false;
    if (tr && gy < 0.5 && state === 'play') { P.vy = 17; P.grounded = false; tr.boing = 1; SFX.boing(); }
    else { P.vy = 0; P.grounded = true; P.coyote = 0.12; }
  } else if (P.grounded && P.pos.y - gy < 0.2) P.pos.y = gy;
  else P.grounded = false;
  if (inPuddle && P.grounded && sp > 4 && P.splashT <= 0) { P.splashT = 0.35; splash(false); }
  if (engine) engine.o.frequency.value = 50 + sp * 8;
  // wygląd postaci zależnie od trybu
  P.spin = Math.min(1, P.spin + dt * 1.6);
  avatar.rotation.x = damp(avatar.rotation.x, 0, 10, dt);
  avatar.rotation.y = P.heading + (P.spin < 1 ? (1 - Math.pow(1 - P.spin, 3)) * Math.PI * 2 : 0);
  P.squash = damp(P.squash, 0, 9, dt);
  const air = P.grounded ? 0 : clamp(P.vy * 0.012, -0.07, 0.1);
  avatar.scale.set(KS * (1 + P.squash * 0.15), KS * (1 - P.squash * 0.22 + air), KS * (1 + P.squash * 0.15));
  const scView = garage && SC_SLOTS.includes(shopCat), carView = garage && !!carG && !scView, inShop = state === 'shop' && !carView && !scView;
  const mode = inShop ? 'walk' : carView ? 'car' : scView ? 'scooter' : P.mode, u = kid.userData;
  syncJumpIcon();
  scooter.visible = mode === 'scooter'; if (carG) carG.visible = mode === 'car'; kartG.visible = mode === 'kart';
  if (carG && mode === 'car') carG.userData.wheels.forEach(w => w.rotation.x += (garage ? 1.5 : sp) * dt / carG.userData.R);
  if (mode === 'scooter') { const su = scooter.userData; su.wheels.forEach(w => w.rotation.x += (garage ? 1.5 : sp) * dt / su.R); waveFlag(t, garage ? 3 : sp); }
  kid.position.y = damp(kid.position.y, P.cart === 'ride' && mode === 'walk' ? (u.glb ? 0.5 / KS - u.seat : 0.5 / KS + SIT_Y) : mode === 'scooter' ? 0.42 + scooter.userData.lift : mode === 'car' ? (u.glb ? 0.03 : 0.32) + (carG ? carG.userData.lift : 0) : mode === 'kart' ? (u.glb ? 0.44 - u.seat : -0.1) : 0, 12, dt);   // gokart: pupa na podłodze, nogi wyciągnięte do pedałów
  kid.position.z = P.cart === 'ride' && mode === 'walk' ? (u.glb ? -u.seatZ : 0) : mode === 'scooter' ? -0.1 : mode === 'car' ? -0.3 : mode === 'kart' ? (u.glb ? -0.32 - u.seatZ : -0.35) : 0;
  if (u.glb) { const lt = mode === 'kart' ? -0.18 : 0; if (u.wrap.rotation.x !== lt) u.lean(Math.abs(u.wrap.rotation.x - lt) < 0.01 ? lt : damp(u.wrap.rotation.x, lt, 10, dt)); }
  // ruch mniej „sztywny”: przechył w zakręcie rośnie z prędkością, pochylenie do przodu przy ruszaniu i do tyłu przy hamowaniu
  P.acc = damp(P.acc || 0, clamp((sp - (P.spPrev ?? sp)) / Math.max(dt, 1e-3), -12, 12), 6, dt); P.spPrev = sp;
  const roll = mode === 'walk' ? clamp(turn * sp * 0.06, -0.16, 0.16) : mode === 'scooter' ? clamp(turn * (0.6 + sp * 0.07), -0.42, 0.42) : clamp(turn * 0.5, -0.35, 0.35) * (mode === 'car' ? 0.3 : 0.8);
  kid.rotation.z = damp(kid.rotation.z, inShop ? 0 : roll, 7, dt);
  kid.rotation.x = damp(kid.rotation.x, inShop || mode === 'car' || mode === 'kart' ? 0 : clamp(P.acc * 0.016, -0.12, 0.14), 6, dt);
  scooter.rotation.z = damp(scooter.rotation.z, mode === 'scooter' && !inShop ? roll * 0.7 : 0, 7, dt);
  P.walkT += sp * dt * 1.7;
  const ws = mode === 'walk' && !inShop && sp > 0.5 && P.grounded ? Math.sin(P.walkT) : 0;
  u.arms.forEach((a, i) => {
    const target = mode === 'scooter' ? -1.15 : mode === 'car' || mode === 'kart' ? -1.2 : inShop ? Math.sin(t * 2 + i) * 0.08 : ws * 0.6 * (i ? 1 : -1);
    a.rotation.x = damp(a.rotation.x, target, 12, dt); a.rotation.z = mode === 'walk' ? (i ? 0.12 : -0.12) : 0;
  });
  if (mode === 'scooter') {
    const kicking = moving && P.grounded && sp < M.v * 0.85;
    P.kick = kicking ? P.kick + dt * 7 : damp(P.kick, Math.round(P.kick / Math.PI) * Math.PI, 8, dt);
    if (u.legs.length) { u.legs[1].rotation.x = -Math.abs(Math.sin(P.kick)) * 0.8; u.legs[0].rotation.x = 0; }
  } else if (mode === 'car' || mode === 'kart') u.legs.forEach(l => l.rotation.x = -1.45);
  else if (P.cart === 'ride') u.legs.forEach(l => l.rotation.x = -1.45);
  else u.legs.forEach((l, i) => l.rotation.x = ws * 0.7 * (i ? -1 : 1));
  u.tails.forEach(tl => tl.rotation.x = 0.25 + Math.sin(t * 6) * 0.12 + sp * 0.04);
  if (u.wings) u.wings.forEach((w, i) => w.rotation.y = (i ? -1 : 1) * (0.5 + Math.sin(t * 10) * 0.3));
  u.eyes.forEach(e => e.scale.y = (t % 3.1) < 0.12 ? 0.15 : 1);
  if (u.glb) {
    u.play(P.cart === 'ride' && mode === 'walk' ? 'sit' : mode === 'car' ? 'sit' : mode === 'kart' ? 'slide' : !P.grounded && P.pos.y - gy > 0.4 && mode === 'walk' ? 'jump' : mode === 'scooter' ? 'ride' : inShop ? shopAnim : sp > 2.2 ? 'run' : sp > 0.4 ? 'walk' : 'idle');
    if (inShop) { shopAnimT += dt; const ac = u.actions[shopAnim], dur = ac ? ac.getClip().duration : 4; if (shopAnimT > Math.min(7, Math.max(3.5, dur))) pickShopAnim(u); } else if (shopAnim !== 'wave') shopAnim = 'wave';
    const spl = sp / KS;   // tempo kroków jak prędkość (stopy nie ślizgają się po ziemi); zmierzone w klipach: chód 0,76, bieg 9,8 j/s
    if (u.actions.walk) u.actions.walk.timeScale = inShop ? 1 : clamp(spl / 0.76, 0.8, 3.2);
    if (u.actions.run) u.actions.run.timeScale = clamp(spl / 9.8, 0.62, 1.2);
  }
  pShadow.position.set(P.pos.x, gy + 0.03, P.pos.z); pShadow.scale.setScalar(KS * (mode === 'car' ? 1.6 : 0.95) / (1 + (P.pos.y - gy) * 0.15));
}

// ---------- zjeżdżalnie, drabinka, huśtawka: postać „przypięta” do toru ----------
let ride = null, rideCool = 0, climb = null, swingRide = null;
const rT = new THREE.Vector3();
function pose(kind, dt, t, ph = 0) {
  const u = kid.userData; scooter.visible = false; if (carG) carG.visible = false;
  if (u.glb) u.play(kind === 'climb' ? 'climb' : kind === 'swing' ? 'sit' : 'slide');
  avatar.rotation.y = P.heading; avatar.scale.setScalar(KS); kid.rotation.x = 0; P.squash = 0; P.spin = 1; kid.position.z = 0;
  if (kind === 'climb') {
    kid.position.y = damp(kid.position.y, 0, 12, dt); const c = Math.sin(ph); if (u.glb) u.lean(0);
    u.arms.forEach((a, i) => { a.rotation.x = -2.5 + c * 0.45 * (i ? 1 : -1); a.rotation.z = 0; });
    u.legs.forEach((l, i) => l.rotation.x = -0.6 + c * 0.55 * (i ? -1 : 1));
  } else {
    kid.position.y = damp(kid.position.y, (u.glb ? -u.seat + (kind === 'swing' ? 0 : 0.03) : SIT_Y) + (ride && ride.r.sled ? 0.32 : 0), 14, dt);   // model z generatora: pupa dokładnie na rynnie / siedzisku
    if (u.glb) { u.lean(damp(u.wrap.rotation.x, kind === 'swing' ? 0 : -0.42, 8, dt)); kid.position.z = -u.seatZ; }   // na zjeżdżalni lekko odchylona, nogi wyciągnięte; biodra nad siedziskiem
    u.legs.forEach(l => l.rotation.x = kind === 'swing' ? -1.25 - ph * 0.45 : -1.45);
    u.arms.forEach(a => { a.rotation.x = damp(a.rotation.x, kind === 'swing' ? -2.75 : -2.6 + Math.sin(t * 7) * 0.15, 10, dt); a.rotation.z = 0; });
  }
  u.tails.forEach(tl => tl.rotation.x = 0.6 + Math.sin(t * 8) * 0.15);
  if (u.wings) u.wings.forEach((w, i) => w.rotation.y = (i ? -1 : 1) * (0.5 + Math.sin(t * 10) * 0.3));
  const gy = groundAt(P.pos.x, P.pos.z, P.pos.y + 0.05);
  pShadow.position.set(P.pos.x, gy + 0.03, P.pos.z); pShadow.scale.setScalar(0.8 * KS);
}
// widać przyspieszanie: przy pełnej prędkości tęczowy ślad za postacią i lekko szersza kamera (wrażenie pędu)
let trailT = 0;
function speedFx(dt, M) {
  const f = state === 'play' && !P.lock ? clamp(Math.abs(P.spd) / M.v, 0, 1) : 0, fov = 55 + 7 * f * f;
  if (Math.abs(camera.fov - fov) > 0.02) { camera.fov = damp(camera.fov, fov, 3, dt); camera.updateProjectionMatrix(); }
  if (f > 0.9 && P.grounded && (trailT -= dt) <= 0) {
    trailT = 0.08; const back = P.mode === 'car' ? 1.6 : P.mode === 'kart' ? 1.2 : 0.5;
    burst(tmpV.set(P.pos.x - Math.sin(P.heading) * back, P.pos.y + 0.25, P.pos.z - Math.cos(P.heading) * back), 2, P.mode === 'car' || P.mode === 'kart' ? [0xffffff, 0xe9ecef] : RAINBOW, 1.5, 1.2);
  }
}
let boostSaid = false, swingSaid = false;
function startRide(r, u0 = 0) {
  ride = { r, u: u0, v: r.v0 }; P.lock = 'ride'; P.vy = 0; P.fly = false; P.launch = false; P.grounded = false; P.jumpBuf = 0; P.boostT = 0;
  SFX.whee(); say(boostSaid ? pick(r.lines) : 'Wiiii! Naciskaj żółty guzik, żeby jechać szybciej!', true); boostSaid = true;
}
function updateRide(dt, t) {
  if (state !== 'play') return;
  const r = ride.r, c = r.curve;
  c.getTangentAt(clamp(ride.u, 0, 1), rT);
  // przyspieszanie: żółty guzik (krótki zryw) albo palec do przodu (ciągle)
  P.boostT = Math.max(0, (P.boostT || 0) - dt);
  const boosting = P.boostT > 0 || (state === 'play' && (-stick.y > 0.4 || pad.u || keys.ArrowUp || keys.KeyW));
  ride.v = clamp(ride.v + (-rT.y * 15 - ride.v * 0.04 + (boosting ? 12 : 0)) * dt, r.vmin, boosting ? r.vmax + 7 : Math.max(r.vmax, ride.v - 6 * dt));
  if (boosting && Math.random() < 0.5) burst(tmpV.copy(P.pos).setY(P.pos.y + 0.4), 2, RAINBOW, 2, 1.5);
  ride.u += ride.v * dt / r.len;
  if (ride.u >= 1) return endRide();
  c.getPointAt(ride.u, P.pos);
  const h = Math.atan2(rT.x, rT.z), yaw = angDiff(h, P.heading) / Math.max(dt, 0.001); P.heading = h; P.spd = ride.v;
  avatar.rotation.x = damp(avatar.rotation.x, Math.asin(clamp(-rT.y, -0.9, 0.9)) * 0.7, 10, dt);
  pose('sit', dt, t);
  kid.rotation.z = damp(kid.rotation.z, clamp(-yaw * 0.12, -0.35, 0.35), 6, dt);
}
function endRide() {
  const r = ride.r, v = ride.v; ride = null; P.lock = null; rideCool = 1.5; P.jumpBuf = 0; P.turnV = 0;
  if (P.mode !== 'walk') setMode('walk', true);   // ze zjeżdżalni schodzi się na nogach
  r.curve.getTangentAt(1, rT); P.heading = Math.atan2(rT.x, rT.z);
  if (r.launch) { P.spd = r.launch[0]; P.vy = r.launch[1]; P.fly = true; P.launch = true; P.grounded = false; r.spring.boing = 1; SFX.launch(); say(pick(['Hop! Lecimy!', 'Wyrzutnia! Ale wysoko!', 'Fruuu!']), true); }
  else { P.spd = Math.min(v, MODES[P.mode].v); P.vy = 0; P.fly = false; }
}
function updateClimb(dt, t) {
  if (state !== 'play') return;
  const L = climb.l; climb.t += dt; const k = Math.min(1, climb.t / L.dur);
  P.pos.x = damp(P.pos.x, L.x, 10, dt); P.pos.z = damp(P.pos.z, L.z, 10, dt); P.pos.y = L.y0 + (L.y1 - L.y0) * k; P.heading = L.h;
  pose('climb', dt, t, climb.t * 7);
  if (k >= 1) { if (P.mode !== 'walk') setMode('walk', true); P.pos.set(L.ox, L.y1, L.oz); P.lock = null; climb = null; P.vy = 0; P.spd = 0; P.grounded = true; P.jumpBuf = 0; say(pick(['Brawo! Teraz przejdź przez mostki!', 'Jesteśmy w domku na drzewie!']), true); }
}
function updateSwing(dt, t) {
  if (state !== 'play') return;
  const sw = swingRide.s; swingRide.amp = damp(swingRide.amp, 0.18, 0.12, dt); swingRide.ph += dt * 1.95; swingRide.kick = damp(swingRide.kick || 0, 0, 4, dt);
  const a = swingRide.amp * Math.sin(swingRide.ph); sw.ang = a; sw.g.rotation.x = a;
  P.pos.set(sw.x, sw.py - sw.L * Math.cos(a) + 0.05, sw.z - sw.L * Math.sin(a)); P.heading = 0;
  avatar.rotation.x = a;
  pose('swing', dt, t, Math.cos(swingRide.ph) + swingRide.kick * 1.5);
  if (swingRide.amp > 0.4 && Math.random() < dt * 0.15) SFX.whee();
  const push = Math.hypot(stick.x, stick.y) > 0.55 || pad.u || pad.d || pad.l || pad.r || keys.ArrowUp || keys.ArrowDown || keys.ArrowLeft || keys.ArrowRight || keys.KeyW;
  if (push && swingRide.t0 + 1 < t) leaveSwing();
}
function leaveSwing() {
  const sw = swingRide.s, amp = swingRide.amp; swingRide = null; P.lock = null; sw.cool = 2; avatar.rotation.x = 0;
  if (P.mode !== 'walk') setMode('walk', true);   // z huśtawki schodzi się na nogach
  P.heading = 0; P.spd = 3 + amp * 4; P.vy = 6 + amp * 3; P.fly = true; P.grounded = false; P.jumpBuf = 0; SFX.jump(); say('Hop!', true);
}
function pumpSwing() {   // każde naciśnięcie żółtego guzika mocniej rozbujuje
  swingRide.amp = Math.min(1.3, swingRide.amp + 0.13); swingRide.kick = 1; SFX.whee();
  $('jump').classList.add('on'); setTimeout(() => $('jump').classList.remove('on'), 120);
}
const near = (c, r2 = 3.6, dyMax = 1.6) => { const dx = c.x - P.pos.x, dz = c.z - P.pos.z, dy = c.y - (P.pos.y + 1.1); return dx * dx + dz * dz < r2 * (P.mode === 'car' ? 1.6 : 1) && Math.abs(dy) < dyMax; };
function updatePickups(dt, t) {
  comboT -= dt;
  const run = (spots, st, im, respawn, onGet, spin) => {
    for (let i = 0; i < spots.length; i++) {
      const c = spots[i], s = st[i];
      if (s.gone > 0) { s.gone -= dt; if (s.gone <= 0) s.pop = 0; }
      else if (state === 'play' && near(c)) { if (onGet(c) !== false) s.gone = respawn; }
      const far = Math.abs(c.x - P.pos.x) + Math.abs(c.z - P.pos.z) > 95;   // daleko (i tak w mgle): nie rysujemy
      if (s.gone > 0 || far) tmpO.scale.setScalar(0); else { s.pop = Math.min(1, s.pop + dt * 3); tmpO.scale.setScalar(easeBack(s.pop)); }
      tmpO.position.set(c.x, c.y + Math.sin(t * 2 + i) * 0.12, c.z); tmpO.rotation.set(0, t * spin + i * 0.3, 0); tmpO.updateMatrix(); im.setMatrixAt(i, tmpO.matrix);
    }
    im.instanceMatrix.needsUpdate = true;
  };
  run(coinSpots, coinState, coinsIM, 30, c => { if (save.coins >= coinCap()) { fullHint(); return false; } save.coins++; combo = comboT > 0 ? combo + 1 : 0; comboT = 0.8; SFX.coin(combo); burst(c, 6, [0xffd43b, 0xfff3bf, 0xffa94d], 4, 4); hud(); hudFlash('coins'); dirty = true; checkAffordable(); }, 2.5);
  run(gemSpots, gemState, gemsIM, 180, c => { save.gems++; SFX.gem(); burst(c, 24, [0x8fe3ff, 0xffffff, 0xd0bfff, 0xff8fc8], 6, 6); hud(); hudFlash('gems'); persist(); say(pick(['Diamencik!', 'Błyszczący diamencik!', 'Ojej, diamencik!']), true); checkAffordable(); }, 1.5);
}
function updateNPCs(dt, t) {
  for (const n of npcs) {
    const on = npcOn(n); n.g.visible = on; n.shadow.visible = on && !renderer.shadowMap.enabled;
    if (!on) { n.bub.scale.setScalar(0.001); continue; }
    const d = dist2(P.pos, n.pos), close = d < (P.mode === 'car' ? 5 : 4) && state === 'play';
    const mine = AQ && AQ.q.giver === n.d.id, seek = mine && AQ.phase === 'seek', chase = mine && AQ.phase === 'chase';
    let moving = false;
    const dg = n.dodge;
    if (dg && !seek && !chase) {   // klakson: odsuwa się z drogi, chwilę patrzy na nas, potem wraca na swoje miejsce
      dg.t += dt;
      if (dg.t < 0.75) { n.pos.x += dg.x * 4.4 * dt; n.pos.z += dg.z * 4.4 * dt; collide(n.pos, 0.4 * KS * (n.d.scale || 1)); n.heading += angDiff(Math.atan2(dg.x, dg.z), n.heading) * Math.min(1, dt * 12); moving = true; }
      else if (dg.t < 3.2) n.heading += angDiff(Math.atan2(P.pos.x - n.pos.x, P.pos.z - n.pos.z), n.heading) * Math.min(1, dt * 5);
      else if (n.d.fixed && Math.hypot(dg.hx - n.pos.x, dg.hz - n.pos.z) > 0.15) { const dx = dg.hx - n.pos.x, dz = dg.hz - n.pos.z, dd = Math.hypot(dx, dz), st = Math.min(dd, 1.8 * dt); n.pos.x += dx / dd * st; n.pos.z += dz / dd * st; n.heading += angDiff(Math.atan2(dx, dz), n.heading) * Math.min(1, dt * 8); moving = true; }
      else n.dodge = null;
    } else if (seek) {   // chowany: koleżanka czeka w kryjówce, aż gracz ją znajdzie
      n.heading += angDiff(Math.atan2(P.pos.x - n.pos.x, P.pos.z - n.pos.z), n.heading) * Math.min(1, dt * 3);
      if (state === 'play' && d < (P.mode === 'car' ? 4.5 : 3)) completeQuest(n, t);
    } else if (chase) {   // berek: ucieka po swojej trasie, aż gracz ją dogoni
      const tg = n.d.path[n.wp], dx = tg[0] - n.pos.x, dz = tg[1] - n.pos.z, dd = Math.hypot(dx, dz);
      if (dd < 0.4) n.wp = (n.wp + 1) % n.d.path.length;
      else { const s = 4.4 * dt; n.pos.x += dx / dd * s; n.pos.z += dz / dd * s; n.heading += angDiff(Math.atan2(dx, dz), n.heading) * Math.min(1, dt * 8); moving = true; }
      if (state === 'play' && d < (P.mode === 'car' ? 3.4 : 2.4)) completeQuest(n, t);
    } else if (close) {
      n.heading += angDiff(Math.atan2(P.pos.x - n.pos.x, P.pos.z - n.pos.z), n.heading) * Math.min(1, dt * 6);
      const q = availableFor(n.d.id);
      if (mine && AQ.phase === 'return') completeQuest(n, t);
      else if (q && t - n.lastTalk > 3) startQuest(q, n, t);
      else if (t - n.lastTalk > 14) { n.lastTalk = t; say(n.d.line()); if (n.d.sfx) SFX[n.d.sfx](); }
    } else if (n.d.path) {
      const tg = n.d.path[n.wp], dx = tg[0] - n.pos.x, dz = tg[1] - n.pos.z, dd = Math.hypot(dx, dz);
      if (dd < 0.3) n.wp = (n.wp + 1) % n.d.path.length;
      else { const s = n.d.speed * dt; n.pos.x += dx / dd * s; n.pos.z += dz / dd * s; n.heading += angDiff(Math.atan2(dx, dz), n.heading) * Math.min(1, dt * 6); moving = true; }
    } else n.heading += angDiff(n.d.heading ?? 0, n.heading) * Math.min(1, dt * 3);
    n.g.rotation.y = n.heading;
    animFigure(n, moving, close && !chase, t * (chase ? 1.6 : 1) + n.phase);
    if (seek) n.g.scale.y = (n.d.scale || 1) * KS * 0.82; else n.g.scale.y = (n.d.scale || 1) * KS;
    const txt = n.dodge && n.dodge.t < 2.4 ? '😮' : npcBubble(n); if (txt !== n.cur) { n.cur = txt; n.bub.material.map = emojiTex(txt, true); }
    n.bubS = damp(n.bubS, close || npcAlways(n) || (seek && d < 10) || (n.dodge && n.dodge.t < 2.4) ? 1.7 : 0.001, 8, dt);
    n.bub.scale.setScalar(n.bubS); n.bub.position.set(n.pos.x, n.pos.y + (n.d.bubY - 0.15) * KS + 0.3 + Math.sin(t * 3) * 0.1, n.pos.z);
    n.shadow.position.set(n.pos.x, 0.18, n.pos.z);
  }
}
function updatePets(dt, t) {
  for (const p of PETS) {
    const d = dist2(P.pos, p.pos), u = p.g.userData;
    if (state === 'play' && p.state !== 'follow' && d < 6) {
      p.state = 'follow';
      if (t - p.lastBark > 30) { p.lastBark = t; SFX.woof(); if (p.i === 0) say(`Hau, hau! ${FAM.pies1} i ${FAM.pies2} idą z tobą!`, true); }
    }
    if (p.state === 'follow' && (d > 30 || state !== 'play')) p.state = 'home';
    let tx = p.d.home[0], tz = p.d.home[1];
    if (p.state === 'follow') { const side = p.i ? 1 : -1, bx = Math.sin(P.heading), bz = Math.cos(P.heading); tx = P.pos.x - bx * 2.6 + bz * side * 1.1; tz = P.pos.z - bz * 2.6 - bx * side * 1.1; }
    const dx = tx - p.pos.x, dz = tz - p.pos.z, dd = Math.hypot(dx, dz);
    const sp = dd > 0.35 ? Math.min(dd * 2.4, p.state === 'follow' ? 10.5 : 3.2) : 0;
    if (sp > 0) { p.pos.x += dx / dd * sp * dt; p.pos.z += dz / dd * sp * dt; p.heading += angDiff(Math.atan2(dx, dz), p.heading) * Math.min(1, dt * 8); collide(p.pos, 0.35); }
    else if (p.state === 'follow') p.heading += angDiff(Math.atan2(P.pos.x - p.pos.x, P.pos.z - p.pos.z), p.heading) * Math.min(1, dt * 4);
    if (p.state === 'home' && dd < 0.5) p.state = 'idle';
    // gdy gracz skacze obok, pierwszy piesek też podskakuje, a sunia na wózku robi radosne kółko
    if (p.state === 'follow' && P.vy > 8 && p.hopY <= 0.001 && d < 7) { if (p.d.cart) p.spin = 1; else p.hopV = 6.5; }
    p.hopV -= 22 * dt; p.hopY = Math.max(0, p.hopY + p.hopV * dt); if (p.hopY === 0) p.hopV = 0;
    p.spin = Math.max(0, p.spin - dt * 1.4);
    p.g.rotation.y = p.heading + (1 - p.spin) * 0 + (p.spin > 0 ? (1 - p.spin) * Math.PI * 2 : 0);
    p.walkT += sp * dt * 2.2;
    const sw = sp > 0.2 ? Math.sin(p.walkT) : 0;
    u.legs.forEach((l, i) => l.rotation.x = sw * 0.7 * (i % 2 ? -1 : 1) * (i > 1 ? -1 : 1));
    if (u.cart) u.cart.forEach(w => w.rotation.x += sp * dt / 0.2);
    u.tail.rotation.z = Math.sin(t * (p.state === 'follow' ? 16 : 5)) * 0.6;
    u.eyes.forEach(e => e.scale.y = ((t + p.i) % 3.7) < 0.13 ? 0.15 : 1);
    p.pos.y = groundY(p.pos.x, p.pos.z) + p.hopY + (sp > 0.2 && !p.d.cart ? Math.abs(Math.sin(p.walkT)) * 0.04 : 0);
    p.shadow.position.set(p.pos.x, 0.18, p.pos.z); p.shadow.visible = !renderer.shadowMap.enabled;
  }
}
function updateQuest(dt, t) {
  const k = kitten.position;
  // kotek: można go znaleźć także przed rozmową z mamą
  if (!qDone('kot') && state === 'play' && dist2(P.pos, k) < (P.mode === 'car' ? 3.5 : 2.6)) {
    if (!AQ) { startQuest(QUESTS[0], null, t, true); SFX.meow(); }
    else if (AQ.q.id === 'kot' && AQ.phase === 'find') { AQ.phase = 'return'; SFX.meow(); say(AQ.q.got); renderQuestHud(); }
  }
  let moving = false;
  if (AQ && AQ.q.id === 'kot' && AQ.phase === 'return') {
    const tx = P.pos.x - Math.sin(P.heading) * 1.8, tz = P.pos.z - Math.cos(P.heading) * 1.8, d = Math.hypot(tx - k.x, tz - k.z);
    if (d > 0.3) { k.x = damp(k.x, tx, 4, dt); k.z = damp(k.z, tz, 4, dt); kitten.rotation.y = Math.atan2(tx - k.x, tz - k.z); moving = true; }
  }
  animFigure({ g: kitten, d: null }, moving, false, t * 1.4);
  if (moving) k.y += Math.abs(Math.sin(t * 12)) * 0.15;
  kShadow.position.set(k.x, 0.18, k.z);
  if (AQ && (AQ.phase === 'look' || AQ.phase === 'looking')) {   // „policz i odpowiedz”
    const q = AQ.q;
    if (AQ.objs) AQ.objs.forEach((o, i) => { const a = t * 0.25 + i * (Math.PI * 2 / AQ.objs.length), r = i % 2 ? 0.45 : 0.75; o.position.set(POND.x + Math.cos(a) * 8 * r, 0.12 + Math.sin(t * 3 + i) * 0.04, POND.z + Math.sin(a) * 4 * r); o.rotation.y = -a; });
    if (AQ.phase === 'look' && state === 'play' && Math.hypot(P.pos.x - q.spot[0], P.pos.z - q.spot[1]) < (q.r || 8)) { AQ.phase = 'looking'; openQuiz(q, () => { if (!AQ) return; AQ.quizOK = true; completeQuest(npcById(q.giver), T); }); }
  }
  if (AQ && (AQ.phase === 'collect' || AQ.phase === 'race' || AQ.phase === 'count')) {
    const race = AQ.phase === 'race';
    AQ.items.forEach((it, i) => {
      if (it.got || (race && i !== AQ.next)) return;
      if (it.anim) it.anim(it, t); else { it.m.rotation.y = t * 1.5 + i; it.pos.y = it.base + Math.sin(t * 2.5 + i) * 0.15; }
      const hit = race ? dist2(P.pos, it.pos) < (P.mode === 'car' ? 3.4 : 2.8) : near(tmpV.set(it.pos.x, it.pos.y + 0.5, it.pos.z), 3.6, 2.0);
      if (state === 'play' && hit) {
        it.got = true; scene.remove(it.m); SFX.gem(); burst(tmpV.copy(it.pos).setY(it.pos.y + (race ? 2.5 : 0.5)), 30, RAINBOW, 6, 6);
        if (race) { AQ.next++; renderQuestHud(); if (AQ.next >= AQ.items.length) { completeQuest(npcById(AQ.q.giver), t); return; } AQ.items[AQ.next].m.visible = true; say(AQ.q.got, true); return; }
        const gotN = AQ.items.filter(x => x.got).length;
        if (AQ.q.kind === 'count') {   // głośne liczenie przy każdej rzeczy; po N reszta znika
          if (gotN >= AQ.q.need) { AQ.items.forEach(x => { if (!x.got) { x.got = true; scene.remove(x.m); } }); AQ.phase = 'return'; say(`${NUMC[gotN]}! ` + AQ.q.all()); }
          else say(`${NUMC[gotN]}!`);
        } else if (AQ.items.every(x => x.got)) { AQ.phase = 'return'; say(AQ.q.all()); } else say(`${NUMC[gotN]}! ${AQ.q.got}`);
        renderQuestHud();
      }
    });
  }
}
function guideTarget() {
  if (AQ) {
    if (AQ.phase === 'return' || AQ.phase === 'seek' || AQ.phase === 'chase') return npcById(AQ.q.giver).pos;
    if (AQ.q.kind === 'follow') return kitten.position;
    if (AQ.phase === 'race') return AQ.items[AQ.next] ? AQ.items[AQ.next].pos : null;
    if (AQ.phase === 'look' || AQ.phase === 'looking') return AQ.q._spot || (AQ.q._spot = new THREE.Vector3(AQ.q.spot[0], 0, AQ.q.spot[1]));
    if (AQ.phase === 'kart') return KART_PAD;
    let best = null, bd = 1e9; for (const it of AQ.items) if (!it.got) { const d = dist2(P.pos, it.pos); if (d < bd) { bd = d; best = it.pos; } } return best;
  }
  if (affShop()) return SHOP_POS;
  if (affBout()) return BOUT_POS;
  if (affGarage()) return GARAGE_POS;
  let best = null, bd = 1e9; for (const n of npcs) if (availableFor(n.d.id)) { const d = dist2(P.pos, n.pos); if (d < bd) { bd = d; best = n.pos; } }
  return best;
}
function updateWorld(dt, t) {
  const dShop = dist2(P.pos, SHOP_POS), dGar = dist2(P.pos, GARAGE_POS), dBout = dist2(P.pos, BOUT_POS);
  if (shopLock === 'shop' && dShop > 3.5) shopLock = false;
  if (shopLock === 'boutique' && dBout > 3.5) shopLock = false;
  if (state === 'play' && shopLock !== 'boutique' && dBout < (P.mode === 'car' ? 3 : 2.3) && P.pos.y < 0.6) openShop('boutique');
  if (shopLock === 'garage' && dGar > 4) shopLock = false;
  if (state === 'play' && shopLock !== 'shop' && dShop < (P.mode === 'car' ? 3 : 2.3) && P.pos.y < 0.6) openShop('shop');
  else if (state === 'play' && shopLock !== 'garage' && dGar < (P.mode === 'car' ? 3 : 2.4) && P.pos.y < 0.8) openShop('garage');
  const afford = affShop(), affG = affGarage();
  ring.scale.setScalar(1 + Math.sin(t * 4) * 0.06); bring.scale.setScalar(1 + Math.sin(t * 4 + 2) * 0.06);
  boutIcon.position.y = 11.5 + Math.sin(t * 2 + 2) * 0.4; boutIcon.scale.setScalar(affBout() ? 3.4 + Math.sin(t * 8) * 0.5 : 3.4); if (window.__boutCrown) window.__boutCrown.rotation.y = t * 0.6; if (window.__shopDress) window.__shopDress.rotation.y = Math.sin(t * 0.8) * 0.5; gring.scale.setScalar(1 + Math.sin(t * 4 + 1) * 0.05);
  shopIcon.position.y = 10.5 + Math.sin(t * 2) * 0.4; shopIcon.scale.setScalar(afford ? 3.4 + Math.sin(t * 8) * 0.5 : 3.4);
  garageIcon.position.y = 10 + Math.sin(t * 2 + 1) * 0.4; garageIcon.scale.setScalar(affG ? 3.2 + Math.sin(t * 8) * 0.5 : 3.2);
  for (const tr of trampolines) { tr.boing = damp(tr.boing, 0, 6, dt); tr.top.position.y = 0.32 - Math.sin(tr.boing * Math.PI) * 0.18; }
  const tg = state === 'play' ? guideTarget() : null;
  beam.visible = !!tg;
  if (tg) { beam.position.x = tg.x; beam.position.z = tg.z; beam.material.opacity = 0.25 + Math.sin(t * 4) * 0.1; }
  const dT = tg ? dist2(P.pos, tg) : 0;
  arrow.visible = false;   // v0.9.5: bez strzałki na ziemi (kamera i sterowanie same w sobie mają prowadzić); cel pokazuje mini mapa
  if (arrow.visible) { const dx = (tg.x - P.pos.x) / dT, dz = (tg.z - P.pos.z) / dT, rd = P.mode === 'car' ? 3.4 : 2.6; arrow.position.set(P.pos.x + dx * rd, groundAt(P.pos.x, P.pos.z, P.pos.y + 0.05) + 0.08, P.pos.z + dz * rd); arrow.rotation.y = Math.atan2(dx, dz); arrow.scale.setScalar(1 + Math.sin(t * 6) * 0.08); }
  const sx = Math.round(P.pos.x), sz = Math.round(P.pos.z);
  sun.position.set(sx - 30, 62, sz + 26); sun.target.position.set(sx, 0, sz); sun.target.updateMatrixWorld();
  if (dirty && t - lastSave > 2) { persist(); dirty = false; lastSave = t; }
}
function updateParts(dt) {
  for (let i = 0; i < PN; i++) {
    const q = parts3[i];
    if (q.life > 0) { q.life -= dt; q.v.y -= 12 * dt; q.v.multiplyScalar(1 - dt * 0.8); q.p.addScaledVector(q.v, dt); q.r.x += dt * 8; q.r.y += dt * 5;
      tmpO.position.copy(q.p); tmpO.rotation.copy(q.r); tmpO.scale.setScalar(Math.min(1, q.life * 2)); }
    else tmpO.scale.setScalar(0);
    tmpO.updateMatrix(); partIM.setMatrixAt(i, tmpO.matrix);
  }
  partIM.instanceMatrix.needsUpdate = true;
}
const camLook = new THREE.Vector3(), camPos = new THREE.Vector3(), camTmp = new THREE.Vector3();
const camBlocked = (x, y, z) => colliders.some(b => !b.off && b.h > 2.5 && b.h > y && (b.y0 === undefined || y > b.y0) && x > b.x0 - 0.4 && x < b.x1 + 0.4 && z > b.z0 - 0.4 && z < b.z1 + 0.4);
function updateCamera(dt, snap) {
  const k = snap ? 1 : null, gy = P.pos.y;
  if (state === 'shop' && shopKind === 'garage') {   // auto z przodu-boku, w tle brama warsztatu
    camTmp.set(P.pos.x, gy + 0.2 * KS, P.pos.z); camLook.lerp(camTmp, k || 1 - Math.exp(-4 * dt));
    camTmp.set(P.pos.x - 3.6 * KS, gy + 2.3 * KS, P.pos.z - 4.6 * KS); camPos.lerp(camTmp, k || 1 - Math.exp(-3 * dt));
  } else if (state === 'shop') {
    const cd = +Q.get('shopcam') || 3.8, ly = cd < 5 ? 1.75 - cd * 0.27 : 0.3;   // bliżej: widać strój i twarz (?shopcam=2 – zbliżenie do testów)
    camTmp.set(P.pos.x, gy + ly * KS, P.pos.z); camLook.lerp(camTmp, k || 1 - Math.exp(-4 * dt));
    camTmp.set(P.pos.x, gy + 1.75 * KS, P.pos.z + cd * KS); camPos.lerp(camTmp, k || 1 - Math.exp(-3 * dt));
  } else if ((P.lock === 'carousel' || P.lock === 'wheel') && state === 'play') {   // karuzela: widok z boku na całą karuzelę; młyn: kamera przy gondoli, w tle miasteczko
    if (P.lock === 'carousel') { camTmp.set(CAR1.x - 12, 6.5, CAR1.z + 7); camPos.lerp(camTmp, k || 1 - Math.exp(-3 * dt)); camTmp.set(CAR1.x, 2.2, CAR1.z); camLook.lerp(camTmp, k || 1 - Math.exp(-4 * dt)); }
    else { camTmp.set(P.pos.x + 7, P.pos.y + 2.6, P.pos.z + 5); camPos.lerp(camTmp, k || 1 - Math.exp(-4 * dt)); camTmp.set(P.pos.x, P.pos.y + 0.6, P.pos.z); camLook.lerp(camTmp, k || 1 - Math.exp(-6 * dt)); }
    camYaw = P.heading;
  } else if (ride && state === 'play') {   // zjeżdżalnia: kamera jedzie tuż za postacią po torze, trochę nad nią (rynna nie zasłania ekranu)
    const c = ride.r.curve, u = clamp(ride.u, 0, 1); c.getTangentAt(u, camT); const back = c.getPointAt(clamp(u - 2.9 / ride.r.len, 0, 1), camB);
    camTmp.set(back.x - camT.x * 0.4, Math.max(back.y, P.pos.y) + 2.0, back.z - camT.z * 0.4); camPos.lerp(camTmp, k || 1 - Math.exp(-5 * dt));
    camTmp.set(P.pos.x + camT.x * 2.5, P.pos.y + 0.5, P.pos.z + camT.z * 2.5); camLook.lerp(camTmp, k || 1 - Math.exp(-7 * dt));
    camYaw = Math.atan2(camT.x, camT.z);
  } else {
    if (state === 'play') camYaw += angDiff(P.heading, camYaw) * (1 - Math.exp(-(ride ? 4 : P.lock ? 2.2 : camRate) * dt));   // przy palcu w bok kamera stoi (camRate 0)
    const car = P.mode === 'car' || P.mode === 'kart', pz = panoOn ? 2.1 : 1, back = (car ? 9.6 : P.mode === 'walk' ? 7.4 : 8.2) * pz, hgt = (car ? 4.3 : 3.6) * (panoOn ? 2.4 : 1), fx = Math.sin(camYaw), fz = Math.cos(camYaw);
    let d = back;
    for (let s = 1.5; s <= back; s += 0.5) { const y = gy + 1.2 + (hgt - 1.2) * s / back; if (camBlocked(P.pos.x - fx * s, y, P.pos.z - fz * s)) { d = Math.max(1.5, s - 0.6); break; } }
    camTmp.set(P.pos.x - fx * d, gy + 1.2 + (hgt - 1.2) * d / back, P.pos.z - fz * d); camPos.lerp(camTmp, k || 1 - Math.exp(-6 * dt));
    camTmp.set(P.pos.x + fx * 3, gy + 1.6, P.pos.z + fz * 3); camLook.lerp(camTmp, k || 1 - Math.exp(-8 * dt));
  }
  camera.position.copy(camPos); camera.lookAt(camLook); sky.position.copy(camPos);
  camera.updateMatrixWorld(); occl.value.set(P.pos.x, P.pos.y + 1.2, P.pos.z).applyMatrix4(camera.matrixWorldInverse);
}
const mapC = $('map'), mx = mapC.getContext('2d'); let mapT = 0;
const MAPV = 170;   // ile metrów widać na minimapie (mapka jest mała i przezroczysta, więc widać dalej)
function drawMap() {
  const S = mapC.width, h = MAPV / 2, cx = clamp(P.pos.x, ZW.x0 + h, ZE.x1 - h), cz = clamp(P.pos.z, -150 + h, ZS.z1 - h);
  const X = v => (v - cx + h) / MAPV * S, Z = v => (v - cz + h) / MAPV * S, rect = (x0, z0, x1, z1) => mx.fillRect(X(x0), Z(z0), X(x1) - X(x0), Z(z1) - Z(z0));
  mx.fillStyle = '#cfe3b8'; mx.fillRect(0, 0, S, S);
  mx.fillStyle = '#f1ece1'; rect(-HALF, -HALF, HALF, HALF);
  mx.fillStyle = '#a7d88b'; rect(-31.5, 8.5, -8.5, 31.5); rect(-64, -64, -48.5, -48.5); rect(PG.x0, PG.z0, PG.x1, PG.z1); rect(HALF, ZE.z0, ZE.x1, ZE.z1); rect(ZW.x0, 27, -HALF, ZW.z1);
  mx.fillStyle = '#ddd2c1'; rect(-150, -26, -82, 26); mx.fillStyle = '#b8bec7'; rect(-150, -46, -82, -30);
  mx.fillStyle = '#74c0fc'; rect(-200, -300, 200, -117); mx.fillStyle = '#f6e3a1'; rect(-64, -117, 64, -75); mx.fillStyle = '#e3d5b8'; rect(-60, -75, 60, -HALF); mx.fillStyle = '#c8955f'; rect(28, -143, 32, -110);
  mx.fillStyle = '#5cc8f0'; mx.beginPath(); mx.ellipse(X(POND.x), Z(POND.z), 9 / MAPV * S, 4.6 / MAPV * S, 0, 0, 7); mx.fill();
  mx.fillStyle = '#9aa1ab'; for (const r of ROADS) { rect(-HALF, r - AS, HALF, r + AS); rect(r - AS, -HALF, r + AS, HALF); } rect(HALF, -AS, 82.6, AS); rect(-82, -AS, -HALF, AS);
  mx.strokeStyle = '#868e96'; mx.lineWidth = TRK.W * 2 / MAPV * S; mx.lineJoin = 'round'; mx.beginPath(); TRK.S.forEach((q, i) => i % 3 || mx.lineTo(X(q.p.x), Z(q.p.z))); mx.closePath(); mx.stroke();
  mx.fillStyle = '#e3d5b8'; rect(-3.2, HALF, 3.2, 75);
  mx.fillStyle = '#9aa1ab'; rect(30, 63.5, 47.6, 95); mx.fillStyle = '#ffa94d'; rect(MK.x0, MK.z0, MK.x1, MK.z1); mx.fillStyle = '#e3d5b8'; rect(FAIR.x0, FAIR.z0, FAIR.x1, FAIR.z1);
  const font = sz => `${sz}px ${EMOJI_FONT(0).split('px ')[1]}`;
  mx.textAlign = 'center'; mx.textBaseline = 'middle'; mx.font = font(S * 0.12);
  mx.fillText('🛒', X(66), Z(81)); mx.fillText('🎡', X(118), Z(80)); mx.fillText('👑', X(BOUT_POS.x), Z(BOUT_POS.z - 7)); mx.fillText('👗', X(SHOP_POS.x), Z(SHOP_POS.z - 7)); mx.fillText('🏠', X(HOME_POS.x), Z(HOME_POS.z - 7)); mx.fillText('🔧', X(GARAGE_POS.x), Z(GARAGE_POS.z + 7));
  mx.fillText('🛝', X(TW.x), Z(TW.z)); mx.fillText('🌳', X(-17), Z(84)); mx.fillText('🏁', X(118), Z(0)); mx.fillText('⛲', X(FOUNT.x), Z(FOUNT.z)); mx.fillText('🅿️', X(-116), Z(-38)); mx.fillText('🦆', X(POND.x), Z(POND.z)); mx.fillText('🏖️', X(0), Z(-96));
  // diamenciki: małe niebieskie romby
  gemSpots.forEach((g, i) => { if (gemState[i].gone > 0) return; const x = X(g.x), y = Z(g.z), r = S * 0.017; if (x < 0 || y < 0 || x > S || y > S) return;
    mx.fillStyle = '#3bc9ff'; mx.strokeStyle = '#fff'; mx.lineWidth = 1.5; mx.beginPath(); mx.moveTo(x, y - r * 1.3); mx.lineTo(x + r, y); mx.lineTo(x, y + r * 1.3); mx.lineTo(x - r, y); mx.closePath(); mx.fill(); mx.stroke(); });
  // rzeczy do misji: świecące, pulsujące różowe znaczniki z ikonką; osoby z nową misją: żółte (poza mapą – przyklejone do brzegu)
  const pulse = 0.5 + 0.5 * Math.sin(performance.now() / 1000 * 6);
  const glow = (x, y, col, r) => { const rr2 = r * (1 + pulse * 0.35); mx.save(); mx.shadowColor = col; mx.shadowBlur = 10 + pulse * 12; mx.fillStyle = col; mx.beginPath(); mx.arc(x, y, rr2, 0, 7); mx.fill(); mx.restore(); mx.strokeStyle = '#fff'; mx.lineWidth = 2.5; mx.beginPath(); mx.arc(x, y, rr2, 0, 7); mx.stroke(); };
  const marks = [];
  if (AQ) {
    if (AQ.phase === 'return' || AQ.phase === 'seek' || AQ.phase === 'chase') marks.push([npcById(AQ.q.giver).pos, '#ff2d95', AQ.phase === 'return' ? '❤️' : AQ.q.icon]);
    else if (AQ.q.kind === 'follow') marks.push([kitten.position, '#ff2d95', '🐱']);
    else if (AQ.phase === 'race') { const it = AQ.items[AQ.next]; if (it) marks.push([it.pos, '#ff2d95', '🏁']); }
    else if (AQ.phase === 'look' || AQ.phase === 'looking') marks.push([{ x: AQ.q.spot[0], z: AQ.q.spot[1] }, '#ff2d95', AQ.q.icon]);
    else if (AQ.phase === 'kart') marks.push([KART_PAD, '#ff2d95', '🏎️']);
    else AQ.items.forEach(it => { if (!it.got) marks.push([it.pos, '#ff2d95', AQ.q.icon]); });
  } else for (const n of npcs) if (availableFor(n.d.id)) marks.push([n.pos, '#ffb000', '❓']);
  mx.font = font(S * 0.075);
  const m = S * 0.06;
  for (const [p, col, ic] of marks) { const x = clamp(X(p.x), m, S - m), y = clamp(Z(p.z), m, S - m); glow(x, y, col, S * 0.045); mx.fillText(ic, x, y + 1); }
  mx.save(); mx.translate(X(P.pos.x), Z(P.pos.z)); mx.rotate(-P.heading + Math.PI);
  mx.fillStyle = '#f03e7d'; mx.strokeStyle = '#fff'; mx.lineWidth = 3; mx.beginPath(); mx.moveTo(0, -S * 0.085); mx.lineTo(S * 0.06, S * 0.06); mx.lineTo(-S * 0.06, S * 0.06); mx.closePath(); mx.fill(); mx.stroke(); mx.restore();
}
let tier = Q.has('low') ? 2 : 0, fpsAcc = 0, fpsN = 0;
function setShadows(on) {
  renderer.shadowMap.enabled = on; blobs.forEach(b => b.visible = !on);
  scene.traverse(o => { if (o.material) [].concat(o.material).forEach(m => m.needsUpdate = true); });
}
function adapt(raw) {
  if (state !== 'play' || tier >= 2) return;
  fpsAcc += raw; if (++fpsN < 120) return;
  const slow = fpsAcc / fpsN > 1 / 45; fpsAcc = fpsN = 0;
  if (!slow) { tier = 2; return; }
  if (tier === 0 && pixelRatio > 1) { pixelRatio = 1; renderer.setPixelRatio(1); renderer.setSize(innerWidth, innerHeight); tier = 1; }
  else { setShadows(false); tier = 2; }
}

levelProgress(); rebuildKid(false); rebuildCar(); rebuildScooter(); hud(false); setMode(P.mode, true);
updatePickups(0, 0); updateWorld(0, 0); updateCamera(0, true); drawMap();
initModels();   // w tle: modele 3D z generatora (jeśli są)
const clock = new THREE.Clock(); let T = 0, fpsShow = 0, booted = false;
function step1(dt) { for (const r of glbRigs) if (r.root.visible && r.root.parent) r.mixer.update(dt); updatePG(dt, T); updatePgKids(dt, T); updateZones(dt, T); updatePlayer(dt, T); updateMart(dt, T); updateHill(dt, T); updateFair(dt, T); updateRace(dt, T); updateHidden(dt, T); updatePickups(dt, T); updateNPCs(dt, T); updatePets(dt, T); updateQuest(dt, T); updateWorld(dt, T); updateParts(dt); updateCamera(dt); }
function frame() {
  requestAnimationFrame(frame);
  const raw = clock.getDelta(), dt = Math.min(raw, 0.05); T += dt;
  step1(dt); music();
  if ((mapT += dt) > 0.08) { mapT = 0; drawMap(); }
  renderer.render(scene, camera); adapt(raw);
  if (!booted) { booted = true; try { localStorage.setItem('boot-ok', VERSION); } catch {} }
  if ((fpsShow += raw) > 0.5 && $('fps').style.display === 'block') { $('fps').textContent = Math.round(1 / raw) + ' fps · ' + renderer.info.render.calls + ' draw · tier ' + tier; fpsShow = 0; }
}
frame();
// hak testowy: game.sim(klatki, {x, z, jump}) – symuluje grę bez czekania na ekran
function sim(n, inp = {}) {
  if (state === 'start') { initAudio(); $('start')?.remove(); state = 'play'; }
  const dt = inp.dt || 1 / 60; for (let i = 0; i < n; i++) { stick.x = inp.x || 0; stick.y = inp.z || 0; if (inp.jump && i === 0) pressJump(); T += dt; step1(dt); }
  stick.x = stick.y = 0; drawMap(); renderer.render(scene, camera);
  return { pos: [P.pos.x.toFixed(1), P.pos.y.toFixed(2), P.pos.z.toFixed(1)], coins: save.coins, gems: save.gems, state, mode: P.mode, quest: AQ ? AQ.q.id + ':' + AQ.phase : null, level: save.level, cap: coinCap(), done: Object.keys(save.quests), calls: renderer.info.render.calls };
}
window.game = { camera, renderer, scene, stick, pad, setCtl, get camYaw() { return camYaw; }, get modelsRemote() { return MODELS_REMOTE; }, get tryOn() { return tryOn; }, outfitColors, tapItem, HIDE_SPOTS, hiddenToday, openChoice, openQuiz, openGift, openColl, get state2() { return state; }, get race() { return race; }, karts, startRace, TRK, MODEL_INFO, charProtos, glbRigs, get kid() { return kid; }, P, save, sim, honk, equip, ITEM, rebuildScooter, renderShop, rides, swings, elev, get ride() { return ride; }, groundAt, setMode, rebuildCar, rebuildKid, hud, PETS, QUESTS, celebrateLevel, levelProgress, coinCap, openShop, closeShop, openMenu, closeMenu, npcs, get AQ() { return AQ; }, get state() { return state; }, set yaw(v) { camYaw = v; P.heading = v; }, VERSION };
