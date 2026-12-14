import React, { useState, useEffect, useLayoutEffect, useRef, useId } from "react";
import { createPortal } from "react-dom";
import { LEGAL, LEGAL_UPDATED } from "./legal.js";
import { PRICES, HOSTING, CALL_URL, PLATFORMS, USE_CASES as AGENT_USE_CASES, EMPTY_SEL, fmt, quote, quoteText, websitePrice } from "./pricing.js";

/* hublytix.ai marketing site. One React tree, prerendered per route at build time and hydrated in the browser. */

export const SITE = "https://hublytix.ai";

const CSS = `
:root{--bg:#060B19;--navy:#10203C;--ink2:#24365A;--blue:#0057FF;--blue2:#2E77FF;--deep:#0041BD;--green:#13846B;--mint:#45D6B2;--sky:#8CB4FF;--lime:#C8FF2E;--lime-soft:rgba(200,255,46,.14);
--ink:#F4F7FF;--body:#B4C1DF;--muted:#8592B4;--line:rgba(148,178,255,.15);--glass:linear-gradient(160deg,rgba(46,119,255,.11),rgba(36,54,90,.20) 45%,rgba(16,32,60,.38));
--display:'Outfit',sans-serif;--sans:'Space Grotesk',sans-serif;--mono:'JetBrains Mono',monospace;--ease:cubic-bezier(.2,.7,.2,1)}
*{box-sizing:border-box;margin:0;padding:0}
html{scroll-behavior:smooth;-webkit-text-size-adjust:100%;color-scheme:dark;background:var(--bg)}
body{background:var(--bg);color:var(--body);font-family:var(--sans);font-size:16px;line-height:1.65}
.sky{position:fixed;inset:0;z-index:-1;pointer-events:none;background:
radial-gradient(900px 600px at 85% -5%,rgba(0,87,255,.30),transparent 65%),
radial-gradient(700px 520px at -10% 35%,rgba(0,65,189,.28),transparent 65%),
radial-gradient(700px 500px at 70% 105%,rgba(19,132,107,.20),transparent 65%),var(--bg)}
.sky:after{content:"";position:absolute;inset:0;background-image:linear-gradient(rgba(140,180,255,.06) 1px,transparent 1px),linear-gradient(90deg,rgba(140,180,255,.06) 1px,transparent 1px);background-size:56px 56px;-webkit-mask-image:radial-gradient(ellipse at 50% 0,#000 10%,transparent 75%);mask-image:radial-gradient(ellipse at 50% 0,#000 10%,transparent 75%)}
button,input,textarea{font:inherit;color:inherit}
button{cursor:pointer;background:none;border:0}
a{color:var(--sky);text-decoration:none}
strong{color:var(--ink);font-weight:700}
::selection{background:var(--blue);color:#fff}
:focus-visible{outline:2px solid var(--sky);outline-offset:3px}
h1,h2,h3,h4{color:var(--ink);line-height:1.18;text-wrap:balance;overflow-wrap:break-word}
h1,h2{font-family:var(--display);font-weight:800;letter-spacing:-.025em}
h1{font-size:clamp(38px,5.4vw,68px);line-height:1.06;background:linear-gradient(105deg,#fff 30%,#A9C6FF 70%,#4C8BFF);-webkit-background-clip:text;background-clip:text;color:transparent;padding-bottom:.08em}
h2{font-size:clamp(28px,3.4vw,42px)}
h3{font-size:19.5px;font-weight:700;letter-spacing:-.01em;line-height:1.3}
.wrap{max-width:1180px;margin:0 auto;padding:0 28px}
.mono{font-family:var(--mono);font-size:11.5px;letter-spacing:.14em;text-transform:uppercase;color:var(--muted)}
.eyebrow{display:inline-flex;align-items:center;gap:10px;color:var(--sky)}
.eyebrow:before{content:"";width:26px;height:2px;border-radius:2px;background:linear-gradient(90deg,transparent,var(--lime));box-shadow:0 0 10px rgba(200,255,46,.55)}

.banner{background:rgba(3,7,18,.9);border-bottom:1px solid var(--line);font-family:var(--mono);font-size:11.5px;color:var(--muted)}
.banner .wrap{display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap;padding-top:8px;padding-bottom:8px}
.banner button{color:var(--ink);border:1px solid var(--line);border-radius:999px;padding:4px 13px;font-size:11.5px;transition:.25s var(--ease)}
.banner button:hover{border-color:var(--blue2);box-shadow:0 0 18px rgba(46,119,255,.45)}
.banner button[aria-pressed="true"]{background:var(--blue);border-color:var(--blue2);color:#fff}

.top{position:sticky;top:0;z-index:30}
.header{position:relative;z-index:2;background:rgba(6,11,25,.78);-webkit-backdrop-filter:blur(18px) saturate(1.4);backdrop-filter:blur(18px) saturate(1.4);border-bottom:1px solid var(--line)}
.header .wrap{display:flex;align-items:center;justify-content:space-between;gap:16px;height:88px;max-width:1240px}
.wordmark{display:block;width:252px;height:auto;aspect-ratio:723.5/98}
.brand .wordmark{width:280px;max-width:100%}
.drawer-brand{display:none}
.logo svg{transition:filter .3s}.logo:hover svg{filter:drop-shadow(0 0 12px rgba(46,119,255,.75))}
.nav{display:flex;align-items:center;gap:1px}
.nav>button:not(.btn),.drop>button{position:relative;padding:8px 9px;font-size:14px;font-weight:500;color:var(--body);white-space:nowrap;transition:color .2s}
.nav>button:not(.btn):after,.drop>button:after{content:"";position:absolute;left:9px;right:9px;bottom:1px;height:2px;border-radius:2px;background:linear-gradient(90deg,var(--blue2),var(--lime));transform:scaleX(0);transition:transform .3s var(--ease)}
.nav>button:hover,.drop>button:hover,.nav .on,.drop>button.on{color:#fff!important}
.nav>button:hover:after,.drop>button:hover:after,.nav .on:after,.drop>button.on:after{transform:scaleX(1)}
.drop{position:relative}
.menu{position:absolute;top:100%;left:0;min-width:290px;background:#0B1530;border:1px solid var(--line);border-radius:14px;padding:8px;box-shadow:0 24px 60px rgba(0,0,0,.6),0 0 40px rgba(0,87,255,.18);display:none}
.drop:hover .menu,.drop:focus-within .menu{display:block;animation:fadeIn .2s ease both}
@keyframes fadeIn{from{opacity:0}to{opacity:1}}
.menu button{display:block;width:100%;text-align:left;padding:10px 12px;border-radius:9px;font-size:14px;color:var(--body)}
.menu button:hover{background:rgba(46,119,255,.18);color:#fff}
.burger{display:none;border:1px solid var(--line);border-radius:10px;padding:7px 14px;font-weight:500;color:var(--ink)}

.btn{display:inline-flex;align-items:center;justify-content:center;gap:8px;border-radius:999px;padding:13px 24px;font-weight:700;font-size:15px;border:1px solid transparent;transition:transform .25s var(--ease),box-shadow .25s,border-color .25s,background .25s}
.btn:hover{transform:translateY(-2px)}
.btn.pri{background:linear-gradient(120deg,#2E77FF,#0057FF 45%,#0041BD);color:#fff;box-shadow:0 0 0 1px rgba(140,180,255,.3) inset,0 8px 30px rgba(0,87,255,.45)}
.btn.pri:hover{box-shadow:0 0 0 1px rgba(190,215,255,.6) inset,0 12px 44px rgba(0,87,255,.75)}
.btn.sec{border-color:rgba(148,178,255,.35);color:var(--ink);background:rgba(148,178,255,.06)}
.btn.sec:hover{border-color:var(--sky);box-shadow:0 0 26px rgba(46,119,255,.35)}
.btn.sm{padding:8px 16px;font-size:13.5px}
.link{color:var(--sky);font-weight:700;font-size:15px;text-align:left;transition:color .2s,text-shadow .2s}
.link:hover{color:#fff;text-shadow:0 0 16px rgba(90,150,255,.9)}

.subnav{border-bottom:1px solid var(--line);background:rgba(9,17,38,.82);-webkit-backdrop-filter:blur(14px);backdrop-filter:blur(14px)}
.subnav .wrap{display:flex;gap:6px;overflow-x:auto;padding-top:9px;padding-bottom:9px;align-items:center;scrollbar-width:none}
.chip{flex:none;white-space:nowrap;border:1px solid var(--line);border-radius:999px;padding:7px 16px;font-size:13.5px;font-weight:500;background:rgba(148,178,255,.05);color:var(--body);transition:.25s var(--ease)}
.chip:hover{border-color:var(--blue2);color:#fff}
.chip.on{background:linear-gradient(120deg,#2E77FF,#0041BD);border-color:rgba(200,255,46,.55);color:#fff;box-shadow:0 0 22px rgba(0,87,255,.55)}
.sep{width:1px;height:20px;background:var(--line);margin:0 8px;flex:none}
.chips{display:flex;flex-wrap:wrap;gap:8px}

.page{animation:pageIn .55s var(--ease) both}
@keyframes pageIn{from{opacity:0;transform:translateY(16px)}to{opacity:1;transform:none}}
.hero{padding-top:88px;padding-bottom:72px}
.hero-grid{display:grid;grid-template-columns:minmax(0,1.3fr) minmax(0,1fr);gap:48px;align-items:center}
.lede{font-size:19px;max-width:650px;margin-top:22px}
.position{margin-top:22px;border-left:2px solid var(--lime);padding-left:18px;max-width:600px;color:var(--ink);font-weight:500}
.ctas{display:flex;gap:12px;flex-wrap:wrap;margin-top:32px}
.crumbs{display:flex;gap:10px;flex-wrap:wrap;margin-bottom:22px}
.crumbs button{font:inherit;letter-spacing:inherit;text-transform:inherit;color:var(--sky)}

.core .end{display:none}
.core-list{display:none;list-style:none}
.check{display:inline-flex;gap:10px;align-items:center;margin-bottom:18px;font-size:14.5px;min-height:44px;cursor:pointer}
.bars,.scrim{display:none}
.core{width:100%;max-width:440px;margin:0 auto;display:block;overflow:visible}
.core .flowline{stroke-dasharray:4 9;animation:flow 1.6s linear infinite}
.core .spin{transform-origin:220px 220px;animation:spin 46s linear infinite}
.core .spin.rev{animation-direction:reverse;animation-duration:30s}
.core .halo{transform-origin:220px 220px;animation:pulse 4s ease-in-out infinite}
@keyframes flow{to{stroke-dashoffset:-26}}
@keyframes spin{to{transform:rotate(360deg)}}
@keyframes pulse{50%{opacity:.45;transform:scale(1.14)}}

.sec-block{padding:88px 0;position:relative;scroll-margin-top:110px}
.logo{display:flex;flex-direction:column;align-items:flex-start;justify-content:center;flex:0 1 auto;min-width:0}
.tagline{font-family:var(--mono);font-size:12px;line-height:1.25;letter-spacing:0;color:var(--sky);text-align:left;white-space:nowrap;margin-top:4px}
.tagline br{display:none}
.header .logo{align-items:flex-start}
.drawer-brand .tagline{display:block}
.foot-tag{margin-top:16px;font-family:var(--display);font-weight:700;font-size:18px;color:#fff}
.loop-card{display:flex;flex-direction:column;align-items:flex-start;gap:10px;text-align:left;font:inherit;color:inherit;cursor:pointer;width:100%}
.loop-t{font-family:var(--display);font-weight:700;font-size:19px;color:#fff;line-height:1.25}
.loop-d{font-size:14.5px;color:var(--body)}
.sols .ghost{font-size:80px}
@media (max-width:1120px){
 .drawer-brand{display:block;flex:none;padding:8px 9px 16px;border-bottom:1px solid var(--line)}
 .drawer-brand .wordmark{width:min(240px,100%)}
}
@media (max-width:620px){
 .header .logo .wordmark{width:clamp(150px,calc(100vw - 160px),224px)}
 .tagline br{display:inline}
}
@media (max-width:1040px){.g3.sols{grid-template-columns:minmax(0,1fr)}}
.sec-block:before,.wwh:before{content:"";position:absolute;top:0;left:50%;transform:translateX(-50%);width:min(1124px,92%);height:1px;background:linear-gradient(90deg,transparent,rgba(120,165,255,.35),transparent)}
.sec-head{margin-bottom:44px;max-width:760px}
.sec-head h2{margin-top:14px}
.sec-head p{margin-top:14px}

.card{position:relative;background:var(--glass);border:1px solid var(--line);border-radius:20px;padding:28px;min-width:0;-webkit-backdrop-filter:blur(14px);backdrop-filter:blur(14px);box-shadow:inset 0 1px 0 rgba(255,255,255,.07),0 18px 44px rgba(0,0,0,.28);transition:border-color .3s,box-shadow .3s,transform .35s var(--ease)}
.card:after{content:"";position:absolute;inset:0;border-radius:inherit;pointer-events:none;opacity:0;transition:opacity .35s;background:radial-gradient(340px circle at var(--mx,50%) var(--my,0%),rgba(70,135,255,.17),transparent 65%)}
.card:hover{border-color:rgba(120,165,255,.45);box-shadow:inset 0 1px 0 rgba(255,255,255,.1),0 22px 56px rgba(0,0,0,.36),0 0 34px rgba(0,87,255,.22)}
.card:hover:after{opacity:1}
article.card:hover{transform:translateY(-4px)}
.card h3{margin:12px 0 10px}
.card p{font-size:15px}
.card p.mono{font-size:11.5px}
.clickable{cursor:pointer;padding:36px;overflow:hidden}
.ghost{position:absolute;right:18px;top:-6px;font-family:var(--display);font-weight:800;font-size:120px;line-height:1;color:transparent;-webkit-text-stroke:1px rgba(140,180,255,.22);pointer-events:none}
.flash{border-color:rgba(80,145,255,.75);box-shadow:0 0 0 1px rgba(46,119,255,.45),0 0 40px rgba(0,87,255,.35)}
.g2{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:20px}
.g3{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:20px}
.g4{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:20px}
ul.ticks{list-style:none;margin-top:16px}
ul.ticks li{position:relative;padding-left:24px;font-size:14.5px;margin:8px 0}
ul.ticks li:before{content:"";position:absolute;left:2px;top:.52em;width:10px;height:6px;border-left:2px solid var(--mint);border-bottom:2px solid var(--mint);transform:rotate(-45deg)}
.tag{display:inline-block;font-family:var(--mono);font-size:10.5px;letter-spacing:.06em;padding:4px 10px;border-radius:999px;background:rgba(0,87,255,.18);border:1px solid rgba(90,150,255,.35);color:#B8D0FF;margin:0 7px 7px 0}
.tag.green{background:rgba(19,132,107,.22);border-color:rgba(69,214,178,.35);color:var(--mint)}
.tag.plain{background:rgba(148,178,255,.06);color:var(--body);border-color:var(--line)}
.num{font-family:var(--mono);font-size:12px;letter-spacing:.12em;text-transform:uppercase;color:var(--lime)}
.tag.lime{background:var(--lime-soft);border-color:rgba(200,255,46,.4);color:var(--lime)}

.timeline{position:relative;padding-left:38px}
.timeline:before{content:"";position:absolute;left:9px;top:10px;bottom:10px;width:2px;background:linear-gradient(var(--blue2),var(--mint),transparent);box-shadow:0 0 14px var(--blue)}
.stop{position:relative;margin-bottom:20px}
.stop:before{content:"";position:absolute;left:-36px;top:30px;width:14px;height:14px;border-radius:50%;background:var(--bg);border:2px solid var(--lime);box-shadow:0 0 16px rgba(200,255,46,.45)}
.wwh{position:relative;display:grid;grid-template-columns:230px minmax(0,1fr);gap:40px;padding-top:88px;padding-bottom:88px}
.wwh:before{width:100%}
.wwh .word{position:sticky;top:170px;width:max-content;padding-right:.06em;font-family:var(--display);font-size:clamp(40px,4.6vw,60px);font-weight:800;line-height:1;letter-spacing:-.02em;background:linear-gradient(140deg,#8CB4FF,#0057FF 55%,#13846B);-webkit-background-clip:text;background-clip:text;color:transparent;filter:drop-shadow(0 0 18px rgba(0,87,255,.55))}
.answer{font-size:20px;color:var(--ink);font-weight:500;margin:18px 0 28px;max-width:760px;line-height:1.55}

.table-wrap{overflow-x:auto;border:1px solid var(--line);border-radius:18px;background:var(--glass);box-shadow:0 18px 44px rgba(0,0,0,.28)}
table{border-collapse:collapse;width:100%;min-width:660px;font-size:14.5px}
th,td{text-align:left;vertical-align:top;padding:16px 18px;border-bottom:1px solid var(--line)}
thead th{color:#fff;background:linear-gradient(180deg,rgba(0,87,255,.22),rgba(0,65,189,.08))}
tbody th{width:180px;font-weight:700;color:var(--ink)}
tbody tr{transition:background .2s}tbody tr:hover{background:rgba(46,119,255,.09)}
tr:last-child>*{border-bottom:0}

.faq{display:grid;gap:12px}
.faq-item{border:1px solid var(--line);border-radius:16px;background:var(--glass);transition:border-color .25s,box-shadow .25s}
.faq-item:hover{border-color:rgba(120,165,255,.45);box-shadow:0 0 26px rgba(0,87,255,.2)}
.faq-item h3{margin:0}
.faq-item button{display:flex;justify-content:space-between;align-items:center;gap:16px;width:100%;text-align:left;padding:20px 24px;font-weight:700;color:var(--ink);font-size:16.5px}
.faq-item button span{color:var(--sky);font-family:var(--mono);font-size:20px}
.faq-a{padding:0 24px 22px;max-width:780px;animation:pageIn .3s var(--ease) both}

.cta-band{position:relative;overflow:hidden;border-radius:28px;padding:60px 56px;color:#fff;display:flex;justify-content:space-between;align-items:center;gap:30px;flex-wrap:wrap;margin:24px 0 96px;background:linear-gradient(125deg,#2E77FF,#0041BD 52%,#10203C);border:1px solid rgba(170,200,255,.35);box-shadow:0 30px 80px rgba(0,87,255,.35)}
.cta-band:before{content:"";position:absolute;right:-120px;top:-170px;width:440px;height:440px;border-radius:50%;border:1px solid rgba(255,255,255,.22);box-shadow:0 0 0 46px rgba(255,255,255,.04),0 0 0 100px rgba(255,255,255,.025)}
.cta-band>*{position:relative}
.cta-band h2{color:#fff;max-width:640px}
.cta-band p{margin-top:12px;color:#DCE7FF;max-width:560px}
.cta-band .btn{background:#fff;color:var(--deep);box-shadow:0 10px 34px rgba(0,0,0,.3)}

.footer{background:rgba(3,7,18,.75);border-top:1px solid var(--line);padding:60px 0 36px}
.foot-grid{display:grid;grid-template-columns:1.5fr repeat(4,minmax(0,1fr));gap:30px}
.foot-h{margin-bottom:12px;color:var(--lime)!important}
.foot-copy{margin-top:32px;padding-top:20px;border-top:1px solid var(--line);font-size:13px;color:var(--muted)}
.card:hover{border-color:rgba(200,255,46,.28)}
.footer a.fl{color:var(--body);display:block;font-size:14.5px;padding:5px 0;text-align:left;transition:.2s var(--ease)}
.footer a.fl:hover{color:#fff;transform:translateX(3px)}

.note{border:1px solid var(--line);border-radius:14px;padding:14px 18px;font-size:14px;background:var(--glass)}
label.f{display:block;font-weight:700;color:var(--ink);margin-bottom:8px;font-size:14.5px}
.input{width:100%;border:1px solid var(--line);border-radius:12px;padding:12px 14px;background:rgba(3,8,22,.55);color:var(--ink);transition:border-color .2s,box-shadow .2s}
.input:focus{outline:0;border-color:var(--blue2);box-shadow:0 0 0 3px rgba(0,87,255,.3),0 0 26px rgba(0,87,255,.3)}
.input::placeholder{color:var(--muted)}
.input[aria-invalid="true"]{border-color:#FF8A80}
.err{color:#FFA9A1;font-size:13.5px;margin-top:6px}
.field{margin-bottom:22px}
.options{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px}
.option{border:1px solid var(--line);border-radius:12px;padding:12px;text-align:left;background:rgba(3,8,22,.4);font-weight:500;font-size:14px;line-height:1.35;transition:.25s var(--ease)}
.option:hover{border-color:var(--blue2)}
.option[aria-checked="true"]{border-color:var(--sky);background:rgba(0,87,255,.28);color:#fff;box-shadow:0 0 24px rgba(0,87,255,.4)}
.contact-grid{display:grid;grid-template-columns:minmax(0,1.4fr) minmax(0,1fr);gap:24px;align-items:start;padding-bottom:96px}
input[type=checkbox]{accent-color:var(--blue);width:16px;height:16px}

pre{background:#030713;border:1px solid var(--line);color:#CFE0FF;border-radius:14px;padding:18px;overflow:auto;font-family:var(--mono);font-size:11.5px;line-height:1.7;max-height:440px}
.kv{display:grid;grid-template-columns:210px minmax(0,1fr);gap:16px;padding:15px 0;border-top:1px solid var(--line);font-size:14.5px}
.outline div{font-size:14px;padding:4px 0;display:flex;gap:10px}
.outline .h2{padding-left:20px}.outline .h3{padding-left:40px}
.outline code{font-family:var(--mono);font-size:10.5px;color:var(--mint);min-width:22px}
code.slug{font-family:var(--mono);font-size:12px;color:var(--sky);letter-spacing:0}

@media (max-width:1120px){
 .header .wrap{height:82px;padding-left:18px;padding-right:18px}
 .burger{display:inline-flex;align-items:center;gap:10px;min-height:44px;background:rgba(148,178,255,.07)}
 .bars{display:inline-flex;flex-direction:column;gap:4px;width:18px}
 .bars i{display:block;height:2px;border-radius:2px;background:var(--sky);transition:transform .25s var(--ease),opacity .2s}
 .bars.x i:nth-child(1){transform:translateY(6px) rotate(45deg)}.bars.x i:nth-child(2){opacity:0}.bars.x i:nth-child(3){transform:translateY(-6px) rotate(-45deg)}
 .scrim{display:block;position:absolute;left:0;right:0;top:100%;height:100vh;background:rgba(2,5,14,.7)}
 .nav{display:none;position:absolute;z-index:1;top:100%;right:0;width:min(400px,88%);height:var(--drawer-h,calc(100vh - 82px));background:#081028;border-left:1px solid var(--line);padding:12px 18px 40px;flex-direction:column;flex-wrap:nowrap;align-items:stretch;overflow-y:auto;overscroll-behavior:contain;box-shadow:0 30px 60px rgba(0,0,0,.6)}
 .nav.open{display:flex;animation:drawer .28s var(--ease) both}
 @keyframes drawer{from{opacity:0;transform:translateY(-10px)}to{opacity:1;transform:none}}
 .nav>button,.drop>button,.menu button{flex:none;min-height:48px}
 .nav>button:not(.btn),.drop>button,.menu button{font-size:16px}
 .nav>button:not(.btn),.drop>button{text-align:left;width:100%;border-bottom:1px solid var(--line)}
 .nav>button:after,.drop>button:after{display:none}
 .nav .on{color:var(--sky)!important}
 .drop{flex:none}
 .menu{display:block;position:static;min-width:0;border:0;box-shadow:none;background:none;padding:4px 0 4px 12px;animation:none!important}
 .nav>.btn{margin:16px 0 0!important}
}
@media (max-width:1120px),(pointer:coarse){
 button,.btn,.chip,.link,.logo,.note a,.footer a.fl{min-height:44px;min-width:44px}
 .link,.logo,.note a,.crumbs button,.footer a.fl{display:inline-flex;align-items:center}
 .footer a.fl{display:flex}
 .banner,.banner button,.mono,.card p.mono,.tag,.num,code.slug,.outline code,pre{font-size:12px}
 .banner button{padding:8px 16px;line-height:1.4}
 .crumbs{align-items:center;margin-bottom:10px}
}
@media (max-width:940px){
 .hero-grid,.contact-grid{grid-template-columns:minmax(0,1fr);gap:40px}
 .g3,.g4{grid-template-columns:repeat(2,minmax(0,1fr))}
 .wwh{grid-template-columns:minmax(0,1fr);gap:20px}
 .wwh .word{position:static}
 .foot-grid{grid-template-columns:1fr 1fr}
}
/* tables become stacked cards */
@media (max-width:700px){
 .table-wrap{overflow:visible;border:0;background:none;box-shadow:none}
 table,tbody,tr,tbody th,td{display:block;width:100%!important;min-width:0}
 thead{display:none}
 tr{border:1px solid var(--line);border-radius:16px;background:var(--glass);margin-bottom:12px;overflow:hidden}
 tbody th{background:rgba(0,87,255,.2);padding:10px 16px}
 td{padding:12px 16px}
 td:before{content:attr(data-label);display:block;font-family:var(--mono);font-size:12px;letter-spacing:.08em;text-transform:uppercase;color:var(--sky);margin-bottom:2px}
}
@media (min-width:701px) and (max-width:980px){
 .table-wrap.wide{overflow:visible;border:0;background:none;box-shadow:none}
 .wide table,.wide tbody,.wide tbody th,.wide td{display:block;width:100%;min-width:0}
 .wide thead{display:none}
 .wide tr{display:grid;grid-template-columns:1fr 1fr;border:1px solid var(--line);border-radius:16px;background:var(--glass);margin-bottom:12px;overflow:hidden}
 .wide tbody th{grid-column:1/-1;background:rgba(0,87,255,.2);padding:6px 16px}
 .wide td{padding:12px 16px}
 .wide td:before{content:attr(data-label);display:block;font-family:var(--mono);font-size:12px;letter-spacing:.08em;text-transform:uppercase;color:var(--sky)}
}
@media (max-width:620px){
 .wrap{padding:0 18px}
 .g2,.g3,.g4,.options,.kv{grid-template-columns:minmax(0,1fr)}
 .kv{gap:4px}
 h1{font-size:clamp(32px,10vw,44px);line-height:1.1}
 h2{font-size:clamp(26px,7.6vw,32px)}
 .lede{font-size:17px}.answer{font-size:17.5px}
 .mono,.card p.mono{font-size:12px;letter-spacing:.08em}
 .tag,.banner,.num,pre,.outline code,code.slug{font-size:12px}
 .banner .wrap{justify-content:center;text-align:center}
 .banner button{width:100%}
 .hero{padding-top:36px;padding-bottom:48px}
 .sec-block,.wwh{padding-top:56px;padding-bottom:56px}
 .sec-head{margin-bottom:28px}
 .card,.clickable{padding:20px}
 .ctas .btn,.cta-band .btn,form .btn{width:100%}
 .cta-band{padding:32px 20px;margin-bottom:64px}
 .contact-grid{padding-bottom:56px}
 .ghost{font-size:80px}
 .faq-item button{padding:16px}.faq-a{padding:0 16px 18px}
 .timeline{padding-left:26px}.timeline:before{left:5px}.stop:before{left:-26px;width:12px;height:12px}
 .outline .h2{padding-left:10px}.outline .h3{padding-left:20px}
 .subnav .wrap{-webkit-mask-image:linear-gradient(90deg,#000 88%,transparent);mask-image:linear-gradient(90deg,#000 88%,transparent);padding-right:48px}
 .foot-grid{grid-template-columns:1fr 1fr;gap:24px 16px}.foot-grid>.brand{grid-column:1/-1}
 .core{max-width:300px}
 .core .pill{display:none}.core .end{display:block}
 .core-list{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:16px}
 .core-list li{border:1px solid var(--line);border-radius:12px;padding:8px 10px;font-size:13px;text-align:center;color:var(--ink);background:var(--glass)}
}
/* cookie banner from /consent.js is a light card: keep its colours independent of this dark theme's variables */
.hx-cc .hx-no{color:#24365A;background:#fff;border-color:#E4E7EC}
.hx-cc-in{border-color:#E4E7EC}
.legal-date{margin-top:20px}
.legal{display:grid;grid-template-columns:260px minmax(0,1fr);gap:48px;align-items:start}
.legal-toc{position:sticky;top:120px;display:flex;flex-direction:column;gap:2px;border:1px solid var(--line);border-radius:14px;padding:14px;background:var(--glass);max-height:calc(100vh - 150px);overflow:auto}
.legal-toc a{color:var(--body);font-size:13.5px;line-height:1.35;padding:7px 8px;border-radius:8px;transition:.2s var(--ease)}
.legal-toc a:hover{color:#fff;background:rgba(46,119,255,.16)}
.legal-body{max-width:780px;min-width:0}
.legal-body section{scroll-margin-top:120px;margin-bottom:38px}
.legal-body h2{font-size:clamp(22px,2.4vw,28px);margin-bottom:14px}
.legal-body p{margin:0 0 14px;overflow-wrap:anywhere}
.legal-body ul{margin:0 0 16px;padding-left:22px;display:grid;gap:9px}
.legal-body li::marker{color:var(--blue2)}
.legal-body a{text-decoration:underline;text-underline-offset:3px}
.legal-note{border-top:1px solid var(--line);padding-top:20px;font-size:14px;color:var(--muted)}
.legal-foot{margin-top:14px;font-size:12.5px;line-height:1.7;color:var(--muted);max-width:760px}
@media (max-width:940px){.legal{grid-template-columns:minmax(0,1fr);gap:24px}.legal-toc{position:static;max-height:none}}
/* ---------- Mobile and foldables ---------- */
html,body{overflow-x:clip}
img,svg,video{max-width:100%}
.bottom-nav{display:none}
@media (max-width:639px){
 body{padding-bottom:calc(68px + env(safe-area-inset-bottom))}
 .bottom-nav{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));position:fixed;left:0;right:0;bottom:0;z-index:40;padding:6px 6px calc(6px + env(safe-area-inset-bottom));background:rgba(6,11,25,.94);-webkit-backdrop-filter:blur(16px);backdrop-filter:blur(16px);border-top:1px solid var(--line)}
 .bottom-nav a{position:relative;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:3px;min-height:52px;min-width:44px;border-radius:12px;color:var(--muted);font-size:11.5px;font-weight:500;line-height:1.1}
 .bottom-nav a.on{color:#fff;background:rgba(0,87,255,.18)}
 .bottom-nav a.on:before{content:"";position:absolute;top:2px;width:22px;height:3px;border-radius:3px;background:var(--lime);box-shadow:0 0 10px rgba(200,255,46,.7)}
 .bottom-nav a.on svg{color:var(--lime)}
 .hx-cc{bottom:calc(64px + env(safe-area-inset-bottom))!important}
 .nav{height:var(--drawer-h,calc(100vh - 82px));padding-bottom:calc(96px + env(safe-area-inset-bottom))}
 .hero h1{font-size:clamp(30px,9.2vw,44px)}
 .card,.clickable{border-radius:18px}
 .foot-grid{grid-template-columns:1fr 1fr;gap:22px 16px}
}
@media (max-width:359px){
 .wrap{padding:0 14px}
 .header .wrap{padding-left:12px;padding-right:12px;gap:8px;height:74px}
 .header .logo .wordmark{width:clamp(120px,calc(100vw - 132px),180px)}
 .tagline{font-size:10.5px}
 .burger{padding:6px 10px;gap:6px;font-size:14px}
 h1,.hero h1{font-size:clamp(26px,8.6vw,32px);letter-spacing:-.02em}
 h2{font-size:clamp(22px,7vw,26px)}
 h3{font-size:17.5px}
 .lede,.answer{font-size:16px}
 body{font-size:15px}
 .hero{padding-top:26px;padding-bottom:36px}
 .sec-block,.wwh{padding-top:44px;padding-bottom:44px}
 .card,.clickable{padding:16px}
 .btn{padding:12px 16px;font-size:14.5px}
 .core{max-width:260px}
 .core-list{grid-template-columns:minmax(0,1fr)}
 .foot-grid{grid-template-columns:minmax(0,1fr)}
 .cta-band{padding:26px 16px;border-radius:20px}
 .ghost,.sols .ghost{font-size:56px}
 .bottom-nav a{font-size:10.5px}
 .wwh .word{font-size:36px}
 table{font-size:13.5px}
}
@media (min-width:640px) and (max-width:900px){
 .bottom-nav{display:none}
 .wrap{padding:0 28px}
 .hero-grid,.contact-grid{grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:40px;align-items:center}
 .g2,.g3,.g4,.options{grid-template-columns:repeat(2,minmax(0,1fr));gap:36px}
 .g3.sols{grid-template-columns:repeat(2,minmax(0,1fr))}
 .wwh{grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:40px}
 .foot-grid{grid-template-columns:repeat(2,minmax(0,1fr));gap:28px 40px}.foot-grid>.brand{grid-column:1/-1}
 .ctas .btn{flex:1 1 auto}
 h1{font-size:clamp(32px,5.6vw,46px)}
}
@media (horizontal-viewport-segments:2){
 .wrap{padding-left:max(24px,env(viewport-segment-left 0 0,24px));padding-right:24px}
 .hero-grid,.contact-grid,.g2,.wwh{grid-template-columns:minmax(0,1fr) minmax(0,1fr);column-gap:calc(env(viewport-segment-left 1 0,50vw) - env(viewport-segment-right 0 0,50vw) + 40px)}
 .bottom-nav{display:none}
 body{padding-bottom:0}
}
@media (max-height:500px) and (orientation:landscape){
 .header .wrap{height:64px}
 .hero{padding-top:20px;padding-bottom:28px}
 .hero h1,h1{font-size:clamp(26px,4.6vw,38px);line-height:1.08}
 .lede{margin-top:12px;font-size:16px}
 .ctas{margin-top:16px}
 .sec-block,.wwh{padding-top:44px;padding-bottom:44px}
 .core{max-width:260px}
 .nav{height:var(--drawer-h,calc(100vh - 64px))}
}
@media (prefers-reduced-motion:reduce){*,*:before,*:after{animation:none!important;transition:none!important;scroll-behavior:auto!important}}

/* ---------- Pricing ---------- */
.hint{font-size:13.5px;line-height:1.5;color:var(--muted);margin-top:10px}
.calc{display:grid;grid-template-columns:minmax(0,1.45fr) minmax(0,1fr);gap:24px;align-items:start}
.calc .step{margin-bottom:20px}
.calc .step h3{margin:0 0 16px}
.svc{border:1px solid var(--line);border-radius:16px;background:rgba(3,8,22,.4);margin-bottom:12px;transition:border-color .25s,background .25s,box-shadow .25s}
.svc:hover{border-color:rgba(120,165,255,.45)}
.svc.on{border-color:var(--sky);background:rgba(0,87,255,.14);box-shadow:0 0 24px rgba(0,87,255,.25)}
.svc-head{display:grid;grid-template-columns:auto minmax(0,1fr) auto;gap:14px;align-items:start;padding:16px 18px;cursor:pointer;min-height:56px}
.svc-head input,.opt input{width:20px;height:20px;margin-top:2px;flex:none}
.svc-main strong{display:block;font-size:16px}
.svc-main small{display:block;color:var(--muted);font-size:13.5px;line-height:1.45;margin-top:2px}
.svc-price{font-family:var(--display);font-weight:700;color:#fff;text-align:right;line-height:1.3}
.svc-price.tbc,b.tbc{font-size:13px;color:var(--lime);font-family:var(--mono);font-weight:500;max-width:120px}
.svc-body{padding:0 18px 18px 52px}
.opts{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}
.opt{display:flex;gap:10px;align-items:center;min-height:44px;padding:8px 12px;border:1px solid var(--line);border-radius:12px;font-size:14px;line-height:1.35;cursor:pointer;background:rgba(3,8,22,.4);transition:border-color .2s,background .2s}
.opt:hover{border-color:var(--blue2)}
.opt:has(input:checked){border-color:var(--sky);background:rgba(0,87,255,.22);color:#fff}
.rng-top{display:flex;justify-content:space-between;align-items:baseline;font-weight:700;color:var(--ink);font-size:14.5px}
.rng-top b{font-family:var(--display);font-size:22px;color:var(--lime)}
.rng input[type=range]{width:100%;height:36px;accent-color:var(--lime);cursor:pointer;margin-top:6px}
.rng-ends{display:flex;justify-content:space-between;font-family:var(--mono);font-size:12px;color:var(--muted)}
.quote{position:sticky;top:112px}
.quote .hint{margin-top:12px}
.qlines{margin:14px 0 6px}
.ql{display:flex;justify-content:space-between;gap:14px;padding:9px 0;border-bottom:1px solid var(--line);font-size:14.5px;color:var(--ink)}
.ql small{display:block;font-size:12.5px;color:var(--muted)}
.ql b,.qtot b,.qrow b{white-space:nowrap;text-align:right}
.ql b.tbc{white-space:normal}
.ql em,.qtot em{font-style:normal;font-weight:400;font-size:.62em;color:var(--muted)}
.qtot{display:flex;justify-content:space-between;align-items:baseline;gap:12px;padding:12px 0 0}
.qtot b{font-family:var(--display);font-size:28px;color:#fff;font-weight:800}
.qdisc{margin-top:14px;border:1px solid rgba(200,255,46,.4);background:var(--lime-soft);border-radius:12px;padding:12px 14px;font-size:14px;color:var(--ink)}
.qdisc strong{display:block;color:var(--lime)}
.qsave{margin-top:18px;padding-top:16px;border-top:1px solid var(--line)}
.qrow{display:flex;justify-content:space-between;gap:12px;font-size:14px;color:var(--ink);margin-bottom:6px}
.qrow.muted{color:var(--muted);margin-top:12px}
.meter{height:8px;border-radius:99px;background:rgba(148,178,255,.12);overflow:hidden}
.meter i{display:block;height:100%;border-radius:99px;background:linear-gradient(90deg,var(--blue2),var(--lime))}
.meter.alt i{width:100%;background:rgba(148,178,255,.35)}
.qbtns{display:grid;gap:10px;margin-top:20px}
.qbtns .btn{width:100%}
.qbtns .btn:disabled{opacity:.45;cursor:not-allowed;transform:none}
textarea.input{resize:vertical;min-height:84px}
.calc-bar{display:none}
@media (max-width:940px){
  .calc{grid-template-columns:minmax(0,1fr)}
  .quote{position:static}
  .calc-bar{display:flex;position:fixed;left:0;right:0;bottom:0;z-index:35;align-items:center;justify-content:space-between;gap:12px;padding:10px 16px calc(10px + env(safe-area-inset-bottom));background:rgba(6,11,25,.96);-webkit-backdrop-filter:blur(16px);backdrop-filter:blur(16px);border-top:1px solid var(--line);transform:translateY(110%);visibility:hidden;transition:transform .3s var(--ease),visibility .3s}
  .calc-bar.show{transform:none;visibility:visible}
  .calc-bar b{display:block;font-family:var(--display);font-size:22px;color:#fff;line-height:1.1}
}
@media (max-width:639px){
  .calc-bar{bottom:calc(68px + env(safe-area-inset-bottom));padding-bottom:10px}
  .svc-head{padding:14px;gap:10px}
  .svc-body{padding:0 14px 16px}
  .opts{grid-template-columns:minmax(0,1fr)}
  .qtot b{font-size:24px}
}
@media (max-width:359px){.svc-head{grid-template-columns:auto minmax(0,1fr)}.svc-price{grid-column:2;text-align:left}}
`;

/* ---------- Brand logo: Falcon Sweep (paths copied verbatim from the supplied SVG files) ---------- */
const WORDMARK = { viewBox: "-8 -36 723.5 98", inner: "<defs><mask id=\"__ID__\" maskUnits=\"userSpaceOnUse\" x=\"-200\" y=\"-120\" width=\"1200\" height=\"320\"><rect x=\"-200\" y=\"-120\" width=\"1200\" height=\"320\" fill=\"#fff\"/><path d=\"M481.48 59.5L487.05 59.94L492.52 60.32L497.89 60.65L503.15 60.93L508.31 61.16L513.38 61.33L518.35 61.44L523.24 61.5L528.03 61.51L532.74 61.45L537.36 61.33L541.9 61.16L546.36 60.93L550.75 60.63L555.06 60.27L559.3 59.86L563.46 59.37L567.56 58.83L571.59 58.22L575.55 57.55L579.45 56.81L583.29 56.01L587.06 55.14L590.78 54.21L594.43 53.21L598.03 52.15L601.57 51.02L605.06 49.83L608.49 48.57L611.87 47.25L615.19 45.87L618.47 44.43L621.7 42.92L624.88 41.36L628.01 39.74L631.11 38.07L634.16 36.34L637.17 34.56L640.14 32.72L643.08 30.84L645.98 28.9L648.85 26.91L651.69 24.88L654.5 22.8L657.29 20.67L660.06 18.49L662.81 16.27L665.54 14.01L668.26 11.7L670.97 9.35L673.67 6.95L676.36 4.52L679.05 2.04L681.75 -0.47L684.45 -3.03L687.15 -5.62L689.87 -8.26L692.6 -10.93L695.35 -13.64L698.12 -16.38L700.91 -19.17L703.73 -21.99L706.58 -24.84L709.47 -27.73L705.53 -32.27L702.27 -29.82L699.04 -27.42L695.85 -25.05L692.69 -22.72L689.56 -20.42L686.47 -18.16L683.41 -15.94L680.37 -13.76L677.36 -11.61L674.38 -9.5L671.42 -7.43L668.48 -5.39L665.56 -3.39L662.65 -1.43L659.77 0.5L656.9 2.39L654.04 4.24L651.19 6.06L648.35 7.84L645.51 9.59L642.68 11.31L639.85 12.99L637.02 14.63L634.18 16.25L631.34 17.83L628.49 19.38L625.63 20.9L622.75 22.38L619.86 23.84L616.94 25.27L614 26.67L611.03 28.03L608.03 29.38L605 30.69L601.93 31.98L598.82 33.25L595.67 34.49L592.47 35.71L589.21 36.9L585.9 38.07L582.54 39.21L579.11 40.33L575.61 41.42L572.04 42.48L568.4 43.51L564.69 44.52L560.89 45.5L557.02 46.44L553.05 47.36L549 48.24L544.86 49.09L540.62 49.9L536.29 50.68L531.85 51.42L527.32 52.12L522.68 52.78L517.93 53.4L513.07 53.98L508.11 54.52L503.03 55.01L497.83 55.45L492.52 55.85L487.08 56.2L481.52 56.5Z\" fill=\"#000\"/></mask></defs><g mask=\"url(#__ID__)\"><path transform=\"translate(0 0)\" d=\"M0 0L7.5 0L7.5 44L0 44ZM62.5 0L70 0L70 44L62.5 44ZM7.5 18.25L62.5 18.25L62.5 25.75L7.5 25.75Z\" fill=\"#F4F6FA\"/><path transform=\"translate(100 0)\" d=\"M0 0H7.5V23.27A13.23 13.23 0 0 0 20.73 36.5H47.27A13.23 13.23 0 0 0 60.5 23.27V0H68V25.52A18.48 18.48 0 0 1 49.52 44H18.48A18.48 18.48 0 0 1 0 25.52Z\" fill=\"#F4F6FA\"/><path transform=\"translate(198 0)\" d=\"M0 0L7.5 0L7.5 44L0 44ZM13.13 0H51.12A11.88 11.88 0 0 1 63 11.88C63 19 62 21 59 22C65 23 66 26 66 32.12A11.88 11.88 0 0 1 54.12 44H13.13V36.5H53.13A5.38 5.38 0 0 0 53.13 25.75H13.13V18.25H50.13A5.38 5.38 0 0 0 50.13 7.5H13.13Z\" fill=\"#F4F6FA\" fill-rule=\"evenodd\"/><path transform=\"translate(294 0)\" d=\"M0 0L7.5 0L7.5 36.5L56 36.5L56 44L0 44Z\" fill=\"#F4F6FA\"/><path transform=\"translate(369 0)\" d=\"M0 0L12.73 0L39 19.02L65.27 0L78 0L42.75 24.64L35.25 24.64ZM35.25 24.64L42.75 24.64L42.75 44L35.25 44Z\" fill=\"#F4F6FA\"/><path transform=\"translate(468 0)\" d=\"M0 0L66 0L66 7.5L0 7.5ZM29.25 7.5L36.75 7.5L36.75 44L29.25 44Z\" fill=\"#F4F6FA\"/><path transform=\"translate(562 0)\" d=\"M0 0L7.5 0L7.5 44L0 44Z\" fill=\"#F4F6FA\"/><path transform=\"translate(599.5 0)\" d=\"M0 0L13.58 0L80 44L66.42 44Z\" fill=\"#F4F6FA\"/></g><path d=\"M481.5 58.15L487.06 58.51L492.52 58.81L497.87 59.06L503.12 59.26L508.26 59.41L513.31 59.5L518.25 59.54L523.11 59.53L527.87 59.46L532.55 59.33L537.14 59.15L541.65 58.91L546.07 58.61L550.41 58.26L554.68 57.85L558.87 57.37L562.99 56.84L567.04 56.26L571.02 55.61L574.93 54.9L578.78 54.13L582.56 53.3L586.28 52.41L589.95 51.46L593.55 50.44L597.09 49.37L600.58 48.24L604.01 47.05L607.39 45.8L610.72 44.49L614 43.12L617.23 41.69L620.41 40.21L623.55 38.67L626.64 37.07L629.7 35.42L632.71 33.72L635.68 31.96L638.62 30.15L641.52 28.29L644.39 26.37L647.23 24.41L650.04 22.4L652.83 20.34L655.59 18.23L658.34 16.08L661.07 13.88L663.78 11.64L666.48 9.35L669.17 7.02L671.85 4.64L674.54 2.22L677.22 -0.24L679.9 -2.74L682.59 -5.28L685.29 -7.86L688 -10.48L690.73 -13.14L693.48 -15.83L696.24 -18.57L699.04 -21.34L701.86 -24.15L704.71 -27L707.6 -29.89L707.4 -30.11L704.14 -27.66L700.91 -25.25L697.72 -22.87L694.56 -20.53L691.44 -18.23L688.34 -15.96L685.27 -13.72L682.23 -11.53L679.22 -9.36L676.22 -7.24L673.25 -5.15L670.3 -3.1L667.37 -1.08L664.45 0.9L661.55 2.85L658.66 4.76L655.78 6.63L652.91 8.47L650.05 10.28L647.18 12.05L644.33 13.79L641.47 15.49L638.61 17.16L635.74 18.8L632.86 20.41L629.98 21.98L627.08 23.52L624.16 25.03L621.22 26.51L618.27 27.96L615.28 29.38L612.27 30.77L609.23 32.13L606.15 33.46L603.03 34.76L599.87 36.03L596.66 37.27L593.41 38.48L590.1 39.67L586.73 40.82L583.31 41.94L579.83 43.04L576.28 44.1L572.66 45.13L568.97 46.13L565.2 47.09L561.36 48.03L557.44 48.92L553.43 49.79L549.34 50.61L545.15 51.4L540.88 52.15L536.51 52.86L532.04 53.54L527.47 54.17L522.8 54.76L518.03 55.31L513.15 55.81L508.16 56.27L503.06 56.68L497.85 57.05L492.52 57.36L487.07 57.63L481.5 57.85Z\" fill=\"#F4F6FA\"/>" };
const MONOGRAM = { viewBox: "-2 -2 104 104", inner: "<defs><mask id=\"__ID__\" maskUnits=\"userSpaceOnUse\" x=\"0\" y=\"0\" width=\"100\" height=\"100\"><rect x=\"0\" y=\"0\" width=\"100\" height=\"100\" fill=\"#fff\"/><path d=\"M-0.07 90L1.87 90.42L3.82 90.78L5.77 91.09L7.73 91.35L9.69 91.55L11.65 91.7L13.62 91.78L15.59 91.81L17.57 91.77L19.54 91.67L21.52 91.51L23.49 91.28L25.46 90.99L27.42 90.63L29.38 90.21L31.33 89.72L33.27 89.17L35.2 88.54L37.11 87.86L39.01 87.11L40.89 86.29L42.75 85.41L44.6 84.47L46.42 83.46L48.22 82.39L49.99 81.27L51.75 80.08L53.47 78.84L55.17 77.54L56.84 76.18L58.49 74.78L60.11 73.31L61.7 71.8L63.26 70.24L64.8 68.62L66.31 66.96L67.79 65.26L69.24 63.5L70.67 61.71L72.07 59.87L73.45 57.98L74.8 56.06L76.13 54.09L77.44 52.09L78.72 50.04L79.98 47.96L81.22 45.84L82.44 43.68L83.64 41.49L84.82 39.26L85.99 37L87.13 34.7L88.27 32.37L89.39 30L90.49 27.61L91.59 25.18L92.67 22.72L93.75 20.23L94.81 17.71L95.87 15.16L96.93 12.58L97.98 9.98L99.03 7.34L100.07 4.68L93.93 1.32L92.26 3.6L90.59 5.84L88.93 8.04L87.27 10.22L85.62 12.35L83.97 14.45L82.33 16.52L80.71 18.55L79.08 20.55L77.47 22.52L75.87 24.44L74.28 26.34L72.7 28.2L71.13 30.02L69.57 31.81L68.03 33.57L66.5 35.29L64.98 36.98L63.47 38.63L61.98 40.25L60.5 41.84L59.04 43.39L57.59 44.91L56.15 46.4L54.73 47.85L53.32 49.28L51.92 50.67L50.54 52.03L49.17 53.37L47.82 54.67L46.47 55.94L45.14 57.19L43.82 58.4L42.51 59.59L41.21 60.76L39.92 61.9L38.64 63.01L37.37 64.1L36.09 65.17L34.83 66.21L33.56 67.23L32.29 68.23L31.03 69.21L29.75 70.17L28.47 71.1L27.19 72.02L25.89 72.91L24.58 73.78L23.25 74.63L21.9 75.46L20.54 76.26L19.15 77.04L17.74 77.79L16.3 78.52L14.83 79.22L13.33 79.9L11.8 80.54L10.24 81.15L8.64 81.72L7 82.26L5.33 82.76L3.61 83.21L1.86 83.63L0.07 84Z\" fill=\"#000\"/></mask></defs><g mask=\"url(#__ID__)\"><path d=\"M8 16L24 16L92 84L76 84Z\" fill=\"#F4F6FA\"/></g><path d=\"M-0.01 87.5L1.87 87.84L3.75 88.13L5.62 88.38L7.5 88.57L9.38 88.7L11.26 88.79L13.14 88.81L15.02 88.79L16.9 88.7L18.77 88.56L20.65 88.36L22.52 88.09L24.38 87.77L26.24 87.39L28.1 86.95L29.94 86.44L31.78 85.88L33.6 85.25L35.41 84.56L37.21 83.82L39 83.01L40.77 82.14L42.52 81.22L44.25 80.24L45.97 79.19L47.66 78.1L49.34 76.94L50.99 75.74L52.62 74.48L54.23 73.16L55.82 71.8L57.39 70.38L58.93 68.91L60.45 67.4L61.94 65.83L63.41 64.22L64.86 62.56L66.28 60.86L67.68 59.11L69.06 57.32L70.42 55.49L71.76 53.61L73.07 51.69L74.36 49.73L75.64 47.74L76.89 45.7L78.13 43.62L79.35 41.51L80.55 39.36L81.73 37.18L82.9 34.96L84.06 32.7L85.2 30.41L86.34 28.09L87.46 25.73L88.57 23.34L89.67 20.92L90.76 18.47L91.85 15.98L92.93 13.47L94.01 10.93L95.08 8.35L96.15 5.75L97.22 3.12L96.78 2.88L95.13 5.19L93.49 7.46L91.85 9.7L90.21 11.91L88.58 14.08L86.96 16.22L85.34 18.32L83.73 20.39L82.12 22.43L80.52 24.43L78.94 26.4L77.35 28.34L75.78 30.24L74.22 32.11L72.67 33.94L71.12 35.74L69.59 37.51L68.07 39.24L66.56 40.94L65.05 42.6L63.56 44.24L62.08 45.84L60.62 47.41L59.16 48.94L57.71 50.45L56.28 51.92L54.85 53.36L53.43 54.78L52.03 56.16L50.63 57.51L49.24 58.83L47.86 60.12L46.49 61.38L45.12 62.62L43.76 63.82L42.4 65L41.05 66.15L39.7 67.27L38.35 68.37L36.99 69.44L35.64 70.48L34.28 71.5L32.92 72.49L31.55 73.45L30.17 74.39L28.78 75.31L27.38 76.2L25.96 77.06L24.53 77.89L23.08 78.7L21.61 79.48L20.12 80.23L18.61 80.95L17.07 81.64L15.5 82.29L13.91 82.92L12.28 83.5L10.63 84.06L8.94 84.57L7.22 85.04L5.47 85.47L3.68 85.86L1.87 86.2L0.01 86.5Z\" fill=\"#F4F6FA\"/>" };
/* every instance gets its own mask id, so a hidden copy can never break a visible one */
function Falcon({ art, className, ...rest }) {
  const id = "fs" + useId().replace(/[^a-zA-Z0-9]/g, "");
  return <svg className={className} viewBox={art.viewBox} xmlns="http://www.w3.org/2000/svg" focusable="false" {...rest} dangerouslySetInnerHTML={{ __html: art.inner.replaceAll("__ID__", id) }} />;
}
const Logo = () => <Falcon art={WORDMARK} className="wordmark" role="img" aria-label="Hublytix" />;

/* ---------- Hero visual: the two solutions as one system ---------- */
const NODES = [["Agents", 220, 46], ["Design + Brand", 371, 133], ["Social + Creative", 371, 307], ["SEO · AEO · GEO", 220, 394], ["Agent-ready web", 69, 307], ["Paid + Email", 69, 133]];
const Core = () => (
  <svg className="core" viewBox="0 0 440 440" role="img" aria-label="Agents, design, social creative, search visibility, web, paid and email orchestrated by one Hublytix core">
    <defs>
      <radialGradient id="core-glow"><stop stopColor="#0057FF" stopOpacity=".85" /><stop offset="1" stopColor="#0057FF" stopOpacity="0" /></radialGradient>
      <linearGradient id="core-line" x1="0" y1="0" x2="1" y2="1"><stop stopColor="#8CB4FF" /><stop offset="1" stopColor="#13846B" /></linearGradient>
    </defs>
    <circle className="halo" cx="220" cy="220" r="125" fill="url(#core-glow)" />
    <circle className="spin" cx="220" cy="220" r="174" fill="none" stroke="rgba(140,180,255,.3)" strokeDasharray="1 11" strokeWidth="2" />
    <circle className="spin rev" cx="220" cy="220" r="104" fill="none" stroke="url(#core-line)" strokeDasharray="150 60 40 60" strokeWidth="1.5" />
    {NODES.map(([n, x, y]) => <path key={n} className="flowline" d={"M220 220L" + x + " " + y} stroke="url(#core-line)" strokeWidth="1.6" fill="none" />)}
    <rect x="176" y="176" width="88" height="88" rx="24" fill="#0B1833" stroke="rgba(200,255,46,.55)" />
    <Falcon art={MONOGRAM} className="core-mark" x="183" y="183" width="74" height="74" aria-hidden="true" />
    {NODES.map(([n, x, y], i) => <circle className="end" key={n} cx={x} cy={y} r="8" fill={i % 2 === 0 ? "#C8FF2E" : "#0057FF"} stroke="#C8FF2E" strokeOpacity=".5" />)}
    {NODES.map(([n, x, y], i) => (
      <g className="pill" key={n}>
        <rect x={x - 74} y={y - 19} width="148" height="38" rx="19" fill="#0B1530" stroke="rgba(140,180,255,.34)" />
        <circle cx={x - 60} cy={y} r="3.5" fill="#C8FF2E" />
        <text x={x + 8} y={y + 4.5} textAnchor="middle" fill="#F4F7FF" fontSize="12.5" fontFamily="'Space Grotesk',sans-serif">{n}</text>
      </g>
    ))}
  </svg>
);

/* ---------- Content ---------- */
export const PAGE_ORDER = ["home", "solutions", "agentic", "growth", "design", "industries", "process", "pricing", "case-studies", "about", "resources", "contact", "privacy", "terms", "refunds", "cookies"];
export const PAGES = {
  home: { name: "Home", slug: "/" },
  solutions: { name: "Solutions", slug: "/solutions" },
  agentic: { name: "Agentic AI Deployment", slug: "/solutions/agentic-ai-deployment" },
  growth: { name: "Full-Service Digital Growth", slug: "/solutions/digital-growth" },
  design: { name: "Design for Anything & Everything", slug: "/solutions/design" },
  industries: { name: "Industries", slug: "/industries" },
  process: { name: "Process", slug: "/process" },
  pricing: { name: "Pricing", slug: "/pricing" },
  "case-studies": { name: "Case Studies", slug: "/case-studies" },
  about: { name: "About Us", slug: "/about" },
  resources: { name: "Resources", slug: "/resources" },
  contact: { name: "Contact", slug: "/contact" },
  privacy: { name: "Privacy Policy", slug: "/privacy" },
  terms: { name: "Terms of Service", slug: "/terms" },
  refunds: { name: "Refund and Cancellation Policy", slug: "/refunds" },
  cookies: { name: "Cookie Policy", slug: "/cookies" },
};

const AGENTIC_FILTERS = ["All", "Build", "Platforms", "Integrate", "Govern"];
const AGENTIC_CAPS = [
  { id: "agents", cat: "Build", title: "Custom AI Agents & Multi-Agent Orchestration", short: "Custom agents", text: "One agent per job, or a coordinated team of them. Each has a role, tools and a clear handoff to the next.", points: ["Role and tool design per agent", "Planner and worker patterns", "Shared memory and context rules"] },
  { id: "bots", cat: "Platforms", title: "AI Bots across Grok Bot, OpenAI, Claude, Duet and similar platforms", short: "Multi-platform AI bots", text: "The bot runs where it fits best. We pick the platform for the task and keep your logic portable.", points: ["Grok Bot, OpenAI, Claude, Duet and similar", "Model selection by task and cost", "Portable prompts and evaluation sets"] },
  { id: "workflows", cat: "Build", title: "Autonomous Workflow Implementations", short: "Autonomous workflows", text: "Start with the dull work: the follow-up, the status reply, the daily report. Agents run it around the clock.", points: ["Sales ops and support triage", "Reporting and campaign execution", "RevOps hygiene"] },
  { id: "integrations", cat: "Integrate", title: "Native CRM, ERP, Slack, WhatsApp and API Integrations", short: "Native integrations", text: "An agent is only as useful as what it can reach. Ours act inside your systems, with scoped permissions.", points: ["CRM and ERP read and write", "Slack and WhatsApp interfaces", "REST APIs, webhooks and MCP servers"] },
  { id: "guardrails", cat: "Govern", title: "Guardrails, Evals, Human-in-the-Loop Controls and Production Monitoring", short: "Guardrails and evals", text: "Autonomy with a hand on the switch. You set the limits, approve what matters and can pause any agent.", points: ["Pre-launch eval sets and regression checks", "Approval gates and a pause control", "Logging, alerts and cost tracking"] },
];

const GROWTH_FILTERS = ["All", "Web", "Search & AI visibility", "Lifecycle", "Paid"];
const GROWTH_CAPS = [
  { id: "agent-web", cat: "Web", title: "Agent-Ready Web Presence", short: "Agent-ready web", text: "Your second website: the one AI agents read. Facts, offers and actions they can parse without guessing.", points: ["Structured data and clean product feeds", "Agent-accessible forms, APIs and actions", "Commerce protocols such as ACP and UCP where they fit"] },
  { id: "design", cat: "Web", title: "Website Design & Conversion Architecture", short: "Conversion design", text: "Humans arrive later and better informed. The page has to confirm the shortlist and close.", points: ["Journey mapping for agent and human", "Wireframes and design system", "Form and checkout friction fixes"] },
  { id: "dev", cat: "Web", title: "Full-Stack Website Development", short: "Full-stack development", text: "Fast, semantic builds that render the same truth for a person, a crawler and a browsing agent.", points: ["Speed and Core Web Vitals", "Clean semantic, accessible HTML", "Schema built in from day one"] },
  { id: "seo", cat: "Search & AI visibility", title: "SEO (Technical, On-Page, Authority)", short: "SEO", text: "Agents and answer engines often start from a search index. If you are not found there, you are not considered.", points: ["Technical audits and fixes", "AI-assisted topic and on-page work", "Digital PR and quality links"] },
  { id: "aeo", cat: "Search & AI visibility", title: "AEO (Answer Engine Optimization)", short: "AEO", text: "Lead with the answer, so it can be lifted into featured answers, voice results and AI overviews.", points: ["Answer-first page sections", "Question research from real buyer prompts", "Concise, quotable definitions"] },
  { id: "geo", cat: "Search & AI visibility", title: "GEO (Generative Engine Optimization)", short: "GEO", text: "Shape how ChatGPT, Claude, Perplexity and Grok describe, compare and cite your brand.", points: ["Entity consistency across the web", "Citable facts and original data", "Prompt-set citation tracking"] },
  { id: "email", cat: "Lifecycle", title: "Email Marketing & Lifecycle Automation", short: "Email and lifecycle", text: "Once a human is yours, keep them. AI drafts and times the journeys, you approve the voice.", points: ["Segmentation and journeys", "Nurture, cart and win-back flows", "Deliverability hygiene"] },
  { id: "paid", cat: "Paid", title: "Performance Marketing", short: "Performance marketing", text: "AI-run testing across paid channels, judged on revenue and not on platform vanity numbers.", points: ["Meta Ads, Google Ads, LinkedIn Ads", "Attribution that looks for agent touches", "Conversion rate optimization"] },
];

const AGENTIC_PHASES = [
  { t: "Workflow Audit & ROI Mapping", d: "We list every repeat task, including the trivial ones, and rank them by hours, risk and data readiness.", out: ["Workflow inventory", "ROI and risk scorecard", "First-agent shortlist"] },
  { t: "Agent Architecture & Platform Selection", d: "We define what each agent may see, decide and do, then choose the platform that fits.", out: ["Architecture diagram", "Platform and model choice", "Permission matrix"] },
  { t: "Guardrails, Integration & Staging", d: "We wire agents into your systems and try to break them in staging before customers can.", out: ["Staged integrations", "Eval suite", "Approval and pause rules"] },
  { t: "Live Rollout, Evals & Optimization", d: "Agents go live in steps. Autonomy widens only when the evidence says it should.", out: ["Monitoring dashboard", "Runbook and training", "Optimization backlog"] },
];
const GROWTH_PHASES = [
  { t: "Growth & AI-Visibility Audit", d: "We test what a human sees and what an agent sees. The gap between them is your roadmap.", out: ["Funnel baseline", "Agent-readiness audit", "AI citation baseline"] },
  { t: "Web, Schema & Tracking Foundation", d: "We rebuild what agents cannot parse and set up tracking that separates agent traffic from human traffic.", out: ["Site fixes or rebuild plan", "JSON-LD and feed templates", "Attribution setup"] },
  { t: "SEO/AEO/GEO + Paid & Email Launch", d: "Visibility for agents and demand from humans go live together, produced with AI and reviewed by people.", out: ["Content roadmap", "Ad account structure", "Core email flows"] },
  { t: "Weekly Attribution & Conversion Compounding", d: "Each week we trace first touch to last touch, then move budget to what actually moved the sale.", out: ["Weekly scorecard", "Test log", "Budget reallocation notes"] },
];

const AGENTIC_FAQ = [
  ["What is Agentic AI Deployment?", "Agentic AI Deployment is putting AI agents and bots to work on real business tasks inside your own systems, running 24/7 under limits and approvals that you control."],
  ["Is my operation too simple to need an agent?", "No. Simple, repetitive work is usually the best place to start: status replies, follow-ups, data entry and daily reports. It is easy to test and easy to measure."],
  ["Which AI platforms does Hublytix deploy on?", "Hublytix works across Grok Bot, OpenAI, Claude, Duet and similar platforms. The choice depends on the task, data handling requirements, integration needs and running cost."],
  ["Who stays in control of an autonomous agent?", "You do. Each agent has scoped permissions, evaluation tests, human approval for sensitive actions, activity logs and a clear way to pause it."],
];
const GROWTH_FAQ = [
  ["What is an agent-ready website?", "An agent-ready website presents facts, offers, prices and actions in a form that AI agents can read and use reliably, while still working well for human visitors."],
  ["Are AI agents already buying from websites?", "It is early. Agents already research and compare, and commerce protocols for agent checkout are still maturing. Preparing your data and pages now is the low-regret move."],
  ["Can Hublytix guarantee that AI agents will recommend us?", "No. No agency controls what a model or agent chooses. We improve the signals that make you readable and citable, then track results against a fixed set of buyer prompts."],
  ["How do you attribute a sale when an agent was the first touch?", "We combine server logs, referrer data, tagged agent-facing endpoints and buyer self-reporting. Some agent touches stay invisible, so we report what is measured and what is inferred."],
];

const DESIGN_FILTERS = ["All", "Brand", "Social", "Paid", "Collateral"];
const DESIGN_CAPS = [
  { id: "logo", cat: "Brand", title: "Logo Design", short: "Logo design", text: "A mark that holds up on a billboard, a favicon and an agent's result card.", points: ["Concept routes shaped by your positioning", "Designer-refined final marks", "Vector files and usage rules"] },
  { id: "brand", cat: "Brand", title: "Startup Branding Systems", short: "Startup branding", text: "Proper branding from day one: name the voice, set the look and give every channel one source of truth.", points: ["Positioning and messaging", "Colour, type and layout system", "Brand guide that people and AI tools can follow"] },
  { id: "social-creative", cat: "Social", title: "Social Media Creatives", short: "Social creatives", text: "A steady stream of on-brand posts, carousels and short video, produced with AI and art directed by people.", points: ["Templates and series formats", "Carousels, statics and short video", "Variants sized per platform"] },
  { id: "social-handling", cat: "Social", title: "Social Media Handling", short: "Social handling", text: "We plan, publish and watch your channels. Agents triage replies and people handle what matters.", points: ["Content calendar and publishing", "Community replies with human escalation", "Monthly learning review"] },
  { id: "paid-creative", cat: "Paid", title: "Paid Media Creatives", short: "Paid creatives", text: "Ad creative built to be tested: many angles, clear hypotheses and winners fed back into the system.", points: ["Hooks, angles and offer variants", "Static and video ads for Meta, Google and LinkedIn", "Refresh cycle driven by performance"] },
  { id: "collateral", cat: "Collateral", title: "Decks, Landing Pages and Launch Assets", short: "Anything else", text: "Anything and everything else your brand has to show up in, drawn from the same system.", points: ["Pitch and sales decks", "Landing page and email design", "Launch kits and event assets"] },
];

const DESIGN_PHASES = [
  { t: "Brand & Audience Audit", d: "We review how you look, sound and get described, by people and by AI assistants.", out: ["Brand and channel audit", "Competitor scan", "Creative brief"] },
  { t: "Identity & System Design", d: "We design the logo, rules and templates that every later asset is built from.", out: ["Logo and identity", "Design system", "Voice guide"] },
  { t: "AI-Orchestrated Creative Production", d: "AI drafts and resizes at speed inside your brand rules. A designer directs and you approve.", out: ["Social and ad creatives", "Content calendar", "Approval queue"] },
  { t: "Publish, Test & Learn", d: "Creative goes live, results flow back and the next round starts from what worked.", out: ["Creative scorecard", "Winning angle library", "Next-round brief"] },
];

const DESIGN_FAQ = [
  ["What is Design for Anything & Everything?", "It is Hublytix's design solution: logos, startup branding systems, social media handling, social creatives, paid media creatives and other brand assets, produced with AI and directed by designers."],
  ["Is the design made by AI?", "AI helps explore ideas, produce variants and resize assets. A designer directs the work, refines it and checks it, and you approve before anything is published."],
  ["How does design connect to the agents and growth work?", "The three run as one loop. Design sets the brand system, growth distributes and tests it, agents answer the response, and the results brief the next round of design."],
  ["Do we own our logo and brand files?", "Ownership and licence terms are written into the agreement before work starts. Trademark search and registration are separate legal steps."],
];

/* One loop, shared by all three solutions */
const LOOP = [
  { k: "design", n: "Design", t: "Create the signal", d: "One brand system for every page, post, ad and reply." },
  { k: "growth", n: "Growth", t: "Get found and chosen", d: "Agent-ready web, search and paid put that signal in front of agents and humans." },
  { k: "agentic", n: "Agents", t: "Respond and run", d: "Agents answer, qualify and do the daily work, 24/7, under your control." },
  { k: "solutions", n: "Learn", t: "Feed it back", d: "First touch and last touch shape the next creative, budget and workflow." },
];

const USE_CASES = {
  B2B: [["Always-on lead response", "Answers inbound questions, qualifies fit and books the next step while intent is live."], ["RevOps hygiene agent", "Finds duplicates, missing fields and stale deals, then queues fixes for your approval."], ["Vendor-question agent", "Answers buyer and procurement-agent questions from your approved documents."]],
  B2C: [["24/7 support agent", "Resolves routine questions day or night and hands the hard ones to a person with context."], ["Booking and reminder agent", "Handles scheduling, confirmations and follow-ups over WhatsApp."], ["Review response agent", "Drafts on-brand replies and flags urgent complaints to your team."]],
  D2C: [["Order status agent", "Answers where-is-my-order questions from live store and courier data."], ["Catalog accuracy agent", "Checks price, stock and attributes so shopping agents do not read stale facts."], ["Daily performance digest", "Pulls ad, store and email numbers into one morning brief with anomalies noted."]],
};

const MODELS = {
  B2B: { line: "Your next buyer may send an agent to shortlist vendors.", ai: "Agents answer, qualify and update the CRM around the clock.", growth: "Make pricing logic, use cases and proof readable to agents, then win the humans with LinkedIn, search and nurture.", kpi: "Qualified pipeline and response time", design: "A credible brand system, sales decks and LinkedIn creatives." },
  B2C: { line: "Customers expect an instant answer, from you or from their assistant.", ai: "Agents handle support, bookings and reminders 24/7.", growth: "Accurate local and service facts for assistants, then Meta, Google and lifecycle email for people.", kpi: "Resolution time and cost per acquisition", design: "A recognisable look, handled social channels and local ad creatives." },
  D2C: { line: "Shopping agents compare on data before anyone sees your brand story.", ai: "Agents run order queries, catalog checks and daily reporting.", growth: "Clean product feeds and schema for agents, fast storefront and retention flows for humans.", kpi: "Contribution margin and repeat purchase rate", design: "Product-led social content and fast-refresh paid creatives." },
};

const VERTICALS = [
  { n: "B2B SaaS", m: ["B2B"], ai: ["Trial-to-sales handoff agent", "Product question agent over your docs"], g: ["Machine-readable plans, limits and integrations", "LinkedIn and search capture campaigns"], d: ["Product narrative and launch visuals", "LinkedIn creative series"] },
  { n: "D2C Ecommerce", m: ["D2C"], ai: ["Order and returns agent", "Stock and price watch agent"], g: ["Agent-ready product feed and schema", "Meta Ads with cart and repeat flows"], d: ["Product ad variants by angle", "Social handling and short video"] },
  { n: "Healthcare & Clinics", m: ["B2C", "B2B"], ai: ["Appointment intake and reminders (no clinical advice)", "Front-desk query triage with human escalation"], g: ["Accurate services, hours and locations for assistants", "Consent-aware email and ad tracking"], d: ["Calm, clear identity and patient materials", "Reviewed social creatives"] },
  { n: "Fintech & Financial Services", m: ["B2B", "B2C"], ai: ["Document collection and status agent", "Audit-logged support triage with approvals"], g: ["Clear, reviewed product facts agents can cite", "Compliant paid campaigns and nurture"], d: ["Trust-first brand system", "Creatives with compliance review"] },
  { n: "Professional Services & Agencies", m: ["B2B"], ai: ["Enquiry, proposal and research agent", "Project status and reporting agent"], g: ["Expertise pages built for GEO citation", "Founder-led LinkedIn and nurture email"], d: ["Proposal and deck templates", "Founder content creatives"] },
  { n: "Retail & Hospitality", m: ["B2C", "D2C"], ai: ["Reservation and enquiry agent", "Feedback monitoring and response drafts"], g: ["Listings and availability assistants can read", "Seasonal paid and loyalty email"], d: ["Seasonal campaign kits", "Social handling with review replies"] },
];

const ENGAGEMENT = [
  { t: "Discovery & Audit", d: "Find the manual work, and see your brand the way people and AI agents see it.", out: ["Stakeholder interviews", "Workflow and agent-readiness audit", "Baseline metrics"], gov: "Written scope, data access list and agreed success measures." },
  { t: "Architecture & Blueprint", d: "Design the agents, the brand system, the two-audience website and the channel plan as one blueprint.", out: ["Solution blueprint", "90-day roadmap", "Risk register"], gov: "Sign-off on permissions, privacy handling and approval rules." },
  { t: "Build & Deployment", d: "Ship in small releases, test in staging and launch with monitoring on.", out: ["Working agents and integrations", "Agent-ready site, schema and tracking", "Brand assets, creatives and campaigns"], gov: "Release checklist, eval results and rollback plan for each launch." },
  { t: "Compound & Scale", d: "Review agents, growth and design together each week, then extend what works.", out: ["Weekly scorecard", "Monthly roadmap review", "Expansion backlog"], gov: "Change log, incident review and quarterly access audit." },
];

const CASES = [
  { m: "B2B", sol: "Agents lead", t: "Autonomous Ops Deployment", c: "A B2B team where simple tasks (routing, record clean-up, status reports) eat selling time.", a: ["Task inventory and ROI ranking", "Always-on triage, hygiene and reporting agents on one shared record", "Human approval on every CRM write until evals pass"], k: ["Hours returned per week", "Lead response time", "Record completeness"] },
  { m: "B2C", sol: "Growth + Design", t: "AI-Search Visibility & GEO Turnaround", c: "A consumer brand that people can find, but AI assistants rarely name.", a: ["Citation baseline across buyer prompts", "Answer-first content and one consistent brand system", "Agent-readable service and pricing data"], k: ["Citation share in prompt set", "Agent-referred sessions", "Organic conversions"] },
  { m: "D2C", sol: "All three", t: "Full-Funnel D2C Paid + Web Rebuild", c: "A D2C store built only for human eyes: slow pages, thin product data, unclear attribution.", a: ["Fast storefront with agent-ready catalog", "Tracking that separates agent and human visits", "Paid creative testing, lifecycle flows and order agents"], k: ["Blended CAC", "Conversion rate", "Product data completeness"] },
];

const RESOURCES = [
  { topic: "Agentic AI", type: "Guide", t: "Your first agent: start with the boring task", o: ["Spotting work an agent can own", "Setting limits and approvals", "Proving value in weeks"] },
  { topic: "Agentic AI", type: "Playbook", t: "24/7 agent support without losing control", o: ["Permission design", "Escalation and pause rules", "Reading the activity log"] },
  { topic: "AEO/GEO", type: "Playbook", t: "Two websites: designing for humans and agents", o: ["What an agent needs from a page", "Structured data, feeds and actions", "What stays for the human"] },
  { topic: "AEO/GEO", type: "Benchmark", t: "Agent-readiness scorecard", o: ["Can an agent find your offer and price", "Can it complete an action", "How assistants describe you today"] },
  { topic: "Design & Brand", type: "Playbook", t: "One brand system for posts, ads and agents", o: ["What the system must define", "Keeping AI output on brand", "Feeding test results back"] },
  { topic: "Design & Brand", type: "Guide", t: "Startup branding without the rework", o: ["Positioning before logo", "The minimum brand kit", "When to expand it"] },
  { topic: "Performance Marketing", type: "Guide", t: "First touch is a bot: rethinking attribution", o: ["Where agent visits show up", "Measured versus inferred", "A weekly budget review"] },
  { topic: "Performance Marketing", type: "Benchmark", t: "AI-powered paid and lifecycle health check", o: ["Account structure review", "Creative testing cadence", "Flow coverage and deliverability"] },
];

/* ---------- SEO / AEO / GEO blueprint ---------- */
export const BLUEPRINT = {
  home: { purpose: "Say in 10 seconds what Hublytix does, then route to a solution", audience: "Founders, marketing and operations leaders", phase: "Phase 1", title: "Hublytix: Built for the AI Era | Agents, Growth, Design", meta: "Lead with the one orchestrated system: agents, growth and design. Then the two-website idea. Target 140 to 160 characters.", sample: "Hublytix orchestrates AI agents, growth marketing and design as one system, for daily operations and for a web read by both humans and agents.", schema: ["Organization"], aeo: ["H1 names all three offers and the one-system idea", "Two-website section defines the shift in plain words"], geo: ["Use one company description on site, profiles and directories", "Add sameAs links once official profiles are confirmed"] },
  solutions: { purpose: "Show the three solutions as one operating loop", audience: "Buyers deciding where to start", phase: "Phase 1", title: "One AI System: Agents, Growth and Design | Hublytix", meta: "Present one loop with three parts and where to start.", sample: "See how Hublytix agents, digital growth and design run as one AI-orchestrated loop, and where B2B, B2C and D2C brands should start.", schema: ["Service", "BreadcrumbList"], aeo: ["Comparison table with plain row labels", "A direct answer to where to start in the loop"], geo: ["Name each service exactly the same way on every page", "Link both ways between overview and solution pages"] },
  agentic: { purpose: "Explain and sell Agentic AI Deployment", audience: "Operations, RevOps, support and technology leads", phase: "Phase 1", title: "AI Agent Deployment for Daily Operations | Hublytix", meta: "Open with the definition, then control, platforms and the four phases.", sample: "AI agents and bots on Grok Bot, OpenAI, Claude, Duet and similar platforms, working 24/7 on daily operations with guardrails you control.", schema: ["Service", "FAQPage", "HowTo", "BreadcrumbList"], aeo: ["WHAT section opens with a one-sentence definition", "Four question headings with direct answers", "Numbered four-phase model"], geo: ["State the platforms supported in crawlable text", "Publish evaluation methods as citable facts"] },
  growth: { purpose: "Explain the agent-ready web and AI-powered marketing", audience: "Marketing leaders and D2C founders", phase: "Phase 1", title: "Agent-Ready Websites, SEO, AEO & GEO | Hublytix", meta: "Name the agent-ready website, then SEO, AEO, GEO, email and paid. Avoid guarantees.", sample: "Agent-ready web design, SEO, AEO, GEO, email and performance marketing, powered by AI and reviewed by people, run as one loop by Hublytix.", schema: ["Service", "FAQPage", "HowTo", "BreadcrumbList"], aeo: ["Definition of an agent-ready website as a direct answer", "SEO vs. AEO vs. GEO table"], geo: ["Expose facts, prices and policies in HTML and structured data", "Do not block the AI crawlers and agents you want to reach", "llms.txt is optional: Google Search does not require it"] },
  design: { purpose: "Explain and sell design, social and branding", audience: "Startup founders and marketing leads", phase: "Phase 1", title: "Logo, Branding & Social Creative Design | Hublytix", meta: "Name logo, branding, social handling and ad creatives, and say a designer directs the AI.", sample: "Logo design, startup branding, social media handling and paid ad creatives, produced with AI, directed by designers and tied to your growth loop.", schema: ["Service", "FAQPage", "HowTo", "BreadcrumbList"], aeo: ["One-sentence definition opens the WHAT section", "Services listed by plain names buyers search for"], geo: ["Publish portfolio work with client approval and text descriptions", "Use alt text and captions that name the brand and asset type"] },
  industries: { purpose: "Show how the shift lands by business model and vertical", audience: "Visitors who self-identify by sector", phase: "Phase 2", title: "AI Agent Playbooks for B2B, B2C & D2C | Hublytix", meta: "List the business models and the headline verticals.", sample: "See what AI agents change for B2B, B2C and D2C brands, with agent and marketing playbooks for SaaS, ecommerce, healthcare, fintech and more.", schema: ["Service", "BreadcrumbList"], aeo: ["One H3 per vertical with both playbooks in list form", "Consider a dedicated URL per vertical in Phase 3"], geo: ["Pair each vertical with concrete tasks, not adjectives", "Render all segments in the HTML, not only after a click"] },
  process: { purpose: "Reduce risk by showing how delivery and control work", audience: "Buyers in evaluation, procurement", phase: "Phase 2", title: "From Audit to Autonomous: Our 4 Stages | Hublytix", meta: "Mention the four stages, approvals and rollback.", sample: "Four stages take you from manual work to controlled autonomy: audit, blueprint, build and scale, with approvals and rollback at every launch.", schema: ["HowTo", "BreadcrumbList"], aeo: ["Ordered stages with deliverables lists", "Stage names match HowTo step names"], geo: ["Governance standards written as verifiable statements"] },
  pricing: { purpose: "Show every Hublytix price, let a visitor build an indicative quote and route to the 249 rupee strategy call", audience: "Founders and marketers comparing agencies and freelancers", phase: "Phase 1", title: "Pricing: Agency Quality, AI Speed | Hublytix", meta: "Open with the promise, then the one entry call, the calculator and the price list.", sample: "Transparent INR pricing for AI-powered landing pages, websites, branding, design, custom AI agents and monthly social and ads management. Build a quote and start with a \u20B9249 call.", schema: ["Service", "FAQPage", "BreadcrumbList"], aeo: ["Price list as a crawlable table", "FAQ answers GST, AI subscription costs and the startup discount directly"], geo: ["State prices, currency and exclusions in plain HTML and structured data", "Label the agency comparison as an estimate"] },
  "case-studies": { purpose: "Show how engagements are structured and measured", audience: "Late-stage buyers", phase: "Phase 2", title: "AI Agent & Growth Engagement Blueprints | Hublytix", meta: "Name the problem types and business models. Add an approved metric and timeframe when a client story is published.", sample: "See how Hublytix structures and measures agent deployment, AI-search visibility and D2C rebuild engagements for B2B, B2C and D2C brands.", schema: ["Article", "BreadcrumbList"], aeo: ["Summary block: problem, approach, measures", "Results stated with baseline and period once approved"], geo: ["First-party numbers are the strongest citable asset", "Publish client results only with written approval"] },
  about: { purpose: "State the thesis, mission and principles", audience: "Buyers, partners, candidates", phase: "Phase 1", title: "About Hublytix: Built for the Agent-First Web", meta: "State the thesis and mission in two sentences.", sample: "Hublytix helps brands serve two audiences, humans and AI agents, by deploying autonomous agents and running marketing powered by AI.", schema: ["Organization", "BreadcrumbList"], aeo: ["Mission as a one-sentence answer to who is Hublytix"], geo: ["Add named leaders with profiles to strengthen entity signals"] },
  resources: { purpose: "Build topical authority on agents and the agent-ready web", audience: "Researchers and early-stage buyers", phase: "Phase 2", title: "AI Agents & Agent-Ready Web Guides | Hublytix", meta: "Say what the reader will be able to do after reading.", sample: "Guides, playbooks and benchmarks on AI agents, agent-ready websites, AEO, GEO and attribution when the first touch is a bot.", schema: ["Article", "BreadcrumbList"], aeo: ["One question per article section", "Summary answer at the top of each article"], geo: ["Original benchmarks with method and date", "Visible author and last-updated line"] },
  contact: { purpose: "Capture qualified agent-readiness call requests", audience: "High-intent buyers", phase: "Phase 1", title: "Book an Agent-Readiness Call | Hublytix", meta: "Say what happens on the call and who it suits.", sample: "Book a Hublytix agent-readiness call: find your first agent, see what AI agents read on your site and decide what to fix first.", schema: ["Organization", "BreadcrumbList"], aeo: ["Short statement of what the call covers"], geo: ["Consistent business name and contact details across the web"] },
  privacy: { purpose: "Explain how Hublytix LLP collects, uses and protects personal data", audience: "Visitors, customers and clients", phase: "Legal", title: "Privacy Policy | Hublytix", meta: "Legal page.", sample: "How Hublytix LLP handles personal data on hublytix.ai: analytics, Meta Pixel, Razorpay payments, enquiries, retention and your rights under the DPDP Act and GDPR.", schema: ["BreadcrumbList"] },
  terms: { purpose: "Set the terms for using the site, buying products and engaging Hublytix", audience: "Visitors, customers and clients", phase: "Legal", title: "Terms of Service | Hublytix", meta: "Legal page.", sample: "Terms of Service for hublytix.ai and Hublytix LLP: agentic AI deployment, digital growth, design, digital products, paid consultations, payments and governing law.", schema: ["BreadcrumbList"] },
  refunds: { purpose: "Explain refunds, rescheduling and cancellation for products, calls and engagements", audience: "Visitors, customers and clients", phase: "Legal", title: "Refund and Cancellation Policy | Hublytix", meta: "Legal page.", sample: "Refund and cancellation rules for the Hublytix Meta Ads Fix Kit, paid consultation calls and service engagements, with refunds paid back through Razorpay.", schema: ["BreadcrumbList"] },
  cookies: { purpose: "Explain cookies, analytics and consent choices", audience: "Visitors, customers and clients", phase: "Legal", title: "Cookie Policy | Hublytix", meta: "Legal page.", sample: "Which cookies hublytix.ai uses: Google Analytics 4 with Consent Mode v2, Meta Pixel, optional visitor identification, and how to change your cookie choice.", schema: ["BreadcrumbList"] },
};

export function jsonLd(key) {
  const p = PAGES[key], b = BLUEPRINT[key], url = SITE + (p.slug === "/" ? "/" : p.slug);
  const org = { "@type": "Organization", "@id": SITE + "/#org", name: "Hublytix", legalName: "Hublytix LLP", url: SITE + "/", logo: { "@type": "ImageObject", url: SITE + "/assets/hublytix-logo-final.svg" }, image: SITE + "/assets/og-hublytix-1200x630.png", email: "hello@hublytix.ai", slogan: "Built for the AI Era. Orchestrated.", description: "One AI-orchestrated system of agent deployment, digital growth and design for B2B, B2C and D2C brands.", address: { "@type": "PostalAddress", addressCountry: "IN" }, areaServed: "Worldwide", knowsAbout: ["AI agent deployment", "Agentic AI", "SEO", "Answer engine optimization", "Generative engine optimization", "Performance marketing", "Email marketing", "Brand design", "Social media creative"], contactPoint: { "@type": "ContactPoint", contactType: "sales", email: "hello@hublytix.ai", url: SITE + "/contact" } };
  const site = { "@type": "WebSite", "@id": SITE + "/#website", url: SITE + "/", name: "Hublytix", description: "Built for the AI Era. Orchestrated.", inLanguage: "en-IN", publisher: { "@id": org["@id"] } };
  const webpage = { "@type": key === "about" ? "AboutPage" : key === "contact" ? "ContactPage" : key === "resources" ? "CollectionPage" : "WebPage", "@id": url + "#webpage", url, name: b.title, description: b.sample, inLanguage: "en-IN", isPartOf: { "@id": site["@id"] }, about: { "@id": org["@id"] }, breadcrumb: key === "home" ? undefined : { "@id": url + "#breadcrumb" }, dateModified: "2026-12-13" };
  const faq = key === "agentic" ? AGENTIC_FAQ : key === "design" ? DESIGN_FAQ : key === "pricing" ? PRICING_FAQ : GROWTH_FAQ;
  const steps = key === "agentic" ? AGENTIC_PHASES : key === "growth" ? GROWTH_PHASES : key === "design" ? DESIGN_PHASES : ENGAGEMENT;
  const parent = ["agentic", "growth", "design"].includes(key) ? ["Solutions", SITE + "/solutions"] : key === "case-studies" ? ["Resources", SITE + "/resources"] : key === "contact" ? ["About Us", SITE + "/about"] : null;
  const typed = b.schema.filter((t) => t !== "Organization").map((type) => {
    if (type === "Service" && key === "pricing") return { "@type": "Service", name: "Hublytix pricing", serviceType: "AI-powered websites, branding, design, AI agents and growth marketing", url, provider: { "@id": org["@id"] }, areaServed: "Worldwide", description: b.sample, hasOfferCatalog: { "@type": "OfferCatalog", name: "Hublytix price list", itemListElement: [["Landing page", PRICES.landing], ["Website, 5 pages", PRICES.siteBase], ["Brand starter kit", PRICES.brand], ["Design, per page", PRICES.designPage], ["Custom AI agent", PRICES.agentBase], ["Social media management, per month", PRICES.social], ["Ads management, per channel per month", PRICES.adsChannel], ["AI agent management, per month", PRICES.agentMgmt], ["AI strategy call", PRICES.call]].map(([n, p]) => ({ "@type": "Offer", name: n, price: String(p), priceCurrency: "INR", url, itemOffered: { "@type": "Service", name: n } })) } };
    if (type === "Service") return key === "solutions" || key === "industries"
      ? { "@type": "Service", name: p.name === "Solutions" ? "Hublytix AI System" : p.name, serviceType: "AI agents, digital growth and design", url, provider: { "@id": org["@id"] }, areaServed: "Worldwide", description: b.sample, hasOfferCatalog: { "@type": "OfferCatalog", name: "Hublytix solutions", itemListElement: [["Agentic AI Deployment", "/solutions/agentic-ai-deployment"], ["Full-Service Digital Growth", "/solutions/digital-growth"], ["Design", "/solutions/design"]].map(([n, s]) => ({ "@type": "Offer", itemOffered: { "@type": "Service", name: n, url: SITE + s } })) } }
      : { "@type": "Service", name: p.name, serviceType: p.name, url, provider: { "@id": org["@id"] }, areaServed: "Worldwide", description: b.sample };
    if (type === "FAQPage") return { "@type": "FAQPage", "@id": url + "#faq", mainEntity: faq.map(([q, a]) => ({ "@type": "Question", name: q, acceptedAnswer: { "@type": "Answer", text: a } })) };
    if (type === "HowTo") return { "@type": "HowTo", name: key === "process" ? "Hublytix engagement process" : p.name + " delivery model", step: steps.map((s, i) => ({ "@type": "HowToStep", position: i + 1, name: s.t, text: s.d })) };
    if (type === "Article") return { "@type": "Article", headline: key === "resources" ? RESOURCES[0].t : CASES[0].t, description: b.sample, author: { "@id": org["@id"] }, publisher: { "@id": org["@id"] }, dateModified: "2026-12-13", image: SITE + "/assets/og-hublytix-1200x630.png", mainEntityOfPage: url };
    const trail = [["Home", SITE + "/"]];
    if (parent) trail.push(parent);
    trail.push([p.name, url]);
    return { "@type": "BreadcrumbList", "@id": url + "#breadcrumb", itemListElement: trail.map(([name, item], i) => ({ "@type": "ListItem", position: i + 1, name, item })) };
  });
  return JSON.stringify({ "@context": "https://schema.org", "@graph": [org, site, webpage, ...typed] }, null, 2);
}

/* ---------- Shared pieces ---------- */
const Section = ({ id, label, title, intro, children }) => (
  <section className="sec-block" id={id}>
    <div className="wrap">
      <div className="sec-head">
        <div className="mono eyebrow">{label}</div>
        <h2>{title}</h2>{intro && <p>{intro}</p>}
      </div>
      {children}
    </div>
  </section>
);

const PageHero = ({ go, trail, title, lede, children }) => (
  <div className="wrap hero">
    <nav className="mono crumbs" aria-label="Breadcrumb">
      <button onClick={() => go("home")}>Home</button>
      {trail.map(([label, to]) => <React.Fragment key={label}><span>/</span>{to ? <button onClick={() => go(to)}>{label}</button> : <span>{label}</span>}</React.Fragment>)}
    </nav>
    <h1 style={{ maxWidth: 860 }}>{title}</h1>
    <p className="lede">{lede}</p>
    {children}
  </div>
);

const CtaBand = ({ go, title = "Find where your loop should start.", text = "One call covers the task to automate, what AI agents read on your site and how your brand shows up.", to = "contact", action = "Book an Agent-Readiness Call" }) => (
  <div className="wrap">
    <div className="cta-band">
      <div><h2>{title}</h2><p>{text}</p></div>
      <button className="btn" onClick={() => go(to)}>{action}</button>
    </div>
  </div>
);

const Tabs = ({ items, value, onChange, label }) => (
  <div className="chips" role="group" aria-label={label}>
    {items.map((i) => <button key={i} className={"chip" + (value === i ? " on" : "")} aria-pressed={value === i} onClick={() => onChange(i)}>{i}</button>)}
  </div>
);

const Ticks = ({ items }) => <ul className="ticks">{items.map((i) => <li key={i}>{i}</li>)}</ul>;

function Faq({ items }) {
  const [open, setOpen] = useState(0);
  return (
    <div className="faq">
      {items.map(([q, a], i) => (
        <div className="faq-item" key={q}>
          <h3><button aria-expanded={open === i} onClick={() => setOpen(open === i ? -1 : i)}>{q}<span aria-hidden="true">{open === i ? "-" : "+"}</span></button></h3>
          <div className="faq-a" hidden={open !== i}>{a}</div>
        </div>
      ))}
    </div>
  );
}

function CapabilityGrid({ caps, filters, focus }) {
  const [f, setF] = useState("All");
  useEffect(() => { if (focus) setF("All"); }, [focus]);
  const shown = caps.filter((c) => f === "All" || c.cat === f);
  return (
    <>
      <div style={{ marginBottom: 20 }}><Tabs items={filters} value={f} onChange={setF} label="Filter capabilities" /></div>
      <div className="g3">
        {shown.map((c) => (
          <article className={"card" + (focus === "cap-" + c.id ? " flash" : "")} id={"cap-" + c.id} key={c.id}>
            <span className="tag">{c.cat}</span>
            <h3>{c.title}</h3>
            <p>{c.text}</p>
            <Ticks items={c.points} />
          </article>
        ))}
      </div>
    </>
  );
}

const PhaseList = ({ phases }) => (
  <div className="timeline">
    {phases.map((p, i) => (
      <div className="card stop" key={p.t}>
        <div className="num">Phase {i + 1}</div>
        <h3>{p.t}</h3>
        <p>{p.d}</p>
        <div style={{ marginTop: 12 }}>{p.out.map((o) => <span className="tag plain" key={o}>{o}</span>)}</div>
      </div>
    ))}
  </div>
);

const Wwh = ({ id, word, title, answer, children }) => (
  <section id={id} className="wrap">
    <div className="wwh">
      <div><div className="word">{word}</div></div>
      <div><h2>{title}</h2><p className="answer">{answer}</p>{children}</div>
    </div>
  </section>
);

const LoopCards = ({ go, active }) => (
  <div className="g4 loop">
    {LOOP.map((l, i) => (
      <button type="button" className={"card loop-card" + (active === l.k ? " flash" : "")} key={l.n} onClick={() => go(l.k)}>
        <span className="num">0{i + 1} · {l.n}</span>
        <span className="loop-t">{l.t}</span>
        <span className="loop-d">{l.d}</span>
      </button>
    ))}
  </div>
);

/* ---------- Pages ---------- */
function Home({ go }) {
  return (
    <>
      <div className="wrap hero">
        <div className="hero-grid">
          <div>
            <div className="mono eyebrow" style={{ marginBottom: 20 }}>Built for the AI Era. Orchestrated.</div>
            <h1>AI runs your ops, marketing and design. As one.</h1>
            <p className="lede">Hublytix deploys AI agents and bots for even your simplest operations, 24/7 under your control, and orchestrates your marketing and design with AI.</p>
            <p className="position">There are now two kinds of websites: one for humans, one for AI agents. We build yours to win both.</p>
            <div className="ctas">
              <button className="btn pri" onClick={() => go("solutions")}>See the Orchestrated System</button>
              <button className="btn sec" onClick={() => document.getElementById("shift").scrollIntoView()}>Why Two Websites</button>
            </div>
          </div>
          <div>
            <Core />
            <ul className="core-list">{NODES.map(([n]) => <li key={n}>{n}</li>)}</ul>
          </div>
        </div>
      </div>

      <Section id="shift" label="The shift" title="The AI agent is the first touch. The human is the last-touch attribution." intro="B2B, B2C and D2C brands are racing to put agents to work. Buyers are starting to do the same. We believe companies will soon sell to AI agents first.">
        <div className="g2">
          <div className="card">
            <span className="tag plain">Website one</span>
            <h3>Built for humans</h3>
            <p>Where a person feels the brand, checks the shortlist and decides.</p>
            <Ticks items={["Story, design and proof", "Fast, clear paths to buy or book", "Gets the last-touch credit"]} />
          </div>
          <div className="card flash">
            <span className="tag">Website two</span>
            <h3>Built for AI agents</h3>
            <p>Where software reads, compares and shortlists before a person arrives.</p>
            <Ticks items={["Structured facts, prices and policies", "Feeds, APIs and actions an agent can use", "Earns the first touch"]} />
          </div>
        </div>
      </Section>

      <Section label="One AI system" title="Three solutions. One operating loop." intro="Agents, growth and design share one brand, one data trail and one plan, orchestrated with modern AI and approved by people.">
        <div className="g3 sols">
          {[["01", "Agentic AI Deployment", "agentic", "The engine. AI agents and bots run daily operations and answer the demand, with you holding the controls.", AGENTIC_CAPS],
            ["02", "Full-Service Digital Growth", "growth", "The reach. Agent-ready web, SEO, AEO, GEO, email and performance marketing put you in front of both audiences.", GROWTH_CAPS],
            ["03", "Design for Anything & Everything", "design", "The signal. Logos, branding, social and ad creatives give growth and agents one look and voice.", DESIGN_CAPS]].map(([n, t, k, d, caps]) => (
            <article className="card clickable" key={k} onClick={() => go(k)}>
              <span className="ghost" aria-hidden="true">{n}</span>
              <span className="num">{n}.</span>
              <h3 style={{ fontSize: 25 }}>{t}</h3>
              <p>{d}</p>
              <span style={{ display: "block", marginTop: 16 }}>{caps.map((c) => <span className="tag plain" key={c.id}>{c.short}</span>)}</span>
              <button className="link" style={{ marginTop: 12 }}>Explore {t} →</button>
            </article>
          ))}
        </div>
        <h3 style={{ margin: "40px 0 16px" }}>How the loop turns</h3>
        <LoopCards go={go} />
      </Section>

      <Section label="Coverage" title="The same shift, felt three ways">
        <div className="g3">
          {Object.entries(MODELS).map(([k, m]) => (
            <div className="card" key={k}>
              <span className="tag">{k}</span>
              <h3>{m.line}</h3>
              <p><strong>Agents:</strong> {m.ai}</p>
              <p style={{ marginTop: 8 }}><strong>Growth:</strong> {m.growth}</p>
              <p style={{ marginTop: 8 }}><strong>Design:</strong> {m.design}</p>
              <p className="mono" style={{ marginTop: 18, color: "var(--mint)" }}>Measured by: {m.kpi}</p>
            </div>
          ))}
        </div>
        <p style={{ marginTop: 20 }}><button className="link" onClick={() => go("industries")}>See industry playbooks →</button></p>
      </Section>

      <Section label="Delivery" title="One system, built in 4 stages">
        <div className="g4">
          {ENGAGEMENT.map((s, i) => (
            <article className="card" key={s.t}><div className="num">0{i + 1}</div><h3>{s.t}</h3><p>{s.d}</p></article>
          ))}
        </div>
        <p style={{ marginTop: 20 }}><button className="link" onClick={() => go("process")}>View the full process →</button></p>
      </Section>
      <CtaBand go={go} to="solutions" action="Explore Solutions" title="Operations, growth or design: where does your loop start?" text="See the three solutions side by side and how each one feeds the next." />
    </>
  );
}

function Solutions({ go }) {
  const names = ["Agentic AI Deployment", "Full-Service Digital Growth", "Design for Anything & Everything"];
  const rows = [
    ["Role in the loop", "The engine: respond and run", "The reach: get found and chosen", "The signal: look and sound like one brand"],
    ["Primary job", "Run daily operations with agents", "Get chosen by agents and humans", "Create everything your brand shows"],
    ["Core work", "Agents, bots, integrations, evals", "Agent-ready web, SEO, AEO, GEO, email, paid", "Logo, branding, social, ad creatives"],
    ["Takes from the loop", "Demand and approved brand voice", "Creative assets and first-touch data", "Test results and buyer questions"],
    ["What you measure", "Hours returned, response time, error rate", "Citations, agent visits, pipeline, CAC", "Creative win rate, engagement, consistency"],
    ["Who stays in control", "Your approvals, limits and pause control", "Your review of content, budget and claims", "Your sign-off on every brand asset"],
  ];
  return (
    <>
      <PageHero go={go} trail={[["Solutions"]]} title="One AI-orchestrated system for the AI era." lede="Agents, growth and design are not three services. They are one operating loop, coordinated with modern AI, so each part makes the next one sharper." />
      <Section label="The loop" title="Design, grow, respond, learn" intro="Design creates the signal. Growth carries it. Agents act on the response. What they learn starts the next round.">
        <LoopCards go={go} />
      </Section>
      <Section label="Side by side" title="Three parts of one system">
        <div className="table-wrap">
          <table>
            <thead><tr><th scope="col">Dimension</th>{names.map((n) => <th scope="col" key={n}>{n}</th>)}</tr></thead>
            <tbody>{rows.map((r) => <tr key={r[0]}><th scope="row">{r[0]}</th>{names.map((n, i) => <td data-label={n} key={n}>{r[i + 1]}</td>)}</tr>)}</tbody>
          </table>
        </div>
      </Section>
      <Section label="Jump to" title="Go straight to a capability">
        <div className="g3 sols">
          {[["01. Agentic AI Deployment", "agentic", AGENTIC_CAPS], ["02. Full-Service Digital Growth", "growth", GROWTH_CAPS], ["03. Design for Anything & Everything", "design", DESIGN_CAPS]].map(([t, k, caps]) => (
            <div className="card" key={k}>
              <h3 style={{ marginTop: 0 }}>{t}</h3>
              {caps.map((c) => <div key={c.id} style={{ borderTop: "1px solid var(--line)", padding: "10px 0" }}><button className="link" style={{ fontWeight: 500 }} onClick={() => go(k, "cap-" + c.id)}>{c.short} →</button></div>)}
              <button className="btn sec sm" style={{ marginTop: 12 }} onClick={() => go(k)}>Open solution page</button>
            </div>
          ))}
        </div>
      </Section>
      <CtaBand go={go} title="Not sure where to start?" text="Waiting replies point to agents. Silence from AI assistants points to growth. An inconsistent brand points to design. All three join one loop." />
    </>
  );
}

function Agentic({ go, focus }) {
  const [v, setV] = useState("B2B");
  return (
    <>
      <PageHero go={go} trail={[["Solutions", "solutions"], ["Agentic AI Deployment"]]} title="Agentic AI Deployment: always on, always yours to control." lede="We put AI agents and bots on your daily operations, starting with the simplest ones, inside the CRM, chat and systems you already use.">
        <div className="ctas"><button className="btn pri" onClick={() => go("contact")}>Book an Agent-Readiness Call</button></div>
      </PageHero>
      <Section id="capabilities" label="Capabilities" title="What we deploy and run"><CapabilityGrid caps={AGENTIC_CAPS} filters={AGENTIC_FILTERS} focus={focus} /></Section>
      <Wwh id="what" word="WHAT" title="What is Agentic AI Deployment?" answer="Agentic AI Deployment is putting AI agents to work: they take a goal, use your tools, act within your limits, 24/7, and hand off to a person when judgement is needed. In the Hublytix loop, they are the engine behind growth and design.">
        <div className="table-wrap">
          <table>
            <thead><tr><th scope="col">Trait</th><th scope="col">Basic chatbot</th><th scope="col">Autonomous agent</th></tr></thead>
            <tbody>
              {[["Trigger", "Waits for a message", "Messages, events, schedules or another agent"], ["Scope", "One reply", "The whole task"], ["Tools", "Usually a knowledge base", "CRM, ERP, chat and APIs"], ["Control", "Fixed script", "Your limits, approvals and pause control"], ["Output", "Text", "A completed action with a log"]].map((r) => <tr key={r[0]}><th scope="row">{r[0]}</th><td data-label="Basic chatbot">{r[1]}</td><td data-label="Autonomous agent">{r[2]}</td></tr>)}
            </tbody>
          </table>
        </div>
      </Wwh>
      <Wwh id="why" word="WHY" title="Why brands are racing to deploy" answer="Buyers and their agents do not wait for office hours. A simple task done by hand is now a delay your competitor can remove. Orchestrated agents also pass what buyers ask back to growth and design.">
        <div className="g3">
          {[["B2B", "A buyer's agent asks on Sunday night. Yours answers, qualifies and books, so Monday starts with a meeting."], ["B2C", "Customers want it done now. Agents close routine requests and pass the delicate ones to people."], ["D2C", "Order queries and catalog errors scale with sales. Agents absorb both without matching headcount."]].map(([k, d]) => <div className="card" key={k}><span className="tag">{k}</span><p>{d}</p></div>)}
        </div>
      </Wwh>
      <Wwh id="how" word="HOW" title="How we deploy, in 4 phases" answer="Workflow Audit & ROI Mapping, then Agent Architecture & Platform Selection, then Guardrails, Integration & Staging, then Live Rollout, Evals & Optimization. Every agent is wired to the same data and brand voice as the rest of the system.">
        <PhaseList phases={AGENTIC_PHASES} />
      </Wwh>
      <Section id="use-cases" label="Use cases" title="Simple jobs, handed to agents">
        <div style={{ marginBottom: 20 }}><Tabs items={["B2B", "B2C", "D2C"]} value={v} onChange={setV} label="Filter use cases" /></div>
        <div className="g3">{USE_CASES[v].map(([t, d]) => <div className="card" key={t}><span className="tag green">{v}</span><h3>{t}</h3><p>{d}</p></div>)}</div>
      </Section>
      <Section label="One system" title="Agents are the engine of the loop"><LoopCards go={go} active="agentic" /></Section>
      <Section id="faq" label="FAQ" title="Agents and control, answered directly"><Faq items={AGENTIC_FAQ} /></Section>
      <CtaBand go={go} title="Name the task you never want to do by hand again." />
    </>
  );
}

function Growth({ go, focus }) {
  return (
    <>
      <PageHero go={go} trail={[["Solutions", "solutions"], ["Full-Service Digital Growth"]]} title="Full-Service Digital Growth: read by agents, chosen by humans." lede="Web design and development, SEO, AEO, GEO, email and performance marketing, powered by AI and run as one system.">
        <div className="ctas"><button className="btn pri" onClick={() => go("contact")}>Book an Agent-Readiness Call</button></div>
      </PageHero>
      <Section id="capabilities" label="Capabilities" title="Both websites, one growth stack"><CapabilityGrid caps={GROWTH_CAPS} filters={GROWTH_FILTERS} focus={focus} /></Section>
      <Wwh id="what" word="WHAT" title="What is full-service digital growth?" answer="It is AI-powered marketing for two audiences: agents that need clean facts and actions, and humans who need a reason to choose you. It carries the brand that design creates to the agents that respond.">
        <div className="g3">
          {[["Be readable", "Agents can parse what you sell, what it costs and what to do next."], ["Be shortlisted", "Search and AI answers name you when buyers ask."], ["Be chosen", "The human lands, trusts what they see and acts."]].map(([t, d]) => <div className="card" key={t}><h3 style={{ marginTop: 0 }}>{t}</h3><p>{d}</p></div>)}
        </div>
      </Wwh>
      <Wwh id="why" word="WHY" title="Why a human-only website falls short in 2026" answer="More research now happens inside AI assistants. If an agent cannot read you, the human may never hear your name. Growth works best when design and agents move with it.">
        <div className="g2">
          <div className="card"><h3 style={{ marginTop: 0 }}>Human-only web</h3><ul className="ticks"><li>Key facts locked in images and scripts</li><li>Attribution credits only the final click</li><li>Separate vendors for site, search and ads</li></ul></div>
          <div className="card flash"><h3 style={{ marginTop: 0 }}>Agent-ready web</h3><Ticks items={["Facts and actions open to people and agents", "First touch and last touch both tracked", "One plan across site, search, email and paid"]} /></div>
        </div>
      </Wwh>
      <Wwh id="how" word="HOW" title="How we run growth inside the loop" answer="Growth & AI-Visibility Audit, then Web, Schema & Tracking Foundation, then SEO/AEO/GEO + Paid & Email Launch, then Weekly Attribution & Conversion Compounding. One AI-orchestrated plan sends results to design and hands demand to agents.">
        <PhaseList phases={GROWTH_PHASES} />
      </Wwh>
      <Section id="compare" label="Visibility matrix" title="SEO vs. AEO vs. GEO">
        <div className="table-wrap">
          <table>
            <thead><tr><th scope="col">Dimension</th><th scope="col"><span className="tag">SEO</span></th><th scope="col"><span className="tag green">AEO</span></th><th scope="col"><span className="tag plain">GEO</span></th></tr></thead>
            <tbody>
              {[["Goal", "Be in the index agents search", "Be the answer they quote", "Be the brand they recommend"], ["Surfaces", "Google and Bing results", "Featured answers, voice, AI overviews", "ChatGPT, Claude, Perplexity, Grok"], ["Content shape", "Pages matched to search intent", "Question, then a concise answer", "Clear entities, citable facts, original data"], ["Technical signals", "Crawlability, speed, internal links", "Semantic headings, structured data", "Crawler access, consistent entity details"], ["How we measure", "Rankings, clicks, conversions", "Answer and snippet appearances", "Mentions and citations across a prompt set"]].map((r) => <tr key={r[0]}><th scope="row">{r[0]}</th><td data-label="SEO">{r[1]}</td><td data-label="AEO">{r[2]}</td><td data-label="GEO">{r[3]}</td></tr>)}
            </tbody>
          </table>
        </div>
      </Section>
      <Section label="One system" title="Growth is the reach of the loop"><LoopCards go={go} active="growth" /></Section>
      <Section id="faq" label="FAQ" title="The agent-ready web, answered directly"><Faq items={GROWTH_FAQ} /></Section>
      <CtaBand go={go} title="See your website the way an AI agent does." />
    </>
  );
}

function Design({ go, focus }) {
  return (
    <>
      <PageHero go={go} trail={[["Solutions", "solutions"], ["Design for Anything & Everything"]]} title="Design for Anything & Everything, orchestrated by AI." lede="Paid media creatives, social media handling and creatives, logo design and proper startup branding for B2B, B2C and D2C, all from one brand system.">
        <div className="ctas"><button className="btn pri" onClick={() => go("contact")}>Book an Agent-Readiness Call</button></div>
      </PageHero>
      <Section id="capabilities" label="Capabilities" title="Every surface, one brand system"><CapabilityGrid caps={DESIGN_CAPS} filters={DESIGN_FILTERS} focus={focus} /></Section>
      <Wwh id="what" word="WHAT" title="What is Design for Anything & Everything?" answer="It is one design service for your whole brand, produced with AI and directed by designers. It is the signal that growth distributes and agents speak in.">
        <div className="g3">
          {[["One identity", "Logo, colour, type and voice defined once."], ["Many formats", "Posts, ads, pages and decks built from that source."], ["Always learning", "Results and buyer questions shape the next version."]].map(([t, d]) => <div className="card" key={t}><h3 style={{ marginTop: 0 }}>{t}</h3><p>{d}</p></div>)}
        </div>
      </Wwh>
      <Wwh id="why" word="WHY" title="Why design can no longer sit apart" answer="Agents may make the first touch, but a person still decides. Scattered visuals and mixed messages lose that decision. One orchestrated system keeps every touch consistent.">
        <div className="g3">
          {[["B2B", "A buying group meets you in a deck, a feed and a proposal. One system makes them read as one company."], ["B2C", "People judge in seconds. Handled social channels and clear creative keep you recognisable."], ["D2C", "Ads tire quickly. AI-assisted variants keep testing alive without drifting off brand."]].map(([k, d]) => <div className="card" key={k}><span className="tag">{k}</span><p>{d}</p></div>)}
        </div>
      </Wwh>
      <Wwh id="how" word="HOW" title="How we design inside the loop" answer="Brand & Audience Audit, then Identity & System Design, then AI-Orchestrated Creative Production, then Publish, Test & Learn. Growth publishes and tests the work, and agents report what people ask.">
        <PhaseList phases={DESIGN_PHASES} />
      </Wwh>
      <Section label="One system" title="Design is the signal of the loop"><LoopCards go={go} active="design" /></Section>
      <Section id="faq" label="FAQ" title="Design and branding, answered directly"><Faq items={DESIGN_FAQ} /></Section>
      <CtaBand go={go} title="Give every touchpoint the same signal." />
    </>
  );
}

function Industries({ go }) {
  const [seg, setSeg] = useState("B2B");
  const [only, setOnly] = useState(false);
  const m = MODELS[seg];
  return (
    <>
      <PageHero go={go} trail={[["Industries"]]} title="Every sector gets a new first visitor: the agent." lede="Pick how you sell. See how agents, growth and design work as one AI-orchestrated system for your model." />
      <Section label="Segment" title="B2B, B2C or D2C">
        <Tabs items={["B2B", "B2C", "D2C"]} value={seg} onChange={setSeg} label="Business model" />
        <div className="card" style={{ marginTop: 18 }}>
          <h3 style={{ marginTop: 0 }}>{seg}: {m.line}</h3>
          <div className="g4" style={{ marginTop: 14 }}>
            <div><div className="mono">Deploy</div><p>{m.ai}</p></div>
            <div><div className="mono">Get chosen</div><p>{m.growth}</p></div>
            <div><div className="mono">Design</div><p>{m.design}</p></div>
            <div><div className="mono">Success measure</div><p>{m.kpi}</p></div>
          </div>
        </div>
      </Section>
      <Section label="Verticals" title="Six sectors, three moves in one loop" intro={"Verticals that match " + seg + " are outlined in blue."}>
        <label className="check">
          <input type="checkbox" checked={only} onChange={(e) => setOnly(e.target.checked)} /> Show only {seg} verticals
        </label>
        <div className="g2">
          {VERTICALS.filter((v) => !only || v.m.includes(seg)).map((v) => (
            <article className={"card" + (v.m.includes(seg) ? " flash" : "")} key={v.n}>
              {v.m.map((x) => <span className="tag" key={x}>{x}</span>)}
              <h3>{v.n}</h3>
              <div className="g2" style={{ marginTop: 12 }}>
                <div><div className="mono">Agentic AI playbook</div><Ticks items={v.ai} /></div>
                <div><div className="mono">Digital Growth playbook</div><Ticks items={v.g} /></div>
              </div>
              <div style={{ marginTop: 16 }}><div className="mono">Design playbook</div><Ticks items={v.d} /></div>
            </article>
          ))}
        </div>
      </Section>
      <CtaBand go={go} title="What would an agent learn about you today?" />
    </>
  );
}

function Process({ go }) {
  return (
    <>
      <PageHero go={go} trail={[["Process"]]} title="From manual to autonomous, without losing control." lede="Agents, growth and design move through the same four AI-orchestrated stages, with clear deliverables and a gate before every launch." />
      <Section label="Timeline" title="Each stage earns the next">
        <div className="timeline">
          {ENGAGEMENT.map((s, i) => (
            <div className="stop" key={s.t} style={{ paddingTop: 20, marginBottom: 36 }}>
              <div>
                <div className="num">Stage 0{i + 1}</div>
                <h3 style={{ fontSize: 26, marginTop: 6 }}>{s.t}</h3>
                <p style={{ margin: "8px 0 16px" }}>{s.d}</p>
                <div className="g2">
                  <div className="card"><div className="mono">Deliverables</div><Ticks items={s.out} /></div>
                  <div className="card"><div className="mono">Governance standard</div><p style={{ marginTop: 14 }}>{s.gov}</p></div>
                </div>
              </div>
            </div>
          ))}
        </div>
      </Section>
      <CtaBand go={go} title="Stage one is finding the work nobody should be doing." />
    </>
  );
}

function CaseStudies({ go }) {
  const [f, setF] = useState("All");
  return (
    <>
      <PageHero go={go} trail={[["Resources", "resources"], ["Case Studies"]]} title="Blueprints for an agent-first market." lede="Three representative engagements showing how one orchestrated AI system would be structured and measured across B2B, B2C and D2C." />
      <Section label="Portfolio" title="Problem, approach, proof to collect">
        <div style={{ marginBottom: 20 }}><Tabs items={["All", "B2B", "B2C", "D2C"]} value={f} onChange={setF} label="Filter case studies" /></div>
        {CASES.filter((c) => f === "All" || c.m === f).map((c) => (
          <article className="card" key={c.t} style={{ marginBottom: 16 }}>
            <span className="tag">{c.m}</span><span className="tag green">{c.sol}</span><span className="tag plain">Engagement blueprint</span>
            <h3 style={{ fontSize: 26 }}>{c.t}</h3>
            <div className="g3" style={{ marginTop: 16 }}>
              <div><div className="mono">Challenge</div><p style={{ marginTop: 10 }}>{c.c}</p></div>
              <div><div className="mono">Approach</div><Ticks items={c.a} /></div>
              <div><div className="mono">What we measure</div><Ticks items={c.k} /></div>
            </div>
          </article>
        ))}
      </Section>
      <CtaBand go={go} title="Which blueprint looks like your week?" />
    </>
  );
}

function About({ go }) {
  return (
    <>
      <PageHero go={go} trail={[["About"]]} title="Built for the AI era. Built for two audiences." lede="Hublytix exists to orchestrate agents, growth and design into one AI-powered system that serves humans and AI agents at once." />
      <Section label="Principles" title="Our rules for an autonomous era">
        <div className="g2">
          {[["One system", "Agents, growth and design share a plan, a brand and a data trail."], ["Autonomy is earned", "Agents get wider permissions only after evals and monitoring support it."], ["You hold the controls", "Your accounts, data, prompts and pause control stay with you."], ["Honest attribution", "We separate what we measured from what we inferred."]].map(([t, d], i) => (
            <div className="card" key={t}><div className="num">0{i + 1}</div><h3>{t}</h3><p>{d}</p></div>
          ))}
        </div>
      </Section>
      <Section label="Leadership ethos" title="Humans stay accountable">
        <div className="g3">
          {[["Say what is early", "Agent-led buying is still young. We plan for it without overstating it."], ["Build with your team", "Your people learn to run and question what we ship."], ["Name an owner", "Every automated workflow has a person who answers for it."]].map(([t, d]) => <div className="card" key={t}><h3 style={{ marginTop: 0 }}>{t}</h3><p>{d}</p></div>)}
        </div>
        <p style={{ marginTop: 20 }}><button className="link" onClick={() => go("resources")}>Read our playbooks →</button></p>
      </Section>
      <CtaBand go={go} title="Get ready before the agent is your biggest visitor." />
    </>
  );
}

function Resources({ go }) {
  const [t, setT] = useState("All");
  const [open, setOpen] = useState(null);
  return (
    <>
      <PageHero go={go} trail={[["Resources"]]} title="Field notes for the agent-first web." lede="Guides, playbooks and benchmarks on running agents, growth and design as one AI system. Open an outline to see what each covers." />
      <Section label="Library" title="Pick your problem">
        <div style={{ marginBottom: 20 }}><Tabs items={["All", "Agentic AI", "AEO/GEO", "Performance Marketing", "Design & Brand"]} value={t} onChange={setT} label="Filter resources" /></div>
        <div className="g3">
          {RESOURCES.filter((r) => t === "All" || r.topic === t).map((r) => (
            <article className="card" key={r.t}>
              <span className="tag">{r.topic}</span><span className="tag plain">{r.type}</span>
              <h3>{r.t}</h3>
              {open === r.t && <Ticks items={r.o} />}
              <button className="link" style={{ marginTop: 14 }} aria-expanded={open === r.t} onClick={() => setOpen(open === r.t ? null : r.t)}>{open === r.t ? "Hide outline" : "View outline"}</button>
            </article>
          ))}
        </div>
      </Section>
      <CtaBand go={go} title="Rather have it done than read about it?" />
    </>
  );
}

const EMPTY = { solution: "All three, orchestrated", model: "B2B", name: "", email: "", company: "", goals: "" };
function Contact({ go }) {
  const [d, setD] = useState(EMPTY);
  const [errors, setErrors] = useState({});
  const [done, setDone] = useState(false);
  const set = (k, v) => setD((x) => ({ ...x, [k]: v }));
  const submit = (e) => {
    e.preventDefault();
    const er = {};
    if (!d.name.trim()) er.name = "Add your name.";
    if (!/^\S+@\S+\.\S+$/.test(d.email.trim())) er.email = "Enter a valid email address.";
    if (!d.goals.trim()) er.goals = "Name at least one task or goal.";
    setErrors(er);
    if (!Object.keys(er).length) {
      const body = ["Solution: " + d.solution, "Business model: " + d.model, "Name: " + d.name.trim(), "Email: " + d.email.trim(), "Company: " + (d.company.trim() || "Not given"), "", "What should agents, growth or design do first?", d.goals.trim()].join("\n");
      setDone(true); window.scrollTo(0, 0);
      window.location.href = "mailto:hello@hublytix.ai?subject=" + encodeURIComponent("Agent-readiness call request") + "&body=" + encodeURIComponent(body);
    }
  };
  const radios = (key, label, opts) => (
    <div className="field">
      <div className="f" style={{ fontWeight: 700, color: "var(--ink)", marginBottom: 8, fontSize: 14.5 }}>{label}</div>
      <div className="options" role="radiogroup" aria-label={label}>
        {opts.map((o) => <button type="button" role="radio" aria-checked={d[key] === o} className="option" key={o} onClick={() => set(key, o)}>{o}</button>)}
      </div>
    </div>
  );
  const input = (key, label, type = "text") => (
    <div className="field">
      <label className="f" htmlFor={"f-" + key}>{label}</label>
      <input id={"f-" + key} className="input" type={type} value={d[key]} aria-invalid={!!errors[key]} onChange={(e) => set(key, e.target.value)} />
      {errors[key] && <p className="err" role="alert">{errors[key]}</p>}
    </div>
  );
  return (
    <>
      <PageHero go={go} trail={[["About Us", "about"], ["Contact"]]} title="Book an Agent-Readiness Call." lede="Tell us what to automate, where buyers should find you and how your brand should look. Submitting opens an email to hello@hublytix.ai with these details filled in." />
      <div className="wrap contact-grid">
        {done ? (
          <div className="card flash" role="status">
            <span className="tag green">Email ready</span>
            <h2 style={{ margin: "12px 0" }}>Thanks, {d.name.trim()}. One last step: send the email.</h2>
            <p>We opened a pre-filled email to <a href="mailto:hello@hublytix.ai">hello@hublytix.ai</a>. Press send in your email app to submit the request. Nothing is booked until we reply. If no email app opened, write to us at that address with the details below.</p>
            <div style={{ marginTop: 18 }}>
              {[["Solution", d.solution], ["Business model", d.model], ["Email", d.email], ["Company", d.company || "Not given"], ["Goals", d.goals]].map(([k, v]) => <div className="kv" key={k}><strong>{k}</strong><span style={{ overflowWrap: "anywhere" }}>{v}</span></div>)}
            </div>
            <button className="btn sec" style={{ marginTop: 16 }} onClick={() => { setD(EMPTY); setDone(false); }}>Edit the request</button>
          </div>
        ) : (
          <form className="card" onSubmit={submit} noValidate>
            <h2 style={{ fontSize: 24, marginBottom: 22 }}>Your starting point</h2>
            {radios("solution", "Solution", ["Agentic AI Deployment", "Full-Service Digital Growth", "Design for Anything & Everything", "All three, orchestrated"])}
            {radios("model", "Business model", ["B2B", "B2C", "D2C"])}
            {input("name", "Your name")}
            {input("email", "Work email", "email")}
            {input("company", "Company (optional)")}
            <div className="field">
              <label className="f" htmlFor="f-goals">What should agents, growth or design do first?</label>
              <textarea id="f-goals" className="input" rows="4" value={d.goals} aria-invalid={!!errors.goals} onChange={(e) => set("goals", e.target.value)} placeholder="Example: answer enquiries 24/7, or get named by AI assistants" />
              {errors.goals && <p className="err" role="alert">{errors.goals}</p>}
            </div>
            <button className="btn pri" type="submit">Request readiness call</button>
          </form>
        )}
        <aside className="card">
          <h2 style={{ fontSize: 22 }}>What the call covers</h2>
          <Ticks items={["The first task an agent should own", "What AI agents can and cannot read on your site", "How your brand shows up today", "The controls and approvals you need", "Whether Hublytix is a sensible fit"]} />
        </aside>
      </div>
    </>
  );
}

/* ---------- Pricing: calculator, price list and the two conversion actions ---------- */
const PRICING_FAQ = [
  ["What is the \u20B9249 strategy call?", "A paid one-on-one call and the only entry offer. You pay through Razorpay, land on a confirmation page and then pick your slot on our scheduling page. Calls are advisory and are not a guarantee of results. Rescheduling and cancellation are covered in the Refund and Cancellation Policy."],
  ["Why is Hublytix priced below a typical agency?", "We use AI for repeatable production work and keep people on direction, review and control. The agency figure in the calculator is an indicative estimate: our total multiplied by 2.5. It is our own illustrative assumption, not a market benchmark and not a quote from any agency."],
  ["Who controls the AI?", "Hublytix does. We design, deploy, monitor and manage your AI orchestration. You can choose to run AI tools yourself instead, but self-managed setups are outside our support and are at your own risk."],
  ["Are AI subscriptions and usage fees included?", "No. Third party AI subscriptions and usage fees, for example OpenAI, Claude, Gemini or the WhatsApp Business API, are billed by the provider directly, at actual cost."],
  ["Is GST charged?", "No GST is charged on the prices shown on this page."],
  ["How does the startup discount work?", "If you are a startup or a one person company, monthly services are 15% off for the first 3 months. One time projects are not discounted. Tick the option in the calculator and it is applied to your quote."],
  ["Why does a Website start at 3 pages?", "A one or two page site is a Landing page, so choose that and pay \u20B97,999. Websites start at 3 pages. Five pages are included in \u20B914,999, and each extra page is \u20B91,500."],
  ["Is the calculator a final quote?", "No. It gives an indicative total. Scope and the final amount are confirmed with you before work starts."],
];

const ga = (name, params) => { try { if (typeof window !== "undefined" && typeof window.gtag === "function") window.gtag("event", name, { ...params, transport_type: "beacon" }); } catch (e) {} };
/* The \u20B9249 click: /consent.js already listens for clicks on the Razorpay lCbVSYV link and sends the Meta
   InitiateCheckout (value 249, INR) through the consent-gated pixel, so only the GA4 event is sent here. */
const onCallClick = (where) => ga("begin_checkout", { currency: "INR", value: PRICES.call, items: [{ item_id: "strategy-call-249", item_name: "AI strategy call", price: PRICES.call, quantity: 1 }], event_label: where });

const CallLink = ({ where, className = "btn pri", children }) => <a className={className} href={CALL_URL} onClick={() => onCallClick(where)}>{children || "Book the " + fmt(PRICES.call) + " strategy call"}</a>;

function Service({ id, checked, onChange, title, desc, price, tbc, children }) {
  return (
    <div className={"svc" + (checked ? " on" : "")}>
      <label className="svc-head" htmlFor={id}>
        <input id={id} type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} />
        <span className="svc-main"><strong>{title}</strong><small>{desc}</small></span>
        <span className={"svc-price" + (tbc ? " tbc" : "")}>{price}</span>
      </label>
      {checked && children && <div className="svc-body">{children}</div>}
    </div>
  );
}

const Slider = ({ id, label, min, max, value, onChange, hint }) => (
  <div className="rng">
    <div className="rng-top"><label htmlFor={id}>{label}</label><b aria-live="polite">{value}</b></div>
    <input id={id} type="range" min={min} max={max} value={value} onChange={(e) => onChange(Number(e.target.value))} />
    <div className="rng-ends"><span>{min}</span><span>{max}</span></div>
    {hint && <p className="hint">{hint}</p>}
  </div>
);

const Checks = ({ name, items, value, onToggle }) => (
  <div className="opts" role="group" aria-label={name}>
    {items.map(([id, label]) => <label className="opt" key={id}><input type="checkbox" checked={value.includes(id)} onChange={() => onToggle(id)} />{label}</label>)}
  </div>
);

function Pricing({ go }) {
  const [sel, setSel] = useState(EMPTY_SEL);
  const [form, setForm] = useState(false);
  const [lead, setLead] = useState({ name: "", email: "", note: "" });
  const [errors, setErrors] = useState({});
  const [sent, setSent] = useState(false);
  const [copied, setCopied] = useState(false);
  const [bar, setBar] = useState(false);
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  const set = (k, v) => setSel((s) => ({ ...s, [k]: v }));
  const toggle = (k, id) => setSel((s) => ({ ...s, [k]: s[k].includes(id) ? s[k].filter((x) => x !== id) : [...s[k], id] }));
  const q = quote(sel);

  /* mobile: show a slim total bar while the calculator is on screen and the full quote is not */
  useEffect(() => {
    if (typeof IntersectionObserver === "undefined") return;
    const state = { calc: false, quote: false };
    const upd = () => setBar(state.calc && !state.quote);
    const io = new IntersectionObserver((es) => { es.forEach((e) => { state[e.target.id === "calculator-body" ? "calc" : "quote"] = e.isIntersecting; }); upd(); });
    ["calculator-body", "quote"].forEach((id) => { const el = document.getElementById(id); if (el) io.observe(el); });
    return () => io.disconnect();
  }, []);

  const submit = (e) => {
    e.preventDefault();
    const er = {};
    if (!lead.name.trim()) er.name = "Add your name.";
    if (!/^\S+@\S+\.\S+$/.test(lead.email.trim())) er.email = "Enter a valid email address.";
    setErrors(er);
    if (Object.keys(er).length) return;
    setSent(true);
    /* Lead: the pixel is consent gated by fbq itself (revoked until /consent.js grants it) and GA4 follows Consent Mode */
    try { if (typeof window.fbq === "function") window.fbq("track", "Lead", { content_name: "Pricing quote request", content_category: "pricing" }); } catch (x) {}
    ga("generate_lead", { currency: "INR", event_label: "pricing_quote" });
    const body = ["Name: " + lead.name.trim(), "Email: " + lead.email.trim(), lead.note.trim() ? "Note: " + lead.note.trim() : "", "", quoteText(sel)].filter((x, i) => x || i === 3).join("\n");
    window.location.href = "mailto:hello@hublytix.ai?subject=" + encodeURIComponent("Quote request from hublytix.ai/pricing") + "&body=" + encodeURIComponent(body);
  };
  const copy = () => {
    const t = quoteText(sel);
    const done = () => { setCopied(true); setTimeout(() => setCopied(false), 2200); };
    try { navigator.clipboard.writeText(t).then(done, done); } catch (x) { done(); }
  };

  const money = (l) => l.tbc ? "To be confirmed" : fmt(l.amount);
  const ROWS = [
    ["Landing page", fmt(PRICES.landing), "One focused page to launch an offer or collect leads."],
    ["Website", "From " + fmt(websitePrice(PRICES.siteMinPages)), PRICES.siteIncluded + " pages for " + fmt(PRICES.siteBase) + ", " + fmt(PRICES.siteExtraPage) + " for each extra page up to " + PRICES.siteMaxPages + ". Starts at " + PRICES.siteMinPages + " pages: for 1 or 2 pages choose a Landing page."],
    ["Brand starter kit", fmt(PRICES.brand), "Logo, colours and social templates."],
    ["Design", fmt(PRICES.designPage) + " per page", PRICES.designMin + " to " + PRICES.designMax + " pages. Brochures, decks, books and more."],
    ["Custom AI agent", fmt(PRICES.agentBase), "1 platform and 1 use case. " + fmt(PRICES.agentExtraPlatform) + " per extra platform, " + fmt(PRICES.agentVoice) + " for voice, " + fmt(PRICES.agentExtraUseCase) + " per extra use case."],
    ["Hosting", typeof HOSTING.priceInr === "number" ? fmt(HOSTING.priceInr) + " per " + HOSTING.unit : "To be confirmed", "Managed hosting for your landing page or website."],
    ["Social media management", fmt(PRICES.social) + " per month", "Planned and published for you."],
    ["Ads management", fmt(PRICES.adsChannel) + " per channel per month", "Priced per ad channel."],
    ["AI agent management", fmt(PRICES.agentMgmt) + " per month", "We keep your AI agents running."],
    ["Startup or one person company", PRICES.startupPct + "% off monthly", "For the first " + PRICES.startupMonths + " months of monthly services."],
  ];

  return (
    <>
      <PageHero go={go} trail={[["Pricing"]]} title="Agency quality. AI speed. A fraction of the cost." lede="Traditional agencies bill for hours, headcount and overheads. We use AI to move faster and pass the savings to you. And we stay in control of your AI: Hublytix designs, deploys, monitors and manages your entire AI orchestration, with over a decade of industry knowledge and expertise.">
        <div style={{ marginTop: 22 }}>
          <span className="tag lime">Every service is AI-powered</span><span className="tag lime">We control and care for your AI, end to end</span><span className="tag lime">Prices in INR, no GST charged</span>
        </div>
        <div className="ctas">
          <CallLink where="hero" />
          <a className="btn sec" href="#calculator" onClick={(e) => { e.preventDefault(); const el = document.getElementById("calculator"); if (el) window.scrollTo({ top: el.getBoundingClientRect().top + window.scrollY - 100, behavior: "smooth" }); }}>Build your quote</a>
        </div>
        <p className="hint" style={{ marginTop: 16, maxWidth: 620 }}>Prefer to manage the AI yourself? You can. Self-managed setups are outside our support and are at your own risk.</p>
      </PageHero>

      <Section id="start" label="Start here" title={"One way in: the " + fmt(PRICES.call) + " strategy call."} intro="Every project starts with one paid call. It is the only entry offer.">
        <div className="card" style={{ maxWidth: 820 }}>
          <div className="svc-price" style={{ textAlign: "left", fontSize: 34 }}>{fmt(PRICES.call)}</div>
          <p style={{ marginTop: 8 }}>Tell us what you run and what you want to grow. We work out what to build first and what it should cost.</p>
          <Ticks items={["Pay securely through Razorpay", "Pick your slot on our scheduling page right after payment", "Advisory call, not a guarantee of results"]} />
          <div className="ctas"><CallLink where="start" /></div>
        </div>
      </Section>

      <Section id="calculator" label="Calculator" title="Build your quote in seconds." intro="Tick what you need and watch the total update. It is an indicative total, not a final quote.">
        <div className="calc" id="calculator-body">
          <div>
            <div className="card step">
              <h3>Step 1. One time projects</h3>
              <Service id="p-landing" checked={sel.landing} onChange={(v) => set("landing", v)} title="Landing page" desc="One focused page to launch an offer or collect leads." price={fmt(PRICES.landing)} />
              <Service id="p-site" checked={sel.website} onChange={(v) => set("website", v)} title="Website" desc={"Starts at " + PRICES.siteMinPages + " pages. For 1 or 2 pages choose a Landing page."} price={"From " + fmt(websitePrice(PRICES.siteMinPages))}>
                <Slider id="s-pages" label="Pages" min={PRICES.siteMinPages} max={PRICES.siteMaxPages} value={sel.pages} onChange={(v) => set("pages", v)} hint={PRICES.siteIncluded + " pages are " + fmt(PRICES.siteBase) + ". Each extra page is " + fmt(PRICES.siteExtraPage) + ", each page fewer is " + fmt(PRICES.siteFewerPage) + " less. This website: " + fmt(websitePrice(sel.pages)) + "."} />
              </Service>
              <Service id="p-brand" checked={sel.brand} onChange={(v) => set("brand", v)} title="Brand starter kit" desc="Logo, colours and social templates." price={fmt(PRICES.brand)} />
              <Service id="p-design" checked={sel.design} onChange={(v) => set("design", v)} title="Design" desc="Brochures, decks, books and more, priced per page." price={fmt(PRICES.designPage) + " per page"}>
                <Slider id="s-design" label="Pages" min={PRICES.designMin} max={PRICES.designMax} value={sel.designPages} onChange={(v) => set("designPages", v)} hint={sel.designPages + " x " + fmt(PRICES.designPage) + " = " + fmt(sel.designPages * PRICES.designPage)} />
              </Service>
              <Service id="p-agent" checked={sel.agent} onChange={(v) => set("agent", v)} title="Custom AI agent" desc="A WhatsApp, support or sales assistant. Includes 1 platform and 1 use case." price={fmt(PRICES.agentBase)}>
                <div className="mono" style={{ margin: "4px 0 8px" }}>Platforms</div>
                <Checks name="Platforms" items={PLATFORMS} value={sel.platforms} onToggle={(id) => toggle("platforms", id)} />
                <p className="hint">Each extra platform adds {fmt(PRICES.agentExtraPlatform)}.</p>
                <label className="opt" style={{ marginTop: 10 }}><input type="checkbox" checked={sel.voice} onChange={(e) => set("voice", e.target.checked)} />Voice or phone agent (+{fmt(PRICES.agentVoice)})</label>
                <div className="mono" style={{ margin: "16px 0 8px" }}>Use cases</div>
                <Checks name="Use cases" items={AGENT_USE_CASES} value={sel.useCases} onToggle={(id) => toggle("useCases", id)} />
                <p className="hint">Each extra use case adds {fmt(PRICES.agentExtraUseCase)}. If you choose none, we confirm 1 platform and 1 use case with you.</p>
              </Service>
              {/* PLACEHOLDER: the hosting price is not set. See HOSTING in pricing.js. */}
              <Service id="p-host" checked={sel.hosting} onChange={(v) => set("hosting", v)} title="Hosting" desc="Managed hosting for your landing page or website." price={typeof HOSTING.priceInr === "number" ? fmt(HOSTING.priceInr) + " per " + HOSTING.unit : "Price to be confirmed"} tbc={typeof HOSTING.priceInr !== "number"} />
            </div>

            <div className="card step">
              <h3>Step 2. Monthly services</h3>
              <Service id="m-social" checked={sel.social} onChange={(v) => set("social", v)} title="Social media management" desc="Planned and published for you." price={fmt(PRICES.social) + " per month"} />
              <Service id="m-ads" checked={sel.ads} onChange={(v) => set("ads", v)} title="Ads management" desc="Priced per ad channel." price={fmt(PRICES.adsChannel) + " per channel"}>
                <Slider id="s-ads" label="Channels" min={1} max={PRICES.adsMaxChannels} value={sel.channels} onChange={(v) => set("channels", v)} hint={"For example Meta, Google or LinkedIn. " + sel.channels + " x " + fmt(PRICES.adsChannel) + " = " + fmt(sel.channels * PRICES.adsChannel) + " per month."} />
              </Service>
              <Service id="m-agent" checked={sel.agentMgmt} onChange={(v) => set("agentMgmt", v)} title="AI agent management" desc="We keep your AI agents running." price={fmt(PRICES.agentMgmt) + " per month"} />
            </div>

            <div className="card step">
              <h3>Step 3. Options</h3>
              <label className="opt" style={{ alignItems: "flex-start", padding: "14px 16px" }}>
                <input id="o-startup" type="checkbox" checked={sel.startup} onChange={(e) => set("startup", e.target.checked)} />
                <span><strong>I am a startup or one person company</strong><small style={{ display: "block", color: "var(--muted)", fontSize: 13.5 }}>{PRICES.startupPct}% off monthly services for the first {PRICES.startupMonths} months.</small></span>
              </label>
            </div>
          </div>

          <aside className="card quote" id="quote" aria-live="polite">
            <div className="mono eyebrow">Your quote</div>
            {q.empty ? <p style={{ marginTop: 14 }}>Tick a service to see your total.</p> : (
              <>
                <div className="qlines">
                  {q.once.map((l) => <div className="ql" key={l.label}><span>{l.label}{l.detail ? <small>{l.detail}</small> : null}</span><b className={l.tbc ? "tbc" : ""}>{money(l)}</b></div>)}
                  {q.month.map((l) => <div className="ql" key={l.label}><span>{l.label}{l.detail ? <small>{l.detail}</small> : null}</span><b>{fmt(l.amount)}<em> per month</em></b></div>)}
                </div>
                <div className="qtot"><span className="mono">One time total</span><b>{fmt(q.onceTotal)}</b></div>
                <div className="qtot"><span className="mono">Monthly total</span><b>{fmt(q.monthTotal)}<em> per month</em></b></div>
                {q.discounted && <div className="qdisc"><strong>Startup discount: {PRICES.startupPct}% off</strong><span>{fmt(q.monthDisc)} per month for the first {PRICES.startupMonths} months, then {fmt(q.monthTotal)} per month.</span></div>}
                {q.hostingTbc && <p className="hint">Hosting is not in the total. Its price is to be confirmed.</p>}
                <div className="qsave">
                  <div className="qrow"><span>Hublytix, one time plus first month</span><b>{fmt(q.total)}</b></div>
                  <div className="meter" aria-hidden="true"><i style={{ width: Math.round(100 / PRICES.agencyMultiple) + "%" }} /></div>
                  <div className="qrow muted"><span>Indicative agency estimate</span><b>{fmt(q.agency)}</b></div>
                  <div className="meter alt" aria-hidden="true"><i /></div>
                  <p className="hint">Estimated saving {fmt(q.saving)} ({q.savingPct}%). The agency figure is our own illustrative estimate, our total multiplied by {PRICES.agencyMultiple}. Real agency pricing varies. It is not a benchmark or a quote.</p>
                </div>
              </>
            )}
            <p className="hint">Excludes third party AI subscriptions and usage fees (for example OpenAI, Claude, Gemini or the WhatsApp Business API), which the provider bills directly at actual cost. No GST charged.</p>
            <div className="qbtns">
              <CallLink where="quote" />
              <button type="button" className="btn sec" disabled={q.empty} aria-expanded={form} onClick={() => { setForm(!form); setSent(false); }}>Get this quote</button>
              <button type="button" className="btn sec" disabled={q.empty} onClick={copy}>{copied ? "Copied" : "Copy my quote"}</button>
            </div>
            {form && !q.empty && (sent ? (
              <div className="note" style={{ marginTop: 16 }} role="status">Your email app should open with the quote filled in. If nothing opens, write to <a href="mailto:hello@hublytix.ai">hello@hublytix.ai</a> and paste your copied quote.</div>
            ) : (
              <form onSubmit={submit} noValidate style={{ marginTop: 16 }}>
                <p className="hint" style={{ marginTop: 0 }}>Submitting opens an email to hello@hublytix.ai with your selection filled in.</p>
                <div className="field"><label className="f" htmlFor="q-name">Your name</label><input id="q-name" className="input" autoComplete="name" value={lead.name} aria-invalid={!!errors.name} onChange={(e) => setLead({ ...lead, name: e.target.value })} />{errors.name && <p className="err" role="alert">{errors.name}</p>}</div>
                <div className="field"><label className="f" htmlFor="q-email">Email</label><input id="q-email" className="input" type="email" autoComplete="email" value={lead.email} aria-invalid={!!errors.email} onChange={(e) => setLead({ ...lead, email: e.target.value })} />{errors.email && <p className="err" role="alert">{errors.email}</p>}</div>
                <div className="field"><label className="f" htmlFor="q-note">Anything we should know (optional)</label><textarea id="q-note" className="input" rows={3} value={lead.note} onChange={(e) => setLead({ ...lead, note: e.target.value })} /></div>
                <button className="btn pri" type="submit">Send quote request</button>
              </form>
            ))}
          </aside>
        </div>
      </Section>

      {/* portalled to body: .page keeps a transform while it animates, which would trap a fixed bar inside the page */}
      {mounted && createPortal(
        <div className={"calc-bar" + (bar ? " show" : "")} aria-hidden={!bar}>
        <div><span className="mono">Your total</span><b>{q.empty ? "Tick a service" : fmt(q.total)}</b></div>
        <a className="btn pri sm" href="#quote" tabIndex={bar ? 0 : -1} onClick={(e) => { e.preventDefault(); const el = document.getElementById("quote"); if (el) window.scrollTo({ top: el.getBoundingClientRect().top + window.scrollY - 96, behavior: "smooth" }); }}>View quote</a>
      </div>
      , document.body)}

      <Section id="price-list" label="Price list" title="Every price in one place." intro="The same prices the calculator uses. All amounts are in INR and exclude third party AI subscriptions and usage fees.">
        <div className="table-wrap">
          <table>
            <thead><tr><th>Service</th><th>Price</th><th>What it covers</th></tr></thead>
            <tbody>
              {ROWS.map(([a, b, c]) => <tr key={a}><th scope="row">{a}</th><td data-label="Price"><strong>{b}</strong></td><td data-label="What it covers">{c}</td></tr>)}
            </tbody>
          </table>
        </div>
      </Section>

      <Section id="control" label="Your AI, under control" title="We run your AI so you do not have to." intro="Every service on this page is AI-powered. Hublytix stays in control of it.">
        <div className="g3">
          <div className="card"><span className="num">01</span><h3>Design and deploy</h3><p>We design your AI orchestration and put it live across the platforms you use.</p></div>
          <div className="card"><span className="num">02</span><h3>Monitor</h3><p>We watch what your AI does and step in when it needs a person.</p></div>
          <div className="card"><span className="num">03</span><h3>Manage</h3><p>We keep the whole setup running, backed by over a decade of industry knowledge and expertise.</p></div>
        </div>
        <p className="note" style={{ marginTop: 20 }}>Prefer to manage the AI yourself? You can. Self-managed AI is outside our support and is at your own risk.</p>
      </Section>

      <Section id="faq" label="FAQ" title="Pricing questions, answered."><Faq items={PRICING_FAQ} /></Section>

      <div className="wrap">
        <div className="cta-band">
          <div><h2>Start with one call.</h2><p>The {fmt(PRICES.call)} strategy call is where every Hublytix project begins. Pay, then pick your slot.</p></div>
          <CallLink where="band" className="btn" />
        </div>
      </div>
    </>
  );
}

const Rich = ({ text, go }) => {
  const parts = text.split(/(\[\[[^\]]+\]\]|hello@hublytix\.ai)/g);
  return parts.map((x, i) => {
    const m = x.match(/^\[\[([^|]+)\|([^\]]+)\]\]$/);
    if (m) { const k = Object.keys(PAGES).find((q) => PAGES[q].slug === m[1]); return <a key={i} href={m[1]} onClick={(e) => { if (k) { e.preventDefault(); go(k); } }}>{m[2]}</a>; }
    if (x === "hello@hublytix.ai") return <a key={i} href="mailto:hello@hublytix.ai">{x}</a>;
    return x;
  });
};

function Legal({ go, k }) {
  const d = LEGAL[k];
  return (
    <>
      <PageHero go={go} trail={[["Legal"], [d.kicker]]} title={d.title} lede={d.lede}>
        <p className="mono legal-date">Last updated: {LEGAL_UPDATED}</p>
      </PageHero>
      <section className="sec-block" style={{ paddingTop: 24 }}>
        <div className="wrap">
          <div className="legal">
            <nav className="legal-toc" aria-label="On this page">
              {d.sections.map((x, i) => <a key={i} href={"#s" + (i + 1)}>{x.h}</a>)}
            </nav>
            <div className="legal-body">
              {d.sections.map((x, i) => (
                <section key={i} id={"s" + (i + 1)}>
                  <h2>{x.h}</h2>
                  {x.p.map((b, j) => Array.isArray(b)
                    ? <ul key={j}>{b.map((li, n) => <li key={n}><Rich text={li} go={go} /></li>)}</ul>
                    : <p key={j}><Rich text={b} go={go} /></p>)}
                </section>
              ))}
              <p className="legal-note">Hublytix LLP, LLPIN ACY-8903. Questions about this page: <a href="mailto:hello@hublytix.ai">hello@hublytix.ai</a></p>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
const legalView = (k) => (props) => <Legal {...props} k={k} />;

const VIEWS = { home: Home, solutions: Solutions, agentic: Agentic, growth: Growth, design: Design, industries: Industries, process: Process, pricing: Pricing, "case-studies": CaseStudies, about: About, resources: Resources, contact: Contact, privacy: legalView("privacy"), terms: legalView("terms"), refunds: legalView("refunds"), cookies: legalView("cookies") };

/* ---------- App shell ---------- */
const SLUGS = Object.fromEntries(Object.entries(PAGES).map(([k, p]) => [p.slug, k]));
const fromPath = () => SLUGS[window.location.pathname.replace(/(.)\/+$/, "$1")] || "home";
export const pageTitle = (k) => BLUEPRINT[k].title;
export const pageDesc = (k) => BLUEPRINT[k].sample;
export const pageUrl = (k) => SITE + (PAGES[k].slug === "/" ? "/" : PAGES[k].slug);

function syncHead(key) {
  const set = (sel, attr, val) => { const el = document.querySelector(sel); if (el) el.setAttribute(attr, val); };
  document.title = pageTitle(key);
  set('meta[name="description"]', "content", pageDesc(key));
  set('link[rel="canonical"]', "href", pageUrl(key));
  set('meta[property="og:url"]', "content", pageUrl(key));
  set('meta[property="og:title"]', "content", pageTitle(key));
  set('meta[property="og:description"]', "content", pageDesc(key));
  set('meta[name="twitter:title"]', "content", pageTitle(key));
  set('meta[name="twitter:description"]', "content", pageDesc(key));
  const ld = document.getElementById("ld-json");
  if (ld) ld.textContent = jsonLd(key);
}

export default function App({ route: initialRoute }) {
  const [route, setRoute] = useState(initialRoute || fromPath);
  const [anchor, setAnchor] = useState(null);
  const [menu, setMenu] = useState(false);
  
  const go = (to, target = null) => {
    setMenu(false);
    if (document.activeElement) document.activeElement.blur();
    setRoute(to);
    setAnchor(target ? { id: target } : null);
    try { window.history.pushState(null, "", PAGES[to].slug + (target ? "#" + target : "")); } catch (e) {}
    syncHead(to);
    if (!target) window.scrollTo({ top: 0, behavior: "instant" });
  };
  useEffect(() => {
    const on = () => { const k = fromPath(); setRoute(k); setAnchor(null); syncHead(k); };
    window.addEventListener("popstate", on);
    /* old #hash links such as /#solutions still land on the right page */
    const h = window.location.hash.slice(1);
    if (window.location.pathname === "/" && h && h !== "home" && PAGES[h]) {
      try { window.history.replaceState(null, "", PAGES[h].slug); } catch (e) {}
      setRoute(h); syncHead(h);
    }
    return () => window.removeEventListener("popstate", on);
  }, []);
  const jump = (id) => {
    const el = document.getElementById(id);
    if (el) {
      const bar = document.querySelector(".top");
      window.scrollTo({ top: el.getBoundingClientRect().top + window.scrollY - (bar ? bar.offsetHeight : 80) - 16 });
    }
  };
  useEffect(() => { if (anchor) jump(anchor.id); }, [anchor]);
  useEffect(() => {
    const bar = document.querySelector(".subnav .wrap");
    const on = bar && bar.querySelector(".chip.on");
    if (on) bar.scrollLeft = on.offsetLeft - bar.offsetLeft - 18;
  }, [route]);

  useEffect(() => {
    const move = (e) => {
      const c = e.target.closest && e.target.closest(".card");
      if (!c) return;
      const r = c.getBoundingClientRect();
      c.style.setProperty("--mx", e.clientX - r.left + "px");
      c.style.setProperty("--my", e.clientY - r.top + "px");
    };
    document.addEventListener("pointermove", move);
    return () => document.removeEventListener("pointermove", move);
  }, []);

  const headerRef = useRef(null);
  useEffect(() => {
    if (!menu) return;
    const root = document.documentElement;
    const size = () => {
      if (window.innerWidth > 1120) return setMenu(false);
      root.style.setProperty("--drawer-h", window.innerHeight - headerRef.current.getBoundingClientRect().bottom + "px");
    };
    const key = (e) => e.key === "Escape" && setMenu(false);
    size();
    root.style.overflow = "hidden";
    window.addEventListener("resize", size);
    document.addEventListener("keydown", key);
    return () => {
      root.style.overflow = "";
      window.removeEventListener("resize", size);
      document.removeEventListener("keydown", key);
    };
  }, [menu]);

  const View = VIEWS[route];
  const navBtn = (k, label) => <button className={route === k ? "on" : ""} aria-current={route === k ? "page" : undefined} onClick={() => go(k)}>{label || PAGES[k].name}</button>;
  const solutionArea = ["solutions", "agentic", "growth", "design"].includes(route);
  const anchors = route === "agentic" ? [["capabilities", "Capabilities"], ["what", "What"], ["why", "Why"], ["how", "How"], ["use-cases", "Use cases"], ["faq", "FAQ"]]
    : route === "design" ? [["capabilities", "Capabilities"], ["what", "What"], ["why", "Why"], ["how", "How"], ["faq", "FAQ"]]
    : route === "growth" ? [["capabilities", "Capabilities"], ["what", "What"], ["why", "Why"], ["how", "How"], ["compare", "SEO vs AEO vs GEO"], ["faq", "FAQ"]] : [];

  return (
    <>
      <style>{CSS}</style>
      <div className="sky" aria-hidden="true" />
      <div className="top">
      <header className="header" ref={headerRef}>
        <div className="wrap">
          <a className="logo" href="/" onClick={(e) => { e.preventDefault(); go("home"); }} aria-label="Hublytix home"><Logo /><span className="tagline">Built for the AI Era. <br />Orchestrated.</span></a>
          <button className="burger" aria-expanded={menu} aria-controls="primary-nav" onClick={() => setMenu(!menu)}>
            <span className={"bars" + (menu ? " x" : "")} aria-hidden="true"><i /><i /><i /></span>{menu ? "Close" : "Menu"}
          </button>
          {menu && <div className="scrim" aria-hidden="true" onClick={() => setMenu(false)} />}
          <nav id="primary-nav" className={"nav" + (menu ? " open" : "")} aria-label="Primary">
            <div className="drawer-brand"><Logo /><span className="tagline">Built for the AI Era. <br />Orchestrated.</span></div>
            {navBtn("home")}
            <div className="drop">
              <button className={solutionArea ? "on" : ""} onClick={() => go("solutions")}>AI System ▾</button>
              <div className="menu">
                <button onClick={() => go("solutions")}>System Overview</button>
                <button onClick={() => go("agentic")}>01. Agents · Agentic AI Deployment</button>
                <button onClick={() => go("growth")}>02. Growth · Full-Service Digital Growth</button>
                <button onClick={() => go("design")}>03. Design · Anything & Everything</button>
              </div>
            </div>
            {navBtn("industries")}{navBtn("process")}{navBtn("pricing")}
            <div className="drop">
              <button className={["resources", "case-studies"].includes(route) ? "on" : ""} onClick={() => go("resources")}>Resources ▾</button>
              <div className="menu">
                <button onClick={() => go("resources")}>Resource Library</button>
                <button onClick={() => go("case-studies")}>Case Studies</button>
              </div>
            </div>
            <div className="drop">
              <button className={["about", "contact"].includes(route) ? "on" : ""} onClick={() => go("about")}>About Us ▾</button>
              <div className="menu">
                <button onClick={() => go("about")}>Our Story</button>
                <button onClick={() => go("contact")}>Contact</button>
              </div>
            </div>
            {route !== "home" && <button className="btn pri sm" style={{ marginLeft: 10 }} onClick={() => go("contact")}>Book a Call</button>}
          </nav>
        </div>
      </header>
      {solutionArea && (
        <div className="subnav">
          <div className="wrap">
            {[["solutions", "One System"], ["agentic", "Agents"], ["growth", "Growth"], ["design", "Design"]].map(([k, l]) => <button key={k} className={"chip" + (route === k ? " on" : "")} onClick={() => go(k)}>{l}</button>)}
            {anchors.length > 0 && <span className="sep" />}
            {anchors.map(([id, l]) => <button key={id} className="chip" onClick={() => jump(id)}>{l}</button>)}
          </div>
        </div>
      )}
      </div>
      <main>
        <div className="page" key={route}>
          <View go={go} focus={anchor && anchor.id} />
        </div>
      </main>
      <footer className="footer">
        <div className="wrap">
          <div className="foot-grid">
            <div className="brand"><Logo /><p className="foot-tag">Built for the AI Era. Orchestrated.</p><p style={{ marginTop: 10, maxWidth: 320, fontSize: 14.5 }}>Agents, growth and design run as one AI-powered system for B2B, B2C and D2C brands. Built for humans and agents.</p></div>
            {[["AI System", [["solutions", "System Overview"], ["agentic"], ["growth"], ["design"]]], ["Explore", [["home"], ["industries"], ["process"], ["pricing"]]], ["Resources", [["resources", "Resource Library"], ["case-studies"]]], ["About Us", [["about", "Our Story"], ["contact"]]]].map(([h, ks]) => (
              <nav key={h} aria-label={h}><div className="mono foot-h">{h}</div>{ks.map(([k, l]) => <a className="fl" key={k} href={PAGES[k].slug} onClick={(e) => { e.preventDefault(); go(k); }}>{l || PAGES[k].name}</a>)}</nav>
            ))}
          </div>
          <p className="foot-copy">© 2026 Hublytix. All rights reserved.</p>
        </div>
      </footer>
      <nav className="bottom-nav" aria-label="Quick navigation">
        {[["home", "Home", "M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6h-6v6H4a1 1 0 0 1-1-1z", ["home"]], ["solutions", "Solutions", "M12 3l8 4.5v9L12 21l-8-4.5v-9zM12 12l8-4.5M12 12v9M12 12L4 7.5", ["solutions", "agentic", "growth", "design", "industries", "process"]], ["pricing", "Pricing", "M20.6 13.4l-7.2 7.2a2 2 0 0 1-2.8 0L3 13V3h10l7.6 7.6a2 2 0 0 1 0 2.8zM7.5 7.5h.01", ["pricing"]], ["resources", "Resources", "M5 4h10l4 4v12H5zM14 4v5h5M8 13h8M8 17h6", ["resources", "case-studies"]], ["about", "About Us", "M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 21a8 8 0 0 1 16 0", ["about", "contact"]]].map(([k, l, d, area]) => (
          <a key={k} href={PAGES[k].slug} className={area.includes(route) ? "on" : ""} aria-current={route === k ? "page" : undefined} onClick={(e) => { e.preventDefault(); go(k); }}>
            <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={d} /></svg><span>{l}</span>
          </a>
        ))}
      </nav>
    </>
  );
}
