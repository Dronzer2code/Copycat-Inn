import{a as _h,i as xf,n as gh,o as e,r as i,t as a}from"./copy-B4nXRl__.js";var o={moon:-.45,quilt:0,hearth:0,attic:.45,pantry:.45},s=-.5,c=e=>e?o[e]:s,l=[7.3,11.9],u={pip:{inHz:1500,outHz:1100,q:2.2,air:.05,toneIn:0,toneOut:940,tone:.012},bramble:{inHz:330,outHz:480,q:1.3,air:.3,toneIn:58,toneOut:0,tone:.11},olive:{inHz:800,outHz:600,q:1.6,air:.07,toneIn:0,toneOut:330,tone:.028},tofu:{inHz:1300,outHz:900,q:2,air:.06,toneIn:0,toneOut:620,tone:.014},mochi:{inHz:1e3,outHz:720,q:1.7,air:.07,toneIn:240,toneOut:0,tone:.018}},d=class{m;fire;wind;embers;heart;heartDepth;air;breathers=new Map;sinceUpdateS=0;outdoors=!1;constructor(e){this.m=e;let{ctx:t}=e,n=e.buses.ambience;this.air=this.loop(e.noise),this.fire=e.gain(0);let r=e.gain(1);this.fire.connect(r).connect(n);let i=this.filter(`lowpass`,210,.3),a=e.gain(.3);this.air.connect(this.filter(`highpass`,85,.3)).connect(i).connect(a).connect(this.fire),this.embers=e.gain(1),this.embers.connect(this.fire),l.forEach((e,n)=>{let r=t.createStereoPanner();r.pan.value=n===0?-.18:.14,this.loop(this.crackle(e)).connect(r).connect(this.embers)}),this.heart=t.createOscillator(),this.heart.frequency.value=1,this.heartDepth=e.gain(0),this.heart.connect(this.heartDepth).connect(r.gain),this.heart.start(),this.wind=e.gain(0);let o=this.filter(`bandpass`,340,1.1),s=this.filter(`lowpass`,620,.2),c=e.gain(.55);this.air.connect(o).connect(s).connect(c).connect(this.wind).connect(n),this.wave(.071,130,o.frequency),this.wave(.113,.25,c.gain),this.wave(.047,.16,c.gain)}setScene(e){this.fire.gain.setTargetAtTime(e.fire,this.m.now,.8),this.wind.gain.setTargetAtTime(e.wind,this.m.now,1.2),this.outdoors=e.morning}update(e,t,n){if(this.sinceUpdateS+=n,this.sinceUpdateS<.05)return;let r=this.sinceUpdateS;this.sinceUpdateS=0;let i=this.m.now,a=t.tracking===`ok`?t.pulseBpm:null,o=a!==null&&a>30&&a<200;this.heartDepth.gain.setTargetAtTime(o?.16:0,i,.6),o&&this.heart.frequency.setTargetAtTime(a/60,i,1.5);let s=new Set;if(e&&!this.outdoors)for(let n of e.guests){let i=n.phase===`asleep`,a=n.id===e.attending&&(n.phase===`awake`||n.phase===`drowsy`)&&t.breath.ready;(i||a)&&(s.add(n.id),this.breathe(n,i?1:.38,r))}for(let[e,t]of this.breathers)s.has(e)||this.release(e,t)}breathe(e,t,n){let r=this.breathers.get(e.id)??this.add(e),i=this.m.now,a=(e.mirror.breath-r.last)/n;r.last=e.mirror.breath,r.speed+=(a-r.speed)*.35;let o=u[e.id],s=r.speed>0,l=Math.min(1,Math.max(0,Math.abs(r.speed)-.04)*1.9)*t;r.noise.frequency.setTargetAtTime(s?o.inHz:o.outHz,i,.09),r.noiseAmp.gain.setTargetAtTime(l*o.air*(s?1:.7),i,.07);let d=s?o.toneIn:o.toneOut,f=d>0&&e.phase===`asleep`;f&&r.tone.frequency.setTargetAtTime(d*(.92+.14*e.mirror.breath),i,.05),r.toneAmp.gain.setTargetAtTime(f?l*o.tone:0,i,.07),r.pan.pan.setTargetAtTime(c(e.room),i,.1)}add(e){let{m:t}=this,n={id:e.id,noise:this.filter(`bandpass`,u[e.id].inHz,u[e.id].q),noiseAmp:t.gain(0),tone:t.ctx.createOscillator(),toneAmp:t.gain(0),pan:t.ctx.createStereoPanner(),last:e.mirror.breath,speed:0};return n.tone.setPeriodicWave(e.id===`bramble`?t.wave(`snore`,[.4,.8,.8,.6,.45,.3,.15]):t.wave(`sigh`,[1,.12])),n.tone.frequency.value=u[e.id].toneOut||u[e.id].toneIn,this.air.connect(n.noise).connect(n.noiseAmp).connect(n.pan),n.tone.connect(n.toneAmp).connect(n.pan),n.pan.connect(t.buses.ambience),n.tone.start(),this.breathers.set(e.id,n),n}release(e,t){this.breathers.delete(e);let n=this.m.now;t.noiseAmp.gain.setTargetAtTime(0,n,.05),t.toneAmp.gain.setTargetAtTime(0,n,.05),t.tone.stop(n+.5),t.tone.onended=()=>{this.air.disconnect(t.noise);for(let e of[t.noise,t.noiseAmp,t.tone,t.toneAmp,t.pan])e.disconnect()}}filter(e,t,n){let r=this.m.ctx.createBiquadFilter();return r.type=e,r.frequency.value=t,r.Q.value=n,r}loop(e){let t=this.m.ctx.createBufferSource();return t.buffer=e,t.loop=!0,t.start(),t}wave(e,t,n){let r=this.m.ctx.createOscillator();r.frequency.value=e,r.connect(this.m.gain(t)).connect(n),r.start()}crackle(e){let{ctx:t,rng:n}=this.m,r=t.sampleRate,i=t.createBuffer(1,Math.floor(e*r),r),a=i.getChannelData(0),o=.1;for(;o<e-.2;){let e=n()<.12,t=e?.2+n()*.12:.03+n()*.08,i=(e?.011:.0035)*r,s=e?500+n()*500:1400+n()*2600,c=Math.floor(o*r),l=Math.floor(i*7);for(let e=0;e<l&&c+e<a.length;e++){let o=Math.min(1,e/(.0014*r))*Math.exp(-e/i)*(1-e/l);a[c+e]+=t*o*(.6*Math.sin(2*Math.PI*s*e/r)+.4*(n()*2-1))}o+=n()<.45?.02+n()*.07:.15+n()*.75}return i}};function f(e){let t=e>>>0;return()=>{t=t+0x6d2b79f5>>>0;let e=t;return e=Math.imul(e^e>>>15,e|1),(((e^=e+Math.imul(e^e>>>7,e|61))^e>>>14)>>>0)/4294967296}}var p=36,m=10,h=e=>440*2**((e-69)/12),g=class{ctx;noise;rng;voices=0;nodes=0;buses;musicTone;wetIn;input;volume;waves=new Map;constructor(e,t=7){this.ctx=e,this.rng=f(t),this.noise=this.makeNoise(3.7),this.volume=this.gain(0),this.volume.connect(e.destination);let n=e.createWaveShaper();n.curve=function(){let e=new Float32Array(2049);for(let t=0;t<2049;t++){let n=t/2048*2-1,r=Math.abs(n);e[t]=Math.sign(n)*(r<.6?r:.6+.34*Math.tanh((r-.6)/.34))}return e}(),n.connect(this.volume);let r=e.createDynamicsCompressor();r.threshold.value=-20,r.knee.value=18,r.ratio.value=3.5,r.attack.value=.006,r.release.value=.25,r.connect(n),this.input=r,this.wetIn=this.gain(1);let i=e.createConvolver();i.buffer=this.makeRoom(1.7);let a=this.gain(.55);this.wetIn.connect(i).connect(a).connect(r),this.musicTone=e.createBiquadFilter(),this.musicTone.type=`lowpass`,this.musicTone.frequency.value=5200,this.musicTone.Q.value=.3,this.musicTone.connect(r),this.buses={music:this.gain(.8),sfx:this.gain(.9),ambience:this.gain(.58)},this.buses.music.connect(this.musicTone),this.buses.sfx.connect(r),this.buses.ambience.connect(r)}get now(){return this.ctx.currentTime}setVolume(e,t=.05){this.volume.gain.setTargetAtTime(e,this.now,t)}gain(e){let t=this.ctx.createGain();return t.gain.value=e,t}wave(e,t){let n=this.waves.get(e);if(!n){let r=new Float32Array(t.length+1);t.forEach((e,t)=>{r[t+1]=e}),n=this.ctx.createPeriodicWave(new Float32Array(r.length),r,{disableNormalization:!0}),this.waves.set(e,n)}return n}room(e){return this.voices<p-(e?m:0)}voice(e,t,n,r){let i=[...e,...t],a=n;if(r.pan){let e=this.ctx.createStereoPanner();e.pan.value=Math.max(-1,Math.min(1,r.pan)),a.connect(e),i.push(e),a=e}if(a.connect(r.to??this.buses[r.bus??`sfx`]),r.wet){let e=this.gain(r.wet);a.connect(e).connect(this.wetIn),i.push(e)}this.voices++,this.nodes+=i.length;let o=e.length,s=!1,c=()=>{if(!s){s=!0;for(let e of i)e.disconnect();this.voices--,this.nodes-=i.length}};for(let t of e)t.onended=()=>{--o===0&&c()};return c}makeNoise(e){let t=this.ctx.createBuffer(1,Math.floor(e*this.ctx.sampleRate),this.ctx.sampleRate),n=t.getChannelData(0);for(let e=0;e<n.length;e++)n[e]=this.rng()*2-1;return t}makeRoom(e){let t=this.ctx.sampleRate,n=Math.floor(e*t),r=this.ctx.createBuffer(2,n,t);for(let e=0;e<2;e++){let i=r.getChannelData(e),a=0;for(let e=0;e<n;e++){let r=e/n;a+=(this.rng()*2-1-a)*(.45-.35*r),i[e]=a*(1-r)**3.2*Math.min(1,e/(.006*t))}}return r}};function _(e,t,n,r,i,a){let o=t+r+i+a;return e.setValueAtTime(0,t),e.linearRampToValueAtTime(n,t+r),i>0&&e.setValueAtTime(n,t+r+i),e.exponentialRampToValueAtTime(Math.max(1e-5,n*.004),o-.02),e.linearRampToValueAtTime(0,o),o+.01}function v(e,t,n,r,i={}){if(!e.room(!!i.optional))return;let a=h(t),o=e.gain(1),s=e.ctx.createOscillator();s.setPeriodicWave(e.wave(`tine`,[1,.16,.05,.025])),s.frequency.value=a;let c=e.gain(0);s.connect(c).connect(o),s.start(n),s.stop(_(c.gain,n,r,.004,0,Math.min(3.2,2.6*(900/a)**.45)));let l=e.ctx.createOscillator();l.frequency.value=Math.min(8e3,a*5.4);let u=e.gain(0);l.connect(u).connect(o),l.start(n),l.stop(_(u.gain,n,r*.08,.003,0,.16)),e.voice([s,l],[c,u],o,{bus:`music`,wet:.35,...i})}function y(e,t,n,r,i,a={}){if(!e.room(!!a.optional))return;let o=h(t),s=e.wave(`felt`,[1,.42,.16,.09,.05,.02]),c=e.ctx.createBiquadFilter();c.type=`lowpass`,c.Q.value=.2,c.frequency.setValueAtTime(Math.min(2600,o*5+300),n),c.frequency.exponentialRampToValueAtTime(Math.max(180,o*1.4),n+i*.8);let l=e.gain(0),u=_(l.gain,n,r,.014,0,i);c.connect(l);let d=[-2.5,2.5].map(t=>{let r=e.ctx.createOscillator();return r.setPeriodicWave(s),r.frequency.value=o,r.detune.value=t,r.connect(c),r.start(n),r.stop(u),r});e.voice(d,[c,l],l,{bus:`music`,wet:.3,...a})}function b(e,t,n,r,i={}){if(!e.room(!!i.optional))return;let a=e.ctx.createOscillator();a.setPeriodicWave(e.wave(t,n.partials)),a.frequency.setValueAtTime(n.path[0],r);for(let e=1;e<n.path.length;e++)a.frequency.exponentialRampToValueAtTime(n.path[e],r+n.lengthS*e/(n.path.length-1));let o=e.gain(0),s=Math.min(n.attackS??.012,n.lengthS*.4),c=_(o.gain,r,n.level,s,n.lengthS*.35,Math.max(.05,n.lengthS*.65-s)),l=[a],u=[o];if(n.vibratoCents){let t=e.ctx.createOscillator();t.frequency.value=n.vibratoHz??6;let i=e.gain(n.vibratoCents);t.connect(i).connect(a.detune),t.start(r),t.stop(c),l.push(t),u.push(i)}if(n.lowpass){let t=e.ctx.createBiquadFilter();t.type=`lowpass`,t.frequency.value=n.lowpass,a.connect(t).connect(o),u.push(t)}else a.connect(o);a.start(r),a.stop(c),e.voice(l,u,o,{wet:.2,...i})}function x(e,t,n,r={}){if(!e.room(!!r.optional))return;let i=e.ctx.createBufferSource();i.buffer=e.noise,i.loop=!0;let a=e.ctx.createBiquadFilter();a.type=t.type??`bandpass`,a.Q.value=t.q??.8,a.frequency.setValueAtTime(t.from,n),t.to&&a.frequency.exponentialRampToValueAtTime(t.to,n+t.lengthS);let o=e.gain(0),s=t.attackS??.004,c=_(o.gain,n,t.level,s,0,Math.max(.03,t.lengthS-s));i.connect(a).connect(o),i.start(n,e.rng()*3),i.stop(c),e.voice([i],[a,o],o,{wet:.15,...r})}function S(e,t,n,r,i=.16,a={}){b(e,`thump`,{path:[t*1.7,t,t*.9],lengthS:i,level:r,partials:[1,.2,.06],attackS:.004},n,a)}var C=[1,.1,.04],w=[1,.7,.45,.3,.18,.1,.05],T=[1,.06,.09],E=[1,.5,.22,.12,.05],D=[1,.75,.5,.25,.14,.06];function O(e,t,n,r,i=0,a=1){if(n===`giggle`)return function(e,t,n,r,i){let a=k[t],o=5+Math.floor(e.rng()*3),s=0;for(let t=0;t<o;t++){let c=1.12-.34*t/o+(e.rng()-.5)*.06,l=a.hz*c;b(e,a.key,{path:[l*1.16,l,l*.84],lengthS:a.everyS*.72,partials:a.partials,lowpass:a.lowpass,level:a.level*i*(1-.5*t/o)},n+s,{pan:r,optional:t>3}),s+=a.everyS*(1+.35*t/o)}return s}(e,t,r,i,a);let o=1+(e.rng()-.5)*.07,s={pan:i};if(t===`pip`){let t=(t,n,i,c)=>b(e,`pip`,{path:n.map(e=>e*o),lengthS:i,level:c*a,partials:C},r+t,s);return n===`hello`?(t(0,[1250,1700,1500],.1,.13),t(.15,[1450,2050,1800],.13,.13),.35):n===`happy`?(t(0,[1400,2100],.09,.1),t(.11,[1700,2350,2200],.13,.1),.3):n===`sleepy`?(t(0,[1300,1500,900],.55,.075),.6):(t(0,[1100,1900],.08,.12),.12)}if(t===`bramble`){let t=(t,n,i,c)=>b(e,`bramble`,{path:n.map(e=>e*o),lengthS:i,level:c*a,partials:w,attackS:.07,vibratoHz:5,vibratoCents:12,lowpass:620},r+t,s);return n===`hello`?(t(0,[104,130,117],.45,.26),.6):n===`happy`?(t(0,[117,147],.22,.22),t(.26,[147,175,165],.36,.22),.7):n===`sleepy`?(t(0,[130,140,98,82],1.2,.22),1.3):(t(0,[92,150,120],.3,.26),.4)}if(t===`olive`){let t=(t,n,i,c)=>{b(e,`olive`,{path:[n*.94*o,n*o,n*.9*o],lengthS:i,level:c*a,partials:T,attackS:.05},r+t,s),x(e,{from:n*1.6,q:1.6,lengthS:i,level:c*.22*a,attackS:.05},r+t,{...s,optional:!0})};return n===`hello`?(t(0,392,.2,.17),t(.28,349,.42,.17),.75):n===`happy`?(t(0,392,.14,.14),t(.19,440,.26,.14),.5):n===`sleepy`?(t(0,311,.9,.12),1):(t(0,466,.18,.16),.25)}if(t===`tofu`){let t=(t,n,i,c)=>b(e,`tofu`,{path:n.map(e=>e*o),lengthS:i,level:c*a,partials:E,lowpass:3200},r+t,s);return n===`hello`?(t(0,[700,980],.1,.11),t(.14,[820,1180,1040],.14,.11),.35):n===`happy`?(t(0,[880,1240,1100],.16,.1),.22):n===`sleepy`?(t(0,[820,900,520],.7,.075),.75):(t(0,[760,1150],.1,.11),.15)}let c=(t,n,i,c)=>b(e,`mochi`,{path:n.map(e=>e*o),lengthS:i,level:c*a,partials:D,lowpass:2300},r+t,s);return n===`hello`?(c(0,[480,860,620],.12,.12),c(.18,[560,1020,700],.15,.12),.4):n===`happy`?(c(0,[560,1050,900],.13,.12),.2):n===`sleepy`?(c(0,[560,640,330],.75,.085),.8):(c(0,[420,900],.1,.12),.15)}var k={pip:{hz:1450,everyS:.095,partials:C,key:`pip`,level:.085,lowpass:5e3},bramble:{hz:165,everyS:.2,partials:w,key:`bramble`,level:.24,lowpass:750},olive:{hz:470,everyS:.15,partials:T,key:`olive`,level:.14,lowpass:2500},tofu:{hz:860,everyS:.115,partials:E,key:`tofu`,level:.11,lowpass:3200},mochi:{hz:620,everyS:.12,partials:D,key:`mochi`,level:.1,lowpass:2300}},A={smile:[84,89],blink:[86,86],breath:[77,81],eyesClosed:[81,74]},j={pip:{everyS:.17,hz:190,level:.08},bramble:{everyS:.46,hz:74,level:.24},olive:{everyS:.3,hz:150,level:.09},tofu:{everyS:.34,hz:125,level:.12},mochi:{everyS:.22,hz:165,level:.09}},ee=class{m;roomOf=new Map;stepS=0;left=!1;lastSparkleAt=-1;constructor(e){this.m=e}reset(){this.roomOf.clear()}pan(e){return c(this.roomOf.get(e))}handle(e){let{m:t}=this,n=t.now+.01;switch(e.type){case`knock`:return this.knock(n,e.guest);case`roomAssigned`:{this.roomOf.set(e.guest,e.room);let r={pan:c(e.room)};b(t,`pop`,{path:[260,620],lengthS:.09,level:.2,partials:[1,.15]},n,r),v(t,77,n+.07,.1,{bus:`sfx`,...r}),v(t,84,n+.17,.1,{bus:`sfx`,...r});return}case`arrived`:{let r=c(e.room);S(t,e.guest===`bramble`?70:110,n,e.guest===`bramble`?.3:.16,.22,{pan:r}),x(t,{from:900,to:300,lengthS:.35,level:.12,attackS:.03},n,{pan:r}),O(t,e.guest,`hello`,n+.4,r);return}case`caught`:return this.sparkle(n,e.what,this.pan(e.guest));case`uncurled`:{let e=this.pan(`pip`);[77,81,84,89].forEach((r,i)=>v(t,r,n+i*.09,.1,{bus:`sfx`,pan:e})),O(t,`pip`,`happy`,n+.42,e);return}case`gagStart`:return this.gag(n,e.index);case`gagSurvived`:{let r=this.pan(`tofu`);b(t,`tofu`,{path:[760,700,480],lengthS:.35,level:.09,partials:[1,.5,.22,.12,.05],lowpass:2600},n,{pan:r}),[81,84+e.index*2].forEach((e,i)=>v(t,e,n+.3+i*.12,.1,{bus:`sfx`,pan:r}));return}case`gagFailed`:O(t,`tofu`,`giggle`,n+.05,this.pan(`tofu`),1.25);return;case`copyShow`:this.face(n,e.face,.1);return;case`copyOk`:{let r=this.pan(`mochi`);[77,79,81,84,89].slice(0,e.step+1).slice(-3).forEach((e,i)=>v(t,e,n+i*.08,.1,{bus:`sfx`,pan:r})),O(t,`mochi`,`happy`,n+.26,r);return}case`copyMiss`:{let e=this.pan(`mochi`);[81,77].forEach((r,i)=>v(t,r,n+i*.16,.06,{bus:`sfx`,pan:e})),O(t,`mochi`,`giggle`,n+.1,e,.8);return}case`giggleSpread`:O(t,e.to,`giggle`,n+.12,this.pan(e.to),.8);return;case`drowsy`:O(t,e.guest,`sleepy`,n+.2,this.pan(e.guest),.9);return;case`stirred`:{let r=this.pan(e.guest);O(t,e.guest,`stir`,n,r),x(t,{from:500,to:1100,lengthS:.28,level:.1,attackS:.05},n+.06,{pan:r});return}case`asleep`:{let r=this.pan(e.guest);[84,81,77,72].forEach((e,i)=>v(t,e,n+.1+i*.2,.1-i*.012,{bus:`sfx`,pan:r})),O(t,e.guest,`sleepy`,n+.5,r,.6);return}case`innHop`:return this.hop(n);case`allAsleep`:[53,60,65,69,72,77].forEach((e,r)=>v(t,e+12,n+.4+r*.13,.085,{bus:`sfx`}));return;case`chime`:return this.chime(n);case`morning`:return this.morning(n,e.result)}}walk(e,t,n,r){let i=j[e];if(this.stepS+=r,this.stepS<i.everyS)return;this.stepS=0,this.left=!this.left;let a=s+(c(t)-s)*n,o=this.m.now+.01;S(this.m,i.hz*(this.left?1:1.12),o,i.level,.1,{pan:a,optional:!0}),x(this.m,{from:700,q:.7,lengthS:.06,level:i.level*.4},o,{pan:a,optional:!0})}doorOpened(){let{m:e}=this,t=e.now+.01,n=s;b(e,`creak`,{path:[210,260,235,330],lengthS:.4,level:.035,partials:[1,.6,.5,.4,.3,.2],attackS:.06,lowpass:1500},t,{pan:n}),x(e,{from:420,to:260,lengthS:.9,level:.2,attackS:.15},t+.05,{pan:n}),v(e,89,t+.16,.06,{bus:`sfx`,pan:n}),v(e,93,t+.27,.05,{bus:`sfx`,pan:n})}countdown(e){let t=[77,74,72,69][e]??69,n=this.m.now+.01;y(this.m,t,n,.13,1.8,{bus:`sfx`,wet:.5}),v(this.m,t+12,n+.02,.03,{bus:`sfx`,wet:.5})}yawn(e){O(this.m,e,`sleepy`,this.m.now+.01,this.pan(e),.7)}bird(){let{m:e}=this,t=e.rng()*1.2-.6,n=2300+e.rng()*900,r=e.now+.02;for(let i=2+Math.floor(e.rng()*3);i>0;i--)b(e,`bird`,{path:[n,n*(e.rng()<.6?1.25:.82),n*1.05],lengthS:.09,level:.022,partials:[1,.05]},r,{pan:t,wet:.6,optional:!0}),r+=.12+e.rng()*.08}knock(e,t){let n=t===`bramble`,r=t===`tofu`?[0,.24,.36,.48,.72]:n?[0,.34,.68]:[0,.17,.34];for(let t of r)S(this.m,n?95:165,e+t,n?.38:.24,.13,{pan:s}),x(this.m,{from:n?500:950,q:1.4,lengthS:.05,level:.22},e+t,{pan:s})}sparkle(e,t,n){let{m:r}=this;if(t===`blink`)for(let[t,i]of[[0,1150],[.07,900]])b(r,`tick`,{path:[i,i*.8],lengthS:.035,level:.09,partials:[1,.3],attackS:.002},e+t,{pan:n});e-this.lastSparkleAt<.6||(this.lastSparkleAt=e,{smile:[89,93,96],blink:[96],breath:[84,89],eyesClosed:[84,81]}[t].forEach((t,i)=>v(r,t,e+.03+i*.07,.038,{bus:`sfx`,pan:n,wet:.5,optional:!0})))}face(e,t,n){let{m:r}=this,i=this.pan(`mochi`);A[t].forEach((t,a)=>v(r,t,e+a*.16,n,{bus:`sfx`,pan:i})),t===`breath`?x(r,{from:350,to:1100,lengthS:.8,level:.09,attackS:.5},e,{pan:i}):O(r,`mochi`,`hello`,e+.34,i,.6)}snicker(){let{m:e}=this,t=e.now+.01,n={pan:this.pan(`tofu`)};x(e,{from:1500,to:700,q:1.2,lengthS:.22,level:.1,attackS:.02},t,n),[.2,.31,.44,.75].forEach((r,i)=>{let a=700+i%2*90+e.rng()*40;b(e,`tofu`,{path:[a,a*1.2,a],lengthS:.08,level:.08,partials:[1,.5,.22,.12,.05],lowpass:1100},t+r,n)})}gag(e,t){let{m:n}=this,r={pan:this.pan(`tofu`)},i=(t,i,a)=>b(n,`boing`,{path:[i,i*2.1,i*1.6],lengthS:.5,level:a,partials:[1,.4,.25,.1],vibratoHz:17,vibratoCents:170,lowpass:1800},e+t,r);if(t===0)i(0,150,.17),O(n,`tofu`,`happy`,e+.55,r.pan);else if(t===1)b(n,`whistle`,{path:[520,1500],lengthS:.6,level:.085,partials:[1,.08,.04],vibratoHz:7,vibratoCents:35,attackS:.04},e,r),b(n,`whistle`,{path:[1500,380],lengthS:.8,level:.085,partials:[1,.08,.04],vibratoHz:7,vibratoCents:35,attackS:.04},e+1,r),S(n,90,e+1.85,.24,.2,r),O(n,`tofu`,`happy`,e+2.15,r.pan);else{let t=[1,.8,.7,.6,.45,.35,.2,.12];[[0,349,.14],[.17,349,.14],[.34,349,.14],[.51,466,.42],[1.05,494,.75]].forEach(([i,a,o])=>b(n,`kazoo`,{path:[a*.96,a,a],lengthS:o,level:.055,partials:t,vibratoHz:6,vibratoCents:30,lowpass:2600,attackS:.03},e+i,r)),i(1.95,110,.19),[0,.13,.3].forEach((t,i)=>S(n,150-i*25,e+2.4+t,.18,.16,r)),O(n,`tofu`,`happy`,e+3,r.pan)}}hop(e){let{m:t}=this;b(t,`boing`,{path:[90,240],lengthS:.22,level:.2,partials:[1,.4,.25,.1],lowpass:900},e),S(t,52,e+.32,.42,.35),x(t,{from:260,lengthS:.35,level:.22,attackS:.006},e+.32);for(let n=0;n<5;n++)v(t,[101,98,103,96,100][n],e+.36+n*.05+t.rng()*.03,.03,{bus:`sfx`,pan:.45,optional:!0})}chime(e){let{m:t}=this;[[1,.16,5],[2,.07,3.6],[2.76,.035,2.4],[5.4,.012,1.2]].forEach(([n,r,i])=>b(t,`bell`,{path:[523*n,523*n],lengthS:i,level:r,partials:[1],attackS:.008},e,{wet:.6})),v(t,77,e+.5,.06,{bus:`sfx`}),v(t,84,e+1,.05,{bus:`sfx`})}morning(e,t){let{m:n}=this;[65,69,72,77,81].forEach((t,r)=>v(n,t,e+r*.12,.08,{bus:`sfx`}));for(let r=0;r<t.stars;r++){let t=e+1+r*.42;v(n,[84,89,93][r],t,.12,{bus:`sfx`,pan:(r-1)*.3}),v(n,[77,81,84][r],t+.02,.07,{bus:`sfx`,pan:(r-1)*.3})}}},M=[{bass:41,chord:[57,60,65],tune:[[0,72],[1,77],[2,81]]},{bass:38,chord:[57,60,65],tune:[[0,79],[2,77]]},{bass:46,chord:[57,62,65],tune:[[0,74],[1,77],[2,81]]},{bass:36,chord:[55,60,64],tune:[[0,79]]},{bass:45,chord:[57,60,65],tune:[[0,84],[1,81],[2,77]]},{bass:38,chord:[57,60,65],tune:[[0,81],[2,79]]},{bass:43,chord:[58,62,65],tune:[[0,77],[1,74],[2,79]]},{bass:36,chord:[58,60,64],tune:[[0,77],[1,76]]},{bass:46,chord:[57,62,65],tune:[[0,86],[2,84]]},{bass:45,chord:[55,60,64],tune:[[0,84],[1,81]]},{bass:43,chord:[58,62,65],tune:[[0,82],[2,81]]},{bass:41,chord:[57,60,65],tune:[[0,81],[1,79],[2,77]]},{bass:46,chord:[58,62,65],tune:[[0,74],[1,77],[2,82]]},{bass:46,chord:[55,61,65],tune:[[0,79],[2,77]]},{bass:36,chord:[58,60,64],tune:[[0,76],[1,79],[2,72]]},{bass:41,chord:[57,60,65],tune:[[0,77]]}],te={evening:72,night:68,lightsOut:50,morning:88},ne=class{m;mode=`evening`;bar=0;pass=0;nextBarAt=-1;pan=.12;constructor(e){this.m=e}setMode(e){if(e===this.mode)return;let t=e===`morning`||this.mode===`morning`;this.mode=e,t&&(this.bar=0,this.pass=0,this.nextBarAt>=0&&(this.nextBarAt=Math.max(this.nextBarAt,this.m.now+.9)))}update(e){let t=this.m.now;if(this.nextBarAt<t&&(this.nextBarAt=t+.15),this.nextBarAt>t+.25)return;let n=this.mode===`lightsOut`?1:this.mode===`night`?e:0,r=60/(te[this.mode]*(1-.14*n));this.play(this.nextBarAt,r,n),this.nextBarAt+=r*3,this.bar++,this.bar===M.length&&(this.bar=0,this.pass++)}play(e,t,n){let{m:r,mode:i}=this,a=M[this.bar],o=i===`morning`,s=()=>(r.rng()-.5)*.018+.01,c=(o?1.05:1)-.3*n,l=t*3;if(y(r,a.bass,e+s(),.06*c,l*1.2),y(r,a.bass+12,e+s(),.085*c,l*1.1),o)for(let n of[1,2])for(let i of a.chord)y(r,i,e+n*t+s(),.055*c,t*1.3,{optional:!0});else if(n>.75)this.bar%2==0&&a.chord.forEach((t,n)=>y(r,t,e+.09*(n+1),.075*c,l*1.5));else{let i=this.pass%2==0?[0,1,2,1]:[0,2,1,2],o=[.5,1,1.5,2.5];i.forEach((i,l)=>{l>0&&r.rng()<n*.8||y(r,a.chord[i],e+o[l]*t+s(),(.085-l*.006)*c,t*2.2,{optional:l>1})})}this.sing(a,e,t,n,c,s)}sing(e,t,n,r,i,a){let{m:o}=this,s=this.mode===`morning`;if(!s&&this.pass%3==2&&this.bar<8||this.mode===`lightsOut`&&this.bar%4!=0)return;let c=r>.55?-12:0;this.pan=-this.pan,e.tune.forEach(([l,u],d)=>{if(d>0&&o.rng()<r*.65)return;let f=t+l*n+a(),p=(d===0?.16:.13)*i*(.92+o.rng()*.16);v(o,u+c,f,p,{pan:this.pan}),s&&d===0&&v(o,u+12,f+n*.5,p*.3,{pan:-this.pan,optional:!0});let m=e.tune[d+1];m&&m[0]-l>=1&&r<.5&&this.pass>0&&o.rng()<.3&&v(o,function(e,t){let n=t>=e?1:-1,r=e+n;for(;!re.has((r%12+12)%12);)r+=n;return r}(u,m[1])+c,f+(m[0]-l-.5)*n,p*.55,{pan:this.pan,optional:!0})}),this.bar%4==3&&r<.8&&e.chord.map(e=>e+24).forEach((e,r)=>{o.rng()<.75&&v(o,e+c,t+(1.5+r*.5)*n+a(),.035*i,{pan:.35,optional:!0})})}},re=new Set([5,7,9,10,0,2,4]),ie={focus:72,break:76,calm:72},ae={focus:.56,break:.59,calm:.5},oe={F:{root:5,hand:[9,0,4,7]},F6:{root:5,hand:[9,0,2,7]},Dm:{root:2,hand:[5,9,0,4]},Gm:{root:7,hand:[10,2,5,9]},C:{root:0,hand:[4,10,2,9]},Cs:{root:0,hand:[5,7,10,2]},Am:{root:9,hand:[0,4,7,9]},Bb:{root:10,hand:[2,5,9,0]},Bbm:{root:10,hand:[1,5,7,0]},G:{root:7,hand:[11,5,9,4]},D7:{root:2,hand:[6,9,0,4]}},se=[[`F`,`Am`,`Bb`,`Cs`,`F`,`Am`,`Bb`,`C`],[`Bb`,`C`,`Am`,`Dm`,`Bb`,`C`,`F`,`F6`],[`F`,`Dm`,`Gm`,`C`,`Am`,`Dm`,`Gm`,`Cs`],[`Bb`,`Am`,`Gm`,`F`,`Bb`,`Am`,`Gm`,`Cs`],[`Gm`,`C`,`F`,`Dm`,`Gm`,`C`,`Am`,`D7`],[`F`,`D7`,`Gm`,`C`,`F`,`Dm`,`Bb`,`Cs`],[`Bb`,`F`,`Gm`,`Dm`,`Bb`,`Am`,`Gm`,`C`],[`Dm`,`G`,`Bb`,`F`,`Dm`,`G`,`Gm`,`C`],[`Gm`,`Am`,`Bb`,`Bb`,`Gm`,`Am`,`Dm`,`Cs`],[`Bb`,`Bbm`,`F`,`Dm`,`Gm`,`Bbm`,`F`,`F6`],[`Dm`,`Am`,`Bb`,`F`,`Gm`,`Dm`,`Bb`,`Cs`],[`F`,`F6`,`Bb`,`Bbm`,`Am`,`D7`,`Gm`,`Cs`]],ce=6,N=[[72,77,81],[79,77],[74,77,81],[84,81,77],[81,79],[77,74,79],[77,76],[86,84],[84,81],[82,81],[81,79,77],[74,77,82],[76,79,72],[79,76],[72,74]],le={2:[[0,1.5],[1,2.5],[2,3],[.5,2]],3:[[0,1,2],[.5,1.5,2],[1,1.5,2.5],[0,.5,1.5],[1,2,3]]},ue=[[[0,3.7]],[[0,1.4],[1.5,2.3]],[[0,2.3],[2.5,1.4]],[[0,.9],[1.5,.9],[3,.9]],[[0,1.3],[2,1.8]],[[.5,1.8],[2.5,1.4]]],de=[[[0,3.6,`root`]],[[0,2.2,`root`],[2.5,1.3,`root`]],[[0,1.4,`root`],[2.5,1.3,`fifth`]],[[0,1.3,`root`],[1.5,1.8,`root`],[3.5,.45,`low`]]],fe=[[0,2.5],[0,2],[0,1.5,2.5],[0,2.5,3.5],[0]],pe=class{rng;section=null;kind=`calm`;bar=0;recent=[];lastDrums=`full`;lastMotif=-1;centre=63;constructor(e){this.rng=e}next(e){let t=this.bar>=(e===`calm`?16:8);return(!this.section||e!==this.kind||t)&&(this.section=this.plan(e,!this.section||e!==this.kind),this.bar=0),this.kind=e,this.write(this.section,this.bar++,e)}pick(e){return e[Math.floor(this.rng()*e.length)]}chance(e){return this.rng()<e}plan(e,t){let n=e===`break`,r=se.map((e,t)=>t).filter(e=>(n?e<8:e>1)&&!this.recent.includes(e)),i=this.pick(r);this.recent.push(i),this.recent.length>ce&&this.recent.shift();let a=this.rng(),o=a<(n?.75:.5)?`full`:a<(n?.9:.75)?`soft`:`bare`;(t||o===`bare`&&this.lastDrums===`bare`)&&(o=`full`),this.lastDrums=o;let s=new Set;for(let e of[0,4]){if(!this.chance(n?.9:.45))continue;let t=e+ +!this.chance(.5);s.add(t),this.chance(n?.85:.4)&&s.add(t+2)}let c=e=>Math.floor(this.rng()*e.length);return{progression:se[i],keys:this.chance(.65)?`rhodes`:`felt`,lead:this.chance(.5)?`box`:`kalimba`,comps:[c(ue),c(ue)],bass:c(de),kick:c(fe),snare:this.chance(.55)?`brush`:`rim`,halfTime:!n&&this.chance(.25),drums:o,turn:this.chance(.45)?`fill`:this.chance(.5)?`stop`:`plain`,sings:s}}write(e,t,n){let r=60/ie[n],i=e.progression[n===`calm`?t>>1:t],a=[],o=ae[n],s=(e,t=.006)=>{let n=Math.floor(e),i=e-n;return(n+(i<=.5?i*2*o:o+(i-.5)*2*(1-o)))*r+this.rng()*t},c=this.voicing(i);return c.forEach((e,t)=>a.push({part:`pad`,at:0,note:e,level:n===`calm`?.046:.026,lengthS:r*4,pan:t%2==0?-.5:.5})),n!==`calm`&&(this.comp(e,t,c,a,s,r),this.low(e,t,i,a,s,r),this.drum(e,t,n,a,s),e.sings.has(t)&&this.sing(e,i,n,a,s,r)),{kind:n,lengthS:r*4,chord:i,notes:a}}voicing(e){let t=oe[e].hand,n=[];for(let e=53;e<=65;e++){if(!t.includes(e%12))continue;let r=[e];for(;r.length<4;){let e=r.at(-1)+1;for(;!t.includes(e%12);)e++;r.push(e)}n.push(r,[r[0],r[2],r[3],r[1]+12])}let r=e=>e.reduce((e,t)=>e+t,0)/e.length,i=this.centre+(63-this.centre)*.4,a=n.filter(e=>e[3]<=77).sort((e,t)=>Math.abs(r(e)-i)-Math.abs(r(t)-i))[this.chance(.65)?0:this.chance(.6)?1:2];return this.centre=r(a),a}comp(e,t,n,r,i,a){let{rng:o}=this,s=(t,i,s,c)=>{r.push({part:e.keys,at:i,note:n[t],level:s*(.88+o()*.24),lengthS:c*a,pan:(t-1.5)*.16})};this.chance(.16)?(n.forEach((e,t)=>s(t,i(t*.5,.012),.075,3.6-t*.5)),this.chance(.5)&&s(1,i(2.5,.012),.05,1.3)):(this.chance(.22)?this.pick(ue):ue[e.comps[t%2]]).forEach(([e,t],r)=>{let a=i(e,.01),c=.006+o()*.016,l=r>0&&this.chance(.55)?Math.floor(o()*4):-1;n.forEach((e,n)=>{n!==l&&s(n,a+n*c,r===0?.072:.056,t)})})}low(e,t,n,r,i,a){let o=29+(oe[n].root+7)%12,s=o>34,c=de[this.chance(.2)?0:e.bass],l=e.drums===`bare`&&t<4;c.forEach(([e,t,n],c)=>{if(l&&c>0)return;let u=n===`root`?0:n===`fifth`?s?-5:7:s?-5:12;r.push({part:`bass`,at:i(e),note:o+u,level:c===0?.145:.11,lengthS:t*a,pan:0})})}drum(e,t,n,r,i){let{rng:a}=this;if(e.drums===`bare`&&t<4)return;let o=t===7,s=o&&e.turn===`stop`?2:4,c=(e,t,n,o=0,c=0)=>{t>=s||r.push({part:e,at:i(t,.005)+c,note:Math.floor(a()*4),level:n*(.85+a()*.3),lengthS:1,pan:o})};if((this.chance(.15)?this.pick(fe):fe[e.kick]).forEach((e,t)=>c(`kick`,e,t===0?.24:.18)),e.drums!==`soft`){for(let t of e.halfTime?[2]:[1,3])c(e.snare,t,e.snare===`brush`?.2:.13,.08,.012);this.chance(.18)&&c(e.snare,3.75,.06,.08)}let l=n===`break`;for(let e=0;e<4;e+=.5){let t=e%1!=0;this.chance(t?.1:l?.08:.2)||c(`hat`,e,(t?.115:.08)*(l?1.3:1),-.22)}l&&this.chance(.4)&&c(`hat`,1.75,.055,-.22),this.chance(l?.25:.12)&&c(`open`,3.5,.06,-.22),o&&e.turn===`fill`&&[2.5,3,3.5,3.75].forEach((e,t)=>{this.chance(.75)&&c(t%2==0?`rim`:`brush`,e,.085+t*.012,-.15+t*.1)})}sing(e,t,n,r,i,a){let{rng:o}=this,{root:s}=oe[t],c=oe[t].hand,l=e=>c.includes(e%12)||!c.includes((e+1)%12)&&!c.includes((e+11)%12),u=N.map((e,t)=>t).filter(e=>e!==this.lastMotif&&N[e].every(l)&&(e=>c.includes(e%12)||e%12===s)(N[e].at(-1)));if(u.length===0)return;this.lastMotif=this.pick(u);let d=N[this.lastMotif],f=this.pick(le[d.length]),p=o()*.5-.25,m=(n===`break`?.07:.05)*(.9+o()*.2);d.forEach((t,o)=>{let s=i(f[o],.014),c=m*(o===0?1:.85);r.push({part:e.lead,at:s,note:t,level:c,lengthS:3,pan:p}),n===`break`&&o===d.length-1&&this.chance(.5)&&r.push({part:e.lead,at:s+a*.75,note:t,level:c*.3,lengthS:3,pan:-p})})}},me=24e3,he=2.4,ge={rhodes:.22,felt:.25,pad:1.8,bass:.09},_e=new Set([`bass`,`kick`,`brush`,`rim`,`hat`,`open`]),ve=class{rng;sounds=new Map;shelf=[];constructor(e){this.rng=e;let t=(e,t,n)=>{for(let r=t;r<=n;r++)this.shelf.push([e,r])};for(let e of[`kick`,`brush`,`rim`,`hat`])t(e,0,3);t(`bass`,29,41),t(`rhodes`,53,77),t(`felt`,53,77)}warm(e=4){for(let[t,n]of this.shelf.splice(0,e))this.sound(t,n)}print(e,t=1/0){let{notes:n}=e.bar,r=Math.min(n.length,e.done+t);for(;e.done<r;e.done++){let t=n[e.done];this.add(_e.has(t.part)?e.dry:e.wet,t)}if(e.done<n.length)return!1;let i=Math.floor(.3*me);for(let t of[...e.dry,...e.wet])for(let e=0;e<i;e++)t[t.length-1-e]*=e/i;return!0}add([e,t],n){let r=this.sound(n.part,n.note),i=Math.round(n.at*me),a=Math.floor(n.lengthS*me),o=Math.floor((ge[n.part]??.05)*me),s=Math.min(r.length,a+o,e.length-i),c=(n.pan+1)*(Math.PI/4),l=n.level*Math.cos(c)*Math.SQRT2,u=n.level*Math.sin(c)*Math.SQRT2;for(let n=0;n<s;n++){let s=r[n];if(n>a){let e=1-(n-a)/o;s*=e*e*(3-2*e)}e[i+n]+=s*l,t[i+n]+=s*u}}sound(e,t){let n=`${e}${t}`,r=this.sounds.get(n);return r||this.sounds.set(n,r=this.make(e,t)),r}make(e,t){let n=440*2**((t-69)/12),r=Math.sqrt(262/n);switch(e){case`rhodes`:return ye(3.4,n,.007,[[1,.75,1.5*r],[1.0016,.3,1.7*r],[2,.2,.8*r],[3,.07,.45*r],[5.03,.05,.09]]);case`felt`:return ye(3.4,n,.014,[[.9987,.5,.95*r],[1.0013,.5,1.1*r],[2,.3,.6*r],[3,.1,.35*r],[4.01,.05,.22*r]]);case`pad`:return ye(5.4,n,1.1,[[.9985,.5,60],[1.0017,.5,60],[2.001,.16,60],[2.996,.06,60]]);case`bass`:return ye(3.4,n,.012,[[1,.85,1.4],[2,.26,.9],[3,.07,.4]]);case`box`:return ye(2.6,n,.004,[[1,.95,.75],[2.001,.1,.4],[3.01,.04,.2],[5.4,.05,.05]]);case`kalimba`:return ye(1.8,n,.004,[[1,.95,.42],[2.003,.12,.18],[5.7,.07,.035]]);case`kick`:return be(46+t,.105);case`rim`:{let e=ye(.12,790+t*12,.0015,[[1,.7,.014],[2.09,.35,.008]]),n=this.hiss(.12,.0015,.01,.35,.8);return e.map((e,t)=>e+n[t]*.3)}case`brush`:return this.hiss(.5,.009,.075,.18,.62);case`hat`:return this.hiss(.16,.002,.02,.55,.9);case`open`:return this.hiss(.5,.004,.085,.55,.9)}}hiss(e,t,n,r,i){let a=new Float32Array(Math.floor(e*me)),o=0,s=0;for(let e=0;e<a.length;e++){let c=e/me;o+=(this.rng()*2-1-o)*i,s+=(o-s)*r,a[e]=(o-s)*Math.min(1,c/t)*Math.exp(-c/n)*(1-e/a.length)}return a}};function ye(e,t,n,r){let i=new Float64Array(Math.floor(e*me));for(let[e,n,a]of r){let r=2*Math.PI*t*e/me;if(r>2.4)continue;let o=Math.exp(-1/(a*me)),s=Math.cos(r)*o,c=Math.sin(r)*o,l=n,u=0;for(let e=0;e<i.length;e++){i[e]+=u;let t=l*s-u*c;u=l*c+u*s,l=t}}let a=Math.floor(n*me);for(let e=0;e<a;e++)i[e]*=.5-.5*Math.cos(Math.PI*e/a);let o=Math.min(i.length,Math.floor(.05*me));for(let e=0;e<o;e++)i[i.length-1-e]*=e/o;return Float32Array.from(i)}function be(e,t){let n=new Float32Array(Math.floor(.6*me)),r=0;for(let i=0;i<n.length;i++){let a=i/me;r+=2*Math.PI*(e+62*Math.exp(-a/.03))/me,n[i]=Math.sin(r)*Math.min(1,a/.006)*Math.exp(-a/t)*(1-i/n.length)}return n}var xe=5,Se=12,Ce=2.2,we=1,P=.6,Te=.22,Ee=10,et=[7.9,12.7],F=class{m;composer;tape;out;dryIn;wetIn;dust;always=[];fixed=[];deck;leaving=[];farAt;tickedAt;constructor(e,t){this.m=e,this.composer=new pe(e.rng),this.tape=new ve(e.rng);let{ctx:n}=e;this.out=e.gain(0),this.out.connect(e.input),this.level(1,e.now,.25),this.dryIn=this.lowpass(5e3),this.dryIn.connect(this.out),this.wetIn=n.createDelay(.05),this.wetIn.delayTime.value=.012,this.wobble(.11,.0022),this.wobble(.37,5e-4),this.wobble(5.3,2e-5);let r=this.lowpass(3800);this.wetIn.connect(r).connect(this.out);let i=n.createConvolver();i.buffer=e.makeRoom(P);let a=e.gain(Te);r.connect(i).connect(a).connect(this.out),this.dust=e.gain(1.1),this.dust.connect(this.dryIn),et.forEach((e,t)=>{let r=n.createStereoPanner();r.pan.value=t===0?-.3:.35;let i=n.createBufferSource();i.buffer=this.crackle(e),i.loop=!0,i.connect(r).connect(this.dust),i.start(),this.always.push(i),this.fixed.push(r)}),this.fixed.push(this.out,this.dryIn,this.wetIn,r,i,a,this.dust),this.farAt=e.now+12+e.rng()*20,this.deck=this.start(t,e.now+.12),this.tickedAt=e.now,this.tick()}play(e,t=0){let{m:n,deck:r}=this;if(e===r.kind)return;let i=60/ie[r.kind],a=n.now+t+.06,o=r.nextAt+Math.ceil((a-r.nextAt)/i)*i;for(let e of this.leaving)this.fade(e,.3);this.fade(r,Ce),this.leaving.push(r),this.deck=this.start(e,o),this.tick()}tick(){let{m:e,deck:t}=this,n=e.now;t.nextAt<n+.03&&(t.nextAt=n+.25);let r=n-this.tickedAt>.4;for(this.tickedAt=n;t.nextAt<n+xe;)this.write(t);t.nextAt<n+Se&&this.write(t,r?void 0:Ee),this.tape.warm(r?6:1),this.leaving=this.leaving.filter(e=>e.goneAt+.1>n||(this.drop(e),!1)),n>=this.farAt&&(this.farAt=n+45+e.rng()*75,this.farAway(n+.1))}duck(e){this.level(.35,this.m.now,.09),this.level(1,this.m.now+e,.7)}close(){let e=this.m.now;this.out.gain.cancelScheduledValues(e),this.level(0,e,.1);let t=[...this.leaving,this.deck];for(let e of t)this.fade(e,.8);this.always[0].onended=()=>{for(let e of t)this.drop(e);for(let e of[...this.always,...this.fixed])e.disconnect()};for(let t of this.always)t.stop(e+1)}level(e,t,n){this.out.gain.setTargetAtTime(e*we,t,n)}start(e,t){let n=this.m.gain(0),r=this.m.gain(0);n.connect(this.dryIn),r.connect(this.wetIn);let i={from:.45,to:1,at:t,until:t+Ce};for(let e of[n.gain,r.gain])e.setValueAtTime(i.from,t),e.linearRampToValueAtTime(i.to,i.until);return{kind:e,dry:n,wet:r,bars:[],print:null,nextAt:t,ramp:i,goneAt:1/0}}write(e,t){let{m:n}=this,r=e.print??=this.blank(this.composer.next(e.kind));if(this.tape.print(r.job,t)){e.print=null,e.bars=e.bars.filter(e=>e.at>n.now-12);for(let[t,i]of[[r.wet,e.wet],[r.dry,e.dry]]){if(e.kind===`calm`&&i===e.dry)continue;let r=n.ctx.createBufferSource();r.buffer=t,r.start(e.nextAt),e.bars.push({at:e.nextAt,source:r,free:n.voice([r],[],r,{to:i})})}e.nextAt+=r.job.bar.lengthS}}blank(e){let t=()=>this.m.ctx.createBuffer(2,Math.ceil((e.lengthS+he)*me),me),[n,r]=[t(),t()],i=e=>[e.getChannelData(0),e.getChannelData(1)];return{dry:n,wet:r,job:{bar:e,dry:i(n),wet:i(r),done:0}}}fade(e,t){let n=this.m.now,r=Math.min(e.goneAt,n+t);if(r<=n)return;let{from:i,to:a,at:o,until:s}=e.ramp,c=i+(a-i)*Math.min(1,Math.max(0,(n-o)/(s-o)));for(let t of[e.dry.gain,e.wet.gain])t.cancelScheduledValues(n),t.setValueAtTime(c,n),t.linearRampToValueAtTime(0,r);e.ramp={from:c,to:0,at:n,until:r},e.goneAt=r;for(let t of e.bars)t.source.stop(r+.02),t.at>=r&&t.free()}drop(e){for(let t of e.bars)t.free();e.dry.disconnect(),e.wet.disconnect()}farAway(e){let{m:t}=this,n=t.rng()<.5?-.6:.6;if(t.rng()<.6){let r=1900+t.rng()*500,i=2+Math.floor(t.rng()*2);for(let a=0;a<i;a++)b(t,`far`,{path:[r*1.12,r,r*1.04],lengthS:.16,level:.009,partials:[1,.05],attackS:.03},e+a*.27,{to:this.wetIn,pan:n,wet:0})}else for(let r=0;r<6;r++)v(t,r%2==0?96:101,e+r*.21,.006,{to:this.wetIn,pan:n,wet:0})}lowpass(e){let t=this.m.ctx.createBiquadFilter();return t.type=`lowpass`,t.frequency.value=e,t.Q.value=.2,t}wobble(e,t){let n=this.m.ctx.createOscillator();n.frequency.value=e;let r=this.m.gain(t);n.connect(r).connect(this.wetIn.delayTime),n.start(),this.always.push(n),this.fixed.push(r)}crackle(e){let{ctx:t,rng:n}=this.m,r=new Float32Array(Math.floor(e*me)),i=0;for(let e=0;e<r.length;e++)i+=(n()*2-1-i)*.3,r[e]=i*.004;let a=.05;for(;a<e-.05;){let e=.012+n()**4*.05,t=2*Math.PI*(900+n()*2300)/me,i=(8e-4+n()*.0015)*me,o=Math.floor(a*me);for(let n=0;n<i*6;n++)r[o+n]+=e*Math.min(1,n/8)*Math.exp(-n/i)*Math.sin(t*n);a+=n()<.3?.01+n()*.05:.08+n()*.5}let o=t.createBuffer(1,r.length,me);return o.copyToChannel(r,0),o}};function tt(e){return e.running&&e.phase!==`ready`?e.phase:`calm`}var I={title:{mode:`evening`,music:.8,fire:.75,wind:.6},consent:{mode:`evening`,music:.45,fire:.6,wind:.45},setup:{mode:`evening`,music:.45,fire:.6,wind:.4},night:{mode:`night`,music:.62,fire:.7,wind:.5},lightsOut:{mode:`lightsOut`,music:.5,fire:.45,wind:.35},morning:{mode:`morning`,music:.8,fire:.25,wind:0},guestbook:{mode:`evening`,music:.65,fire:.65,wind:.4},snowday:{mode:`evening`,music:0,fire:0,wind:.35}},L={phase:`ready`,running:!1,progress:0,remainingS:0,round:1},nt=100,rt=class{mixer;music;ambience;effects;scene=I.title;screen=null;phases=new Map;hushed=!1;duck=1;gagT=0;darkness=0;yawning=!1;birdS=2.5;studying=L;study=null;constructor(e,t){this.mixer=new g(e,t),this.music=new ne(this.mixer),this.ambience=new d(this.mixer),this.effects=new ee(this.mixer)}setScreen(e){e!==this.screen&&(e===`night`&&(this.phases.clear(),this.effects.reset()),this.screen=e,this.scene=I[e],this.birdS=2.5,this.music.setMode(this.scene.mode),this.ambience.setScene({fire:this.scene.fire,wind:this.scene.wind,morning:e===`morning`}),this.duck=1,this.darkness=0,this.mixer.buses.music.gain.setTargetAtTime(this.scene.music,this.mixer.now,.5),this.study?.close(),this.study=e===`snowday`?new F(this.mixer,tt(this.studying)):null)}setStudy(e,t){this.studying=e;let n=t?function(e,t){let n=e.now+.04;return t===`focusDone`?(y(e,53,n,.1,3,{bus:`sfx`}),y(e,60,n+.02,.085,2.8,{bus:`sfx`}),[72,77,81,84].forEach((t,r)=>v(e,t,n+.05+r*.32,.175-r*.013,{bus:`sfx`,pan:-.15+r*.1})),2):(y(e,60,n,.09,1.4,{bus:`sfx`}),v(e,72,n,.12,{bus:`sfx`,pan:-.1}),v(e,77,n+.32,.12,{bus:`sfx`,pan:.1}),1.1)}(this.mixer,t):0;n>0&&this.study?.duck(n),this.study?.play(tt(e),n)}handle(e){for(let t of e)this.effects.handle(t)}update(e,t,n){let r=e?.guests??[],i=this.screen===`night`||this.screen===`lightsOut`;this.study||this.music.update(r.length>0?r.filter(e=>e.phase===`asleep`).length/r.length:0),this.ambience.update(e,t,n);let a=i&&!!e?.frozen;if(a!==this.hushed&&(this.hushed=a,this.mixer.musicTone.frequency.setTargetAtTime(a?520:5200,this.mixer.now,.35)),i){let i=r.find(t=>t.id===e.attending),o=i?.gag??null,s=!!i&&i.mirror.surprise>.35&&t.surprise<.2;s&&!this.yawning&&this.effects.yawn(i.id),this.yawning=s;let c=o?.3:i?.copy?.65:1;c!==this.duck&&(this.duck=c,this.mixer.buses.music.gain.setTargetAtTime(this.scene.music*c,this.mixer.now,c<1?.12:.6)),o&&o.t>=.72&&this.gagT<.72&&this.effects.snicker(),this.gagT=o?o.t:0;for(let e of r)e.phase===`choosing`&&this.phases.get(e.id)===`knocking`&&this.effects.doorOpened(),e.phase===`walking`&&!a&&n>0&&this.effects.walk(e.id,e.room,e.walk,n),this.phases.set(e.id,e.phase)}let o=e?.lightsOut;if(o&&!o.chimed&&!a){let e=Math.floor(o.progress*4+.92);e>this.darkness&&e<=4&&this.effects.countdown(e-1),this.darkness=e}(this.screen===`morning`||o?.chimed&&!a)&&(this.birdS-=n,this.birdS<=0&&(this.birdS=1.6+this.mixer.rng()*4,this.effects.bird()))}},it=class{ctx=null;engine=null;settings={muted:!1,volume:.8,reducedMotion:!1};screen=`title`;study=L;sleepTimer;studyTimer;async unlock(){if(!this.ctx){if(typeof AudioContext>`u`)return;this.ctx=new AudioContext({latencyHint:`interactive`}),this.engine=new rt(this.ctx,Math.random()*1e9|0),this.engine.setStudy(this.study),this.engine.setScreen(this.screen),document.addEventListener(`visibilitychange`,()=>this.apply());let e=()=>{if(this.ctx?.state!==`running`)this.apply();else for(let t of[`pointerup`,`click`,`keydown`])window.removeEventListener(t,e)};for(let t of[`pointerup`,`click`,`keydown`])window.addEventListener(t,e)}this.apply()}setSettings(e){this.settings=e,this.apply()}setScreen(e){let t=e===`snowday`!=(this.screen===`snowday`);this.screen=e,this.engine?.setScreen(e),t&&this.apply()}setStudy(e,t){this.study=e,this.engine?.setStudy(e,this.audible?t:void 0)}handle(e){this.audible&&this.engine.handle(e)}update(e,t,n){this.audible&&this.engine.update(e,t,n)}get audible(){return this.engine!==null&&this.ctx.state===`running`&&this.level>0}get level(){if(this.settings.muted||document.hidden&&this.screen!==`snowday`)return 0;let e=Math.min(1,Math.max(0,this.settings.volume||0));return e*e}apply(){let{ctx:e,engine:t}=this;if(!e||!t)return;clearTimeout(this.sleepTimer),clearInterval(this.studyTimer);let n=this.level;t.mixer.setVolume(n),n>0&&this.screen===`snowday`&&(this.studyTimer=setInterval(()=>{this.audible&&t.study?.tick()},nt)),n>0?e.resume().catch(()=>{}):this.sleepTimer=setTimeout(()=>void e.suspend().catch(()=>{}),300)}},at=`attached`,ot=1e3,st=1001,ct=1002,lt=1003,ut=1004,dt=1005,ft=1006,pt=1007,mt=1008,ht=1009,gt=1010,_t=1011,vt=1012,yt=1013,bt=1014,xt=1015,St=1016,Ct=1017,wt=1018,Tt=1020,Et=35902,en=35899,tn=1021,nn=1022,rn=1023,an=1026,on=1027,sn=1028,cn=1029,ln=1030,un=1031,dn=1033,fn=33776,pn=33777,mn=33778,hn=33779,gn=35840,_n=35841,vn=35842,yn=35843,bn=36196,xn=37492,Sn=37496,Cn=37488,wn=37489,Tn=37490,En=37491,er=37808,tr=37809,nr=37810,rr=37811,ir=37812,ar=37813,or=37814,sr=37815,cr=37816,lr=37817,ur=37818,dr=37819,fr=37820,pr=37821,mr=36492,hr=36494,gr=36495,_r=36283,vr=36284,yr=36285,br=36286,xr=2300,Sr=2301,Cr=2302,wr=2303,Tr=2400,Er=2401,ei=2402,ti=2500,ni=3200,ri=`srgb`,ii=`srgb-linear`,ai=`linear`,oi=`srgb`,si=7680,ci=35044,li=35048,ui=2e3;function di(e){return document.createElementNS(`http://www.w3.org/1999/xhtml`,e)}var fi={};function pi(...e){let t=`THREE.`+e.shift();console.log(t,...e)}function mi(e){let t=e[0];if(typeof t==`string`&&t.startsWith(`TSL:`)){let t=e[1];t&&t.isStackTrace?e[0]+=` `+t.getLocation():e[1]=`Stack trace not available. Enable "THREE.Node.captureStackTrace" to capture stack traces.`}return e}function R(...e){e=mi(e);let t=`THREE.`+e.shift();{let n=e[0];n&&n.isStackTrace?console.warn(n.getError(t)):console.warn(t,...e)}}function z(...e){e=mi(e);let t=`THREE.`+e.shift();{let n=e[0];n&&n.isStackTrace?console.error(n.getError(t)):console.error(t,...e)}}function hi(...e){let t=e.join(` `);t in fi||(fi[t]=!0,R(...e))}var gi={0:0,2:6,4:4,3:5,1:1,6:2,7:7,5:3},_i=class{addEventListener(e,t){this._listeners===void 0&&(this._listeners={});let n=this._listeners;n[e]===void 0&&(n[e]=[]),n[e].indexOf(t)===-1&&n[e].push(t)}hasEventListener(e,t){let n=this._listeners;return n!==void 0&&n[e]!==void 0&&n[e].indexOf(t)!==-1}removeEventListener(e,t){let n=this._listeners;if(n===void 0)return;let r=n[e];if(r!==void 0){let e=r.indexOf(t);e!==-1&&r.splice(e,1)}}dispatchEvent(e){let t=this._listeners;if(t===void 0)return;let n=t[e.type];if(n!==void 0){e.target=this;let t=n.slice(0);for(let n=0,r=t.length;n<r;n++)t[n].call(this,e);e.target=null}}},vi=`00.01.02.03.04.05.06.07.08.09.0a.0b.0c.0d.0e.0f.10.11.12.13.14.15.16.17.18.19.1a.1b.1c.1d.1e.1f.20.21.22.23.24.25.26.27.28.29.2a.2b.2c.2d.2e.2f.30.31.32.33.34.35.36.37.38.39.3a.3b.3c.3d.3e.3f.40.41.42.43.44.45.46.47.48.49.4a.4b.4c.4d.4e.4f.50.51.52.53.54.55.56.57.58.59.5a.5b.5c.5d.5e.5f.60.61.62.63.64.65.66.67.68.69.6a.6b.6c.6d.6e.6f.70.71.72.73.74.75.76.77.78.79.7a.7b.7c.7d.7e.7f.80.81.82.83.84.85.86.87.88.89.8a.8b.8c.8d.8e.8f.90.91.92.93.94.95.96.97.98.99.9a.9b.9c.9d.9e.9f.a0.a1.a2.a3.a4.a5.a6.a7.a8.a9.aa.ab.ac.ad.ae.af.b0.b1.b2.b3.b4.b5.b6.b7.b8.b9.ba.bb.bc.bd.be.bf.c0.c1.c2.c3.c4.c5.c6.c7.c8.c9.ca.cb.cc.cd.ce.cf.d0.d1.d2.d3.d4.d5.d6.d7.d8.d9.da.db.dc.dd.de.df.e0.e1.e2.e3.e4.e5.e6.e7.e8.e9.ea.eb.ec.ed.ee.ef.f0.f1.f2.f3.f4.f5.f6.f7.f8.f9.fa.fb.fc.fd.fe.ff`.split(`.`),yi=1234567,bi=Math.PI/180,xi=180/Math.PI;function Si(){let e=Math.random()*0xffffffff|0,t=Math.random()*0xffffffff|0,n=Math.random()*0xffffffff|0,r=Math.random()*0xffffffff|0;return(vi[e&255]+vi[e>>8&255]+vi[e>>16&255]+vi[e>>24&255]+`-`+vi[t&255]+vi[t>>8&255]+`-`+vi[t>>16&15|64]+vi[t>>24&255]+`-`+vi[n&63|128]+vi[n>>8&255]+`-`+vi[n>>16&255]+vi[n>>24&255]+vi[r&255]+vi[r>>8&255]+vi[r>>16&255]+vi[r>>24&255]).toLowerCase()}function B(e,t,n){return Math.max(t,Math.min(n,e))}function Ci(e,t){return(e%t+t)%t}function wi(e,t,n){return(1-n)*e+n*t}function Ti(e){return 2**Math.floor(Math.log2(e))}function Ei(e){switch(e.constructor){case Uint32Array:return 0xffffffff;case Uint16Array:return 65535;case Uint8Array:case Uint8ClampedArray:return 255;case Int32Array:return 0x7fffffff;case Int16Array:return 32767;case Int8Array:return 127}}function ea(e,t){if(t.constructor===Float32Array||typeof Float16Array<`u`&&t.constructor===Float16Array)return e;let n=Ei(t);if(n===void 0)throw Error(`THREE.MathUtils: Invalid component type.`);return Math.max(e/n,-1)}function ta(e,t){if(t.constructor===Float32Array||typeof Float16Array<`u`&&t.constructor===Float16Array)return e;let n=Ei(t);if(n===void 0)throw Error(`THREE.MathUtils: Invalid component type.`);return Math.round(e*n)}var na={DEG2RAD:bi,RAD2DEG:xi,generateUUID:Si,clamp:B,euclideanModulo:Ci,mapLinear:function(e,t,n,r,i){return r+(e-t)*(i-r)/(n-t)},inverseLerp:function(e,t,n){return e===t?0:(n-e)/(t-e)},lerp:wi,damp:function(e,t,n,r){return wi(e,t,1-Math.exp(-n*r))},pingpong:function(e,t=1){return t-Math.abs(Ci(e,t*2)-t)},smoothstep:function(e,t,n){return e<=t?0:e>=n?1:(e=(e-t)/(n-t))*e*(3-2*e)},smootherstep:function(e,t,n){return e<=t?0:e>=n?1:(e=(e-t)/(n-t))*e*e*(e*(e*6-15)+10)},randInt:function(e,t){return e+Math.floor(Math.random()*(t-e+1))},randFloat:function(e,t){return e+Math.random()*(t-e)},randFloatSpread:function(e){return e*(.5-Math.random())},seededRandom:function(e){e!==void 0&&(yi=e);let t=yi+=0x6d2b79f5;return t=Math.imul(t^t>>>15,t|1),(((t^=t+Math.imul(t^t>>>7,t|61))^t>>>14)>>>0)/4294967296},degToRad:function(e){return e*bi},radToDeg:function(e){return e*xi},isPowerOfTwo:function(e){return e>0&&Number.isInteger(e)&&2**Math.round(Math.log2(e))===e},ceilPowerOfTwo:function(e){return 2**Math.ceil(Math.log2(e))},floorPowerOfTwo:Ti,setQuaternionFromProperEuler:function(e,t,n,r,i){let a=Math.cos,o=Math.sin,s=a(n/2),c=o(n/2),l=a((t+r)/2),u=o((t+r)/2),d=a((t-r)/2),f=o((t-r)/2),p=a((r-t)/2),m=o((r-t)/2);switch(i){case`XYX`:e.set(s*u,c*d,c*f,s*l);break;case`YZY`:e.set(c*f,s*u,c*d,s*l);break;case`ZXZ`:e.set(c*d,c*f,s*u,s*l);break;case`XZX`:e.set(s*u,c*m,c*p,s*l);break;case`YXY`:e.set(c*p,s*u,c*m,s*l);break;case`ZYZ`:e.set(c*m,c*p,s*u,s*l);break;default:R(`MathUtils: .setQuaternionFromProperEuler() encountered an unknown order: `+i)}},normalize:ta,denormalize:ea},V=class{static{this.prototype.isVector2=!0}constructor(e=0,t=0){this.x=e,this.y=t}get width(){return this.x}set width(e){this.x=e}get height(){return this.y}set height(e){this.y=e}set(e,t){return this.x=e,this.y=t,this}setScalar(e){return this.x=e,this.y=e,this}setX(e){return this.x=e,this}setY(e){return this.y=e,this}setComponent(e,t){switch(e){case 0:this.x=t;break;case 1:this.y=t;break;default:throw Error(`THREE.Vector2: index is out of range: `+e)}return this}getComponent(e){switch(e){case 0:return this.x;case 1:return this.y;default:throw Error(`THREE.Vector2: index is out of range: `+e)}}clone(){return new this.constructor(this.x,this.y)}copy(e){return this.x=e.x,this.y=e.y,this}add(e){return this.x+=e.x,this.y+=e.y,this}addScalar(e){return this.x+=e,this.y+=e,this}addVectors(e,t){return this.x=e.x+t.x,this.y=e.y+t.y,this}addScaledVector(e,t){return this.x+=e.x*t,this.y+=e.y*t,this}sub(e){return this.x-=e.x,this.y-=e.y,this}subScalar(e){return this.x-=e,this.y-=e,this}subVectors(e,t){return this.x=e.x-t.x,this.y=e.y-t.y,this}multiply(e){return this.x*=e.x,this.y*=e.y,this}multiplyScalar(e){return this.x*=e,this.y*=e,this}divide(e){return this.x/=e.x,this.y/=e.y,this}divideScalar(e){return this.multiplyScalar(1/e)}applyMatrix3(e){let t=this.x,n=this.y,r=e.elements;return this.x=r[0]*t+r[3]*n+r[6],this.y=r[1]*t+r[4]*n+r[7],this}min(e){return this.x=Math.min(this.x,e.x),this.y=Math.min(this.y,e.y),this}max(e){return this.x=Math.max(this.x,e.x),this.y=Math.max(this.y,e.y),this}clamp(e,t){return this.x=B(this.x,e.x,t.x),this.y=B(this.y,e.y,t.y),this}clampScalar(e,t){return this.x=B(this.x,e,t),this.y=B(this.y,e,t),this}clampLength(e,t){let n=this.length();return this.divideScalar(n||1).multiplyScalar(B(n,e,t))}floor(){return this.x=Math.floor(this.x),this.y=Math.floor(this.y),this}ceil(){return this.x=Math.ceil(this.x),this.y=Math.ceil(this.y),this}round(){return this.x=Math.round(this.x),this.y=Math.round(this.y),this}roundToZero(){return this.x=Math.trunc(this.x),this.y=Math.trunc(this.y),this}negate(){return this.x=-this.x,this.y=-this.y,this}dot(e){return this.x*e.x+this.y*e.y}cross(e){return this.x*e.y-this.y*e.x}lengthSq(){return this.x*this.x+this.y*this.y}length(){return Math.sqrt(this.x*this.x+this.y*this.y)}manhattanLength(){return Math.abs(this.x)+Math.abs(this.y)}normalize(){return this.divideScalar(this.length()||1)}angle(){return Math.atan2(-this.y,-this.x)+Math.PI}angleTo(e){let t=Math.sqrt(this.lengthSq()*e.lengthSq());if(t===0)return Math.PI/2;let n=this.dot(e)/t;return Math.acos(B(n,-1,1))}distanceTo(e){return Math.sqrt(this.distanceToSquared(e))}distanceToSquared(e){let t=this.x-e.x,n=this.y-e.y;return t*t+n*n}manhattanDistanceTo(e){return Math.abs(this.x-e.x)+Math.abs(this.y-e.y)}setLength(e){return this.normalize().multiplyScalar(e)}lerp(e,t){return this.x+=(e.x-this.x)*t,this.y+=(e.y-this.y)*t,this}lerpVectors(e,t,n){return this.x=e.x+(t.x-e.x)*n,this.y=e.y+(t.y-e.y)*n,this}equals(e){return e.x===this.x&&e.y===this.y}fromArray(e,t=0){return this.x=e[t],this.y=e[t+1],this}toArray(e=[],t=0){return e[t]=this.x,e[t+1]=this.y,e}fromBufferAttribute(e,t){return this.x=e.getX(t),this.y=e.getY(t),this}rotateAround(e,t){let n=Math.cos(t),r=Math.sin(t),i=this.x-e.x,a=this.y-e.y;return this.x=i*n-a*r+e.x,this.y=i*r+a*n+e.y,this}random(){return this.x=Math.random(),this.y=Math.random(),this}*[Symbol.iterator](){yield this.x,yield this.y}},ra=class{constructor(e=0,t=0,n=0,r=1){this.isQuaternion=!0,this._x=e,this._y=t,this._z=n,this._w=r}static slerpFlat(e,t,n,r,i,a,o){let s=n[r+0],c=n[r+1],l=n[r+2],u=n[r+3],d=i[a+0],f=i[a+1],p=i[a+2],m=i[a+3];if(u!==m||s!==d||c!==f||l!==p){let e=s*d+c*f+l*p+u*m;e<0&&(d=-d,f=-f,p=-p,m=-m,e=-e);let t=1-o;if(e<.9995){let n=Math.acos(e),r=Math.sin(n);t=Math.sin(t*n)/r,o=Math.sin(o*n)/r,s=s*t+d*o,c=c*t+f*o,l=l*t+p*o,u=u*t+m*o}else{s=s*t+d*o,c=c*t+f*o,l=l*t+p*o,u=u*t+m*o;let e=1/Math.sqrt(s*s+c*c+l*l+u*u);s*=e,c*=e,l*=e,u*=e}}e[t]=s,e[t+1]=c,e[t+2]=l,e[t+3]=u}static multiplyQuaternionsFlat(e,t,n,r,i,a){let o=n[r],s=n[r+1],c=n[r+2],l=n[r+3],u=i[a],d=i[a+1],f=i[a+2],p=i[a+3];return e[t]=o*p+l*u+s*f-c*d,e[t+1]=s*p+l*d+c*u-o*f,e[t+2]=c*p+l*f+o*d-s*u,e[t+3]=l*p-o*u-s*d-c*f,e}get x(){return this._x}set x(e){this._x=e,this._onChangeCallback()}get y(){return this._y}set y(e){this._y=e,this._onChangeCallback()}get z(){return this._z}set z(e){this._z=e,this._onChangeCallback()}get w(){return this._w}set w(e){this._w=e,this._onChangeCallback()}set(e,t,n,r){return this._x=e,this._y=t,this._z=n,this._w=r,this._onChangeCallback(),this}clone(){return new this.constructor(this._x,this._y,this._z,this._w)}copy(e){return this._x=e.x,this._y=e.y,this._z=e.z,this._w=e.w,this._onChangeCallback(),this}setFromEuler(e,t=!0){let n=e._x,r=e._y,i=e._z,a=e._order,o=Math.cos,s=Math.sin,c=o(n/2),l=o(r/2),u=o(i/2),d=s(n/2),f=s(r/2),p=s(i/2);switch(a){case`XYZ`:this._x=d*l*u+c*f*p,this._y=c*f*u-d*l*p,this._z=c*l*p+d*f*u,this._w=c*l*u-d*f*p;break;case`YXZ`:this._x=d*l*u+c*f*p,this._y=c*f*u-d*l*p,this._z=c*l*p-d*f*u,this._w=c*l*u+d*f*p;break;case`ZXY`:this._x=d*l*u-c*f*p,this._y=c*f*u+d*l*p,this._z=c*l*p+d*f*u,this._w=c*l*u-d*f*p;break;case`ZYX`:this._x=d*l*u-c*f*p,this._y=c*f*u+d*l*p,this._z=c*l*p-d*f*u,this._w=c*l*u+d*f*p;break;case`YZX`:this._x=d*l*u+c*f*p,this._y=c*f*u+d*l*p,this._z=c*l*p-d*f*u,this._w=c*l*u-d*f*p;break;case`XZY`:this._x=d*l*u-c*f*p,this._y=c*f*u-d*l*p,this._z=c*l*p+d*f*u,this._w=c*l*u+d*f*p;break;default:R(`Quaternion: .setFromEuler() encountered an unknown order: `+a)}return t===!0&&this._onChangeCallback(),this}setFromAxisAngle(e,t){let n=t/2,r=Math.sin(n);return this._x=e.x*r,this._y=e.y*r,this._z=e.z*r,this._w=Math.cos(n),this._onChangeCallback(),this}setFromRotationMatrix(e){let t=e.elements,n=t[0],r=t[4],i=t[8],a=t[1],o=t[5],s=t[9],c=t[2],l=t[6],u=t[10],d=n+o+u;if(d>0){let e=.5/Math.sqrt(d+1);this._w=.25/e,this._x=(l-s)*e,this._y=(i-c)*e,this._z=(a-r)*e}else if(n>o&&n>u){let e=2*Math.sqrt(1+n-o-u);this._w=(l-s)/e,this._x=.25*e,this._y=(r+a)/e,this._z=(i+c)/e}else if(o>u){let e=2*Math.sqrt(1+o-n-u);this._w=(i-c)/e,this._x=(r+a)/e,this._y=.25*e,this._z=(s+l)/e}else{let e=2*Math.sqrt(1+u-n-o);this._w=(a-r)/e,this._x=(i+c)/e,this._y=(s+l)/e,this._z=.25*e}return this._onChangeCallback(),this}setFromUnitVectors(e,t){let n=e.dot(t)+1;return n<1e-8?(n=0,Math.abs(e.x)>Math.abs(e.z)?(this._x=-e.y,this._y=e.x,this._z=0):(this._x=0,this._y=-e.z,this._z=e.y)):(this._x=e.y*t.z-e.z*t.y,this._y=e.z*t.x-e.x*t.z,this._z=e.x*t.y-e.y*t.x),this._w=n,this.normalize()}angleTo(e){return 2*Math.acos(Math.abs(B(this.dot(e),-1,1)))}rotateTowards(e,t){let n=this.angleTo(e);if(n===0)return this;let r=Math.min(1,t/n);return this.slerp(e,r),this}identity(){return this.set(0,0,0,1)}invert(){return this.conjugate()}conjugate(){return this._x*=-1,this._y*=-1,this._z*=-1,this._onChangeCallback(),this}dot(e){return this._x*e._x+this._y*e._y+this._z*e._z+this._w*e._w}lengthSq(){return this._x*this._x+this._y*this._y+this._z*this._z+this._w*this._w}length(){return Math.sqrt(this._x*this._x+this._y*this._y+this._z*this._z+this._w*this._w)}normalize(){let e=this.length();return e===0?(this._x=0,this._y=0,this._z=0,this._w=1):(e=1/e,this._x*=e,this._y*=e,this._z*=e,this._w*=e),this._onChangeCallback(),this}multiply(e){return this.multiplyQuaternions(this,e)}premultiply(e){return this.multiplyQuaternions(e,this)}multiplyQuaternions(e,t){let n=e._x,r=e._y,i=e._z,a=e._w,o=t._x,s=t._y,c=t._z,l=t._w;return this._x=n*l+a*o+r*c-i*s,this._y=r*l+a*s+i*o-n*c,this._z=i*l+a*c+n*s-r*o,this._w=a*l-n*o-r*s-i*c,this._onChangeCallback(),this}slerp(e,t){let n=e._x,r=e._y,i=e._z,a=e._w,o=this.dot(e);o<0&&(n=-n,r=-r,i=-i,a=-a,o=-o);let s=1-t;if(o<.9995){let e=Math.acos(o),c=Math.sin(e);s=Math.sin(s*e)/c,t=Math.sin(t*e)/c,this._x=this._x*s+n*t,this._y=this._y*s+r*t,this._z=this._z*s+i*t,this._w=this._w*s+a*t,this._onChangeCallback()}else this._x=this._x*s+n*t,this._y=this._y*s+r*t,this._z=this._z*s+i*t,this._w=this._w*s+a*t,this.normalize();return this}slerpQuaternions(e,t,n){return this.copy(e).slerp(t,n)}random(){let e=2*Math.PI*Math.random(),t=2*Math.PI*Math.random(),n=Math.random(),r=Math.sqrt(1-n),i=Math.sqrt(n);return this.set(r*Math.sin(e),r*Math.cos(e),i*Math.sin(t),i*Math.cos(t))}equals(e){return e._x===this._x&&e._y===this._y&&e._z===this._z&&e._w===this._w}fromArray(e,t=0){return this._x=e[t],this._y=e[t+1],this._z=e[t+2],this._w=e[t+3],this._onChangeCallback(),this}toArray(e=[],t=0){return e[t]=this._x,e[t+1]=this._y,e[t+2]=this._z,e[t+3]=this._w,e}fromBufferAttribute(e,t){return this._x=e.getX(t),this._y=e.getY(t),this._z=e.getZ(t),this._w=e.getW(t),this._onChangeCallback(),this}toJSON(){return this.toArray()}_onChange(e){return this._onChangeCallback=e,this}_onChangeCallback(){}*[Symbol.iterator](){yield this._x,yield this._y,yield this._z,yield this._w}},H=class{static{this.prototype.isVector3=!0}constructor(e=0,t=0,n=0){this.x=e,this.y=t,this.z=n}set(e,t,n){return n===void 0&&(n=this.z),this.x=e,this.y=t,this.z=n,this}setScalar(e){return this.x=e,this.y=e,this.z=e,this}setX(e){return this.x=e,this}setY(e){return this.y=e,this}setZ(e){return this.z=e,this}setComponent(e,t){switch(e){case 0:this.x=t;break;case 1:this.y=t;break;case 2:this.z=t;break;default:throw Error(`THREE.Vector3: index is out of range: `+e)}return this}getComponent(e){switch(e){case 0:return this.x;case 1:return this.y;case 2:return this.z;default:throw Error(`THREE.Vector3: index is out of range: `+e)}}clone(){return new this.constructor(this.x,this.y,this.z)}copy(e){return this.x=e.x,this.y=e.y,this.z=e.z,this}add(e){return this.x+=e.x,this.y+=e.y,this.z+=e.z,this}addScalar(e){return this.x+=e,this.y+=e,this.z+=e,this}addVectors(e,t){return this.x=e.x+t.x,this.y=e.y+t.y,this.z=e.z+t.z,this}addScaledVector(e,t){return this.x+=e.x*t,this.y+=e.y*t,this.z+=e.z*t,this}sub(e){return this.x-=e.x,this.y-=e.y,this.z-=e.z,this}subScalar(e){return this.x-=e,this.y-=e,this.z-=e,this}subVectors(e,t){return this.x=e.x-t.x,this.y=e.y-t.y,this.z=e.z-t.z,this}multiply(e){return this.x*=e.x,this.y*=e.y,this.z*=e.z,this}multiplyScalar(e){return this.x*=e,this.y*=e,this.z*=e,this}multiplyVectors(e,t){return this.x=e.x*t.x,this.y=e.y*t.y,this.z=e.z*t.z,this}applyEuler(e){return this.applyQuaternion(aa.setFromEuler(e))}applyAxisAngle(e,t){return this.applyQuaternion(aa.setFromAxisAngle(e,t))}applyMatrix3(e){let t=this.x,n=this.y,r=this.z,i=e.elements;return this.x=i[0]*t+i[3]*n+i[6]*r,this.y=i[1]*t+i[4]*n+i[7]*r,this.z=i[2]*t+i[5]*n+i[8]*r,this}applyNormalMatrix(e){return this.applyMatrix3(e).normalize()}applyMatrix4(e){let t=this.x,n=this.y,r=this.z,i=e.elements,a=1/(i[3]*t+i[7]*n+i[11]*r+i[15]);return this.x=(i[0]*t+i[4]*n+i[8]*r+i[12])*a,this.y=(i[1]*t+i[5]*n+i[9]*r+i[13])*a,this.z=(i[2]*t+i[6]*n+i[10]*r+i[14])*a,this}applyQuaternion(e){let t=this.x,n=this.y,r=this.z,i=e.x,a=e.y,o=e.z,s=e.w,c=2*(a*r-o*n),l=2*(o*t-i*r),u=2*(i*n-a*t);return this.x=t+s*c+a*u-o*l,this.y=n+s*l+o*c-i*u,this.z=r+s*u+i*l-a*c,this}project(e){return this.applyMatrix4(e.matrixWorldInverse).applyMatrix4(e.projectionMatrix)}unproject(e){return this.applyMatrix4(e.projectionMatrixInverse).applyMatrix4(e.matrixWorld)}transformDirection(e){let t=this.x,n=this.y,r=this.z,i=e.elements;return this.x=i[0]*t+i[4]*n+i[8]*r,this.y=i[1]*t+i[5]*n+i[9]*r,this.z=i[2]*t+i[6]*n+i[10]*r,this.normalize()}divide(e){return this.x/=e.x,this.y/=e.y,this.z/=e.z,this}divideScalar(e){return this.multiplyScalar(1/e)}min(e){return this.x=Math.min(this.x,e.x),this.y=Math.min(this.y,e.y),this.z=Math.min(this.z,e.z),this}max(e){return this.x=Math.max(this.x,e.x),this.y=Math.max(this.y,e.y),this.z=Math.max(this.z,e.z),this}clamp(e,t){return this.x=B(this.x,e.x,t.x),this.y=B(this.y,e.y,t.y),this.z=B(this.z,e.z,t.z),this}clampScalar(e,t){return this.x=B(this.x,e,t),this.y=B(this.y,e,t),this.z=B(this.z,e,t),this}clampLength(e,t){let n=this.length();return this.divideScalar(n||1).multiplyScalar(B(n,e,t))}floor(){return this.x=Math.floor(this.x),this.y=Math.floor(this.y),this.z=Math.floor(this.z),this}ceil(){return this.x=Math.ceil(this.x),this.y=Math.ceil(this.y),this.z=Math.ceil(this.z),this}round(){return this.x=Math.round(this.x),this.y=Math.round(this.y),this.z=Math.round(this.z),this}roundToZero(){return this.x=Math.trunc(this.x),this.y=Math.trunc(this.y),this.z=Math.trunc(this.z),this}negate(){return this.x=-this.x,this.y=-this.y,this.z=-this.z,this}dot(e){return this.x*e.x+this.y*e.y+this.z*e.z}lengthSq(){return this.x*this.x+this.y*this.y+this.z*this.z}length(){return Math.sqrt(this.x*this.x+this.y*this.y+this.z*this.z)}manhattanLength(){return Math.abs(this.x)+Math.abs(this.y)+Math.abs(this.z)}normalize(){return this.divideScalar(this.length()||1)}setLength(e){return this.normalize().multiplyScalar(e)}lerp(e,t){return this.x+=(e.x-this.x)*t,this.y+=(e.y-this.y)*t,this.z+=(e.z-this.z)*t,this}lerpVectors(e,t,n){return this.x=e.x+(t.x-e.x)*n,this.y=e.y+(t.y-e.y)*n,this.z=e.z+(t.z-e.z)*n,this}cross(e){return this.crossVectors(this,e)}crossVectors(e,t){let n=e.x,r=e.y,i=e.z,a=t.x,o=t.y,s=t.z;return this.x=r*s-i*o,this.y=i*a-n*s,this.z=n*o-r*a,this}projectOnVector(e){let t=e.lengthSq();if(t===0)return this.set(0,0,0);let n=e.dot(this)/t;return this.copy(e).multiplyScalar(n)}projectOnPlane(e){return ia.copy(this).projectOnVector(e),this.sub(ia)}reflect(e){return this.sub(ia.copy(e).multiplyScalar(2*this.dot(e)))}angleTo(e){let t=Math.sqrt(this.lengthSq()*e.lengthSq());if(t===0)return Math.PI/2;let n=this.dot(e)/t;return Math.acos(B(n,-1,1))}distanceTo(e){return Math.sqrt(this.distanceToSquared(e))}distanceToSquared(e){let t=this.x-e.x,n=this.y-e.y,r=this.z-e.z;return t*t+n*n+r*r}manhattanDistanceTo(e){return Math.abs(this.x-e.x)+Math.abs(this.y-e.y)+Math.abs(this.z-e.z)}setFromSpherical(e){return this.setFromSphericalCoords(e.radius,e.phi,e.theta)}setFromSphericalCoords(e,t,n){let r=Math.sin(t)*e;return this.x=r*Math.sin(n),this.y=Math.cos(t)*e,this.z=r*Math.cos(n),this}setFromCylindrical(e){return this.setFromCylindricalCoords(e.radius,e.theta,e.y)}setFromCylindricalCoords(e,t,n){return this.x=e*Math.sin(t),this.y=n,this.z=e*Math.cos(t),this}setFromMatrixPosition(e){let t=e.elements;return this.x=t[12],this.y=t[13],this.z=t[14],this}setFromMatrixScale(e){let t=this.setFromMatrixColumn(e,0).length(),n=this.setFromMatrixColumn(e,1).length(),r=this.setFromMatrixColumn(e,2).length();return this.x=t,this.y=n,this.z=r,this}setFromMatrixColumn(e,t){return this.fromArray(e.elements,t*4)}setFromMatrix3Column(e,t){return this.fromArray(e.elements,t*3)}setFromEuler(e){return this.x=e._x,this.y=e._y,this.z=e._z,this}setFromColor(e){return this.x=e.r,this.y=e.g,this.z=e.b,this}equals(e){return e.x===this.x&&e.y===this.y&&e.z===this.z}fromArray(e,t=0){return this.x=e[t],this.y=e[t+1],this.z=e[t+2],this}toArray(e=[],t=0){return e[t]=this.x,e[t+1]=this.y,e[t+2]=this.z,e}fromBufferAttribute(e,t){return this.x=e.getX(t),this.y=e.getY(t),this.z=e.getZ(t),this}random(){return this.x=Math.random(),this.y=Math.random(),this.z=Math.random(),this}randomDirection(){let e=Math.random()*Math.PI*2,t=Math.random()*2-1,n=Math.sqrt(1-t*t);return this.x=n*Math.cos(e),this.y=t,this.z=n*Math.sin(e),this}*[Symbol.iterator](){yield this.x,yield this.y,yield this.z}},ia=new H,aa=new ra,U=class{static{this.prototype.isMatrix3=!0}constructor(e,t,n,r,i,a,o,s,c){this.elements=[1,0,0,0,1,0,0,0,1],e!==void 0&&this.set(e,t,n,r,i,a,o,s,c)}set(e,t,n,r,i,a,o,s,c){let l=this.elements;return l[0]=e,l[1]=r,l[2]=o,l[3]=t,l[4]=i,l[5]=s,l[6]=n,l[7]=a,l[8]=c,this}identity(){return this.set(1,0,0,0,1,0,0,0,1),this}copy(e){let t=this.elements,n=e.elements;return t[0]=n[0],t[1]=n[1],t[2]=n[2],t[3]=n[3],t[4]=n[4],t[5]=n[5],t[6]=n[6],t[7]=n[7],t[8]=n[8],this}extractBasis(e,t,n){return e.setFromMatrix3Column(this,0),t.setFromMatrix3Column(this,1),n.setFromMatrix3Column(this,2),this}setFromMatrix4(e){let t=e.elements;return this.set(t[0],t[4],t[8],t[1],t[5],t[9],t[2],t[6],t[10]),this}multiply(e){return this.multiplyMatrices(this,e)}premultiply(e){return this.multiplyMatrices(e,this)}multiplyMatrices(e,t){let n=e.elements,r=t.elements,i=this.elements,a=n[0],o=n[3],s=n[6],c=n[1],l=n[4],u=n[7],d=n[2],f=n[5],p=n[8],m=r[0],h=r[3],g=r[6],_=r[1],v=r[4],y=r[7],b=r[2],x=r[5],S=r[8];return i[0]=a*m+o*_+s*b,i[3]=a*h+o*v+s*x,i[6]=a*g+o*y+s*S,i[1]=c*m+l*_+u*b,i[4]=c*h+l*v+u*x,i[7]=c*g+l*y+u*S,i[2]=d*m+f*_+p*b,i[5]=d*h+f*v+p*x,i[8]=d*g+f*y+p*S,this}multiplyScalar(e){let t=this.elements;return t[0]*=e,t[3]*=e,t[6]*=e,t[1]*=e,t[4]*=e,t[7]*=e,t[2]*=e,t[5]*=e,t[8]*=e,this}determinant(){let e=this.elements,t=e[0],n=e[1],r=e[2],i=e[3],a=e[4],o=e[5],s=e[6],c=e[7],l=e[8];return t*a*l-t*o*c-n*i*l+n*o*s+r*i*c-r*a*s}invert(){let e=this.elements,t=e[0],n=e[1],r=e[2],i=e[3],a=e[4],o=e[5],s=e[6],c=e[7],l=e[8],u=l*a-o*c,d=o*s-l*i,f=c*i-a*s,p=t*u+n*d+r*f;if(p===0)return this.set(0,0,0,0,0,0,0,0,0);let m=1/p;return e[0]=u*m,e[1]=(r*c-l*n)*m,e[2]=(o*n-r*a)*m,e[3]=d*m,e[4]=(l*t-r*s)*m,e[5]=(r*i-o*t)*m,e[6]=f*m,e[7]=(n*s-c*t)*m,e[8]=(a*t-n*i)*m,this}transpose(){let e,t=this.elements;return e=t[1],t[1]=t[3],t[3]=e,e=t[2],t[2]=t[6],t[6]=e,e=t[5],t[5]=t[7],t[7]=e,this}getNormalMatrix(e){return this.setFromMatrix4(e).invert().transpose()}transposeIntoArray(e){let t=this.elements;return e[0]=t[0],e[1]=t[3],e[2]=t[6],e[3]=t[1],e[4]=t[4],e[5]=t[7],e[6]=t[2],e[7]=t[5],e[8]=t[8],this}setUvTransform(e,t,n,r,i,a,o){let s=Math.cos(i),c=Math.sin(i);return this.set(n*s,n*c,-n*(s*a+c*o)+a+e,-r*c,r*s,-r*(-c*a+s*o)+o+t,0,0,1),this}scale(e,t){return hi(`Matrix3: .scale() is deprecated. Use .makeScale() instead.`),this.premultiply(oa.makeScale(e,t)),this}rotate(e){return hi(`Matrix3: .rotate() is deprecated. Use .makeRotation() instead.`),this.premultiply(oa.makeRotation(-e)),this}translate(e,t){return hi(`Matrix3: .translate() is deprecated. Use .makeTranslation() instead.`),this.premultiply(oa.makeTranslation(e,t)),this}makeTranslation(e,t){return e.isVector2?this.set(1,0,e.x,0,1,e.y,0,0,1):this.set(1,0,e,0,1,t,0,0,1),this}makeRotation(e){let t=Math.cos(e),n=Math.sin(e);return this.set(t,-n,0,n,t,0,0,0,1),this}makeScale(e,t){return this.set(e,0,0,0,t,0,0,0,1),this}equals(e){let t=this.elements,n=e.elements;for(let e=0;e<9;e++)if(t[e]!==n[e])return!1;return!0}fromArray(e,t=0){for(let n=0;n<9;n++)this.elements[n]=e[n+t];return this}toArray(e=[],t=0){let n=this.elements;return e[t]=n[0],e[t+1]=n[1],e[t+2]=n[2],e[t+3]=n[3],e[t+4]=n[4],e[t+5]=n[5],e[t+6]=n[6],e[t+7]=n[7],e[t+8]=n[8],e}clone(){return new this.constructor().fromArray(this.elements)}},oa=new U,sa=new U().set(.4123908,.3575843,.1804808,.212639,.7151687,.0721923,.0193308,.1191948,.9505322),ca=new U().set(3.2409699,-1.5373832,-.4986108,-.9692436,1.8759675,.0415551,.0556301,-.203977,1.0569715),la=function(){let e={enabled:!0,workingColorSpace:ii,spaces:{},convert:function(e,t,n){return this.enabled===!1||t===n||!t||!n||(this.spaces[t].transfer===`srgb`&&(e.r=ua(e.r),e.g=ua(e.g),e.b=ua(e.b)),this.spaces[t].primaries!==this.spaces[n].primaries&&(e.applyMatrix3(this.spaces[t].toXYZ),e.applyMatrix3(this.spaces[n].fromXYZ)),this.spaces[n].transfer===`srgb`&&(e.r=da(e.r),e.g=da(e.g),e.b=da(e.b))),e},workingToColorSpace:function(e,t){return this.convert(e,this.workingColorSpace,t)},colorSpaceToWorking:function(e,t){return this.convert(e,t,this.workingColorSpace)},getPrimaries:function(e){return this.spaces[e].primaries},getTransfer:function(e){return e===``?ai:this.spaces[e].transfer},getToneMappingMode:function(e){return this.spaces[e].outputColorSpaceConfig.toneMappingMode||`standard`},getLuminanceCoefficients:function(e,t=this.workingColorSpace){return e.fromArray(this.spaces[t].luminanceCoefficients)},define:function(e){Object.assign(this.spaces,e)},_getMatrix:function(e,t,n){return e.copy(this.spaces[n].fromXYZ).multiply(this.spaces[t].toXYZ)},_getDrawingBufferColorSpace:function(e){return this.spaces[e].outputColorSpaceConfig.drawingBufferColorSpace},_getUnpackColorSpace:function(e=this.workingColorSpace){return this.spaces[e].workingColorSpaceConfig.unpackColorSpace}},t=[.64,.33,.3,.6,.15,.06],n=[.2126,.7152,.0722],r=[.3127,.329];return e.define({[ii]:{primaries:t,whitePoint:r,transfer:ai,toXYZ:sa,fromXYZ:ca,luminanceCoefficients:n,workingColorSpaceConfig:{unpackColorSpace:ri},outputColorSpaceConfig:{drawingBufferColorSpace:ri}},[ri]:{primaries:t,whitePoint:r,transfer:oi,toXYZ:sa,fromXYZ:ca,luminanceCoefficients:n,outputColorSpaceConfig:{drawingBufferColorSpace:ri}}}),e}();function ua(e){return e<.04045?e*.0773993808:(e*.9478672986+.0521327014)**2.4}function da(e){return e<.0031308?e*12.92:1.055*e**.41666-.055}var fa,pa=class{static getDataURL(e,t=`image/png`){if(/^data:/i.test(e.src)||typeof HTMLCanvasElement>`u`)return e.src;let n;if(e instanceof HTMLCanvasElement)n=e;else{fa===void 0&&(fa=di(`canvas`)),fa.width=e.width,fa.height=e.height;let t=fa.getContext(`2d`);e instanceof ImageData?t.putImageData(e,0,0):t.drawImage(e,0,0,e.width,e.height),n=fa}return n.toDataURL(t)}static sRGBToLinear(e){if(typeof HTMLImageElement<`u`&&e instanceof HTMLImageElement||typeof HTMLCanvasElement<`u`&&e instanceof HTMLCanvasElement||typeof ImageBitmap<`u`&&e instanceof ImageBitmap){let t=di(`canvas`);t.width=e.width,t.height=e.height;let n=t.getContext(`2d`);n.drawImage(e,0,0,e.width,e.height);let r=n.getImageData(0,0,e.width,e.height),i=r.data;for(let e=0;e<i.length;e++)i[e]=ua(i[e]/255)*255;return n.putImageData(r,0,0),t}if(e.data){let t=e.data.slice(0);for(let e=0;e<t.length;e++)t instanceof Uint8Array||t instanceof Uint8ClampedArray?t[e]=Math.floor(ua(t[e]/255)*255):t[e]=ua(t[e]);return{data:t,width:e.width,height:e.height}}return R(`ImageUtils.sRGBToLinear(): Unsupported image type. No color space conversion applied.`),e}},ma=0,ha=class{constructor(e=null){this.isTextureSource=!0,Object.defineProperty(this,"id",{value:ma++}),this.uuid=Si(),this.data=e,this.dataReady=!0,this.version=0}getSize(e){let t=this.data;return typeof HTMLVideoElement<`u`&&t instanceof HTMLVideoElement?e.set(t.videoWidth,t.videoHeight,0):typeof VideoFrame<`u`&&t instanceof VideoFrame?e.set(t.displayWidth,t.displayHeight,0):t===null?e.set(0,0,0):e.set(t.width||0,t.height||0,t.depth||0),e}set needsUpdate(e){e===!0&&this.version++}toJSON(e){let t=e===void 0||typeof e==`string`;if(!t&&e.images[this.uuid]!==void 0)return e.images[this.uuid];let n={uuid:this.uuid,url:``},r=this.data;if(r!==null){let e;if(Array.isArray(r)){e=[];for(let t=0,n=r.length;t<n;t++)r[t].isDataTexture?e.push(ga(r[t].image)):e.push(ga(r[t]))}else e=ga(r);n.url=e}return t||(e.images[this.uuid]=n),n}};function ga(e){return typeof HTMLImageElement<`u`&&e instanceof HTMLImageElement||typeof HTMLCanvasElement<`u`&&e instanceof HTMLCanvasElement||typeof ImageBitmap<`u`&&e instanceof ImageBitmap?pa.getDataURL(e):e.data?{data:Array.from(e.data),width:e.width,height:e.height,type:e.data.constructor.name}:(R(`Texture: Unable to serialize Texture.`),{})}var _a=0,va=new H,ya=class e extends _i{constructor(t=e.DEFAULT_IMAGE,n=e.DEFAULT_MAPPING,r=st,i=st,a=ft,o=mt,s=rn,c=ht,l=e.DEFAULT_ANISOTROPY,u=``){super(),this.isTexture=!0,Object.defineProperty(this,"id",{value:_a++}),this.uuid=Si(),this.name=``,this.source=new ha(t),this.mipmaps=[],this.mapping=n,this.channel=0,this.wrapS=r,this.wrapT=i,this.magFilter=a,this.minFilter=o,this.anisotropy=l,this.format=s,this.internalFormat=null,this.type=c,this.offset=new V(0,0),this.repeat=new V(1,1),this.center=new V(0,0),this.rotation=0,this.matrixAutoUpdate=!0,this.matrix=new U,this.generateMipmaps=!0,this.mipmapsAutoUpdate=!0,this.premultiplyAlpha=!1,this.flipY=!0,this.unpackAlignment=4,this.colorSpace=u,this.userData={},this.updateRanges=[],this.version=0,this.onUpdate=null,this.renderTarget=null,this.isRenderTargetTexture=!1,this.isArrayTexture=!!(t&&t.depth&&t.depth>1),this.pmremVersion=0,this.isPMREMTexture=!1,this.normalized=!1}get width(){return this.source.getSize(va).x}get height(){return this.source.getSize(va).y}get depth(){return this.source.getSize(va).z}get image(){return this.source.data}set image(e){this.source.data=e}updateMatrix(){this.matrix.setUvTransform(this.offset.x,this.offset.y,this.repeat.x,this.repeat.y,this.rotation,this.center.x,this.center.y)}addUpdateRange(e,t){this.updateRanges.push({start:e,count:t})}clearUpdateRanges(){this.updateRanges.length=0}clone(){return new this.constructor().copy(this)}copy(e){return this.name=e.name,this.source=e.source,this.mipmaps=e.mipmaps.slice(0),this.mapping=e.mapping,this.channel=e.channel,this.wrapS=e.wrapS,this.wrapT=e.wrapT,this.magFilter=e.magFilter,this.minFilter=e.minFilter,this.anisotropy=e.anisotropy,this.format=e.format,this.internalFormat=e.internalFormat,this.type=e.type,this.normalized=e.normalized,this.offset.copy(e.offset),this.repeat.copy(e.repeat),this.center.copy(e.center),this.rotation=e.rotation,this.matrixAutoUpdate=e.matrixAutoUpdate,this.matrix.copy(e.matrix),this.generateMipmaps=e.generateMipmaps,this.mipmapsAutoUpdate=e.mipmapsAutoUpdate,this.premultiplyAlpha=e.premultiplyAlpha,this.flipY=e.flipY,this.unpackAlignment=e.unpackAlignment,this.colorSpace=e.colorSpace,this.renderTarget=e.renderTarget,this.isRenderTargetTexture=e.isRenderTargetTexture,this.isPMREMTexture=e.isPMREMTexture,this.isArrayTexture=e.isArrayTexture,this.userData=JSON.parse(JSON.stringify(e.userData)),this.needsUpdate=!0,this}setValues(e){for(let t in e){let n=e[t];if(n===void 0){R(`Texture.setValues(): parameter '${t}' has value of undefined.`);continue}let r=this[t];r===void 0?R(`Texture.setValues(): property '${t}' does not exist.`):r&&n&&r.isVector2&&n.isVector2||r&&n&&r.isVector3&&n.isVector3||r&&n&&r.isMatrix3&&n.isMatrix3?r.copy(n):this[t]=n}}toJSON(e){let t=e===void 0||typeof e==`string`;if(!t&&e.textures[this.uuid]!==void 0)return e.textures[this.uuid];let n={metadata:{version:4.7,type:`Texture`,generator:`Texture.toJSON`},uuid:this.uuid,name:this.name,image:this.source.toJSON(e).uuid,mapping:this.mapping,channel:this.channel,repeat:[this.repeat.x,this.repeat.y],offset:[this.offset.x,this.offset.y],center:[this.center.x,this.center.y],rotation:this.rotation,wrap:[this.wrapS,this.wrapT],format:this.format,internalFormat:this.internalFormat,type:this.type,normalized:this.normalized,colorSpace:this.colorSpace,minFilter:this.minFilter,magFilter:this.magFilter,anisotropy:this.anisotropy,flipY:this.flipY,generateMipmaps:this.generateMipmaps,mipmapsAutoUpdate:this.mipmapsAutoUpdate,premultiplyAlpha:this.premultiplyAlpha,unpackAlignment:this.unpackAlignment};return Object.keys(this.userData).length>0&&(n.userData=this.userData),t||(e.textures[this.uuid]=n),n}dispose(){this.dispatchEvent({type:`dispose`})}transformUv(e){if(this.mapping!==300)return e;if(e.applyMatrix3(this.matrix),e.x<0||e.x>1)switch(this.wrapS){case ot:e.x-=Math.floor(e.x);break;case st:e.x=e.x<0?0:1;break;case ct:Math.abs(Math.floor(e.x)%2)===1?e.x=Math.ceil(e.x)-e.x:e.x-=Math.floor(e.x)}if(e.y<0||e.y>1)switch(this.wrapT){case ot:e.y-=Math.floor(e.y);break;case st:e.y=e.y<0?0:1;break;case ct:Math.abs(Math.floor(e.y)%2)===1?e.y=Math.ceil(e.y)-e.y:e.y-=Math.floor(e.y)}return this.flipY&&(e.y=1-e.y),e}set needsUpdate(e){e===!0&&(this.version++,this.source.needsUpdate=!0)}set needsPMREMUpdate(e){e===!0&&this.pmremVersion++}};ya.DEFAULT_IMAGE=null,ya.DEFAULT_MAPPING=300,ya.DEFAULT_ANISOTROPY=1;var ba=class{static{this.prototype.isVector4=!0}constructor(e=0,t=0,n=0,r=1){this.x=e,this.y=t,this.z=n,this.w=r}get width(){return this.z}set width(e){this.z=e}get height(){return this.w}set height(e){this.w=e}set(e,t,n,r){return this.x=e,this.y=t,this.z=n,this.w=r,this}setScalar(e){return this.x=e,this.y=e,this.z=e,this.w=e,this}setX(e){return this.x=e,this}setY(e){return this.y=e,this}setZ(e){return this.z=e,this}setW(e){return this.w=e,this}setComponent(e,t){switch(e){case 0:this.x=t;break;case 1:this.y=t;break;case 2:this.z=t;break;case 3:this.w=t;break;default:throw Error(`THREE.Vector4: index is out of range: `+e)}return this}getComponent(e){switch(e){case 0:return this.x;case 1:return this.y;case 2:return this.z;case 3:return this.w;default:throw Error(`THREE.Vector4: index is out of range: `+e)}}clone(){return new this.constructor(this.x,this.y,this.z,this.w)}copy(e){return this.x=e.x,this.y=e.y,this.z=e.z,this.w=e.w===void 0?1:e.w,this}add(e){return this.x+=e.x,this.y+=e.y,this.z+=e.z,this.w+=e.w,this}addScalar(e){return this.x+=e,this.y+=e,this.z+=e,this.w+=e,this}addVectors(e,t){return this.x=e.x+t.x,this.y=e.y+t.y,this.z=e.z+t.z,this.w=e.w+t.w,this}addScaledVector(e,t){return this.x+=e.x*t,this.y+=e.y*t,this.z+=e.z*t,this.w+=e.w*t,this}sub(e){return this.x-=e.x,this.y-=e.y,this.z-=e.z,this.w-=e.w,this}subScalar(e){return this.x-=e,this.y-=e,this.z-=e,this.w-=e,this}subVectors(e,t){return this.x=e.x-t.x,this.y=e.y-t.y,this.z=e.z-t.z,this.w=e.w-t.w,this}multiply(e){return this.x*=e.x,this.y*=e.y,this.z*=e.z,this.w*=e.w,this}multiplyScalar(e){return this.x*=e,this.y*=e,this.z*=e,this.w*=e,this}applyMatrix4(e){let t=this.x,n=this.y,r=this.z,i=this.w,a=e.elements;return this.x=a[0]*t+a[4]*n+a[8]*r+a[12]*i,this.y=a[1]*t+a[5]*n+a[9]*r+a[13]*i,this.z=a[2]*t+a[6]*n+a[10]*r+a[14]*i,this.w=a[3]*t+a[7]*n+a[11]*r+a[15]*i,this}divide(e){return this.x/=e.x,this.y/=e.y,this.z/=e.z,this.w/=e.w,this}divideScalar(e){return this.multiplyScalar(1/e)}setAxisAngleFromQuaternion(e){let t=B(e.w,-1,1);this.w=2*Math.acos(t);let n=Math.sqrt(1-t*t);return n<1e-4?(this.x=1,this.y=0,this.z=0):(this.x=e.x/n,this.y=e.y/n,this.z=e.z/n),this}setAxisAngleFromRotationMatrix(e){let t,n,r,i,a=e.elements,o=a[0],s=a[4],c=a[8],l=a[1],u=a[5],d=a[9],f=a[2],p=a[6],m=a[10];if(Math.abs(s-l)<.01&&Math.abs(c-f)<.01&&Math.abs(d-p)<.01){if(Math.abs(s+l)<.1&&Math.abs(c+f)<.1&&Math.abs(d+p)<.1&&Math.abs(o+u+m-3)<.1)return this.set(1,0,0,0),this;t=Math.PI;let e=(o+1)/2,a=(u+1)/2,h=(m+1)/2,g=(s+l)/4,_=(c+f)/4,v=(d+p)/4;return e>a&&e>h?e<.01?(n=0,i=r=.707106781):(n=Math.sqrt(e),r=g/n,i=_/n):a>h?a<.01?(n=.707106781,r=0,i=.707106781):(r=Math.sqrt(a),n=g/r,i=v/r):h<.01?(r=n=.707106781,i=0):(i=Math.sqrt(h),n=_/i,r=v/i),this.set(n,r,i,t),this}let h=Math.sqrt((p-d)*(p-d)+(c-f)*(c-f)+(l-s)*(l-s));return Math.abs(h)<.001&&(h=1),this.x=(p-d)/h,this.y=(c-f)/h,this.z=(l-s)/h,this.w=Math.acos((o+u+m-1)/2),this}setFromMatrixPosition(e){let t=e.elements;return this.x=t[12],this.y=t[13],this.z=t[14],this.w=t[15],this}min(e){return this.x=Math.min(this.x,e.x),this.y=Math.min(this.y,e.y),this.z=Math.min(this.z,e.z),this.w=Math.min(this.w,e.w),this}max(e){return this.x=Math.max(this.x,e.x),this.y=Math.max(this.y,e.y),this.z=Math.max(this.z,e.z),this.w=Math.max(this.w,e.w),this}clamp(e,t){return this.x=B(this.x,e.x,t.x),this.y=B(this.y,e.y,t.y),this.z=B(this.z,e.z,t.z),this.w=B(this.w,e.w,t.w),this}clampScalar(e,t){return this.x=B(this.x,e,t),this.y=B(this.y,e,t),this.z=B(this.z,e,t),this.w=B(this.w,e,t),this}clampLength(e,t){let n=this.length();return this.divideScalar(n||1).multiplyScalar(B(n,e,t))}floor(){return this.x=Math.floor(this.x),this.y=Math.floor(this.y),this.z=Math.floor(this.z),this.w=Math.floor(this.w),this}ceil(){return this.x=Math.ceil(this.x),this.y=Math.ceil(this.y),this.z=Math.ceil(this.z),this.w=Math.ceil(this.w),this}round(){return this.x=Math.round(this.x),this.y=Math.round(this.y),this.z=Math.round(this.z),this.w=Math.round(this.w),this}roundToZero(){return this.x=Math.trunc(this.x),this.y=Math.trunc(this.y),this.z=Math.trunc(this.z),this.w=Math.trunc(this.w),this}negate(){return this.x=-this.x,this.y=-this.y,this.z=-this.z,this.w=-this.w,this}dot(e){return this.x*e.x+this.y*e.y+this.z*e.z+this.w*e.w}lengthSq(){return this.x*this.x+this.y*this.y+this.z*this.z+this.w*this.w}length(){return Math.sqrt(this.x*this.x+this.y*this.y+this.z*this.z+this.w*this.w)}manhattanLength(){return Math.abs(this.x)+Math.abs(this.y)+Math.abs(this.z)+Math.abs(this.w)}normalize(){return this.divideScalar(this.length()||1)}setLength(e){return this.normalize().multiplyScalar(e)}lerp(e,t){return this.x+=(e.x-this.x)*t,this.y+=(e.y-this.y)*t,this.z+=(e.z-this.z)*t,this.w+=(e.w-this.w)*t,this}lerpVectors(e,t,n){return this.x=e.x+(t.x-e.x)*n,this.y=e.y+(t.y-e.y)*n,this.z=e.z+(t.z-e.z)*n,this.w=e.w+(t.w-e.w)*n,this}equals(e){return e.x===this.x&&e.y===this.y&&e.z===this.z&&e.w===this.w}fromArray(e,t=0){return this.x=e[t],this.y=e[t+1],this.z=e[t+2],this.w=e[t+3],this}toArray(e=[],t=0){return e[t]=this.x,e[t+1]=this.y,e[t+2]=this.z,e[t+3]=this.w,e}fromBufferAttribute(e,t){return this.x=e.getX(t),this.y=e.getY(t),this.z=e.getZ(t),this.w=e.getW(t),this}random(){return this.x=Math.random(),this.y=Math.random(),this.z=Math.random(),this.w=Math.random(),this}*[Symbol.iterator](){yield this.x,yield this.y,yield this.z,yield this.w}},xa=class extends _i{constructor(e=1,t=1,n={}){super(),n=Object.assign({generateMipmaps:!1,internalFormat:null,minFilter:ft,depthBuffer:!0,stencilBuffer:!1,resolveColorBuffer:!0,resolveDepthBuffer:!0,resolveStencilBuffer:!0,storeMultisampledColorBuffer:!0,storeMultisampledDepthBuffer:!0,storeMultisampledStencilBuffer:!0,depthTexture:null,samples:0,count:1,depth:1,multiview:!1,useArrayDepthTexture:!1},n),this.isRenderTarget=!0,this.width=e,this.height=t,this.depth=n.depth,this.scissor=new ba(0,0,e,t),this.scissorTest=!1,this.viewport=new ba(0,0,e,t),this.textures=[];let r=n.count;for(let i=0;i<r;i++)this.textures[i]=new ya({width:e,height:t,depth:n.depth}),this.textures[i].isRenderTargetTexture=!0,this.textures[i].renderTarget=this;this._setTextureOptions(n),this.depthBuffer=n.depthBuffer,this.stencilBuffer=n.stencilBuffer,this.resolveColorBuffer=n.resolveColorBuffer,this.resolveDepthBuffer=n.resolveDepthBuffer,this.resolveStencilBuffer=n.resolveStencilBuffer,this.storeMultisampledColorBuffer=n.storeMultisampledColorBuffer,this.storeMultisampledDepthBuffer=n.storeMultisampledDepthBuffer,this.storeMultisampledStencilBuffer=n.storeMultisampledStencilBuffer,this._depthTexture=null,this.depthTexture=n.depthTexture,this.samples=n.samples,this.multiview=n.multiview,this.useArrayDepthTexture=n.useArrayDepthTexture}_setTextureOptions(e={}){let t={minFilter:ft,generateMipmaps:!1,flipY:!1,internalFormat:null};e.mapping!==void 0&&(t.mapping=e.mapping),e.wrapS!==void 0&&(t.wrapS=e.wrapS),e.wrapT!==void 0&&(t.wrapT=e.wrapT),e.wrapR!==void 0&&(t.wrapR=e.wrapR),e.magFilter!==void 0&&(t.magFilter=e.magFilter),e.minFilter!==void 0&&(t.minFilter=e.minFilter),e.format!==void 0&&(t.format=e.format),e.type!==void 0&&(t.type=e.type),e.anisotropy!==void 0&&(t.anisotropy=e.anisotropy),e.colorSpace!==void 0&&(t.colorSpace=e.colorSpace),e.flipY!==void 0&&(t.flipY=e.flipY),e.generateMipmaps!==void 0&&(t.generateMipmaps=e.generateMipmaps),e.mipmapsAutoUpdate!==void 0&&(t.mipmapsAutoUpdate=e.mipmapsAutoUpdate),e.internalFormat!==void 0&&(t.internalFormat=e.internalFormat);for(let e=0;e<this.textures.length;e++)this.textures[e].setValues(t)}get texture(){return this.textures[0]}set texture(e){this.textures[0]=e}set depthTexture(e){this._depthTexture!==null&&this._depthTexture.renderTarget===this&&(this._depthTexture.renderTarget=null),e!==null&&e.renderTarget===null&&(e.renderTarget=this),this._depthTexture=e}get depthTexture(){return this._depthTexture}setSize(e,t,n=1){if(this.width!==e||this.height!==t||this.depth!==n){this.width=e,this.height=t,this.depth=n;for(let r=0,i=this.textures.length;r<i;r++){let i=this.textures[r],a=i.images?i.images[0]:i.image;a.width=e,a.height=t,a.depth=n,i.isData3DTexture!==!0&&(i.isArrayTexture=a.depth>1)}let r=this._depthTexture;this.textures.length===0&&r!==null&&r.renderTarget===this&&(r.image.width=e,r.image.height=t,r.image.depth=n),this.dispose()}this.viewport.set(0,0,e,t),this.scissor.set(0,0,e,t)}clone(){return new this.constructor().copy(this)}copy(e){this.width=e.width,this.height=e.height,this.depth=e.depth,this.scissor.copy(e.scissor),this.scissorTest=e.scissorTest,this.viewport.copy(e.viewport),this.textures.length=0;for(let t=0,n=e.textures.length;t<n;t++){this.textures[t]=e.textures[t].clone(),this.textures[t].isRenderTargetTexture=!0,this.textures[t].renderTarget=this;let n=Object.assign({},e.textures[t].image);this.textures[t].source=new ha(n)}if(this.depthBuffer=e.depthBuffer,this.stencilBuffer=e.stencilBuffer,this.resolveColorBuffer=e.resolveColorBuffer,this.resolveDepthBuffer=e.resolveDepthBuffer,this.resolveStencilBuffer=e.resolveStencilBuffer,this.storeMultisampledColorBuffer=e.storeMultisampledColorBuffer,this.storeMultisampledDepthBuffer=e.storeMultisampledDepthBuffer,this.storeMultisampledStencilBuffer=e.storeMultisampledStencilBuffer,e.depthTexture!==null){if(e.depthTexture.renderTarget===e){let t=e.depthTexture.clone();t.renderTarget=null,this.depthTexture=t}else this.depthTexture=e.depthTexture}else this.depthTexture=null;return this.samples=e.samples,this.multiview=e.multiview,this.useArrayDepthTexture=e.useArrayDepthTexture,this}dispose(){this.dispatchEvent({type:`dispose`})}},Sa=class extends xa{constructor(e=1,t=1,n={}){super(e,t,n),this.isWebGLRenderTarget=!0}},Ca=class extends ya{constructor(e=null,t=1,n=1,r=1){super(null),this.isDataArrayTexture=!0,this.image={data:e,width:t,height:n,depth:r},this.magFilter=lt,this.minFilter=lt,this.wrapR=st,this.generateMipmaps=!1,this.flipY=!1,this.unpackAlignment=1,this.layerUpdates=new Set}copy(e){return super.copy(e),this.wrapR=e.wrapR,this}addLayerUpdate(e){this.layerUpdates.add(e)}clearLayerUpdates(){this.layerUpdates.clear()}},wa=class extends ya{constructor(e=null,t=1,n=1,r=1){super(null),this.isData3DTexture=!0,this.image={data:e,width:t,height:n,depth:r},this.magFilter=lt,this.minFilter=lt,this.wrapR=st,this.generateMipmaps=!1,this.flipY=!1,this.unpackAlignment=1}copy(e){return super.copy(e),this.wrapR=e.wrapR,this}},W=class e{static{this.prototype.isMatrix4=!0}constructor(e,t,n,r,i,a,o,s,c,l,u,d,f,p,m,h){this.elements=[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1],e!==void 0&&this.set(e,t,n,r,i,a,o,s,c,l,u,d,f,p,m,h)}set(e,t,n,r,i,a,o,s,c,l,u,d,f,p,m,h){let g=this.elements;return g[0]=e,g[4]=t,g[8]=n,g[12]=r,g[1]=i,g[5]=a,g[9]=o,g[13]=s,g[2]=c,g[6]=l,g[10]=u,g[14]=d,g[3]=f,g[7]=p,g[11]=m,g[15]=h,this}identity(){return this.set(1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1),this}clone(){return new e().fromArray(this.elements)}copy(e){let t=this.elements,n=e.elements;return t[0]=n[0],t[1]=n[1],t[2]=n[2],t[3]=n[3],t[4]=n[4],t[5]=n[5],t[6]=n[6],t[7]=n[7],t[8]=n[8],t[9]=n[9],t[10]=n[10],t[11]=n[11],t[12]=n[12],t[13]=n[13],t[14]=n[14],t[15]=n[15],this}copyPosition(e){let t=this.elements,n=e.elements;return t[12]=n[12],t[13]=n[13],t[14]=n[14],this}setFromMatrix3(e){let t=e.elements;return this.set(t[0],t[3],t[6],0,t[1],t[4],t[7],0,t[2],t[5],t[8],0,0,0,0,1),this}extractBasis(e,t,n){return this.determinantAffine()===0?(e.set(1,0,0),t.set(0,1,0),n.set(0,0,1)):(e.setFromMatrixColumn(this,0),t.setFromMatrixColumn(this,1),n.setFromMatrixColumn(this,2)),this}makeBasis(e,t,n){return this.set(e.x,t.x,n.x,0,e.y,t.y,n.y,0,e.z,t.z,n.z,0,0,0,0,1),this}extractRotation(e){if(e.determinantAffine()===0)return this.identity();let t=this.elements,n=e.elements,r=1/Ta.setFromMatrixColumn(e,0).length(),i=1/Ta.setFromMatrixColumn(e,1).length(),a=1/Ta.setFromMatrixColumn(e,2).length();return t[0]=n[0]*r,t[1]=n[1]*r,t[2]=n[2]*r,t[3]=0,t[4]=n[4]*i,t[5]=n[5]*i,t[6]=n[6]*i,t[7]=0,t[8]=n[8]*a,t[9]=n[9]*a,t[10]=n[10]*a,t[11]=0,t[12]=0,t[13]=0,t[14]=0,t[15]=1,this}makeRotationFromEuler(e){let t=this.elements,n=e.x,r=e.y,i=e.z,a=Math.cos(n),o=Math.sin(n),s=Math.cos(r),c=Math.sin(r),l=Math.cos(i),u=Math.sin(i);if(e.order===`XYZ`){let e=a*l,n=a*u,r=o*l,i=o*u;t[0]=s*l,t[4]=-s*u,t[8]=c,t[1]=n+r*c,t[5]=e-i*c,t[9]=-o*s,t[2]=i-e*c,t[6]=r+n*c,t[10]=a*s}else if(e.order===`YXZ`){let e=s*l,n=s*u,r=c*l,i=c*u;t[0]=e+i*o,t[4]=r*o-n,t[8]=a*c,t[1]=a*u,t[5]=a*l,t[9]=-o,t[2]=n*o-r,t[6]=i+e*o,t[10]=a*s}else if(e.order===`ZXY`){let e=s*l,n=s*u,r=c*l,i=c*u;t[0]=e-i*o,t[4]=-a*u,t[8]=r+n*o,t[1]=n+r*o,t[5]=a*l,t[9]=i-e*o,t[2]=-a*c,t[6]=o,t[10]=a*s}else if(e.order===`ZYX`){let e=a*l,n=a*u,r=o*l,i=o*u;t[0]=s*l,t[4]=r*c-n,t[8]=e*c+i,t[1]=s*u,t[5]=i*c+e,t[9]=n*c-r,t[2]=-c,t[6]=o*s,t[10]=a*s}else if(e.order===`YZX`){let e=a*s,n=a*c,r=o*s,i=o*c;t[0]=s*l,t[4]=i-e*u,t[8]=r*u+n,t[1]=u,t[5]=a*l,t[9]=-o*l,t[2]=-c*l,t[6]=n*u+r,t[10]=e-i*u}else if(e.order===`XZY`){let e=a*s,n=a*c,r=o*s,i=o*c;t[0]=s*l,t[4]=-u,t[8]=c*l,t[1]=e*u+i,t[5]=a*l,t[9]=n*u-r,t[2]=r*u-n,t[6]=o*l,t[10]=i*u+e}return t[3]=0,t[7]=0,t[11]=0,t[12]=0,t[13]=0,t[14]=0,t[15]=1,this}makeRotationFromQuaternion(e){return this.compose(eo,e,to)}lookAt(e,t,n){let r=this.elements;return io.subVectors(e,t),io.lengthSq()===0&&(io.z=1),io.normalize(),no.crossVectors(n,io),no.lengthSq()===0&&(Math.abs(n.z)===1?io.x+=1e-4:io.z+=1e-4,io.normalize(),no.crossVectors(n,io)),no.normalize(),ro.crossVectors(io,no),r[0]=no.x,r[4]=ro.x,r[8]=io.x,r[1]=no.y,r[5]=ro.y,r[9]=io.y,r[2]=no.z,r[6]=ro.z,r[10]=io.z,this}multiply(e){return this.multiplyMatrices(this,e)}premultiply(e){return this.multiplyMatrices(e,this)}multiplyMatrices(e,t){let n=e.elements,r=t.elements,i=this.elements,a=n[0],o=n[4],s=n[8],c=n[12],l=n[1],u=n[5],d=n[9],f=n[13],p=n[2],m=n[6],h=n[10],g=n[14],_=n[3],v=n[7],y=n[11],b=n[15],x=r[0],S=r[4],C=r[8],w=r[12],T=r[1],E=r[5],D=r[9],O=r[13],k=r[2],A=r[6],j=r[10],ee=r[14],M=r[3],te=r[7],ne=r[11],re=r[15];return i[0]=a*x+o*T+s*k+c*M,i[4]=a*S+o*E+s*A+c*te,i[8]=a*C+o*D+s*j+c*ne,i[12]=a*w+o*O+s*ee+c*re,i[1]=l*x+u*T+d*k+f*M,i[5]=l*S+u*E+d*A+f*te,i[9]=l*C+u*D+d*j+f*ne,i[13]=l*w+u*O+d*ee+f*re,i[2]=p*x+m*T+h*k+g*M,i[6]=p*S+m*E+h*A+g*te,i[10]=p*C+m*D+h*j+g*ne,i[14]=p*w+m*O+h*ee+g*re,i[3]=_*x+v*T+y*k+b*M,i[7]=_*S+v*E+y*A+b*te,i[11]=_*C+v*D+y*j+b*ne,i[15]=_*w+v*O+y*ee+b*re,this}multiplyScalar(e){let t=this.elements;return t[0]*=e,t[4]*=e,t[8]*=e,t[12]*=e,t[1]*=e,t[5]*=e,t[9]*=e,t[13]*=e,t[2]*=e,t[6]*=e,t[10]*=e,t[14]*=e,t[3]*=e,t[7]*=e,t[11]*=e,t[15]*=e,this}determinant(){let e=this.elements,t=e[0],n=e[4],r=e[8],i=e[12],a=e[1],o=e[5],s=e[9],c=e[13],l=e[2],u=e[6],d=e[10],f=e[14],p=e[3],m=e[7],h=e[11],g=e[15],_=s*f-c*d,v=o*f-c*u,y=o*d-s*u,b=a*f-c*l,x=a*d-s*l,S=a*u-o*l;return t*(m*_-h*v+g*y)-n*(p*_-h*b+g*x)+r*(p*v-m*b+g*S)-i*(p*y-m*x+h*S)}determinantAffine(){let e=this.elements,t=e[0],n=e[4],r=e[8],i=e[1],a=e[5],o=e[9],s=e[2],c=e[6],l=e[10];return t*(a*l-o*c)-n*(i*l-o*s)+r*(i*c-a*s)}transpose(){let e=this.elements,t;return t=e[1],e[1]=e[4],e[4]=t,t=e[2],e[2]=e[8],e[8]=t,t=e[6],e[6]=e[9],e[9]=t,t=e[3],e[3]=e[12],e[12]=t,t=e[7],e[7]=e[13],e[13]=t,t=e[11],e[11]=e[14],e[14]=t,this}setPosition(e,t,n){let r=this.elements;return e.isVector3?(r[12]=e.x,r[13]=e.y,r[14]=e.z):(r[12]=e,r[13]=t,r[14]=n),this}invert(){let e=this.elements,t=e[0],n=e[1],r=e[2],i=e[3],a=e[4],o=e[5],s=e[6],c=e[7],l=e[8],u=e[9],d=e[10],f=e[11],p=e[12],m=e[13],h=e[14],g=e[15],_=t*o-n*a,v=t*s-r*a,y=t*c-i*a,b=n*s-r*o,x=n*c-i*o,S=r*c-i*s,C=l*m-u*p,w=l*h-d*p,T=l*g-f*p,E=u*h-d*m,D=u*g-f*m,O=d*g-f*h,k=_*O-v*D+y*E+b*T-x*w+S*C;if(k===0)return this.set(0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0);let A=1/k;return e[0]=(o*O-s*D+c*E)*A,e[1]=(r*D-n*O-i*E)*A,e[2]=(m*S-h*x+g*b)*A,e[3]=(d*x-u*S-f*b)*A,e[4]=(s*T-a*O-c*w)*A,e[5]=(t*O-r*T+i*w)*A,e[6]=(h*y-p*S-g*v)*A,e[7]=(l*S-d*y+f*v)*A,e[8]=(a*D-o*T+c*C)*A,e[9]=(n*T-t*D-i*C)*A,e[10]=(p*x-m*y+g*_)*A,e[11]=(u*y-l*x-f*_)*A,e[12]=(o*w-a*E-s*C)*A,e[13]=(t*E-n*w+r*C)*A,e[14]=(m*v-p*b-h*_)*A,e[15]=(l*b-u*v+d*_)*A,this}scale(e){let t=this.elements,n=e.x,r=e.y,i=e.z;return t[0]*=n,t[4]*=r,t[8]*=i,t[1]*=n,t[5]*=r,t[9]*=i,t[2]*=n,t[6]*=r,t[10]*=i,t[3]*=n,t[7]*=r,t[11]*=i,this}getMaxScaleOnAxis(){let e=this.elements,t=e[0]*e[0]+e[1]*e[1]+e[2]*e[2],n=e[4]*e[4]+e[5]*e[5]+e[6]*e[6],r=e[8]*e[8]+e[9]*e[9]+e[10]*e[10];return Math.sqrt(Math.max(t,n,r))}makeTranslation(e,t,n){return e.isVector3?this.set(1,0,0,e.x,0,1,0,e.y,0,0,1,e.z,0,0,0,1):this.set(1,0,0,e,0,1,0,t,0,0,1,n,0,0,0,1),this}makeRotationX(e){let t=Math.cos(e),n=Math.sin(e);return this.set(1,0,0,0,0,t,-n,0,0,n,t,0,0,0,0,1),this}makeRotationY(e){let t=Math.cos(e),n=Math.sin(e);return this.set(t,0,n,0,0,1,0,0,-n,0,t,0,0,0,0,1),this}makeRotationZ(e){let t=Math.cos(e),n=Math.sin(e);return this.set(t,-n,0,0,n,t,0,0,0,0,1,0,0,0,0,1),this}makeRotationAxis(e,t){let n=Math.cos(t),r=Math.sin(t),i=1-n,a=e.x,o=e.y,s=e.z,c=i*a,l=i*o;return this.set(c*a+n,c*o-r*s,c*s+r*o,0,c*o+r*s,l*o+n,l*s-r*a,0,c*s-r*o,l*s+r*a,i*s*s+n,0,0,0,0,1),this}makeScale(e,t,n){return this.set(e,0,0,0,0,t,0,0,0,0,n,0,0,0,0,1),this}makeShear(e,t,n,r,i,a){return this.set(1,n,i,0,e,1,a,0,t,r,1,0,0,0,0,1),this}compose(e,t,n){let r=this.elements,i=t._x,a=t._y,o=t._z,s=t._w,c=i+i,l=a+a,u=o+o,d=i*c,f=i*l,p=i*u,m=a*l,h=a*u,g=o*u,_=s*c,v=s*l,y=s*u,b=n.x,x=n.y,S=n.z;return r[0]=(1-(m+g))*b,r[1]=(f+y)*b,r[2]=(p-v)*b,r[3]=0,r[4]=(f-y)*x,r[5]=(1-(d+g))*x,r[6]=(h+_)*x,r[7]=0,r[8]=(p+v)*S,r[9]=(h-_)*S,r[10]=(1-(d+m))*S,r[11]=0,r[12]=e.x,r[13]=e.y,r[14]=e.z,r[15]=1,this}decompose(e,t,n){let r=this.elements;e.x=r[12],e.y=r[13],e.z=r[14];let i=this.determinantAffine();if(i===0)return n.set(1,1,1),t.identity(),this;let a=Ta.set(r[0],r[1],r[2]).length(),o=Ta.set(r[4],r[5],r[6]).length(),s=Ta.set(r[8],r[9],r[10]).length();i<0&&(a=-a),Ea.copy(this);let c=1/a,l=1/o,u=1/s;return Ea.elements[0]*=c,Ea.elements[1]*=c,Ea.elements[2]*=c,Ea.elements[4]*=l,Ea.elements[5]*=l,Ea.elements[6]*=l,Ea.elements[8]*=u,Ea.elements[9]*=u,Ea.elements[10]*=u,t.setFromRotationMatrix(Ea),n.x=a,n.y=o,n.z=s,this}makePerspective(e,t,n,r,i,a,o=ui,s=!1){let c=this.elements,l=2*i/(t-e),u=2*i/(n-r),d=(t+e)/(t-e),f=(n+r)/(n-r),p,m;if(s)p=i/(a-i),m=a*i/(a-i);else if(o===2e3)p=-(a+i)/(a-i),m=-2*a*i/(a-i);else if(o===2001)p=-a/(a-i),m=-a*i/(a-i);else throw Error(`THREE.Matrix4.makePerspective(): Invalid coordinate system: `+o);return c[0]=l,c[4]=0,c[8]=d,c[12]=0,c[1]=0,c[5]=u,c[9]=f,c[13]=0,c[2]=0,c[6]=0,c[10]=p,c[14]=m,c[3]=0,c[7]=0,c[11]=-1,c[15]=0,this}makeOrthographic(e,t,n,r,i,a,o=ui,s=!1){let c=this.elements,l=2/(t-e),u=2/(n-r),d=-(t+e)/(t-e),f=-(n+r)/(n-r),p,m;if(s)p=1/(a-i),m=a/(a-i);else if(o===2e3)p=-2/(a-i),m=-(a+i)/(a-i);else if(o===2001)p=-1/(a-i),m=-i/(a-i);else throw Error(`THREE.Matrix4.makeOrthographic(): Invalid coordinate system: `+o);return c[0]=l,c[4]=0,c[8]=0,c[12]=d,c[1]=0,c[5]=u,c[9]=0,c[13]=f,c[2]=0,c[6]=0,c[10]=p,c[14]=m,c[3]=0,c[7]=0,c[11]=0,c[15]=1,this}equals(e){let t=this.elements,n=e.elements;for(let e=0;e<16;e++)if(t[e]!==n[e])return!1;return!0}fromArray(e,t=0){for(let n=0;n<16;n++)this.elements[n]=e[n+t];return this}toArray(e=[],t=0){let n=this.elements;return e[t]=n[0],e[t+1]=n[1],e[t+2]=n[2],e[t+3]=n[3],e[t+4]=n[4],e[t+5]=n[5],e[t+6]=n[6],e[t+7]=n[7],e[t+8]=n[8],e[t+9]=n[9],e[t+10]=n[10],e[t+11]=n[11],e[t+12]=n[12],e[t+13]=n[13],e[t+14]=n[14],e[t+15]=n[15],e}},Ta=new H,Ea=new W,eo=new H(0,0,0),to=new H(1,1,1),no=new H,ro=new H,io=new H,ao=new W,oo=new ra,so=class e{constructor(t=0,n=0,r=0,i=e.DEFAULT_ORDER){this.isEuler=!0,this._x=t,this._y=n,this._z=r,this._order=i}get x(){return this._x}set x(e){this._x=e,this._onChangeCallback()}get y(){return this._y}set y(e){this._y=e,this._onChangeCallback()}get z(){return this._z}set z(e){this._z=e,this._onChangeCallback()}get order(){return this._order}set order(e){this._order=e,this._onChangeCallback()}set(e,t,n,r=this._order){return this._x=e,this._y=t,this._z=n,this._order=r,this._onChangeCallback(),this}clone(){return new this.constructor(this._x,this._y,this._z,this._order)}copy(e){return this._x=e._x,this._y=e._y,this._z=e._z,this._order=e._order,this._onChangeCallback(),this}setFromRotationMatrix(e,t=this._order,n=!0){let r=e.elements,i=r[0],a=r[4],o=r[8],s=r[1],c=r[5],l=r[9],u=r[2],d=r[6],f=r[10];switch(t){case`XYZ`:this._y=Math.asin(B(o,-1,1)),Math.abs(o)<.9999999?(this._x=Math.atan2(-l,f),this._z=Math.atan2(-a,i)):(this._x=Math.atan2(d,c),this._z=0);break;case`YXZ`:this._x=Math.asin(-B(l,-1,1)),Math.abs(l)<.9999999?(this._y=Math.atan2(o,f),this._z=Math.atan2(s,c)):(this._y=Math.atan2(-u,i),this._z=0);break;case`ZXY`:this._x=Math.asin(B(d,-1,1)),Math.abs(d)<.9999999?(this._y=Math.atan2(-u,f),this._z=Math.atan2(-a,c)):(this._y=0,this._z=Math.atan2(s,i));break;case`ZYX`:this._y=Math.asin(-B(u,-1,1)),Math.abs(u)<.9999999?(this._x=Math.atan2(d,f),this._z=Math.atan2(s,i)):(this._x=0,this._z=Math.atan2(-a,c));break;case`YZX`:this._z=Math.asin(B(s,-1,1)),Math.abs(s)<.9999999?(this._x=Math.atan2(-l,c),this._y=Math.atan2(-u,i)):(this._x=0,this._y=Math.atan2(o,f));break;case`XZY`:this._z=Math.asin(-B(a,-1,1)),Math.abs(a)<.9999999?(this._x=Math.atan2(d,c),this._y=Math.atan2(o,i)):(this._x=Math.atan2(-l,f),this._y=0);break;default:R(`Euler: .setFromRotationMatrix() encountered an unknown order: `+t)}return this._order=t,n===!0&&this._onChangeCallback(),this}setFromQuaternion(e,t,n){return ao.makeRotationFromQuaternion(e),this.setFromRotationMatrix(ao,t,n)}setFromVector3(e,t=this._order){return this.set(e.x,e.y,e.z,t)}reorder(e){return oo.setFromEuler(this),this.setFromQuaternion(oo,e)}equals(e){return e._x===this._x&&e._y===this._y&&e._z===this._z&&e._order===this._order}fromArray(e){return this._x=e[0],this._y=e[1],this._z=e[2],e[3]!==void 0&&(this._order=e[3]),this._onChangeCallback(),this}toArray(e=[],t=0){return e[t]=this._x,e[t+1]=this._y,e[t+2]=this._z,e[t+3]=this._order,e}_onChange(e){return this._onChangeCallback=e,this}_onChangeCallback(){}*[Symbol.iterator](){yield this._x,yield this._y,yield this._z,yield this._order}};so.DEFAULT_ORDER=`XYZ`;var co=class{constructor(){this.mask=1}set(e){this.mask=1<<e>>>0}enable(e){this.mask|=1<<e}enableAll(){this.mask=-1}toggle(e){this.mask^=1<<e}disable(e){this.mask&=~(1<<e)}disableAll(){this.mask=0}test(e){return(this.mask&e.mask)!==0}isEnabled(e){return!!(this.mask&1<<e)}},lo=0,uo=new H,fo=new ra,po=new W,mo=new H,ho=new H,go=new H,_o=new ra,vo=new H(1,0,0),yo=new H(0,1,0),bo=new H(0,0,1),xo={type:`added`},So={type:`removed`},Co={type:`childadded`,child:null},wo={type:`childremoved`,child:null},To=!0,Eo=!0,es=class e extends _i{constructor(){super(),this.isObject3D=!0,Object.defineProperty(this,"id",{value:lo++}),this.uuid=Si(),this.name=``,this.type=`Object3D`,this.parent=null,this.children=[],this.up=e.DEFAULT_UP.clone();let t=new H,n=new so,r=new ra,i=new H(1,1,1);n._onChange(function(){r.setFromEuler(n,!1)}),r._onChange(function(){n.setFromQuaternion(r,void 0,!1)}),Object.defineProperties(this,{position:{configurable:!0,enumerable:!0,value:t},rotation:{configurable:!0,enumerable:!0,value:n},quaternion:{configurable:!0,enumerable:!0,value:r},scale:{configurable:!0,enumerable:!0,value:i},modelViewMatrix:{value:new W},normalMatrix:{value:new U}}),this.matrix=new W,this.matrixWorld=new W,this.matrixAutoUpdate=To,this.matrixWorldAutoUpdate=Eo,this.matrixWorldNeedsUpdate=!1,this.layers=new co,this.visible=!0,this.castShadow=!1,this.receiveShadow=!1,this.frustumCulled=!0,this.renderOrder=0,this.animations=[],this.customDepthMaterial=void 0,this.customDistanceMaterial=void 0,this.static=!1,this.userData={},this.pivot=null}onBeforeShadow(){}onAfterShadow(){}onBeforeRender(){}onAfterRender(){}applyMatrix4(e){this.matrixAutoUpdate&&this.updateMatrix(),this.matrix.premultiply(e),this.matrix.decompose(this.position,this.quaternion,this.scale),this.pivot!==null&&this.position.copy(this.pivot).applyMatrix4(this.matrix).sub(this.pivot)}applyQuaternion(e){return this.quaternion.premultiply(e),this}setRotationFromAxisAngle(e,t){this.quaternion.setFromAxisAngle(e,t)}setRotationFromEuler(e){this.quaternion.setFromEuler(e,!0)}setRotationFromMatrix(e){this.quaternion.setFromRotationMatrix(e)}setRotationFromQuaternion(e){this.quaternion.copy(e)}rotateOnAxis(e,t){return fo.setFromAxisAngle(e,t),this.quaternion.multiply(fo),this}rotateOnWorldAxis(e,t){return fo.setFromAxisAngle(e,t),this.quaternion.premultiply(fo),this}rotateX(e){return this.rotateOnAxis(vo,e)}rotateY(e){return this.rotateOnAxis(yo,e)}rotateZ(e){return this.rotateOnAxis(bo,e)}translateOnAxis(e,t){return uo.copy(e).applyQuaternion(this.quaternion),this.position.add(uo.multiplyScalar(t)),this}translateX(e){return this.translateOnAxis(vo,e)}translateY(e){return this.translateOnAxis(yo,e)}translateZ(e){return this.translateOnAxis(bo,e)}localToWorld(e){return this.updateWorldMatrix(!0,!1),e.applyMatrix4(this.matrixWorld)}worldToLocal(e){return this.updateWorldMatrix(!0,!1),e.applyMatrix4(po.copy(this.matrixWorld).invert())}lookAt(e,t,n){e.isVector3?mo.copy(e):mo.set(e,t,n);let r=this.parent;this.updateWorldMatrix(!0,!1),ho.setFromMatrixPosition(this.matrixWorld),this.isCamera||this.isLight?po.lookAt(ho,mo,this.up):po.lookAt(mo,ho,this.up),this.quaternion.setFromRotationMatrix(po),r&&(po.extractRotation(r.matrixWorld),fo.setFromRotationMatrix(po),this.quaternion.premultiply(fo.invert()))}add(e){if(arguments.length>1){for(let e=0;e<arguments.length;e++)this.add(arguments[e]);return this}return e===this?z(`Object3D.add: object can't be added as a child of itself.`,e):e&&e.isObject3D?(e.removeFromParent(),e.parent=this,this.children.push(e),e.dispatchEvent(xo),Co.child=e,this.dispatchEvent(Co),Co.child=null):z(`Object3D.add: object not an instance of THREE.Object3D.`,e),this}remove(e){if(arguments.length>1){for(let e=0;e<arguments.length;e++)this.remove(arguments[e]);return this}let t=this.children.indexOf(e);return t!==-1&&(e.parent=null,this.children.splice(t,1),e.dispatchEvent(So),wo.child=e,this.dispatchEvent(wo),wo.child=null),this}removeFromParent(){let e=this.parent;return e!==null&&e.remove(this),this}clear(){return this.remove(...this.children)}attach(e){return this.updateWorldMatrix(!0,!1),po.copy(this.matrixWorld).invert(),e.parent!==null&&(e.parent.updateWorldMatrix(!0,!1),po.multiply(e.parent.matrixWorld)),e.applyMatrix4(po),e.removeFromParent(),e.parent=this,this.children.push(e),e.updateWorldMatrix(!1,!0),e.dispatchEvent(xo),Co.child=e,this.dispatchEvent(Co),Co.child=null,this}getObjectById(e){return this.getObjectByProperty(`id`,e)}getObjectByName(e){return this.getObjectByProperty(`name`,e)}getObjectByProperty(e,t){if(this[e]===t)return this;for(let n=0,r=this.children.length;n<r;n++){let r=this.children[n].getObjectByProperty(e,t);if(r!==void 0)return r}}getObjectsByProperty(e,t,n=[]){this[e]===t&&n.push(this);let r=this.children;for(let i=0,a=r.length;i<a;i++)r[i].getObjectsByProperty(e,t,n);return n}getWorldPosition(e){return this.updateWorldMatrix(!0,!1),e.setFromMatrixPosition(this.matrixWorld)}getWorldQuaternion(e){return this.updateWorldMatrix(!0,!1),this.matrixWorld.decompose(ho,e,go),e}getWorldScale(e){return this.updateWorldMatrix(!0,!1),this.matrixWorld.decompose(ho,_o,e),e}getWorldDirection(e){this.updateWorldMatrix(!0,!1);let t=this.matrixWorld.elements;return e.set(t[8],t[9],t[10]).normalize()}raycast(){}intersectsFrustum(){return!0}traverse(e){e(this);let t=this.children;for(let n=0,r=t.length;n<r;n++)t[n].traverse(e)}traverseVisible(e){if(this.visible===!1)return;e(this);let t=this.children;for(let n=0,r=t.length;n<r;n++)t[n].traverseVisible(e)}traverseAncestors(e){let t=this.parent;t!==null&&(e(t),t.traverseAncestors(e))}updateMatrix(){this.matrix.compose(this.position,this.quaternion,this.scale);let e=this.pivot;if(e!==null){let t=e.x,n=e.y,r=e.z,i=this.matrix.elements;i[12]+=t-i[0]*t-i[4]*n-i[8]*r,i[13]+=n-i[1]*t-i[5]*n-i[9]*r,i[14]+=r-i[2]*t-i[6]*n-i[10]*r}this.matrixWorldNeedsUpdate=!0}updateMatrixWorld(e){this.matrixAutoUpdate&&this.updateMatrix(),(this.matrixWorldNeedsUpdate||e)&&(this.matrixWorldAutoUpdate===!0&&(this.parent===null?this.matrixWorld.copy(this.matrix):this.matrixWorld.multiplyMatrices(this.parent.matrixWorld,this.matrix)),this.matrixWorldNeedsUpdate=!1,e=!0);let t=this.children;for(let n=0,r=t.length;n<r;n++)t[n].updateMatrixWorld(e)}updateWorldMatrix(e,t,n=!1){let r=this.parent;if(e===!0&&r!==null&&r.updateWorldMatrix(!0,!1)===!0&&(n=!0),this.matrixAutoUpdate&&this.updateMatrix(),(this.matrixWorldNeedsUpdate||n)&&(this.matrixWorldAutoUpdate===!0&&(this.parent===null?this.matrixWorld.copy(this.matrix):this.matrixWorld.multiplyMatrices(this.parent.matrixWorld,this.matrix)),this.matrixWorldNeedsUpdate=!1,n=!0),t===!0){let e=this.children;for(let t=0,r=e.length;t<r;t++)e[t].updateWorldMatrix(!1,!0,n)}return n}toJSON(e){let t=e===void 0||typeof e==`string`,n={};t&&(e={geometries:{},materials:{},textures:{},images:{},shapes:{},skeletons:{},animations:{},nodes:{}},n.metadata={version:4.7,type:`Object`,generator:`Object3D.toJSON`});let r={};r.uuid=this.uuid,r.type=this.type,r.name=this.name,r.castShadow=this.castShadow,r.receiveShadow=this.receiveShadow,r.visible=this.visible,r.frustumCulled=this.frustumCulled,r.renderOrder=this.renderOrder,r.static=this.static,r.matrixAutoUpdate=this.matrixAutoUpdate,r.matrixWorldAutoUpdate=this.matrixWorldAutoUpdate,Object.keys(this.userData).length>0&&(r.userData=this.userData),r.layers=this.layers.mask,r.matrix=this.matrix.toArray(),r.up=this.up.toArray(),this.pivot!==null&&(r.pivot=this.pivot.toArray()),this.morphTargetDictionary!==void 0&&(r.morphTargetDictionary=Object.assign({},this.morphTargetDictionary)),this.morphTargetInfluences!==void 0&&(r.morphTargetInfluences=this.morphTargetInfluences.slice()),this.isMesh&&(r.count=this.count),this.isInstancedMesh&&(r.type=`InstancedMesh`,r.instanceMatrix=this.instanceMatrix.toJSON(),this.instanceColor!==null&&(r.instanceColor=this.instanceColor.toJSON()),this.morphTexture!==null&&(r.morphTexture=this.morphTexture.toJSON(e))),this.isBatchedMesh&&(r.type=`BatchedMesh`,r.perObjectFrustumCulled=this.perObjectFrustumCulled,r.sortObjects=this.sortObjects,r.drawRanges=this._drawRanges,r.reservedRanges=this._reservedRanges,r.geometryInfo=this._geometryInfo.map(e=>({...e,boundingBox:e.boundingBox?e.boundingBox.toJSON():void 0,boundingSphere:e.boundingSphere?e.boundingSphere.toJSON():void 0})),r.instanceInfo=this._instanceInfo.map(e=>({...e})),r.availableInstanceIds=this._availableInstanceIds.slice(),r.availableGeometryIds=this._availableGeometryIds.slice(),r.nextIndexStart=this._nextIndexStart,r.nextVertexStart=this._nextVertexStart,r.geometryCount=this._geometryCount,r.maxInstanceCount=this._maxInstanceCount,r.maxVertexCount=this._maxVertexCount,r.maxIndexCount=this._maxIndexCount,r.geometryInitialized=this._geometryInitialized,r.matricesTexture=this._matricesTexture.toJSON(e),r.indirectTexture=this._indirectTexture.toJSON(e),this._colorsTexture!==null&&(r.colorsTexture=this._colorsTexture.toJSON(e)),this.boundingSphere!==null&&(r.boundingSphere=this.boundingSphere.toJSON()),this.boundingBox!==null&&(r.boundingBox=this.boundingBox.toJSON()));function i(t,n){return t[n.uuid]===void 0&&(t[n.uuid]=n.toJSON(e)),n.uuid}if(this.isScene)this.background&&(this.background.isColor?r.background=this.background.toJSON():this.background.isTexture&&(r.background=this.background.toJSON(e).uuid)),this.environment&&this.environment.isTexture&&this.environment.isRenderTargetTexture!==!0&&(r.environment=this.environment.toJSON(e).uuid);else if(this.isMesh||this.isLine||this.isPoints){r.geometry=i(e.geometries,this.geometry);let t=this.geometry.parameters;if(t!==void 0&&t.shapes!==void 0){let n=t.shapes;if(Array.isArray(n))for(let t=0,r=n.length;t<r;t++){let r=n[t];i(e.shapes,r)}else i(e.shapes,n)}}if(this.isSkinnedMesh&&(r.bindMode=this.bindMode,r.bindMatrix=this.bindMatrix.toArray(),this.skeleton!==void 0&&(i(e.skeletons,this.skeleton),r.skeleton=this.skeleton.uuid)),this.material!==void 0){if(Array.isArray(this.material)){let t=[];for(let n=0,r=this.material.length;n<r;n++)t.push(i(e.materials,this.material[n]));r.material=t}else r.material=i(e.materials,this.material)}if(this.children.length>0){r.children=[];for(let t=0;t<this.children.length;t++)r.children.push(this.children[t].toJSON(e).object)}if(this.animations.length>0){r.animations=[];for(let t=0;t<this.animations.length;t++){let n=this.animations[t];r.animations.push(i(e.animations,n))}}if(t){let t=a(e.geometries),r=a(e.materials),i=a(e.textures),o=a(e.images),s=a(e.shapes),c=a(e.skeletons),l=a(e.animations),u=a(e.nodes);t.length>0&&(n.geometries=t),r.length>0&&(n.materials=r),i.length>0&&(n.textures=i),o.length>0&&(n.images=o),s.length>0&&(n.shapes=s),c.length>0&&(n.skeletons=c),l.length>0&&(n.animations=l),u.length>0&&(n.nodes=u)}return n.object=r,n;function a(e){let t=[];for(let n in e){let r=e[n];delete r.metadata,t.push(r)}return t}}clone(e){return new this.constructor().copy(this,e)}copy(e,t=!0){if(this.name=e.name,this.up.copy(e.up),this.position.copy(e.position),this.rotation.order=e.rotation.order,this.quaternion.copy(e.quaternion),this.scale.copy(e.scale),this.pivot=e.pivot===null?null:e.pivot.clone(),this.matrix.copy(e.matrix),this.matrixWorld.copy(e.matrixWorld),this.matrixAutoUpdate=e.matrixAutoUpdate,this.matrixWorldAutoUpdate=e.matrixWorldAutoUpdate,this.matrixWorldNeedsUpdate=e.matrixWorldNeedsUpdate,this.layers.mask=e.layers.mask,this.visible=e.visible,this.castShadow=e.castShadow,this.receiveShadow=e.receiveShadow,this.frustumCulled=e.frustumCulled,this.renderOrder=e.renderOrder,this.static=e.static,this.animations=e.animations.slice(),this.userData=JSON.parse(JSON.stringify(e.userData)),t===!0)for(let t=0;t<e.children.length;t++){let n=e.children[t];this.add(n.clone())}return this}dispose(){this.dispatchEvent({type:`dispose`})}static get DEFAULT_MATRIX_AUTO_UPDATE(){return hi(`Object3D: "DEFAULT_MATRIX_AUTO_UPDATE" has been deprecated. Set "matrixAutoUpdate" per object instead.`),To}static set DEFAULT_MATRIX_AUTO_UPDATE(e){hi(`Object3D: "DEFAULT_MATRIX_AUTO_UPDATE" has been deprecated. Set "matrixAutoUpdate" per object instead.`),To=e}static get DEFAULT_MATRIX_WORLD_AUTO_UPDATE(){return hi(`Object3D: "DEFAULT_MATRIX_WORLD_AUTO_UPDATE" has been deprecated. Set "matrixWorldAutoUpdate" per object instead.`),Eo}static set DEFAULT_MATRIX_WORLD_AUTO_UPDATE(e){hi(`Object3D: "DEFAULT_MATRIX_WORLD_AUTO_UPDATE" has been deprecated. Set "matrixWorldAutoUpdate" per object instead.`),Eo=e}};es.DEFAULT_UP=new H(0,1,0);var ts=class extends es{constructor(){super(),this.isGroup=!0,this.type=`Group`}},ns={type:`move`},rs=class{constructor(){this._targetRay=null,this._grip=null,this._hand=null}getHandSpace(){return this._hand===null&&(this._hand=new ts,this._hand.matrixAutoUpdate=!1,this._hand.visible=!1,this._hand.joints={},this._hand.inputState={pinching:!1}),this._hand}getTargetRaySpace(){return this._targetRay===null&&(this._targetRay=new ts,this._targetRay.matrixAutoUpdate=!1,this._targetRay.visible=!1,this._targetRay.hasLinearVelocity=!1,this._targetRay.linearVelocity=new H,this._targetRay.hasAngularVelocity=!1,this._targetRay.angularVelocity=new H),this._targetRay}getGripSpace(){return this._grip===null&&(this._grip=new ts,this._grip.matrixAutoUpdate=!1,this._grip.visible=!1,this._grip.hasLinearVelocity=!1,this._grip.linearVelocity=new H,this._grip.hasAngularVelocity=!1,this._grip.angularVelocity=new H,this._grip.eventsEnabled=!1),this._grip}dispatchEvent(e){return this._targetRay!==null&&this._targetRay.dispatchEvent(e),this._grip!==null&&this._grip.dispatchEvent(e),this._hand!==null&&this._hand.dispatchEvent(e),this}connect(e){if(e&&e.hand){let t=this._hand;if(t)for(let n of e.hand.values())this._getHandJoint(t,n)}return this.dispatchEvent({type:`connected`,data:e}),this}disconnect(e){return this.dispatchEvent({type:`disconnected`,data:e}),this._targetRay!==null&&(this._targetRay.visible=!1),this._grip!==null&&(this._grip.visible=!1),this._hand!==null&&(this._hand.visible=!1),this}update(e,t,n){let r=null,i=null,a=null,o=this._targetRay,s=this._grip,c=this._hand;if(e&&t.session.visibilityState!==`visible-blurred`){if(c&&e.hand){a=!0;for(let r of e.hand.values()){let e=t.getJointPose(r,n),i=this._getHandJoint(c,r);e!==null&&(i.matrix.fromArray(e.transform.matrix),i.matrix.decompose(i.position,i.quaternion,i.scale),i.matrixWorldNeedsUpdate=!0,i.jointRadius=e.radius),i.visible=e!==null}let r=c.joints[`index-finger-tip`],i=c.joints[`thumb-tip`],o=r.position.distanceTo(i.position);c.inputState.pinching&&o>.025?(c.inputState.pinching=!1,this.dispatchEvent({type:`pinchend`,handedness:e.handedness,target:this})):!c.inputState.pinching&&o<=.015&&(c.inputState.pinching=!0,this.dispatchEvent({type:`pinchstart`,handedness:e.handedness,target:this}))}else s!==null&&e.gripSpace&&(i=t.getPose(e.gripSpace,n))!==null&&(s.matrix.fromArray(i.transform.matrix),s.matrix.decompose(s.position,s.quaternion,s.scale),s.matrixWorldNeedsUpdate=!0,i.linearVelocity?(s.hasLinearVelocity=!0,s.linearVelocity.copy(i.linearVelocity)):s.hasLinearVelocity=!1,i.angularVelocity?(s.hasAngularVelocity=!0,s.angularVelocity.copy(i.angularVelocity)):s.hasAngularVelocity=!1,s.eventsEnabled&&s.dispatchEvent({type:`gripUpdated`,data:e,target:this}));o!==null&&((r=t.getPose(e.targetRaySpace,n))===null&&i!==null&&(r=i),r!==null&&(o.matrix.fromArray(r.transform.matrix),o.matrix.decompose(o.position,o.quaternion,o.scale),o.matrixWorldNeedsUpdate=!0,r.linearVelocity?(o.hasLinearVelocity=!0,o.linearVelocity.copy(r.linearVelocity)):o.hasLinearVelocity=!1,r.angularVelocity?(o.hasAngularVelocity=!0,o.angularVelocity.copy(r.angularVelocity)):o.hasAngularVelocity=!1,this.dispatchEvent(ns)))}return o!==null&&(o.visible=r!==null),s!==null&&(s.visible=i!==null),c!==null&&(c.visible=a!==null),this}_getHandJoint(e,t){if(e.joints[t.jointName]===void 0){let n=new ts;n.matrixAutoUpdate=!1,n.visible=!1,e.joints[t.jointName]=n,e.add(n)}return e.joints[t.jointName]}},is={aliceblue:0xf0f8ff,antiquewhite:0xfaebd7,aqua:65535,aquamarine:8388564,azure:0xf0ffff,beige:0xf5f5dc,bisque:0xffe4c4,black:0,blanchedalmond:0xffebcd,blue:255,blueviolet:9055202,brown:0xa52a2a,burlywood:0xdeb887,cadetblue:6266528,chartreuse:8388352,chocolate:0xd2691e,coral:0xff7f50,cornflowerblue:6591981,cornsilk:0xfff8dc,crimson:0xdc143c,cyan:65535,darkblue:139,darkcyan:35723,darkgoldenrod:0xb8860b,darkgray:0xa9a9a9,darkgreen:25600,darkgrey:0xa9a9a9,darkkhaki:0xbdb76b,darkmagenta:9109643,darkolivegreen:5597999,darkorange:0xff8c00,darkorchid:0x9932cc,darkred:9109504,darksalmon:0xe9967a,darkseagreen:9419919,darkslateblue:4734347,darkslategray:3100495,darkslategrey:3100495,darkturquoise:52945,darkviolet:9699539,deeppink:0xff1493,deepskyblue:49151,dimgray:6908265,dimgrey:6908265,dodgerblue:2003199,firebrick:0xb22222,floralwhite:0xfffaf0,forestgreen:2263842,fuchsia:0xff00ff,gainsboro:0xdcdcdc,ghostwhite:0xf8f8ff,gold:0xffd700,goldenrod:0xdaa520,gray:8421504,green:32768,greenyellow:0xadff2f,grey:8421504,honeydew:0xf0fff0,hotpink:0xff69b4,indianred:0xcd5c5c,indigo:4915330,ivory:0xfffff0,khaki:0xf0e68c,lavender:0xe6e6fa,lavenderblush:0xfff0f5,lawngreen:8190976,lemonchiffon:0xfffacd,lightblue:0xadd8e6,lightcoral:0xf08080,lightcyan:0xe0ffff,lightgoldenrodyellow:0xfafad2,lightgray:0xd3d3d3,lightgreen:9498256,lightgrey:0xd3d3d3,lightpink:0xffb6c1,lightsalmon:0xffa07a,lightseagreen:2142890,lightskyblue:8900346,lightslategray:7833753,lightslategrey:7833753,lightsteelblue:0xb0c4de,lightyellow:0xffffe0,lime:65280,limegreen:3329330,linen:0xfaf0e6,magenta:0xff00ff,maroon:8388608,mediumaquamarine:6737322,mediumblue:205,mediumorchid:0xba55d3,mediumpurple:9662683,mediumseagreen:3978097,mediumslateblue:8087790,mediumspringgreen:64154,mediumturquoise:4772300,mediumvioletred:0xc71585,midnightblue:1644912,mintcream:0xf5fffa,mistyrose:0xffe4e1,moccasin:0xffe4b5,navajowhite:0xffdead,navy:128,oldlace:0xfdf5e6,olive:8421376,olivedrab:7048739,orange:0xffa500,orangered:0xff4500,orchid:0xda70d6,palegoldenrod:0xeee8aa,palegreen:0x98fb98,paleturquoise:0xafeeee,palevioletred:0xdb7093,papayawhip:0xffefd5,peachpuff:0xffdab9,peru:0xcd853f,pink:0xffc0cb,plum:0xdda0dd,powderblue:0xb0e0e6,purple:8388736,rebeccapurple:6697881,red:0xff0000,rosybrown:0xbc8f8f,royalblue:4286945,saddlebrown:9127187,salmon:0xfa8072,sandybrown:0xf4a460,seagreen:3050327,seashell:0xfff5ee,sienna:0xa0522d,silver:0xc0c0c0,skyblue:8900331,slateblue:6970061,slategray:7372944,slategrey:7372944,snow:0xfffafa,springgreen:65407,steelblue:4620980,tan:0xd2b48c,teal:32896,thistle:0xd8bfd8,tomato:0xff6347,turquoise:4251856,violet:0xee82ee,wheat:0xf5deb3,white:0xffffff,whitesmoke:0xf5f5f5,yellow:0xffff00,yellowgreen:0x9acd32},as={h:0,s:0,l:0},os={h:0,s:0,l:0};function ss(e,t,n){return n<0&&(n+=1),n>1&&--n,n<1/6?e+(t-e)*6*n:n<.5?t:n<2/3?e+(t-e)*6*(2/3-n):e}var G=class{constructor(e,t,n){return this.isColor=!0,this.r=1,this.g=1,this.b=1,this.set(e,t,n)}set(e,t,n){return t===void 0&&n===void 0?e&&e.isColor?this.copy(e):typeof e==`number`?this.setHex(e):typeof e==`string`&&this.setStyle(e):this.setRGB(e,t,n),this}setScalar(e){return this.r=e,this.g=e,this.b=e,this}setHex(e,t=ri){return e=Math.floor(e),this.r=(e>>16&255)/255,this.g=(e>>8&255)/255,this.b=(e&255)/255,la.colorSpaceToWorking(this,t),this}setRGB(e,t,n,r=la.workingColorSpace){return this.r=e,this.g=t,this.b=n,la.colorSpaceToWorking(this,r),this}setHSL(e,t,n,r=la.workingColorSpace){if(e=Ci(e,1),t=B(t,0,1),n=B(n,0,1),t===0)this.r=this.g=this.b=n;else{let r=n<=.5?n*(1+t):n+t-n*t,i=2*n-r;this.r=ss(i,r,e+1/3),this.g=ss(i,r,e),this.b=ss(i,r,e-1/3)}return la.colorSpaceToWorking(this,r),this}setStyle(e,t=ri){function n(t){t!==void 0&&parseFloat(t)<1&&R(`Color: Alpha component of `+e+` will be ignored.`)}let r;if(r=/^(\w+)\(([^\)]*)\)/.exec(e)){let i,a=r[1],o=r[2];switch(a){case`rgb`:case`rgba`:if(i=/^\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)\s*(?:,\s*(\d+(?:\.\d+)?|\.\d+)\s*)?$/.exec(o))return n(i[4]),this.setRGB(Math.min(255,parseInt(i[1],10))/255,Math.min(255,parseInt(i[2],10))/255,Math.min(255,parseInt(i[3],10))/255,t);if(i=/^\s*(\d+(?:\.\d+)?|\.\d+)\%\s*,\s*(\d+(?:\.\d+)?|\.\d+)\%\s*,\s*(\d+(?:\.\d+)?|\.\d+)\%\s*(?:,\s*(\d+(?:\.\d+)?|\.\d+)\s*)?$/.exec(o))return n(i[4]),this.setRGB(Math.min(100,parseFloat(i[1]))/100,Math.min(100,parseFloat(i[2]))/100,Math.min(100,parseFloat(i[3]))/100,t);break;case`hsl`:case`hsla`:if(i=/^\s*([+-]?(?:\d+(?:\.\d+)?|\.\d+))\s*,\s*(\d+(?:\.\d+)?|\.\d+)\%\s*,\s*(\d+(?:\.\d+)?|\.\d+)\%\s*(?:,\s*(\d+(?:\.\d+)?|\.\d+)\s*)?$/.exec(o))return n(i[4]),this.setHSL(parseFloat(i[1])/360,parseFloat(i[2])/100,parseFloat(i[3])/100,t);break;default:R(`Color: Unknown color model `+e)}}else if(r=/^\#([A-Fa-f\d]+)$/.exec(e)){let n=r[1],i=n.length;if(i===3)return this.setRGB(parseInt(n.charAt(0),16)/15,parseInt(n.charAt(1),16)/15,parseInt(n.charAt(2),16)/15,t);if(i===6)return this.setHex(parseInt(n,16),t);R(`Color: Invalid hex color `+e)}else if(e&&e.length>0)return this.setColorName(e,t);return this}setColorName(e,t=ri){let n=is[e.toLowerCase()];return n===void 0?R(`Color: Unknown color `+e):this.setHex(n,t),this}clone(){return new this.constructor(this.r,this.g,this.b)}copy(e){return this.r=e.r,this.g=e.g,this.b=e.b,this}copySRGBToLinear(e){return this.r=ua(e.r),this.g=ua(e.g),this.b=ua(e.b),this}copyLinearToSRGB(e){return this.r=da(e.r),this.g=da(e.g),this.b=da(e.b),this}convertSRGBToLinear(){return this.copySRGBToLinear(this),this}convertLinearToSRGB(){return this.copyLinearToSRGB(this),this}getHex(e=ri){return la.workingToColorSpace(cs.copy(this),e),Math.round(B(cs.r*255,0,255))*65536+Math.round(B(cs.g*255,0,255))*256+Math.round(B(cs.b*255,0,255))}getHexString(e=ri){return(`000000`+this.getHex(e).toString(16)).slice(-6)}getHSL(e,t=la.workingColorSpace){la.workingToColorSpace(cs.copy(this),t);let n=cs.r,r=cs.g,i=cs.b,a=Math.max(n,r,i),o=Math.min(n,r,i),s,c,l=(o+a)/2;if(o===a)c=s=0;else{let e=a-o;switch(c=l<=.5?e/(a+o):e/(2-a-o),a){case n:s=(r-i)/e+(r<i?6:0);break;case r:s=(i-n)/e+2;break;case i:s=(n-r)/e+4}s/=6}return e.h=s,e.s=c,e.l=l,e}getRGB(e,t=la.workingColorSpace){return la.workingToColorSpace(cs.copy(this),t),e.r=cs.r,e.g=cs.g,e.b=cs.b,e}getStyle(e=ri){la.workingToColorSpace(cs.copy(this),e);let t=cs.r,n=cs.g,r=cs.b;return e===`srgb`?`rgb(${Math.round(t*255)},${Math.round(n*255)},${Math.round(r*255)})`:`color(${e} ${t.toFixed(3)} ${n.toFixed(3)} ${r.toFixed(3)})`}offsetHSL(e,t,n){return this.getHSL(as),this.setHSL(as.h+e,as.s+t,as.l+n)}add(e){return this.r+=e.r,this.g+=e.g,this.b+=e.b,this}addColors(e,t){return this.r=e.r+t.r,this.g=e.g+t.g,this.b=e.b+t.b,this}addScalar(e){return this.r+=e,this.g+=e,this.b+=e,this}sub(e){return this.r=Math.max(0,this.r-e.r),this.g=Math.max(0,this.g-e.g),this.b=Math.max(0,this.b-e.b),this}multiply(e){return this.r*=e.r,this.g*=e.g,this.b*=e.b,this}multiplyScalar(e){return this.r*=e,this.g*=e,this.b*=e,this}lerp(e,t){return this.r+=(e.r-this.r)*t,this.g+=(e.g-this.g)*t,this.b+=(e.b-this.b)*t,this}lerpColors(e,t,n){return this.r=e.r+(t.r-e.r)*n,this.g=e.g+(t.g-e.g)*n,this.b=e.b+(t.b-e.b)*n,this}lerpHSL(e,t){this.getHSL(as),e.getHSL(os),as.s===0&&(as.h=os.h),os.s===0&&(os.h=as.h);let n=wi(as.h,os.h,t),r=wi(as.s,os.s,t),i=wi(as.l,os.l,t);return this.setHSL(n,r,i),this}setFromVector3(e){return this.r=e.x,this.g=e.y,this.b=e.z,this}applyMatrix3(e){let t=this.r,n=this.g,r=this.b,i=e.elements;return this.r=i[0]*t+i[3]*n+i[6]*r,this.g=i[1]*t+i[4]*n+i[7]*r,this.b=i[2]*t+i[5]*n+i[8]*r,this}equals(e){return e.r===this.r&&e.g===this.g&&e.b===this.b}fromArray(e,t=0){return this.r=e[t],this.g=e[t+1],this.b=e[t+2],this}toArray(e=[],t=0){return e[t]=this.r,e[t+1]=this.g,e[t+2]=this.b,e}fromBufferAttribute(e,t){return this.r=e.getX(t),this.g=e.getY(t),this.b=e.getZ(t),this}toJSON(){return this.getHex()}*[Symbol.iterator](){yield this.r,yield this.g,yield this.b}},cs=new G;G.NAMES=is;var ls=class e{constructor(e,t=1,n=1e3){this.isFog=!0,this.name=``,this.color=new G(e),this.near=t,this.far=n}clone(){return new e(this.color,this.near,this.far)}toJSON(){return{type:`Fog`,name:this.name,color:this.color.getHex(),near:this.near,far:this.far}}},us=class extends es{constructor(){super(),this.isScene=!0,this.type=`Scene`,this.background=null,this.environment=null,this.fog=null,this.backgroundBlurriness=0,this.backgroundIntensity=1,this.backgroundRotation=new so,this.environmentIntensity=1,this.environmentRotation=new so,this.overrideMaterial=null,typeof __THREE_DEVTOOLS__<`u`&&__THREE_DEVTOOLS__.dispatchEvent(new CustomEvent(`observe`,{detail:this}))}copy(e,t){return super.copy(e,t),this.background=e.background===null?null:e.background.clone(),this.environment=e.environment===null?null:e.environment.clone(),this.fog=e.fog===null?null:e.fog.clone(),this.backgroundBlurriness=e.backgroundBlurriness,this.backgroundIntensity=e.backgroundIntensity,this.backgroundRotation.copy(e.backgroundRotation),this.environmentIntensity=e.environmentIntensity,this.environmentRotation.copy(e.environmentRotation),this.overrideMaterial=e.overrideMaterial===null?null:e.overrideMaterial.clone(),this.matrixAutoUpdate=e.matrixAutoUpdate,this}toJSON(e){let t=super.toJSON(e);return this.fog!==null&&(t.object.fog=this.fog.toJSON()),t.object.backgroundBlurriness=this.backgroundBlurriness,t.object.backgroundIntensity=this.backgroundIntensity,t.object.backgroundRotation=this.backgroundRotation.toArray(),t.object.environmentIntensity=this.environmentIntensity,t.object.environmentRotation=this.environmentRotation.toArray(),t}},ds=new H,fs=new H,ps=new H,ms=new H,hs=new H,gs=new H,_s=new H,vs=new H,ys=new H,bs=new H,xs=new ba,Ss=new ba,Cs=new ba,ws=class e{constructor(e=new H,t=new H,n=new H){this.a=e,this.b=t,this.c=n}static getNormal(e,t,n,r){r.subVectors(n,t),ds.subVectors(e,t),r.cross(ds);let i=r.lengthSq();return i>0?r.multiplyScalar(1/Math.sqrt(i)):r.set(0,0,0)}static getBarycoord(e,t,n,r,i){ds.subVectors(r,t),fs.subVectors(n,t),ps.subVectors(e,t);let a=ds.dot(ds),o=ds.dot(fs),s=ds.dot(ps),c=fs.dot(fs),l=fs.dot(ps),u=a*c-o*o;if(u===0)return i.set(0,0,0),null;let d=1/u,f=(c*s-o*l)*d,p=(a*l-o*s)*d;return i.set(1-f-p,p,f)}static containsPoint(e,t,n,r){return this.getBarycoord(e,t,n,r,ms)!==null&&ms.x>=0&&ms.y>=0&&ms.x+ms.y<=1}static getInterpolation(e,t,n,r,i,a,o,s){return this.getBarycoord(e,t,n,r,ms)===null?(s.x=0,s.y=0,`z`in s&&(s.z=0),`w`in s&&(s.w=0),null):(s.setScalar(0),s.addScaledVector(i,ms.x),s.addScaledVector(a,ms.y),s.addScaledVector(o,ms.z),s)}static getInterpolatedAttribute(e,t,n,r,i,a){return xs.setScalar(0),Ss.setScalar(0),Cs.setScalar(0),xs.fromBufferAttribute(e,t),Ss.fromBufferAttribute(e,n),Cs.fromBufferAttribute(e,r),a.setScalar(0),a.addScaledVector(xs,i.x),a.addScaledVector(Ss,i.y),a.addScaledVector(Cs,i.z),a}static isFrontFacing(e,t,n,r){return ds.subVectors(n,t),fs.subVectors(e,t),ds.cross(fs).dot(r)<0}set(e,t,n){return this.a.copy(e),this.b.copy(t),this.c.copy(n),this}setFromPointsAndIndices(e,t,n,r){return this.a.copy(e[t]),this.b.copy(e[n]),this.c.copy(e[r]),this}setFromAttributeAndIndices(e,t,n,r){return this.a.fromBufferAttribute(e,t),this.b.fromBufferAttribute(e,n),this.c.fromBufferAttribute(e,r),this}clone(){return new this.constructor().copy(this)}copy(e){return this.a.copy(e.a),this.b.copy(e.b),this.c.copy(e.c),this}getArea(){return ds.subVectors(this.c,this.b),fs.subVectors(this.a,this.b),ds.cross(fs).length()*.5}getMidpoint(e){return e.addVectors(this.a,this.b).add(this.c).multiplyScalar(1/3)}getNormal(t){return e.getNormal(this.a,this.b,this.c,t)}getPlane(e){return e.setFromCoplanarPoints(this.a,this.b,this.c)}getBarycoord(t,n){return e.getBarycoord(t,this.a,this.b,this.c,n)}getInterpolation(t,n,r,i,a){return e.getInterpolation(t,this.a,this.b,this.c,n,r,i,a)}containsPoint(t){return e.containsPoint(t,this.a,this.b,this.c)}isFrontFacing(t){return e.isFrontFacing(this.a,this.b,this.c,t)}intersectsBox(e){return e.intersectsTriangle(this)}closestPointToPoint(e,t){let n=this.a,r=this.b,i=this.c,a,o;hs.subVectors(r,n),gs.subVectors(i,n),vs.subVectors(e,n);let s=hs.dot(vs),c=gs.dot(vs);if(s<=0&&c<=0)return t.copy(n);ys.subVectors(e,r);let l=hs.dot(ys),u=gs.dot(ys);if(l>=0&&u<=l)return t.copy(r);let d=s*u-l*c;if(d<=0&&s>=0&&l<=0&&s-l>0)return a=s/(s-l),t.copy(n).addScaledVector(hs,a);bs.subVectors(e,i);let f=hs.dot(bs),p=gs.dot(bs);if(p>=0&&f<=p)return t.copy(i);let m=f*c-s*p;if(m<=0&&c>=0&&p<=0)return o=c/(c-p),t.copy(n).addScaledVector(gs,o);let h=l*p-f*u;if(h<=0&&u-l>=0&&f-p>=0)return _s.subVectors(i,r),o=(u-l)/(u-l+(f-p)),t.copy(r).addScaledVector(_s,o);let g=1/(h+m+d);return a=m*g,o=d*g,t.copy(n).addScaledVector(hs,a).addScaledVector(gs,o)}equals(e){return e.a.equals(this.a)&&e.b.equals(this.b)&&e.c.equals(this.c)}},Ts=class{constructor(e=new H(1/0,1/0,1/0),t=new H(-1/0,-1/0,-1/0)){this.isBox3=!0,this.min=e,this.max=t}set(e,t){return this.min.copy(e),this.max.copy(t),this}setFromArray(e){this.makeEmpty();for(let t=0,n=e.length;t<n;t+=3)this.expandByPoint(ec.fromArray(e,t));return this}setFromBufferAttribute(e){this.makeEmpty();for(let t=0,n=e.count;t<n;t++)this.expandByPoint(ec.fromBufferAttribute(e,t));return this}setFromPoints(e){this.makeEmpty();for(let t=0,n=e.length;t<n;t++)this.expandByPoint(e[t]);return this}setFromCenterAndSize(e,t){let n=ec.copy(t).multiplyScalar(.5);return this.min.copy(e).sub(n),this.max.copy(e).add(n),this}setFromObject(e,t=!1){return this.makeEmpty(),this.expandByObject(e,t)}clone(){return new this.constructor().copy(this)}copy(e){return this.min.copy(e.min),this.max.copy(e.max),this}makeEmpty(){return this.min.x=this.min.y=this.min.z=1/0,this.max.x=this.max.y=this.max.z=-1/0,this}isEmpty(){return this.max.x<this.min.x||this.max.y<this.min.y||this.max.z<this.min.z}getCenter(e){return this.isEmpty()?e.set(0,0,0):e.addVectors(this.min,this.max).multiplyScalar(.5)}getSize(e){return this.isEmpty()?e.set(0,0,0):e.subVectors(this.max,this.min)}expandByPoint(e){return this.min.min(e),this.max.max(e),this}expandByVector(e){return this.min.sub(e),this.max.add(e),this}expandByScalar(e){return this.min.addScalar(-e),this.max.addScalar(e),this}expandByObject(e,t=!1){e.updateWorldMatrix(!1,!1);let n=e.geometry;if(n!==void 0){let r=n.getAttribute(`position`);if(t===!0&&r!==void 0&&e.isInstancedMesh!==!0&&e.isBatchedMesh!==!0)for(let t=0,n=r.count;t<n;t++)e.isMesh===!0?e.getVertexPosition(t,ec):ec.fromBufferAttribute(r,t),ec.applyMatrix4(e.matrixWorld),this.expandByPoint(ec);else e.boundingBox===void 0?(n.boundingBox===null&&n.computeBoundingBox(),tc.copy(n.boundingBox)):(e.boundingBox===null&&e.computeBoundingBox(),tc.copy(e.boundingBox)),tc.applyMatrix4(e.matrixWorld),this.union(tc)}let r=e.children;for(let e=0,n=r.length;e<n;e++)this.expandByObject(r[e],t);return this}containsPoint(e){return e.x>=this.min.x&&e.x<=this.max.x&&e.y>=this.min.y&&e.y<=this.max.y&&e.z>=this.min.z&&e.z<=this.max.z}containsBox(e){return this.min.x<=e.min.x&&e.max.x<=this.max.x&&this.min.y<=e.min.y&&e.max.y<=this.max.y&&this.min.z<=e.min.z&&e.max.z<=this.max.z}getParameter(e,t){return t.set((e.x-this.min.x)/(this.max.x-this.min.x),(e.y-this.min.y)/(this.max.y-this.min.y),(e.z-this.min.z)/(this.max.z-this.min.z))}intersectsBox(e){return e.max.x>=this.min.x&&e.min.x<=this.max.x&&e.max.y>=this.min.y&&e.min.y<=this.max.y&&e.max.z>=this.min.z&&e.min.z<=this.max.z}intersectsSphere(e){return!e.isEmpty()&&(this.clampPoint(e.center,ec),ec.distanceToSquared(e.center)<=e.radius*e.radius)}intersectsPlane(e){let t,n;return e.normal.x>0?(t=e.normal.x*this.min.x,n=e.normal.x*this.max.x):(t=e.normal.x*this.max.x,n=e.normal.x*this.min.x),e.normal.y>0?(t+=e.normal.y*this.min.y,n+=e.normal.y*this.max.y):(t+=e.normal.y*this.max.y,n+=e.normal.y*this.min.y),e.normal.z>0?(t+=e.normal.z*this.min.z,n+=e.normal.z*this.max.z):(t+=e.normal.z*this.max.z,n+=e.normal.z*this.min.z),t<=-e.constant&&n>=-e.constant}intersectsTriangle(e){if(this.isEmpty()||(this.getCenter(cc),lc.subVectors(this.max,cc),nc.subVectors(e.a,cc),rc.subVectors(e.b,cc),ic.subVectors(e.c,cc),!pc(fc,nc,rc,ic,lc)))return!1;ac.subVectors(rc,nc),oc.subVectors(ic,rc),sc.subVectors(nc,ic);let t=[0,-ac.z,ac.y,0,-oc.z,oc.y,0,-sc.z,sc.y,ac.z,0,-ac.x,oc.z,0,-oc.x,sc.z,0,-sc.x,-ac.y,ac.x,0,-oc.y,oc.x,0,-sc.y,sc.x,0];return pc(t,nc,rc,ic,lc)?(uc.crossVectors(ac,oc),t=[uc.x,uc.y,uc.z],pc(t,nc,rc,ic,lc)):!1}clampPoint(e,t){return t.copy(e).clamp(this.min,this.max)}distanceToPoint(e){return this.clampPoint(e,ec).distanceTo(e)}getBoundingSphere(e){return this.isEmpty()?e.makeEmpty():(this.getCenter(e.center),e.radius=this.getSize(ec).length()*.5),e}intersect(e){return this.min.max(e.min),this.max.min(e.max),this.isEmpty()&&this.makeEmpty(),this}union(e){return this.min.min(e.min),this.max.max(e.max),this}applyMatrix4(e){return this.isEmpty()||(Es[0].set(this.min.x,this.min.y,this.min.z).applyMatrix4(e),Es[1].set(this.min.x,this.min.y,this.max.z).applyMatrix4(e),Es[2].set(this.min.x,this.max.y,this.min.z).applyMatrix4(e),Es[3].set(this.min.x,this.max.y,this.max.z).applyMatrix4(e),Es[4].set(this.max.x,this.min.y,this.min.z).applyMatrix4(e),Es[5].set(this.max.x,this.min.y,this.max.z).applyMatrix4(e),Es[6].set(this.max.x,this.max.y,this.min.z).applyMatrix4(e),Es[7].set(this.max.x,this.max.y,this.max.z).applyMatrix4(e),this.setFromPoints(Es)),this}translate(e){return this.min.add(e),this.max.add(e),this}equals(e){return e.min.equals(this.min)&&e.max.equals(this.max)}toJSON(){return{min:this.min.toArray(),max:this.max.toArray()}}fromJSON(e){return this.min.fromArray(e.min),this.max.fromArray(e.max),this}},Es=[new H,new H,new H,new H,new H,new H,new H,new H],ec=new H,tc=new Ts,nc=new H,rc=new H,ic=new H,ac=new H,oc=new H,sc=new H,cc=new H,lc=new H,uc=new H,dc=new H,fc=[1,0,0,0,1,0,0,0,1];function pc(e,t,n,r,i){for(let a=0,o=e.length-3;a<=o;a+=3){dc.fromArray(e,a);let o=i.x*Math.abs(dc.x)+i.y*Math.abs(dc.y)+i.z*Math.abs(dc.z),s=t.dot(dc),c=n.dot(dc),l=r.dot(dc);if(Math.max(-Math.max(s,c,l),Math.min(s,c,l))>o)return!1}return!0}var mc=new H,hc=new V,gc=0,_c=class extends _i{constructor(e,t,n=!1){if(super(),Array.isArray(e))throw TypeError(`THREE.BufferAttribute: array should be a Typed Array.`);this.isBufferAttribute=!0,Object.defineProperty(this,"id",{value:gc++}),this.name=``,this.array=e,this.itemSize=t,this.count=e===void 0?0:e.length/t,this.normalized=n,this.usage=ci,this.updateRanges=[],this.gpuType=xt,this.version=0,this._normalizationScale=e===void 0?void 0:Ei(e)}onUploadCallback(){}set needsUpdate(e){e===!0&&this.version++}setUsage(e){return this.usage=e,this}addUpdateRange(e,t){this.updateRanges.push({start:e,count:t})}clearUpdateRanges(){this.updateRanges.length=0}copy(e){return this.name=e.name,this.array=new e.array.constructor(e.array),this.itemSize=e.itemSize,this.count=e.count,this.normalized=e.normalized,this.usage=e.usage,this.gpuType=e.gpuType,this._normalizationScale=e._normalizationScale,this}copyAt(e,t,n){e*=this.itemSize,n*=t.itemSize;for(let r=0,i=this.itemSize;r<i;r++)this.array[e+r]=t.array[n+r];return this}copyArray(e){return this.array.set(e),this}applyMatrix3(e){if(this.itemSize===2)for(let t=0,n=this.count;t<n;t++)hc.fromBufferAttribute(this,t),hc.applyMatrix3(e),this.setXY(t,hc.x,hc.y);else if(this.itemSize===3)for(let t=0,n=this.count;t<n;t++)mc.fromBufferAttribute(this,t),mc.applyMatrix3(e),this.setXYZ(t,mc.x,mc.y,mc.z);return this}applyMatrix4(e){for(let t=0,n=this.count;t<n;t++)mc.fromBufferAttribute(this,t),mc.applyMatrix4(e),this.setXYZ(t,mc.x,mc.y,mc.z);return this}applyNormalMatrix(e){for(let t=0,n=this.count;t<n;t++)mc.fromBufferAttribute(this,t),mc.applyNormalMatrix(e),this.setXYZ(t,mc.x,mc.y,mc.z);return this}transformDirection(e){for(let t=0,n=this.count;t<n;t++)mc.fromBufferAttribute(this,t),mc.transformDirection(e),this.setXYZ(t,mc.x,mc.y,mc.z);return this}set(e,t=0){return this.array.set(e,t),this}getComponent(e,t){let n=this.array[e*this.itemSize+t];return this.normalized&&(n=this._denormalize(n)),n}setComponent(e,t,n){return this.normalized&&(n=this._normalize(n)),this.array[e*this.itemSize+t]=n,this}getX(e){let t=this.array[e*this.itemSize];return this.normalized&&(t=this._denormalize(t)),t}setX(e,t){return this.normalized&&(t=this._normalize(t)),this.array[e*this.itemSize]=t,this}getY(e){let t=this.array[e*this.itemSize+1];return this.normalized&&(t=this._denormalize(t)),t}setY(e,t){return this.normalized&&(t=this._normalize(t)),this.array[e*this.itemSize+1]=t,this}getZ(e){let t=this.array[e*this.itemSize+2];return this.normalized&&(t=this._denormalize(t)),t}setZ(e,t){return this.normalized&&(t=this._normalize(t)),this.array[e*this.itemSize+2]=t,this}getW(e){let t=this.array[e*this.itemSize+3];return this.normalized&&(t=this._denormalize(t)),t}setW(e,t){return this.normalized&&(t=this._normalize(t)),this.array[e*this.itemSize+3]=t,this}setXY(e,t,n){return e*=this.itemSize,this.normalized&&(t=this._normalize(t),n=this._normalize(n)),this.array[e+0]=t,this.array[e+1]=n,this}setXYZ(e,t,n,r){return e*=this.itemSize,this.normalized&&(t=this._normalize(t),n=this._normalize(n),r=this._normalize(r)),this.array[e+0]=t,this.array[e+1]=n,this.array[e+2]=r,this}setXYZW(e,t,n,r,i){return e*=this.itemSize,this.normalized&&(t=this._normalize(t),n=this._normalize(n),r=this._normalize(r),i=this._normalize(i)),this.array[e+0]=t,this.array[e+1]=n,this.array[e+2]=r,this.array[e+3]=i,this}onUpload(e){return this.onUploadCallback=e,this}clone(){return new this.constructor(this.array,this.itemSize).copy(this)}toJSON(){let e={itemSize:this.itemSize,type:this.array.constructor.name,array:Array.from(this.array),normalized:this.normalized};return e.name=this.name,e.usage=this.usage,e.gpuType=this.gpuType,e}dispose(){this.dispatchEvent({type:`dispose`})}_denormalize(e){let t=this._normalizationScale;return t===void 0?ea(e,this.array):Math.max(e/t,-1)}_normalize(e){let t=this._normalizationScale;return t===void 0?ta(e,this.array):Math.round(e*t)}},vc=class extends _c{constructor(e,t,n){super(new Uint16Array(e),t,n)}},yc=class extends _c{constructor(e,t,n){super(new Uint32Array(e),t,n)}},bc=class extends _c{constructor(e,t,n){super(new Float32Array(e),t,n)}},xc=new Ts,Sc=new H,Cc=new H,wc=class{constructor(e=new H,t=-1){this.isSphere=!0,this.center=e,this.radius=t}set(e,t){return this.center.copy(e),this.radius=t,this}setFromPoints(e,t){let n=this.center;t===void 0?xc.setFromPoints(e).getCenter(n):n.copy(t);let r=0;for(let t=0,i=e.length;t<i;t++)r=Math.max(r,n.distanceToSquared(e[t]));return this.radius=Math.sqrt(r),this}copy(e){return this.center.copy(e.center),this.radius=e.radius,this}isEmpty(){return this.radius<0}makeEmpty(){return this.center.set(0,0,0),this.radius=-1,this}containsPoint(e){return this.radius>=0&&e.distanceToSquared(this.center)<=this.radius*this.radius}distanceToPoint(e){return e.distanceTo(this.center)-this.radius}intersectsSphere(e){if(this.isEmpty()||e.isEmpty())return!1;let t=this.radius+e.radius;return e.center.distanceToSquared(this.center)<=t*t}intersectsBox(e){return e.intersectsSphere(this)}intersectsPlane(e){return Math.abs(e.distanceToPoint(this.center))<=this.radius}clampPoint(e,t){let n=this.center.distanceToSquared(e);return t.copy(e),n>this.radius*this.radius&&(t.sub(this.center).normalize(),t.multiplyScalar(this.radius).add(this.center)),t}getBoundingBox(e){return this.isEmpty()?e.makeEmpty():(e.set(this.center,this.center),e.expandByScalar(this.radius)),e}applyMatrix4(e){return this.center.applyMatrix4(e),this.radius*=e.getMaxScaleOnAxis(),this}translate(e){return this.center.add(e),this}expandByPoint(e){if(this.isEmpty())return this.center.copy(e),this.radius=0,this;Sc.subVectors(e,this.center);let t=Sc.lengthSq();if(t>this.radius*this.radius){let e=Math.sqrt(t),n=(e-this.radius)*.5;this.center.addScaledVector(Sc,n/e),this.radius+=n}return this}union(e){return e.isEmpty()||(this.isEmpty()?this.copy(e):this.center.equals(e.center)===!0?this.radius=Math.max(this.radius,e.radius):(Cc.subVectors(e.center,this.center).setLength(e.radius),this.expandByPoint(Sc.copy(e.center).add(Cc)),this.expandByPoint(Sc.copy(e.center).sub(Cc)))),this}equals(e){return e.center.equals(this.center)&&e.radius===this.radius}clone(){return new this.constructor().copy(this)}toJSON(){return{radius:this.radius,center:this.center.toArray()}}fromJSON(e){return this.radius=e.radius,this.center.fromArray(e.center),this}},Tc=0,Ec=new W,el=new es,tl=new H,nl=new Ts,rl=new Ts,il=new H,al=new H,ol=new H,sl=class e extends _i{constructor(){super(),this.isBufferGeometry=!0,Object.defineProperty(this,"id",{value:Tc++}),this.uuid=Si(),this.name=``,this.type=`BufferGeometry`,this.index=null,this.indirect=null,this.indirectOffset=0,this.attributes={},this.morphAttributes={},this.morphTargetsRelative=!1,this.groups=[],this.boundingBox=null,this.boundingSphere=null,this.drawRange={start:0,count:1/0},this.userData={},this._transformed=!1}getIndex(){return this.index}setIndex(e){return this.index=Array.isArray(e)?new(function(e){for(let t=e.length-1;t>=0;--t)if(e[t]>=65535)return!0;return!1}(e)?yc:vc)(e,1):e,this}setIndirect(e,t=0){return this.indirect=e,this.indirectOffset=t,this}getIndirect(){return this.indirect}getAttribute(e){return this.attributes[e]}setAttribute(e,t){return this.attributes[e]=t,this}deleteAttribute(e){return delete this.attributes[e],this}hasAttribute(e){return this.attributes[e]!==void 0}addGroup(e,t,n=0){this.groups.push({start:e,count:t,materialIndex:n})}clearGroups(){this.groups=[]}setDrawRange(e,t){this.drawRange.start=e,this.drawRange.count=t}applyMatrix4(e){let t=this.attributes.position;t!==void 0&&(t.applyMatrix4(e),t.needsUpdate=!0);let n=this.attributes.normal;if(n!==void 0){let t=new U().getNormalMatrix(e);n.applyNormalMatrix(t),n.needsUpdate=!0}let r=this.attributes.tangent;return r!==void 0&&(r.transformDirection(e),r.needsUpdate=!0),this.boundingBox!==null&&this.computeBoundingBox(),this.boundingSphere!==null&&this.computeBoundingSphere(),this._transformed=!0,this}applyQuaternion(e){return Ec.makeRotationFromQuaternion(e),this.applyMatrix4(Ec),this}rotateX(e){return Ec.makeRotationX(e),this.applyMatrix4(Ec),this}rotateY(e){return Ec.makeRotationY(e),this.applyMatrix4(Ec),this}rotateZ(e){return Ec.makeRotationZ(e),this.applyMatrix4(Ec),this}translate(e,t,n){return Ec.makeTranslation(e,t,n),this.applyMatrix4(Ec),this}scale(e,t,n){return Ec.makeScale(e,t,n),this.applyMatrix4(Ec),this}lookAt(e){return el.lookAt(e),el.updateMatrix(),this.applyMatrix4(el.matrix),this}center(){return this.computeBoundingBox(),this.boundingBox.getCenter(tl).negate(),this.translate(tl.x,tl.y,tl.z),this}setFromPoints(e){let t=this.getAttribute(`position`);if(t===void 0){let t=[];for(let n=0,r=e.length;n<r;n++){let r=e[n];t.push(r.x,r.y,r.z||0)}this.setAttribute(`position`,new bc(t,3))}else{let n=Math.min(e.length,t.count);for(let r=0;r<n;r++){let n=e[r];t.setXYZ(r,n.x,n.y,n.z||0)}e.length>t.count&&R(`BufferGeometry: Buffer size too small for points data. Use .dispose() and create a new geometry.`),t.needsUpdate=!0}return this}computeBoundingBox(){this.boundingBox===null&&(this.boundingBox=new Ts);let e=this.attributes.position,t=this.morphAttributes.position;if(e&&e.isGLBufferAttribute)z(`BufferGeometry.computeBoundingBox(): GLBufferAttribute requires a manual bounding box.`,this),this.boundingBox.set(new H(-1/0,-1/0,-1/0),new H(1/0,1/0,1/0));else{if(e!==void 0){if(this.boundingBox.setFromBufferAttribute(e),t)for(let e=0,n=t.length;e<n;e++){let n=t[e];nl.setFromBufferAttribute(n),this.morphTargetsRelative?(al.addVectors(this.boundingBox.min,nl.min),ol.addVectors(this.boundingBox.max,nl.max),this.boundingBox.expandByPoint(al),this.boundingBox.expandByPoint(ol)):(this.boundingBox.expandByPoint(nl.min),this.boundingBox.expandByPoint(nl.max))}}else this.boundingBox.makeEmpty();(isNaN(this.boundingBox.min.x)||isNaN(this.boundingBox.min.y)||isNaN(this.boundingBox.min.z))&&z(`BufferGeometry.computeBoundingBox(): Computed min/max have NaN values. The "position" attribute is likely to have NaN values.`,this)}}computeBoundingSphere(){this.boundingSphere===null&&(this.boundingSphere=new wc);let e=this.attributes.position,t=this.morphAttributes.position;if(e&&e.isGLBufferAttribute)z(`BufferGeometry.computeBoundingSphere(): GLBufferAttribute requires a manual bounding sphere.`,this),this.boundingSphere.set(new H,1/0);else if(e){let n=this.boundingSphere.center;if(nl.setFromBufferAttribute(e),t)for(let e=0,n=t.length;e<n;e++){let n=t[e];rl.setFromBufferAttribute(n),this.morphTargetsRelative?(al.addVectors(nl.min,rl.min),ol.addVectors(nl.max,rl.max),nl.expandByPoint(al),nl.expandByPoint(ol)):(nl.expandByPoint(rl.min),nl.expandByPoint(rl.max))}nl.getCenter(n);let r=0;for(let t=0,i=e.count;t<i;t++)il.fromBufferAttribute(e,t),r=Math.max(r,n.distanceToSquared(il));if(t)for(let i=0,a=t.length;i<a;i++){let a=t[i],o=this.morphTargetsRelative;for(let t=0,i=a.count;t<i;t++)il.fromBufferAttribute(a,t),o&&(tl.fromBufferAttribute(e,t),il.add(tl)),r=Math.max(r,n.distanceToSquared(il))}this.boundingSphere.radius=Math.sqrt(r),isNaN(this.boundingSphere.radius)&&z(`BufferGeometry.computeBoundingSphere(): Computed radius is NaN. The "position" attribute is likely to have NaN values.`,this)}}computeTangents(){let e=this.index,t=this.attributes;if(e===null||t.position===void 0||t.normal===void 0||t.uv===void 0){z(`BufferGeometry: .computeTangents() failed. Missing required attributes (index, position, normal or uv)`);return}let n=t.position,r=t.normal,i=t.uv,a=this.getAttribute(`tangent`);(a===void 0||a.count!==n.count)&&(a=new _c(new Float32Array(4*n.count),4),this.setAttribute(`tangent`,a));let o=[],s=[],c=new Uint8Array(n.count);for(let e=0;e<n.count;e++)o[e]=new H,s[e]=new H;let l=new H,u=new H,d=new H,f=new V,p=new V,m=new V,h=new H,g=new H;function _(e,t,r){c[e]=c[t]=c[r]=1,l.fromBufferAttribute(n,e),u.fromBufferAttribute(n,t),d.fromBufferAttribute(n,r),f.fromBufferAttribute(i,e),p.fromBufferAttribute(i,t),m.fromBufferAttribute(i,r),u.sub(l),d.sub(l),p.sub(f),m.sub(f);let a=1/(p.x*m.y-m.x*p.y);isFinite(a)&&(h.copy(u).multiplyScalar(m.y).addScaledVector(d,-p.y).multiplyScalar(a),g.copy(d).multiplyScalar(p.x).addScaledVector(u,-m.x).multiplyScalar(a),o[e].add(h),o[t].add(h),o[r].add(h),s[e].add(g),s[t].add(g),s[r].add(g))}let v=this.groups;v.length===0&&(v=[{start:0,count:e.count}]);for(let t=0,n=v.length;t<n;++t){let n=v[t],r=n.start,i=n.count;for(let t=r,n=Math.min(e.count,r+i);t<n;t+=3)_(e.getX(t+0),e.getX(t+1),e.getX(t+2))}let y=new H,b=new H,x=new H,S=new H;function C(e){x.fromBufferAttribute(r,e),S.copy(x);let t=o[e];y.copy(t),y.sub(x.multiplyScalar(x.dot(t))).normalize(),y.lengthSq()===0&&(Math.abs(S.x)<.9?y.set(1,0,0):y.set(0,1,0),y.crossVectors(S,y).normalize()),b.crossVectors(S,t);let n=b.dot(s[e])<0?-1:1;a.setXYZW(e,y.x,y.y,y.z,n)}for(let e=0,t=n.count;e<t;++e)c[e]&&C(e);this._transformed=!0}computeVertexNormals(){let e=this.index,t=this.getAttribute(`position`);if(t!==void 0){let n=this.getAttribute(`normal`);if(n===void 0||n.count!==t.count)n=new _c(new Float32Array(t.count*3),3),this.setAttribute(`normal`,n);else for(let e=0,t=n.count;e<t;e++)n.setXYZ(e,0,0,0);let r=new H,i=new H,a=new H,o=new H,s=new H,c=new H,l=new H,u=new H;if(e)for(let d=0,f=e.count;d<f;d+=3){let f=e.getX(d+0),p=e.getX(d+1),m=e.getX(d+2);r.fromBufferAttribute(t,f),i.fromBufferAttribute(t,p),a.fromBufferAttribute(t,m),l.subVectors(a,i),u.subVectors(r,i),l.cross(u),o.fromBufferAttribute(n,f),s.fromBufferAttribute(n,p),c.fromBufferAttribute(n,m),o.add(l),s.add(l),c.add(l),n.setXYZ(f,o.x,o.y,o.z),n.setXYZ(p,s.x,s.y,s.z),n.setXYZ(m,c.x,c.y,c.z)}else for(let e=0,o=t.count;e<o;e+=3)r.fromBufferAttribute(t,e+0),i.fromBufferAttribute(t,e+1),a.fromBufferAttribute(t,e+2),l.subVectors(a,i),u.subVectors(r,i),l.cross(u),n.setXYZ(e+0,l.x,l.y,l.z),n.setXYZ(e+1,l.x,l.y,l.z),n.setXYZ(e+2,l.x,l.y,l.z);this.normalizeNormals(),n.needsUpdate=!0}}normalizeNormals(){let e=this.attributes.normal;for(let t=0,n=e.count;t<n;t++)il.fromBufferAttribute(e,t),il.normalize(),e.setXYZ(t,il.x,il.y,il.z)}toNonIndexed(){function t(e,t){let n=e.array,r=e.itemSize,i=e.normalized,a=new n.constructor(t.length*r),o=0,s=0;for(let i=0,c=t.length;i<c;i++){o=e.isInterleavedBufferAttribute?t[i]*e.data.stride+e.offset:t[i]*r;for(let e=0;e<r;e++)a[s++]=n[o++]}return new _c(a,r,i)}if(this.index===null)return R(`BufferGeometry.toNonIndexed(): BufferGeometry is already non-indexed.`),this;let n=new e,r=this.index.array,i=this.attributes;for(let e in i){let a=t(i[e],r);n.setAttribute(e,a)}let a=this.morphAttributes;for(let e in a){let i=[],o=a[e];for(let e=0,n=o.length;e<n;e++){let n=t(o[e],r);i.push(n)}n.morphAttributes[e]=i}n.morphTargetsRelative=this.morphTargetsRelative;let o=this.groups;for(let e=0,t=o.length;e<t;e++){let t=o[e];n.addGroup(t.start,t.count,t.materialIndex)}return n}toJSON(){let e={metadata:{version:4.7,type:`BufferGeometry`,generator:`BufferGeometry.toJSON`}};if(e.uuid=this.uuid,e.type=this.parameters!==void 0&&this._transformed===!0?`BufferGeometry`:this.type,e.name=this.name,Object.keys(this.userData).length>0&&(e.userData=this.userData),this.parameters!==void 0&&this._transformed!==!0){let t=this.parameters;for(let n in t)t[n]!==void 0&&(e[n]=t[n]);return e}e.data={attributes:{}};let t=this.index;t!==null&&(e.data.index={type:t.array.constructor.name,array:Array.prototype.slice.call(t.array)});let n=this.attributes;for(let t in n){let r=n[t];e.data.attributes[t]=r.toJSON(e.data)}let r={},i=!1;for(let t in this.morphAttributes){let n=this.morphAttributes[t],a=[];for(let t=0,r=n.length;t<r;t++){let r=n[t];a.push(r.toJSON(e.data))}a.length>0&&(r[t]=a,i=!0)}i&&(e.data.morphAttributes=r,e.data.morphTargetsRelative=this.morphTargetsRelative);let a=this.groups;a.length>0&&(e.data.groups=JSON.parse(JSON.stringify(a)));let o=this.boundingSphere;return o!==null&&(e.data.boundingSphere=o.toJSON()),e}clone(){return new this.constructor().copy(this)}copy(e){this.index=null,this.attributes={},this.morphAttributes={},this.groups=[],this.boundingBox=null,this.boundingSphere=null;let t={};this.name=e.name;let n=e.index;n!==null&&this.setIndex(n.clone());let r=e.attributes;for(let e in r){let n=r[e];this.setAttribute(e,n.clone(t))}let i=e.morphAttributes;for(let e in i){let n=[],r=i[e];for(let e=0,i=r.length;e<i;e++)n.push(r[e].clone(t));this.morphAttributes[e]=n}this.morphTargetsRelative=e.morphTargetsRelative;let a=e.groups;for(let e=0,t=a.length;e<t;e++){let t=a[e];this.addGroup(t.start,t.count,t.materialIndex)}let o=e.boundingBox;o!==null&&(this.boundingBox=o.clone());let s=e.boundingSphere;return s!==null&&(this.boundingSphere=s.clone()),this.drawRange.start=e.drawRange.start,this.drawRange.count=e.drawRange.count,this.userData=e.userData,this._transformed=e._transformed,this}dispose(){this.dispatchEvent({type:`dispose`})}},cl=class{constructor(e,t){this.isInterleavedBuffer=!0,this.array=e,this.stride=t,this.count=e===void 0?0:e.length/t,this.usage=ci,this.updateRanges=[],this.version=0,this.uuid=Si()}onUploadCallback(){}set needsUpdate(e){e===!0&&this.version++}setUsage(e){return this.usage=e,this}addUpdateRange(e,t){this.updateRanges.push({start:e,count:t})}clearUpdateRanges(){this.updateRanges.length=0}copy(e){return this.array=new e.array.constructor(e.array),this.count=e.count,this.stride=e.stride,this.usage=e.usage,this}copyAt(e,t,n){e*=this.stride,n*=t.stride;for(let r=0,i=this.stride;r<i;r++)this.array[e+r]=t.array[n+r];return this}set(e,t=0){return this.array.set(e,t),this}clone(e){e.arrayBuffers===void 0&&(e.arrayBuffers={});let t=ll(this.array);e.arrayBuffers[t]===void 0&&(e.arrayBuffers[t]=this.array.slice(0).buffer);let n=new this.array.constructor(e.arrayBuffers[t]),r=new this.constructor(n,this.stride);return r.setUsage(this.usage),r}onUpload(e){return this.onUploadCallback=e,this}toJSON(e){e.arrayBuffers===void 0&&(e.arrayBuffers={});let t=ll(this.array);e.arrayBuffers[t]===void 0&&(e.arrayBuffers[t]=Array.from(new Uint32Array(this.array.slice(0).buffer)));let n={uuid:this.uuid,buffer:t,type:this.array.constructor.name,stride:this.stride};return n.usage=this.usage,n}};function ll(e){return e.buffer._uuid===void 0&&(e.buffer._uuid=Si()),e.byteOffset===0&&e.byteLength===e.buffer.byteLength?e.buffer._uuid:e.buffer._uuid+`:`+e.byteOffset+`:`+e.byteLength}var ul=new H,dl=class e{constructor(e,t,n,r=!1){this.isInterleavedBufferAttribute=!0,this.name=``,this.data=e,this.itemSize=t,this.offset=n,this.normalized=r,this._normalizationScale=e===void 0?void 0:Ei(e.array)}get count(){return this.data.count}get array(){return this.data.array}set needsUpdate(e){this.data.needsUpdate=e}applyMatrix4(e){for(let t=0,n=this.data.count;t<n;t++)ul.fromBufferAttribute(this,t),ul.applyMatrix4(e),this.setXYZ(t,ul.x,ul.y,ul.z);return this}applyNormalMatrix(e){for(let t=0,n=this.count;t<n;t++)ul.fromBufferAttribute(this,t),ul.applyNormalMatrix(e),this.setXYZ(t,ul.x,ul.y,ul.z);return this}transformDirection(e){for(let t=0,n=this.count;t<n;t++)ul.fromBufferAttribute(this,t),ul.transformDirection(e),this.setXYZ(t,ul.x,ul.y,ul.z);return this}getComponent(e,t){let n=this.array[e*this.data.stride+this.offset+t];return this.normalized&&(n=this._denormalize(n)),n}setComponent(e,t,n){return this.normalized&&(n=this._normalize(n)),this.data.array[e*this.data.stride+this.offset+t]=n,this}setX(e,t){return this.normalized&&(t=this._normalize(t)),this.data.array[e*this.data.stride+this.offset]=t,this}setY(e,t){return this.normalized&&(t=this._normalize(t)),this.data.array[e*this.data.stride+this.offset+1]=t,this}setZ(e,t){return this.normalized&&(t=this._normalize(t)),this.data.array[e*this.data.stride+this.offset+2]=t,this}setW(e,t){return this.normalized&&(t=this._normalize(t)),this.data.array[e*this.data.stride+this.offset+3]=t,this}getX(e){let t=this.data.array[e*this.data.stride+this.offset];return this.normalized&&(t=this._denormalize(t)),t}getY(e){let t=this.data.array[e*this.data.stride+this.offset+1];return this.normalized&&(t=this._denormalize(t)),t}getZ(e){let t=this.data.array[e*this.data.stride+this.offset+2];return this.normalized&&(t=this._denormalize(t)),t}getW(e){let t=this.data.array[e*this.data.stride+this.offset+3];return this.normalized&&(t=this._denormalize(t)),t}setXY(e,t,n){return e=e*this.data.stride+this.offset,this.normalized&&(t=this._normalize(t),n=this._normalize(n)),this.data.array[e+0]=t,this.data.array[e+1]=n,this}setXYZ(e,t,n,r){return e=e*this.data.stride+this.offset,this.normalized&&(t=this._normalize(t),n=this._normalize(n),r=this._normalize(r)),this.data.array[e+0]=t,this.data.array[e+1]=n,this.data.array[e+2]=r,this}setXYZW(e,t,n,r,i){return e=e*this.data.stride+this.offset,this.normalized&&(t=this._normalize(t),n=this._normalize(n),r=this._normalize(r),i=this._normalize(i)),this.data.array[e+0]=t,this.data.array[e+1]=n,this.data.array[e+2]=r,this.data.array[e+3]=i,this}clone(t){if(t===void 0){pi(`InterleavedBufferAttribute.clone(): Cloning an interleaved buffer attribute will de-interleave buffer data.`);let e=[];for(let t=0;t<this.count;t++){let n=t*this.data.stride+this.offset;for(let t=0;t<this.itemSize;t++)e.push(this.data.array[n+t])}return new _c(new this.array.constructor(e),this.itemSize,this.normalized)}return t.interleavedBuffers===void 0&&(t.interleavedBuffers={}),t.interleavedBuffers[this.data.uuid]===void 0&&(t.interleavedBuffers[this.data.uuid]=this.data.clone(t)),new e(t.interleavedBuffers[this.data.uuid],this.itemSize,this.offset,this.normalized)}toJSON(e){if(e===void 0){pi(`InterleavedBufferAttribute.toJSON(): Serializing an interleaved buffer attribute will de-interleave buffer data.`);let e=[];for(let t=0;t<this.count;t++){let n=t*this.data.stride+this.offset;for(let t=0;t<this.itemSize;t++)e.push(this.data.array[n+t])}return{itemSize:this.itemSize,type:this.array.constructor.name,array:e,normalized:this.normalized}}return e.interleavedBuffers===void 0&&(e.interleavedBuffers={}),e.interleavedBuffers[this.data.uuid]===void 0&&(e.interleavedBuffers[this.data.uuid]=this.data.toJSON(e)),{isInterleavedBufferAttribute:!0,itemSize:this.itemSize,data:this.data.uuid,offset:this.offset,normalized:this.normalized}}_denormalize(e){let t=this._normalizationScale;return t===void 0?ea(e,this.data.array):Math.max(e/t,-1)}_normalize(e){let t=this._normalizationScale;return t===void 0?ta(e,this.data.array):Math.round(e*t)}},fl=new H,pl=new H,ml=new U,hl=class{constructor(e=new H(1,0,0),t=0){this.isPlane=!0,this.normal=e,this.constant=t}set(e,t){return this.normal.copy(e),this.constant=t,this}setComponents(e,t,n,r){return this.normal.set(e,t,n),this.constant=r,this}setFromNormalAndCoplanarPoint(e,t){return this.normal.copy(e),this.constant=-t.dot(this.normal),this}setFromCoplanarPoints(e,t,n){let r=fl.subVectors(n,t).cross(pl.subVectors(e,t)).normalize();return this.setFromNormalAndCoplanarPoint(r,e),this}copy(e){return this.normal.copy(e.normal),this.constant=e.constant,this}normalize(){let e=1/this.normal.length();return this.normal.multiplyScalar(e),this.constant*=e,this}negate(){return this.constant*=-1,this.normal.negate(),this}distanceToPoint(e){return this.normal.dot(e)+this.constant}distanceToSphere(e){return this.distanceToPoint(e.center)-e.radius}projectPoint(e,t){return t.copy(e).addScaledVector(this.normal,-this.distanceToPoint(e))}intersectLine(e,t,n=!0){let r=e.delta(fl),i=this.normal.dot(r);if(i===0)return this.distanceToPoint(e.start)===0?t.copy(e.start):null;let a=-(e.start.dot(this.normal)+this.constant)/i;return n===!0&&(a<0||a>1)?null:t.copy(e.start).addScaledVector(r,a)}intersectsLine(e){let t=this.distanceToPoint(e.start),n=this.distanceToPoint(e.end);return t<0&&n>0||n<0&&t>0}intersectsBox(e){return e.intersectsPlane(this)}intersectsSphere(e){return e.intersectsPlane(this)}coplanarPoint(e){return e.copy(this.normal).multiplyScalar(-this.constant)}applyMatrix4(e,t){let n=t||ml.getNormalMatrix(e),r=this.coplanarPoint(fl).applyMatrix4(e),i=this.normal.applyMatrix3(n).normalize();return this.constant=-r.dot(i),this}translate(e){return this.constant-=e.dot(this.normal),this}equals(e){return e.normal.equals(this.normal)&&e.constant===this.constant}clone(){return new this.constructor().copy(this)}toJSON(){return{normal:this.normal.toArray(),constant:this.constant}}fromJSON(e){return this.normal.fromArray(e.normal),this.constant=e.constant,this}},gl=0,_l=class extends _i{constructor(){super(),this.isMaterial=!0,Object.defineProperty(this,"id",{value:gl++}),this.uuid=Si(),this.name=``,this.type=`Material`,this.blending=1,this.side=0,this.vertexColors=!1,this.opacity=1,this.transparent=!1,this.alphaHash=!1,this.blendSrc=204,this.blendDst=205,this.blendEquation=100,this.blendSrcAlpha=null,this.blendDstAlpha=null,this.blendEquationAlpha=null,this.blendColor=new G(0,0,0),this.blendAlpha=0,this.depthFunc=3,this.depthTest=!0,this.depthWrite=!0,this.stencilWriteMask=255,this.stencilFunc=519,this.stencilRef=0,this.stencilFuncMask=255,this.stencilFail=si,this.stencilZFail=si,this.stencilZPass=si,this.stencilWrite=!1,this.clippingPlanes=null,this.clipIntersection=!1,this.clipShadows=!1,this.shadowSide=null,this.colorWrite=!0,this.precision=null,this.polygonOffset=!1,this.polygonOffsetFactor=0,this.polygonOffsetUnits=0,this.dithering=!1,this.alphaToCoverage=!1,this.premultipliedAlpha=!1,this.forceSinglePass=!1,this.allowOverride=!0,this.visible=!0,this.toneMapped=!0,this.userData={},this.version=0,this._alphaTest=0}get alphaTest(){return this._alphaTest}set alphaTest(e){this._alphaTest>0!=e>0&&this.version++,this._alphaTest=e}onBeforeRender(){}onBeforeCompile(){}customProgramCacheKey(){return this.onBeforeCompile.toString()}setValues(e){if(e!==void 0)for(let t in e){let n=e[t];if(n===void 0){R(`Material: parameter '${t}' has value of undefined.`);continue}let r=this[t];r===void 0?R(`Material: '${t}' is not a property of THREE.${this.type}.`):r&&r.isColor?r.set(n):r&&r.isVector2&&n&&n.isVector2||r&&r.isEuler&&n&&n.isEuler||r&&r.isVector3&&n&&n.isVector3?r.copy(n):this[t]=n}}toJSON(e){let t=e===void 0||typeof e==`string`;t&&(e={textures:{},images:{}});let n={metadata:{version:4.7,type:`Material`,generator:`Material.toJSON`}};n.uuid=this.uuid,n.type=this.type,n.blending=this.blending,n.side=this.side,n.shadowSide=this.shadowSide,n.vertexColors=this.vertexColors,n.opacity=this.opacity,n.transparent=this.transparent,n.blendSrc=this.blendSrc,n.blendDst=this.blendDst,n.blendEquation=this.blendEquation,n.blendSrcAlpha=this.blendSrcAlpha,n.blendDstAlpha=this.blendDstAlpha,n.blendEquationAlpha=this.blendEquationAlpha,n.blendColor=this.blendColor.getHex(),n.blendAlpha=this.blendAlpha,n.depthFunc=this.depthFunc,n.depthTest=this.depthTest,n.depthWrite=this.depthWrite,n.colorWrite=this.colorWrite,n.clipIntersection=this.clipIntersection,n.clipShadows=this.clipShadows,n.stencilWriteMask=this.stencilWriteMask,n.stencilFunc=this.stencilFunc,n.stencilRef=this.stencilRef,n.stencilFuncMask=this.stencilFuncMask,n.stencilFail=this.stencilFail,n.stencilZFail=this.stencilZFail,n.stencilZPass=this.stencilZPass,n.stencilWrite=this.stencilWrite,n.polygonOffset=this.polygonOffset,n.polygonOffsetFactor=this.polygonOffsetFactor,n.polygonOffsetUnits=this.polygonOffsetUnits,n.dithering=this.dithering,n.alphaTest=this.alphaTest,n.alphaHash=this.alphaHash,n.alphaToCoverage=this.alphaToCoverage,n.premultipliedAlpha=this.premultipliedAlpha,n.forceSinglePass=this.forceSinglePass,n.allowOverride=this.allowOverride,n.visible=this.visible,n.toneMapped=this.toneMapped,n.name=this.name,this.color&&this.color.isColor&&(n.color=this.color.getHex()),this.roughness!==void 0&&(n.roughness=this.roughness),this.metalness!==void 0&&(n.metalness=this.metalness),this.sheen!==void 0&&(n.sheen=this.sheen),this.sheenColor&&this.sheenColor.isColor&&(n.sheenColor=this.sheenColor.getHex()),this.sheenRoughness!==void 0&&(n.sheenRoughness=this.sheenRoughness),this.emissive&&this.emissive.isColor&&(n.emissive=this.emissive.getHex()),this.emissiveIntensity!==void 0&&(n.emissiveIntensity=this.emissiveIntensity),this.specular&&this.specular.isColor&&(n.specular=this.specular.getHex()),this.specularIntensity!==void 0&&(n.specularIntensity=this.specularIntensity),this.specularColor&&this.specularColor.isColor&&(n.specularColor=this.specularColor.getHex()),this.shininess!==void 0&&(n.shininess=this.shininess),this.clearcoat!==void 0&&(n.clearcoat=this.clearcoat),this.clearcoatRoughness!==void 0&&(n.clearcoatRoughness=this.clearcoatRoughness),this.diffuseRoughness!==void 0&&(n.diffuseRoughness=this.diffuseRoughness),this.diffuseRoughnessMap&&this.diffuseRoughnessMap.isTexture&&(n.diffuseRoughnessMap=this.diffuseRoughnessMap.toJSON(e).uuid),this.clearcoatMap&&this.clearcoatMap.isTexture&&(n.clearcoatMap=this.clearcoatMap.toJSON(e).uuid),this.clearcoatRoughnessMap&&this.clearcoatRoughnessMap.isTexture&&(n.clearcoatRoughnessMap=this.clearcoatRoughnessMap.toJSON(e).uuid),this.clearcoatNormalMap&&this.clearcoatNormalMap.isTexture&&(n.clearcoatNormalMap=this.clearcoatNormalMap.toJSON(e).uuid,n.clearcoatNormalScale=this.clearcoatNormalScale.toArray()),this.sheenColorMap&&this.sheenColorMap.isTexture&&(n.sheenColorMap=this.sheenColorMap.toJSON(e).uuid),this.sheenRoughnessMap&&this.sheenRoughnessMap.isTexture&&(n.sheenRoughnessMap=this.sheenRoughnessMap.toJSON(e).uuid),this.dispersion!==void 0&&(n.dispersion=this.dispersion),this.retroreflectivity!==void 0&&(n.retroreflectivity=this.retroreflectivity),this.iridescence!==void 0&&(n.iridescence=this.iridescence),this.iridescenceIOR!==void 0&&(n.iridescenceIOR=this.iridescenceIOR),this.iridescenceThicknessMinimum!==void 0&&(n.iridescenceThicknessMinimum=this.iridescenceThicknessMinimum),this.iridescenceThicknessMaximum!==void 0&&(n.iridescenceThicknessMaximum=this.iridescenceThicknessMaximum),this.iridescenceMap&&this.iridescenceMap.isTexture&&(n.iridescenceMap=this.iridescenceMap.toJSON(e).uuid),this.iridescenceThicknessMap&&this.iridescenceThicknessMap.isTexture&&(n.iridescenceThicknessMap=this.iridescenceThicknessMap.toJSON(e).uuid),this.anisotropy!==void 0&&(n.anisotropy=this.anisotropy),this.anisotropyRotation!==void 0&&(n.anisotropyRotation=this.anisotropyRotation),this.anisotropyMap&&this.anisotropyMap.isTexture&&(n.anisotropyMap=this.anisotropyMap.toJSON(e).uuid),this.map&&this.map.isTexture&&(n.map=this.map.toJSON(e).uuid),this.matcap&&this.matcap.isTexture&&(n.matcap=this.matcap.toJSON(e).uuid),this.alphaMap&&this.alphaMap.isTexture&&(n.alphaMap=this.alphaMap.toJSON(e).uuid),this.lightMap&&this.lightMap.isTexture&&(n.lightMap=this.lightMap.toJSON(e).uuid,n.lightMapIntensity=this.lightMapIntensity),this.aoMap&&this.aoMap.isTexture&&(n.aoMap=this.aoMap.toJSON(e).uuid,n.aoMapIntensity=this.aoMapIntensity),this.bumpMap&&this.bumpMap.isTexture&&(n.bumpMap=this.bumpMap.toJSON(e).uuid,n.bumpScale=this.bumpScale),this.normalMap&&this.normalMap.isTexture&&(n.normalMap=this.normalMap.toJSON(e).uuid,n.normalMapType=this.normalMapType,n.normalScale=this.normalScale.toArray()),this.displacementMap&&this.displacementMap.isTexture&&(n.displacementMap=this.displacementMap.toJSON(e).uuid,n.displacementScale=this.displacementScale,n.displacementBias=this.displacementBias),this.roughnessMap&&this.roughnessMap.isTexture&&(n.roughnessMap=this.roughnessMap.toJSON(e).uuid),this.metalnessMap&&this.metalnessMap.isTexture&&(n.metalnessMap=this.metalnessMap.toJSON(e).uuid),this.emissiveMap&&this.emissiveMap.isTexture&&(n.emissiveMap=this.emissiveMap.toJSON(e).uuid),this.specularMap&&this.specularMap.isTexture&&(n.specularMap=this.specularMap.toJSON(e).uuid),this.specularIntensityMap&&this.specularIntensityMap.isTexture&&(n.specularIntensityMap=this.specularIntensityMap.toJSON(e).uuid),this.specularColorMap&&this.specularColorMap.isTexture&&(n.specularColorMap=this.specularColorMap.toJSON(e).uuid),this.envMap&&this.envMap.isTexture&&(n.envMap=this.envMap.toJSON(e).uuid,this.combine!==void 0&&(n.combine=this.combine)),this.envMapRotation!==void 0&&(n.envMapRotation=this.envMapRotation.toArray()),this.envMapIntensity!==void 0&&(n.envMapIntensity=this.envMapIntensity),this.reflectivity!==void 0&&(n.reflectivity=this.reflectivity),this.refractionRatio!==void 0&&(n.refractionRatio=this.refractionRatio),this.gradientMap&&this.gradientMap.isTexture&&(n.gradientMap=this.gradientMap.toJSON(e).uuid),this.transmission!==void 0&&(n.transmission=this.transmission),this.transmissionMap&&this.transmissionMap.isTexture&&(n.transmissionMap=this.transmissionMap.toJSON(e).uuid),this.thickness!==void 0&&(n.thickness=this.thickness),this.thicknessMap&&this.thicknessMap.isTexture&&(n.thicknessMap=this.thicknessMap.toJSON(e).uuid),this.attenuationDistance!==void 0&&(n.attenuationDistance=this.attenuationDistance),this.attenuationColor!==void 0&&(n.attenuationColor=this.attenuationColor.getHex()),this.size!==void 0&&(n.size=this.size),this.sizeAttenuation!==void 0&&(n.sizeAttenuation=this.sizeAttenuation),Array.isArray(this.clippingPlanes)&&this.clippingPlanes.length>0&&(n.clippingPlanes=this.clippingPlanes.map(e=>e.toJSON())),this.rotation!==void 0&&(n.rotation=this.rotation),this.depthPacking!==void 0&&(n.depthPacking=this.depthPacking),this.linewidth!==void 0&&(n.linewidth=this.linewidth),this.linecap!==void 0&&(n.linecap=this.linecap),this.linejoin!==void 0&&(n.linejoin=this.linejoin),this.dashSize!==void 0&&(n.dashSize=this.dashSize),this.gapSize!==void 0&&(n.gapSize=this.gapSize),this.scale!==void 0&&(n.scale=this.scale),this.wireframe!==void 0&&(n.wireframe=this.wireframe),this.wireframeLinewidth!==void 0&&(n.wireframeLinewidth=this.wireframeLinewidth),this.wireframeLinecap!==void 0&&(n.wireframeLinecap=this.wireframeLinecap),this.wireframeLinejoin!==void 0&&(n.wireframeLinejoin=this.wireframeLinejoin),this.flatShading!==void 0&&(n.flatShading=this.flatShading),this.fog!==void 0&&(n.fog=this.fog),Object.keys(this.userData).length>0&&(n.userData=this.userData);function r(e){let t=[];for(let n in e){let r=e[n];delete r.metadata,t.push(r)}return t}if(t){let t=r(e.textures),i=r(e.images);t.length>0&&(n.textures=t),i.length>0&&(n.images=i)}return n}fromJSON(e,t){if(e.uuid!==void 0&&(this.uuid=e.uuid),e.name!==void 0&&(this.name=e.name),e.color!==void 0&&this.color!==void 0&&this.color.setHex(e.color),e.roughness!==void 0&&(this.roughness=e.roughness),e.metalness!==void 0&&(this.metalness=e.metalness),e.sheen!==void 0&&(this.sheen=e.sheen),e.sheenColor!==void 0&&(this.sheenColor=new G().setHex(e.sheenColor)),e.sheenRoughness!==void 0&&(this.sheenRoughness=e.sheenRoughness),e.emissive!==void 0&&this.emissive!==void 0&&this.emissive.setHex(e.emissive),e.specular!==void 0&&this.specular!==void 0&&this.specular.setHex(e.specular),e.specularIntensity!==void 0&&(this.specularIntensity=e.specularIntensity),e.specularColor!==void 0&&this.specularColor!==void 0&&this.specularColor.setHex(e.specularColor),e.shininess!==void 0&&(this.shininess=e.shininess),e.clearcoat!==void 0&&(this.clearcoat=e.clearcoat),e.clearcoatRoughness!==void 0&&(this.clearcoatRoughness=e.clearcoatRoughness),e.diffuseRoughness!==void 0&&(this.diffuseRoughness=e.diffuseRoughness),e.dispersion!==void 0&&(this.dispersion=e.dispersion),e.retroreflectivity!==void 0&&(this.retroreflectivity=e.retroreflectivity),e.iridescence!==void 0&&(this.iridescence=e.iridescence),e.iridescenceIOR!==void 0&&(this.iridescenceIOR=e.iridescenceIOR),e.iridescenceThicknessMinimum!==void 0&&(this.iridescenceThicknessMinimum=e.iridescenceThicknessMinimum),e.iridescenceThicknessMaximum!==void 0&&(this.iridescenceThicknessMaximum=e.iridescenceThicknessMaximum),e.iridescenceThicknessRange!==void 0&&(this.iridescenceThicknessMinimum=e.iridescenceThicknessRange[0],this.iridescenceThicknessMaximum=e.iridescenceThicknessRange[1]),e.transmission!==void 0&&(this.transmission=e.transmission),e.thickness!==void 0&&(this.thickness=e.thickness),e.attenuationDistance!==void 0&&(this.attenuationDistance=e.attenuationDistance===null?1/0:e.attenuationDistance),e.attenuationColor!==void 0&&this.attenuationColor!==void 0&&this.attenuationColor.setHex(e.attenuationColor),e.anisotropy!==void 0&&(this.anisotropy=e.anisotropy),e.anisotropyRotation!==void 0&&(this.anisotropyRotation=e.anisotropyRotation),e.fog!==void 0&&(this.fog=e.fog),e.flatShading!==void 0&&(this.flatShading=e.flatShading),e.blending!==void 0&&(this.blending=e.blending),e.combine!==void 0&&(this.combine=e.combine),e.side!==void 0&&(this.side=e.side),e.shadowSide!==void 0&&(this.shadowSide=e.shadowSide),e.opacity!==void 0&&(this.opacity=e.opacity),e.transparent!==void 0&&(this.transparent=e.transparent),e.alphaTest!==void 0&&(this.alphaTest=e.alphaTest),e.alphaHash!==void 0&&(this.alphaHash=e.alphaHash),e.depthFunc!==void 0&&(this.depthFunc=e.depthFunc),e.depthTest!==void 0&&(this.depthTest=e.depthTest),e.depthWrite!==void 0&&(this.depthWrite=e.depthWrite),e.colorWrite!==void 0&&(this.colorWrite=e.colorWrite),e.clippingPlanes!==void 0&&(this.clippingPlanes=e.clippingPlanes.map(e=>new hl().fromJSON(e))),e.clipIntersection!==void 0&&(this.clipIntersection=e.clipIntersection),e.clipShadows!==void 0&&(this.clipShadows=e.clipShadows),e.depthPacking!==void 0&&(this.depthPacking=e.depthPacking),e.blendSrc!==void 0&&(this.blendSrc=e.blendSrc),e.blendDst!==void 0&&(this.blendDst=e.blendDst),e.blendEquation!==void 0&&(this.blendEquation=e.blendEquation),e.blendSrcAlpha!==void 0&&(this.blendSrcAlpha=e.blendSrcAlpha),e.blendDstAlpha!==void 0&&(this.blendDstAlpha=e.blendDstAlpha),e.blendEquationAlpha!==void 0&&(this.blendEquationAlpha=e.blendEquationAlpha),e.blendColor!==void 0&&this.blendColor!==void 0&&this.blendColor.setHex(e.blendColor),e.blendAlpha!==void 0&&(this.blendAlpha=e.blendAlpha),e.stencilWriteMask!==void 0&&(this.stencilWriteMask=e.stencilWriteMask),e.stencilFunc!==void 0&&(this.stencilFunc=e.stencilFunc),e.stencilRef!==void 0&&(this.stencilRef=e.stencilRef),e.stencilFuncMask!==void 0&&(this.stencilFuncMask=e.stencilFuncMask),e.stencilFail!==void 0&&(this.stencilFail=e.stencilFail),e.stencilZFail!==void 0&&(this.stencilZFail=e.stencilZFail),e.stencilZPass!==void 0&&(this.stencilZPass=e.stencilZPass),e.stencilWrite!==void 0&&(this.stencilWrite=e.stencilWrite),e.wireframe!==void 0&&(this.wireframe=e.wireframe),e.wireframeLinewidth!==void 0&&(this.wireframeLinewidth=e.wireframeLinewidth),e.wireframeLinecap!==void 0&&(this.wireframeLinecap=e.wireframeLinecap),e.wireframeLinejoin!==void 0&&(this.wireframeLinejoin=e.wireframeLinejoin),e.rotation!==void 0&&(this.rotation=e.rotation),e.linewidth!==void 0&&(this.linewidth=e.linewidth),e.linecap!==void 0&&(this.linecap=e.linecap),e.linejoin!==void 0&&(this.linejoin=e.linejoin),e.dashSize!==void 0&&(this.dashSize=e.dashSize),e.gapSize!==void 0&&(this.gapSize=e.gapSize),e.scale!==void 0&&(this.scale=e.scale),e.polygonOffset!==void 0&&(this.polygonOffset=e.polygonOffset),e.polygonOffsetFactor!==void 0&&(this.polygonOffsetFactor=e.polygonOffsetFactor),e.polygonOffsetUnits!==void 0&&(this.polygonOffsetUnits=e.polygonOffsetUnits),e.dithering!==void 0&&(this.dithering=e.dithering),e.alphaToCoverage!==void 0&&(this.alphaToCoverage=e.alphaToCoverage),e.premultipliedAlpha!==void 0&&(this.premultipliedAlpha=e.premultipliedAlpha),e.forceSinglePass!==void 0&&(this.forceSinglePass=e.forceSinglePass),e.allowOverride!==void 0&&(this.allowOverride=e.allowOverride),e.visible!==void 0&&(this.visible=e.visible),e.toneMapped!==void 0&&(this.toneMapped=e.toneMapped),e.userData!==void 0&&(this.userData=e.userData),e.vertexColors!==void 0&&(this.vertexColors=typeof e.vertexColors==`number`?e.vertexColors>0:e.vertexColors),e.size!==void 0&&(this.size=e.size),e.sizeAttenuation!==void 0&&(this.sizeAttenuation=e.sizeAttenuation),e.map!==void 0&&(this.map=t[e.map]||null),e.matcap!==void 0&&(this.matcap=t[e.matcap]||null),e.alphaMap!==void 0&&(this.alphaMap=t[e.alphaMap]||null),e.bumpMap!==void 0&&(this.bumpMap=t[e.bumpMap]||null),e.bumpScale!==void 0&&(this.bumpScale=e.bumpScale),e.normalMap!==void 0&&(this.normalMap=t[e.normalMap]||null),e.normalMapType!==void 0&&(this.normalMapType=e.normalMapType),e.normalScale!==void 0){let t=e.normalScale;Array.isArray(t)===!1&&(t=[t,t]),this.normalScale=new V().fromArray(t)}return e.displacementMap!==void 0&&(this.displacementMap=t[e.displacementMap]||null),e.displacementScale!==void 0&&(this.displacementScale=e.displacementScale),e.displacementBias!==void 0&&(this.displacementBias=e.displacementBias),e.roughnessMap!==void 0&&(this.roughnessMap=t[e.roughnessMap]||null),e.metalnessMap!==void 0&&(this.metalnessMap=t[e.metalnessMap]||null),e.emissiveMap!==void 0&&(this.emissiveMap=t[e.emissiveMap]||null),e.emissiveIntensity!==void 0&&(this.emissiveIntensity=e.emissiveIntensity),e.specularMap!==void 0&&(this.specularMap=t[e.specularMap]||null),e.specularIntensityMap!==void 0&&(this.specularIntensityMap=t[e.specularIntensityMap]||null),e.specularColorMap!==void 0&&(this.specularColorMap=t[e.specularColorMap]||null),e.envMap!==void 0&&(this.envMap=t[e.envMap]||null),e.envMapRotation!==void 0&&this.envMapRotation.fromArray(e.envMapRotation),e.envMapIntensity!==void 0&&(this.envMapIntensity=e.envMapIntensity),e.reflectivity!==void 0&&(this.reflectivity=e.reflectivity),e.refractionRatio!==void 0&&(this.refractionRatio=e.refractionRatio),e.lightMap!==void 0&&(this.lightMap=t[e.lightMap]||null),e.lightMapIntensity!==void 0&&(this.lightMapIntensity=e.lightMapIntensity),e.aoMap!==void 0&&(this.aoMap=t[e.aoMap]||null),e.aoMapIntensity!==void 0&&(this.aoMapIntensity=e.aoMapIntensity),e.gradientMap!==void 0&&(this.gradientMap=t[e.gradientMap]||null),e.clearcoatMap!==void 0&&(this.clearcoatMap=t[e.clearcoatMap]||null),e.clearcoatRoughnessMap!==void 0&&(this.clearcoatRoughnessMap=t[e.clearcoatRoughnessMap]||null),e.clearcoatNormalMap!==void 0&&(this.clearcoatNormalMap=t[e.clearcoatNormalMap]||null),e.clearcoatNormalScale!==void 0&&(this.clearcoatNormalScale=new V().fromArray(e.clearcoatNormalScale)),e.diffuseRoughnessMap!==void 0&&(this.diffuseRoughnessMap=t[e.diffuseRoughnessMap]||null),e.iridescenceMap!==void 0&&(this.iridescenceMap=t[e.iridescenceMap]||null),e.iridescenceThicknessMap!==void 0&&(this.iridescenceThicknessMap=t[e.iridescenceThicknessMap]||null),e.transmissionMap!==void 0&&(this.transmissionMap=t[e.transmissionMap]||null),e.thicknessMap!==void 0&&(this.thicknessMap=t[e.thicknessMap]||null),e.anisotropyMap!==void 0&&(this.anisotropyMap=t[e.anisotropyMap]||null),e.sheenColorMap!==void 0&&(this.sheenColorMap=t[e.sheenColorMap]||null),e.sheenRoughnessMap!==void 0&&(this.sheenRoughnessMap=t[e.sheenRoughnessMap]||null),this}clone(){return new this.constructor().copy(this)}copy(e){this.name=e.name,this.blending=e.blending,this.side=e.side,this.vertexColors=e.vertexColors,this.opacity=e.opacity,this.transparent=e.transparent,this.blendSrc=e.blendSrc,this.blendDst=e.blendDst,this.blendEquation=e.blendEquation,this.blendSrcAlpha=e.blendSrcAlpha,this.blendDstAlpha=e.blendDstAlpha,this.blendEquationAlpha=e.blendEquationAlpha,this.blendColor.copy(e.blendColor),this.blendAlpha=e.blendAlpha,this.depthFunc=e.depthFunc,this.depthTest=e.depthTest,this.depthWrite=e.depthWrite,this.stencilWriteMask=e.stencilWriteMask,this.stencilFunc=e.stencilFunc,this.stencilRef=e.stencilRef,this.stencilFuncMask=e.stencilFuncMask,this.stencilFail=e.stencilFail,this.stencilZFail=e.stencilZFail,this.stencilZPass=e.stencilZPass,this.stencilWrite=e.stencilWrite;let t=e.clippingPlanes,n=null;if(t!==null){let e=t.length;n=Array(e);for(let r=0;r!==e;++r)n[r]=t[r].clone()}return this.clippingPlanes=n,this.clipIntersection=e.clipIntersection,this.clipShadows=e.clipShadows,this.shadowSide=e.shadowSide,this.colorWrite=e.colorWrite,this.precision=e.precision,this.polygonOffset=e.polygonOffset,this.polygonOffsetFactor=e.polygonOffsetFactor,this.polygonOffsetUnits=e.polygonOffsetUnits,this.dithering=e.dithering,this.alphaTest=e.alphaTest,this.alphaHash=e.alphaHash,this.alphaToCoverage=e.alphaToCoverage,this.premultipliedAlpha=e.premultipliedAlpha,this.forceSinglePass=e.forceSinglePass,this.allowOverride=e.allowOverride,this.visible=e.visible,this.toneMapped=e.toneMapped,this.userData=JSON.parse(JSON.stringify(e.userData)),this}dispose(){this.dispatchEvent({type:`dispose`})}set needsUpdate(e){e===!0&&this.version++}},vl=new H,yl=new H,bl=new H,xl=new H,Sl=class{constructor(e=new H,t=new H(0,0,-1)){this.origin=e,this.direction=t}set(e,t){return this.origin.copy(e),this.direction.copy(t),this}copy(e){return this.origin.copy(e.origin),this.direction.copy(e.direction),this}at(e,t){return t.copy(this.origin).addScaledVector(this.direction,e)}lookAt(e){return this.direction.copy(e).sub(this.origin).normalize(),this}recast(e){return this.origin.copy(this.at(e,vl)),this}closestPointToPoint(e,t){t.subVectors(e,this.origin);let n=t.dot(this.direction);return n<0?t.copy(this.origin):t.copy(this.origin).addScaledVector(this.direction,n)}distanceToPoint(e){return Math.sqrt(this.distanceSqToPoint(e))}distanceSqToPoint(e){let t=vl.subVectors(e,this.origin).dot(this.direction);return t<0?this.origin.distanceToSquared(e):(vl.copy(this.origin).addScaledVector(this.direction,t),vl.distanceToSquared(e))}distanceSqToSegment(e,t,n,r){yl.copy(e).add(t).multiplyScalar(.5),bl.copy(t).sub(e).normalize(),xl.copy(this.origin).sub(yl);let i=e.distanceTo(t)*.5,a=-this.direction.dot(bl),o=xl.dot(this.direction),s=-xl.dot(bl),c=xl.lengthSq(),l=Math.abs(1-a*a),u,d,f,p;if(l>0){if(u=a*s-o,d=a*o-s,p=i*l,u>=0){if(d>=-p){if(d<=p){let e=1/l;u*=e,d*=e,f=u*(u+a*d+2*o)+d*(a*u+d+2*s)+c}else d=i,u=Math.max(0,-(a*d+o)),f=-u*u+d*(d+2*s)+c}else d=-i,u=Math.max(0,-(a*d+o)),f=-u*u+d*(d+2*s)+c}else d<=-p?(u=Math.max(0,-(-a*i+o)),d=u>0?-i:Math.min(Math.max(-i,-s),i),f=-u*u+d*(d+2*s)+c):d<=p?(u=0,d=Math.min(Math.max(-i,-s),i),f=d*(d+2*s)+c):(u=Math.max(0,-(a*i+o)),d=u>0?i:Math.min(Math.max(-i,-s),i),f=-u*u+d*(d+2*s)+c)}else d=a>0?-i:i,u=Math.max(0,-(a*d+o)),f=-u*u+d*(d+2*s)+c;return n&&n.copy(this.origin).addScaledVector(this.direction,u),r&&r.copy(yl).addScaledVector(bl,d),f}intersectSphere(e,t){if(e.radius<0)return null;vl.subVectors(e.center,this.origin);let n=vl.dot(this.direction),r=vl.dot(vl)-n*n,i=e.radius*e.radius;if(r>i)return null;let a=Math.sqrt(i-r),o=n-a,s=n+a;return s<0?null:o<0?this.at(s,t):this.at(o,t)}intersectsSphere(e){return e.radius<0?!1:this.distanceSqToPoint(e.center)<=e.radius*e.radius}distanceToPlane(e){let t=e.normal.dot(this.direction);if(t===0)return e.distanceToPoint(this.origin)===0?0:null;let n=-(this.origin.dot(e.normal)+e.constant)/t;return n>=0?n:null}intersectPlane(e,t){let n=this.distanceToPlane(e);return n===null?null:this.at(n,t)}intersectsPlane(e){let t=e.distanceToPoint(this.origin);return t===0||e.normal.dot(this.direction)*t<0}intersectBox(e,t){let n,r,i,a,o,s,c=1/this.direction.x,l=1/this.direction.y,u=1/this.direction.z,d=this.origin;return c>=0?(n=(e.min.x-d.x)*c,r=(e.max.x-d.x)*c):(n=(e.max.x-d.x)*c,r=(e.min.x-d.x)*c),l>=0?(i=(e.min.y-d.y)*l,a=(e.max.y-d.y)*l):(i=(e.max.y-d.y)*l,a=(e.min.y-d.y)*l),n>a||i>r||((i>n||isNaN(n))&&(n=i),(a<r||isNaN(r))&&(r=a),u>=0?(o=(e.min.z-d.z)*u,s=(e.max.z-d.z)*u):(o=(e.max.z-d.z)*u,s=(e.min.z-d.z)*u),n>s||o>r)||((o>n||n!==n)&&(n=o),(s<r||r!==r)&&(r=s),r<0)?null:this.at(n>=0?n:r,t)}intersectsBox(e){return this.intersectBox(e,vl)!==null}intersectTriangle(e,t,n,r,i){let a=this.origin,o=this.direction,s=o.x,c=o.y,l=o.z,u=e.x-a.x,d=e.y-a.y,f=e.z-a.z,p=t.x-a.x,m=t.y-a.y,h=t.z-a.z,g=n.x-a.x,_=n.y-a.y,v=n.z-a.z,y=Math.abs(s),b=Math.abs(c),x=Math.abs(l),S,C,w,T,E,D,O,k,A,j,ee,M;if(y>=b&&y>=x?(w=s,D=u,A=p,M=g,s>=0?(S=c,C=l,T=d,E=f,O=m,k=h,j=_,ee=v):(S=l,C=c,T=f,E=d,O=h,k=m,j=v,ee=_)):b>=x?(w=c,D=d,A=m,M=_,c>=0?(S=l,C=s,T=f,E=u,O=h,k=p,j=v,ee=g):(S=s,C=l,T=u,E=f,O=p,k=h,j=g,ee=v)):(w=l,D=f,A=h,M=v,l>=0?(S=s,C=c,T=u,E=d,O=p,k=m,j=g,ee=_):(S=c,C=s,T=d,E=u,O=m,k=p,j=_,ee=g)),w===0)return null;let te=S/w,ne=C/w,re=1/w,ie=T-te*D,ae=E-ne*D,oe=O-te*A,se=k-ne*A,ce=j-te*M,N=ee-ne*M,le=ce*se-N*oe,ue=ie*N-ae*ce,de=oe*ae-se*ie;if(r){if(le<0||ue<0||de<0)return null}else if((le<0||ue<0||de<0)&&(le>0||ue>0||de>0))return null;let fe=le+ue+de;if(fe===0)return null;let pe=re*(le*D+ue*A+de*M);return(fe>0?pe<0:pe>0)?null:this.at(pe/fe,i)}applyMatrix4(e){return this.origin.applyMatrix4(e),this.direction.transformDirection(e),this}equals(e){return e.origin.equals(this.origin)&&e.direction.equals(this.direction)}clone(){return new this.constructor().copy(this)}},Cl=class extends _l{constructor(e){super(),this.isMeshBasicMaterial=!0,this.type=`MeshBasicMaterial`,this.color=new G(0xffffff),this.map=null,this.lightMap=null,this.lightMapIntensity=1,this.aoMap=null,this.aoMapIntensity=1,this.specularMap=null,this.alphaMap=null,this.envMap=null,this.envMapRotation=new so,this.combine=0,this.reflectivity=1,this.refractionRatio=.98,this.wireframe=!1,this.wireframeLinewidth=1,this.wireframeLinecap=`round`,this.wireframeLinejoin=`round`,this.fog=!0,this.setValues(e)}copy(e){return super.copy(e),this.color.copy(e.color),this.map=e.map,this.lightMap=e.lightMap,this.lightMapIntensity=e.lightMapIntensity,this.aoMap=e.aoMap,this.aoMapIntensity=e.aoMapIntensity,this.specularMap=e.specularMap,this.alphaMap=e.alphaMap,this.envMap=e.envMap,this.envMapRotation.copy(e.envMapRotation),this.combine=e.combine,this.reflectivity=e.reflectivity,this.refractionRatio=e.refractionRatio,this.wireframe=e.wireframe,this.wireframeLinewidth=e.wireframeLinewidth,this.wireframeLinecap=e.wireframeLinecap,this.wireframeLinejoin=e.wireframeLinejoin,this.fog=e.fog,this}},wl=new W,Tl=new Sl,El=new wc,eu=new H,tu=new H,nu=new H,ru=new H,iu=new H,au=new H,ou=new H,su=new V,cu=new V,lu=new V,uu=new ba,du=new ba,fu=new H,pu=new H,mu=class extends es{constructor(e=new sl,t=new Cl){super(),this.isMesh=!0,this.type=`Mesh`,this.geometry=e,this.material=t,this.morphTargetDictionary=void 0,this.morphTargetInfluences=void 0,this.count=1,this.updateMorphTargets()}copy(e,t){return super.copy(e,t),this.morphTargetInfluences=e.morphTargetInfluences===void 0?void 0:e.morphTargetInfluences.slice(),this.morphTargetDictionary=e.morphTargetDictionary===void 0?void 0:Object.assign({},e.morphTargetDictionary),this.material=Array.isArray(e.material)?e.material.slice():e.material,this.geometry=e.geometry,this.count=e.count,this}updateMorphTargets(){let e=this.geometry.morphAttributes,t=Object.keys(e);if(t.length>0){let n=e[t[0]];if(n!==void 0){this.morphTargetInfluences=[],this.morphTargetDictionary={};for(let e=0,t=n.length;e<t;e++){let t=n[e].name||String(e);this.morphTargetInfluences.push(0),this.morphTargetDictionary[t]=e}}}}getVertexPosition(e,t){return this.getVertexAttribute(`position`,e,t)}getVertexAttribute(e,t,n){let r=this.geometry,i=r.attributes[e],a=r.morphAttributes[e],o=r.morphTargetsRelative;n.fromBufferAttribute(i,t);let s=this.morphTargetInfluences;if(a&&s){du.setScalar(0);for(let e=0,r=a.length;e<r;e++){let r=s[e];r!==0&&(uu.fromBufferAttribute(a[e],t),o?du.addScaledVector(uu,r):du.addScaledVector(uu.sub(n),r))}n.add(du)}return n}intersectsFrustum(e){return e.intersectsObject(this)}raycast(e,t){let n=this.geometry,r=this.material,i=this.matrixWorld;r!==void 0&&(n.boundingSphere===null&&n.computeBoundingSphere(),El.copy(n.boundingSphere),El.applyMatrix4(i),Tl.copy(e.ray).recast(e.near),El.containsPoint(Tl.origin)===!1&&(Tl.intersectSphere(El,eu)===null||Tl.origin.distanceToSquared(eu)>(e.far-e.near)**2)||(wl.copy(i).invert(),Tl.copy(e.ray).applyMatrix4(wl),(n.boundingBox===null||Tl.intersectsBox(n.boundingBox)!==!1)&&this._computeIntersections(e,t,Tl)))}_computeIntersections(e,t,n){let r,i=this.geometry,a=this.material,o=i.index,s=i.attributes.position,c=i.attributes.uv,l=i.attributes.uv1,u=i.attributes.normal,d=i.groups,f=i.drawRange;if(o!==null){if(Array.isArray(a))for(let i=0,s=d.length;i<s;i++){let s=d[i],p=a[s.materialIndex],m=Math.max(s.start,f.start),h=Math.min(o.count,Math.min(s.start+s.count,f.start+f.count));for(let i=m,a=h;i<a;i+=3){let a=o.getX(i),d=o.getX(i+1),f=o.getX(i+2);(r=hu(this,p,e,n,c,l,u,a,d,f))&&(r.faceIndex=Math.floor(i/3),r.face.materialIndex=s.materialIndex,t.push(r))}}else{let i=Math.max(0,f.start),s=Math.min(o.count,f.start+f.count);for(let d=i,f=s;d<f;d+=3){let i=o.getX(d),s=o.getX(d+1),f=o.getX(d+2);(r=hu(this,a,e,n,c,l,u,i,s,f))&&(r.faceIndex=Math.floor(d/3),t.push(r))}}}else if(s!==void 0){if(Array.isArray(a))for(let i=0,o=d.length;i<o;i++){let o=d[i],p=a[o.materialIndex],m=Math.max(o.start,f.start),h=Math.min(s.count,Math.min(o.start+o.count,f.start+f.count));for(let i=m,a=h;i<a;i+=3){let a=i,s=i+1,d=i+2;(r=hu(this,p,e,n,c,l,u,a,s,d))&&(r.faceIndex=Math.floor(i/3),r.face.materialIndex=o.materialIndex,t.push(r))}}else{let i=Math.max(0,f.start),o=Math.min(s.count,f.start+f.count);for(let s=i,d=o;s<d;s+=3){let i=s,o=s+1,d=s+2;(r=hu(this,a,e,n,c,l,u,i,o,d))&&(r.faceIndex=Math.floor(s/3),t.push(r))}}}}};function hu(e,t,n,r,i,a,o,s,c,l){e.getVertexAttribute(`position`,s,tu),e.getVertexAttribute(`position`,c,nu),e.getVertexAttribute(`position`,l,ru);let u=function(e,t,n,r,i,a,o,s){if((t.side===1?r.intersectTriangle(o,a,i,!0,s):r.intersectTriangle(i,a,o,t.side===0,s))===null)return null;pu.copy(s),pu.applyMatrix4(e.matrixWorld);let c=n.ray.origin.distanceTo(pu);return c<n.near||c>n.far?null:{distance:c,point:pu.clone(),object:e}}(e,t,n,r,tu,nu,ru,fu);if(u){let t=new H;ws.getBarycoord(fu,tu,nu,ru,t),i&&(e.getVertexAttribute(`uv`,s,su),e.getVertexAttribute(`uv`,c,cu),e.getVertexAttribute(`uv`,l,lu),u.uv=new V().addScaledVector(su,t.x).addScaledVector(cu,t.y).addScaledVector(lu,t.z)),a&&(e.getVertexAttribute(`uv1`,s,su),e.getVertexAttribute(`uv1`,c,cu),e.getVertexAttribute(`uv1`,l,lu),u.uv1=new V().addScaledVector(su,t.x).addScaledVector(cu,t.y).addScaledVector(lu,t.z)),o&&(e.getVertexAttribute(`normal`,s,iu),e.getVertexAttribute(`normal`,c,au),e.getVertexAttribute(`normal`,l,ou),u.normal=new H().addScaledVector(iu,t.x).addScaledVector(au,t.y).addScaledVector(ou,t.z),u.normal.dot(r.direction)>0&&u.normal.multiplyScalar(-1));let n={a:s,b:c,c:l,normal:new H,materialIndex:0};ws.getNormal(tu,nu,ru,n.normal),u.face=n,u.barycoord=t}return u}var gu=new ba,_u=new ba,vu=new ba,yu=new ba,bu=new ba,xu=new H,Su=new wc,Cu=new W,wu=new Sl,Tu=class extends mu{constructor(e,t){super(e,t),this.isSkinnedMesh=!0,this.type=`SkinnedMesh`,this.bindMode=at,this.bindMatrix=new W,this.bindMatrixInverse=new W,this.boundingBox=null,this.boundingSphere=null}computeBoundingBox(){let e=this.geometry;this.boundingBox===null&&(this.boundingBox=new Ts),this.boundingBox.makeEmpty();let t=e.getAttribute(`position`);for(let e=0;e<t.count;e++)this.getVertexPosition(e,xu),this.boundingBox.expandByPoint(xu)}computeBoundingSphere(){let e=this.geometry;this.boundingSphere===null&&(this.boundingSphere=new wc),this.boundingSphere.makeEmpty();let t=e.getAttribute(`position`);for(let e=0;e<t.count;e++)this.getVertexPosition(e,xu),this.boundingSphere.expandByPoint(xu)}copy(e,t){return super.copy(e,t),this.bindMode=e.bindMode,this.bindMatrix.copy(e.bindMatrix),this.bindMatrixInverse.copy(e.bindMatrixInverse),this.skeleton=e.skeleton,this.boundingBox=e.boundingBox===null?null:e.boundingBox.clone(),this.boundingSphere=e.boundingSphere===null?null:e.boundingSphere.clone(),this}raycast(e,t){let n=this.material,r=this.matrixWorld;n!==void 0&&(this.boundingSphere===null&&this.computeBoundingSphere(),Su.copy(this.boundingSphere),Su.applyMatrix4(r),e.ray.intersectsSphere(Su)!==!1&&(Cu.copy(r).invert(),wu.copy(e.ray).applyMatrix4(Cu),this.boundingBox===null||wu.intersectsBox(this.boundingBox)!==!1)&&this._computeIntersections(e,t,wu))}getVertexAttribute(e,t,n){return super.getVertexAttribute(e,t,n),e===`position`?this.applyBoneTransform(t,n):(e===`normal`||e===`tangent`)&&(bu.set(n.x,n.y,n.z,0),this.applyBoneTransform(t,bu),n.x=bu.x,n.y=bu.y,n.z=bu.z),n}bind(e,t){this.skeleton=e,t===void 0&&(this.updateMatrixWorld(!0),this.skeleton.calculateInverses(),t=this.matrixWorld),this.bindMatrix.copy(t),this.bindMatrixInverse.copy(t).invert()}pose(){this.skeleton.pose()}normalizeSkinWeights(){let e=new ba,t=this.geometry.attributes.skinWeight;for(let n=0,r=t.count;n<r;n++){e.fromBufferAttribute(t,n);let r=1/e.manhattanLength();r===1/0?e.set(1,0,0,0):e.multiplyScalar(r),t.setXYZW(n,e.x,e.y,e.z,e.w)}}updateMatrixWorld(e){super.updateMatrixWorld(e),this.bindMode===`attached`?this.bindMatrixInverse.copy(this.matrixWorld).invert():this.bindMode===`detached`?this.bindMatrixInverse.copy(this.bindMatrix).invert():R(`SkinnedMesh: Unrecognized bindMode: `+this.bindMode)}applyBoneTransform(e,t){let n=this.skeleton,r=this.geometry;_u.fromBufferAttribute(r.attributes.skinIndex,e),vu.fromBufferAttribute(r.attributes.skinWeight,e),t.isVector4?(gu.copy(t),t.set(0,0,0,0)):(gu.set(t.x,t.y,t.z,1),t.set(0,0,0)),gu.applyMatrix4(this.bindMatrix);for(let e=0;e<4;e++){let r=vu.getComponent(e);if(r!==0){let i=_u.getComponent(e);yu.copy(gu).applyMatrix4(n.boneInverses[i]).applyMatrix4(n.bones[i].matrixWorld),t.addScaledVector(yu,r)}}return t.isVector4&&(t.w=gu.w),t.applyMatrix4(this.bindMatrixInverse)}},Eu=class extends es{constructor(){super(),this.isBone=!0,this.type=`Bone`}},ed=class extends ya{constructor(e=null,t=1,n=1,r,i,a,o,s,c=lt,l=lt,u,d){super(null,a,o,s,c,l,r,i,u,d),this.isDataTexture=!0,this.image={data:e,width:t,height:n},this.generateMipmaps=!1,this.flipY=!1,this.unpackAlignment=1}},td=new W,nd=new W,rd=class e{constructor(e=[],t=[]){this.uuid=Si(),this.bones=e.slice(0),this.boneInverses=t,this.boneMatrices=null,this.previousBoneMatrices=null,this.boneTexture=null,this.previousBoneTexture=null,this.init()}init(){let e=this.bones,t=this.boneInverses;if(this.boneMatrices=new Float32Array(e.length*16),t.length===0)this.calculateInverses();else if(e.length!==t.length){R(`Skeleton: Number of inverse bone matrices does not match amount of bones.`),this.boneInverses=[];for(let e=0,t=this.bones.length;e<t;e++)this.boneInverses.push(new W)}}calculateInverses(){this.boneInverses.length=0;for(let e=0,t=this.bones.length;e<t;e++){let t=new W;this.bones[e]&&t.copy(this.bones[e].matrixWorld).invert(),this.boneInverses.push(t)}}pose(){for(let e=0,t=this.bones.length;e<t;e++){let t=this.bones[e];t&&t.matrixWorld.copy(this.boneInverses[e]).invert()}for(let e=0,t=this.bones.length;e<t;e++){let t=this.bones[e];t&&(t.parent&&t.parent.isBone?(t.matrix.copy(t.parent.matrixWorld).invert(),t.matrix.multiply(t.matrixWorld)):t.matrix.copy(t.matrixWorld),t.matrix.decompose(t.position,t.quaternion,t.scale))}}update(){let e=this.bones,t=this.boneInverses,n=this.boneMatrices,r=this.boneTexture;for(let r=0,i=e.length;r<i;r++){let i=e[r]?e[r].matrixWorld:nd;td.multiplyMatrices(i,t[r]),td.toArray(n,r*16)}r!==null&&(r.needsUpdate=!0)}clone(){return new e(this.bones,this.boneInverses)}computeBoneTexture(){let e=Math.sqrt(this.bones.length*4);e=Math.ceil(e/4)*4,e=Math.max(e,4);let t=new Float32Array(e*e*4);t.set(this.boneMatrices);let n=new ed(t,e,e,rn,xt);return n.needsUpdate=!0,this.boneMatrices=t,this.boneTexture=n,this}getBoneByName(e){for(let t=0,n=this.bones.length;t<n;t++){let n=this.bones[t];if(n.name===e)return n}}dispose(){this.boneTexture!==null&&(this.boneTexture.dispose(),this.boneTexture=null),this.previousBoneTexture!==null&&(this.previousBoneTexture.dispose(),this.previousBoneTexture=null)}fromJSON(e,t){this.uuid=e.uuid;for(let n=0,r=e.bones.length;n<r;n++){let r=e.bones[n],i=t[r];i===void 0&&(R(`Skeleton: No bone found with UUID:`,r),i=new Eu),this.bones.push(i),this.boneInverses.push(new W().fromArray(e.boneInverses[n]))}return this.init(),this}toJSON(){let e={metadata:{version:4.7,type:`Skeleton`,generator:`Skeleton.toJSON`},bones:[],boneInverses:[]};e.uuid=this.uuid;let t=this.bones,n=this.boneInverses;for(let r=0,i=t.length;r<i;r++){let i=t[r];e.bones.push(i.uuid);let a=n[r];e.boneInverses.push(a.toArray())}return e}},id=class extends _c{constructor(e,t,n,r=1){super(e,t,n),this.isInstancedBufferAttribute=!0,this.meshPerAttribute=r}copy(e){return super.copy(e),this.meshPerAttribute=e.meshPerAttribute,this}toJSON(){let e=super.toJSON();return e.meshPerAttribute=this.meshPerAttribute,e.isInstancedBufferAttribute=!0,e}},ad=new W,od=new W,sd=[],cd=new Ts,ld=new W,ud=new mu,dd=new wc,fd=class extends mu{constructor(e,t,n){super(e,t),this.isInstancedMesh=!0,this.instanceMatrix=new id(new Float32Array(n*16),16),this.instanceColor=null,this.morphTexture=null,this.previousMorphTexture=null,this.count=n,this.boundingBox=null,this.boundingSphere=null;for(let e=0;e<n;e++)this.setMatrixAt(e,ld)}computeBoundingBox(){let e=this.geometry,t=this.count;this.boundingBox===null&&(this.boundingBox=new Ts),e.boundingBox===null&&e.computeBoundingBox(),this.boundingBox.makeEmpty();for(let n=0;n<t;n++)this.getMatrixAt(n,ad),cd.copy(e.boundingBox).applyMatrix4(ad),this.boundingBox.union(cd)}computeBoundingSphere(){let e=this.geometry,t=this.count;this.boundingSphere===null&&(this.boundingSphere=new wc),e.boundingSphere===null&&e.computeBoundingSphere(),this.boundingSphere.makeEmpty();for(let n=0;n<t;n++)this.getMatrixAt(n,ad),dd.copy(e.boundingSphere).applyMatrix4(ad),this.boundingSphere.union(dd)}copy(e,t){return super.copy(e,t),this.instanceMatrix.copy(e.instanceMatrix),this.morphTexture=e.morphTexture===null?null:e.morphTexture.clone(),this.instanceColor=e.instanceColor===null?null:e.instanceColor.clone(),this.count=e.count,this.boundingBox=e.boundingBox===null?null:e.boundingBox.clone(),this.boundingSphere=e.boundingSphere===null?null:e.boundingSphere.clone(),this}getColorAt(e,t){return this.instanceColor===null?t.setRGB(1,1,1):t.fromArray(this.instanceColor.array,e*3)}getMatrixAt(e,t){return t.fromArray(this.instanceMatrix.array,e*16)}getMorphAt(e,t){let n=t.morphTargetInfluences,r=this.morphTexture.source.data.data,i=e*(n.length+1)+1;for(let e=0;e<n.length;e++)n[e]=r[i+e]}raycast(e,t){let n=this.matrixWorld,r=this.count;if(ud.geometry=this.geometry,ud.material=this.material,ud.material!==void 0&&(this.boundingSphere===null&&this.computeBoundingSphere(),dd.copy(this.boundingSphere),dd.applyMatrix4(n),e.ray.intersectsSphere(dd)!==!1))for(let i=0;i<r;i++){this.getMatrixAt(i,ad),od.multiplyMatrices(n,ad),ud.matrixWorld=od,ud.raycast(e,sd);for(let e=0,n=sd.length;e<n;e++){let n=sd[e];n.instanceId=i,n.object=this,t.push(n)}sd.length=0}}setColorAt(e,t){return this.instanceColor===null&&(this.instanceColor=new id(new Float32Array(this.instanceMatrix.count*3).fill(1),3)),t.toArray(this.instanceColor.array,e*3),this}setMatrixAt(e,t){return t.toArray(this.instanceMatrix.array,e*16),this}setMorphAt(e,t){let n=t.morphTargetInfluences,r=n.length+1;this.morphTexture===null&&(this.morphTexture=new ed(new Float32Array(r*this.count),r,this.count,sn,xt));let i=this.morphTexture.source.data.data,a=0;for(let e=0;e<n.length;e++)a+=n[e];let o=this.geometry.morphTargetsRelative?1:1-a,s=r*e;return i[s]=o,i.set(n,s+1),this}updateMorphTargets(){}dispose(){super.dispose(),this.instanceMatrix.dispose(),this.instanceColor!==null&&this.instanceColor.dispose(),this.morphTexture!==null&&(this.morphTexture.dispose(),this.morphTexture=null),this.previousMorphTexture!==null&&(this.previousMorphTexture.dispose(),this.previousMorphTexture=null)}},pd=new wc,md=new V(.5,.5),hd=new H,gd=class{constructor(e=new hl,t=new hl,n=new hl,r=new hl,i=new hl,a=new hl){this.planes=[e,t,n,r,i,a]}set(e,t,n,r,i,a){let o=this.planes;return o[0].copy(e),o[1].copy(t),o[2].copy(n),o[3].copy(r),o[4].copy(i),o[5].copy(a),this}copy(e){let t=this.planes;for(let n=0;n<6;n++)t[n].copy(e.planes[n]);return this}setFromProjectionMatrix(e,t=ui,n=!1){let r=this.planes,i=e.elements,a=i[0],o=i[1],s=i[2],c=i[3],l=i[4],u=i[5],d=i[6],f=i[7],p=i[8],m=i[9],h=i[10],g=i[11],_=i[12],v=i[13],y=i[14],b=i[15];if(r[0].setComponents(c-a,f-l,g-p,b-_).normalize(),r[1].setComponents(c+a,f+l,g+p,b+_).normalize(),r[2].setComponents(c+o,f+u,g+m,b+v).normalize(),r[3].setComponents(c-o,f-u,g-m,b-v).normalize(),n)r[4].setComponents(s,d,h,y).normalize(),r[5].setComponents(c-s,f-d,g-h,b-y).normalize();else if(r[4].setComponents(c-s,f-d,g-h,b-y).normalize(),t===2e3)r[5].setComponents(c+s,f+d,g+h,b+y).normalize();else if(t===2001)r[5].setComponents(s,d,h,y).normalize();else throw Error(`THREE.Frustum.setFromProjectionMatrix(): Invalid coordinate system: `+t);return this}intersectsObject(e){if(e.boundingSphere!==void 0)e.boundingSphere===null&&e.computeBoundingSphere(),pd.copy(e.boundingSphere).applyMatrix4(e.matrixWorld);else{let t=e.geometry;t.boundingSphere===null&&t.computeBoundingSphere(),pd.copy(t.boundingSphere).applyMatrix4(e.matrixWorld)}return this.intersectsSphere(pd)}intersectsSprite(e){return pd.center.set(0,0,0),pd.radius=.7071067811865476+md.distanceTo(e.center),pd.applyMatrix4(e.matrixWorld),this.intersectsSphere(pd)}intersectsSphere(e){let t=this.planes,n=e.center,r=-e.radius;for(let e=0;e<6;e++)if(t[e].distanceToPoint(n)<r)return!1;return!0}intersectsBox(e){let t=this.planes;for(let n=0;n<6;n++){let r=t[n];if(hd.x=r.normal.x>0?e.max.x:e.min.x,hd.y=r.normal.y>0?e.max.y:e.min.y,hd.z=r.normal.z>0?e.max.z:e.min.z,r.distanceToPoint(hd)<0)return!1}return!0}containsPoint(e){let t=this.planes;for(let n=0;n<6;n++)if(t[n].distanceToPoint(e)<0)return!1;return!0}clone(){return new this.constructor().copy(this)}},_d=new W,vd=class e{constructor(){this.coordinateSystem=ui,this._frustums=[],this._count=0}setFromArrayCamera(e){let t=e.cameras,n=this._frustums;for(let e=0;e<t.length;e++){let r=t[e];_d.multiplyMatrices(r.projectionMatrix,r.matrixWorldInverse),n[e]===void 0&&(n[e]=new gd),n[e].setFromProjectionMatrix(_d,r.coordinateSystem,r.reversedDepth)}return this._count=t.length,this}getFrustum(e){return this._frustums[e]}intersectsObject(e){let t=this._frustums;for(let n=0;n<this._count;n++)if(t[n].intersectsObject(e))return!0;return!1}intersectsSprite(e){let t=this._frustums;for(let n=0;n<this._count;n++)if(t[n].intersectsSprite(e))return!0;return!1}intersectsSphere(e){let t=this._frustums;for(let n=0;n<this._count;n++)if(t[n].intersectsSphere(e))return!0;return!1}intersectsBox(e){let t=this._frustums;for(let n=0;n<this._count;n++)if(t[n].intersectsBox(e))return!0;return!1}containsPoint(e){let t=this._frustums;for(let n=0;n<this._count;n++)if(t[n].containsPoint(e))return!0;return!1}copy(e){this.coordinateSystem=e.coordinateSystem;let t=this._frustums,n=e._frustums;for(let r=0;r<e._count;r++)t[r]===void 0&&(t[r]=new gd),t[r].copy(n[r]);return this._count=e._count,this}clone(){return new e().copy(this)}},yd=class extends _l{constructor(e){super(),this.isLineBasicMaterial=!0,this.type=`LineBasicMaterial`,this.color=new G(0xffffff),this.map=null,this.linewidth=1,this.linecap=`round`,this.linejoin=`round`,this.fog=!0,this.setValues(e)}copy(e){return super.copy(e),this.color.copy(e.color),this.map=e.map,this.linewidth=e.linewidth,this.linecap=e.linecap,this.linejoin=e.linejoin,this.fog=e.fog,this}},bd=new H,xd=new H,Sd=new W,Cd=new Sl,wd=new wc,Td=new H,Ed=new H,ef=class extends es{constructor(e=new sl,t=new yd){super(),this.isLine=!0,this.type=`Line`,this.geometry=e,this.material=t,this.morphTargetDictionary=void 0,this.morphTargetInfluences=void 0,this.updateMorphTargets()}copy(e,t){return super.copy(e,t),this.morphTargetInfluences=e.morphTargetInfluences===void 0?void 0:e.morphTargetInfluences.slice(),this.morphTargetDictionary=e.morphTargetDictionary===void 0?void 0:Object.assign({},e.morphTargetDictionary),this.material=Array.isArray(e.material)?e.material.slice():e.material,this.geometry=e.geometry,this}computeLineDistances(){let e=this.geometry;if(e.index===null){let t=e.attributes.position,n=[0];for(let e=1,r=t.count;e<r;e++)bd.fromBufferAttribute(t,e-1),xd.fromBufferAttribute(t,e),n[e]=n[e-1],n[e]+=bd.distanceTo(xd);e.setAttribute(`lineDistance`,new bc(n,1))}else R(`Line.computeLineDistances(): Computation only possible with non-indexed BufferGeometry.`);return this}intersectsFrustum(e){return e.intersectsObject(this)}raycast(e,t){let n=this.geometry,r=this.matrixWorld,i=e.params.Line.threshold,a=n.drawRange;if(n.boundingSphere===null&&n.computeBoundingSphere(),wd.copy(n.boundingSphere),wd.applyMatrix4(r),wd.radius+=i,e.ray.intersectsSphere(wd)===!1)return;Sd.copy(r).invert(),Cd.copy(e.ray).applyMatrix4(Sd);let o=i/r.getMaxScaleOnAxis(),s=o*o,c=this.isLineSegments?2:1,l=n.index,u=n.attributes.position;if(l!==null){let n=Math.max(0,a.start),r=Math.min(l.count,a.start+a.count);for(let i=n,a=r-1;i<a;i+=c){let n=l.getX(i),r=l.getX(i+1),a=tf(this,e,Cd,s,n,r,i);a&&t.push(a)}if(this.isLineLoop){let i=l.getX(r-1),a=l.getX(n),o=tf(this,e,Cd,s,i,a,r-1);o&&t.push(o)}}else{let n=Math.max(0,a.start),r=Math.min(u.count,a.start+a.count);for(let i=n,a=r-1;i<a;i+=c){let n=tf(this,e,Cd,s,i,i+1,i);n&&t.push(n)}if(this.isLineLoop){let i=tf(this,e,Cd,s,r-1,n,r-1);i&&t.push(i)}}}updateMorphTargets(){let e=this.geometry.morphAttributes,t=Object.keys(e);if(t.length>0){let n=e[t[0]];if(n!==void 0){this.morphTargetInfluences=[],this.morphTargetDictionary={};for(let e=0,t=n.length;e<t;e++){let t=n[e].name||String(e);this.morphTargetInfluences.push(0),this.morphTargetDictionary[t]=e}}}}};function tf(e,t,n,r,i,a,o){let s=e.geometry.attributes.position;if(bd.fromBufferAttribute(s,i),xd.fromBufferAttribute(s,a),n.distanceSqToSegment(bd,xd,Td,Ed)>r)return;Td.applyMatrix4(e.matrixWorld);let c=t.ray.origin.distanceTo(Td);if(!(c<t.near||c>t.far))return{distance:c,point:Ed.clone().applyMatrix4(e.matrixWorld),index:o,face:null,faceIndex:null,barycoord:null,object:e}}var nf=new H,rf=new H,af=class extends ef{constructor(e,t){super(e,t),this.isLineSegments=!0,this.type=`LineSegments`}computeLineDistances(){let e=this.geometry;if(e.index===null){let t=e.attributes.position,n=[];for(let e=0,r=t.count;e<r;e+=2)nf.fromBufferAttribute(t,e),rf.fromBufferAttribute(t,e+1),n[e]=e===0?0:n[e-1],n[e+1]=n[e]+nf.distanceTo(rf);e.setAttribute(`lineDistance`,new bc(n,1))}else R(`LineSegments.computeLineDistances(): Computation only possible with non-indexed BufferGeometry.`);return this}},of=class extends ef{constructor(e,t){super(e,t),this.isLineLoop=!0,this.type=`LineLoop`}},sf=class extends _l{constructor(e){super(),this.isPointsMaterial=!0,this.type=`PointsMaterial`,this.color=new G(0xffffff),this.map=null,this.alphaMap=null,this.size=1,this.sizeAttenuation=!0,this.fog=!0,this.setValues(e)}copy(e){return super.copy(e),this.color.copy(e.color),this.map=e.map,this.alphaMap=e.alphaMap,this.size=e.size,this.sizeAttenuation=e.sizeAttenuation,this.fog=e.fog,this}},cf=new W,lf=new Sl,uf=new wc,df=new H,ff=class extends es{constructor(e=new sl,t=new sf){super(),this.isPoints=!0,this.type=`Points`,this.geometry=e,this.material=t,this.morphTargetDictionary=void 0,this.morphTargetInfluences=void 0,this.updateMorphTargets()}copy(e,t){return super.copy(e,t),this.morphTargetInfluences=e.morphTargetInfluences===void 0?void 0:e.morphTargetInfluences.slice(),this.morphTargetDictionary=e.morphTargetDictionary===void 0?void 0:Object.assign({},e.morphTargetDictionary),this.material=Array.isArray(e.material)?e.material.slice():e.material,this.geometry=e.geometry,this}intersectsFrustum(e){return e.intersectsObject(this)}raycast(e,t){let n=this.geometry,r=this.matrixWorld,i=e.params.Points.threshold,a=n.drawRange;if(n.boundingSphere===null&&n.computeBoundingSphere(),uf.copy(n.boundingSphere),uf.applyMatrix4(r),uf.radius+=i,e.ray.intersectsSphere(uf)===!1)return;cf.copy(r).invert(),lf.copy(e.ray).applyMatrix4(cf);let o=i/r.getMaxScaleOnAxis(),s=o*o,c=n.index,l=n.attributes.position;if(c!==null){let n=Math.max(0,a.start),i=Math.min(c.count,a.start+a.count);for(let a=n,o=i;a<o;a++){let n=c.getX(a);df.fromBufferAttribute(l,n),pf(df,n,s,r,e,t,this)}}else{let n=Math.max(0,a.start),i=Math.min(l.count,a.start+a.count);for(let a=n,o=i;a<o;a++)df.fromBufferAttribute(l,a),pf(df,a,s,r,e,t,this)}}updateMorphTargets(){let e=this.geometry.morphAttributes,t=Object.keys(e);if(t.length>0){let n=e[t[0]];if(n!==void 0){this.morphTargetInfluences=[],this.morphTargetDictionary={};for(let e=0,t=n.length;e<t;e++){let t=n[e].name||String(e);this.morphTargetInfluences.push(0),this.morphTargetDictionary[t]=e}}}}};function pf(e,t,n,r,i,a,o){let s=lf.distanceSqToPoint(e);if(s<n){let n=new H;lf.closestPointToPoint(e,n),n.applyMatrix4(r);let c=i.ray.origin.distanceTo(n);if(c<i.near||c>i.far)return;a.push({distance:c,distanceToRay:Math.sqrt(s),point:n,index:t,face:null,faceIndex:null,barycoord:null,object:o})}}var mf=class extends ya{constructor(e=[],t=301,n,r,i,a,o,s,c,l){super(e,t,n,r,i,a,o,s,c,l),this.isCubeTexture=!0,this.flipY=!1}get images(){return this.image}set images(e){this.image=e}},hf=class extends ya{constructor(e,t,n=bt,r,i,a,o=lt,s=lt,c,l=an,u=1){if(l!==1026&&l!==1027)throw Error(`THREE.DepthTexture: format must be either THREE.DepthFormat or THREE.DepthStencilFormat`);super({width:e,height:t,depth:u},r,i,a,o,s,l,n,c),this.isDepthTexture=!0,this.flipY=!1,this.generateMipmaps=!1,this.compareFunction=null}copy(e){return super.copy(e),this.source=new ha(Object.assign({},e.image)),this.compareFunction=e.compareFunction,this}toJSON(e){let t=super.toJSON(e);return t.compareFunction=this.compareFunction,t}},gf=class extends hf{constructor(e,t=bt,n=301,r,i,a=lt,o=lt,s,c=an){let l={width:e,height:e,depth:1},u=[l,l,l,l,l,l];super(e,e,t,n,r,i,a,o,s,c),this.image=u,this.isCubeDepthTexture=!0,this.isCubeTexture=!0}get images(){return this.image}set images(e){this.image=e}},_f=class extends ya{constructor(e=null){super(),this.sourceTexture=e,this.isExternalTexture=!0}copy(e){return super.copy(e),this.sourceTexture=e.sourceTexture,this}},vf=class e extends sl{constructor(e=1,t=1,n=1,r=1,i=1,a=1){super(),this.type=`BoxGeometry`,this.parameters={width:e,height:t,depth:n,widthSegments:r,heightSegments:i,depthSegments:a};let o=this;r=Math.floor(r),i=Math.floor(i),a=Math.floor(a);let s=[],c=[],l=[],u=[],d=0,f=0;p(`z`,`y`,`x`,-1,-1,n,t,e,a,i,0),p(`z`,`y`,`x`,1,-1,n,t,-e,a,i,1),p(`x`,`z`,`y`,1,1,e,n,t,r,a,2),p(`x`,`z`,`y`,1,-1,e,n,-t,r,a,3),p(`x`,`y`,`z`,1,-1,e,t,n,r,i,4),p(`x`,`y`,`z`,-1,-1,e,t,-n,r,i,5),this.setIndex(s),this.setAttribute(`position`,new bc(c,3)),this.setAttribute(`normal`,new bc(l,3)),this.setAttribute(`uv`,new bc(u,2));function p(e,t,n,r,i,a,p,m,h,g,_){let v=a/h,y=p/g,b=a/2,x=p/2,S=m/2,C=h+1,w=g+1,T=0,E=0,D=new H;for(let a=0;a<w;a++){let o=a*y-x;for(let s=0;s<C;s++)D[e]=(s*v-b)*r,D[t]=o*i,D[n]=S,c.push(D.x,D.y,D.z),D[e]=0,D[t]=0,D[n]=m>0?1:-1,l.push(D.x,D.y,D.z),u.push(s/h),u.push(1-a/g),T+=1}for(let e=0;e<g;e++)for(let t=0;t<h;t++){let n=d+t+C*e,r=d+t+C*(e+1),i=d+(t+1)+C*(e+1),a=d+(t+1)+C*e;s.push(n,r,a),s.push(r,i,a),E+=6}o.addGroup(f,E,_),f+=E,d+=T}}copy(e){return super.copy(e),this.parameters=Object.assign({},e.parameters),this}static fromJSON(t){return new e(t.width,t.height,t.depth,t.widthSegments,t.heightSegments,t.depthSegments)}},yf=class e extends sl{constructor(e=1,t=1,n=1,r=1){super(),this.type=`PlaneGeometry`,this.parameters={width:e,height:t,widthSegments:n,heightSegments:r};let i=e/2,a=t/2,o=Math.floor(n),s=Math.floor(r),c=o+1,l=s+1,u=e/o,d=t/s,f=[],p=[],m=[],h=[];for(let e=0;e<l;e++){let t=e*d-a;for(let n=0;n<c;n++){let r=n*u-i;p.push(r,-t,0),m.push(0,0,1),h.push(n/o),h.push(1-e/s)}}for(let e=0;e<s;e++)for(let t=0;t<o;t++){let n=t+c*e,r=t+c*(e+1),i=t+1+c*(e+1),a=t+1+c*e;f.push(n,r,a),f.push(r,i,a)}this.setIndex(f),this.setAttribute(`position`,new bc(p,3)),this.setAttribute(`normal`,new bc(m,3)),this.setAttribute(`uv`,new bc(h,2))}copy(e){return super.copy(e),this.parameters=Object.assign({},e.parameters),this}static fromJSON(t){return new e(t.width,t.height,t.widthSegments,t.heightSegments)}};function bf(e){let t={};for(let n in e){t[n]={};for(let r in e[n]){let i=e[n][r];if(Sf(i))i.isRenderTargetTexture?(R(`UniformsUtils: Textures of render targets cannot be cloned via cloneUniforms() or mergeUniforms().`),t[n][r]=null):t[n][r]=i.clone();else if(Array.isArray(i)){if(Sf(i[0])){let e=[];for(let t=0,n=i.length;t<n;t++)e[t]=i[t].clone();t[n][r]=e}else t[n][r]=i.slice()}else t[n][r]=i}}return t}function t(e){let t={};for(let n=0;n<e.length;n++){let r=bf(e[n]);for(let e in r)t[e]=r[e]}return t}function Sf(e){return e&&(e.isColor||e.isMatrix3||e.isMatrix4||e.isVector2||e.isVector3||e.isVector4||e.isTexture||e.isQuaternion)}function Cf(e){let t=e.getRenderTarget();return t===null?e.outputColorSpace:t.isXRRenderTarget===!0?t.texture.colorSpace:la.workingColorSpace}var wf={clone:bf,merge:t},Tf=`void main() {
	gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 );
}`,Ef=`void main() {
	gl_FragColor = vec4( 1.0, 0.0, 0.0, 1.0 );
}`,ep=class extends _l{constructor(e){super(),this.isShaderMaterial=!0,this.type=`ShaderMaterial`,this.defines={},this.uniforms={},this.uniformsGroups=[],this.vertexShader=Tf,this.fragmentShader=Ef,this.linewidth=1,this.wireframe=!1,this.wireframeLinewidth=1,this.fog=!1,this.lights=!1,this.clipping=!1,this.forceSinglePass=!0,this.extensions={clipCullDistance:!1,multiDraw:!1},this.defaultAttributeValues={color:[1,1,1],uv:[0,0],uv1:[0,0]},this.index0AttributeName=void 0,this.uniformsNeedUpdate=!1,this.glslVersion=null,e!==void 0&&this.setValues(e)}copy(e){return super.copy(e),this.fragmentShader=e.fragmentShader,this.vertexShader=e.vertexShader,this.uniforms=bf(e.uniforms),this.uniformsGroups=function(e){let t=[];for(let n=0;n<e.length;n++)t.push(e[n].clone());return t}(e.uniformsGroups),this.defines=Object.assign({},e.defines),this.linewidth=e.linewidth,this.wireframe=e.wireframe,this.wireframeLinewidth=e.wireframeLinewidth,this.fog=e.fog,this.lights=e.lights,this.clipping=e.clipping,this.extensions=Object.assign({},e.extensions),this.glslVersion=e.glslVersion,this.defaultAttributeValues=Object.assign({},e.defaultAttributeValues),this.index0AttributeName=e.index0AttributeName,this.uniformsNeedUpdate=e.uniformsNeedUpdate,this}toJSON(e){let t=super.toJSON(e);t.glslVersion=this.glslVersion,t.uniforms={};for(let n in this.uniforms){let r=this.uniforms[n].value;r&&r.isTexture?t.uniforms[n]={type:`t`,value:r.toJSON(e).uuid}:r&&r.isColor?t.uniforms[n]={type:`c`,value:r.getHex()}:r&&r.isVector2?t.uniforms[n]={type:`v2`,value:r.toArray()}:r&&r.isVector3?t.uniforms[n]={type:`v3`,value:r.toArray()}:r&&r.isVector4?t.uniforms[n]={type:`v4`,value:r.toArray()}:r&&r.isMatrix3?t.uniforms[n]={type:`m3`,value:r.toArray()}:r&&r.isMatrix4?t.uniforms[n]={type:`m4`,value:r.toArray()}:t.uniforms[n]={value:r}}Object.keys(this.defines).length>0&&(t.defines=this.defines),t.vertexShader=this.vertexShader,t.fragmentShader=this.fragmentShader,t.lights=this.lights,t.clipping=this.clipping;let n={};for(let e in this.extensions)this.extensions[e]===!0&&(n[e]=!0);return Object.keys(n).length>0&&(t.extensions=n),t}fromJSON(e,t){if(super.fromJSON(e,t),e.uniforms!==void 0)for(let n in e.uniforms){let r=e.uniforms[n];switch(this.uniforms[n]={},r.type){case`t`:this.uniforms[n].value=t[r.value]||null;break;case`c`:this.uniforms[n].value=new G().setHex(r.value);break;case`v2`:this.uniforms[n].value=new V().fromArray(r.value);break;case`v3`:this.uniforms[n].value=new H().fromArray(r.value);break;case`v4`:this.uniforms[n].value=new ba().fromArray(r.value);break;case`m3`:this.uniforms[n].value=new U().fromArray(r.value);break;case`m4`:this.uniforms[n].value=new W().fromArray(r.value);break;default:this.uniforms[n].value=r.value}}if(e.defines!==void 0&&(this.defines=e.defines),e.vertexShader!==void 0&&(this.vertexShader=e.vertexShader),e.fragmentShader!==void 0&&(this.fragmentShader=e.fragmentShader),e.glslVersion!==void 0&&(this.glslVersion=e.glslVersion),e.extensions!==void 0)for(let t in e.extensions)this.extensions[t]=e.extensions[t];return e.lights!==void 0&&(this.lights=e.lights),e.clipping!==void 0&&(this.clipping=e.clipping),this}},tp=class extends ep{constructor(e){super(e),this.isRawShaderMaterial=!0,this.type=`RawShaderMaterial`}},np=class extends _l{constructor(e){super(),this.isMeshStandardMaterial=!0,this.type=`MeshStandardMaterial`,this.defines={STANDARD:``},this.color=new G(0xffffff),this.roughness=1,this.metalness=0,this.map=null,this.lightMap=null,this.lightMapIntensity=1,this.aoMap=null,this.aoMapIntensity=1,this.emissive=new G(0),this.emissiveIntensity=1,this.emissiveMap=null,this.bumpMap=null,this.bumpScale=1,this.normalMap=null,this.normalMapType=0,this.normalScale=new V(1,1),this.displacementMap=null,this.displacementScale=1,this.displacementBias=0,this.roughnessMap=null,this.metalnessMap=null,this.alphaMap=null,this.envMap=null,this.envMapRotation=new so,this.envMapIntensity=1,this.wireframe=!1,this.wireframeLinewidth=1,this.wireframeLinecap=`round`,this.wireframeLinejoin=`round`,this.flatShading=!1,this.fog=!0,this.setValues(e)}copy(e){return super.copy(e),this.defines={STANDARD:``},this.color.copy(e.color),this.roughness=e.roughness,this.metalness=e.metalness,this.map=e.map,this.lightMap=e.lightMap,this.lightMapIntensity=e.lightMapIntensity,this.aoMap=e.aoMap,this.aoMapIntensity=e.aoMapIntensity,this.emissive.copy(e.emissive),this.emissiveMap=e.emissiveMap,this.emissiveIntensity=e.emissiveIntensity,this.bumpMap=e.bumpMap,this.bumpScale=e.bumpScale,this.normalMap=e.normalMap,this.normalMapType=e.normalMapType,this.normalScale.copy(e.normalScale),this.displacementMap=e.displacementMap,this.displacementScale=e.displacementScale,this.displacementBias=e.displacementBias,this.roughnessMap=e.roughnessMap,this.metalnessMap=e.metalnessMap,this.alphaMap=e.alphaMap,this.envMap=e.envMap,this.envMapRotation.copy(e.envMapRotation),this.envMapIntensity=e.envMapIntensity,this.wireframe=e.wireframe,this.wireframeLinewidth=e.wireframeLinewidth,this.wireframeLinecap=e.wireframeLinecap,this.wireframeLinejoin=e.wireframeLinejoin,this.flatShading=e.flatShading,this.fog=e.fog,this}},rp=class extends np{constructor(e){super(),this.isMeshPhysicalMaterial=!0,this.defines={STANDARD:``,PHYSICAL:``},this.type=`MeshPhysicalMaterial`,this.anisotropyRotation=0,this.anisotropyMap=null,this.clearcoatMap=null,this.clearcoatRoughness=0,this.clearcoatRoughnessMap=null,this.clearcoatNormalScale=new V(1,1),this.clearcoatNormalMap=null,this.diffuseRoughnessMap=null,this.ior=1.5,this.iridescenceMap=null,this.iridescenceIOR=1.3,this.iridescenceThicknessMinimum=100,this.iridescenceThicknessMaximum=400,this.iridescenceThicknessMap=null,this.sheenColor=new G(0),this.sheenColorMap=null,this.sheenRoughness=1,this.sheenRoughnessMap=null,this.transmissionMap=null,this.thickness=0,this.thicknessMap=null,this.attenuationDistance=1/0,this.attenuationColor=new G(1,1,1),this.specularIntensity=1,this.specularIntensityMap=null,this.specularColor=new G(1,1,1),this.specularColorMap=null,this._anisotropy=0,this._clearcoat=0,this._diffuseRoughness=0,this._dispersion=0,this._iridescence=0,this._retroreflectivity=0,this._sheen=0,this._transmission=0,this.setValues(e)}get anisotropy(){return this._anisotropy}set anisotropy(e){this._anisotropy>0!=e>0&&this.version++,this._anisotropy=e}get clearcoat(){return this._clearcoat}set clearcoat(e){this._clearcoat>0!=e>0&&this.version++,this._clearcoat=e}get diffuseRoughness(){return this._diffuseRoughness}set diffuseRoughness(e){this._diffuseRoughness>0!=e>0&&this.version++,this._diffuseRoughness=e}get iridescence(){return this._iridescence}set iridescence(e){this._iridescence>0!=e>0&&this.version++,this._iridescence=e}get dispersion(){return this._dispersion}set dispersion(e){this._dispersion>0!=e>0&&this.version++,this._dispersion=e}get reflectivity(){return B(2.5*(this.ior-1)/(this.ior+1),0,1)}set reflectivity(e){this.ior=(1+.4*e)/(1-.4*e)}get retroreflectivity(){return this._retroreflectivity}set retroreflectivity(e){this._retroreflectivity>0!=e>0&&this.version++,this._retroreflectivity=e}get sheen(){return this._sheen}set sheen(e){this._sheen>0!=e>0&&this.version++,this._sheen=e}get transmission(){return this._transmission}set transmission(e){this._transmission>0!=e>0&&this.version++,this._transmission=e}get iridescenceThicknessRange(){return hi(`MeshPhysicalMaterial: The "iridescenceThicknessRange" property has been replaced by "iridescenceThicknessMinimum" and "iridescenceThicknessMaximum".`),[this.iridescenceThicknessMinimum,this.iridescenceThicknessMaximum]}set iridescenceThicknessRange(e){hi(`MeshPhysicalMaterial: The "iridescenceThicknessRange" property has been replaced by "iridescenceThicknessMinimum" and "iridescenceThicknessMaximum".`),this.iridescenceThicknessMinimum=e[0],this.iridescenceThicknessMaximum=e[1]}copy(e){return super.copy(e),this.defines={STANDARD:``,PHYSICAL:``},this.anisotropy=e.anisotropy,this.anisotropyRotation=e.anisotropyRotation,this.anisotropyMap=e.anisotropyMap,this.clearcoat=e.clearcoat,this.clearcoatMap=e.clearcoatMap,this.clearcoatRoughness=e.clearcoatRoughness,this.clearcoatRoughnessMap=e.clearcoatRoughnessMap,this.clearcoatNormalMap=e.clearcoatNormalMap,this.clearcoatNormalScale.copy(e.clearcoatNormalScale),this.diffuseRoughness=e.diffuseRoughness,this.diffuseRoughnessMap=e.diffuseRoughnessMap,this.dispersion=e.dispersion,this.ior=e.ior,this.iridescence=e.iridescence,this.iridescenceMap=e.iridescenceMap,this.iridescenceIOR=e.iridescenceIOR,this.iridescenceThicknessMinimum=e.iridescenceThicknessMinimum,this.iridescenceThicknessMaximum=e.iridescenceThicknessMaximum,this.iridescenceThicknessMap=e.iridescenceThicknessMap,this.retroreflectivity=e.retroreflectivity,this.sheen=e.sheen,this.sheenColor.copy(e.sheenColor),this.sheenColorMap=e.sheenColorMap,this.sheenRoughness=e.sheenRoughness,this.sheenRoughnessMap=e.sheenRoughnessMap,this.transmission=e.transmission,this.transmissionMap=e.transmissionMap,this.thickness=e.thickness,this.thicknessMap=e.thicknessMap,this.attenuationDistance=e.attenuationDistance,this.attenuationColor.copy(e.attenuationColor),this.specularIntensity=e.specularIntensity,this.specularIntensityMap=e.specularIntensityMap,this.specularColor.copy(e.specularColor),this.specularColorMap=e.specularColorMap,this}},ip=class extends _l{constructor(e){super(),this.isMeshLambertMaterial=!0,this.type=`MeshLambertMaterial`,this.color=new G(0xffffff),this.map=null,this.lightMap=null,this.lightMapIntensity=1,this.aoMap=null,this.aoMapIntensity=1,this.emissive=new G(0),this.emissiveIntensity=1,this.emissiveMap=null,this.bumpMap=null,this.bumpScale=1,this.normalMap=null,this.normalMapType=0,this.normalScale=new V(1,1),this.displacementMap=null,this.displacementScale=1,this.displacementBias=0,this.specularMap=null,this.alphaMap=null,this.envMap=null,this.envMapRotation=new so,this.combine=0,this.reflectivity=1,this.envMapIntensity=1,this.refractionRatio=.98,this.wireframe=!1,this.wireframeLinewidth=1,this.wireframeLinecap=`round`,this.wireframeLinejoin=`round`,this.flatShading=!1,this.fog=!0,this.setValues(e)}copy(e){return super.copy(e),this.color.copy(e.color),this.map=e.map,this.lightMap=e.lightMap,this.lightMapIntensity=e.lightMapIntensity,this.aoMap=e.aoMap,this.aoMapIntensity=e.aoMapIntensity,this.emissive.copy(e.emissive),this.emissiveMap=e.emissiveMap,this.emissiveIntensity=e.emissiveIntensity,this.bumpMap=e.bumpMap,this.bumpScale=e.bumpScale,this.normalMap=e.normalMap,this.normalMapType=e.normalMapType,this.normalScale.copy(e.normalScale),this.displacementMap=e.displacementMap,this.displacementScale=e.displacementScale,this.displacementBias=e.displacementBias,this.specularMap=e.specularMap,this.alphaMap=e.alphaMap,this.envMap=e.envMap,this.envMapRotation.copy(e.envMapRotation),this.combine=e.combine,this.reflectivity=e.reflectivity,this.envMapIntensity=e.envMapIntensity,this.refractionRatio=e.refractionRatio,this.wireframe=e.wireframe,this.wireframeLinewidth=e.wireframeLinewidth,this.wireframeLinecap=e.wireframeLinecap,this.wireframeLinejoin=e.wireframeLinejoin,this.flatShading=e.flatShading,this.fog=e.fog,this}},ap=class extends _l{constructor(e){super(),this.isMeshDepthMaterial=!0,this.type=`MeshDepthMaterial`,this.depthPacking=ni,this.map=null,this.alphaMap=null,this.displacementMap=null,this.displacementScale=1,this.displacementBias=0,this.wireframe=!1,this.wireframeLinewidth=1,this.setValues(e)}copy(e){return super.copy(e),this.depthPacking=e.depthPacking,this.map=e.map,this.alphaMap=e.alphaMap,this.displacementMap=e.displacementMap,this.displacementScale=e.displacementScale,this.displacementBias=e.displacementBias,this.wireframe=e.wireframe,this.wireframeLinewidth=e.wireframeLinewidth,this}},op=class extends _l{constructor(e){super(),this.isMeshDistanceMaterial=!0,this.type=`MeshDistanceMaterial`,this.map=null,this.alphaMap=null,this.displacementMap=null,this.displacementScale=1,this.displacementBias=0,this.setValues(e)}copy(e){return super.copy(e),this.map=e.map,this.alphaMap=e.alphaMap,this.displacementMap=e.displacementMap,this.displacementScale=e.displacementScale,this.displacementBias=e.displacementBias,this}};function sp(e,t){return!e||e.constructor===t?e:typeof t.BYTES_PER_ELEMENT==`number`?new t(e):Array.prototype.slice.call(e)}function cp(e){return e!==void 0&&e.inTangents!==void 0&&e.outTangents!==void 0}function lp(e){let t=e.length,n=Array(t);for(let e=0;e!==t;++e)n[e]=e;return n.sort(function(t,n){return e[t]-e[n]}),n}function up(e,t,n){let r=e.length,i=new e.constructor(r);for(let a=0,o=0;o!==r;++a){let r=n[a]*t;for(let n=0;n!==t;++n)i[o++]=e[r+n]}return i}var dp=class{constructor(e,t,n,r){this.parameterPositions=e,this._cachedIndex=0,this.resultBuffer=r===void 0?new t.constructor(n):r,this.sampleValues=t,this.valueSize=n,this.settings=null,this.DefaultSettings_={}}evaluate(e){let t=this.parameterPositions,n=this._cachedIndex,r=t[n],i=t[n-1];e:{t:{let a;n:{r:if(!(e<r)){for(let a=n+2;;){if(r===void 0){if(e<i)break r;return n=t.length,this._cachedIndex=n,this.copySampleValue_(n-1)}if(n===a)break;if(i=r,r=t[++n],e<r)break t}a=t.length;break n}if(!(e>=i)){let o=t[1];e<o&&(n=2,i=o);for(let a=n-2;;){if(i===void 0)return this._cachedIndex=0,this.copySampleValue_(0);if(n===a)break;if(r=i,i=t[--n-1],e>=i)break t}a=n,n=0;break n}break e}for(;n<a;){let r=n+a>>>1;e<t[r]?a=r:n=r+1}if(r=t[n],(i=t[n-1])===void 0)return this._cachedIndex=0,this.copySampleValue_(0);if(r===void 0)return n=t.length,this._cachedIndex=n,this.copySampleValue_(n-1)}this._cachedIndex=n,this.intervalChanged_(n,i,r)}return this.interpolate_(n,i,e,r)}getSettings_(){return this.settings||this.DefaultSettings_}copySampleValue_(e){let t=this.resultBuffer,n=this.sampleValues,r=this.valueSize,i=e*r;for(let e=0;e!==r;++e)t[e]=n[i+e];return t}interpolate_(){throw Error(`THREE.Interpolant: Call to abstract method.`)}intervalChanged_(){}},fp=class extends dp{constructor(e,t,n,r){super(e,t,n,r),this._weightPrev=-0,this._offsetPrev=-0,this._weightNext=-0,this._offsetNext=-0,this.DefaultSettings_={endingStart:Tr,endingEnd:Tr}}intervalChanged_(e,t,n){let r=this.parameterPositions,i=e-2,a=e+1,o=r[i],s=r[a];if(o===void 0)switch(this.getSettings_().endingStart){case Er:i=e,o=2*t-n;break;case ei:i=r.length-2,o=t+r[i]-r[i+1];break;default:i=e,o=n}if(s===void 0)switch(this.getSettings_().endingEnd){case Er:a=e,s=2*n-t;break;case ei:a=1,s=n+r[1]-r[0];break;default:a=e-1,s=t}let c=(n-t)*.5,l=this.valueSize;this._weightPrev=c/(t-o),this._weightNext=c/(s-n),this._offsetPrev=i*l,this._offsetNext=a*l}interpolate_(e,t,n,r){let i=this.resultBuffer,a=this.sampleValues,o=this.valueSize,s=e*o,c=s-o,l=this._offsetPrev,u=this._offsetNext,d=this._weightPrev,f=this._weightNext,p=(n-t)/(r-t),m=p*p,h=m*p,g=-d*h+2*d*m-d*p,_=(1+d)*h+(-1.5-2*d)*m+(-.5+d)*p+1,v=(-1-f)*h+(1.5+f)*m+.5*p,y=f*h-f*m;for(let e=0;e!==o;++e)i[e]=g*a[l+e]+_*a[c+e]+v*a[s+e]+y*a[u+e];return i}},pp=class extends dp{constructor(e,t,n,r){super(e,t,n,r)}interpolate_(e,t,n,r){let i=this.resultBuffer,a=this.sampleValues,o=this.valueSize,s=e*o,c=s-o,l=(n-t)/(r-t),u=1-l;for(let e=0;e!==o;++e)i[e]=a[c+e]*u+a[s+e]*l;return i}},mp=class extends dp{constructor(e,t,n,r){super(e,t,n,r)}interpolate_(e){return this.copySampleValue_(e-1)}},hp=class extends dp{interpolate_(e,t,n,r){let i=this.resultBuffer,a=this.sampleValues,o=this.valueSize,s=e*o,c=s-o,l=this.inTangents,u=this.outTangents;if(!l||!u){let e=(n-t)/(r-t),l=1-e;for(let t=0;t!==o;++t)i[t]=a[c+t]*l+a[s+t]*e;return i}let d=o*2,f=e-1;for(let p=0;p!==o;++p){let o=a[c+p],m=a[s+p],h=f*d+p*2,g=u[h],_=u[h+1],v=e*d+p*2,y=l[v],b=l[v+1],x=vp(n,t,g,y,r);i[p]=gp(x,o,_,b,m)}return i}};function gp(e,t,n,r,i){let a=1-e;return a*a*a*t+3*a*a*e*n+3*a*e*e*r+e*e*e*i}function _p(e,t,n,r,i){let a=1-e;return 3*a*a*(n-t)+6*a*e*(r-n)+3*e*e*(i-r)}function vp(e,t,n,r,i){let a=(e-t)/(i-t);for(let o=0;o<8;o++){let o=gp(a,t,n,r,i)-e;if(Math.abs(o)<1e-10)break;let s=_p(a,t,n,r,i);if(Math.abs(s)<1e-10)break;a=Math.max(0,Math.min(1,a-o/s))}return a}var yp=class{constructor(e,t,n,r){if(e===void 0)throw Error(`THREE.KeyframeTrack: track name is undefined`);if(t===void 0||t.length===0)throw Error(`THREE.KeyframeTrack: no keyframes in track named `+e);this.name=e,this.times=sp(t,this.TimeBufferType),this.values=sp(n,this.ValueBufferType),this.setInterpolation(r||this.DefaultInterpolation)}static toJSON(e){let t=e.constructor,n;if(t.toJSON!==this.toJSON)n=t.toJSON(e);else{n={name:e.name,times:sp(e.times,Array),values:sp(e.values,Array)};let t=e.getInterpolation();t!==e.DefaultInterpolation&&(n.interpolation=t),cp(e.settings)&&(n.settings={inTangents:sp(e.settings.inTangents,Array),outTangents:sp(e.settings.outTangents,Array)})}return n.type=e.ValueTypeName,n}InterpolantFactoryMethodDiscrete(e){return new mp(this.times,this.values,this.getValueSize(),e)}InterpolantFactoryMethodLinear(e){return new pp(this.times,this.values,this.getValueSize(),e)}InterpolantFactoryMethodSmooth(e){return new fp(this.times,this.values,this.getValueSize(),e)}InterpolantFactoryMethodBezier(e){let t=new hp(this.times,this.values,this.getValueSize(),e);return this.settings&&(t.inTangents=this.settings.inTangents,t.outTangents=this.settings.outTangents),t}setInterpolation(e){let t;switch(e){case xr:t=this.InterpolantFactoryMethodDiscrete;break;case Sr:t=this.InterpolantFactoryMethodLinear;break;case Cr:t=this.InterpolantFactoryMethodSmooth;break;case wr:t=this.InterpolantFactoryMethodBezier}if(t===void 0){let t=`unsupported interpolation for `+this.ValueTypeName+` keyframe track named `+this.name;if(this.createInterpolant===void 0){if(e!==this.DefaultInterpolation)this.setInterpolation(this.DefaultInterpolation);else throw Error(t)}return R(`KeyframeTrack:`,t),this}return this.createInterpolant=t,this}getInterpolation(){switch(this.createInterpolant){case this.InterpolantFactoryMethodDiscrete:return xr;case this.InterpolantFactoryMethodLinear:return Sr;case this.InterpolantFactoryMethodSmooth:return Cr;case this.InterpolantFactoryMethodBezier:return wr}}getValueSize(){return this.values.length/this.times.length}shift(e){if(e!==0){let t=this.times;for(let n=0,r=t.length;n!==r;++n)t[n]+=e;cp(this.settings)&&(bp(this.settings.inTangents,e),bp(this.settings.outTangents,e))}return this}scale(e){if(e!==1){let t=this.times;for(let n=0,r=t.length;n!==r;++n)t[n]*=e;cp(this.settings)&&(xp(this.settings.inTangents,e),xp(this.settings.outTangents,e))}return this}trim(e,t){let n=this.times,r=n.length,i=0,a=r-1;for(;i!==r&&n[i]<e;)++i;for(;a!==-1&&n[a]>t;)--a;if(++a,i!==0||a!==r){i>=a&&(a=Math.max(a,1),i=a-1);let e=this.getValueSize();this.times=n.slice(i,a),this.values=this.values.slice(i*e,a*e)}return this}validate(){let e=!0,t=this.getValueSize();t-Math.floor(t)!==0&&(z(`KeyframeTrack: Invalid value size in track.`,this),e=!1);let n=this.times,r=this.values,i=n.length;i===0&&(z(`KeyframeTrack: Track is empty.`,this),e=!1);let a=null;for(let t=0;t!==i;t++){let r=n[t];if(typeof r==`number`&&isNaN(r)){z(`KeyframeTrack: Time is not a valid number.`,this,t,r),e=!1;break}if(a!==null&&a>r){z(`KeyframeTrack: Out of order keys.`,this,t,r,a),e=!1;break}a=r}if(r!==void 0&&ArrayBuffer.isView(r)&&!(r instanceof DataView))for(let t=0,n=r.length;t!==n;++t){let n=r[t];if(isNaN(n)){z(`KeyframeTrack: Value is not a valid number.`,this,t,n),e=!1;break}}return e}optimize(){let e=this.times.slice(),t=this.values.slice(),n=this.getValueSize(),r=this.getInterpolation()===Cr,i=e.length-1,a=1;for(let o=1;o<i;++o){let i=!1,s=e[o];if(s!==e[o+1]&&(o!==1||s!==e[0])){if(r)i=!0;else{let e=o*n,r=e-n,a=e+n;for(let o=0;o!==n;++o){let n=t[e+o];if(n!==t[r+o]||n!==t[a+o]){i=!0;break}}}}if(i){if(o!==a){e[a]=e[o];let r=o*n,i=a*n;for(let e=0;e!==n;++e)t[i+e]=t[r+e]}++a}}if(i>0){e[a]=e[i];for(let e=i*n,r=a*n,o=0;o!==n;++o)t[r+o]=t[e+o];++a}return a===e.length?(this.times=e,this.values=t):(this.times=e.slice(0,a),this.values=t.slice(0,a*n)),this}clone(){let e=this.times.slice(),t=this.values.slice(),n=new this.constructor(this.name,e,t);return n.createInterpolant=this.createInterpolant,cp(this.settings)&&(n.settings={inTangents:this.settings.inTangents.slice(),outTangents:this.settings.outTangents.slice()}),n}};function bp(e,t){for(let n=0,r=e.length;n!==r;n+=2)e[n]+=t}function xp(e,t){for(let n=0,r=e.length;n!==r;n+=2)e[n]*=t}yp.prototype.ValueTypeName=``,yp.prototype.TimeBufferType=Float32Array,yp.prototype.ValueBufferType=Float32Array,yp.prototype.DefaultInterpolation=Sr;var Sp=class extends yp{constructor(e,t,n){super(e,t,n)}};Sp.prototype.ValueTypeName=`bool`,Sp.prototype.ValueBufferType=Array,Sp.prototype.DefaultInterpolation=xr,Sp.prototype.InterpolantFactoryMethodLinear=void 0,Sp.prototype.InterpolantFactoryMethodSmooth=void 0;var Cp=class extends yp{constructor(e,t,n,r){super(e,t,n,r)}};Cp.prototype.ValueTypeName=`color`;var wp=class extends yp{constructor(e,t,n,r){super(e,t,n,r)}};wp.prototype.ValueTypeName=`number`;var Tp=class extends dp{constructor(e,t,n,r){super(e,t,n,r)}interpolate_(e,t,n,r){let i=this.resultBuffer,a=this.sampleValues,o=this.valueSize,s=(n-t)/(r-t),c=e*o;for(let e=c+o;c!==e;c+=4)ra.slerpFlat(i,0,a,c-o,a,c,s);return i}},Ep=class extends yp{constructor(e,t,n,r){super(e,t,n,r)}InterpolantFactoryMethodLinear(e){return new Tp(this.times,this.values,this.getValueSize(),e)}};Ep.prototype.ValueTypeName=`quaternion`,Ep.prototype.InterpolantFactoryMethodSmooth=void 0;var em=class extends yp{constructor(e,t,n){super(e,t,n)}};em.prototype.ValueTypeName=`string`,em.prototype.ValueBufferType=Array,em.prototype.DefaultInterpolation=xr,em.prototype.InterpolantFactoryMethodLinear=void 0,em.prototype.InterpolantFactoryMethodSmooth=void 0;var tm=class extends yp{constructor(e,t,n,r){super(e,t,n,r)}};tm.prototype.ValueTypeName=`vector`;var nm=class{constructor(e=``,t=-1,n=[],r=ti){this.name=e,this.tracks=n,this.duration=t,this.blendMode=r,this.uuid=Si(),this.userData={},this.duration<0&&this.resetDuration()}static parse(e){let t=[],n=e.tracks,r=1/(e.fps||1);for(let e=0,i=n.length;e!==i;++e)t.push(rm(n[e]).scale(r));let i=new this(e.name,e.duration,t,e.blendMode);return i.uuid=e.uuid,i.userData=JSON.parse(e.userData||`{}`),i}static toJSON(e){let t=[],n=e.tracks,r={name:e.name,duration:e.duration,tracks:t,uuid:e.uuid,blendMode:e.blendMode,userData:JSON.stringify(e.userData)};for(let e=0,r=n.length;e!==r;++e)t.push(yp.toJSON(n[e]));return r}static CreateFromMorphTargetSequence(e,t,n,r){let i=t.length,a=[];for(let e=0;e<i;e++){let o=[],s=[];o.push((e+i-1)%i,e,(e+1)%i),s.push(0,1,0);let c=lp(o);o=up(o,1,c),s=up(s,1,c),!r&&o[0]===0&&(o.push(i),s.push(s[0])),a.push(new wp(`.morphTargetInfluences[`+t[e].name+`]`,o,s).scale(1/n))}return new this(e,-1,a)}static findByName(e,t){let n=e;Array.isArray(e)||(n=e.geometry&&e.geometry.animations||e.animations);for(let e=0;e<n.length;e++)if(n[e].name===t)return n[e];return null}static CreateClipsFromMorphTargetSequences(e,t,n){let r={},i=/^([\w-]*?)([\d]+)$/;for(let t=0,n=e.length;t<n;t++){let n=e[t],a=n.name.match(i);if(a&&a.length>1){let e=a[1],t=r[e];t||(r[e]=t=[]),t.push(n)}}let a=[];for(let e in r)a.push(this.CreateFromMorphTargetSequence(e,r[e],t,n));return a}resetDuration(){let e=this.tracks,t=0;for(let n=0,r=e.length;n!==r;++n){let e=this.tracks[n];t=Math.max(t,e.times[e.times.length-1])}return this.duration=t,this}trim(){for(let e=0;e<this.tracks.length;e++)this.tracks[e].trim(0,this.duration);return this}validate(){let e=!0;for(let t=0;t<this.tracks.length;t++)e&&=this.tracks[t].validate();return e}optimize(){for(let e=0;e<this.tracks.length;e++)this.tracks[e].optimize();return this}clone(){let e=[];for(let t=0;t<this.tracks.length;t++)e.push(this.tracks[t].clone());let t=new this.constructor(this.name,this.duration,e,this.blendMode);return t.userData=JSON.parse(JSON.stringify(this.userData)),t}toJSON(){return this.constructor.toJSON(this)}};function rm(e){if(e.type===void 0)throw Error(`THREE.KeyframeTrack: track type undefined, can not parse`);let t=function(e){switch(e.toLowerCase()){case`scalar`:case`double`:case`float`:case`number`:case`integer`:return wp;case`vector`:case`vector2`:case`vector3`:case`vector4`:return tm;case`color`:return Cp;case`quaternion`:return Ep;case`bool`:case`boolean`:return Sp;case`string`:return em}throw Error(`THREE.KeyframeTrack: Unsupported typeName: `+e)}(e.type),n;if(e.times===void 0){let t=[],n=[];(function(e,t,n,r){let i=1,a=e[0];for(;a!==void 0&&a[r]===void 0;)a=e[i++];if(a===void 0)return;let o=a[r];if(o!==void 0){if(Array.isArray(o))do(o=a[r])!==void 0&&(t.push(a.time),n.push(...o)),a=e[i++];while(a!==void 0);else if(o.toArray!==void 0)do(o=a[r])!==void 0&&(t.push(a.time),o.toArray(n,n.length)),a=e[i++];while(a!==void 0);else do(o=a[r])!==void 0&&(t.push(a.time),n.push(o)),a=e[i++];while(a!==void 0)}})(e.keys,t,n,`value`),e.times=t,e.values=n}return n=t.parse===void 0?new t(e.name,e.times,e.values,e.interpolation):t.parse(e),cp(e.settings)&&(n.settings={inTangents:sp(e.settings.inTangents,Float32Array),outTangents:sp(e.settings.outTangents,Float32Array)}),n}var im={enabled:!1,files:{},add:function(e,t){this.enabled!==!1&&(am(e)||(this.files[e]=t))},get:function(e){if(this.enabled!==!1&&!am(e))return this.files[e]},remove:function(e){delete this.files[e]},clear:function(){this.files={}}};function am(e){try{let t=e.slice(e.indexOf(`:`)+1);return new URL(t).protocol===`blob:`}catch{return!1}}var om=new class{constructor(e,t,n){let r=this,i=!1,a=0,o=0,s,c=[];this.onStart=void 0,this.onLoad=e,this.onProgress=t,this.onError=n,this._abortController=null,this.itemStart=function(e){o++,i===!1&&r.onStart!==void 0&&r.onStart(e,a,o),i=!0},this.itemEnd=function(e){a++,r.onProgress!==void 0&&r.onProgress(e,a,o),a===o&&(i=!1,r.onLoad!==void 0&&r.onLoad())},this.itemError=function(e){r.onError!==void 0&&r.onError(e)},this.resolveURL=function(e){return e=e.normalize(`NFC`),s?s(e):e},this.setURLModifier=function(e){return s=e,this},this.addHandler=function(e,t){return c.push(e,t),this},this.removeHandler=function(e){let t=c.indexOf(e);return t!==-1&&c.splice(t,2),this},this.getHandler=function(e){for(let t=0,n=c.length;t<n;t+=2){let n=c[t],r=c[t+1];if(n.global&&(n.lastIndex=0),n.test(e))return r}return null},this.abort=function(){return this.abortController.abort(),this._abortController=null,this}}get abortController(){return this._abortController||=new AbortController,this._abortController}},sm=class{constructor(e){this.manager=e===void 0?om:e,this.crossOrigin=`anonymous`,this.withCredentials=!1,this.path=``,this.resourcePath=``,this.requestHeader={},this.priority=`auto`,this.cache=`default`,typeof __THREE_DEVTOOLS__<`u`&&__THREE_DEVTOOLS__.dispatchEvent(new CustomEvent(`observe`,{detail:this}))}load(){}loadAsync(e,t){let n=this;return new Promise(function(r,i){n.load(e,r,t,i)})}parse(){}setCrossOrigin(e){return this.crossOrigin=e,this}setWithCredentials(e){return this.withCredentials=e,this}setPath(e){return this.path=e,this}setResourcePath(e){return this.resourcePath=e,this}setRequestHeader(e){return this.requestHeader=e,this}setPriority(e){return this.priority=e,this}setCache(e){return this.cache=e,this}abort(){return this}};sm.DEFAULT_MATERIAL_NAME=`__DEFAULT`;var cm={},lm=class extends Error{constructor(e,t){super(e),this.response=t}},um=class extends sm{constructor(e){super(e),this.mimeType=``,this.responseType=``,this._abortController=new AbortController}load(e,t,n,r){e===void 0&&(e=``),this.path!==void 0&&(e=this.path+e),e=this.manager.resolveURL(e);let i=im.get(`file:${e}`);if(i!==void 0){this.manager.itemStart(e),setTimeout(()=>{t&&t(i),this.manager.itemEnd(e)},0);return}if(cm[e]!==void 0){cm[e].push({onLoad:t,onProgress:n,onError:r});return}cm[e]=[],cm[e].push({onLoad:t,onProgress:n,onError:r});let a=new Request(e,{headers:new Headers(this.requestHeader),credentials:this.withCredentials?`include`:`same-origin`,priority:this.priority,cache:this.cache,signal:typeof AbortSignal.any==`function`?AbortSignal.any([this._abortController.signal,this.manager.abortController.signal]):this._abortController.signal}),o=this.mimeType,s=this.responseType;fetch(a).then(t=>{if(t.status===200||t.status===0){if(t.status===0&&R(`FileLoader: HTTP Status 0 received.`),typeof ReadableStream>`u`||t.body===void 0||t.body.getReader===void 0)return t;let n=cm[e],r=t.body.getReader(),i=t.headers.get(`X-File-Size`)||t.headers.get(`Content-Length`),a=i?parseInt(i):0,o=a!==0,s=0,c=new ReadableStream({start(e){t();function t(){r.read().then(({done:r,value:i})=>{if(r)e.close();else{s+=i.byteLength;let r=new ProgressEvent(`progress`,{lengthComputable:o,loaded:s,total:a});for(let e=0,t=n.length;e<t;e++){let t=n[e];t.onProgress&&t.onProgress(r)}e.enqueue(i),t()}},t=>{e.error(t)})}}});return new Response(c)}throw new lm(`fetch for "${t.url}" responded with ${t.status}: ${t.statusText}`,t)}).then(e=>{switch(s){case`arraybuffer`:return e.arrayBuffer();case`blob`:return e.blob();case`document`:return e.text().then(e=>new DOMParser().parseFromString(e,o));case`json`:return e.json();default:if(o===``)return e.text();{let t=/charset="?([^;"\s]*)"?/i.exec(o),n=t&&t[1]?t[1].toLowerCase():void 0,r=new TextDecoder(n);return e.arrayBuffer().then(e=>r.decode(e))}}}).then(t=>{im.add(`file:${e}`,t);let n=cm[e];delete cm[e];for(let e=0,r=n.length;e<r;e++){let r=n[e];r.onLoad&&r.onLoad(t)}}).catch(t=>{let n=cm[e];if(n===void 0)throw this.manager.itemError(e),t;delete cm[e];for(let e=0,r=n.length;e<r;e++){let r=n[e];r.onError&&r.onError(t)}this.manager.itemError(e)}).finally(()=>{this.manager.itemEnd(e)}),this.manager.itemStart(e)}setResponseType(e){return this.responseType=e,this}setMimeType(e){return this.mimeType=e,this}abort(){return this._abortController.abort(),this._abortController=new AbortController,this}},dm=new WeakMap,fm=class extends sm{constructor(e){super(e)}load(e,t,n,r){this.path!==void 0&&(e=this.path+e),e=this.manager.resolveURL(e);let i=this,a=im.get(`image:${e}`);if(a!==void 0){if(a.complete===!0)i.manager.itemStart(e),setTimeout(function(){t&&t(a),i.manager.itemEnd(e)},0);else{let e=dm.get(a);e===void 0&&(e=[],dm.set(a,e)),e.push({onLoad:t,onError:r})}return a}let o=di(`img`);function s(){l(),t&&t(this);let n=dm.get(this)||[];for(let e=0;e<n.length;e++){let t=n[e];t.onLoad&&t.onLoad(this)}dm.delete(this),i.manager.itemEnd(e)}function c(t){l(),r&&r(t),im.remove(`image:${e}`);let n=dm.get(this)||[];for(let e=0;e<n.length;e++){let r=n[e];r.onError&&r.onError(t)}dm.delete(this),i.manager.itemError(e),i.manager.itemEnd(e)}function l(){o.removeEventListener(`load`,s,!1),o.removeEventListener(`error`,c,!1)}return o.addEventListener(`load`,s,!1),o.addEventListener(`error`,c,!1),e.slice(0,5)!==`data:`&&this.crossOrigin!==void 0&&(o.crossOrigin=this.crossOrigin),im.add(`image:${e}`,o),i.manager.itemStart(e),o.fetchPriority=this.priority,o.src=e,o}},pm=class extends sm{constructor(e){super(e)}load(e,t,n,r){let i=new ya,a=new fm(this.manager);return a.setPriority(this.priority),a.setCache(this.cache),a.setCrossOrigin(this.crossOrigin),a.setPath(this.path),a.load(e,function(e){i.image=e,i.needsUpdate=!0,t!==void 0&&t(i)},n,r),i}},mm=class extends es{static registerNode(e){this.prototype._lightNode=e}constructor(e,t=1){super(),this.isLight=!0,this.type=`Light`,this.color=new G(e),this.intensity=t}copy(e,t){return super.copy(e,t),this.color.copy(e.color),this.intensity=e.intensity,this}toJSON(e){let t=super.toJSON(e);return t.object.color=this.color.getHex(),t.object.intensity=this.intensity,t}},hm=new W,gm=new H,_m=new H,vm=class{constructor(e){this.camera=e,this.intensity=1,this.bias=0,this.biasNode=null,this.filterNode=null,this.shadowNode=null,this.normalBias=0,this.radius=1,this.blurSamples=8,this.mapSize=new V(512,512),this.mapType=ht,this.map=null,this.mapPass=null,this.matrix=new W,this.autoUpdate=!0,this.needsUpdate=!1,this._frustum=new gd,this._frameExtents=new V(1,1),this._viewportCount=1,this._viewports=[new ba(0,0,1,1)]}getViewportCount(){return this._viewportCount}getCamera(){return this.camera}getFrustum(){return this._frustum}updateMatrices(e){let t=this.camera;gm.setFromMatrixPosition(e.matrixWorld),t.position.copy(gm),_m.setFromMatrixPosition(e.target.matrixWorld),t.lookAt(_m),t.updateMatrixWorld(),this._updateMatrix(t,this.matrix,this._frustum)}_updateMatrix(e,t,n,r){hm.multiplyMatrices(e.projectionMatrix,e.matrixWorldInverse),n.setFromProjectionMatrix(hm,e.coordinateSystem,e.reversedDepth);let i=this._frameExtents,a=r?r.z/i.x:1,o=r?r.w/i.y:1,s=r?r.x/i.x:0,c=r?r.y/i.y:0;e.coordinateSystem===2001||e.reversedDepth?t.set(.5*a,0,0,.5*a+s,0,.5*o,0,.5*o+c,0,0,1,0,0,0,0,1):t.set(.5*a,0,0,.5*a+s,0,.5*o,0,.5*o+c,0,0,.5,.5,0,0,0,1),t.multiply(hm)}getViewport(e){return this._viewports[e]}getFrameExtents(){return this._frameExtents}dispose(){this.map&&this.map.dispose(),this.mapPass&&this.mapPass.dispose()}copy(e){return this.camera=e.camera.clone(),this.intensity=e.intensity,this.bias=e.bias,this.radius=e.radius,this.autoUpdate=e.autoUpdate,this.needsUpdate=e.needsUpdate,this.normalBias=e.normalBias,this.blurSamples=e.blurSamples,this.mapSize.copy(e.mapSize),this.mapType=e.mapType,this.biasNode=e.biasNode,this.filterNode=e.filterNode,this}clone(){return new this.constructor().copy(this)}toJSON(){let e={};return e.intensity=this.intensity,e.bias=this.bias,e.normalBias=this.normalBias,e.radius=this.radius,e.autoUpdate=this.autoUpdate,e.blurSamples=this.blurSamples,e.mapSize=this.mapSize.toArray(),e.mapType=this.mapType,e.camera=this.camera.toJSON(!1).object,delete e.camera.matrix,e}},ym=new H,bm=new ra,xm=new H,Sm=class extends es{constructor(){super(),this.isCamera=!0,this.type=`Camera`,this.matrixWorldInverse=new W,this.projectionMatrix=new W,this.projectionMatrixInverse=new W,this.coordinateSystem=ui,this._reversedDepth=!1}get reversedDepth(){return this._reversedDepth}copy(e,t){return super.copy(e,t),this.matrixWorldInverse.copy(e.matrixWorldInverse),this.projectionMatrix.copy(e.projectionMatrix),this.projectionMatrixInverse.copy(e.projectionMatrixInverse),this.coordinateSystem=e.coordinateSystem,this}getWorldDirection(e){return super.getWorldDirection(e).negate()}updateMatrixWorld(e){super.updateMatrixWorld(e),this.matrixWorld.decompose(ym,bm,xm),xm.x===1&&xm.y===1&&xm.z===1?this.matrixWorldInverse.copy(this.matrixWorld).invert():this.matrixWorldInverse.compose(ym,bm,xm.set(1,1,1)).invert()}updateWorldMatrix(e,t,n=!1){let r=super.updateWorldMatrix(e,t,n);return this.matrixWorld.decompose(ym,bm,xm),xm.x===1&&xm.y===1&&xm.z===1?this.matrixWorldInverse.copy(this.matrixWorld).invert():this.matrixWorldInverse.compose(ym,bm,xm.set(1,1,1)).invert(),r}clone(){return new this.constructor().copy(this)}},Cm=new H,wm=new V,Tm=new V,Em=class extends Sm{constructor(e=50,t=1,n=.1,r=2e3){super(),this.isPerspectiveCamera=!0,this.type=`PerspectiveCamera`,this.fov=e,this.zoom=1,this.near=n,this.far=r,this.focus=10,this.aspect=t,this.view=null,this.filmGauge=35,this.filmOffset=0,this.updateProjectionMatrix()}copy(e,t){return super.copy(e,t),this.fov=e.fov,this.zoom=e.zoom,this.near=e.near,this.far=e.far,this.focus=e.focus,this.aspect=e.aspect,this.view=e.view===null?null:Object.assign({},e.view),this.filmGauge=e.filmGauge,this.filmOffset=e.filmOffset,this}setFocalLength(e){let t=.5*this.getFilmHeight()/e;this.fov=xi*2*Math.atan(t),this.updateProjectionMatrix()}getFocalLength(){let e=Math.tan(bi*.5*this.fov);return .5*this.getFilmHeight()/e}getEffectiveFOV(){return xi*2*Math.atan(Math.tan(bi*.5*this.fov)/this.zoom)}getFilmWidth(){return this.filmGauge*Math.min(this.aspect,1)}getFilmHeight(){return this.filmGauge/Math.max(this.aspect,1)}getViewBounds(e,t,n){Cm.set(-1,-1,.5).applyMatrix4(this.projectionMatrixInverse),t.set(Cm.x,Cm.y).multiplyScalar(-e/Cm.z),Cm.set(1,1,.5).applyMatrix4(this.projectionMatrixInverse),n.set(Cm.x,Cm.y).multiplyScalar(-e/Cm.z)}getViewSize(e,t){return this.getViewBounds(e,wm,Tm),t.subVectors(Tm,wm)}setViewOffset(e,t,n,r,i,a){this.aspect=e/t,this.view===null&&(this.view={enabled:!0,fullWidth:1,fullHeight:1,offsetX:0,offsetY:0,width:1,height:1}),this.view.enabled=!0,this.view.fullWidth=e,this.view.fullHeight=t,this.view.offsetX=n,this.view.offsetY=r,this.view.width=i,this.view.height=a,this.updateProjectionMatrix()}clearViewOffset(){this.view!==null&&(this.view.enabled=!1),this.updateProjectionMatrix()}updateProjectionMatrix(){let e=this.near,t=e*Math.tan(bi*.5*this.fov)/this.zoom,n=2*t,r=this.aspect*n,i=-.5*r,a=this.view;if(this.view!==null&&this.view.enabled){let e=a.fullWidth,o=a.fullHeight;i+=a.offsetX*r/e,t-=a.offsetY*n/o,r*=a.width/e,n*=a.height/o}let o=this.filmOffset;o!==0&&(i+=e*o/this.getFilmWidth()),this.projectionMatrix.makePerspective(i,i+r,t,t-n,e,this.far,this.coordinateSystem,this.reversedDepth),this.projectionMatrixInverse.copy(this.projectionMatrix).invert()}toJSON(e){let t=super.toJSON(e);return t.object.fov=this.fov,t.object.zoom=this.zoom,t.object.near=this.near,t.object.far=this.far,t.object.focus=this.focus,t.object.aspect=this.aspect,this.view!==null&&(t.object.view=Object.assign({},this.view)),t.object.filmGauge=this.filmGauge,t.object.filmOffset=this.filmOffset,t}},eh=class extends vm{constructor(){super(new Em(50,1,.5,500)),this.isSpotLightShadow=!0,this.focus=1,this.aspect=1}updateMatrices(e){let t=this.camera,n=xi*2*e.angle*this.focus,r=this.mapSize.width/this.mapSize.height*this.aspect,i=e.distance||t.far;(n!==t.fov||r!==t.aspect||i!==t.far)&&(t.fov=n,t.aspect=r,t.far=i,t.updateProjectionMatrix()),super.updateMatrices(e)}copy(e){return super.copy(e),this.focus=e.focus,this.aspect=e.aspect,this}toJSON(){let e=super.toJSON();return e.focus=this.focus,e.aspect=this.aspect,e}},th=class extends mm{constructor(e,t,n=0,r=Math.PI/3,i=0,a=2){super(e,t),this.isSpotLight=!0,this.type=`SpotLight`,this.position.copy(es.DEFAULT_UP),this.updateMatrix(),this.target=new es,this.distance=n,this.angle=r,this.penumbra=i,this.decay=a,this.map=null,this.shadow=new eh}get power(){return this.intensity*Math.PI}set power(e){this.intensity=e/Math.PI}dispose(){super.dispose(),this.shadow.dispose()}copy(e,t){return super.copy(e,t),this.distance=e.distance,this.angle=e.angle,this.penumbra=e.penumbra,this.decay=e.decay,this.target=e.target.clone(),this.map=e.map,this.shadow=e.shadow.clone(),this}toJSON(e){let t=super.toJSON(e);return t.object.distance=this.distance,t.object.angle=this.angle,t.object.decay=this.decay,t.object.penumbra=this.penumbra,t.object.target=this.target.uuid,this.map&&this.map.isTexture&&(t.object.map=this.map.toJSON(e).uuid),t.object.shadow=this.shadow.toJSON(),t}},nh=class extends vm{constructor(){super(new Em(90,1,.5,500)),this.isPointLightShadow=!0}},rh=class extends mm{constructor(e,t,n=0,r=2){super(e,t),this.isPointLight=!0,this.type=`PointLight`,this.distance=n,this.decay=r,this.shadow=new nh}get power(){return this.intensity*4*Math.PI}set power(e){this.intensity=e/(4*Math.PI)}dispose(){super.dispose(),this.shadow.dispose()}copy(e,t){return super.copy(e,t),this.distance=e.distance,this.decay=e.decay,this.shadow=e.shadow.clone(),this}toJSON(e){let t=super.toJSON(e);return t.object.distance=this.distance,t.object.decay=this.decay,t.object.shadow=this.shadow.toJSON(),t}},ih=class extends Sm{constructor(e=-1,t=1,n=1,r=-1,i=.1,a=2e3){super(),this.isOrthographicCamera=!0,this.type=`OrthographicCamera`,this.zoom=1,this.view=null,this.left=e,this.right=t,this.top=n,this.bottom=r,this.near=i,this.far=a,this.updateProjectionMatrix()}copy(e,t){return super.copy(e,t),this.left=e.left,this.right=e.right,this.top=e.top,this.bottom=e.bottom,this.near=e.near,this.far=e.far,this.zoom=e.zoom,this.view=e.view===null?null:Object.assign({},e.view),this}setViewOffset(e,t,n,r,i,a){this.view===null&&(this.view={enabled:!0,fullWidth:1,fullHeight:1,offsetX:0,offsetY:0,width:1,height:1}),this.view.enabled=!0,this.view.fullWidth=e,this.view.fullHeight=t,this.view.offsetX=n,this.view.offsetY=r,this.view.width=i,this.view.height=a,this.updateProjectionMatrix()}clearViewOffset(){this.view!==null&&(this.view.enabled=!1),this.updateProjectionMatrix()}updateProjectionMatrix(){let e=(this.right-this.left)/(2*this.zoom),t=(this.top-this.bottom)/(2*this.zoom),n=(this.right+this.left)/2,r=(this.top+this.bottom)/2,i=n-e,a=n+e,o=r+t,s=r-t;if(this.view!==null&&this.view.enabled){let e=(this.right-this.left)/this.view.fullWidth/this.zoom,t=(this.top-this.bottom)/this.view.fullHeight/this.zoom;i+=e*this.view.offsetX,a=i+e*this.view.width,o-=t*this.view.offsetY,s=o-t*this.view.height}this.projectionMatrix.makeOrthographic(i,a,o,s,this.near,this.far,this.coordinateSystem,this.reversedDepth),this.projectionMatrixInverse.copy(this.projectionMatrix).invert()}toJSON(e){let t=super.toJSON(e);return t.object.zoom=this.zoom,t.object.left=this.left,t.object.right=this.right,t.object.top=this.top,t.object.bottom=this.bottom,t.object.near=this.near,t.object.far=this.far,this.view!==null&&(t.object.view=Object.assign({},this.view)),t}},ah=class extends vm{constructor(){super(new ih(-5,5,5,-5,.5,500)),this.isDirectionalLightShadow=!0}},oh=class extends mm{constructor(e,t){super(e,t),this.isDirectionalLight=!0,this.type=`DirectionalLight`,this.position.copy(es.DEFAULT_UP),this.updateMatrix(),this.target=new es,this.shadow=new ah}dispose(){super.dispose(),this.shadow.dispose()}copy(e,t){return super.copy(e,t),this.target=e.target.clone(),this.shadow=e.shadow.clone(),this}toJSON(e){let t=super.toJSON(e);return t.object.shadow=this.shadow.toJSON(),t.object.target=this.target.uuid,t}},sh=class{static extractUrlBase(e){let t=e.lastIndexOf(`/`);return t===-1?`./`:e.slice(0,t+1)}static resolveURL(e,t){return typeof e!=`string`||e===``?``:(/^https?:\/\//i.test(t)&&/^\//.test(e)&&(t=t.replace(/(^https?:\/\/[^\/]+).*/i,`$1`)),/^(https?:)?\/\//i.test(e)||/^data:.*,.*$/i.test(e)||/^blob:.*$/i.test(e)?e:t+e)}},ch=class extends sl{constructor(){super(),this.isInstancedBufferGeometry=!0,this.type=`InstancedBufferGeometry`,this.instanceCount=1/0}copy(e){return super.copy(e),this.instanceCount=e.instanceCount,this}toJSON(){let e=super.toJSON();return e.instanceCount=this.instanceCount,e.isInstancedBufferGeometry=!0,e}},lh=new WeakMap,uh=class extends sm{constructor(e){super(e),this.isImageBitmapLoader=!0,typeof createImageBitmap>`u`&&R(`ImageBitmapLoader: createImageBitmap() not supported.`),typeof fetch>`u`&&R(`ImageBitmapLoader: fetch() not supported.`),this.options={premultiplyAlpha:`none`},this._abortController=new AbortController}setOptions(e){return this.options=e,this}load(e,t,n,r){e===void 0&&(e=``),this.path!==void 0&&(e=this.path+e),e=this.manager.resolveURL(e);let i=this,a=im.get(`image-bitmap:${e}`);if(a!==void 0){if(i.manager.itemStart(e),a.then){a.then(n=>{lh.has(a)===!0?(r&&r(lh.get(a)),i.manager.itemError(e)):t&&t(n),i.manager.itemEnd(e)});return}setTimeout(function(){t&&t(a),i.manager.itemEnd(e)},0);return}let o={};o.credentials=this.withCredentials||this.crossOrigin!==`anonymous`?`include`:`same-origin`,o.headers=this.requestHeader,o.priority=this.priority,o.cache=this.cache,o.signal=typeof AbortSignal.any==`function`?AbortSignal.any([this._abortController.signal,this.manager.abortController.signal]):this._abortController.signal;let s=fetch(e,o).then(function(e){return e.blob()}).then(function(e){return createImageBitmap(e,Object.assign({},i.options,{colorSpaceConversion:`none`}))}).then(function(n){return im.add(`image-bitmap:${e}`,n),t&&t(n),i.manager.itemEnd(e),n}).catch(function(t){r&&r(t),lh.set(s,t),im.remove(`image-bitmap:${e}`),i.manager.itemError(e),i.manager.itemEnd(e)});im.add(`image-bitmap:${e}`,s),i.manager.itemStart(e)}abort(){return this._abortController.abort(),this._abortController=new AbortController,this}},dh=-90,fh=1,ph=class extends es{constructor(e,t,n){super(),this.type=`CubeCamera`,this.renderTarget=n,this.coordinateSystem=null,this.activeMipmapLevel=0;let r=new Em(dh,fh,e,t);r.layers=this.layers,this.add(r);let i=new Em(dh,fh,e,t);i.layers=this.layers,this.add(i);let a=new Em(dh,fh,e,t);a.layers=this.layers,this.add(a);let o=new Em(dh,fh,e,t);o.layers=this.layers,this.add(o);let s=new Em(dh,fh,e,t);s.layers=this.layers,this.add(s);let c=new Em(dh,fh,e,t);c.layers=this.layers,this.add(c)}updateCoordinateSystem(){let e=this.coordinateSystem,t=this.children.concat(),[n,r,i,a,o,s]=t;for(let e of t)this.remove(e);if(e===2e3)n.up.set(0,1,0),n.lookAt(1,0,0),r.up.set(0,1,0),r.lookAt(-1,0,0),i.up.set(0,0,-1),i.lookAt(0,1,0),a.up.set(0,0,1),a.lookAt(0,-1,0),o.up.set(0,1,0),o.lookAt(0,0,1),s.up.set(0,1,0),s.lookAt(0,0,-1);else if(e===2001)n.up.set(0,-1,0),n.lookAt(-1,0,0),r.up.set(0,-1,0),r.lookAt(1,0,0),i.up.set(0,0,1),i.lookAt(0,1,0),a.up.set(0,0,-1),a.lookAt(0,-1,0),o.up.set(0,-1,0),o.lookAt(0,0,1),s.up.set(0,-1,0),s.lookAt(0,0,-1);else throw Error(`THREE.CubeCamera.updateCoordinateSystem(): Invalid coordinate system: `+e);for(let e of t)this.add(e),e.updateMatrixWorld()}update(e,t){this.parent===null&&this.updateMatrixWorld();let{renderTarget:n,activeMipmapLevel:r}=this;this.coordinateSystem!==e.coordinateSystem&&(this.coordinateSystem=e.coordinateSystem,this.updateCoordinateSystem());let[i,a,o,s,c,l]=this.children,u=e.getRenderTarget(),d=e.getActiveCubeFace(),f=e.getActiveMipmapLevel(),p=e.xr.enabled;e.xr.enabled=!1;let m=n.texture.mipmapsAutoUpdate;n.texture.mipmapsAutoUpdate=!1;let h=!1;h=e.isWebGLRenderer===!0?e.state.buffers.depth.getReversed():e.reversedDepthBuffer,e.setRenderTarget(n,0,r),h&&e.autoClear===!1&&e.clearDepth(),e.render(t,i),e.setRenderTarget(n,1,r),h&&e.autoClear===!1&&e.clearDepth(),e.render(t,a),e.setRenderTarget(n,2,r),h&&e.autoClear===!1&&e.clearDepth(),e.render(t,o),e.setRenderTarget(n,3,r),h&&e.autoClear===!1&&e.clearDepth(),e.render(t,s),e.setRenderTarget(n,4,r),h&&e.autoClear===!1&&e.clearDepth(),e.render(t,c),n.texture.mipmapsAutoUpdate=m,e.setRenderTarget(n,5,r),h&&e.autoClear===!1&&e.clearDepth(),e.render(t,l),e.setRenderTarget(u,d,f),e.xr.enabled=p,n.texture.needsPMREMUpdate=!0}},mh=class extends Em{constructor(e=[]){super(),this.isArrayCamera=!0,this.isMultiViewCamera=!1,this.cameras=e,this.perCameraFrustumCulled=!1}},hh=RegExp(`[\\[\\]\\.:\\/]`,`g`),n=`[^\\[\\]\\.:\\/]`,r=`((?:WC+[\\/:])*)`.replace(`WC`,n),vh=`(?:\\.(WC+)(?:\\[(.+)\\])?)?`.replace(`WC`,n),yh=`\\.(WC+)(?:\\[(.+)\\])?`.replace(`WC`,n),bh=RegExp(`^`+r+`([^\\[\\]:\\/]+)?`+vh+yh+`$`),xh=[`material`,`materials`,`bones`,`map`],Sh=[`__proto__`,`constructor`,`prototype`],Ch=class{constructor(e,t,n){let r=n||wh.parseTrackName(t);this._targetGroup=e,this._bindings=e.subscribe_(t,r)}getValue(e,t){this.bind();let n=this._targetGroup.nCachedObjects_,r=this._bindings[n];r!==void 0&&r.getValue(e,t)}setValue(e,t){let n=this._bindings;for(let r=this._targetGroup.nCachedObjects_,i=n.length;r!==i;++r)n[r].setValue(e,t)}bind(){let e=this._bindings;for(let t=this._targetGroup.nCachedObjects_,n=e.length;t!==n;++t)e[t].bind()}unbind(){let e=this._bindings;for(let t=this._targetGroup.nCachedObjects_,n=e.length;t!==n;++t)e[t].unbind()}},wh=class e{constructor(t,n,r){this.path=n,this.parsedPath=r||e.parseTrackName(n),this.node=e.findNode(t,this.parsedPath.nodeName),this.rootNode=t,this.getValue=this._getValue_unbound,this.setValue=this._setValue_unbound}static create(t,n,r){return t&&t.isAnimationObjectGroup?new e.Composite(t,n,r):new e(t,n,r)}static sanitizeNodeName(e){return e.replace(/\s/g,`_`).replace(hh,``)}static parseTrackName(e){let t=bh.exec(e);if(t===null)throw Error(`THREE.PropertyBinding: Cannot parse trackName: `+e);let n={nodeName:t[2],objectName:t[3],objectIndex:t[4],propertyName:t[5],propertyIndex:t[6]},r=n.nodeName&&n.nodeName.lastIndexOf(`.`);if(r!==void 0&&r!==-1){let e=n.nodeName.substring(r+1);xh.indexOf(e)!==-1&&(n.nodeName=n.nodeName.substring(0,r),n.objectName=e)}if(n.propertyName===null||n.propertyName.length===0)throw Error(`THREE.PropertyBinding: can not parse propertyName from trackName: `+e);return n}static findNode(e,t){if(t===void 0||t===``||t===`.`||t===-1||t===e.name||t===e.uuid)return e;if(e.skeleton){let n=e.skeleton.getBoneByName(t);if(n!==void 0)return n}if(e.children){let n=function(e){for(let r=0;r<e.length;r++){let i=e[r];if(i.name===t||i.uuid===t)return i;let a=n(i.children);if(a)return a}return null},r=n(e.children);if(r)return r}return null}_getValue_unavailable(){}_setValue_unavailable(){}_getValue_direct(e,t){e[t]=this.targetObject[this.propertyName]}_getValue_array(e,t){let n=this.resolvedProperty;for(let r=0,i=n.length;r!==i;++r)e[t++]=n[r]}_getValue_arrayElement(e,t){e[t]=this.resolvedProperty[this.propertyIndex]}_getValue_toArray(e,t){this.resolvedProperty.toArray(e,t)}_setValue_direct(e,t){this.targetObject[this.propertyName]=e[t]}_setValue_direct_setNeedsUpdate(e,t){this.targetObject[this.propertyName]=e[t],this.targetObject.needsUpdate=!0}_setValue_direct_setMatrixWorldNeedsUpdate(e,t){this.targetObject[this.propertyName]=e[t],this.targetObject.matrixWorldNeedsUpdate=!0}_setValue_array(e,t){let n=this.resolvedProperty;for(let r=0,i=n.length;r!==i;++r)n[r]=e[t++]}_setValue_array_setNeedsUpdate(e,t){let n=this.resolvedProperty;for(let r=0,i=n.length;r!==i;++r)n[r]=e[t++];this.targetObject.needsUpdate=!0}_setValue_array_setMatrixWorldNeedsUpdate(e,t){let n=this.resolvedProperty;for(let r=0,i=n.length;r!==i;++r)n[r]=e[t++];this.targetObject.matrixWorldNeedsUpdate=!0}_setValue_arrayElement(e,t){this.resolvedProperty[this.propertyIndex]=e[t]}_setValue_arrayElement_setNeedsUpdate(e,t){this.resolvedProperty[this.propertyIndex]=e[t],this.targetObject.needsUpdate=!0}_setValue_arrayElement_setMatrixWorldNeedsUpdate(e,t){this.resolvedProperty[this.propertyIndex]=e[t],this.targetObject.matrixWorldNeedsUpdate=!0}_setValue_fromArray(e,t){this.resolvedProperty.fromArray(e,t)}_setValue_fromArray_setNeedsUpdate(e,t){this.resolvedProperty.fromArray(e,t),this.targetObject.needsUpdate=!0}_setValue_fromArray_setMatrixWorldNeedsUpdate(e,t){this.resolvedProperty.fromArray(e,t),this.targetObject.matrixWorldNeedsUpdate=!0}_getValue_unbound(e,t){this.bind(),this.getValue(e,t)}_setValue_unbound(e,t){this.bind(),this.setValue(e,t)}bind(){let t=this.node,n=this.parsedPath,r=n.objectName,i=n.propertyName,a=n.propertyIndex;if(t||(t=e.findNode(this.rootNode,n.nodeName),this.node=t),this.getValue=this._getValue_unavailable,this.setValue=this._setValue_unavailable,!t){R(`PropertyBinding: No target node found for track: `+this.path+`.`);return}if(Sh.includes(r)||Sh.includes(n.objectIndex)||Sh.includes(i)||Sh.includes(a)){z(`PropertyBinding: Can not bind to unsafe property for track: `+this.path+`.`);return}if(r){let e=n.objectIndex;switch(r){case`materials`:if(!t.material){z(`PropertyBinding: Can not bind to material as node does not have a material.`,this);return}if(!t.material.materials){z(`PropertyBinding: Can not bind to material.materials as node.material does not have a materials array.`,this);return}t=t.material.materials;break;case`bones`:if(!t.skeleton){z(`PropertyBinding: Can not bind to bones as node does not have a skeleton.`,this);return}t=t.skeleton.bones;for(let n=0;n<t.length;n++)if(t[n].name===e){e=n;break}break;case`map`:if(`map`in t){t=t.map;break}if(!t.material){z(`PropertyBinding: Can not bind to material as node does not have a material.`,this);return}if(!t.material.map){z(`PropertyBinding: Can not bind to material.map as node.material does not have a map.`,this);return}t=t.material.map;break;default:if(t[r]===void 0){z(`PropertyBinding: Can not bind to objectName of node undefined.`,this);return}t=t[r]}if(e!==void 0){if(t[e]===void 0){z(`PropertyBinding: Trying to bind to objectIndex of objectName, but is undefined.`,this,t);return}t=t[e]}}let o=t[i];if(o===void 0){z(`PropertyBinding: Trying to update property for track: `+n.nodeName+`.`+i+` but it wasn't found.`,t);return}let s=this.Versioning.None;this.targetObject=t,t.isMaterial===!0?s=this.Versioning.NeedsUpdate:t.isObject3D===!0&&(s=this.Versioning.MatrixWorldNeedsUpdate);let c=this.BindingType.Direct;if(a!==void 0){if(i===`morphTargetInfluences`){if(!t.geometry){z(`PropertyBinding: Can not bind to morphTargetInfluences because node does not have a geometry.`,this);return}if(!t.geometry.morphAttributes){z(`PropertyBinding: Can not bind to morphTargetInfluences because node does not have a geometry.morphAttributes.`,this);return}t.morphTargetDictionary[a]!==void 0&&(a=t.morphTargetDictionary[a])}if(o[a]===void 0){z(`PropertyBinding: Trying to update property index for track: `+this.path+` but it wasn't found.`,t);return}c=this.BindingType.ArrayElement,this.resolvedProperty=o,this.propertyIndex=a}else o.fromArray!==void 0&&o.toArray!==void 0?(c=this.BindingType.HasFromToArray,this.resolvedProperty=o):Array.isArray(o)?(c=this.BindingType.EntireArray,this.resolvedProperty=o):this.propertyName=i;this.getValue=this.GetterByBindingType[c],this.setValue=this.SetterByBindingTypeAndVersioning[c][s]}unbind(){this.node=null,this.getValue=this._getValue_unbound,this.setValue=this._setValue_unbound}};wh.Composite=Ch,wh.prototype.BindingType={Direct:0,EntireArray:1,ArrayElement:2,HasFromToArray:3},wh.prototype.Versioning={None:0,NeedsUpdate:1,MatrixWorldNeedsUpdate:2},wh.prototype.GetterByBindingType=[wh.prototype._getValue_direct,wh.prototype._getValue_array,wh.prototype._getValue_arrayElement,wh.prototype._getValue_toArray],wh.prototype.SetterByBindingTypeAndVersioning=[[wh.prototype._setValue_direct,wh.prototype._setValue_direct_setNeedsUpdate,wh.prototype._setValue_direct_setMatrixWorldNeedsUpdate],[wh.prototype._setValue_array,wh.prototype._setValue_array_setNeedsUpdate,wh.prototype._setValue_array_setMatrixWorldNeedsUpdate],[wh.prototype._setValue_arrayElement,wh.prototype._setValue_arrayElement_setNeedsUpdate,wh.prototype._setValue_arrayElement_setMatrixWorldNeedsUpdate],[wh.prototype._setValue_fromArray,wh.prototype._setValue_fromArray_setNeedsUpdate,wh.prototype._setValue_fromArray_setMatrixWorldNeedsUpdate]];var Th=new W,Eh=class{constructor(e,t,n=0,r=1/0){this.ray=new Sl(e,t),this.near=n,this.far=r,this.camera=null,this.layers=new co,this.params={Mesh:{},Line:{threshold:1},LOD:{},Points:{threshold:1},Sprite:{}}}set(e,t){this.ray.set(e,t)}setFromCamera(e,t){t.isPerspectiveCamera?(this.ray.origin.setFromMatrixPosition(t.matrixWorld),this.ray.direction.set(e.x,e.y,.5).unproject(t).sub(this.ray.origin).normalize(),this.camera=t):t.isOrthographicCamera?(this.ray.origin.set(e.x,e.y,t.projectionMatrix.elements[14]).unproject(t),this.ray.direction.set(0,0,-1).transformDirection(t.matrixWorld),this.camera=t):z(`Raycaster: Unsupported camera type: `+t.type)}setFromXRController(e){return Th.identity().extractRotation(e.matrixWorld),this.ray.origin.setFromMatrixPosition(e.matrixWorld),this.ray.direction.set(0,0,-1).applyMatrix4(Th),this}intersectObject(e,t=!0,n=[]){return tg(e,this,n,t),n.sort(eg),n}intersectObjects(e,t=!0,n=[]){for(let r=0,i=e.length;r<i;r++)tg(e[r],this,n,t);return n.sort(eg),n}};function eg(e,t){return e.distance-t.distance}function tg(e,t,n,r){let i=!0;if(e.layers.test(t.layers)&&e.raycast(t,n)===!1&&(i=!1),i===!0&&r===!0){let r=e.children;for(let e=0,i=r.length;e<i;e++)tg(r[e],t,n,!0)}}function ng(e,t,n,r){let i=function(e){switch(e){case ht:case gt:return{byteLength:1,components:1};case vt:case _t:case St:return{byteLength:2,components:1};case Ct:case wt:return{byteLength:2,components:4};case bt:case yt:case xt:return{byteLength:4,components:1};case Et:case en:return{byteLength:4,components:3}}throw Error(`THREE.TextureUtils: Unknown texture type ${e}.`)}(r);switch(n){case tn:return e*t;case sn:case cn:return e*t/i.components*i.byteLength;case ln:case un:return e*t*2/i.components*i.byteLength;case nn:return e*t*3/i.components*i.byteLength;case rn:case dn:return e*t*4/i.components*i.byteLength;case fn:case pn:return Math.floor((e+3)/4)*Math.floor((t+3)/4)*8;case mn:case hn:return Math.floor((e+3)/4)*Math.floor((t+3)/4)*16;case _n:case yn:return Math.max(e,16)*Math.max(t,8)/4;case gn:case vn:return Math.max(e,8)*Math.max(t,8)/2;case bn:case xn:case Cn:case wn:return Math.floor((e+3)/4)*Math.floor((t+3)/4)*8;case Sn:case Tn:case En:case er:return Math.floor((e+3)/4)*Math.floor((t+3)/4)*16;case tr:return Math.floor((e+4)/5)*Math.floor((t+3)/4)*16;case nr:return Math.floor((e+4)/5)*Math.floor((t+4)/5)*16;case rr:return Math.floor((e+5)/6)*Math.floor((t+4)/5)*16;case ir:return Math.floor((e+5)/6)*Math.floor((t+5)/6)*16;case ar:return Math.floor((e+7)/8)*Math.floor((t+4)/5)*16;case or:return Math.floor((e+7)/8)*Math.floor((t+5)/6)*16;case sr:return Math.floor((e+7)/8)*Math.floor((t+7)/8)*16;case cr:return Math.floor((e+9)/10)*Math.floor((t+4)/5)*16;case lr:return Math.floor((e+9)/10)*Math.floor((t+5)/6)*16;case ur:return Math.floor((e+9)/10)*Math.floor((t+7)/8)*16;case dr:return Math.floor((e+9)/10)*Math.floor((t+9)/10)*16;case fr:return Math.floor((e+11)/12)*Math.floor((t+9)/10)*16;case pr:return Math.floor((e+11)/12)*Math.floor((t+11)/12)*16;case mr:case hr:case gr:return Math.ceil(e/4)*Math.ceil(t/4)*16;case _r:case vr:return Math.ceil(e/4)*Math.ceil(t/4)*8;case yr:case br:return Math.ceil(e/4)*Math.ceil(t/4)*16}throw Error(`Unable to determine texture byte length for ${n} format.`)}(class{static{this.prototype.isMatrix2=!0}constructor(e,t,n,r){this.elements=[1,0,0,1],e!==void 0&&this.set(e,t,n,r)}identity(){return this.set(1,0,0,1),this}fromArray(e,t=0){for(let n=0;n<4;n++)this.elements[n]=e[n+t];return this}set(e,t,n,r){let i=this.elements;return i[0]=e,i[2]=t,i[1]=n,i[3]=r,this}}),typeof __THREE_DEVTOOLS__<`u`&&__THREE_DEVTOOLS__.dispatchEvent(new CustomEvent(`register`,{detail:{revision:`188`}})),typeof window<`u`&&(window.__THREE__?R(`WARNING: Multiple instances of Three.js being imported.`):window.__THREE__=`188`);function rg(){let e=null,t=!1,n=null,r=null;function i(t,a){r=e.requestAnimationFrame(i),n(t,a)}return{start:function(){t!==!0&&n!==null&&e!==null&&(r=e.requestAnimationFrame(i),t=!0)},stop:function(){e!==null&&e.cancelAnimationFrame(r),t=!1},setAnimationLoop:function(e){n=e},setContext:function(t){e=t}}}function ig(e){let t=new WeakMap;function n(e,t){return e.start-t.start}return{get:function(e){return e.isInterleavedBufferAttribute&&(e=e.data),t.get(e)},remove:function(n){n.isInterleavedBufferAttribute&&(n=n.data);let r=t.get(n);r&&(e.deleteBuffer(r.buffer),t.delete(n))},update:function(r,i){if(r.isInterleavedBufferAttribute&&(r=r.data),r.isGLBufferAttribute){let e=t.get(r);(!e||e.version<r.version)&&t.set(r,{buffer:r.buffer,type:r.type,bytesPerElement:r.elementSize,version:r.version});return}let a=t.get(r);if(a===void 0)t.set(r,function(t,n){let r=t.array,i=t.usage,a=r.byteLength,o=e.createBuffer(),s;if(e.bindBuffer(n,o),e.bufferData(n,r,i),t.onUploadCallback(),r instanceof Float32Array)s=e.FLOAT;else if(typeof Float16Array<`u`&&r instanceof Float16Array)s=e.HALF_FLOAT;else if(r instanceof Uint16Array)s=e.UNSIGNED_SHORT;else if(r instanceof Int16Array)s=e.SHORT;else if(r instanceof Uint32Array)s=e.UNSIGNED_INT;else if(r instanceof Int32Array)s=e.INT;else if(r instanceof Int8Array)s=e.BYTE;else if(r instanceof Uint8Array)s=e.UNSIGNED_BYTE;else if(r instanceof Uint8ClampedArray)s=e.UNSIGNED_BYTE;else throw Error(`THREE.WebGLAttributes: Unsupported buffer data format: `+r);return{buffer:o,type:s,bytesPerElement:r.BYTES_PER_ELEMENT,version:t.version,size:a}}(r,i));else if(a.version<r.version){if(a.size!==r.array.byteLength)throw Error(`THREE.WebGLAttributes: The size of the buffer attribute's array buffer does not match the original size. Resizing buffer attributes is not supported.`);(function(t,r,i){let a=r.array,o=r.updateRanges;if(e.bindBuffer(i,t),o.length===0)e.bufferSubData(i,0,a);else{o.sort(n);let t=0;for(let e=1;e<o.length;e++){let n=o[t],r=o[e];r.start<=n.start+n.count+1?n.count=Math.max(n.count,r.start+r.count-n.start):(++t,o[t]=r)}o.length=t+1;for(let t=0,n=o.length;t<n;t++){let n=o[t];e.bufferSubData(i,n.start*a.BYTES_PER_ELEMENT,a,n.start,n.count)}r.clearUpdateRanges()}r.onUploadCallback()})(a.buffer,r,i),a.version=r.version}}}}var K={alphahash_fragment:`#ifdef USE_ALPHAHASH
	if ( diffuseColor.a < getAlphaHashThreshold( vPosition ) ) discard;
#endif`,alphahash_pars_fragment:`#ifdef USE_ALPHAHASH
	const float ALPHA_HASH_SCALE = 0.05;
	float hash2D( vec2 value ) {
		return fract( 1.0e4 * sin( 17.0 * value.x + 0.1 * value.y ) * ( 0.1 + abs( sin( 13.0 * value.y + value.x ) ) ) );
	}
	float hash3D( vec3 value ) {
		return hash2D( vec2( hash2D( value.xy ), value.z ) );
	}
	float getAlphaHashThreshold( vec3 position ) {
		float maxDeriv = max(
			length( dFdx( position.xyz ) ),
			length( dFdy( position.xyz ) )
		);
		float pixScale = 1.0 / ( ALPHA_HASH_SCALE * maxDeriv );
		vec2 pixScales = vec2(
			exp2( floor( log2( pixScale ) ) ),
			exp2( ceil( log2( pixScale ) ) )
		);
		vec2 alpha = vec2(
			hash3D( floor( pixScales.x * position.xyz ) ),
			hash3D( floor( pixScales.y * position.xyz ) )
		);
		float lerpFactor = fract( log2( pixScale ) );
		float x = ( 1.0 - lerpFactor ) * alpha.x + lerpFactor * alpha.y;
		float a = min( lerpFactor, 1.0 - lerpFactor );
		vec3 cases = vec3(
			x * x / ( 2.0 * a * ( 1.0 - a ) ),
			( x - 0.5 * a ) / ( 1.0 - a ),
			1.0 - ( ( 1.0 - x ) * ( 1.0 - x ) / ( 2.0 * a * ( 1.0 - a ) ) )
		);
		float threshold = ( x < ( 1.0 - a ) )
			? ( ( x < a ) ? cases.x : cases.y )
			: cases.z;
		return clamp( threshold , 1.0e-6, 1.0 );
	}
#endif`,alphamap_fragment:`#ifdef USE_ALPHAMAP
	diffuseColor.a *= texture2D( alphaMap, vAlphaMapUv ).g;
#endif`,alphamap_pars_fragment:`#ifdef USE_ALPHAMAP
	uniform sampler2D alphaMap;
#endif`,alphatest_fragment:`#ifdef USE_ALPHATEST
	#ifdef ALPHA_TO_COVERAGE
	diffuseColor.a = smoothstep( alphaTest, alphaTest + fwidth( diffuseColor.a ), diffuseColor.a );
	if ( diffuseColor.a == 0.0 ) discard;
	#else
	if ( diffuseColor.a < alphaTest ) discard;
	#endif
#endif`,alphatest_pars_fragment:`#ifdef USE_ALPHATEST
	uniform float alphaTest;
#endif`,aomap_fragment:`#ifdef USE_AOMAP
	float ambientOcclusion = ( texture2D( aoMap, vAoMapUv ).r - 1.0 ) * aoMapIntensity + 1.0;
	#if defined( STANDARD )
		reflectedLight.indirectDiffuse *= computeMultiBounceOcclusion( ambientOcclusion, material.diffuseContribution );
	#else
		reflectedLight.indirectDiffuse *= ambientOcclusion;
	#endif
	#if defined( USE_CLEARCOAT ) 
		clearcoatSpecularIndirect *= computeSpecularOcclusion( saturate( dot( geometryClearcoatNormal, geometryViewDir ) ), ambientOcclusion, material.clearcoatRoughness );
	#endif
	#if defined( USE_SHEEN ) 
		sheenSpecularIndirect *= ambientOcclusion;
	#endif
	#if defined( STANDARD )
		float dotNV = saturate( dot( geometryNormal, geometryViewDir ) );
		float specularOcclusion = computeSpecularOcclusion( dotNV, ambientOcclusion, material.roughness );
		reflectedLight.indirectSpecular *= computeMultiBounceOcclusion( specularOcclusion, material.specularColorBlended );
	#endif
#endif`,aomap_pars_fragment:`#ifdef USE_AOMAP
	uniform sampler2D aoMap;
	uniform float aoMapIntensity;
#endif`,batching_pars_vertex:`#ifdef USE_BATCHING
	#if ! defined( GL_ANGLE_multi_draw )
	#define gl_DrawID _gl_DrawID
	uniform int _gl_DrawID;
	#endif
	uniform highp sampler2D batchingTexture;
	uniform highp usampler2D batchingIdTexture;
	mat4 getBatchingMatrix( const in float i ) {
		int size = textureSize( batchingTexture, 0 ).x;
		int j = int( i ) * 4;
		int x = j % size;
		int y = j / size;
		vec4 v1 = texelFetch( batchingTexture, ivec2( x, y ), 0 );
		vec4 v2 = texelFetch( batchingTexture, ivec2( x + 1, y ), 0 );
		vec4 v3 = texelFetch( batchingTexture, ivec2( x + 2, y ), 0 );
		vec4 v4 = texelFetch( batchingTexture, ivec2( x + 3, y ), 0 );
		return mat4( v1, v2, v3, v4 );
	}
	float getIndirectIndex( const in int i ) {
		int size = textureSize( batchingIdTexture, 0 ).x;
		int x = i % size;
		int y = i / size;
		return float( texelFetch( batchingIdTexture, ivec2( x, y ), 0 ).r );
	}
#endif
#ifdef USE_BATCHING_COLOR
	uniform sampler2D batchingColorTexture;
	vec4 getBatchingColor( const in float i ) {
		int size = textureSize( batchingColorTexture, 0 ).x;
		int j = int( i );
		int x = j % size;
		int y = j / size;
		return texelFetch( batchingColorTexture, ivec2( x, y ), 0 );
	}
#endif`,batching_vertex:`#ifdef USE_BATCHING
	mat4 batchingMatrix = getBatchingMatrix( getIndirectIndex( gl_DrawID ) );
#endif`,begin_vertex:`vec3 transformed = vec3( position );
#ifdef USE_ALPHAHASH
	vPosition = vec3( position );
#endif`,beginnormal_vertex:`vec3 objectNormal = vec3( normal );
#ifdef USE_TANGENT
	vec3 objectTangent = vec3( tangent.xyz );
#endif`,bsdfs:`float G_BlinnPhong_Implicit( ) {
	return 0.25;
}
float D_BlinnPhong( const in float shininess, const in float dotNH ) {
	return RECIPROCAL_PI * ( shininess * 0.5 + 1.0 ) * pow( dotNH, shininess );
}
vec3 BRDF_BlinnPhong( const in vec3 lightDir, const in vec3 viewDir, const in vec3 normal, const in vec3 specularColor, const in float shininess ) {
	vec3 halfDir = normalize( lightDir + viewDir );
	float dotNH = saturate( dot( normal, halfDir ) );
	float dotVH = saturate( dot( viewDir, halfDir ) );
	vec3 F = F_Schlick( specularColor, 1.0, dotVH );
	float G = G_BlinnPhong_Implicit( );
	float D = D_BlinnPhong( shininess, dotNH );
	return F * ( G * D );
} // validated`,iridescence_fragment:`#ifdef USE_IRIDESCENCE
	const mat3 XYZ_TO_REC709 = mat3(
		 3.2404542, -0.9692660,  0.0556434,
		-1.5371385,  1.8760108, -0.2040259,
		-0.4985314,  0.0415560,  1.0572252
	);
	vec3 Fresnel0ToIor( vec3 fresnel0 ) {
		vec3 sqrtF0 = sqrt( fresnel0 );
		return ( vec3( 1.0 ) + sqrtF0 ) / ( vec3( 1.0 ) - sqrtF0 );
	}
	vec3 IorToFresnel0( vec3 transmittedIor, float incidentIor ) {
		return pow2( ( transmittedIor - vec3( incidentIor ) ) / ( transmittedIor + vec3( incidentIor ) ) );
	}
	float IorToFresnel0( float transmittedIor, float incidentIor ) {
		return pow2( ( transmittedIor - incidentIor ) / ( transmittedIor + incidentIor ));
	}
	vec3 evalSensitivity( float OPD, vec3 shift ) {
		float phase = 2.0 * PI * OPD * 1.0e-9;
		vec3 val = vec3( 5.4856e-13, 4.4201e-13, 5.2481e-13 );
		vec3 pos = vec3( 1.6810e+06, 1.7953e+06, 2.2084e+06 );
		vec3 var = vec3( 4.3278e+09, 9.3046e+09, 6.6121e+09 );
		vec3 xyz = val * sqrt( 2.0 * PI * var ) * cos( pos * phase + shift ) * exp( - pow2( phase ) * var );
		xyz.x += 9.7470e-14 * sqrt( 2.0 * PI * 4.5282e+09 ) * cos( 2.2399e+06 * phase + shift[ 0 ] ) * exp( - 4.5282e+09 * pow2( phase ) );
		xyz /= 1.0685e-7;
		vec3 rgb = XYZ_TO_REC709 * xyz;
		return rgb;
	}
	vec3 evalIridescence( float outsideIOR, float eta2, float cosTheta1, float thinFilmThickness, vec3 baseF0 ) {
		vec3 I;
		float iridescenceIOR = mix( outsideIOR, eta2, smoothstep( 0.0, 0.03, thinFilmThickness ) );
		float sinTheta2Sq = pow2( outsideIOR / iridescenceIOR ) * ( 1.0 - pow2( cosTheta1 ) );
		float cosTheta2Sq = 1.0 - sinTheta2Sq;
		if ( cosTheta2Sq < 0.0 ) {
			return vec3( 1.0 );
		}
		float cosTheta2 = sqrt( cosTheta2Sq );
		float R0 = IorToFresnel0( iridescenceIOR, outsideIOR );
		float R12 = F_Schlick( R0, 1.0, cosTheta1 );
		float T121 = 1.0 - R12;
		float phi12 = 0.0;
		if ( iridescenceIOR < outsideIOR ) phi12 = PI;
		float phi21 = PI - phi12;
		vec3 baseIOR = Fresnel0ToIor( clamp( baseF0, 0.0, 0.9999 ) );		vec3 R1 = IorToFresnel0( baseIOR, iridescenceIOR );
		vec3 R23 = F_Schlick( R1, 1.0, cosTheta2 );
		vec3 phi23 = vec3( 0.0 );
		if ( baseIOR[ 0 ] < iridescenceIOR ) phi23[ 0 ] = PI;
		if ( baseIOR[ 1 ] < iridescenceIOR ) phi23[ 1 ] = PI;
		if ( baseIOR[ 2 ] < iridescenceIOR ) phi23[ 2 ] = PI;
		float OPD = 2.0 * iridescenceIOR * thinFilmThickness * cosTheta2;
		vec3 phi = vec3( phi21 ) + phi23;
		vec3 R123 = clamp( R12 * R23, 1e-5, 0.9999 );
		vec3 r123 = sqrt( R123 );
		vec3 Rs = pow2( T121 ) * R23 / ( vec3( 1.0 ) - R123 );
		vec3 C0 = R12 + Rs;
		I = C0;
		vec3 Cm = Rs - T121;
		for ( int m = 1; m <= 2; ++ m ) {
			Cm *= r123;
			vec3 Sm = 2.0 * evalSensitivity( float( m ) * OPD, float( m ) * phi );
			I += Cm * Sm;
		}
		return max( I, vec3( 0.0 ) );
	}
#endif`,bumpmap_pars_fragment:`#ifdef USE_BUMPMAP
	uniform sampler2D bumpMap;
	uniform float bumpScale;
	vec2 dHdxy_fwd() {
		vec2 dSTdx = dFdx( vBumpMapUv );
		vec2 dSTdy = dFdy( vBumpMapUv );
		float Hll = bumpScale * texture2D( bumpMap, vBumpMapUv ).x;
		float dBx = bumpScale * texture2D( bumpMap, vBumpMapUv + dSTdx ).x - Hll;
		float dBy = bumpScale * texture2D( bumpMap, vBumpMapUv + dSTdy ).x - Hll;
		return vec2( dBx, dBy );
	}
	vec3 perturbNormalArb( vec3 surf_pos, vec3 surf_norm, vec2 dHdxy, float faceDirection ) {
		vec3 vSigmaX = normalize( dFdx( surf_pos.xyz ) );
		vec3 vSigmaY = normalize( dFdy( surf_pos.xyz ) );
		vec3 vN = surf_norm;
		vec3 R1 = cross( vSigmaY, vN );
		vec3 R2 = cross( vN, vSigmaX );
		float fDet = dot( vSigmaX, R1 ) * faceDirection;
		vec3 vGrad = sign( fDet ) * ( dHdxy.x * R1 + dHdxy.y * R2 );
		return normalize( abs( fDet ) * surf_norm - vGrad );
	}
#endif`,clipping_planes_fragment:`#if NUM_CLIPPING_PLANES > 0
	vec4 plane;
	#ifdef ALPHA_TO_COVERAGE
		float distanceToPlane, distanceGradient;
		float clipOpacity = 1.0;
		#pragma unroll_loop_start
		for ( int i = 0; i < UNION_CLIPPING_PLANES; i ++ ) {
			plane = clippingPlanes[ i ];
			distanceToPlane = - dot( vClipPosition, plane.xyz ) + plane.w;
			distanceGradient = fwidth( distanceToPlane ) / 2.0;
			clipOpacity *= smoothstep( - distanceGradient, distanceGradient, distanceToPlane );
			if ( clipOpacity == 0.0 ) discard;
		}
		#pragma unroll_loop_end
		#if UNION_CLIPPING_PLANES < NUM_CLIPPING_PLANES
			float unionClipOpacity = 1.0;
			#pragma unroll_loop_start
			for ( int i = UNION_CLIPPING_PLANES; i < NUM_CLIPPING_PLANES; i ++ ) {
				plane = clippingPlanes[ i ];
				distanceToPlane = - dot( vClipPosition, plane.xyz ) + plane.w;
				distanceGradient = fwidth( distanceToPlane ) / 2.0;
				unionClipOpacity *= 1.0 - smoothstep( - distanceGradient, distanceGradient, distanceToPlane );
			}
			#pragma unroll_loop_end
			clipOpacity *= 1.0 - unionClipOpacity;
		#endif
		diffuseColor.a *= clipOpacity;
		if ( diffuseColor.a == 0.0 ) discard;
	#else
		#pragma unroll_loop_start
		for ( int i = 0; i < UNION_CLIPPING_PLANES; i ++ ) {
			plane = clippingPlanes[ i ];
			if ( dot( vClipPosition, plane.xyz ) > plane.w ) discard;
		}
		#pragma unroll_loop_end
		#if UNION_CLIPPING_PLANES < NUM_CLIPPING_PLANES
			bool clipped = true;
			#pragma unroll_loop_start
			for ( int i = UNION_CLIPPING_PLANES; i < NUM_CLIPPING_PLANES; i ++ ) {
				plane = clippingPlanes[ i ];
				clipped = ( dot( vClipPosition, plane.xyz ) > plane.w ) && clipped;
			}
			#pragma unroll_loop_end
			if ( clipped ) discard;
		#endif
	#endif
#endif`,clipping_planes_pars_fragment:`#if NUM_CLIPPING_PLANES > 0
	varying vec3 vClipPosition;
	uniform vec4 clippingPlanes[ NUM_CLIPPING_PLANES ];
#endif`,clipping_planes_pars_vertex:`#if NUM_CLIPPING_PLANES > 0
	varying vec3 vClipPosition;
#endif`,clipping_planes_vertex:`#if NUM_CLIPPING_PLANES > 0
	vClipPosition = - mvPosition.xyz;
#endif`,color_fragment:`#if defined( USE_COLOR ) || defined( USE_COLOR_ALPHA )
	diffuseColor *= vColor;
#endif`,color_pars_fragment:`#if defined( USE_COLOR ) || defined( USE_COLOR_ALPHA )
	varying vec4 vColor;
#endif`,color_pars_vertex:`#if defined( USE_COLOR ) || defined( USE_COLOR_ALPHA ) || defined( USE_INSTANCING_COLOR ) || defined( USE_BATCHING_COLOR )
	varying vec4 vColor;
#endif`,color_vertex:`#if defined( USE_COLOR ) || defined( USE_COLOR_ALPHA ) || defined( USE_INSTANCING_COLOR ) || defined( USE_BATCHING_COLOR )
	vColor = vec4( 1.0 );
#endif
#ifdef USE_COLOR_ALPHA
	vColor *= color;
#elif defined( USE_COLOR )
	vColor.rgb *= color;
#endif
#ifdef USE_INSTANCING_COLOR
	vColor.rgb *= instanceColor.rgb;
#endif
#ifdef USE_BATCHING_COLOR
	vColor *= getBatchingColor( getIndirectIndex( gl_DrawID ) );
#endif`,common:`#define PI 3.141592653589793
#define PI2 6.283185307179586
#define PI_HALF 1.5707963267948966
#define RECIPROCAL_PI 0.3183098861837907
#define RECIPROCAL_PI2 0.15915494309189535
#define EPSILON 1e-6
#ifndef saturate
#define saturate( a ) clamp( a, 0.0, 1.0 )
#endif
#define whiteComplement( a ) ( 1.0 - saturate( a ) )
float pow2( const in float x ) { return x*x; }
vec3 pow2( const in vec3 x ) { return x*x; }
float pow3( const in float x ) { return x*x*x; }
float pow4( const in float x ) { float x2 = x*x; return x2*x2; }
float max3( const in vec3 v ) { return max( max( v.x, v.y ), v.z ); }
float average( const in vec3 v ) { return dot( v, vec3( 0.3333333 ) ); }
highp float rand( const in vec2 uv ) {
	const highp float a = 12.9898, b = 78.233, c = 43758.5453;
	highp float dt = dot( uv.xy, vec2( a,b ) ), sn = mod( dt, PI );
	return fract( sin( sn ) * c );
}
#ifdef HIGH_PRECISION
	float precisionSafeLength( vec3 v ) { return length( v ); }
#else
	float precisionSafeLength( vec3 v ) {
		float maxComponent = max3( abs( v ) );
		return length( v / maxComponent ) * maxComponent;
	}
#endif
struct IncidentLight {
	vec3 color;
	vec3 direction;
	bool visible;
};
struct ReflectedLight {
	vec3 directDiffuse;
	vec3 directSpecular;
	vec3 indirectDiffuse;
	vec3 indirectSpecular;
};
#ifdef USE_ALPHAHASH
	varying vec3 vPosition;
#endif
vec3 transformDirection( in vec3 dir, in mat4 matrix ) {
	return normalize( ( matrix * vec4( dir, 0.0 ) ).xyz );
}
#define inverseTransformDirection transformDirectionByInverseViewMatrix
vec3 transformNormalByInverseViewMatrix( in vec3 normal, in mat4 viewMatrix ) {
	return normalize( ( vec4( normal, 0.0 ) * viewMatrix ).xyz );
}
vec3 transformDirectionByInverseViewMatrix( in vec3 dir, in mat4 viewMatrix ) {
	return normalize( ( vec4( dir, 0.0 ) * viewMatrix ).xyz );
}
bool isPerspectiveMatrix( mat4 m ) {
	return m[ 2 ][ 3 ] == - 1.0;
}
vec2 equirectUv( in vec3 dir ) {
	float u = atan( dir.z, dir.x ) * RECIPROCAL_PI2 + 0.5;
	float v = asin( clamp( dir.y, - 1.0, 1.0 ) ) * RECIPROCAL_PI + 0.5;
	return vec2( u, v );
}
vec3 BRDF_Lambert( const in vec3 diffuseColor ) {
	return RECIPROCAL_PI * diffuseColor;
}
vec3 F_Schlick( const in vec3 f0, const in float f90, const in float dotVH ) {
	float fresnel = exp2( ( - 5.55473 * dotVH - 6.98316 ) * dotVH );
	return f0 * ( 1.0 - fresnel ) + ( f90 * fresnel );
}
float F_Schlick( const in float f0, const in float f90, const in float dotVH ) {
	float fresnel = exp2( ( - 5.55473 * dotVH - 6.98316 ) * dotVH );
	return f0 * ( 1.0 - fresnel ) + ( f90 * fresnel );
} // validated`,defaultnormal_vertex:`vec3 transformedNormal = objectNormal;
#ifdef USE_TANGENT
	vec3 transformedTangent = objectTangent;
#endif
#ifdef USE_BATCHING
	mat3 bm = mat3( batchingMatrix );
	transformedNormal /= vec3( dot( bm[ 0 ], bm[ 0 ] ), dot( bm[ 1 ], bm[ 1 ] ), dot( bm[ 2 ], bm[ 2 ] ) );
	transformedNormal = bm * transformedNormal;
	#ifdef USE_TANGENT
		transformedTangent = bm * transformedTangent;
	#endif
#endif
#ifdef USE_INSTANCING
	mat3 im = mat3( instanceMatrix );
	transformedNormal /= vec3( dot( im[ 0 ], im[ 0 ] ), dot( im[ 1 ], im[ 1 ] ), dot( im[ 2 ], im[ 2 ] ) );
	transformedNormal = im * transformedNormal;
	#ifdef USE_TANGENT
		transformedTangent = im * transformedTangent;
	#endif
#endif
transformedNormal = normalMatrix * transformedNormal;
#ifdef FLIP_SIDED
	transformedNormal = - transformedNormal;
#endif
#ifdef USE_TANGENT
	transformedTangent = ( modelViewMatrix * vec4( transformedTangent, 0.0 ) ).xyz;
#endif`,displacementmap_pars_vertex:`#ifdef USE_DISPLACEMENTMAP
	uniform sampler2D displacementMap;
	uniform float displacementScale;
	uniform float displacementBias;
#endif`,displacementmap_vertex:`#ifdef USE_DISPLACEMENTMAP
	transformed += normalize( objectNormal ) * ( texture2D( displacementMap, vDisplacementMapUv ).x * displacementScale + displacementBias );
#endif`,emissivemap_fragment:`#ifdef USE_EMISSIVEMAP
	vec4 emissiveColor = texture2D( emissiveMap, vEmissiveMapUv );
	#ifdef DECODE_VIDEO_TEXTURE_EMISSIVE
		emissiveColor = sRGBTransferEOTF( emissiveColor );
	#endif
	totalEmissiveRadiance *= emissiveColor.rgb;
#endif`,emissivemap_pars_fragment:`#ifdef USE_EMISSIVEMAP
	uniform sampler2D emissiveMap;
#endif`,colorspace_fragment:`gl_FragColor = linearToOutputTexel( gl_FragColor );`,colorspace_pars_fragment:`vec4 LinearTransferOETF( in vec4 value ) {
	return value;
}
vec4 sRGBTransferEOTF( in vec4 value ) {
	return vec4( mix( pow( value.rgb * 0.9478672986 + vec3( 0.0521327014 ), vec3( 2.4 ) ), value.rgb * 0.0773993808, vec3( lessThanEqual( value.rgb, vec3( 0.04045 ) ) ) ), value.a );
}
vec4 sRGBTransferOETF( in vec4 value ) {
	return vec4( mix( pow( value.rgb, vec3( 0.41666 ) ) * 1.055 - vec3( 0.055 ), value.rgb * 12.92, vec3( lessThanEqual( value.rgb, vec3( 0.0031308 ) ) ) ), value.a );
}`,envmap_fragment:`#ifdef USE_ENVMAP
	#ifdef ENV_WORLDPOS
		vec3 cameraToFrag;
		if ( isOrthographic ) {
			cameraToFrag = normalize( vec3( - viewMatrix[ 0 ][ 2 ], - viewMatrix[ 1 ][ 2 ], - viewMatrix[ 2 ][ 2 ] ) );
		} else {
			cameraToFrag = normalize( vWorldPosition - cameraPosition );
		}
		vec3 worldNormal = transformNormalByInverseViewMatrix( normal, viewMatrix );
		#ifdef ENVMAP_MODE_REFLECTION
			vec3 reflectVec = reflect( cameraToFrag, worldNormal );
		#else
			vec3 reflectVec = refract( cameraToFrag, worldNormal, refractionRatio );
		#endif
	#else
		vec3 reflectVec = vReflect;
	#endif
	#ifdef ENVMAP_TYPE_CUBE
		vec4 envColor = textureCube( envMap, envMapRotation * reflectVec );
		#ifdef ENVMAP_BLENDING_MULTIPLY
			outgoingLight = mix( outgoingLight, outgoingLight * envColor.xyz, specularStrength * reflectivity );
		#elif defined( ENVMAP_BLENDING_MIX )
			outgoingLight = mix( outgoingLight, envColor.xyz, specularStrength * reflectivity );
		#elif defined( ENVMAP_BLENDING_ADD )
			outgoingLight += envColor.xyz * specularStrength * reflectivity;
		#endif
	#endif
#endif`,envmap_common_pars_fragment:`#ifdef USE_ENVMAP
	uniform float envMapIntensity;
	uniform mat3 envMapRotation;
	uniform samplerCube envMap;
	#ifdef ENVMAP_TYPE_PMREM
		float roughnessToMip( const in float roughness ) {
			float r = clamp( roughness, 0.0, 1.0 );
			return ENVMAP_MAX_LOD * r * ( 2.0 - r );
		}
	#endif
#endif`,envmap_pars_fragment:`#ifdef USE_ENVMAP
	uniform float reflectivity;
	#if defined( USE_BUMPMAP ) || defined( USE_NORMALMAP ) || defined( PHONG ) || defined( LAMBERT )
		#define ENV_WORLDPOS
	#endif
	#ifdef ENV_WORLDPOS
		varying vec3 vWorldPosition;
		uniform float refractionRatio;
	#else
		varying vec3 vReflect;
	#endif
#endif`,envmap_pars_vertex:`#ifdef USE_ENVMAP
	#if defined( USE_BUMPMAP ) || defined( USE_NORMALMAP ) || defined( PHONG ) || defined( LAMBERT )
		#define ENV_WORLDPOS
	#endif
	#ifdef ENV_WORLDPOS
		
		varying vec3 vWorldPosition;
	#else
		varying vec3 vReflect;
		uniform float refractionRatio;
	#endif
#endif`,envmap_physical_pars_fragment:`#ifdef USE_ANISOTROPY
	vec3 getAnisotropyBentNormal( const in vec3 viewDir, const in vec3 normal, const in float roughness, const in vec3 bitangent, const in float anisotropy ) {
		vec3 bentNormal = cross( bitangent, viewDir );
		bentNormal = normalize( cross( bentNormal, bitangent ) );
		return normalize( mix( bentNormal, normal, pow2( pow2( 1.0 - anisotropy * ( 1.0 - roughness ) ) ) ) );
	}
#endif
#ifdef USE_ENVMAP
	vec3 getIBLIrradiance( const in vec3 normal ) {
		#ifdef ENVMAP_TYPE_PMREM
			vec3 worldNormal = transformNormalByInverseViewMatrix( normal, viewMatrix );
			vec4 envMapColor = textureLod( envMap, envMapRotation * worldNormal, ENVMAP_MAX_LOD );
			return PI * envMapColor.rgb * envMapIntensity;
		#else
			return vec3( 0.0 );
		#endif
	}
	vec3 getIBLRadiance( const in vec3 viewDir, const in vec3 normal, const in float roughness ) {
		#ifdef ENVMAP_TYPE_PMREM
			vec3 reflectVec = reflect( - viewDir, normal );
			reflectVec = normalize( mix( reflectVec, normal, pow4( roughness ) ) );
			reflectVec = transformDirectionByInverseViewMatrix( reflectVec, viewMatrix );
			vec4 envMapColor = textureLod( envMap, envMapRotation * reflectVec, roughnessToMip( roughness ) );
			return envMapColor.rgb * envMapIntensity;
		#else
			return vec3( 0.0 );
		#endif
	}
	#ifdef USE_RETROREFLECTION
		vec3 getIBLRetroRadiance( const in vec3 viewDir, const in vec3 normal, const in float roughness ) {
			#ifdef ENVMAP_TYPE_PMREM
				vec3 retroVec = normalize( mix( viewDir, normal, pow4( roughness ) ) );
				retroVec = transformDirectionByInverseViewMatrix( retroVec, viewMatrix );
				vec4 envMapColor = textureLod( envMap, envMapRotation * retroVec, roughnessToMip( roughness ) );
				return envMapColor.rgb * envMapIntensity;
			#else
				return vec3( 0.0 );
			#endif
		}
	#endif
	#ifdef USE_ANISOTROPY
		vec3 getIBLAnisotropyRadiance( const in vec3 viewDir, const in vec3 normal, const in float roughness, const in vec3 bitangent, const in float anisotropy ) {
			#ifdef ENVMAP_TYPE_PMREM
				return getIBLRadiance( viewDir, getAnisotropyBentNormal( viewDir, normal, roughness, bitangent, anisotropy ), roughness );
			#else
				return vec3( 0.0 );
			#endif
		}
		#ifdef USE_RETROREFLECTION
			vec3 getIBLAnisotropyRetroRadiance( const in vec3 viewDir, const in vec3 normal, const in float roughness, const in vec3 bitangent, const in float anisotropy ) {
				#ifdef ENVMAP_TYPE_PMREM
					return getIBLRetroRadiance( viewDir, getAnisotropyBentNormal( viewDir, normal, roughness, bitangent, anisotropy ), roughness );
				#else
					return vec3( 0.0 );
				#endif
			}
		#endif
	#endif
#endif`,envmap_vertex:`#ifdef USE_ENVMAP
	#ifdef ENV_WORLDPOS
		vWorldPosition = worldPosition.xyz;
	#else
		vec3 cameraToVertex;
		if ( isOrthographic ) {
			cameraToVertex = normalize( vec3( - viewMatrix[ 0 ][ 2 ], - viewMatrix[ 1 ][ 2 ], - viewMatrix[ 2 ][ 2 ] ) );
		} else {
			cameraToVertex = normalize( worldPosition.xyz - cameraPosition );
		}
		vec3 worldNormal = transformNormalByInverseViewMatrix( transformedNormal, viewMatrix );
		#ifdef ENVMAP_MODE_REFLECTION
			vReflect = reflect( cameraToVertex, worldNormal );
		#else
			vReflect = refract( cameraToVertex, worldNormal, refractionRatio );
		#endif
	#endif
#endif`,fog_vertex:`#ifdef USE_FOG
	vFogDepth = - mvPosition.z;
#endif`,fog_pars_vertex:`#ifdef USE_FOG
	varying float vFogDepth;
#endif`,fog_fragment:`#ifdef USE_FOG
	#ifdef FOG_EXP2
		float fogFactor = 1.0 - exp( - fogDensity * fogDensity * vFogDepth * vFogDepth );
	#else
		float fogFactor = smoothstep( fogNear, fogFar, vFogDepth );
	#endif
	gl_FragColor.rgb = mix( gl_FragColor.rgb, fogColor, fogFactor );
#endif`,fog_pars_fragment:`#ifdef USE_FOG
	uniform vec3 fogColor;
	varying float vFogDepth;
	#ifdef FOG_EXP2
		uniform float fogDensity;
	#else
		uniform float fogNear;
		uniform float fogFar;
	#endif
#endif`,gradientmap_pars_fragment:`#ifdef USE_GRADIENTMAP
	uniform sampler2D gradientMap;
#endif
vec3 getGradientIrradiance( vec3 normal, vec3 lightDirection ) {
	float dotNL = dot( normal, lightDirection );
	vec2 coord = vec2( dotNL * 0.5 + 0.5, 0.0 );
	#ifdef USE_GRADIENTMAP
		return vec3( textureLod( gradientMap, coord, 0.0 ).r );
	#else
		vec2 fw = fwidth( coord ) * 0.5;
		return mix( vec3( 0.7 ), vec3( 1.0 ), smoothstep( 0.7 - fw.x, 0.7 + fw.x, coord.x ) );
	#endif
}`,lightmap_pars_fragment:`#ifdef USE_LIGHTMAP
	uniform sampler2D lightMap;
	uniform float lightMapIntensity;
#endif`,lights_lambert_fragment:`LambertMaterial material;
material.diffuseColor = diffuseColor.rgb;
material.specularStrength = specularStrength;`,lights_lambert_pars_fragment:`varying vec3 vViewPosition;
struct LambertMaterial {
	vec3 diffuseColor;
	float specularStrength;
};
void RE_Direct_Lambert( const in IncidentLight directLight, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in LambertMaterial material, inout ReflectedLight reflectedLight ) {
	float dotNL = saturate( dot( geometryNormal, directLight.direction ) );
	vec3 irradiance = dotNL * directLight.color;
	reflectedLight.directDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
}
void RE_IndirectDiffuse_Lambert( const in vec3 irradiance, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in LambertMaterial material, inout ReflectedLight reflectedLight ) {
	reflectedLight.indirectDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
}
#define RE_Direct				RE_Direct_Lambert
#define RE_IndirectDiffuse		RE_IndirectDiffuse_Lambert`,lights_pars_begin:`uniform bool receiveShadow;
uniform vec3 ambientLightColor;
vec3 getAmbientLightIrradiance( const in vec3 ambientLightColor ) {
	vec3 irradiance = ambientLightColor;
	return irradiance;
}
float getDistanceAttenuation( const in float lightDistance, const in float cutoffDistance, const in float decayExponent ) {
	float distanceFalloff = 1.0 / max( pow( lightDistance, decayExponent ), 0.01 );
	if ( cutoffDistance > 0.0 ) {
		distanceFalloff *= pow2( saturate( 1.0 - pow4( lightDistance / cutoffDistance ) ) );
	}
	return distanceFalloff;
}
float getSpotAttenuation( const in float coneCosine, const in float penumbraCosine, const in float angleCosine ) {
	return smoothstep( coneCosine, penumbraCosine, angleCosine );
}
#if NUM_SUN_LIGHTS > 0
	struct SunLight {
		vec3 direction;
		vec3 color;
	};
	uniform SunLight sunLights[ NUM_SUN_LIGHTS ];
	void getSunLightInfo( const in SunLight sunLight, out IncidentLight light ) {
		light.color = sunLight.color;
		light.direction = sunLight.direction;
		light.visible = true;
	}
#endif
#if NUM_DIR_LIGHTS > 0
	struct DirectionalLight {
		vec3 direction;
		vec3 color;
	};
	uniform DirectionalLight directionalLights[ NUM_DIR_LIGHTS ];
	void getDirectionalLightInfo( const in DirectionalLight directionalLight, out IncidentLight light ) {
		light.color = directionalLight.color;
		light.direction = directionalLight.direction;
		light.visible = true;
	}
#endif
#if NUM_POINT_LIGHTS > 0
	struct PointLight {
		vec3 position;
		vec3 color;
		float distance;
		float decay;
	};
	uniform PointLight pointLights[ NUM_POINT_LIGHTS ];
	void getPointLightInfo( const in PointLight pointLight, const in vec3 geometryPosition, out IncidentLight light ) {
		vec3 lVector = pointLight.position - geometryPosition;
		light.direction = normalize( lVector );
		float lightDistance = length( lVector );
		light.color = pointLight.color;
		light.color *= getDistanceAttenuation( lightDistance, pointLight.distance, pointLight.decay );
		light.visible = ( light.color != vec3( 0.0 ) );
	}
#endif
#if NUM_SPOT_LIGHTS > 0
	struct SpotLight {
		vec3 position;
		vec3 direction;
		vec3 color;
		float distance;
		float decay;
		float coneCos;
		float penumbraCos;
	};
	uniform SpotLight spotLights[ NUM_SPOT_LIGHTS ];
	void getSpotLightInfo( const in SpotLight spotLight, const in vec3 geometryPosition, out IncidentLight light ) {
		vec3 lVector = spotLight.position - geometryPosition;
		light.direction = normalize( lVector );
		float angleCos = dot( light.direction, spotLight.direction );
		float spotAttenuation = getSpotAttenuation( spotLight.coneCos, spotLight.penumbraCos, angleCos );
		if ( spotAttenuation > 0.0 ) {
			float lightDistance = length( lVector );
			light.color = spotLight.color * spotAttenuation;
			light.color *= getDistanceAttenuation( lightDistance, spotLight.distance, spotLight.decay );
			light.visible = ( light.color != vec3( 0.0 ) );
		} else {
			light.color = vec3( 0.0 );
			light.visible = false;
		}
	}
#endif
#if NUM_RECT_AREA_LIGHTS > 0
	struct RectAreaLight {
		vec3 color;
		vec3 position;
		vec3 halfWidth;
		vec3 halfHeight;
	};
	uniform sampler2D ltc_1;	uniform sampler2D ltc_2;
	uniform RectAreaLight rectAreaLights[ NUM_RECT_AREA_LIGHTS ];
#endif
#if NUM_HEMI_LIGHTS > 0
	struct HemisphereLight {
		vec3 direction;
		vec3 skyColor;
		vec3 groundColor;
	};
	uniform HemisphereLight hemisphereLights[ NUM_HEMI_LIGHTS ];
	vec3 getHemisphereLightIrradiance( const in HemisphereLight hemiLight, const in vec3 normal ) {
		float dotNL = dot( normal, hemiLight.direction );
		float hemiDiffuseWeight = 0.5 * dotNL + 0.5;
		vec3 irradiance = mix( hemiLight.groundColor, hemiLight.skyColor, hemiDiffuseWeight );
		return irradiance;
	}
	vec3 getHemisphereLightRadiance( const in HemisphereLight hemiLight, const in vec3 radianceVec, const in float roughness ) {
		float alpha = pow2( roughness );
		float t = 2.0 * alpha / ( 1.0 + alpha );
		float dotRL = dot( radianceVec, hemiLight.direction );
		float pixelHalfWidth = 0.5 * length( vec2( dFdx( dotRL ), dFdy( dotRL ) ) );
		float lobeWidth2 = pow2( t ) * ( 1.0 - pow2( dotRL ) );
		float upper = sqrt( pow2( dotRL + pixelHalfWidth ) + lobeWidth2 );
		float lower = sqrt( pow2( dotRL - pixelHalfWidth ) + lobeWidth2 );
		float hemiSpecularWeight = saturate( dotRL / max( upper + lower, 2e-4 ) + 0.5 );
		return mix( hemiLight.groundColor, hemiLight.skyColor, hemiSpecularWeight ) * RECIPROCAL_PI;
	}
#endif
vec3 getIndirectLightRadiance( const in vec3 lookupVec, const in vec3 lookupNormal, const in float roughness ) {
	vec3 radiance = getAmbientLightIrradiance( ambientLightColor ) * RECIPROCAL_PI;
	#if ( NUM_HEMI_LIGHTS > 0 )
		vec3 radianceVec = normalize( mix( lookupVec, lookupNormal, pow4( roughness ) ) );
		#pragma unroll_loop_start
		for ( int i = 0; i < NUM_HEMI_LIGHTS; i ++ ) {
			radiance += getHemisphereLightRadiance( hemisphereLights[ i ], radianceVec, roughness );
		}
		#pragma unroll_loop_end
	#endif
	return radiance;
}
#include <lightprobes_pars_fragment>`,lights_toon_fragment:`ToonMaterial material;
material.diffuseColor = diffuseColor.rgb;`,lights_toon_pars_fragment:`varying vec3 vViewPosition;
struct ToonMaterial {
	vec3 diffuseColor;
};
void RE_Direct_Toon( const in IncidentLight directLight, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in ToonMaterial material, inout ReflectedLight reflectedLight ) {
	vec3 irradiance = getGradientIrradiance( geometryNormal, directLight.direction ) * directLight.color;
	reflectedLight.directDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
}
void RE_IndirectDiffuse_Toon( const in vec3 irradiance, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in ToonMaterial material, inout ReflectedLight reflectedLight ) {
	reflectedLight.indirectDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
}
#define RE_Direct				RE_Direct_Toon
#define RE_IndirectDiffuse		RE_IndirectDiffuse_Toon`,lights_phong_fragment:`BlinnPhongMaterial material;
material.diffuseColor = diffuseColor.rgb;
material.specularColor = specular;
material.specularShininess = shininess;
material.specularStrength = specularStrength;`,lights_phong_pars_fragment:`varying vec3 vViewPosition;
struct BlinnPhongMaterial {
	vec3 diffuseColor;
	vec3 specularColor;
	float specularShininess;
	float specularStrength;
};
void RE_Direct_BlinnPhong( const in IncidentLight directLight, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in BlinnPhongMaterial material, inout ReflectedLight reflectedLight ) {
	float dotNL = saturate( dot( geometryNormal, directLight.direction ) );
	vec3 irradiance = dotNL * directLight.color;
	reflectedLight.directDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
	reflectedLight.directSpecular += irradiance * BRDF_BlinnPhong( directLight.direction, geometryViewDir, geometryNormal, material.specularColor, material.specularShininess ) * material.specularStrength;
}
void RE_IndirectDiffuse_BlinnPhong( const in vec3 irradiance, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in BlinnPhongMaterial material, inout ReflectedLight reflectedLight ) {
	reflectedLight.indirectDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
}
#define RE_Direct				RE_Direct_BlinnPhong
#define RE_IndirectDiffuse		RE_IndirectDiffuse_BlinnPhong`,lights_physical_fragment:`PhysicalMaterial material;
material.diffuseColor = diffuseColor.rgb;
material.diffuseContribution = diffuseColor.rgb * ( 1.0 - metalnessFactor );
material.metalness = metalnessFactor;
vec3 dxy = max( abs( dFdx( nonPerturbedNormal ) ), abs( dFdy( nonPerturbedNormal ) ) );
float geometryRoughness = max( max( dxy.x, dxy.y ), dxy.z );
material.roughness = max( roughnessFactor, 0.045 );
material.roughness += geometryRoughness;
material.roughness = min( material.roughness, 1.0 );
#ifdef USE_DIFFUSE_ROUGHNESS
	float diffuseRoughnessFactor = diffuseRoughness;
	#ifdef USE_DIFFUSE_ROUGHNESSMAP
		diffuseRoughnessFactor *= texture2D( diffuseRoughnessMap, vDiffuseRoughnessMapUv ).r;
	#endif
	material.diffuseRoughness = saturate( diffuseRoughnessFactor );
#endif
#ifdef IOR
	material.ior = ior;
	#ifdef USE_SPECULAR
		float specularIntensityFactor = specularIntensity;
		vec3 specularColorFactor = specularColor;
		#ifdef USE_SPECULAR_COLORMAP
			specularColorFactor *= texture2D( specularColorMap, vSpecularColorMapUv ).rgb;
		#endif
		#ifdef USE_SPECULAR_INTENSITYMAP
			specularIntensityFactor *= texture2D( specularIntensityMap, vSpecularIntensityMapUv ).a;
		#endif
		material.specularF90 = mix( specularIntensityFactor, 1.0, metalnessFactor );
	#else
		float specularIntensityFactor = 1.0;
		vec3 specularColorFactor = vec3( 1.0 );
		material.specularF90 = 1.0;
	#endif
	material.specularColor = min( pow2( ( material.ior - 1.0 ) / ( material.ior + 1.0 ) ) * specularColorFactor, vec3( 1.0 ) ) * specularIntensityFactor;
	material.specularColorBlended = mix( material.specularColor, diffuseColor.rgb, metalnessFactor );
#else
	material.specularColor = vec3( 0.04 );
	material.specularColorBlended = mix( material.specularColor, diffuseColor.rgb, metalnessFactor );
	material.specularF90 = 1.0;
#endif
#ifdef USE_CLEARCOAT
	material.clearcoat = clearcoat;
	material.clearcoatRoughness = clearcoatRoughness;
	material.clearcoatF0 = vec3( 0.04 );
	material.clearcoatF90 = 1.0;
	#ifdef USE_CLEARCOATMAP
		material.clearcoat *= texture2D( clearcoatMap, vClearcoatMapUv ).x;
	#endif
	#ifdef USE_CLEARCOAT_ROUGHNESSMAP
		material.clearcoatRoughness *= texture2D( clearcoatRoughnessMap, vClearcoatRoughnessMapUv ).y;
	#endif
	material.clearcoat = saturate( material.clearcoat );	material.clearcoatRoughness = max( material.clearcoatRoughness, 0.045 );
	material.clearcoatRoughness += geometryRoughness;
	material.clearcoatRoughness = min( material.clearcoatRoughness, 1.0 );
#endif
#ifdef USE_DISPERSION
	material.dispersion = dispersion;
#endif
#ifdef USE_RETROREFLECTION
	material.retroreflectivity = retroreflectivity;
#endif
#ifdef USE_IRIDESCENCE
	material.iridescence = iridescence;
	material.iridescenceIOR = iridescenceIOR;
	#ifdef USE_IRIDESCENCEMAP
		material.iridescence *= texture2D( iridescenceMap, vIridescenceMapUv ).r;
	#endif
	#ifdef USE_IRIDESCENCE_THICKNESSMAP
		material.iridescenceThickness = (iridescenceThicknessMaximum - iridescenceThicknessMinimum) * texture2D( iridescenceThicknessMap, vIridescenceThicknessMapUv ).g + iridescenceThicknessMinimum;
	#else
		material.iridescenceThickness = iridescenceThicknessMaximum;
	#endif
#endif
#ifdef USE_SHEEN
	material.sheenColor = sheenColor;
	#ifdef USE_SHEEN_COLORMAP
		material.sheenColor *= texture2D( sheenColorMap, vSheenColorMapUv ).rgb;
	#endif
	material.sheenRoughness = clamp( sheenRoughness, 0.0001, 1.0 );
	#ifdef USE_SHEEN_ROUGHNESSMAP
		material.sheenRoughness *= texture2D( sheenRoughnessMap, vSheenRoughnessMapUv ).a;
	#endif
#endif
#ifdef USE_ANISOTROPY
	#ifdef USE_ANISOTROPYMAP
		mat2 anisotropyMat = mat2( anisotropyVector.x, anisotropyVector.y, - anisotropyVector.y, anisotropyVector.x );
		vec3 anisotropyPolar = texture2D( anisotropyMap, vAnisotropyMapUv ).rgb;
		vec2 anisotropyV = anisotropyMat * normalize( 2.0 * anisotropyPolar.rg - vec2( 1.0 ) ) * anisotropyPolar.b;
	#else
		vec2 anisotropyV = anisotropyVector;
	#endif
	material.anisotropy = length( anisotropyV );
	if( material.anisotropy == 0.0 ) {
		anisotropyV = vec2( 1.0, 0.0 );
	} else {
		anisotropyV /= material.anisotropy;
		material.anisotropy = saturate( material.anisotropy );
	}
	material.alphaT = mix( pow2( material.roughness ), 1.0, pow2( material.anisotropy ) );
	material.anisotropyT = tbn[ 0 ] * anisotropyV.x + tbn[ 1 ] * anisotropyV.y;
	material.anisotropyB = tbn[ 1 ] * anisotropyV.x - tbn[ 0 ] * anisotropyV.y;
#endif`,lights_physical_pars_fragment:`uniform sampler2D dfgLUT;
struct PhysicalMaterial {
	vec3 diffuseColor;
	vec3 diffuseContribution;
	vec3 specularColor;
	vec3 specularColorBlended;
	float roughness;
	float metalness;
	float specularF90;
	float dispersion;
	vec2 dfg;
	vec3 multiScatteringCompensation;
	#ifdef USE_DIFFUSE_ROUGHNESS
		float diffuseRoughness;
	#endif
	#ifdef USE_RETROREFLECTION
		float retroreflectivity;
	#endif
	#ifdef USE_CLEARCOAT
		float clearcoat;
		float clearcoatRoughness;
		vec3 clearcoatF0;
		float clearcoatF90;
	#endif
	#ifdef USE_IRIDESCENCE
		float iridescence;
		float iridescenceIOR;
		float iridescenceThickness;
		vec3 iridescenceFresnel;
		vec3 iridescenceF0Dielectric;
		vec3 iridescenceF0Metallic;
	#endif
	#ifdef USE_SHEEN
		vec3 sheenColor;
		float sheenRoughness;
	#endif
	#ifdef IOR
		float ior;
	#endif
	#ifdef USE_TRANSMISSION
		float transmission;
		float transmissionAlpha;
		float thickness;
		float attenuationDistance;
		vec3 attenuationColor;
	#endif
	#ifdef USE_ANISOTROPY
		float anisotropy;
		float alphaT;
		vec3 anisotropyT;
		vec3 anisotropyB;
	#endif
};
vec3 clearcoatSpecularDirect = vec3( 0.0 );
vec3 clearcoatSpecularIndirect = vec3( 0.0 );
vec3 sheenSpecularDirect = vec3( 0.0 );
vec3 sheenSpecularIndirect = vec3(0.0 );
vec3 Schlick_to_F0( const in vec3 f, const in float f90, const in float dotVH ) {
    float x = clamp( 1.0 - dotVH, 0.0, 1.0 );
    float x2 = x * x;
    float x5 = clamp( x * x2 * x2, 0.0, 0.9999 );
    return ( f - vec3( f90 ) * x5 ) / ( 1.0 - x5 );
}
#ifdef USE_DIFFUSE_ROUGHNESS
	const float EON_EPSILON = 1e-7;
	float FON_DirectionalAlbedo( const in float mu, const in float roughness, const in float A ) {
		float muComp = 1.0 - mu;
		float gOverPi = muComp * ( 0.0571085289 + muComp * ( 0.491881867 + muComp * ( - 0.332181442 + muComp * 0.0714429953 ) ) );
		return A * ( 1.0 + roughness * gOverPi );
	}
	vec3 BRDF_EON( const in vec3 lightDir, const in vec3 viewDir, const in vec3 normal, const in vec3 diffuseColor, const in float roughness ) {
		vec3 rho = saturate( diffuseColor );
		if ( roughness <= EON_EPSILON ) return BRDF_Lambert( rho );
		float dotNL = saturate( dot( normal, lightDir ) );
		float dotNV = saturate( dot( normal, viewDir ) );
		float s = dot( lightDir, viewDir ) - dotNL * dotNV;
		float sOverT = ( s > 0.0 ) ? s / max( max( dotNL, dotNV ), EON_EPSILON ) : s;
		float A = 1.0 / ( 1.0 + ( 0.5 - 2.0 / ( 3.0 * PI ) ) * roughness );
		vec3 singleScatter = rho * RECIPROCAL_PI * A * ( 1.0 + roughness * sOverT );
		float averageAlbedo = A * ( 1.0 + ( 2.0 / 3.0 - 28.0 / ( 15.0 * PI ) ) * roughness );
		float albedoV = FON_DirectionalAlbedo( dotNV, roughness, A );
		float albedoL = FON_DirectionalAlbedo( dotNL, roughness, A );
		vec3 rhoMultiScatter = rho * rho * averageAlbedo / max( vec3( EON_EPSILON ), vec3( 1.0 ) - rho * ( 1.0 - averageAlbedo ) );
		vec3 multiScatter = rhoMultiScatter * RECIPROCAL_PI
			* max( EON_EPSILON, 1.0 - albedoV )
			* max( EON_EPSILON, 1.0 - albedoL )
			/ max( EON_EPSILON, 1.0 - averageAlbedo );
		return singleScatter + multiScatter;
	}
	vec3 EON_DirectionalAlbedo( const in vec3 diffuseColor, const in float roughness, const in float dotNV ) {
		vec3 rho = saturate( diffuseColor );
		if ( roughness <= EON_EPSILON ) return rho;
		float A = 1.0 / ( 1.0 + ( 0.5 - 2.0 / ( 3.0 * PI ) ) * roughness );
		float directionalAlbedo = FON_DirectionalAlbedo( dotNV, roughness, A );
		float averageAlbedo = A * ( 1.0 + ( 2.0 / 3.0 - 28.0 / ( 15.0 * PI ) ) * roughness );
		vec3 rhoMultiScatter = rho * rho * averageAlbedo / max( vec3( EON_EPSILON ), vec3( 1.0 ) - rho * ( 1.0 - averageAlbedo ) );
		return rho * directionalAlbedo + rhoMultiScatter * ( 1.0 - directionalAlbedo );
	}
#endif
float V_GGX_SmithCorrelated( const in float alpha, const in float dotNL, const in float dotNV ) {
	float a2 = pow2( alpha );
	float gv = dotNL * sqrt( a2 + ( 1.0 - a2 ) * pow2( dotNV ) );
	float gl = dotNV * sqrt( a2 + ( 1.0 - a2 ) * pow2( dotNL ) );
	return 0.5 / max( gv + gl, EPSILON );
}
float D_GGX( const in float alpha, const in float dotNH ) {
	float a2 = pow2( alpha );
	float denom = pow2( dotNH ) * ( a2 - 1.0 ) + 1.0;
	return RECIPROCAL_PI * a2 / pow2( denom );
}
#ifdef USE_ANISOTROPY
	float V_GGX_SmithCorrelated_Anisotropic( const in float alphaT, const in float alphaB, const in float dotTV, const in float dotBV, const in float dotTL, const in float dotBL, const in float dotNV, const in float dotNL ) {
		float gv = dotNL * length( vec3( alphaT * dotTV, alphaB * dotBV, dotNV ) );
		float gl = dotNV * length( vec3( alphaT * dotTL, alphaB * dotBL, dotNL ) );
		return 0.5 / max( gv + gl, EPSILON );
	}
	float D_GGX_Anisotropic( const in float alphaT, const in float alphaB, const in float dotNH, const in float dotTH, const in float dotBH ) {
		float a2 = alphaT * alphaB;
		highp vec3 v = vec3( alphaB * dotTH, alphaT * dotBH, a2 * dotNH );
		highp float v2 = dot( v, v );
		float w2 = a2 / v2;
		return RECIPROCAL_PI * a2 * pow2 ( w2 );
	}
#endif
#ifdef USE_CLEARCOAT
	vec3 BRDF_GGX_Clearcoat( const in vec3 lightDir, const in vec3 viewDir, const in vec3 normal, const in PhysicalMaterial material) {
		vec3 f0 = material.clearcoatF0;
		float f90 = material.clearcoatF90;
		float roughness = max( material.clearcoatRoughness, 0.045 );
		float alpha = pow2( roughness );
		vec3 halfDir = normalize( lightDir + viewDir );
		float dotNL = saturate( dot( normal, lightDir ) );
		float dotNV = saturate( dot( normal, viewDir ) );
		float dotNH = saturate( dot( normal, halfDir ) );
		float dotVH = saturate( dot( viewDir, halfDir ) );
		vec3 F = F_Schlick( f0, f90, dotVH );
		float V = V_GGX_SmithCorrelated( alpha, dotNL, dotNV );
		float D = D_GGX( alpha, dotNH );
		return F * ( V * D );
	}
#endif
vec3 BRDF_GGX( const in vec3 lightDir, const in vec3 viewDir, const in vec3 normal, const in PhysicalMaterial material ) {
	vec3 f0 = material.specularColorBlended;
	float f90 = material.specularF90;
	float roughness = max( material.roughness, 0.045 );
	float alpha = pow2( roughness );
	vec3 halfDir = normalize( lightDir + viewDir );
	float dotNL = saturate( dot( normal, lightDir ) );
	float dotNV = saturate( dot( normal, viewDir ) );
	float dotNH = saturate( dot( normal, halfDir ) );
	float dotVH = saturate( dot( viewDir, halfDir ) );
	vec3 F = F_Schlick( f0, f90, dotVH );
	#ifdef USE_IRIDESCENCE
		F = mix( F, material.iridescenceFresnel, material.iridescence );
	#endif
	#ifdef USE_ANISOTROPY
		float dotTL = dot( material.anisotropyT, lightDir );
		float dotTV = dot( material.anisotropyT, viewDir );
		float dotTH = dot( material.anisotropyT, halfDir );
		float dotBL = dot( material.anisotropyB, lightDir );
		float dotBV = dot( material.anisotropyB, viewDir );
		float dotBH = dot( material.anisotropyB, halfDir );
		float alphaT = max( material.alphaT, alpha );
		float V = V_GGX_SmithCorrelated_Anisotropic( alphaT, alpha, dotTV, dotBV, dotTL, dotBL, dotNV, dotNL );
		float D = D_GGX_Anisotropic( alphaT, alpha, dotNH, dotTH, dotBH );
	#else
		float V = V_GGX_SmithCorrelated( alpha, dotNL, dotNV );
		float D = D_GGX( alpha, dotNH );
	#endif
	return F * ( V * D );
}
vec2 LTC_Uv( const in vec3 N, const in vec3 V, const in float roughness ) {
	const float LUT_SIZE = 64.0;
	const float LUT_SCALE = ( LUT_SIZE - 1.0 ) / LUT_SIZE;
	const float LUT_BIAS = 0.5 / LUT_SIZE;
	float dotNV = saturate( dot( N, V ) );
	vec2 uv = vec2( roughness, sqrt( 1.0 - dotNV ) );
	uv = uv * LUT_SCALE + LUT_BIAS;
	return uv;
}
float LTC_ClippedSphereFormFactor( const in vec3 f ) {
	float l = length( f );
	return max( ( l * l + f.z ) / ( l + 1.0 ), 0.0 );
}
vec3 LTC_EdgeVectorFormFactor( const in vec3 v1, const in vec3 v2 ) {
	float x = dot( v1, v2 );
	float y = abs( x );
	float a = 0.8543985 + ( 0.4965155 + 0.0145206 * y ) * y;
	float b = 3.4175940 + ( 4.1616724 + y ) * y;
	float v = a / b;
	float theta_sintheta = ( x > 0.0 ) ? v : 0.5 * inversesqrt( max( 1.0 - x * x, 1e-7 ) ) - v;
	return cross( v1, v2 ) * theta_sintheta;
}
vec3 LTC_Evaluate( const in vec3 N, const in vec3 V, const in vec3 P, const in mat3 mInv, const in vec3 rectCoords[ 4 ] ) {
	vec3 v1 = rectCoords[ 1 ] - rectCoords[ 0 ];
	vec3 v2 = rectCoords[ 3 ] - rectCoords[ 0 ];
	vec3 lightNormal = cross( v1, v2 );
	if( dot( lightNormal, P - rectCoords[ 0 ] ) < 0.0 ) return vec3( 0.0 );
	vec3 T1, T2;
	T1 = normalize( V - N * dot( V, N ) );
	T2 = - cross( N, T1 );
	mat3 mat = mInv * transpose( mat3( T1, T2, N ) );
	vec3 coords[ 4 ];
	coords[ 0 ] = mat * ( rectCoords[ 0 ] - P );
	coords[ 1 ] = mat * ( rectCoords[ 1 ] - P );
	coords[ 2 ] = mat * ( rectCoords[ 2 ] - P );
	coords[ 3 ] = mat * ( rectCoords[ 3 ] - P );
	coords[ 0 ] = normalize( coords[ 0 ] );
	coords[ 1 ] = normalize( coords[ 1 ] );
	coords[ 2 ] = normalize( coords[ 2 ] );
	coords[ 3 ] = normalize( coords[ 3 ] );
	vec3 vectorFormFactor = vec3( 0.0 );
	vectorFormFactor += LTC_EdgeVectorFormFactor( coords[ 0 ], coords[ 1 ] );
	vectorFormFactor += LTC_EdgeVectorFormFactor( coords[ 1 ], coords[ 2 ] );
	vectorFormFactor += LTC_EdgeVectorFormFactor( coords[ 2 ], coords[ 3 ] );
	vectorFormFactor += LTC_EdgeVectorFormFactor( coords[ 3 ], coords[ 0 ] );
	float result = LTC_ClippedSphereFormFactor( vectorFormFactor );
	return vec3( result );
}
#if defined( USE_SHEEN )
float D_Charlie( float roughness, float dotNH ) {
	float alpha = pow2( roughness );
	float invAlpha = 1.0 / alpha;
	float cos2h = dotNH * dotNH;
	float sin2h = max( 1.0 - cos2h, 0.0078125 );
	return ( 2.0 + invAlpha ) * pow( sin2h, invAlpha * 0.5 ) / ( 2.0 * PI );
}
float V_Neubelt( float dotNV, float dotNL ) {
	return saturate( 1.0 / ( 4.0 * ( dotNL + dotNV - dotNL * dotNV ) ) );
}
vec3 BRDF_Sheen( const in vec3 lightDir, const in vec3 viewDir, const in vec3 normal, vec3 sheenColor, const in float sheenRoughness ) {
	vec3 halfDir = normalize( lightDir + viewDir );
	float dotNL = saturate( dot( normal, lightDir ) );
	float dotNV = saturate( dot( normal, viewDir ) );
	float dotNH = saturate( dot( normal, halfDir ) );
	float D = D_Charlie( sheenRoughness, dotNH );
	float V = V_Neubelt( dotNV, dotNL );
	return sheenColor * ( D * V );
}
#endif
float IBLSheenBRDF( const in vec3 normal, const in vec3 viewDir, const in float roughness ) {
	float dotNV = saturate( dot( normal, viewDir ) );
	float r2 = roughness * roughness;
	float rInv = 1.0 / ( roughness + 0.1 );
	float a = -1.9362 + 1.0678 * roughness + 0.4573 * r2 - 0.8469 * rInv;
	float b = -0.6014 + 0.5538 * roughness - 0.4670 * r2 - 0.1255 * rInv;
	float DG = exp( a * dotNV + b );
	return saturate( DG );
}
vec3 EnvironmentBRDF( const in vec3 normal, const in vec3 viewDir, const in vec3 specularColor, const in float specularF90, const in float roughness ) {
	float dotNV = saturate( dot( normal, viewDir ) );
	vec2 fab = textureLod( dfgLUT, vec2( roughness, dotNV ), 0.0 ).rg;
	return specularColor * fab.x + specularF90 * fab.y;
}
#ifdef USE_IRIDESCENCE
void computeMultiscatteringIridescence( const in vec2 fab, const in vec3 specularColor, const in float specularF90, const in float iridescence, const in vec3 iridescenceF0, inout vec3 singleScatter, inout vec3 multiScatter ) {
#else
void computeMultiscattering( const in vec2 fab, const in vec3 specularColor, const in float specularF90, inout vec3 singleScatter, inout vec3 multiScatter ) {
#endif
	#ifdef USE_IRIDESCENCE
		vec3 Fr = mix( specularColor, iridescenceF0, iridescence );
	#else
		vec3 Fr = specularColor;
	#endif
	vec3 FssEss = Fr * fab.x + specularF90 * fab.y;
	float Ess = fab.x + fab.y;
	float Ems = 1.0 - Ess;
	vec3 Favg = Fr + ( 1.0 - Fr ) * 0.047619;	vec3 Fms = FssEss * Favg / ( 1.0 - Ems * Favg );
	singleScatter += FssEss;
	multiScatter += Fms * Ems;
}
#if NUM_RECT_AREA_LIGHTS > 0
	void RE_Direct_RectArea_Physical( const in RectAreaLight rectAreaLight, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in PhysicalMaterial material, inout ReflectedLight reflectedLight ) {
		vec3 normal = geometryNormal;
		vec3 viewDir = geometryViewDir;
		vec3 position = geometryPosition;
		vec3 lightPos = rectAreaLight.position;
		vec3 halfWidth = rectAreaLight.halfWidth;
		vec3 halfHeight = rectAreaLight.halfHeight;
		vec3 lightColor = rectAreaLight.color;
		float roughness = material.roughness;
		vec3 rectCoords[ 4 ];
		rectCoords[ 0 ] = lightPos + halfWidth - halfHeight;		rectCoords[ 1 ] = lightPos - halfWidth - halfHeight;
		rectCoords[ 2 ] = lightPos - halfWidth + halfHeight;
		rectCoords[ 3 ] = lightPos + halfWidth + halfHeight;
		vec2 uv = LTC_Uv( normal, viewDir, roughness );
		vec4 t1 = textureLod( ltc_1, uv, 0.0 );
		vec4 t2 = textureLod( ltc_2, uv, 0.0 );
		mat3 mInv = mat3(
			vec3( t1.x, 0, t1.y ),
			vec3(    0, 1,    0 ),
			vec3( t1.z, 0, t1.w )
		);
		vec3 fresnel = ( material.specularColorBlended * t2.x + ( material.specularF90 - material.specularColorBlended ) * t2.y );
		reflectedLight.directSpecular += lightColor * fresnel * LTC_Evaluate( normal, viewDir, position, mInv, rectCoords );
		reflectedLight.directDiffuse += lightColor * material.diffuseContribution * LTC_Evaluate( normal, viewDir, position, mat3( 1.0 ), rectCoords );
		#ifdef USE_CLEARCOAT
			vec3 Ncc = geometryClearcoatNormal;
			vec2 uvClearcoat = LTC_Uv( Ncc, viewDir, material.clearcoatRoughness );
			vec4 t1Clearcoat = textureLod( ltc_1, uvClearcoat, 0.0 );
			vec4 t2Clearcoat = textureLod( ltc_2, uvClearcoat, 0.0 );
			mat3 mInvClearcoat = mat3(
				vec3( t1Clearcoat.x, 0, t1Clearcoat.y ),
				vec3(             0, 1,             0 ),
				vec3( t1Clearcoat.z, 0, t1Clearcoat.w )
			);
			vec3 fresnelClearcoat = material.clearcoatF0 * t2Clearcoat.x + ( material.clearcoatF90 - material.clearcoatF0 ) * t2Clearcoat.y;
			clearcoatSpecularDirect += lightColor * fresnelClearcoat * LTC_Evaluate( Ncc, viewDir, position, mInvClearcoat, rectCoords );
		#endif
	}
#endif
void RE_Direct_Physical( const in IncidentLight directLight, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in PhysicalMaterial material, inout ReflectedLight reflectedLight ) {
	float dotNL = saturate( dot( geometryNormal, directLight.direction ) );
	vec3 irradiance = dotNL * directLight.color;
	#ifdef USE_CLEARCOAT
		float dotNLcc = saturate( dot( geometryClearcoatNormal, directLight.direction ) );
		vec3 ccIrradiance = dotNLcc * directLight.color;
		clearcoatSpecularDirect += ccIrradiance * BRDF_GGX_Clearcoat( directLight.direction, geometryViewDir, geometryClearcoatNormal, material );
	#endif
	#ifdef USE_SHEEN
 
 		sheenSpecularDirect += irradiance * BRDF_Sheen( directLight.direction, geometryViewDir, geometryNormal, material.sheenColor, material.sheenRoughness );
 
 		float sheenAlbedoV = IBLSheenBRDF( geometryNormal, geometryViewDir, material.sheenRoughness );
 		float sheenAlbedoL = IBLSheenBRDF( geometryNormal, directLight.direction, material.sheenRoughness );
 
 		float sheenEnergyComp = 1.0 - max3( material.sheenColor ) * max( sheenAlbedoV, sheenAlbedoL );
 
 		irradiance *= sheenEnergyComp;
 
 	#endif
	vec3 specularBRDF = BRDF_GGX( directLight.direction, geometryViewDir, geometryNormal, material );
	#ifdef USE_RETROREFLECTION
		vec3 retroViewDir = reflect( - geometryViewDir, geometryNormal );
		vec3 retroSpecularBRDF = BRDF_GGX( directLight.direction, retroViewDir, geometryNormal, material );
		specularBRDF = mix( specularBRDF, retroSpecularBRDF, saturate( material.retroreflectivity ) );
	#endif
	reflectedLight.directSpecular += irradiance * specularBRDF * material.multiScatteringCompensation;
	vec3 halfDir = normalize( directLight.direction + geometryViewDir );
	float dotVH = saturate( dot( geometryViewDir, halfDir ) );
	vec3 F = F_Schlick( material.specularColor, material.specularF90, dotVH );
	#ifdef USE_RETROREFLECTION
		vec3 retroHalfDir = normalize( directLight.direction + retroViewDir );
		float dotRetroVH = saturate( dot( retroViewDir, retroHalfDir ) );
		vec3 retroF = F_Schlick( material.specularColor, material.specularF90, dotRetroVH );
		F = mix( F, retroF, saturate( material.retroreflectivity ) );
	#endif
	#ifdef USE_DIFFUSE_ROUGHNESS
		vec3 diffuseBRDF = BRDF_EON( directLight.direction, geometryViewDir, geometryNormal, material.diffuseColor, material.diffuseRoughness ) * ( 1.0 - material.metalness );
	#else
		vec3 diffuseBRDF = BRDF_Lambert( material.diffuseContribution );
	#endif
	reflectedLight.directDiffuse += irradiance * diffuseBRDF * ( 1.0 - F );
}
void RE_IndirectDiffuse_Physical( const in vec3 irradiance, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in PhysicalMaterial material, inout ReflectedLight reflectedLight ) {
	vec3 singleScattering = vec3( 0.0 );
	vec3 multiScattering = vec3( 0.0 );
	#ifdef USE_IRIDESCENCE
		computeMultiscatteringIridescence( material.dfg, material.specularColor, material.specularF90, material.iridescence, material.iridescenceF0Dielectric, singleScattering, multiScattering );
	#else
		computeMultiscattering( material.dfg, material.specularColor, material.specularF90, singleScattering, multiScattering );
	#endif
	#ifdef USE_DIFFUSE_ROUGHNESS
		float dotNV = saturate( dot( geometryNormal, geometryViewDir ) );
		vec3 diffuseAlbedo = EON_DirectionalAlbedo( material.diffuseColor, material.diffuseRoughness, dotNV ) * ( 1.0 - material.metalness );
		vec3 diffuse = irradiance * RECIPROCAL_PI * diffuseAlbedo * ( 1.0 - singleScattering - multiScattering );
	#else
		vec3 diffuse = irradiance * BRDF_Lambert( material.diffuseContribution ) * ( 1.0 - singleScattering - multiScattering );
	#endif
	#ifdef USE_SHEEN
		float sheenAlbedo = IBLSheenBRDF( geometryNormal, geometryViewDir, material.sheenRoughness );
		sheenSpecularIndirect += irradiance * material.sheenColor * sheenAlbedo * RECIPROCAL_PI;
		float sheenEnergyComp = 1.0 - max3( material.sheenColor ) * sheenAlbedo;
		diffuse *= sheenEnergyComp;
	#endif
	reflectedLight.indirectDiffuse += diffuse;
}
void RE_IndirectSpecular_Physical( const in vec3 radiance, const in vec3 clearcoatRadiance, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in PhysicalMaterial material, inout ReflectedLight reflectedLight) {
	#ifdef USE_CLEARCOAT
		clearcoatSpecularIndirect += clearcoatRadiance * EnvironmentBRDF( geometryClearcoatNormal, geometryViewDir, material.clearcoatF0, material.clearcoatF90, material.clearcoatRoughness );
	#endif
	vec3 singleScatteringDielectric = vec3( 0.0 );
	vec3 multiScatteringDielectric = vec3( 0.0 );
	vec3 singleScatteringMetallic = vec3( 0.0 );
	vec3 multiScatteringMetallic = vec3( 0.0 );
	#ifdef USE_IRIDESCENCE
		computeMultiscatteringIridescence( material.dfg, material.specularColor, material.specularF90, material.iridescence, material.iridescenceF0Dielectric, singleScatteringDielectric, multiScatteringDielectric );
		computeMultiscatteringIridescence( material.dfg, material.diffuseColor, material.specularF90, material.iridescence, material.iridescenceF0Metallic, singleScatteringMetallic, multiScatteringMetallic );
	#else
		computeMultiscattering( material.dfg, material.specularColor, material.specularF90, singleScatteringDielectric, multiScatteringDielectric );
		computeMultiscattering( material.dfg, material.diffuseColor, material.specularF90, singleScatteringMetallic, multiScatteringMetallic );
	#endif
	vec3 singleScattering = mix( singleScatteringDielectric, singleScatteringMetallic, material.metalness );
	vec3 multiScattering = mix( multiScatteringDielectric, multiScatteringMetallic, material.metalness );
	vec3 indirectSpecular = radiance * ( singleScattering + multiScattering );
	#ifdef USE_SHEEN
		float sheenAlbedo = IBLSheenBRDF( geometryNormal, geometryViewDir, material.sheenRoughness );
		float sheenEnergyComp = 1.0 - max3( material.sheenColor ) * sheenAlbedo;
		indirectSpecular *= sheenEnergyComp;
	#endif
	reflectedLight.indirectSpecular += indirectSpecular;
}
#define RE_Direct				RE_Direct_Physical
#define RE_Direct_RectArea		RE_Direct_RectArea_Physical
#define RE_IndirectDiffuse		RE_IndirectDiffuse_Physical
#define RE_IndirectSpecular		RE_IndirectSpecular_Physical
float computeSpecularOcclusion( const in float dotNV, const in float ambientOcclusion, const in float roughness ) {
	return saturate( pow( dotNV + ambientOcclusion, exp2( - 16.0 * roughness - 1.0 ) ) - 1.0 + ambientOcclusion );
}
vec3 computeMultiBounceOcclusion( const in float visibility, const in vec3 albedo ) {
	vec3 a = 2.0404 * albedo - 0.3324;
	vec3 b = - 4.7951 * albedo + 0.6417;
	vec3 c = 2.7552 * albedo + 0.6903;
	return max( vec3( visibility ), ( ( visibility * a + b ) * visibility + c ) * visibility );
}`,lights_fragment_begin:`
vec3 geometryPosition = - vViewPosition;
vec3 geometryNormal = normal;
vec3 geometryViewDir = ( isOrthographic ) ? vec3( 0, 0, 1 ) : normalize( vViewPosition );
vec3 geometryClearcoatNormal = vec3( 0.0 );
#ifdef USE_CLEARCOAT
	geometryClearcoatNormal = clearcoatNormal;
#endif
#ifdef USE_IRIDESCENCE
	float dotNVi = saturate( dot( normal, geometryViewDir ) );
	if ( material.iridescenceThickness == 0.0 ) {
		material.iridescence = 0.0;
	} else {
		material.iridescence = saturate( material.iridescence );
	}
	if ( material.iridescence > 0.0 ) {
		vec3 iridescenceFresnelDielectric = evalIridescence( 1.0, material.iridescenceIOR, dotNVi, material.iridescenceThickness, material.specularColor );
		vec3 iridescenceFresnelMetallic = evalIridescence( 1.0, material.iridescenceIOR, dotNVi, material.iridescenceThickness, material.diffuseColor );
		material.iridescenceFresnel = mix( iridescenceFresnelDielectric, iridescenceFresnelMetallic, material.metalness );
		material.iridescenceF0Dielectric = Schlick_to_F0( iridescenceFresnelDielectric, 1.0, dotNVi );
		material.iridescenceF0Metallic = Schlick_to_F0( iridescenceFresnelMetallic, 1.0, dotNVi );
	}
#endif
#ifdef STANDARD
	float dotNVms = saturate( dot( geometryNormal, geometryViewDir ) );
	material.dfg = textureLod( dfgLUT, vec2( material.roughness, dotNVms ), 0.0 ).rg;
	#if ( NUM_SUN_LIGHTS > 0 || NUM_DIR_LIGHTS > 0 || NUM_POINT_LIGHTS > 0 || NUM_SPOT_LIGHTS > 0 )
		float EssMs = material.dfg.x + material.dfg.y;
		material.multiScatteringCompensation = 1.0 + material.specularColorBlended * ( 1.0 / EssMs - 1.0 );
	#endif
#endif
IncidentLight directLight;
#if ( NUM_POINT_LIGHTS > 0 ) && defined( RE_Direct )
	PointLight pointLight;
	#if defined( USE_SHADOWMAP ) && NUM_POINT_LIGHT_SHADOWS > 0
	PointLightShadow pointLightShadow;
	#endif
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_POINT_LIGHTS; i ++ ) {
		pointLight = pointLights[ i ];
		getPointLightInfo( pointLight, geometryPosition, directLight );
		#if defined( USE_SHADOWMAP ) && ( UNROLLED_LOOP_INDEX < NUM_POINT_LIGHT_SHADOWS ) && ( defined( SHADOWMAP_TYPE_PCF ) || defined( SHADOWMAP_TYPE_BASIC ) )
		pointLightShadow = pointLightShadows[ i ];
		directLight.color *= ( directLight.visible && receiveShadow ) ? getPointShadow( pointShadowMap[ i ], pointLightShadow.shadowMapSize, pointLightShadow.shadowIntensity, pointLightShadow.shadowBias, pointLightShadow.shadowRadius, vPointShadowCoord[ i ], pointLightShadow.shadowCameraNear, pointLightShadow.shadowCameraFar ) : 1.0;
		#endif
		RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
	}
	#pragma unroll_loop_end
#endif
#if ( NUM_SPOT_LIGHTS > 0 ) && defined( RE_Direct )
	SpotLight spotLight;
	vec4 spotColor;
	vec3 spotLightCoord;
	bool inSpotLightMap;
	#if defined( USE_SHADOWMAP ) && NUM_SPOT_LIGHT_SHADOWS > 0
	SpotLightShadow spotLightShadow;
	#endif
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_SPOT_LIGHTS; i ++ ) {
		spotLight = spotLights[ i ];
		getSpotLightInfo( spotLight, geometryPosition, directLight );
		#if ( UNROLLED_LOOP_INDEX < NUM_SPOT_LIGHT_SHADOWS_WITH_MAPS )
		#define SPOT_LIGHT_MAP_INDEX UNROLLED_LOOP_INDEX
		#elif ( UNROLLED_LOOP_INDEX < NUM_SPOT_LIGHT_SHADOWS )
		#define SPOT_LIGHT_MAP_INDEX NUM_SPOT_LIGHT_MAPS
		#else
		#define SPOT_LIGHT_MAP_INDEX ( UNROLLED_LOOP_INDEX - NUM_SPOT_LIGHT_SHADOWS + NUM_SPOT_LIGHT_SHADOWS_WITH_MAPS )
		#endif
		#if ( SPOT_LIGHT_MAP_INDEX < NUM_SPOT_LIGHT_MAPS )
			spotLightCoord = vSpotLightCoord[ i ].xyz / vSpotLightCoord[ i ].w;
			inSpotLightMap = all( lessThan( abs( spotLightCoord * 2. - 1. ), vec3( 1.0 ) ) );
			spotColor = texture2D( spotLightMap[ SPOT_LIGHT_MAP_INDEX ], spotLightCoord.xy );
			directLight.color = inSpotLightMap ? directLight.color * spotColor.rgb : directLight.color;
		#endif
		#undef SPOT_LIGHT_MAP_INDEX
		#if defined( USE_SHADOWMAP ) && ( UNROLLED_LOOP_INDEX < NUM_SPOT_LIGHT_SHADOWS )
		spotLightShadow = spotLightShadows[ i ];
		directLight.color *= ( directLight.visible && receiveShadow ) ? getShadow( spotShadowMap[ i ], spotLightShadow.shadowMapSize, spotLightShadow.shadowIntensity, spotLightShadow.shadowBias, spotLightShadow.shadowRadius, vSpotLightCoord[ i ] ) : 1.0;
		#endif
		RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
	}
	#pragma unroll_loop_end
#endif
#if ( NUM_SUN_LIGHTS > 0 ) && defined( RE_Direct )
	SunLight sunLight;
	#if defined( USE_SHADOWMAP ) && NUM_SUN_LIGHT_SHADOWS > 0
	SunLightShadow sunLightShadow;
	#endif
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_SUN_LIGHTS; i ++ ) {
		sunLight = sunLights[ i ];
		getSunLightInfo( sunLight, directLight );
		#if defined( USE_SHADOWMAP ) && ( UNROLLED_LOOP_INDEX < NUM_SUN_LIGHT_SHADOWS )
		sunLightShadow = sunLightShadows[ i ];
		directLight.color *= ( directLight.visible && receiveShadow ) ? getSunShadow( sunShadowMap[ i ], sunLightShadow, UNROLLED_LOOP_INDEX ) : 1.0;
		#endif
		RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
	}
	#pragma unroll_loop_end
#endif
#if ( NUM_DIR_LIGHTS > 0 ) && defined( RE_Direct )
	DirectionalLight directionalLight;
	#if defined( USE_SHADOWMAP ) && NUM_DIR_LIGHT_SHADOWS > 0
	DirectionalLightShadow directionalLightShadow;
	#endif
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_DIR_LIGHTS; i ++ ) {
		directionalLight = directionalLights[ i ];
		getDirectionalLightInfo( directionalLight, directLight );
		#if defined( USE_SHADOWMAP ) && ( UNROLLED_LOOP_INDEX < NUM_DIR_LIGHT_SHADOWS )
		directionalLightShadow = directionalLightShadows[ i ];
		directLight.color *= ( directLight.visible && receiveShadow ) ? getShadow( directionalShadowMap[ i ], directionalLightShadow.shadowMapSize, directionalLightShadow.shadowIntensity, directionalLightShadow.shadowBias, directionalLightShadow.shadowRadius, vDirectionalShadowCoord[ i ] ) : 1.0;
		#endif
		RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
	}
	#pragma unroll_loop_end
#endif
#if ( NUM_RECT_AREA_LIGHTS > 0 ) && defined( RE_Direct_RectArea )
	RectAreaLight rectAreaLight;
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_RECT_AREA_LIGHTS; i ++ ) {
		rectAreaLight = rectAreaLights[ i ];
		RE_Direct_RectArea( rectAreaLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
	}
	#pragma unroll_loop_end
#endif
#if defined( RE_IndirectDiffuse )
	vec3 irradiance = getAmbientLightIrradiance( ambientLightColor );
	#if ( NUM_HEMI_LIGHTS > 0 )
		#pragma unroll_loop_start
		for ( int i = 0; i < NUM_HEMI_LIGHTS; i ++ ) {
			irradiance += getHemisphereLightIrradiance( hemisphereLights[ i ], geometryNormal );
		}
		#pragma unroll_loop_end
	#endif
	#if NUM_LIGHT_PROBE_GRIDS > 0
		vec3 probeWorldPos = ( ( vec4( geometryPosition, 1.0 ) - viewMatrix[ 3 ] ) * viewMatrix ).xyz;
		vec3 probeWorldNormal = transformNormalByInverseViewMatrix( geometryNormal, viewMatrix );
		int probeGrid = - 1;
		#pragma unroll_loop_start
		for ( int i = 0; i < NUM_LIGHT_PROBE_GRIDS; i ++ ) {
			if ( isInsideLightProbeGrid( probeWorldPos, probeWorldNormal, probesMin[ i ], probesMax[ i ], probesResolution[ i ] ) ) probeGrid = UNROLLED_LOOP_INDEX;
		}
		#pragma unroll_loop_end
		#pragma unroll_loop_start
		for ( int i = 0; i < NUM_LIGHT_PROBE_GRIDS; i ++ ) {
			if ( probeGrid == UNROLLED_LOOP_INDEX ) irradiance += getLightProbeGridIrradiance( probesSH[ i ], probesMin[ i ], probesMax[ i ], probesResolution[ i ], probeWorldPos, probeWorldNormal ) * probesIntensity[ i ];
		}
		#pragma unroll_loop_end
	#endif
#endif
#if defined( RE_IndirectSpecular )
	#ifdef USE_ANISOTROPY
		vec3 radianceNormal = getAnisotropyBentNormal( geometryViewDir, geometryNormal, material.roughness, material.anisotropyB, material.anisotropy );
	#else
		vec3 radianceNormal = geometryNormal;
	#endif
	vec3 radiance = getIndirectLightRadiance( reflect( - geometryViewDir, radianceNormal ), radianceNormal, material.roughness );
	#ifdef USE_RETROREFLECTION
		radiance = mix( radiance, getIndirectLightRadiance( geometryViewDir, radianceNormal, material.roughness ), saturate( material.retroreflectivity ) );
	#endif
	vec3 clearcoatRadiance = vec3( 0.0 );
	#ifdef USE_CLEARCOAT
		clearcoatRadiance += getIndirectLightRadiance( reflect( - geometryViewDir, geometryClearcoatNormal ), geometryClearcoatNormal, material.clearcoatRoughness );
	#endif
#endif`,lights_fragment_maps:`#if defined( RE_IndirectDiffuse )
	#ifdef USE_LIGHTMAP
		vec4 lightMapTexel = texture2D( lightMap, vLightMapUv );
		vec3 lightMapIrradiance = lightMapTexel.rgb * lightMapIntensity;
		irradiance += lightMapIrradiance;
	#endif
	#if defined( USE_ENVMAP ) && defined( ENVMAP_TYPE_PMREM )
		#if defined( STANDARD ) || defined( LAMBERT ) || defined( PHONG )
			irradiance += getIBLIrradiance( geometryNormal );
		#endif
	#endif
#endif
#if defined( USE_ENVMAP ) && defined( RE_IndirectSpecular )
	#ifdef USE_ANISOTROPY
		vec3 iblRadiance = getIBLAnisotropyRadiance( geometryViewDir, geometryNormal, material.roughness, material.anisotropyB, material.anisotropy );
	#else
		vec3 iblRadiance = getIBLRadiance( geometryViewDir, geometryNormal, material.roughness );
	#endif
	#ifdef USE_RETROREFLECTION
		#ifdef USE_ANISOTROPY
			vec3 retroIBLRadiance = getIBLAnisotropyRetroRadiance( geometryViewDir, geometryNormal, material.roughness, material.anisotropyB, material.anisotropy );
		#else
			vec3 retroIBLRadiance = getIBLRetroRadiance( geometryViewDir, geometryNormal, material.roughness );
		#endif
		iblRadiance = mix( iblRadiance, retroIBLRadiance, saturate( material.retroreflectivity ) );
	#endif
	radiance += iblRadiance;
	#ifdef USE_CLEARCOAT
		clearcoatRadiance += getIBLRadiance( geometryViewDir, geometryClearcoatNormal, material.clearcoatRoughness );
	#endif
#endif`,lights_fragment_end:`#if defined( RE_IndirectDiffuse )
	RE_IndirectDiffuse( irradiance, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
#endif
#if defined( RE_IndirectSpecular )
	RE_IndirectSpecular( radiance, clearcoatRadiance, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
#endif`,lightprobes_pars_fragment:`#if NUM_LIGHT_PROBE_GRIDS > 0
uniform highp sampler3D probesSH[ NUM_LIGHT_PROBE_GRIDS ];
uniform vec3 probesMin[ NUM_LIGHT_PROBE_GRIDS ];
uniform vec3 probesMax[ NUM_LIGHT_PROBE_GRIDS ];
uniform vec3 probesResolution[ NUM_LIGHT_PROBE_GRIDS ];
uniform float probesIntensity[ NUM_LIGHT_PROBE_GRIDS ];
bool isInsideLightProbeGrid( vec3 worldPos, vec3 worldNormal, vec3 probesMin, vec3 probesMax, vec3 probesResolution ) {
	vec3 spacing = ( probesMax - probesMin ) / probesResolution;
	vec3 samplePos = worldPos + worldNormal * spacing * 0.5 * step( 1.5, probesResolution );
	vec3 margin = spacing * 0.01;
	return all( greaterThanEqual( samplePos, probesMin - margin ) ) && all( lessThanEqual( samplePos, probesMax + margin ) );
}
vec3 getLightProbeGridIrradiance( highp sampler3D probesSH, vec3 probesMin, vec3 probesMax, vec3 probesResolution, vec3 worldPos, vec3 worldNormal ) {
	vec3 res = probesResolution;
	vec3 gridRange = probesMax - probesMin;
	vec3 probeSpacing = gridRange / res;
	vec3 samplePos = worldPos + worldNormal * probeSpacing * 0.5;
	vec3 uvw = clamp( ( samplePos - probesMin ) / gridRange, 0.5 / res, 1.0 - 0.5 / res );
	float nz          = res.z;
	float paddedSlices = nz + 2.0;
	float atlasDepth  = 7.0 * paddedSlices;
	float uvZBase     = uvw.z * nz + 1.0;
	vec4 s0 = textureLod( probesSH, vec3( uvw.xy, ( uvZBase                       ) / atlasDepth ), 0.0 );
	vec4 s1 = textureLod( probesSH, vec3( uvw.xy, ( uvZBase +       paddedSlices   ) / atlasDepth ), 0.0 );
	vec4 s2 = textureLod( probesSH, vec3( uvw.xy, ( uvZBase + 2.0 * paddedSlices   ) / atlasDepth ), 0.0 );
	vec4 s3 = textureLod( probesSH, vec3( uvw.xy, ( uvZBase + 3.0 * paddedSlices   ) / atlasDepth ), 0.0 );
	vec4 s4 = textureLod( probesSH, vec3( uvw.xy, ( uvZBase + 4.0 * paddedSlices   ) / atlasDepth ), 0.0 );
	vec4 s5 = textureLod( probesSH, vec3( uvw.xy, ( uvZBase + 5.0 * paddedSlices   ) / atlasDepth ), 0.0 );
	vec4 s6 = textureLod( probesSH, vec3( uvw.xy, ( uvZBase + 6.0 * paddedSlices   ) / atlasDepth ), 0.0 );
	vec3 c0 = s0.xyz;
	vec3 c1 = vec3( s0.w, s1.xy );
	vec3 c2 = vec3( s1.zw, s2.x );
	vec3 c3 = s2.yzw;
	vec3 c4 = s3.xyz;
	vec3 c5 = vec3( s3.w, s4.xy );
	vec3 c6 = vec3( s4.zw, s5.x );
	vec3 c7 = s5.yzw;
	vec3 c8 = s6.xyz;
	float x = worldNormal.x, y = worldNormal.y, z = worldNormal.z;
	vec3 result = c0 * 0.886227;
	result += c1 * 2.0 * 0.511664 * y;
	result += c2 * 2.0 * 0.511664 * z;
	result += c3 * 2.0 * 0.511664 * x;
	result += c4 * 2.0 * 0.429043 * x * y;
	result += c5 * 2.0 * 0.429043 * y * z;
	result += c6 * ( 0.743125 * z * z - 0.247708 );
	result += c7 * 2.0 * 0.429043 * x * z;
	result += c8 * 0.429043 * ( x * x - y * y );
	return max( result, vec3( 0.0 ) );
}
#endif`,logdepthbuf_fragment:`#if defined( USE_LOGARITHMIC_DEPTH_BUFFER )
	gl_FragDepth = vIsPerspective == 0.0 ? gl_FragCoord.z : log2( vFragDepth ) * logDepthBufFC * 0.5;
#endif`,logdepthbuf_pars_fragment:`#if defined( USE_LOGARITHMIC_DEPTH_BUFFER )
	uniform float logDepthBufFC;
	varying float vFragDepth;
	varying float vIsPerspective;
#endif`,logdepthbuf_pars_vertex:`#ifdef USE_LOGARITHMIC_DEPTH_BUFFER
	varying float vFragDepth;
	varying float vIsPerspective;
#endif`,logdepthbuf_vertex:`#ifdef USE_LOGARITHMIC_DEPTH_BUFFER
	vFragDepth = 1.0 + gl_Position.w;
	vIsPerspective = float( isPerspectiveMatrix( projectionMatrix ) );
#endif`,map_fragment:`#ifdef USE_MAP
	vec4 sampledDiffuseColor = texture2D( map, vMapUv );
	#ifdef DECODE_VIDEO_TEXTURE
		sampledDiffuseColor = sRGBTransferEOTF( sampledDiffuseColor );
	#endif
	diffuseColor *= sampledDiffuseColor;
#endif`,map_pars_fragment:`#ifdef USE_MAP
	uniform sampler2D map;
#endif`,map_particle_fragment:`#if defined( USE_MAP ) || defined( USE_ALPHAMAP )
	#if defined( USE_POINTS_UV )
		vec2 uv = vUv;
	#else
		vec2 uv = ( uvTransform * vec3( gl_PointCoord.x, 1.0 - gl_PointCoord.y, 1 ) ).xy;
	#endif
#endif
#ifdef USE_MAP
	diffuseColor *= texture2D( map, uv );
#endif
#ifdef USE_ALPHAMAP
	diffuseColor.a *= texture2D( alphaMap, uv ).g;
#endif`,map_particle_pars_fragment:`#if defined( USE_POINTS_UV )
	varying vec2 vUv;
#else
	#if defined( USE_MAP ) || defined( USE_ALPHAMAP )
		uniform mat3 uvTransform;
	#endif
#endif
#ifdef USE_MAP
	uniform sampler2D map;
#endif
#ifdef USE_ALPHAMAP
	uniform sampler2D alphaMap;
#endif`,metalnessmap_fragment:`float metalnessFactor = metalness;
#ifdef USE_METALNESSMAP
	vec4 texelMetalness = texture2D( metalnessMap, vMetalnessMapUv );
	metalnessFactor *= texelMetalness.b;
#endif`,metalnessmap_pars_fragment:`#ifdef USE_METALNESSMAP
	uniform sampler2D metalnessMap;
#endif`,morphinstance_vertex:`#ifdef USE_INSTANCING_MORPH
	float morphTargetInfluences[ MORPHTARGETS_COUNT ];
	float morphTargetBaseInfluence = texelFetch( morphTexture, ivec2( 0, gl_InstanceID ), 0 ).r;
	for ( int i = 0; i < MORPHTARGETS_COUNT; i ++ ) {
		morphTargetInfluences[i] =  texelFetch( morphTexture, ivec2( i + 1, gl_InstanceID ), 0 ).r;
	}
#endif`,morphcolor_vertex:`#if defined( USE_MORPHCOLORS )
	#if defined( USE_COLOR_ALPHA )
		vColor *= morphTargetBaseInfluence;
	#elif defined( USE_COLOR )
		vColor.rgb *= morphTargetBaseInfluence;
	#endif
	for ( int i = 0; i < MORPHTARGETS_COUNT; i ++ ) {
		#if defined( USE_COLOR_ALPHA )
			if ( morphTargetInfluences[ i ] != 0.0 ) vColor += getMorph( gl_VertexID, i, 2 ) * morphTargetInfluences[ i ];
		#elif defined( USE_COLOR )
			if ( morphTargetInfluences[ i ] != 0.0 ) vColor.rgb += getMorph( gl_VertexID, i, 2 ).rgb * morphTargetInfluences[ i ];
		#endif
	}
#endif`,morphnormal_vertex:`#ifdef USE_MORPHNORMALS
	objectNormal *= morphTargetBaseInfluence;
	for ( int i = 0; i < MORPHTARGETS_COUNT; i ++ ) {
		if ( morphTargetInfluences[ i ] != 0.0 ) objectNormal += getMorph( gl_VertexID, i, 1 ).xyz * morphTargetInfluences[ i ];
	}
#endif`,morphtarget_pars_vertex:`#ifdef USE_MORPHTARGETS
	#ifndef USE_INSTANCING_MORPH
		uniform float morphTargetBaseInfluence;
		uniform float morphTargetInfluences[ MORPHTARGETS_COUNT ];
	#endif
	uniform sampler2DArray morphTargetsTexture;
	uniform ivec2 morphTargetsTextureSize;
	vec4 getMorph( const in int vertexIndex, const in int morphTargetIndex, const in int offset ) {
		int texelIndex = vertexIndex * MORPHTARGETS_TEXTURE_STRIDE + offset;
		int y = texelIndex / morphTargetsTextureSize.x;
		int x = texelIndex - y * morphTargetsTextureSize.x;
		ivec3 morphUV = ivec3( x, y, morphTargetIndex );
		return texelFetch( morphTargetsTexture, morphUV, 0 );
	}
#endif`,morphtarget_vertex:`#ifdef USE_MORPHTARGETS
	transformed *= morphTargetBaseInfluence;
	for ( int i = 0; i < MORPHTARGETS_COUNT; i ++ ) {
		if ( morphTargetInfluences[ i ] != 0.0 ) transformed += getMorph( gl_VertexID, i, 0 ).xyz * morphTargetInfluences[ i ];
	}
#endif`,normal_fragment_begin:`float faceDirection = gl_FrontFacing ? 1.0 : - 1.0;
#ifdef FLAT_SHADED
	vec3 fdx = dFdx( vViewPosition );
	vec3 fdy = dFdy( vViewPosition );
	vec3 normal = normalize( cross( fdx, fdy ) );
#else
	vec3 normal = normalize( vNormal );
	#ifdef DOUBLE_SIDED
		normal *= faceDirection;
	#endif
#endif
#if defined( USE_NORMALMAP_TANGENTSPACE ) || defined( USE_CLEARCOAT_NORMALMAP ) || defined( USE_ANISOTROPY )
	#ifdef USE_TANGENT
		mat3 tbn = mat3( normalize( vTangent ), normalize( vBitangent ), normal );
	#else
		mat3 tbn = getTangentFrame( - vViewPosition, normal,
		#if defined( USE_NORMALMAP )
			vNormalMapUv
		#elif defined( USE_CLEARCOAT_NORMALMAP )
			vClearcoatNormalMapUv
		#else
			vUv
		#endif
		);
	#endif
	#ifdef DOUBLE_SIDED
		tbn[0] *= faceDirection;
		tbn[1] *= faceDirection;
	#endif
#endif
#ifdef USE_CLEARCOAT_NORMALMAP
	#ifdef USE_TANGENT
		mat3 tbn2 = mat3( normalize( vTangent ), normalize( vBitangent ), normal );
	#else
		mat3 tbn2 = getTangentFrame( - vViewPosition, normal, vClearcoatNormalMapUv );
	#endif
	#ifdef DOUBLE_SIDED
		tbn2[0] *= faceDirection;
		tbn2[1] *= faceDirection;
	#endif
#endif
vec3 nonPerturbedNormal = normal;`,normal_fragment_maps:`#ifdef USE_NORMALMAP_OBJECTSPACE
	normal = texture2D( normalMap, vNormalMapUv ).xyz * 2.0 - 1.0;
	#ifdef FLIP_SIDED
		normal = - normal;
	#endif
	#ifdef DOUBLE_SIDED
		normal = normal * faceDirection;
	#endif
	normal = normalize( normalMatrix * normal );
#elif defined( USE_NORMALMAP_TANGENTSPACE )
	vec3 mapN = texture2D( normalMap, vNormalMapUv ).xyz * 2.0 - 1.0;
	#if defined( USE_PACKED_NORMALMAP )
		mapN = vec3( mapN.xy, sqrt( saturate( 1.0 - dot( mapN.xy, mapN.xy ) ) ) );
	#endif
	mapN.xy *= normalScale;
	normal = normalize( tbn * mapN );
#elif defined( USE_BUMPMAP )
	normal = perturbNormalArb( - vViewPosition, normal, dHdxy_fwd(), faceDirection );
#endif`,normal_pars_fragment:`#ifndef FLAT_SHADED
	varying vec3 vNormal;
	#ifdef USE_TANGENT
		varying vec3 vTangent;
		varying vec3 vBitangent;
	#endif
#endif`,normal_pars_vertex:`#ifndef FLAT_SHADED
	varying vec3 vNormal;
	#ifdef USE_TANGENT
		varying vec3 vTangent;
		varying vec3 vBitangent;
	#endif
#endif`,normal_vertex:`#ifndef FLAT_SHADED
	vNormal = normalize( transformedNormal );
	#ifdef USE_TANGENT
		vTangent = normalize( transformedTangent );
		vBitangent = normalize( cross( vNormal, vTangent ) * tangent.w );
		#ifdef FLIP_SIDED
			vBitangent = - vBitangent;
		#endif
	#endif
#endif`,normalmap_pars_fragment:`#ifdef USE_NORMALMAP
	uniform sampler2D normalMap;
	uniform vec2 normalScale;
#endif
#ifdef USE_NORMALMAP_OBJECTSPACE
	uniform mat3 normalMatrix;
#endif
#if ! defined ( USE_TANGENT ) && ( defined ( USE_NORMALMAP_TANGENTSPACE ) || defined ( USE_CLEARCOAT_NORMALMAP ) || defined( USE_ANISOTROPY ) )
	mat3 getTangentFrame( vec3 eye_pos, vec3 surf_norm, vec2 uv ) {
		vec3 q0 = dFdx( eye_pos.xyz );
		vec3 q1 = dFdy( eye_pos.xyz );
		vec2 st0 = dFdx( uv.st );
		vec2 st1 = dFdy( uv.st );
		vec3 N = surf_norm;
		vec3 q1perp = cross( q1, N );
		vec3 q0perp = cross( N, q0 );
		vec3 T = q1perp * st0.x + q0perp * st1.x;
		vec3 B = q1perp * st0.y + q0perp * st1.y;
		float det = max( dot( T, T ), dot( B, B ) );
		float scale = ( det == 0.0 ) ? 0.0 : inversesqrt( det );
		return mat3( T * scale, B * scale, N );
	}
#endif`,clearcoat_normal_fragment_begin:`#ifdef USE_CLEARCOAT
	vec3 clearcoatNormal = nonPerturbedNormal;
#endif`,clearcoat_normal_fragment_maps:`#ifdef USE_CLEARCOAT_NORMALMAP
	vec3 clearcoatMapN = texture2D( clearcoatNormalMap, vClearcoatNormalMapUv ).xyz * 2.0 - 1.0;
	clearcoatMapN.xy *= clearcoatNormalScale;
	clearcoatNormal = normalize( tbn2 * clearcoatMapN );
#endif`,clearcoat_pars_fragment:`#ifdef USE_CLEARCOATMAP
	uniform sampler2D clearcoatMap;
#endif
#ifdef USE_CLEARCOAT_NORMALMAP
	uniform sampler2D clearcoatNormalMap;
	uniform vec2 clearcoatNormalScale;
#endif
#ifdef USE_CLEARCOAT_ROUGHNESSMAP
	uniform sampler2D clearcoatRoughnessMap;
#endif`,iridescence_pars_fragment:`#ifdef USE_IRIDESCENCEMAP
	uniform sampler2D iridescenceMap;
#endif
#ifdef USE_IRIDESCENCE_THICKNESSMAP
	uniform sampler2D iridescenceThicknessMap;
#endif`,opaque_fragment:`#ifdef OPAQUE
diffuseColor.a = 1.0;
#endif
#ifdef USE_TRANSMISSION
diffuseColor.a *= material.transmissionAlpha;
#endif
gl_FragColor = vec4( outgoingLight, diffuseColor.a );`,packing:`vec3 packNormalToRGB( const in vec3 normal ) {
	return normalize( normal ) * 0.5 + 0.5;
}
vec3 unpackRGBToNormal( const in vec3 rgb ) {
	return 2.0 * rgb.xyz - 1.0;
}
const float PackUpscale = 256. / 255.;const float UnpackDownscale = 255. / 256.;const float ShiftRight8 = 1. / 256.;
const float Inv255 = 1. / 255.;
const vec4 PackFactors = vec4( 1.0, 256.0, 256.0 * 256.0, 256.0 * 256.0 * 256.0 );
const vec2 UnpackFactors2 = vec2( UnpackDownscale, 1.0 / PackFactors.g );
const vec3 UnpackFactors3 = vec3( UnpackDownscale / PackFactors.rg, 1.0 / PackFactors.b );
const vec4 UnpackFactors4 = vec4( UnpackDownscale / PackFactors.rgb, 1.0 / PackFactors.a );
vec4 packDepthToRGBA( const in float v ) {
	if( v <= 0.0 )
		return vec4( 0., 0., 0., 0. );
	if( v >= 1.0 )
		return vec4( 1., 1., 1., 1. );
	float vuf;
	float af = modf( v * PackFactors.a, vuf );
	float bf = modf( vuf * ShiftRight8, vuf );
	float gf = modf( vuf * ShiftRight8, vuf );
	return vec4( vuf * Inv255, gf * PackUpscale, bf * PackUpscale, af );
}
vec3 packDepthToRGB( const in float v ) {
	if( v <= 0.0 )
		return vec3( 0., 0., 0. );
	if( v >= 1.0 )
		return vec3( 1., 1., 1. );
	float vuf;
	float bf = modf( v * PackFactors.b, vuf );
	float gf = modf( vuf * ShiftRight8, vuf );
	return vec3( vuf * Inv255, gf * PackUpscale, bf );
}
vec2 packDepthToRG( const in float v ) {
	if( v <= 0.0 )
		return vec2( 0., 0. );
	if( v >= 1.0 )
		return vec2( 1., 1. );
	float vuf;
	float gf = modf( v * 256., vuf );
	return vec2( vuf * Inv255, gf );
}
float unpackRGBAToDepth( const in vec4 v ) {
	return dot( v, UnpackFactors4 );
}
float unpackRGBToDepth( const in vec3 v ) {
	return dot( v, UnpackFactors3 );
}
float unpackRGToDepth( const in vec2 v ) {
	return v.r * UnpackFactors2.r + v.g * UnpackFactors2.g;
}
vec4 pack2HalfToRGBA( const in vec2 v ) {
	vec4 r = vec4( v.x, fract( v.x * 255.0 ), v.y, fract( v.y * 255.0 ) );
	return vec4( r.x - r.y / 255.0, r.y, r.z - r.w / 255.0, r.w );
}
vec2 unpackRGBATo2Half( const in vec4 v ) {
	return vec2( v.x + ( v.y / 255.0 ), v.z + ( v.w / 255.0 ) );
}
float viewZToOrthographicDepth( const in float viewZ, const in float near, const in float far ) {
	return ( viewZ + near ) / ( near - far );
}
float orthographicDepthToViewZ( const in float depth, const in float near, const in float far ) {
	#ifdef USE_REVERSED_DEPTH_BUFFER
	
		return depth * ( far - near ) - far;
	#else
		return depth * ( near - far ) - near;
	#endif
}
float viewZToPerspectiveDepth( const in float viewZ, const in float near, const in float far ) {
	return ( ( near + viewZ ) * far ) / ( ( far - near ) * viewZ );
}
float perspectiveDepthToViewZ( const in float depth, const in float near, const in float far ) {
	
	#ifdef USE_REVERSED_DEPTH_BUFFER
		return ( near * far ) / ( ( near - far ) * depth - near );
	#else
		return ( near * far ) / ( ( far - near ) * depth - far );
	#endif
}`,premultiplied_alpha_fragment:`#ifdef PREMULTIPLIED_ALPHA
	gl_FragColor.rgb *= gl_FragColor.a;
#endif`,project_vertex:`vec4 mvPosition = vec4( transformed, 1.0 );
#ifdef USE_BATCHING
	mvPosition = batchingMatrix * mvPosition;
#endif
#ifdef USE_INSTANCING
	mvPosition = instanceMatrix * mvPosition;
#endif
mvPosition = modelViewMatrix * mvPosition;
gl_Position = projectionMatrix * mvPosition;`,dithering_fragment:`#ifdef DITHERING
	gl_FragColor.rgb = dithering( gl_FragColor.rgb );
#endif`,dithering_pars_fragment:`#ifdef DITHERING
	vec3 dithering( vec3 color ) {
		float grid_position = rand( gl_FragCoord.xy );
		vec3 dither_shift_RGB = vec3( 0.25 / 255.0, -0.25 / 255.0, 0.25 / 255.0 );
		dither_shift_RGB = mix( 2.0 * dither_shift_RGB, -2.0 * dither_shift_RGB, grid_position );
		return color + dither_shift_RGB;
	}
#endif`,roughnessmap_fragment:`float roughnessFactor = roughness;
#ifdef USE_ROUGHNESSMAP
	vec4 texelRoughness = texture2D( roughnessMap, vRoughnessMapUv );
	roughnessFactor *= texelRoughness.g;
#endif`,roughnessmap_pars_fragment:`#ifdef USE_ROUGHNESSMAP
	uniform sampler2D roughnessMap;
#endif`,shadowmap_pars_fragment:`#if NUM_SPOT_LIGHT_COORDS > 0
	varying vec4 vSpotLightCoord[ NUM_SPOT_LIGHT_COORDS ];
#endif
#if NUM_SPOT_LIGHT_MAPS > 0
	uniform sampler2D spotLightMap[ NUM_SPOT_LIGHT_MAPS ];
#endif
#ifdef USE_SHADOWMAP
	#if NUM_SUN_LIGHT_SHADOWS > 0
		#define SUN_LIGHT_CASCADES 2
		#if defined( SHADOWMAP_TYPE_PCF )
			uniform sampler2DShadow sunShadowMap[ NUM_SUN_LIGHT_SHADOWS ];
		#else
			uniform sampler2D sunShadowMap[ NUM_SUN_LIGHT_SHADOWS ];
		#endif
		uniform mat4 sunShadowMatrix[ NUM_SUN_LIGHT_SHADOWS * SUN_LIGHT_CASCADES ];
		uniform vec4 sunShadowCascade[ NUM_SUN_LIGHT_SHADOWS * SUN_LIGHT_CASCADES ];
		varying vec4 vSunShadowWorldPosition;
		varying vec3 vSunShadowWorldNormal;
		struct SunLightShadow {
			float shadowIntensity;
			float shadowBias;
			float shadowNormalBias;
			float shadowRadius;
			vec2 shadowMapSize;
		};
		uniform SunLightShadow sunLightShadows[ NUM_SUN_LIGHT_SHADOWS ];
	#endif
	#if NUM_DIR_LIGHT_SHADOWS > 0
		#if defined( SHADOWMAP_TYPE_PCF )
			uniform sampler2DShadow directionalShadowMap[ NUM_DIR_LIGHT_SHADOWS ];
		#else
			uniform sampler2D directionalShadowMap[ NUM_DIR_LIGHT_SHADOWS ];
		#endif
		varying vec4 vDirectionalShadowCoord[ NUM_DIR_LIGHT_SHADOWS ];
		struct DirectionalLightShadow {
			float shadowIntensity;
			float shadowBias;
			float shadowNormalBias;
			float shadowRadius;
			vec2 shadowMapSize;
		};
		uniform DirectionalLightShadow directionalLightShadows[ NUM_DIR_LIGHT_SHADOWS ];
	#endif
	#if NUM_SPOT_LIGHT_SHADOWS > 0
		#if defined( SHADOWMAP_TYPE_PCF )
			uniform sampler2DShadow spotShadowMap[ NUM_SPOT_LIGHT_SHADOWS ];
		#else
			uniform sampler2D spotShadowMap[ NUM_SPOT_LIGHT_SHADOWS ];
		#endif
		struct SpotLightShadow {
			float shadowIntensity;
			float shadowBias;
			float shadowNormalBias;
			float shadowRadius;
			vec2 shadowMapSize;
		};
		uniform SpotLightShadow spotLightShadows[ NUM_SPOT_LIGHT_SHADOWS ];
	#endif
	#if NUM_POINT_LIGHT_SHADOWS > 0
		#if defined( SHADOWMAP_TYPE_PCF )
			uniform samplerCubeShadow pointShadowMap[ NUM_POINT_LIGHT_SHADOWS ];
		#elif defined( SHADOWMAP_TYPE_BASIC )
			uniform samplerCube pointShadowMap[ NUM_POINT_LIGHT_SHADOWS ];
		#endif
		varying vec4 vPointShadowCoord[ NUM_POINT_LIGHT_SHADOWS ];
		struct PointLightShadow {
			float shadowIntensity;
			float shadowBias;
			float shadowNormalBias;
			float shadowRadius;
			vec2 shadowMapSize;
			float shadowCameraNear;
			float shadowCameraFar;
		};
		uniform PointLightShadow pointLightShadows[ NUM_POINT_LIGHT_SHADOWS ];
	#endif
	#if defined( SHADOWMAP_TYPE_PCF )
		float interleavedGradientNoise( vec2 position ) {
			return fract( 52.9829189 * fract( dot( position, vec2( 0.06711056, 0.00583715 ) ) ) );
		}
		vec2 vogelDiskSample( int sampleIndex, int samplesCount, float phi ) {
			const float goldenAngle = 2.399963229728653;
			float r = sqrt( ( float( sampleIndex ) + 0.5 ) / float( samplesCount ) );
			float theta = float( sampleIndex ) * goldenAngle + phi;
			return vec2( cos( theta ), sin( theta ) ) * r;
		}
	#endif
	#if defined( SHADOWMAP_TYPE_PCF )
		float getShadow( sampler2DShadow shadowMap, vec2 shadowMapSize, float shadowIntensity, float shadowBias, float shadowRadius, vec4 shadowCoord ) {
			float shadow = 1.0;
			shadowCoord.xyz /= shadowCoord.w;
			#ifdef USE_REVERSED_DEPTH_BUFFER
				shadowCoord.z -= shadowBias;
			#else
				shadowCoord.z += shadowBias;
			#endif
			bool inFrustum = shadowCoord.x >= 0.0 && shadowCoord.x <= 1.0 && shadowCoord.y >= 0.0 && shadowCoord.y <= 1.0;
			bool frustumTest = inFrustum && shadowCoord.z <= 1.0;
			if ( frustumTest ) {
				vec2 texelSize = vec2( 1.0 ) / shadowMapSize;
				vec2 radius = shadowRadius * texelSize;
				float phi = interleavedGradientNoise( gl_FragCoord.xy ) * PI2;
				shadow = (
					texture( shadowMap, vec3( shadowCoord.xy + vogelDiskSample( 0, 5, phi ) * radius, shadowCoord.z ) ) +
					texture( shadowMap, vec3( shadowCoord.xy + vogelDiskSample( 1, 5, phi ) * radius, shadowCoord.z ) ) +
					texture( shadowMap, vec3( shadowCoord.xy + vogelDiskSample( 2, 5, phi ) * radius, shadowCoord.z ) ) +
					texture( shadowMap, vec3( shadowCoord.xy + vogelDiskSample( 3, 5, phi ) * radius, shadowCoord.z ) ) +
					texture( shadowMap, vec3( shadowCoord.xy + vogelDiskSample( 4, 5, phi ) * radius, shadowCoord.z ) )
				) * 0.2;
			}
			return mix( 1.0, shadow, shadowIntensity );
		}
	#elif defined( SHADOWMAP_TYPE_VSM )
		float getShadow( sampler2D shadowMap, vec2 shadowMapSize, float shadowIntensity, float shadowBias, float shadowRadius, vec4 shadowCoord ) {
			float shadow = 1.0;
			shadowCoord.xyz /= shadowCoord.w;
			#ifdef USE_REVERSED_DEPTH_BUFFER
				shadowCoord.z -= shadowBias;
			#else
				shadowCoord.z += shadowBias;
			#endif
			bool inFrustum = shadowCoord.x >= 0.0 && shadowCoord.x <= 1.0 && shadowCoord.y >= 0.0 && shadowCoord.y <= 1.0;
			bool frustumTest = inFrustum && shadowCoord.z <= 1.0;
			if ( frustumTest ) {
				vec2 distribution = textureLod( shadowMap, shadowCoord.xy, 0.0 ).rg;
				float mean = distribution.x;
				float variance = distribution.y * distribution.y;
				#ifdef USE_REVERSED_DEPTH_BUFFER
					float hard_shadow = step( mean, shadowCoord.z );
				#else
					float hard_shadow = step( shadowCoord.z, mean );
				#endif
				
				if ( hard_shadow == 1.0 ) {
					shadow = 1.0;
				} else {
					variance = max( variance, 0.0000001 );
					float d = shadowCoord.z - mean;
					float p_max = variance / ( variance + d * d );
					p_max = clamp( ( p_max - 0.3 ) / 0.65, 0.0, 1.0 );
					shadow = max( hard_shadow, p_max );
				}
			}
			return mix( 1.0, shadow, shadowIntensity );
		}
	#else
		float getShadow( sampler2D shadowMap, vec2 shadowMapSize, float shadowIntensity, float shadowBias, float shadowRadius, vec4 shadowCoord ) {
			float shadow = 1.0;
			shadowCoord.xyz /= shadowCoord.w;
			#ifdef USE_REVERSED_DEPTH_BUFFER
				shadowCoord.z -= shadowBias;
			#else
				shadowCoord.z += shadowBias;
			#endif
			bool inFrustum = shadowCoord.x >= 0.0 && shadowCoord.x <= 1.0 && shadowCoord.y >= 0.0 && shadowCoord.y <= 1.0;
			bool frustumTest = inFrustum && shadowCoord.z <= 1.0;
			if ( frustumTest ) {
				float depth = textureLod( shadowMap, shadowCoord.xy, 0.0 ).r;
				#ifdef USE_REVERSED_DEPTH_BUFFER
					shadow = step( depth, shadowCoord.z );
				#else
					shadow = step( shadowCoord.z, depth );
				#endif
			}
			return mix( 1.0, shadow, shadowIntensity );
		}
	#endif
	#if NUM_SUN_LIGHT_SHADOWS > 0
		float getSunShadow(
			#if defined( SHADOWMAP_TYPE_PCF )
				sampler2DShadow shadowMap,
			#else
				sampler2D shadowMap,
			#endif
			SunLightShadow sunLightShadow,
			int shadowIndex
		) {
			vec4 shadowWorldPosition = vec4( vSunShadowWorldPosition.xyz + vSunShadowWorldNormal * sunLightShadow.shadowNormalBias, 1.0 );
			float viewDepth = vSunShadowWorldPosition.w;
			int cascadeOffset = shadowIndex * SUN_LIGHT_CASCADES;
			float shadow = 1.0;
			for ( int i = SUN_LIGHT_CASCADES - 1; i >= 0; i -- ) {
				vec4 cascade = sunShadowCascade[ cascadeOffset + i ];
				if ( viewDepth >= cascade.x && viewDepth < cascade.y ) {
					float cascadeShadow = getShadow(
						shadowMap,
						sunLightShadow.shadowMapSize,
						sunLightShadow.shadowIntensity,
						sunLightShadow.shadowBias,
						sunLightShadow.shadowRadius,
						sunShadowMatrix[ cascadeOffset + i ] * shadowWorldPosition
					);
					shadow = mix( cascadeShadow, shadow, smoothstep( cascade.z, cascade.y, viewDepth ) );
				}
			}
			return shadow;
		}
	#endif
	#if NUM_POINT_LIGHT_SHADOWS > 0
	#if defined( SHADOWMAP_TYPE_PCF )
	float getPointShadow( samplerCubeShadow shadowMap, vec2 shadowMapSize, float shadowIntensity, float shadowBias, float shadowRadius, vec4 shadowCoord, float shadowCameraNear, float shadowCameraFar ) {
		float shadow = 1.0;
		vec3 lightToPosition = shadowCoord.xyz;
		vec3 bd3D = normalize( lightToPosition );
		vec3 absVec = abs( lightToPosition );
		float viewSpaceZ = max( max( absVec.x, absVec.y ), absVec.z );
		if ( viewSpaceZ - shadowCameraFar <= 0.0 && viewSpaceZ - shadowCameraNear >= 0.0 ) {
			float lightDistance = length( lightToPosition );
			float depthRange = shadowCameraFar - shadowCameraNear;
			#ifdef USE_REVERSED_DEPTH_BUFFER
				float depthA = - shadowCameraNear / depthRange - shadowBias;
				float depthB = shadowCameraNear * shadowCameraFar / ( depthRange * lightDistance );
			#else
				float depthA = shadowCameraFar / depthRange + shadowBias;
				float depthB = - shadowCameraNear * shadowCameraFar / ( depthRange * lightDistance );
			#endif
			float texelSize = shadowRadius / shadowMapSize.x;
			vec3 absDir = abs( bd3D );
			vec3 tangent = absDir.x > absDir.z ? vec3( 0.0, 1.0, 0.0 ) : vec3( 1.0, 0.0, 0.0 );
			tangent = normalize( cross( bd3D, tangent ) );
			vec3 bitangent = cross( bd3D, tangent );
			float phi = interleavedGradientNoise( gl_FragCoord.xy ) * PI2;
			shadow = 0.0;
			for ( int i = 0; i < 5; i ++ ) {
				vec2 offset = vogelDiskSample( i, 5, phi );
				vec3 direction = bd3D + ( tangent * offset.x + bitangent * offset.y ) * texelSize;
				vec3 absDirection = abs( direction );
				float dp = depthA + depthB / max( max( absDirection.x, absDirection.y ), absDirection.z );
				shadow += texture( shadowMap, vec4( direction, dp ) );
			}
			shadow *= 0.2;
		}
		return mix( 1.0, shadow, shadowIntensity );
	}
	#elif defined( SHADOWMAP_TYPE_BASIC )
	float getPointShadow( samplerCube shadowMap, vec2 shadowMapSize, float shadowIntensity, float shadowBias, float shadowRadius, vec4 shadowCoord, float shadowCameraNear, float shadowCameraFar ) {
		float shadow = 1.0;
		vec3 lightToPosition = shadowCoord.xyz;
		vec3 absVec = abs( lightToPosition );
		float viewSpaceZ = max( max( absVec.x, absVec.y ), absVec.z );
		if ( viewSpaceZ - shadowCameraFar <= 0.0 && viewSpaceZ - shadowCameraNear >= 0.0 ) {
			float dp = ( shadowCameraFar * ( viewSpaceZ - shadowCameraNear ) ) / ( viewSpaceZ * ( shadowCameraFar - shadowCameraNear ) );
			dp += shadowBias;
			vec3 bd3D = normalize( lightToPosition );
			float depth = textureLod( shadowMap, bd3D, 0.0 ).r;
			#ifdef USE_REVERSED_DEPTH_BUFFER
				depth = 1.0 - depth;
			#endif
			shadow = step( dp, depth );
		}
		return mix( 1.0, shadow, shadowIntensity );
	}
	#endif
	#endif
#endif`,shadowmap_pars_vertex:`#if NUM_SPOT_LIGHT_COORDS > 0
	uniform mat4 spotLightMatrix[ NUM_SPOT_LIGHT_COORDS ];
	varying vec4 vSpotLightCoord[ NUM_SPOT_LIGHT_COORDS ];
#endif
#ifdef USE_SHADOWMAP
	#if NUM_SUN_LIGHT_SHADOWS > 0
		varying vec4 vSunShadowWorldPosition;
		varying vec3 vSunShadowWorldNormal;
	#endif
	#if NUM_DIR_LIGHT_SHADOWS > 0
		uniform mat4 directionalShadowMatrix[ NUM_DIR_LIGHT_SHADOWS ];
		varying vec4 vDirectionalShadowCoord[ NUM_DIR_LIGHT_SHADOWS ];
		struct DirectionalLightShadow {
			float shadowIntensity;
			float shadowBias;
			float shadowNormalBias;
			float shadowRadius;
			vec2 shadowMapSize;
		};
		uniform DirectionalLightShadow directionalLightShadows[ NUM_DIR_LIGHT_SHADOWS ];
	#endif
	#if NUM_SPOT_LIGHT_SHADOWS > 0
		struct SpotLightShadow {
			float shadowIntensity;
			float shadowBias;
			float shadowNormalBias;
			float shadowRadius;
			vec2 shadowMapSize;
		};
		uniform SpotLightShadow spotLightShadows[ NUM_SPOT_LIGHT_SHADOWS ];
	#endif
	#if NUM_POINT_LIGHT_SHADOWS > 0
		uniform mat4 pointShadowMatrix[ NUM_POINT_LIGHT_SHADOWS ];
		varying vec4 vPointShadowCoord[ NUM_POINT_LIGHT_SHADOWS ];
		struct PointLightShadow {
			float shadowIntensity;
			float shadowBias;
			float shadowNormalBias;
			float shadowRadius;
			vec2 shadowMapSize;
			float shadowCameraNear;
			float shadowCameraFar;
		};
		uniform PointLightShadow pointLightShadows[ NUM_POINT_LIGHT_SHADOWS ];
	#endif
#endif`,shadowmap_vertex:`#if ( defined( USE_SHADOWMAP ) && ( NUM_DIR_LIGHT_SHADOWS > 0 || NUM_SUN_LIGHT_SHADOWS > 0 || NUM_POINT_LIGHT_SHADOWS > 0 ) ) || ( NUM_SPOT_LIGHT_COORDS > 0 )
	#ifdef HAS_NORMAL
		vec3 shadowWorldNormal = transformNormalByInverseViewMatrix( transformedNormal, viewMatrix );
	#else
		vec3 shadowWorldNormal = vec3( 0.0 );
	#endif
	vec4 shadowWorldPosition;
#endif
#if defined( USE_SHADOWMAP )
	#if NUM_SUN_LIGHT_SHADOWS > 0
		vSunShadowWorldPosition = vec4( worldPosition.xyz, - mvPosition.z );
		vSunShadowWorldNormal = shadowWorldNormal;
	#endif
	#if NUM_DIR_LIGHT_SHADOWS > 0
		#pragma unroll_loop_start
		for ( int i = 0; i < NUM_DIR_LIGHT_SHADOWS; i ++ ) {
			shadowWorldPosition = worldPosition + vec4( shadowWorldNormal * directionalLightShadows[ i ].shadowNormalBias, 0 );
			vDirectionalShadowCoord[ i ] = directionalShadowMatrix[ i ] * shadowWorldPosition;
		}
		#pragma unroll_loop_end
	#endif
	#if NUM_POINT_LIGHT_SHADOWS > 0
		#pragma unroll_loop_start
		for ( int i = 0; i < NUM_POINT_LIGHT_SHADOWS; i ++ ) {
			shadowWorldPosition = worldPosition + vec4( shadowWorldNormal * pointLightShadows[ i ].shadowNormalBias, 0 );
			vPointShadowCoord[ i ] = pointShadowMatrix[ i ] * shadowWorldPosition;
		}
		#pragma unroll_loop_end
	#endif
#endif
#if NUM_SPOT_LIGHT_COORDS > 0
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_SPOT_LIGHT_COORDS; i ++ ) {
		shadowWorldPosition = worldPosition;
		#if ( defined( USE_SHADOWMAP ) && UNROLLED_LOOP_INDEX < NUM_SPOT_LIGHT_SHADOWS )
			shadowWorldPosition.xyz += shadowWorldNormal * spotLightShadows[ i ].shadowNormalBias;
		#endif
		vSpotLightCoord[ i ] = spotLightMatrix[ i ] * shadowWorldPosition;
	}
	#pragma unroll_loop_end
#endif`,shadowmask_pars_fragment:`float getShadowMask() {
	float shadow = 1.0;
	#ifdef USE_SHADOWMAP
	#if NUM_SUN_LIGHT_SHADOWS > 0
	SunLightShadow sunLight;
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_SUN_LIGHT_SHADOWS; i ++ ) {
		sunLight = sunLightShadows[ i ];
		shadow *= receiveShadow ? getSunShadow( sunShadowMap[ i ], sunLight, UNROLLED_LOOP_INDEX ) : 1.0;
	}
	#pragma unroll_loop_end
	#endif
	#if NUM_DIR_LIGHT_SHADOWS > 0
	DirectionalLightShadow directionalLight;
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_DIR_LIGHT_SHADOWS; i ++ ) {
		directionalLight = directionalLightShadows[ i ];
		shadow *= receiveShadow ? getShadow( directionalShadowMap[ i ], directionalLight.shadowMapSize, directionalLight.shadowIntensity, directionalLight.shadowBias, directionalLight.shadowRadius, vDirectionalShadowCoord[ i ] ) : 1.0;
	}
	#pragma unroll_loop_end
	#endif
	#if NUM_SPOT_LIGHT_SHADOWS > 0
	SpotLightShadow spotLight;
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_SPOT_LIGHT_SHADOWS; i ++ ) {
		spotLight = spotLightShadows[ i ];
		shadow *= receiveShadow ? getShadow( spotShadowMap[ i ], spotLight.shadowMapSize, spotLight.shadowIntensity, spotLight.shadowBias, spotLight.shadowRadius, vSpotLightCoord[ i ] ) : 1.0;
	}
	#pragma unroll_loop_end
	#endif
	#if NUM_POINT_LIGHT_SHADOWS > 0 && ( defined( SHADOWMAP_TYPE_PCF ) || defined( SHADOWMAP_TYPE_BASIC ) )
	PointLightShadow pointLight;
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_POINT_LIGHT_SHADOWS; i ++ ) {
		pointLight = pointLightShadows[ i ];
		shadow *= receiveShadow ? getPointShadow( pointShadowMap[ i ], pointLight.shadowMapSize, pointLight.shadowIntensity, pointLight.shadowBias, pointLight.shadowRadius, vPointShadowCoord[ i ], pointLight.shadowCameraNear, pointLight.shadowCameraFar ) : 1.0;
	}
	#pragma unroll_loop_end
	#endif
	#endif
	return shadow;
}`,skinbase_vertex:`#ifdef USE_SKINNING
	mat4 boneMatX = getBoneMatrix( skinIndex.x );
	mat4 boneMatY = getBoneMatrix( skinIndex.y );
	mat4 boneMatZ = getBoneMatrix( skinIndex.z );
	mat4 boneMatW = getBoneMatrix( skinIndex.w );
#endif`,skinning_pars_vertex:`#ifdef USE_SKINNING
	uniform mat4 bindMatrix;
	uniform mat4 bindMatrixInverse;
	uniform highp sampler2D boneTexture;
	mat4 getBoneMatrix( const in float i ) {
		int size = textureSize( boneTexture, 0 ).x;
		int j = int( i ) * 4;
		int x = j % size;
		int y = j / size;
		vec4 v1 = texelFetch( boneTexture, ivec2( x, y ), 0 );
		vec4 v2 = texelFetch( boneTexture, ivec2( x + 1, y ), 0 );
		vec4 v3 = texelFetch( boneTexture, ivec2( x + 2, y ), 0 );
		vec4 v4 = texelFetch( boneTexture, ivec2( x + 3, y ), 0 );
		return mat4( v1, v2, v3, v4 );
	}
#endif`,skinning_vertex:`#ifdef USE_SKINNING
	vec4 skinVertex = bindMatrix * vec4( transformed, 1.0 );
	vec4 skinned = vec4( 0.0 );
	skinned += boneMatX * skinVertex * skinWeight.x;
	skinned += boneMatY * skinVertex * skinWeight.y;
	skinned += boneMatZ * skinVertex * skinWeight.z;
	skinned += boneMatW * skinVertex * skinWeight.w;
	transformed = ( bindMatrixInverse * skinned ).xyz;
#endif`,skinnormal_vertex:`#ifdef USE_SKINNING
	mat4 skinMatrix = mat4( 0.0 );
	skinMatrix += skinWeight.x * boneMatX;
	skinMatrix += skinWeight.y * boneMatY;
	skinMatrix += skinWeight.z * boneMatZ;
	skinMatrix += skinWeight.w * boneMatW;
	skinMatrix = bindMatrixInverse * skinMatrix * bindMatrix;
	objectNormal = vec4( skinMatrix * vec4( objectNormal, 0.0 ) ).xyz;
	#ifdef USE_TANGENT
		objectTangent = vec4( skinMatrix * vec4( objectTangent, 0.0 ) ).xyz;
	#endif
#endif`,specularmap_fragment:`float specularStrength;
#ifdef USE_SPECULARMAP
	vec4 texelSpecular = texture2D( specularMap, vSpecularMapUv );
	specularStrength = texelSpecular.r;
#else
	specularStrength = 1.0;
#endif`,specularmap_pars_fragment:`#ifdef USE_SPECULARMAP
	uniform sampler2D specularMap;
#endif`,tonemapping_fragment:`#if defined( TONE_MAPPING )
	gl_FragColor.rgb = toneMapping( gl_FragColor.rgb );
#endif`,tonemapping_pars_fragment:`#ifndef saturate
#define saturate( a ) clamp( a, 0.0, 1.0 )
#endif
uniform float toneMappingExposure;
vec3 LinearToneMapping( vec3 color ) {
	return saturate( toneMappingExposure * color );
}
vec3 ReinhardToneMapping( vec3 color ) {
	color *= toneMappingExposure;
	return saturate( color / ( vec3( 1.0 ) + color ) );
}
vec3 CineonToneMapping( vec3 color ) {
	color *= toneMappingExposure;
	color = max( vec3( 0.0 ), color - 0.004 );
	return pow( ( color * ( 6.2 * color + 0.5 ) ) / ( color * ( 6.2 * color + 1.7 ) + 0.06 ), vec3( 2.2 ) );
}
vec3 RRTAndODTFit( vec3 v ) {
	vec3 a = v * ( v + 0.0245786 ) - 0.000090537;
	vec3 b = v * ( 0.983729 * v + 0.4329510 ) + 0.238081;
	return a / b;
}
vec3 ACESFilmicToneMapping( vec3 color ) {
	const mat3 ACESInputMat = mat3(
		vec3( 0.59719, 0.07600, 0.02840 ),		vec3( 0.35458, 0.90834, 0.13383 ),
		vec3( 0.04823, 0.01566, 0.83777 )
	);
	const mat3 ACESOutputMat = mat3(
		vec3(  1.60475, -0.10208, -0.00327 ),		vec3( -0.53108,  1.10813, -0.07276 ),
		vec3( -0.07367, -0.00605,  1.07602 )
	);
	color *= toneMappingExposure / 0.6;
	color = ACESInputMat * color;
	color = RRTAndODTFit( color );
	color = ACESOutputMat * color;
	return saturate( color );
}
const mat3 LINEAR_REC2020_TO_LINEAR_SRGB = mat3(
	vec3( 1.6605, - 0.1246, - 0.0182 ),
	vec3( - 0.5876, 1.1329, - 0.1006 ),
	vec3( - 0.0728, - 0.0083, 1.1187 )
);
const mat3 LINEAR_SRGB_TO_LINEAR_REC2020 = mat3(
	vec3( 0.6274, 0.0691, 0.0164 ),
	vec3( 0.3293, 0.9195, 0.0880 ),
	vec3( 0.0433, 0.0113, 0.8956 )
);
vec3 agxDefaultContrastApprox( vec3 x ) {
	vec3 x2 = x * x;
	vec3 x4 = x2 * x2;
	return + 15.5 * x4 * x2
		- 40.14 * x4 * x
		+ 31.96 * x4
		- 6.868 * x2 * x
		+ 0.4298 * x2
		+ 0.1191 * x
		- 0.00232;
}
vec3 AgXToneMapping( vec3 color ) {
	const mat3 AgXInsetMatrix = mat3(
		vec3( 0.856627153315983, 0.137318972929847, 0.11189821299995 ),
		vec3( 0.0951212405381588, 0.761241990602591, 0.0767994186031903 ),
		vec3( 0.0482516061458583, 0.101439036467562, 0.811302368396859 )
	);
	const mat3 AgXOutsetMatrix = mat3(
		vec3( 1.1271005818144368, - 0.1413297634984383, - 0.14132976349843826 ),
		vec3( - 0.11060664309660323, 1.157823702216272, - 0.11060664309660294 ),
		vec3( - 0.016493938717834573, - 0.016493938717834257, 1.2519364065950405 )
	);
	const float AgxMinEv = - 12.47393;	const float AgxMaxEv = 4.026069;
	color *= toneMappingExposure;
	color = LINEAR_SRGB_TO_LINEAR_REC2020 * color;
	color = AgXInsetMatrix * color;
	color = max( color, 1e-10 );	color = log2( color );
	color = ( color - AgxMinEv ) / ( AgxMaxEv - AgxMinEv );
	color = clamp( color, 0.0, 1.0 );
	color = agxDefaultContrastApprox( color );
	color = AgXOutsetMatrix * color;
	color = pow( max( vec3( 0.0 ), color ), vec3( 2.2 ) );
	color = LINEAR_REC2020_TO_LINEAR_SRGB * color;
	color = clamp( color, 0.0, 1.0 );
	return color;
}
vec3 NeutralToneMapping( vec3 color ) {
	const float StartCompression = 0.8 - 0.04;
	const float Desaturation = 0.15;
	color *= toneMappingExposure;
	float x = min( color.r, min( color.g, color.b ) );
	float offset = x < 0.08 ? x - 6.25 * x * x : 0.04;
	color -= offset;
	float peak = max( color.r, max( color.g, color.b ) );
	if ( peak < StartCompression ) return color;
	float d = 1. - StartCompression;
	float newPeak = 1. - d * d / ( peak + d - StartCompression );
	color *= newPeak / peak;
	float g = 1. - 1. / ( Desaturation * ( peak - newPeak ) + 1. );
	return mix( color, vec3( newPeak ), g );
}
vec3 CustomToneMapping( vec3 color ) { return color; }`,transmission_fragment:`#ifdef USE_TRANSMISSION
	material.transmission = transmission;
	material.transmissionAlpha = 1.0;
	material.thickness = thickness;
	material.attenuationDistance = attenuationDistance;
	material.attenuationColor = attenuationColor;
	#ifdef USE_TRANSMISSIONMAP
		material.transmission *= texture2D( transmissionMap, vTransmissionMapUv ).r;
	#endif
	#ifdef USE_THICKNESSMAP
		material.thickness *= texture2D( thicknessMap, vThicknessMapUv ).g;
	#endif
	vec3 pos = vWorldPosition;
	vec3 v = normalize( cameraPosition - pos );
	vec3 n = transformNormalByInverseViewMatrix( normal, viewMatrix );
	vec4 transmitted = getIBLVolumeRefraction(
		n, v, material.roughness, material.diffuseContribution, material.specularColorBlended, material.specularF90,
		pos, modelMatrix, viewMatrix, projectionMatrix, material.dispersion, material.ior, material.thickness,
		material.attenuationColor, material.attenuationDistance );
	material.transmissionAlpha = mix( material.transmissionAlpha, transmitted.a, material.transmission );
	totalDiffuse = mix( totalDiffuse, transmitted.rgb, material.transmission );
#endif`,transmission_pars_fragment:`#ifdef USE_TRANSMISSION
	uniform float transmission;
	uniform float thickness;
	uniform float attenuationDistance;
	uniform vec3 attenuationColor;
	#ifdef USE_TRANSMISSIONMAP
		uniform sampler2D transmissionMap;
	#endif
	#ifdef USE_THICKNESSMAP
		uniform sampler2D thicknessMap;
	#endif
	uniform vec2 transmissionSamplerSize;
	uniform sampler2D transmissionSamplerMap;
	uniform mat4 modelMatrix;
	uniform mat4 projectionMatrix;
	varying vec3 vWorldPosition;
	float w0( float a ) {
		return ( 1.0 / 6.0 ) * ( a * ( a * ( - a + 3.0 ) - 3.0 ) + 1.0 );
	}
	float w1( float a ) {
		return ( 1.0 / 6.0 ) * ( a *  a * ( 3.0 * a - 6.0 ) + 4.0 );
	}
	float w2( float a ){
		return ( 1.0 / 6.0 ) * ( a * ( a * ( - 3.0 * a + 3.0 ) + 3.0 ) + 1.0 );
	}
	float w3( float a ) {
		return ( 1.0 / 6.0 ) * ( a * a * a );
	}
	float g0( float a ) {
		return w0( a ) + w1( a );
	}
	float g1( float a ) {
		return w2( a ) + w3( a );
	}
	float h0( float a ) {
		return - 1.0 + w1( a ) / ( w0( a ) + w1( a ) );
	}
	float h1( float a ) {
		return 1.0 + w3( a ) / ( w2( a ) + w3( a ) );
	}
	vec4 bicubic( sampler2D tex, vec2 uv, vec4 texelSize, float lod ) {
		uv = uv * texelSize.zw + 0.5;
		vec2 iuv = floor( uv );
		vec2 fuv = fract( uv );
		float g0x = g0( fuv.x );
		float g1x = g1( fuv.x );
		float h0x = h0( fuv.x );
		float h1x = h1( fuv.x );
		float h0y = h0( fuv.y );
		float h1y = h1( fuv.y );
		vec2 p0 = ( vec2( iuv.x + h0x, iuv.y + h0y ) - 0.5 ) * texelSize.xy;
		vec2 p1 = ( vec2( iuv.x + h1x, iuv.y + h0y ) - 0.5 ) * texelSize.xy;
		vec2 p2 = ( vec2( iuv.x + h0x, iuv.y + h1y ) - 0.5 ) * texelSize.xy;
		vec2 p3 = ( vec2( iuv.x + h1x, iuv.y + h1y ) - 0.5 ) * texelSize.xy;
		return g0( fuv.y ) * ( g0x * textureLod( tex, p0, lod ) + g1x * textureLod( tex, p1, lod ) ) +
			g1( fuv.y ) * ( g0x * textureLod( tex, p2, lod ) + g1x * textureLod( tex, p3, lod ) );
	}
	vec4 textureBicubic( sampler2D sampler, vec2 uv, float lod ) {
		vec2 fLodSize = vec2( textureSize( sampler, int( lod ) ) );
		vec2 cLodSize = vec2( textureSize( sampler, int( lod + 1.0 ) ) );
		vec2 fLodSizeInv = 1.0 / fLodSize;
		vec2 cLodSizeInv = 1.0 / cLodSize;
		vec4 fSample = bicubic( sampler, uv, vec4( fLodSizeInv, fLodSize ), floor( lod ) );
		vec4 cSample = bicubic( sampler, uv, vec4( cLodSizeInv, cLodSize ), ceil( lod ) );
		return mix( fSample, cSample, fract( lod ) );
	}
	vec3 getVolumeTransmissionRay( const in vec3 n, const in vec3 v, const in float thickness, const in float ior, const in mat4 modelMatrix ) {
		vec3 refractionVector = refract( - v, normalize( n ), 1.0 / ior );
		vec3 modelScale;
		modelScale.x = length( vec3( modelMatrix[ 0 ].xyz ) );
		modelScale.y = length( vec3( modelMatrix[ 1 ].xyz ) );
		modelScale.z = length( vec3( modelMatrix[ 2 ].xyz ) );
		return normalize( refractionVector ) * thickness * modelScale;
	}
	float applyIorToRoughness( const in float roughness, const in float ior ) {
		return roughness * clamp( ior * 2.0 - 2.0, 0.0, 1.0 );
	}
	vec4 getTransmissionSample( const in vec2 fragCoord, const in float roughness, const in float ior ) {
		float lod = log2( transmissionSamplerSize.x ) * applyIorToRoughness( roughness, ior );
		return textureBicubic( transmissionSamplerMap, fragCoord.xy, lod );
	}
	vec3 volumeAttenuation( const in float transmissionDistance, const in vec3 attenuationColor, const in float attenuationDistance ) {
		if ( isinf( attenuationDistance ) ) {
			return vec3( 1.0 );
		} else {
			vec3 attenuationCoefficient = -log( attenuationColor ) / attenuationDistance;
			vec3 transmittance = exp( - attenuationCoefficient * transmissionDistance );			return transmittance;
		}
	}
	vec4 getIBLVolumeRefraction( const in vec3 n, const in vec3 v, const in float roughness, const in vec3 diffuseColor,
		const in vec3 specularColor, const in float specularF90, const in vec3 position, const in mat4 modelMatrix,
		const in mat4 viewMatrix, const in mat4 projMatrix, const in float dispersion, const in float ior, const in float thickness,
		const in vec3 attenuationColor, const in float attenuationDistance ) {
		vec4 transmittedLight;
		vec3 transmittance;
		#ifdef USE_DISPERSION
			float halfSpread = ( ior - 1.0 ) * 0.025 * dispersion;
			vec3 iors = vec3( ior - halfSpread, ior, ior + halfSpread );
			for ( int i = 0; i < 3; i ++ ) {
				vec3 transmissionRay = getVolumeTransmissionRay( n, v, thickness, iors[ i ], modelMatrix );
				vec3 refractedRayExit = position + transmissionRay;
				vec4 ndcPos = projMatrix * viewMatrix * vec4( refractedRayExit, 1.0 );
				vec2 refractionCoords = ndcPos.xy / ndcPos.w;
				refractionCoords += 1.0;
				refractionCoords /= 2.0;
				vec4 transmissionSample = getTransmissionSample( refractionCoords, roughness, iors[ i ] );
				transmittedLight[ i ] = transmissionSample[ i ];
				transmittedLight.a += transmissionSample.a;
				transmittance[ i ] = diffuseColor[ i ] * volumeAttenuation( length( transmissionRay ), attenuationColor, attenuationDistance )[ i ];
			}
			transmittedLight.a /= 3.0;
		#else
			vec3 transmissionRay = getVolumeTransmissionRay( n, v, thickness, ior, modelMatrix );
			vec3 refractedRayExit = position + transmissionRay;
			vec4 ndcPos = projMatrix * viewMatrix * vec4( refractedRayExit, 1.0 );
			vec2 refractionCoords = ndcPos.xy / ndcPos.w;
			refractionCoords += 1.0;
			refractionCoords /= 2.0;
			transmittedLight = getTransmissionSample( refractionCoords, roughness, ior );
			transmittance = diffuseColor * volumeAttenuation( length( transmissionRay ), attenuationColor, attenuationDistance );
		#endif
		vec3 attenuatedColor = transmittance * transmittedLight.rgb;
		vec3 F = EnvironmentBRDF( n, v, specularColor, specularF90, roughness );
		float transmittanceFactor = ( transmittance.r + transmittance.g + transmittance.b ) / 3.0;
		return vec4( ( 1.0 - F ) * attenuatedColor, 1.0 - ( 1.0 - transmittedLight.a ) * transmittanceFactor );
	}
#endif`,uv_pars_fragment:`#if defined( USE_UV ) || defined( USE_ANISOTROPY )
	varying vec2 vUv;
#endif
#ifdef USE_MAP
	varying vec2 vMapUv;
#endif
#ifdef USE_ALPHAMAP
	varying vec2 vAlphaMapUv;
#endif
#ifdef USE_LIGHTMAP
	varying vec2 vLightMapUv;
#endif
#ifdef USE_AOMAP
	varying vec2 vAoMapUv;
#endif
#ifdef USE_BUMPMAP
	varying vec2 vBumpMapUv;
#endif
#ifdef USE_NORMALMAP
	varying vec2 vNormalMapUv;
#endif
#ifdef USE_EMISSIVEMAP
	varying vec2 vEmissiveMapUv;
#endif
#ifdef USE_METALNESSMAP
	varying vec2 vMetalnessMapUv;
#endif
#ifdef USE_ROUGHNESSMAP
	varying vec2 vRoughnessMapUv;
#endif
#ifdef USE_DIFFUSE_ROUGHNESSMAP
	varying vec2 vDiffuseRoughnessMapUv;
#endif
#ifdef USE_ANISOTROPYMAP
	varying vec2 vAnisotropyMapUv;
#endif
#ifdef USE_CLEARCOATMAP
	varying vec2 vClearcoatMapUv;
#endif
#ifdef USE_CLEARCOAT_NORMALMAP
	varying vec2 vClearcoatNormalMapUv;
#endif
#ifdef USE_CLEARCOAT_ROUGHNESSMAP
	varying vec2 vClearcoatRoughnessMapUv;
#endif
#ifdef USE_IRIDESCENCEMAP
	varying vec2 vIridescenceMapUv;
#endif
#ifdef USE_IRIDESCENCE_THICKNESSMAP
	varying vec2 vIridescenceThicknessMapUv;
#endif
#ifdef USE_SHEEN_COLORMAP
	varying vec2 vSheenColorMapUv;
#endif
#ifdef USE_SHEEN_ROUGHNESSMAP
	varying vec2 vSheenRoughnessMapUv;
#endif
#ifdef USE_SPECULARMAP
	varying vec2 vSpecularMapUv;
#endif
#ifdef USE_SPECULAR_COLORMAP
	varying vec2 vSpecularColorMapUv;
#endif
#ifdef USE_SPECULAR_INTENSITYMAP
	varying vec2 vSpecularIntensityMapUv;
#endif
#ifdef USE_TRANSMISSIONMAP
	uniform mat3 transmissionMapTransform;
	varying vec2 vTransmissionMapUv;
#endif
#ifdef USE_THICKNESSMAP
	uniform mat3 thicknessMapTransform;
	varying vec2 vThicknessMapUv;
#endif`,uv_pars_vertex:`#if defined( USE_UV ) || defined( USE_ANISOTROPY )
	varying vec2 vUv;
#endif
#ifdef USE_MAP
	uniform mat3 mapTransform;
	varying vec2 vMapUv;
#endif
#ifdef USE_ALPHAMAP
	uniform mat3 alphaMapTransform;
	varying vec2 vAlphaMapUv;
#endif
#ifdef USE_LIGHTMAP
	uniform mat3 lightMapTransform;
	varying vec2 vLightMapUv;
#endif
#ifdef USE_AOMAP
	uniform mat3 aoMapTransform;
	varying vec2 vAoMapUv;
#endif
#ifdef USE_BUMPMAP
	uniform mat3 bumpMapTransform;
	varying vec2 vBumpMapUv;
#endif
#ifdef USE_NORMALMAP
	uniform mat3 normalMapTransform;
	varying vec2 vNormalMapUv;
#endif
#ifdef USE_DISPLACEMENTMAP
	uniform mat3 displacementMapTransform;
	varying vec2 vDisplacementMapUv;
#endif
#ifdef USE_EMISSIVEMAP
	uniform mat3 emissiveMapTransform;
	varying vec2 vEmissiveMapUv;
#endif
#ifdef USE_METALNESSMAP
	uniform mat3 metalnessMapTransform;
	varying vec2 vMetalnessMapUv;
#endif
#ifdef USE_ROUGHNESSMAP
	uniform mat3 roughnessMapTransform;
	varying vec2 vRoughnessMapUv;
#endif
#ifdef USE_DIFFUSE_ROUGHNESSMAP
	uniform mat3 diffuseRoughnessMapTransform;
	varying vec2 vDiffuseRoughnessMapUv;
#endif
#ifdef USE_ANISOTROPYMAP
	uniform mat3 anisotropyMapTransform;
	varying vec2 vAnisotropyMapUv;
#endif
#ifdef USE_CLEARCOATMAP
	uniform mat3 clearcoatMapTransform;
	varying vec2 vClearcoatMapUv;
#endif
#ifdef USE_CLEARCOAT_NORMALMAP
	uniform mat3 clearcoatNormalMapTransform;
	varying vec2 vClearcoatNormalMapUv;
#endif
#ifdef USE_CLEARCOAT_ROUGHNESSMAP
	uniform mat3 clearcoatRoughnessMapTransform;
	varying vec2 vClearcoatRoughnessMapUv;
#endif
#ifdef USE_SHEEN_COLORMAP
	uniform mat3 sheenColorMapTransform;
	varying vec2 vSheenColorMapUv;
#endif
#ifdef USE_SHEEN_ROUGHNESSMAP
	uniform mat3 sheenRoughnessMapTransform;
	varying vec2 vSheenRoughnessMapUv;
#endif
#ifdef USE_IRIDESCENCEMAP
	uniform mat3 iridescenceMapTransform;
	varying vec2 vIridescenceMapUv;
#endif
#ifdef USE_IRIDESCENCE_THICKNESSMAP
	uniform mat3 iridescenceThicknessMapTransform;
	varying vec2 vIridescenceThicknessMapUv;
#endif
#ifdef USE_SPECULARMAP
	uniform mat3 specularMapTransform;
	varying vec2 vSpecularMapUv;
#endif
#ifdef USE_SPECULAR_COLORMAP
	uniform mat3 specularColorMapTransform;
	varying vec2 vSpecularColorMapUv;
#endif
#ifdef USE_SPECULAR_INTENSITYMAP
	uniform mat3 specularIntensityMapTransform;
	varying vec2 vSpecularIntensityMapUv;
#endif
#ifdef USE_TRANSMISSIONMAP
	uniform mat3 transmissionMapTransform;
	varying vec2 vTransmissionMapUv;
#endif
#ifdef USE_THICKNESSMAP
	uniform mat3 thicknessMapTransform;
	varying vec2 vThicknessMapUv;
#endif`,uv_vertex:`#if defined( USE_UV ) || defined( USE_ANISOTROPY )
	vUv = vec3( uv, 1 ).xy;
#endif
#ifdef USE_MAP
	vMapUv = ( mapTransform * vec3( MAP_UV, 1 ) ).xy;
#endif
#ifdef USE_ALPHAMAP
	vAlphaMapUv = ( alphaMapTransform * vec3( ALPHAMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_LIGHTMAP
	vLightMapUv = ( lightMapTransform * vec3( LIGHTMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_AOMAP
	vAoMapUv = ( aoMapTransform * vec3( AOMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_BUMPMAP
	vBumpMapUv = ( bumpMapTransform * vec3( BUMPMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_NORMALMAP
	vNormalMapUv = ( normalMapTransform * vec3( NORMALMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_DISPLACEMENTMAP
	vDisplacementMapUv = ( displacementMapTransform * vec3( DISPLACEMENTMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_EMISSIVEMAP
	vEmissiveMapUv = ( emissiveMapTransform * vec3( EMISSIVEMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_METALNESSMAP
	vMetalnessMapUv = ( metalnessMapTransform * vec3( METALNESSMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_ROUGHNESSMAP
	vRoughnessMapUv = ( roughnessMapTransform * vec3( ROUGHNESSMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_DIFFUSE_ROUGHNESSMAP
	vDiffuseRoughnessMapUv = ( diffuseRoughnessMapTransform * vec3( DIFFUSE_ROUGHNESSMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_ANISOTROPYMAP
	vAnisotropyMapUv = ( anisotropyMapTransform * vec3( ANISOTROPYMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_CLEARCOATMAP
	vClearcoatMapUv = ( clearcoatMapTransform * vec3( CLEARCOATMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_CLEARCOAT_NORMALMAP
	vClearcoatNormalMapUv = ( clearcoatNormalMapTransform * vec3( CLEARCOAT_NORMALMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_CLEARCOAT_ROUGHNESSMAP
	vClearcoatRoughnessMapUv = ( clearcoatRoughnessMapTransform * vec3( CLEARCOAT_ROUGHNESSMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_IRIDESCENCEMAP
	vIridescenceMapUv = ( iridescenceMapTransform * vec3( IRIDESCENCEMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_IRIDESCENCE_THICKNESSMAP
	vIridescenceThicknessMapUv = ( iridescenceThicknessMapTransform * vec3( IRIDESCENCE_THICKNESSMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_SHEEN_COLORMAP
	vSheenColorMapUv = ( sheenColorMapTransform * vec3( SHEEN_COLORMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_SHEEN_ROUGHNESSMAP
	vSheenRoughnessMapUv = ( sheenRoughnessMapTransform * vec3( SHEEN_ROUGHNESSMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_SPECULARMAP
	vSpecularMapUv = ( specularMapTransform * vec3( SPECULARMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_SPECULAR_COLORMAP
	vSpecularColorMapUv = ( specularColorMapTransform * vec3( SPECULAR_COLORMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_SPECULAR_INTENSITYMAP
	vSpecularIntensityMapUv = ( specularIntensityMapTransform * vec3( SPECULAR_INTENSITYMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_TRANSMISSIONMAP
	vTransmissionMapUv = ( transmissionMapTransform * vec3( TRANSMISSIONMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_THICKNESSMAP
	vThicknessMapUv = ( thicknessMapTransform * vec3( THICKNESSMAP_UV, 1 ) ).xy;
#endif`,worldpos_vertex:`#if defined( USE_ENVMAP ) || defined( DISTANCE ) || defined ( USE_SHADOWMAP ) || defined ( USE_TRANSMISSION ) || NUM_SPOT_LIGHT_COORDS > 0
	vec4 worldPosition = vec4( transformed, 1.0 );
	#ifdef USE_BATCHING
		worldPosition = batchingMatrix * worldPosition;
	#endif
	#ifdef USE_INSTANCING
		worldPosition = instanceMatrix * worldPosition;
	#endif
	worldPosition = modelMatrix * worldPosition;
#endif`,background_vert:`varying vec2 vUv;
uniform mat3 uvTransform;
void main() {
	vUv = ( uvTransform * vec3( uv, 1 ) ).xy;
	gl_Position = vec4( position.xy, 1.0, 1.0 );
}`,background_frag:`uniform sampler2D t2D;
uniform float backgroundIntensity;
varying vec2 vUv;
void main() {
	vec4 texColor = texture2D( t2D, vUv );
	#ifdef DECODE_VIDEO_TEXTURE
		texColor = vec4( mix( pow( texColor.rgb * 0.9478672986 + vec3( 0.0521327014 ), vec3( 2.4 ) ), texColor.rgb * 0.0773993808, vec3( lessThanEqual( texColor.rgb, vec3( 0.04045 ) ) ) ), texColor.w );
	#endif
	texColor.rgb *= backgroundIntensity;
	gl_FragColor = texColor;
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
}`,backgroundCube_vert:`varying vec3 vWorldDirection;
#include <common>
void main() {
	vWorldDirection = transformDirection( position, modelMatrix );
	#include <begin_vertex>
	#include <project_vertex>
	gl_Position.z = gl_Position.w;
}`,backgroundCube_frag:`uniform float backgroundBlurriness;
uniform float backgroundIntensity;
uniform mat3 backgroundRotation;
varying vec3 vWorldDirection;
#include <envmap_common_pars_fragment>
#ifndef ENVMAP_TYPE_PMREM
vec3 cubeDirection( int axis, float side, vec2 uv ) {
	vec3 d = vec3( 2.0 * uv - 1.0, side );
	return axis == 0 ? d.zxy : axis == 1 ? d.yzx : d;
}
vec4 sampleBlurred( vec3 direction ) {
	vec3 a = abs( direction );
	int axis = a.x > a.z && a.x > a.y ? 0 : a.z > a.y ? 2 : 1;
	vec3 d = direction / max( max( a.x, a.y ), a.z );
	float side = d[ axis ];
	vec2 uv = 0.5 * ( axis == 0 ? d.yz : axis == 1 ? d.zx : d.xy ) + 0.5;
	float size = float( textureSize( envMap, 0 ).x );
	vec2 p = uv * size - 0.5;
	vec2 i = floor( p );
	vec2 f = p - i;
	vec2 s1 = ( 1.0 + f * ( 3.0 + f * ( 3.0 - 2.0 * f ) ) ) / 6.0;
	vec2 s0 = 1.0 - s1;
	vec2 q = 1.0 - f;
	vec2 t0 = ( i + 0.5 - q * q * q / ( 6.0 * s0 ) ) / size;
	vec2 t1 = ( i + 1.5 + f * f * f / ( 6.0 * s1 ) ) / size;
	return mix(
		mix( textureCube( envMap, cubeDirection( axis, side, t0 ) ), textureCube( envMap, cubeDirection( axis, side, vec2( t1.x, t0.y ) ) ), s1.x ),
		mix( textureCube( envMap, cubeDirection( axis, side, vec2( t0.x, t1.y ) ) ), textureCube( envMap, cubeDirection( axis, side, t1 ) ), s1.x ),
		s1.y
	);
}
#endif
void main() {
	#ifdef ENVMAP_TYPE_PMREM
		vec4 texColor = textureLod( envMap, backgroundRotation * vWorldDirection, roughnessToMip( backgroundBlurriness ) );
	#else
		vec3 direction = backgroundRotation * vWorldDirection;
		vec4 texColor;
		if ( backgroundBlurriness > 0.0 ) {
			texColor = sampleBlurred( direction );
		} else {
			texColor = textureCube( envMap, direction );
		}
	#endif
	texColor.rgb *= backgroundIntensity;
	gl_FragColor = texColor;
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
}`,cube_vert:`varying vec3 vWorldDirection;
#include <common>
void main() {
	vWorldDirection = transformDirection( position, modelMatrix );
	#include <begin_vertex>
	#include <project_vertex>
	gl_Position.z = gl_Position.w;
}`,cube_frag:`uniform samplerCube tCube;
uniform float tFlip;
uniform float opacity;
varying vec3 vWorldDirection;
void main() {
	vec4 texColor = textureCube( tCube, vec3( tFlip * vWorldDirection.x, vWorldDirection.yz ) );
	gl_FragColor = texColor;
	gl_FragColor.a *= opacity;
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
}`,depth_vert:`#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <displacementmap_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
varying vec2 vHighPrecisionZW;
void main() {
	#include <uv_vertex>
	#include <batching_vertex>
	#include <skinbase_vertex>
	#include <morphinstance_vertex>
	#ifdef USE_DISPLACEMENTMAP
		#include <beginnormal_vertex>
		#include <morphnormal_vertex>
		#include <skinnormal_vertex>
	#endif
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	vHighPrecisionZW = gl_Position.zw;
}`,depth_frag:`#if DEPTH_PACKING == 3200
	uniform float opacity;
#endif
#include <common>
#include <packing>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
varying vec2 vHighPrecisionZW;
void main() {
	vec4 diffuseColor = vec4( 1.0 );
	#include <clipping_planes_fragment>
	#if DEPTH_PACKING == 3200
		diffuseColor.a = opacity;
	#endif
	#include <map_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	#include <logdepthbuf_fragment>
	#ifdef USE_REVERSED_DEPTH_BUFFER
		float fragCoordZ = vHighPrecisionZW[ 0 ] / vHighPrecisionZW[ 1 ];
	#else
		float fragCoordZ = 0.5 * vHighPrecisionZW[ 0 ] / vHighPrecisionZW[ 1 ] + 0.5;
	#endif
	#if DEPTH_PACKING == 3200
		gl_FragColor = vec4( vec3( 1.0 - fragCoordZ ), opacity );
	#elif DEPTH_PACKING == 3201
		gl_FragColor = packDepthToRGBA( fragCoordZ );
	#elif DEPTH_PACKING == 3202
		gl_FragColor = vec4( packDepthToRGB( fragCoordZ ), 1.0 );
	#elif DEPTH_PACKING == 3203
		gl_FragColor = vec4( packDepthToRG( fragCoordZ ), 0.0, 1.0 );
	#endif
}`,distance_vert:`#define DISTANCE
varying vec3 vWorldPosition;
#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <displacementmap_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <batching_vertex>
	#include <skinbase_vertex>
	#include <morphinstance_vertex>
	#ifdef USE_DISPLACEMENTMAP
		#include <beginnormal_vertex>
		#include <morphnormal_vertex>
		#include <skinnormal_vertex>
	#endif
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <worldpos_vertex>
	#include <clipping_planes_vertex>
	vWorldPosition = worldPosition.xyz;
}`,distance_frag:`#define DISTANCE
uniform vec3 referencePosition;
uniform float nearDistance;
uniform float farDistance;
varying vec3 vWorldPosition;
#include <common>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( 1.0 );
	#include <clipping_planes_fragment>
	#include <map_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	float dist = length( vWorldPosition - referencePosition );
	dist = ( dist - nearDistance ) / ( farDistance - nearDistance );
	dist = saturate( dist );
	gl_FragColor = vec4( dist, 0.0, 0.0, 1.0 );
}`,equirect_vert:`varying vec3 vWorldDirection;
#include <common>
void main() {
	vWorldDirection = transformDirection( position, modelMatrix );
	#include <begin_vertex>
	#include <project_vertex>
}`,equirect_frag:`uniform sampler2D tEquirect;
varying vec3 vWorldDirection;
#include <common>
void main() {
	vec3 direction = normalize( vWorldDirection );
	vec2 sampleUV = equirectUv( direction );
	gl_FragColor = texture2D( tEquirect, sampleUV );
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
}`,linedashed_vert:`uniform float scale;
attribute float lineDistance;
varying float vLineDistance;
#include <common>
#include <uv_pars_vertex>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <morphtarget_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	vLineDistance = scale * lineDistance;
	#include <uv_vertex>
	#include <color_vertex>
	#include <morphinstance_vertex>
	#include <morphcolor_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	#include <fog_vertex>
}`,linedashed_frag:`uniform vec3 diffuse;
uniform float opacity;
uniform float dashSize;
uniform float totalSize;
varying float vLineDistance;
#include <common>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <fog_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	if ( mod( vLineDistance, totalSize ) > dashSize ) {
		discard;
	}
	vec3 outgoingLight = vec3( 0.0 );
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <color_fragment>
	outgoingLight = diffuseColor.rgb;
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
}`,meshbasic_vert:`#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <envmap_pars_vertex>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <color_vertex>
	#include <morphinstance_vertex>
	#include <morphcolor_vertex>
	#include <batching_vertex>
	#if defined ( USE_ENVMAP ) || defined ( USE_SKINNING )
		#include <beginnormal_vertex>
		#include <morphnormal_vertex>
		#include <skinbase_vertex>
		#include <skinnormal_vertex>
		#include <defaultnormal_vertex>
	#endif
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	#include <worldpos_vertex>
	#include <envmap_vertex>
	#include <fog_vertex>
}`,meshbasic_frag:`uniform vec3 diffuse;
uniform float opacity;
#ifndef FLAT_SHADED
	varying vec3 vNormal;
#endif
#include <common>
#include <dithering_pars_fragment>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <aomap_pars_fragment>
#include <lightmap_pars_fragment>
#include <envmap_common_pars_fragment>
#include <envmap_pars_fragment>
#include <fog_pars_fragment>
#include <specularmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <color_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	#include <specularmap_fragment>
	ReflectedLight reflectedLight = ReflectedLight( vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ) );
	#ifdef USE_LIGHTMAP
		vec4 lightMapTexel = texture2D( lightMap, vLightMapUv );
		reflectedLight.indirectDiffuse += lightMapTexel.rgb * lightMapIntensity * RECIPROCAL_PI;
	#else
		reflectedLight.indirectDiffuse += vec3( 1.0 );
	#endif
	#include <aomap_fragment>
	reflectedLight.indirectDiffuse *= diffuseColor.rgb;
	vec3 outgoingLight = reflectedLight.indirectDiffuse;
	#include <envmap_fragment>
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
	#include <dithering_fragment>
}`,meshlambert_vert:`#define LAMBERT
varying vec3 vViewPosition;
#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <displacementmap_pars_vertex>
#include <envmap_pars_vertex>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <normal_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <shadowmap_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <color_vertex>
	#include <morphinstance_vertex>
	#include <morphcolor_vertex>
	#include <batching_vertex>
	#include <beginnormal_vertex>
	#include <morphnormal_vertex>
	#include <skinbase_vertex>
	#include <skinnormal_vertex>
	#include <defaultnormal_vertex>
	#include <normal_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	vViewPosition = - mvPosition.xyz;
	#include <worldpos_vertex>
	#include <envmap_vertex>
	#include <shadowmap_vertex>
	#include <fog_vertex>
}`,meshlambert_frag:`#define LAMBERT
uniform vec3 diffuse;
uniform vec3 emissive;
uniform float opacity;
#include <common>
#include <dithering_pars_fragment>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <aomap_pars_fragment>
#include <lightmap_pars_fragment>
#include <emissivemap_pars_fragment>
#include <envmap_common_pars_fragment>
#include <envmap_pars_fragment>
#include <envmap_physical_pars_fragment>
#include <fog_pars_fragment>
#include <bsdfs>
#include <lights_pars_begin>
#include <normal_pars_fragment>
#include <lights_lambert_pars_fragment>
#include <shadowmap_pars_fragment>
#include <bumpmap_pars_fragment>
#include <normalmap_pars_fragment>
#include <specularmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	ReflectedLight reflectedLight = ReflectedLight( vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ) );
	vec3 totalEmissiveRadiance = emissive;
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <color_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	#include <specularmap_fragment>
	#include <normal_fragment_begin>
	#include <normal_fragment_maps>
	#include <emissivemap_fragment>
	#include <lights_lambert_fragment>
	#include <lights_fragment_begin>
	#include <lights_fragment_maps>
	#include <lights_fragment_end>
	#include <aomap_fragment>
	vec3 outgoingLight = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse + totalEmissiveRadiance;
	#include <envmap_fragment>
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
	#include <dithering_fragment>
}`,meshmatcap_vert:`#define MATCAP
varying vec3 vViewPosition;
#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <color_pars_vertex>
#include <displacementmap_pars_vertex>
#include <fog_pars_vertex>
#include <normal_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <color_vertex>
	#include <morphinstance_vertex>
	#include <morphcolor_vertex>
	#include <batching_vertex>
	#include <beginnormal_vertex>
	#include <morphnormal_vertex>
	#include <skinbase_vertex>
	#include <skinnormal_vertex>
	#include <defaultnormal_vertex>
	#include <normal_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	#include <fog_vertex>
	vViewPosition = - mvPosition.xyz;
}`,meshmatcap_frag:`#define MATCAP
uniform vec3 diffuse;
uniform float opacity;
uniform sampler2D matcap;
varying vec3 vViewPosition;
#include <common>
#include <dithering_pars_fragment>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <fog_pars_fragment>
#include <normal_pars_fragment>
#include <bumpmap_pars_fragment>
#include <normalmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <color_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	#include <normal_fragment_begin>
	#include <normal_fragment_maps>
	vec3 viewDir = normalize( vViewPosition );
	vec3 x = normalize( vec3( viewDir.z, 0.0, - viewDir.x ) );
	vec3 y = cross( viewDir, x );
	vec2 uv = vec2( dot( x, normal ), dot( y, normal ) ) * 0.495 + 0.5;
	#ifdef USE_MATCAP
		vec4 matcapColor = texture2D( matcap, uv );
	#else
		vec4 matcapColor = vec4( vec3( mix( 0.2, 0.8, uv.y ) ), 1.0 );
	#endif
	vec3 outgoingLight = diffuseColor.rgb * matcapColor.rgb;
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
	#include <dithering_fragment>
}`,meshnormal_vert:`#define NORMAL
#if defined( FLAT_SHADED ) || defined( USE_BUMPMAP ) || defined( USE_NORMALMAP_TANGENTSPACE )
	varying vec3 vViewPosition;
#endif
#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <displacementmap_pars_vertex>
#include <normal_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <batching_vertex>
	#include <beginnormal_vertex>
	#include <morphinstance_vertex>
	#include <morphnormal_vertex>
	#include <skinbase_vertex>
	#include <skinnormal_vertex>
	#include <defaultnormal_vertex>
	#include <normal_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
#if defined( FLAT_SHADED ) || defined( USE_BUMPMAP ) || defined( USE_NORMALMAP_TANGENTSPACE )
	vViewPosition = - mvPosition.xyz;
#endif
}`,meshnormal_frag:`#define NORMAL
uniform float opacity;
#if defined( FLAT_SHADED ) || defined( USE_BUMPMAP ) || defined( USE_NORMALMAP_TANGENTSPACE )
	varying vec3 vViewPosition;
#endif
#include <uv_pars_fragment>
#include <normal_pars_fragment>
#include <bumpmap_pars_fragment>
#include <normalmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( 0.0, 0.0, 0.0, opacity );
	#include <clipping_planes_fragment>
	#include <logdepthbuf_fragment>
	#include <normal_fragment_begin>
	#include <normal_fragment_maps>
	gl_FragColor = vec4( normalize( normal ) * 0.5 + 0.5, diffuseColor.a );
	#ifdef OPAQUE
		gl_FragColor.a = 1.0;
	#endif
}`,meshphong_vert:`#define PHONG
varying vec3 vViewPosition;
#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <displacementmap_pars_vertex>
#include <envmap_pars_vertex>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <normal_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <shadowmap_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <color_vertex>
	#include <morphcolor_vertex>
	#include <batching_vertex>
	#include <beginnormal_vertex>
	#include <morphinstance_vertex>
	#include <morphnormal_vertex>
	#include <skinbase_vertex>
	#include <skinnormal_vertex>
	#include <defaultnormal_vertex>
	#include <normal_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	vViewPosition = - mvPosition.xyz;
	#include <worldpos_vertex>
	#include <envmap_vertex>
	#include <shadowmap_vertex>
	#include <fog_vertex>
}`,meshphong_frag:`#define PHONG
uniform vec3 diffuse;
uniform vec3 emissive;
uniform vec3 specular;
uniform float shininess;
uniform float opacity;
#include <common>
#include <dithering_pars_fragment>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <aomap_pars_fragment>
#include <lightmap_pars_fragment>
#include <emissivemap_pars_fragment>
#include <envmap_common_pars_fragment>
#include <envmap_pars_fragment>
#include <envmap_physical_pars_fragment>
#include <fog_pars_fragment>
#include <bsdfs>
#include <lights_pars_begin>
#include <normal_pars_fragment>
#include <lights_phong_pars_fragment>
#include <shadowmap_pars_fragment>
#include <bumpmap_pars_fragment>
#include <normalmap_pars_fragment>
#include <specularmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	ReflectedLight reflectedLight = ReflectedLight( vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ) );
	vec3 totalEmissiveRadiance = emissive;
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <color_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	#include <specularmap_fragment>
	#include <normal_fragment_begin>
	#include <normal_fragment_maps>
	#include <emissivemap_fragment>
	#include <lights_phong_fragment>
	#include <lights_fragment_begin>
	#include <lights_fragment_maps>
	#include <lights_fragment_end>
	#include <aomap_fragment>
	vec3 outgoingLight = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse + reflectedLight.directSpecular + reflectedLight.indirectSpecular + totalEmissiveRadiance;
	#include <envmap_fragment>
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
	#include <dithering_fragment>
}`,meshphysical_vert:`#define STANDARD
varying vec3 vViewPosition;
#ifdef USE_TRANSMISSION
	varying vec3 vWorldPosition;
#endif
#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <displacementmap_pars_vertex>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <normal_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <shadowmap_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <color_vertex>
	#include <morphinstance_vertex>
	#include <morphcolor_vertex>
	#include <batching_vertex>
	#include <beginnormal_vertex>
	#include <morphnormal_vertex>
	#include <skinbase_vertex>
	#include <skinnormal_vertex>
	#include <defaultnormal_vertex>
	#include <normal_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	vViewPosition = - mvPosition.xyz;
	#include <worldpos_vertex>
	#include <shadowmap_vertex>
	#include <fog_vertex>
#ifdef USE_TRANSMISSION
	vWorldPosition = worldPosition.xyz;
#endif
}`,meshphysical_frag:`#define STANDARD
#ifdef PHYSICAL
	#define IOR
	#define USE_SPECULAR
#endif
uniform vec3 diffuse;
uniform vec3 emissive;
uniform float roughness;
uniform float metalness;
uniform float opacity;
#ifdef IOR
	uniform float ior;
#endif
#ifdef USE_SPECULAR
	uniform float specularIntensity;
	uniform vec3 specularColor;
	#ifdef USE_SPECULAR_COLORMAP
		uniform sampler2D specularColorMap;
	#endif
	#ifdef USE_SPECULAR_INTENSITYMAP
		uniform sampler2D specularIntensityMap;
	#endif
#endif
#ifdef USE_CLEARCOAT
	uniform float clearcoat;
	uniform float clearcoatRoughness;
#endif
#ifdef USE_DIFFUSE_ROUGHNESS
	uniform float diffuseRoughness;
	#ifdef USE_DIFFUSE_ROUGHNESSMAP
		uniform sampler2D diffuseRoughnessMap;
	#endif
#endif
#ifdef USE_DISPERSION
	uniform float dispersion;
#endif
#ifdef USE_RETROREFLECTION
	uniform float retroreflectivity;
#endif
#ifdef USE_IRIDESCENCE
	uniform float iridescence;
	uniform float iridescenceIOR;
	uniform float iridescenceThicknessMinimum;
	uniform float iridescenceThicknessMaximum;
#endif
#ifdef USE_SHEEN
	uniform vec3 sheenColor;
	uniform float sheenRoughness;
	#ifdef USE_SHEEN_COLORMAP
		uniform sampler2D sheenColorMap;
	#endif
	#ifdef USE_SHEEN_ROUGHNESSMAP
		uniform sampler2D sheenRoughnessMap;
	#endif
#endif
#ifdef USE_ANISOTROPY
	uniform vec2 anisotropyVector;
	#ifdef USE_ANISOTROPYMAP
		uniform sampler2D anisotropyMap;
	#endif
#endif
varying vec3 vViewPosition;
#include <common>
#include <dithering_pars_fragment>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <aomap_pars_fragment>
#include <lightmap_pars_fragment>
#include <emissivemap_pars_fragment>
#include <iridescence_fragment>
#include <envmap_common_pars_fragment>
#include <envmap_physical_pars_fragment>
#include <fog_pars_fragment>
#include <lights_pars_begin>
#include <normal_pars_fragment>
#include <lights_physical_pars_fragment>
#include <transmission_pars_fragment>
#include <shadowmap_pars_fragment>
#include <bumpmap_pars_fragment>
#include <normalmap_pars_fragment>
#include <clearcoat_pars_fragment>
#include <iridescence_pars_fragment>
#include <roughnessmap_pars_fragment>
#include <metalnessmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	ReflectedLight reflectedLight = ReflectedLight( vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ) );
	vec3 totalEmissiveRadiance = emissive;
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <color_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	#include <roughnessmap_fragment>
	#include <metalnessmap_fragment>
	#include <normal_fragment_begin>
	#include <normal_fragment_maps>
	#include <clearcoat_normal_fragment_begin>
	#include <clearcoat_normal_fragment_maps>
	#include <emissivemap_fragment>
	#include <lights_physical_fragment>
	#include <lights_fragment_begin>
	#include <lights_fragment_maps>
	#include <lights_fragment_end>
	#include <aomap_fragment>
	vec3 totalDiffuse = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse;
	vec3 totalSpecular = reflectedLight.directSpecular + reflectedLight.indirectSpecular;
	#include <transmission_fragment>
	vec3 outgoingLight = totalDiffuse + totalSpecular + totalEmissiveRadiance;
	#ifdef USE_SHEEN
 
		outgoingLight = outgoingLight + sheenSpecularDirect + sheenSpecularIndirect;
 
 	#endif
	#ifdef USE_CLEARCOAT
		float dotNVcc = saturate( dot( geometryClearcoatNormal, geometryViewDir ) );
		vec3 Fcc = F_Schlick( material.clearcoatF0, material.clearcoatF90, dotNVcc );
		outgoingLight = outgoingLight * ( 1.0 - material.clearcoat * Fcc ) + ( clearcoatSpecularDirect + clearcoatSpecularIndirect ) * material.clearcoat;
	#endif
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
	#include <dithering_fragment>
}`,meshtoon_vert:`#define TOON
varying vec3 vViewPosition;
#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <displacementmap_pars_vertex>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <normal_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <shadowmap_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <color_vertex>
	#include <morphinstance_vertex>
	#include <morphcolor_vertex>
	#include <batching_vertex>
	#include <beginnormal_vertex>
	#include <morphnormal_vertex>
	#include <skinbase_vertex>
	#include <skinnormal_vertex>
	#include <defaultnormal_vertex>
	#include <normal_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	vViewPosition = - mvPosition.xyz;
	#include <worldpos_vertex>
	#include <shadowmap_vertex>
	#include <fog_vertex>
}`,meshtoon_frag:`#define TOON
uniform vec3 diffuse;
uniform vec3 emissive;
uniform float opacity;
#include <common>
#include <dithering_pars_fragment>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <aomap_pars_fragment>
#include <lightmap_pars_fragment>
#include <emissivemap_pars_fragment>
#include <gradientmap_pars_fragment>
#include <fog_pars_fragment>
#include <bsdfs>
#include <lights_pars_begin>
#include <normal_pars_fragment>
#include <lights_toon_pars_fragment>
#include <shadowmap_pars_fragment>
#include <bumpmap_pars_fragment>
#include <normalmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	ReflectedLight reflectedLight = ReflectedLight( vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ) );
	vec3 totalEmissiveRadiance = emissive;
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <color_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	#include <normal_fragment_begin>
	#include <normal_fragment_maps>
	#include <emissivemap_fragment>
	#include <lights_toon_fragment>
	#include <lights_fragment_begin>
	#include <lights_fragment_maps>
	#include <lights_fragment_end>
	#include <aomap_fragment>
	vec3 outgoingLight = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse + totalEmissiveRadiance;
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
	#include <dithering_fragment>
}`,points_vert:`uniform float size;
uniform float scale;
#include <common>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <morphtarget_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
#ifdef USE_POINTS_UV
	varying vec2 vUv;
	uniform mat3 uvTransform;
#endif
void main() {
	#ifdef USE_POINTS_UV
		vUv = ( uvTransform * vec3( uv, 1 ) ).xy;
	#endif
	#include <color_vertex>
	#include <morphinstance_vertex>
	#include <morphcolor_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <project_vertex>
	gl_PointSize = size;
	#ifdef USE_SIZEATTENUATION
		bool isPerspective = isPerspectiveMatrix( projectionMatrix );
		if ( isPerspective ) gl_PointSize *= ( scale / - mvPosition.z );
	#endif
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	#include <worldpos_vertex>
	#include <fog_vertex>
}`,points_frag:`uniform vec3 diffuse;
uniform float opacity;
#include <common>
#include <color_pars_fragment>
#include <map_particle_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <fog_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	vec3 outgoingLight = vec3( 0.0 );
	#include <logdepthbuf_fragment>
	#include <map_particle_fragment>
	#include <color_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	outgoingLight = diffuseColor.rgb;
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
}`,shadow_vert:`#include <common>
#include <batching_pars_vertex>
#include <fog_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <shadowmap_pars_vertex>
void main() {
	#include <batching_vertex>
	#include <beginnormal_vertex>
	#include <morphinstance_vertex>
	#include <morphnormal_vertex>
	#include <skinbase_vertex>
	#include <skinnormal_vertex>
	#include <defaultnormal_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <worldpos_vertex>
	#include <shadowmap_vertex>
	#include <fog_vertex>
}`,shadow_frag:`uniform vec3 color;
uniform float opacity;
#include <common>
#include <fog_pars_fragment>
#include <bsdfs>
#include <lights_pars_begin>
#include <logdepthbuf_pars_fragment>
#include <shadowmap_pars_fragment>
#include <shadowmask_pars_fragment>
void main() {
	#include <logdepthbuf_fragment>
	gl_FragColor = vec4( color, opacity * ( 1.0 - getShadowMask() ) );
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
}`,sprite_vert:`uniform float rotation;
uniform vec2 center;
#include <common>
#include <uv_pars_vertex>
#include <fog_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	vec4 mvPosition = modelViewMatrix[ 3 ];
	vec2 scale = vec2( length( modelMatrix[ 0 ].xyz ), length( modelMatrix[ 1 ].xyz ) );
	#ifndef USE_SIZEATTENUATION
		bool isPerspective = isPerspectiveMatrix( projectionMatrix );
		if ( isPerspective ) scale *= - mvPosition.z;
	#endif
	vec2 alignedPosition = ( position.xy - ( center - vec2( 0.5 ) ) ) * scale;
	vec2 rotatedPosition;
	rotatedPosition.x = cos( rotation ) * alignedPosition.x - sin( rotation ) * alignedPosition.y;
	rotatedPosition.y = sin( rotation ) * alignedPosition.x + cos( rotation ) * alignedPosition.y;
	mvPosition.xy += rotatedPosition;
	gl_Position = projectionMatrix * mvPosition;
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	#include <fog_vertex>
}`,sprite_frag:`uniform vec3 diffuse;
uniform float opacity;
#include <common>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <fog_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	vec3 outgoingLight = vec3( 0.0 );
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	outgoingLight = diffuseColor.rgb;
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
}`},ag=class extends Sa{constructor(e=1,t={}){super(e,e,t),this.isWebGLCubeRenderTarget=!0;let n={width:e,height:e,depth:1},r=[n,n,n,n,n,n];this.texture=new mf(r),this._setTextureOptions(t),this.texture.isRenderTargetTexture=!0}fromEquirectangularTexture(e,t){this.texture.type=t.type,this.texture.colorSpace=t.colorSpace,this.texture.generateMipmaps=t.generateMipmaps,this.texture.minFilter=t.minFilter,this.texture.magFilter=t.magFilter;let n={uniforms:{tEquirect:{value:null}},vertexShader:`

				varying vec3 vWorldDirection;

				vec3 transformDirection( in vec3 dir, in mat4 matrix ) {

					return normalize( ( matrix * vec4( dir, 0.0 ) ).xyz );

				}

				void main() {

					vWorldDirection = transformDirection( position, modelMatrix );

					#include <begin_vertex>
					#include <project_vertex>

				}
			`,fragmentShader:`

				uniform sampler2D tEquirect;

				varying vec3 vWorldDirection;

				#include <common>

				void main() {

					vec3 direction = normalize( vWorldDirection );

					vec2 sampleUV = equirectUv( direction );

					gl_FragColor = texture2D( tEquirect, sampleUV );

				}
			`},r=new vf(5,5,5),i=new ep({name:`CubemapFromEquirect`,uniforms:bf(n.uniforms),vertexShader:n.vertexShader,fragmentShader:n.fragmentShader,side:1,blending:0});i.uniforms.tEquirect.value=t;let a=new mu(r,i),o=t.minFilter;return t.minFilter===1008&&(t.minFilter=ft),new ph(1,10,this).update(e,a),t.minFilter=o,a.geometry.dispose(),a.material.dispose(),this}clear(e,t=!0,n=!0,r=!0){let i=e.getRenderTarget();for(let i=0;i<6;i++)e.setRenderTarget(this,i),e.clear(t,n,r);e.setRenderTarget(i)}},og=class{constructor(e,t){this._renderer=e,this._name=t,this._cubeCamera=new ph(1,10,null),this._boxMesh=new mu(new vf(5,5,5),null),this._cubemapMaterial=null,this._equirectMaterial=null}fromTexture(e,t){let n;return e.mapping===301||e.mapping===302?(this._cubemapMaterial===null&&(this._cubemapMaterial=ug(this._name)),n=this._cubemapMaterial,n.uniforms.flipEnvMap.value=e.isRenderTargetTexture===!1?-1:1):(this._equirectMaterial===null&&(this._equirectMaterial=lg(this._name)),n=this._equirectMaterial),n.uniforms.envMap.value=e,this.render(t,0,n),t}render(e,t,n){let r=this._boxMesh,i=this._cubeCamera;r.material=n,i.renderTarget=e,i.activeMipmapLevel=t;let a=e.width>>t;e.viewport.set(0,0,a,a),i.update(this._renderer,r),e.viewport.set(0,0,e.width,e.height)}compileCubemapShader(){this._cubemapMaterial===null&&(this._cubemapMaterial=ug(this._name),this._compileMaterial(this._cubemapMaterial))}compileEquirectangularShader(){this._equirectMaterial===null&&(this._equirectMaterial=lg(this._name),this._compileMaterial(this._equirectMaterial))}dispose(){this._cubemapMaterial!==null&&this._cubemapMaterial.dispose(),this._equirectMaterial!==null&&this._equirectMaterial.dispose(),this._boxMesh.geometry.dispose()}_compileMaterial(e){this._boxMesh.material=e,this._renderer.compile(this._boxMesh,this._cubeCamera.children[0])}};function sg(e,t,n){return new ag(e,{minFilter:mt,generateMipmaps:t,type:St,colorSpace:ii,depthBuffer:n})}function cg(e,t,n){return new ep({name:e,uniforms:t,vertexShader:K.cube_vert,fragmentShader:n,side:1,blending:0,depthTest:!1,depthWrite:!1})}function lg(e){return cg(e+`EquirectangularToCubemap`,{envMap:{value:null}},`

		varying vec3 vWorldDirection;

		uniform sampler2D envMap;

		#include <common>

		void main() {

			// Average four subpixel samples to preserve small, bright features.
			vec3 direction = normalize( vWorldDirection );
			vec3 dx = dFdx( direction ) * 0.25;
			vec3 dy = dFdy( direction ) * 0.25;

			vec3 color = textureLod( envMap, equirectUv( normalize( direction - dx - dy ) ), 0.0 ).rgb;
			color += textureLod( envMap, equirectUv( normalize( direction + dx - dy ) ), 0.0 ).rgb;
			color += textureLod( envMap, equirectUv( normalize( direction - dx + dy ) ), 0.0 ).rgb;
			color += textureLod( envMap, equirectUv( normalize( direction + dx + dy ) ), 0.0 ).rgb;
			gl_FragColor = vec4( color * 0.25, 1.0 );

		}
	`)}function ug(e){return cg(e+`CubemapToCubemap`,{envMap:{value:null},flipEnvMap:{value:-1}},`

		varying vec3 vWorldDirection;

		uniform samplerCube envMap;
		uniform float flipEnvMap;

		void main() {

			gl_FragColor = vec4( textureLod( envMap, vec3( flipEnvMap * vWorldDirection.x, vWorldDirection.yz ), 0.0 ).rgb, 1.0 );

		}
	`)}var dg=256,fg=256,pg=512,mg=class{constructor(e){this._cubeMapGenerator=new og(e,`BackgroundBlur`),this._sourceTarget=null,this._blurMaterial=null}fromTexture(e,t,n=null){let r=t*9-1,i=(r<0?Math.max(r+1,0):2**r)/64,a=Math.min(Math.max(Ti(6/i),16),dg),o=Math.min(2*a,fg),s=2/o,c=2/a,l=Math.max(Math.sqrt(Math.max(i*i-c*c/3-s*s/6,0)),.25*c);n!==null&&n.width!==a&&(n.dispose(),n=null),n===null&&(n=sg(a,!1,!1),n.texture.minFilter=ft);let u=this._getSourceTarget(e);this._blurMaterial===null&&(this._blurMaterial=cg(`BackgroundBlur`,{envMap:{value:null},falloff:{value:0},level:{value:0},sourceSize:{value:0},radius:{value:0}},`

		#include <common>

		uniform samplerCube envMap;
		uniform float falloff;
		uniform float level;
		uniform int sourceSize;
		uniform int radius;

		varying vec3 vWorldDirection;

		// The texels of a cube map get smaller towards the edges of a face.
		// Taps read a coarser level there, so that they do not skip texels.
		vec3 sampleSource( vec3 tap ) {

			vec3 a = abs( tap );

			float m = max( a.x, max( a.y, a.z ) );

			return textureLod( envMap, tap, m < 1.0 ? level - 2.0 * log2( m ) : level ).rgb;

		}

		void main() {

			vec3 direction = normalize( vWorldDirection );
			float spacing = 2.0 / float( sourceSize );
			vec3 color = vec3( 0.0 );
			float weightSum = 0.0;

			if ( radius > 0 ) {

				vec3 up = abs( direction.z ) < 0.999 ? vec3( 0.0, 0.0, 1.0 ) : vec3( 1.0, 0.0, 0.0 );
				vec3 tangent = normalize( cross( up, direction ) );
				vec3 bitangent = cross( direction, tangent );

				// Weight tangent-plane taps by angular Gaussian and solid angle.
				// Uniform bounds prevent loop unrolling.
				int radius2 = radius * radius;

				for ( int i = - radius; i <= radius; i ++ ) {

					int jMax = int( sqrt( float( radius2 - i * i ) + 0.5 ) );
					float ox = float( i ) * spacing;
					vec3 row = direction + ox * tangent;

					for ( int j = 0; j <= jMax; j ++ ) {

						float oy = float( j ) * spacing;
						float r2 = ox * ox + oy * oy;
						float theta = atan( sqrt( r2 ) );
						float invR = inversesqrt( 1.0 + r2 );
						float weight = exp( falloff * theta * theta ) * invR * invR * invR;
						vec3 dy = oy * bitangent;

						color += weight * sampleSource( row + dy );
						weightSum += weight;

						// Mirrored taps share Gaussian and solid angle weights.
						if ( j > 0 ) {

							color += weight * sampleSource( row - dy );
							weightSum += weight;

						}

					}

				}

			} else {

				// Wide blurs pair every texel of the source with its antipode.
				for ( int axis = 0; axis < 3; axis ++ ) {

					for ( int y = 0; y < sourceSize; y ++ ) {

						for ( int x = 0; x < sourceSize; x ++ ) {

							vec2 st = ( vec2( float( x ), float( y ) ) + 0.5 ) * spacing - 1.0;

							vec3 d = axis == 0 ? vec3( 1.0, st ) : axis == 1 ? vec3( st.x, 1.0, st.y ) : vec3( st, 1.0 );
							float r2 = dot( d, d );
							float solidAngle = inversesqrt( r2 * r2 * r2 );
							float theta = acos( clamp( dot( direction, d * inversesqrt( r2 ) ), - 1.0, 1.0 ) );
							float weight = exp( falloff * theta * theta ) * solidAngle;

							color += weight * textureLod( envMap, d, level ).rgb;
							weightSum += weight;

							theta = PI - theta;
							weight = exp( falloff * theta * theta ) * solidAngle;

							color += weight * textureLod( envMap, - d, level ).rgb;
							weightSum += weight;

						}

					}

				}

			}

			gl_FragColor = vec4( color / weightSum, 1.0 );

		}
	`));let d=this._blurMaterial.uniforms;return d.envMap.value=u.texture,d.falloff.value=-.5/(l*l),d.level.value=Math.log2(u.width/o),d.sourceSize.value=o,d.radius.value=a>16?Math.ceil(4*l/s):0,this._cubeMapGenerator.render(n,0,this._blurMaterial),n}dispose(){this._sourceTarget!==null&&this._sourceTarget.dispose(),this._blurMaterial!==null&&this._blurMaterial.dispose(),this._cubeMapGenerator.dispose()}_getSourceTarget(e){let t=e.image,n=e.mapping===301||e.mapping===302?t[0].width||t[0].image.width:t.width/8,r=Math.min(Math.max(Ti(n),fg),pg);return this._sourceTarget!==null&&this._sourceTarget.width!==r&&(this._sourceTarget.dispose(),this._sourceTarget=null),this._sourceTarget===null&&(this._sourceTarget=sg(r,!0,!1)),this._cubeMapGenerator.fromTexture(e,this._sourceTarget),this._sourceTarget}},q={common:{diffuse:{value:new G(0xffffff)},opacity:{value:1},map:{value:null},mapTransform:{value:new U},alphaMap:{value:null},alphaMapTransform:{value:new U},alphaTest:{value:0}},specularmap:{specularMap:{value:null},specularMapTransform:{value:new U}},envmap:{envMap:{value:null},envMapRotation:{value:new U},reflectivity:{value:1},ior:{value:1.5},refractionRatio:{value:.98},dfgLUT:{value:null}},aomap:{aoMap:{value:null},aoMapIntensity:{value:1},aoMapTransform:{value:new U}},lightmap:{lightMap:{value:null},lightMapIntensity:{value:1},lightMapTransform:{value:new U}},bumpmap:{bumpMap:{value:null},bumpMapTransform:{value:new U},bumpScale:{value:1}},normalmap:{normalMap:{value:null},normalMapTransform:{value:new U},normalScale:{value:new V(1,1)}},displacementmap:{displacementMap:{value:null},displacementMapTransform:{value:new U},displacementScale:{value:1},displacementBias:{value:0}},emissivemap:{emissiveMap:{value:null},emissiveMapTransform:{value:new U}},metalnessmap:{metalnessMap:{value:null},metalnessMapTransform:{value:new U}},roughnessmap:{roughnessMap:{value:null},roughnessMapTransform:{value:new U}},gradientmap:{gradientMap:{value:null}},fog:{fogDensity:{value:25e-5},fogNear:{value:1},fogFar:{value:2e3},fogColor:{value:new G(0xffffff)}},lights:{ambientLightColor:{value:[]},sunLights:{value:[],properties:{direction:{},color:{}}},sunLightShadows:{value:[],properties:{shadowIntensity:1,shadowBias:{},shadowNormalBias:{},shadowRadius:{},shadowMapSize:{}}},sunShadowMatrix:{value:[]},sunShadowCascade:{value:[]},directionalLights:{value:[],properties:{direction:{},color:{}}},directionalLightShadows:{value:[],properties:{shadowIntensity:1,shadowBias:{},shadowNormalBias:{},shadowRadius:{},shadowMapSize:{}}},directionalShadowMatrix:{value:[]},spotLights:{value:[],properties:{color:{},position:{},direction:{},distance:{},coneCos:{},penumbraCos:{},decay:{}}},spotLightShadows:{value:[],properties:{shadowIntensity:1,shadowBias:{},shadowNormalBias:{},shadowRadius:{},shadowMapSize:{}}},spotLightMap:{value:[]},spotLightMatrix:{value:[]},pointLights:{value:[],properties:{color:{},position:{},decay:{},distance:{}}},pointLightShadows:{value:[],properties:{shadowIntensity:1,shadowBias:{},shadowNormalBias:{},shadowRadius:{},shadowMapSize:{},shadowCameraNear:{},shadowCameraFar:{}}},pointShadowMatrix:{value:[]},hemisphereLights:{value:[],properties:{direction:{},skyColor:{},groundColor:{}}},rectAreaLights:{value:[],properties:{color:{},position:{},width:{},height:{}}},ltc_1:{value:null},ltc_2:{value:null},probesSH:{value:[]},probesMin:{value:[]},probesMax:{value:[]},probesResolution:{value:[]},probesIntensity:{value:[]}},points:{diffuse:{value:new G(0xffffff)},opacity:{value:1},size:{value:1},scale:{value:1},map:{value:null},alphaMap:{value:null},alphaMapTransform:{value:new U},alphaTest:{value:0},uvTransform:{value:new U}},sprite:{diffuse:{value:new G(0xffffff)},opacity:{value:1},center:{value:new V(.5,.5)},rotation:{value:0},map:{value:null},mapTransform:{value:new U},alphaMap:{value:null},alphaMapTransform:{value:new U},alphaTest:{value:0}}},hg={basic:{uniforms:t([q.common,q.specularmap,q.envmap,q.aomap,q.lightmap,q.fog]),vertexShader:K.meshbasic_vert,fragmentShader:K.meshbasic_frag},lambert:{uniforms:t([q.common,q.specularmap,q.envmap,q.aomap,q.lightmap,q.emissivemap,q.bumpmap,q.normalmap,q.displacementmap,q.fog,q.lights,{emissive:{value:new G(0)},envMapIntensity:{value:1}}]),vertexShader:K.meshlambert_vert,fragmentShader:K.meshlambert_frag},phong:{uniforms:t([q.common,q.specularmap,q.envmap,q.aomap,q.lightmap,q.emissivemap,q.bumpmap,q.normalmap,q.displacementmap,q.fog,q.lights,{emissive:{value:new G(0)},specular:{value:new G(1118481)},shininess:{value:30},envMapIntensity:{value:1}}]),vertexShader:K.meshphong_vert,fragmentShader:K.meshphong_frag},standard:{uniforms:t([q.common,q.envmap,q.aomap,q.lightmap,q.emissivemap,q.bumpmap,q.normalmap,q.displacementmap,q.roughnessmap,q.metalnessmap,q.fog,q.lights,{emissive:{value:new G(0)},roughness:{value:1},metalness:{value:0},envMapIntensity:{value:1}}]),vertexShader:K.meshphysical_vert,fragmentShader:K.meshphysical_frag},toon:{uniforms:t([q.common,q.aomap,q.lightmap,q.emissivemap,q.bumpmap,q.normalmap,q.displacementmap,q.gradientmap,q.fog,q.lights,{emissive:{value:new G(0)}}]),vertexShader:K.meshtoon_vert,fragmentShader:K.meshtoon_frag},matcap:{uniforms:t([q.common,q.bumpmap,q.normalmap,q.displacementmap,q.fog,{matcap:{value:null}}]),vertexShader:K.meshmatcap_vert,fragmentShader:K.meshmatcap_frag},points:{uniforms:t([q.points,q.fog]),vertexShader:K.points_vert,fragmentShader:K.points_frag},dashed:{uniforms:t([q.common,q.fog,{scale:{value:1},dashSize:{value:1},totalSize:{value:2}}]),vertexShader:K.linedashed_vert,fragmentShader:K.linedashed_frag},depth:{uniforms:t([q.common,q.displacementmap]),vertexShader:K.depth_vert,fragmentShader:K.depth_frag},normal:{uniforms:t([q.common,q.bumpmap,q.normalmap,q.displacementmap,{opacity:{value:1}}]),vertexShader:K.meshnormal_vert,fragmentShader:K.meshnormal_frag},sprite:{uniforms:t([q.sprite,q.fog]),vertexShader:K.sprite_vert,fragmentShader:K.sprite_frag},background:{uniforms:{uvTransform:{value:new U},t2D:{value:null},backgroundIntensity:{value:1}},vertexShader:K.background_vert,fragmentShader:K.background_frag},backgroundCube:{uniforms:{envMap:{value:null},backgroundBlurriness:{value:0},backgroundIntensity:{value:1},backgroundRotation:{value:new U}},vertexShader:K.backgroundCube_vert,fragmentShader:K.backgroundCube_frag},cube:{uniforms:{tCube:{value:null},tFlip:{value:-1},opacity:{value:1}},vertexShader:K.cube_vert,fragmentShader:K.cube_frag},equirect:{uniforms:{tEquirect:{value:null}},vertexShader:K.equirect_vert,fragmentShader:K.equirect_frag},distance:{uniforms:t([q.common,q.displacementmap,{referencePosition:{value:new H},nearDistance:{value:1},farDistance:{value:1e3}}]),vertexShader:K.distance_vert,fragmentShader:K.distance_frag},shadow:{uniforms:t([q.lights,q.fog,{color:{value:new G(0)},opacity:{value:1}}]),vertexShader:K.shadow_vert,fragmentShader:K.shadow_frag}};hg.physical={uniforms:t([hg.standard.uniforms,{clearcoat:{value:0},clearcoatMap:{value:null},clearcoatMapTransform:{value:new U},clearcoatNormalMap:{value:null},clearcoatNormalMapTransform:{value:new U},clearcoatNormalScale:{value:new V(1,1)},clearcoatRoughness:{value:0},clearcoatRoughnessMap:{value:null},clearcoatRoughnessMapTransform:{value:new U},diffuseRoughness:{value:0},diffuseRoughnessMap:{value:null},diffuseRoughnessMapTransform:{value:new U},dispersion:{value:0},retroreflectivity:{value:0},iridescence:{value:0},iridescenceMap:{value:null},iridescenceMapTransform:{value:new U},iridescenceIOR:{value:1.3},iridescenceThicknessMinimum:{value:100},iridescenceThicknessMaximum:{value:400},iridescenceThicknessMap:{value:null},iridescenceThicknessMapTransform:{value:new U},sheen:{value:0},sheenColor:{value:new G(0)},sheenColorMap:{value:null},sheenColorMapTransform:{value:new U},sheenRoughness:{value:1},sheenRoughnessMap:{value:null},sheenRoughnessMapTransform:{value:new U},transmission:{value:0},transmissionMap:{value:null},transmissionMapTransform:{value:new U},transmissionSamplerSize:{value:new V},transmissionSamplerMap:{value:null},thickness:{value:0},thicknessMap:{value:null},thicknessMapTransform:{value:new U},attenuationDistance:{value:0},attenuationColor:{value:new G(0)},specularColor:{value:new G(1,1,1)},specularColorMap:{value:null},specularColorMapTransform:{value:new U},specularIntensity:{value:1},specularIntensityMap:{value:null},specularIntensityMapTransform:{value:new U},anisotropyVector:{value:new V},anisotropyMap:{value:null},anisotropyMapTransform:{value:new U}}]),vertexShader:K.meshphysical_vert,fragmentShader:K.meshphysical_frag};var gg={r:0,b:0,g:0},_g=new W,vg=new U;vg.set(-1,0,0,0,1,0,0,0,1);function yg(e,t,n,r,i,a){let o=new G(0),s=i===!0?0:1,c,l,u=null,d=0,f=null,p=new WeakMap,m=null;function h(n){let r=n.isScene===!0?n.background:null;if(r&&r.isTexture){let i=r.mapping;r=(i===301||i===302||i===303||i===304)&&n.backgroundBlurriness>0&&r.isPMREMTexture===!1?function(t){let n=t.background,r=p.get(t);r===void 0&&(r={texture:null,version:0,blurriness:0,renderTarget:null,onTextureDispose:function(){r.texture.removeEventListener(`dispose`,r.onTextureDispose),r.texture=null,r.renderTarget.dispose(),r.renderTarget=null}},p.set(t,r));let i=t.backgroundBlurriness;if(r.texture!==n||r.version!==n.pmremVersion||r.blurriness!==i){let t=n.image;if(!(t&&(n.isCubeTexture===!0?t.length===6&&t.includes(void 0)===!1:t.height>0)))return null;m===null&&(m=new mg(e)),r.renderTarget=m.fromTexture(n,i,r.renderTarget),r.texture!==n&&(r.texture!==null&&r.texture.removeEventListener(`dispose`,r.onTextureDispose),n.addEventListener(`dispose`,r.onTextureDispose),r.texture=n),r.version=n.pmremVersion,r.blurriness=i}return r.renderTarget.texture}(n):t.get(r)}return r}function g(t,r){t.getRGB(gg,Cf(e)),n.buffers.color.setClear(gg.r,gg.g,gg.b,r,a)}return{getClearColor:function(){return o},setClearColor:function(e,t=1){o.set(e),s=t,g(o,s)},getClearAlpha:function(){return s},setClearAlpha:function(e){s=e,g(o,s)},render:function(t){let r=!1,i=h(t);i===null?g(o,s):i&&i.isColor&&(g(i,1),r=!0);let c=e.xr.getEnvironmentBlendMode();c===`additive`?n.buffers.color.setClear(0,0,0,1,a):c===`alpha-blend`&&n.buffers.color.setClear(0,0,0,0,a),(e.autoClear||r)&&(n.buffers.depth.setTest(!0),n.buffers.depth.setMask(!0),n.buffers.color.setMask(!0),e.clear(e.autoClearColor,e.autoClearDepth,e.autoClearStencil))},addToRenderList:function(t,n){let i=h(n);i&&i.isCubeTexture?(l===void 0&&(l=new mu(new vf(1,1,1),new ep({name:`BackgroundCubeMaterial`,uniforms:bf(hg.backgroundCube.uniforms),vertexShader:hg.backgroundCube.vertexShader,fragmentShader:hg.backgroundCube.fragmentShader,side:1,depthTest:!1,depthWrite:!1,fog:!1,allowOverride:!1})),l.geometry.deleteAttribute(`normal`),l.geometry.deleteAttribute(`uv`),l.onBeforeRender=function(e,t,n){this.matrixWorld.copyPosition(n.matrixWorld)},Object.defineProperty(l.material,"envMap",{get:function(){return this.uniforms.envMap.value}}),r.update(l)),l.material.uniforms.envMap.value=i,l.material.uniforms.backgroundBlurriness.value=n.backgroundBlurriness,l.material.uniforms.backgroundIntensity.value=n.backgroundIntensity,l.material.uniforms.backgroundRotation.value.setFromMatrix4(_g.makeRotationFromEuler(n.backgroundRotation)).transpose(),i.isRenderTargetTexture===!1&&l.material.uniforms.backgroundRotation.value.premultiply(vg),l.material.toneMapped=la.getTransfer(i.colorSpace)!==oi,(u!==i||d!==i.version||f!==e.toneMapping)&&(l.material.needsUpdate=!0,u=i,d=i.version,f=e.toneMapping),l.layers.enableAll(),t.unshift(l,l.geometry,l.material,0,0,null)):i&&i.isTexture&&(c===void 0&&(c=new mu(new yf(2,2),new ep({name:`BackgroundMaterial`,uniforms:bf(hg.background.uniforms),vertexShader:hg.background.vertexShader,fragmentShader:hg.background.fragmentShader,side:0,depthTest:!1,depthWrite:!1,fog:!1,allowOverride:!1})),c.geometry.deleteAttribute(`normal`),Object.defineProperty(c.material,"map",{get:function(){return this.uniforms.t2D.value}}),r.update(c)),c.material.uniforms.t2D.value=i,c.material.uniforms.backgroundIntensity.value=n.backgroundIntensity,c.material.toneMapped=la.getTransfer(i.colorSpace)!==oi,i.matrixAutoUpdate===!0&&i.updateMatrix(),c.material.uniforms.uvTransform.value.copy(i.matrix),(u!==i||d!==i.version||f!==e.toneMapping)&&(c.material.needsUpdate=!0,u=i,d=i.version,f=e.toneMapping),c.layers.enableAll(),t.unshift(c,c.geometry,c.material,0,0,null))},dispose:function(){l!==void 0&&(l.geometry.dispose(),l.material.dispose(),l=void 0),c!==void 0&&(c.geometry.dispose(),c.material.dispose(),c=void 0),p=new WeakMap,m!==null&&(m.dispose(),m=null)}}}function bg(e,t){let n=e.getParameter(e.MAX_VERTEX_ATTRIBS),r={},i=l(null),a=i,o=!1;function s(t){return e.bindVertexArray(t)}function c(t){return e.deleteVertexArray(t)}function l(e){let t=[],r=[],i=[];for(let e=0;e<n;e++)t[e]=0,r[e]=0,i[e]=0;return{geometry:null,program:null,wireframe:!1,newAttributes:t,enabledAttributes:r,attributeDivisors:i,object:e,attributes:{},index:null}}function u(){let e=a.newAttributes;for(let t=0,n=e.length;t<n;t++)e[t]=0}function d(e){f(e,0)}function f(t,n){let r=a.newAttributes,i=a.enabledAttributes,o=a.attributeDivisors;r[t]=1,i[t]===0&&(e.enableVertexAttribArray(t),i[t]=1),o[t]!==n&&(e.vertexAttribDivisor(t,n),o[t]=n)}function p(){let t=a.newAttributes,n=a.enabledAttributes;for(let r=0,i=n.length;r<i;r++)n[r]!==t[r]&&(e.disableVertexAttribArray(r),n[r]=0)}function m(t,n,r,i,a,o,s){s===!0?e.vertexAttribIPointer(t,n,r,a,o):e.vertexAttribPointer(t,n,r,i,a,o)}function h(){g(),o=!0,a!==i&&(a=i,s(a.object))}function g(){i.geometry=null,i.program=null,i.wireframe=!1}return{setup:function(n,i,c,h,g){let _=!1,v=function(t,n,i,a){let o=a.wireframe===!0,s=r[n.id];s===void 0&&(s={},r[n.id]=s);let c=t.isInstancedMesh===!0?t.id:0,u=s[c];u===void 0&&(u={},s[c]=u);let d=u[i.id];d===void 0&&(d={},u[i.id]=d);let f=d[o];return f===void 0&&(f=l(e.createVertexArray()),d[o]=f),f}(n,h,c,i);a!==v&&(a=v,s(a.object)),(_=function(e,t,n,r){let i=a.attributes,o=t.attributes,s=0,c=n.getAttributes();for(let t in c)if(c[t].location>=0){let n=i[t],r=o[t];if(r===void 0&&(t===`instanceMatrix`&&e.instanceMatrix&&(r=e.instanceMatrix),t===`instanceColor`&&e.instanceColor&&(r=e.instanceColor)),n===void 0||n.attribute!==r||r&&n.data!==r.data)return!0;s++}return a.attributesNum!==s||a.index!==r}(n,h,c,g))&&function(e,t,n,r){let i={},o=t.attributes,s=0,c=n.getAttributes();for(let t in c)if(c[t].location>=0){let n=o[t];n===void 0&&(t===`instanceMatrix`&&e.instanceMatrix&&(n=e.instanceMatrix),t===`instanceColor`&&e.instanceColor&&(n=e.instanceColor));let r={};r.attribute=n,n&&n.data&&(r.data=n.data),i[t]=r,s++}a.attributes=i,a.attributesNum=s,a.index=r}(n,h,c,g),g!==null&&t.update(g,e.ELEMENT_ARRAY_BUFFER),(_||o)&&(o=!1,function(n,r,i,a){u();let o=a.attributes,s=i.getAttributes(),c=r.defaultAttributeValues;for(let r in s){let i=s[r];if(i.location>=0){let s=o[r];if(s===void 0&&(r===`instanceMatrix`&&n.instanceMatrix&&(s=n.instanceMatrix),r===`instanceColor`&&n.instanceColor&&(s=n.instanceColor)),s!==void 0){let r=s.normalized,o=s.itemSize,c=t.get(s);if(c===void 0)continue;let l=c.buffer,u=c.type,p=c.bytesPerElement,h=u===e.INT||u===e.UNSIGNED_INT||s.gpuType===1013;if(s.isInterleavedBufferAttribute){let t=s.data,c=t.isInterleavedBuffer===!0?t.stride:t.itemSize,g=s.offset;if(t.isInstancedInterleavedBuffer||t.isInstancedBufferAttribute){for(let e=0;e<i.locationSize;e++)f(i.location+e,t.meshPerAttribute);n.isInstancedMesh!==!0&&a._maxInstanceCount===void 0&&(a._maxInstanceCount=t.meshPerAttribute*t.count)}else for(let e=0;e<i.locationSize;e++)d(i.location+e);e.bindBuffer(e.ARRAY_BUFFER,l);for(let e=0;e<i.locationSize;e++)m(i.location+e,o/i.locationSize,u,r,c*p,(g+o/i.locationSize*e)*p,h)}else{if(s.isInstancedBufferAttribute){for(let e=0;e<i.locationSize;e++)f(i.location+e,s.meshPerAttribute);n.isInstancedMesh!==!0&&a._maxInstanceCount===void 0&&(a._maxInstanceCount=s.meshPerAttribute*s.count)}else for(let e=0;e<i.locationSize;e++)d(i.location+e);e.bindBuffer(e.ARRAY_BUFFER,l);for(let e=0;e<i.locationSize;e++)m(i.location+e,o/i.locationSize,u,r,o*p,o/i.locationSize*e*p,h)}}else if(c!==void 0){let t=c[r];if(t!==void 0)switch(t.length){case 2:e.vertexAttrib2fv(i.location,t);break;case 3:e.vertexAttrib3fv(i.location,t);break;case 4:e.vertexAttrib4fv(i.location,t);break;default:e.vertexAttrib1fv(i.location,t)}}}}p()}(n,i,c,h),g!==null&&e.bindBuffer(e.ELEMENT_ARRAY_BUFFER,t.get(g).buffer))},reset:h,resetDefaultState:g,dispose:function(){h();for(let e in r){let t=r[e];for(let e in t){let n=t[e];for(let e in n){let t=n[e];for(let e in t)c(t[e].object),delete t[e];delete n[e]}}delete r[e]}},releaseStatesOfGeometry:function(e){if(r[e.id]===void 0)return;let t=r[e.id];for(let e in t){let n=t[e];for(let e in n){let t=n[e];for(let e in t)c(t[e].object),delete t[e];delete n[e]}}delete r[e.id]},releaseStatesOfObject:function(e){for(let t in r){let n=r[t],i=e.isInstancedMesh===!0?e.id:0,a=n[i];if(a!==void 0){for(let e in a){let t=a[e];for(let e in t)c(t[e].object),delete t[e];delete a[e]}delete n[i],Object.keys(n).length===0&&delete r[t]}}},releaseStatesOfProgram:function(e){for(let t in r){let n=r[t];for(let t in n){let r=n[t];if(r[e.id]===void 0)continue;let i=r[e.id];for(let e in i)c(i[e].object),delete i[e];delete r[e.id]}}},initAttributes:u,enableAttribute:d,disableUnusedAttributes:p}}function xg(e,t,n){let r;this.setMode=function(e){r=e},this.render=function(t,i){e.drawArrays(r,t,i),n.update(i,r,1)},this.renderInstances=function(t,i,a){a!==0&&(e.drawArraysInstanced(r,t,i,a),n.update(i,r,a))},this.renderMultiDraw=function(e,i,a){if(a===0)return;t.get(`WEBGL_multi_draw`).multiDrawArraysWEBGL(r,e,0,i,0,a);let o=0;for(let e=0;e<a;e++)o+=i[e];n.update(o,r,1)}}function Sg(e,t,n,r){let i;function a(t){if(t===`highp`){if(e.getShaderPrecisionFormat(e.VERTEX_SHADER,e.HIGH_FLOAT).precision>0&&e.getShaderPrecisionFormat(e.FRAGMENT_SHADER,e.HIGH_FLOAT).precision>0)return`highp`;t=`mediump`}return t===`mediump`&&e.getShaderPrecisionFormat(e.VERTEX_SHADER,e.MEDIUM_FLOAT).precision>0&&e.getShaderPrecisionFormat(e.FRAGMENT_SHADER,e.MEDIUM_FLOAT).precision>0?`mediump`:`lowp`}let o=n.precision===void 0?`highp`:n.precision,s=a(o);s!==o&&(R(`WebGLRenderer:`,o,`not supported, using`,s,`instead.`),o=s);let c=n.reversedDepthBuffer===!0&&t.has(`EXT_clip_control`),l=n.logarithmicDepthBuffer===!0&&c===!1;n.reversedDepthBuffer===!0&&c===!1&&R(`WebGLRenderer: Unable to use reversed depth buffer due to missing EXT_clip_control extension. Fallback to default depth buffer.`),n.logarithmicDepthBuffer===!0&&c===!0&&R(`WebGLRenderer: Logarithmic depth buffer is ignored when reversed depth buffer is enabled.`);let u=e.getParameter(e.MAX_TEXTURE_IMAGE_UNITS),d=e.getParameter(e.MAX_VERTEX_TEXTURE_IMAGE_UNITS),f=e.getParameter(e.MAX_TEXTURE_SIZE),p=e.getParameter(e.MAX_CUBE_MAP_TEXTURE_SIZE),m=e.getParameter(e.MAX_VERTEX_ATTRIBS),h=e.getParameter(e.MAX_VERTEX_UNIFORM_VECTORS),g=e.getParameter(e.MAX_VARYING_VECTORS),_=e.getParameter(e.MAX_FRAGMENT_UNIFORM_VECTORS),v=e.getParameter(e.MAX_SAMPLES),y=e.getParameter(e.SAMPLES);return{isWebGL2:!0,getMaxAnisotropy:function(){if(i!==void 0)return i;if(t.has(`EXT_texture_filter_anisotropic`)===!0){let n=t.get(`EXT_texture_filter_anisotropic`);i=e.getParameter(n.MAX_TEXTURE_MAX_ANISOTROPY_EXT)}else i=0;return i},getMaxPrecision:a,textureFormatReadable:function(t){return t===1023||r.convert(t)===e.getParameter(e.IMPLEMENTATION_COLOR_READ_FORMAT)},textureTypeReadable:function(n){let i=n===1016&&(t.has(`EXT_color_buffer_half_float`)||t.has(`EXT_color_buffer_float`));return!(n!==1009&&n!==1015&&!i&&r.convert(n)!==e.getParameter(e.IMPLEMENTATION_COLOR_READ_TYPE))},precision:o,logarithmicDepthBuffer:l,reversedDepthBuffer:c,maxTextures:u,maxVertexTextures:d,maxTextureSize:f,maxCubemapSize:p,maxAttributes:m,maxVertexUniforms:h,maxVaryings:g,maxFragmentUniforms:_,maxSamples:v,samples:y}}function Cg(e){let t=this,n=null,r=0,i=!1,a=!1,o=new hl,s=new U,c={value:null,needsUpdate:!1};this.uniform=c,this.numPlanes=0,this.numIntersection=0,this.init=function(e,t){let n=e.length!==0||t||r!==0||i;return i=t,r=e.length,n},this.beginShadows=function(){a=!0,l(null)},this.endShadows=function(){a=!1},this.setGlobalState=function(e,t){n=l(e,t,0)},this.setState=function(o,s,u){let d=o.clippingPlanes,f=o.clipIntersection,p=o.clipShadows,m=e.get(o);if(!i||d===null||d.length===0||a&&!p)a?l(null):(c.value!==n&&(c.value=n,c.needsUpdate=r>0),t.numPlanes=r,t.numIntersection=0);else{let e=a?0:r,t=e*4,i=m.clippingState||null;c.value=i,i=l(d,s,t,u);for(let e=0;e!==t;++e)i[e]=n[e];m.clippingState=i,this.numIntersection=f?this.numPlanes:0,this.numPlanes+=e}};function l(e,n,r,i){let a=e===null?0:e.length,l=null;if(a!==0){if(l=c.value,i!==!0||l===null){let t=r+a*4,i=n.matrixWorldInverse;s.getNormalMatrix(i),(l===null||l.length<t)&&(l=new Float32Array(t));for(let t=0,n=r;t!==a;++t,n+=4)o.copy(e[t]).applyMatrix4(i,s),o.normal.toArray(l,n),l[n+3]=o.constant}c.value=l,c.needsUpdate=!0}return t.numPlanes=a,t.numIntersection=0,l}}var wg=256,Tg=3,Eg=20,e_=256,t_=16,n_=3,r_=new H,i_=new G,a_=class e{constructor(e){this._renderer=e,this._cubeSize=0,this._sourceTarget=null,this._cubeMapGenerator=new og(e,`PMREM`),this._blurMaterial=null,this._ggxMaterial=null,this._integrationMaterial=null}fromScene(e,t=0,n=.1,r=100,i={}){let{size:a=256,position:o=r_}=i,s=this._renderer;this._setSize(a);let c=this._allocateTarget(),l=this._getSourceTarget(!0);t>0&&(l.texture.mipmapsAutoUpdate=!1);let u=s.autoClear,d=s.autoClearColor,f=s.autoClearDepth,p=s.autoClearStencil,m=e.background;s.autoClear=!0,s.autoClearColor=!0,s.autoClearDepth=!0,s.autoClearStencil=!0,m===null&&(e.background=s.getClearColor(i_));let h=new ph(n,r,l);return h.position.copy(o),h.update(s,e),s.autoClear=u,s.autoClearColor=d,s.autoClearDepth=f,s.autoClearStencil=p,e.background=m,t>0&&(l.texture.mipmapsAutoUpdate=!0,this._blur(c,t)),this._applyPMREM(c),c}fromEquirectangular(e,t=null){return this._fromTexture(e,t)}fromCubemap(e,t=null){return this._fromTexture(e,t)}compileCubemapShader(){this._cubeMapGenerator.compileCubemapShader()}compileEquirectangularShader(){this._cubeMapGenerator.compileEquirectangularShader()}dispose(){this._sourceTarget!==null&&this._sourceTarget.dispose(),this._blurMaterial!==null&&this._blurMaterial.dispose(),this._ggxMaterial!==null&&this._ggxMaterial.dispose(),this._integrationMaterial!==null&&this._integrationMaterial.dispose(),this._cubeMapGenerator.dispose()}static lodToRoughness(e,t){return t>0?1-Math.sqrt(1-e/t):0}_setSize(e){this._cubeSize=Math.max(wg,Ti(e))}_fromTexture(e,t){e.mapping===301||e.mapping===302?this._setSize(e.image.length===0?wg:e.image[0].width||e.image[0].image.width):this._setSize(e.image.width/4);let n=t||this._allocateTarget();return this._cubeMapGenerator.fromTexture(e,this._getSourceTarget()),this._applyPMREM(n),n}_allocateTarget(){let e=this._cubeSize,t=sg(e,!1,!1),n=Math.log2(e)-Tg;for(let r=0;r<=n;r++)t.texture.mipmaps.push({width:e>>r,height:e>>r});return t.texture.name=`PMREM`,t.texture.isPMREMTexture=!0,t}_getSourceTarget(e=!1){let t=this._cubeSize,n=this._sourceTarget;return(n===null||n.width!==t||e&&n.depthBuffer===!1)&&(n!==null&&n.dispose(),this._sourceTarget=sg(t,!0,e)),this._sourceTarget}_applyPMREM(t){this._ggxMaterial===null&&(this._ggxMaterial=cg(`PMREMGGXConvolution`,{envMap:{value:null},roughness:{value:0},lodBias:{value:0}},`

		#define GGX_SAMPLES ${e_}u

		varying vec3 vWorldDirection;

		uniform samplerCube envMap;
		uniform float roughness;
		uniform float lodBias;

		#include <common>

		// Van der Corput radical inverse
		float radicalInverse_VdC( uint bits ) {

			bits = ( bits << 16u ) | ( bits >> 16u );
			bits = ( ( bits & 0x55555555u ) << 1u ) | ( ( bits & 0xAAAAAAAAu ) >> 1u );
			bits = ( ( bits & 0x33333333u ) << 2u ) | ( ( bits & 0xCCCCCCCCu ) >> 2u );
			bits = ( ( bits & 0x0F0F0F0Fu ) << 4u ) | ( ( bits & 0xF0F0F0F0u ) >> 4u );
			bits = ( ( bits & 0x00FF00FFu ) << 8u ) | ( ( bits & 0xFF00FF00u ) >> 8u );
			return float( bits ) * 2.3283064365386963e-10; // / 0x100000000

		}

		// Hammersley sequence
		vec2 hammersley( uint i, uint N ) {

			return vec2( float( i ) / float( N ), radicalInverse_VdC( i ) );

		}

		void main() {

			vec3 N = normalize( vWorldDirection );

			// For very low roughness, just sample the environment directly
			if ( roughness < 0.001 ) {

				gl_FragColor = vec4( textureLod( envMap, N, 0.0 ).rgb, 1.0 );
				return;

			}

			float alpha = roughness * roughness;
			float alpha2 = alpha * alpha;

			// Tangent space basis for VNDF sampling
			vec3 up = abs( N.z ) < 0.999 ? vec3( 0.0, 0.0, 1.0 ) : vec3( 1.0, 0.0, 0.0 );
			vec3 tangent = normalize( cross( up, N ) );
			vec3 bitangent = cross( N, tangent );

			vec3 prefilteredColor = vec3( 0.0 );
			float totalWeight = 0.0;

			for ( uint i = 0u; i < GGX_SAMPLES; i ++ ) {

				vec2 Xi = hammersley( i, GGX_SAMPLES );

				// With V = N, sample the reflected direction directly.
				float invQ = 1.0 / ( 1.0 - Xi.x + alpha2 * Xi.x );
				float NdotL = ( 1.0 - Xi.x - alpha2 * Xi.x ) * invQ;

				if ( NdotL > 0.0 ) {

					float phi = 2.0 * PI * Xi.y;
					float sinTheta = 2.0 * alpha * sqrt( Xi.x * ( 1.0 - Xi.x ) ) * invQ;
					vec3 L = N * NdotL + ( tangent * cos( phi ) + bitangent * sin( phi ) ) * sinTheta;

					// Match the source mip to the sample's solid angle. The terms
					// independent of the sample are precomputed in lodBias.
					float d = alpha2 * invQ;
					float lod = max( log2( d ) + lodBias, 0.0 );

					// Weight by NdotL for the split-sum approximation
					prefilteredColor += textureLod( envMap, L, lod ).rgb * NdotL;
					totalWeight += NdotL;

				}

			}

			gl_FragColor = vec4( prefilteredColor / totalWeight, 1.0 );

		}
	`),this._integrationMaterial=cg(`PMREMGGXIntegration`,{envMap:{value:null},roughness:{value:0},sourceLod:{value:0},sourceSize:{value:t_}},`

		varying vec3 vWorldDirection;

		uniform samplerCube envMap;
		uniform float roughness;
		uniform float sourceLod;
		uniform int sourceSize;

		void main() {

			vec3 N = normalize( vWorldDirection );

			float alpha = roughness * roughness;
			float alpha2 = alpha * alpha;

			float texelSize = 2.0 / float( sourceSize );

			vec3 prefilteredColor = vec3( 0.0 );
			float totalWeight = 0.0;

			// Pair opposite texels: only the one in N's hemisphere contributes.
			for ( int face = 0; face < 3; face ++ ) {

				for ( int y = 0; y < sourceSize; y ++ ) {

					for ( int x = 0; x < sourceSize; x ++ ) {

						vec2 uv = ( vec2( x, y ) + 0.5 ) * texelSize - 1.0;
						vec3 texelDirection = face == 0 ? vec3( 1.0, uv ) : ( face == 1 ? vec3( uv.x, 1.0, uv.y ) : vec3( uv, 1.0 ) );

						float invDistance = inversesqrt( 1.0 + dot( uv, uv ) );
						float NdotL = dot( N, texelDirection );
						texelDirection *= NdotL < 0.0 ? - 1.0 : 1.0;
						NdotL = abs( NdotL ) * invDistance;

						// With V = N, NdotH squared is ( 1 + NdotL ) / 2. Common factors
						// in the GGX distribution and texel solid angle cancel when normalized.
						float d = 1.0 + alpha2 + ( alpha2 - 1.0 ) * NdotL;
						float weight = NdotL * invDistance * invDistance * invDistance / ( d * d );

						prefilteredColor += textureLod( envMap, texelDirection, sourceLod ).rgb * weight;
						totalWeight += weight;

					}

				}

			}

			gl_FragColor = vec4( prefilteredColor / totalWeight, 1.0 );

		}
	`));let n=this._cubeSize,r=t.texture.mipmaps.length-1,i=this._ggxMaterial.uniforms;i.envMap.value=this._sourceTarget.texture;let a=this._integrationMaterial.uniforms;a.envMap.value=this._sourceTarget.texture,a.sourceLod.value=Math.log2(n/t_);for(let o=0;o<=r;o++){let s=e.lodToRoughness(o,r);if(o>r-n_)a.roughness.value=s,this._cubeMapGenerator.render(t,o,this._integrationMaterial);else{let e=s>0?Math.log2(n)+.5*Math.log2(6/(e_*s**4))+.5:0;i.roughness.value=s,i.lodBias.value=e,this._cubeMapGenerator.render(t,o,this._ggxMaterial)}}}_blur(e,t){this._blurMaterial===null&&(this._blurMaterial=cg(`PMREMSphericalGaussianBlur`,{envMap:{value:null},sigma:{value:0}},`

		#define SAMPLES ${Eg}
		#define GOLDEN_ANGLE 2.39996322973

		varying vec3 vWorldDirection;

		uniform samplerCube envMap;
		uniform float sigma;

		#include <common>

		void main() {

			vec3 outputDirection = normalize( vWorldDirection );

			vec3 up = abs( outputDirection.z ) < 0.999 ? vec3( 0.0, 0.0, 1.0 ) : vec3( 1.0, 0.0, 0.0 );
			vec3 tangent = normalize( cross( up, outputDirection ) );
			vec3 bitangent = cross( outputDirection, tangent );

			// Truncate the kernel at three standard deviations or at the antipode.
			float thetaMax = min( 3.0 * sigma, PI );
			float truncation = 1.0 - exp( - 0.5 * thetaMax * thetaMax / ( sigma * sigma ) );

			vec3 accumColor = vec3( 0.0 );
			float accumWeight = 0.0;

			for ( int i = 0; i < SAMPLES; i ++ ) {

				// Stratified inverse-CDF sampling of the Gaussian, placed on a golden-angle spiral.
				float stratum = ( float( i ) + 0.5 ) / float( SAMPLES );
				float theta = sigma * sqrt( - 2.0 * log( 1.0 - stratum * truncation ) );
				float phi = float( i ) * GOLDEN_ANGLE;

				vec3 offset = cos( phi ) * tangent + sin( phi ) * bitangent;
				vec3 sampleDirection = cos( theta ) * outputDirection + sin( theta ) * offset;

				// Correct the planar sample density to solid angle.
				float weight = sin( theta ) / theta;

				accumColor += weight * textureLod( envMap, sampleDirection, 0.0 ).rgb;
				accumWeight += weight;

			}

			gl_FragColor = vec4( accumColor / accumWeight, 1.0 );

		}
	`));let n=this._blurMaterial,r=n.uniforms,i=this._sourceTarget;r.sigma.value=Math.min(t,Math.PI)/Math.SQRT2,r.envMap.value=i.texture,this._cubeMapGenerator.render(e,0,n),r.envMap.value=e.texture,this._cubeMapGenerator.render(i,0,n)}};function o_(e){let t=new WeakMap,n=new WeakMap,r=null;function i(e,t){return t===303?e.mapping=301:t===304&&(e.mapping=302),e}function a(e){let n=e.target;n.removeEventListener(`dispose`,a);let r=t.get(n);r!==void 0&&(t.delete(n),r.dispose())}function o(e){let t=e.target;t.removeEventListener(`dispose`,o);let r=n.get(t);r!==void 0&&(n.delete(t),r.dispose())}return{get:function(s,c=!1){return s==null?null:c?function(t){if(t&&t.isTexture&&t.isPMREMTexture!==!0){let i=t.mapping,a=i===303||i===304,s=i===301||i===302;if(a||s){let i=n.get(t),c=i===void 0?0:i.texture.pmremVersion;if(t.isRenderTargetTexture&&t.pmremVersion!==c)return r===null&&(r=new a_(e)),i=a?r.fromEquirectangular(t,i):r.fromCubemap(t,i),i.texture.pmremVersion=t.pmremVersion,n.set(t,i),i.texture;if(i!==void 0)return i.texture;{let c=t.image;return a&&c&&c.height>0||s&&c&&function(e){let t=0;for(let n=0;n<6;n++)e[n]!==void 0&&t++;return t===6}(c)?(r===null&&(r=new a_(e)),i=a?r.fromEquirectangular(t):r.fromCubemap(t),i.texture.pmremVersion=t.pmremVersion,n.set(t,i),t.addEventListener(`dispose`,o),i.texture):null}}}return t}(s):function(n){if(n&&n.isTexture){let r=n.mapping;if(r===303||r===304){if(t.has(n))return i(t.get(n).texture,n.mapping);{let r=n.image;if(r&&r.height>0){let o=new ag(r.height);return o.fromEquirectangularTexture(e,n),t.set(n,o),n.addEventListener(`dispose`,a),i(o.texture,n.mapping)}return null}}}return n}(s)},dispose:function(){t=new WeakMap,n=new WeakMap,r!==null&&(r.dispose(),r=null)}}}function s_(e){let t={};function n(n){if(t[n]!==void 0)return t[n];let r=e.getExtension(n);return t[n]=r,r}return{has:function(e){return n(e)!==null},init:function(){n(`EXT_color_buffer_float`),n(`WEBGL_clip_cull_distance`),n(`OES_texture_float_linear`),n(`EXT_color_buffer_half_float`),n(`WEBGL_multisampled_render_to_texture`),n(`WEBGL_render_shared_exponent`)},get:function(e){let t=n(e);return t===null&&hi(`WebGLRenderer: `+e+` extension not supported.`),t}}}function c_(e,t,n,r){let i={},a=new WeakMap,o=new FinalizationRegistry(e=>delete i[e]);function s(e){c(e.target)}function c(e){e.index!==null&&t.remove(e.index);for(let n in e.attributes)t.remove(e.attributes[n]);e.removeEventListener(`dispose`,s),delete i[e.id],o.unregister(e);let c=a.get(e);c&&(t.remove(c),a.delete(e)),r.releaseStatesOfGeometry(e),e.isInstancedBufferGeometry===!0&&delete e._maxInstanceCount,n.memory.geometries--}function l(e){let n=e.index,r=e.attributes.position,i=0;if(r===void 0)return;let o=n===null?r.count-1:n.count,s=new(r.count>=65535?yc:vc)(Math.ceil(o/3)*6,1),c=s.array;if(n!==null){let e=n.array;i=n.version;for(let t=0,n=0;t<o;t+=3){let r=e[t+0],i=e[t+1],a=e[t+2];c[n++]=r,c[n++]=i,c[n++]=i,c[n++]=a,c[n++]=a,c[n++]=r}}else{i=r.version;for(let e=0,t=0;e<o;e+=3){let n=e+0,r=e+1,i=e+2;c[t++]=n,c[t++]=r,c[t++]=r,c[t++]=i,c[t++]=i,c[t++]=n}}s.version=i;let l=a.get(e);l&&t.remove(l),a.set(e,s)}return{get:function(e,t){return i[t.id]===void 0&&(t.addEventListener(`dispose`,s),i[t.id]=new WeakRef(t),o.register(t,t.id,t),n.memory.geometries++),t},update:function(n){let r=n.attributes;for(let n in r)t.update(r[n],e.ARRAY_BUFFER)},getWireframeAttribute:function(e){let t=a.get(e);if(t){let n=e.index;n!==null&&t.version<n.version&&l(e)}else l(e);return a.get(e)},dispose:function(){for(let e in i){let t=i[e].deref();t!==void 0&&c(t)}}}}function l_(e,t,n){let r,i,a;this.setMode=function(e){r=e},this.setIndex=function(e){i=e.type,a=e.bytesPerElement},this.render=function(t,o){e.drawElements(r,o,i,t*a),n.update(o,r,1)},this.renderInstances=function(t,o,s){s!==0&&(e.drawElementsInstanced(r,o,i,t*a,s),n.update(o,r,s))},this.renderMultiDraw=function(e,a,o){if(o===0)return;t.get(`WEBGL_multi_draw`).multiDrawElementsWEBGL(r,a,0,i,e,0,o);let s=0;for(let e=0;e<o;e++)s+=a[e];n.update(s,r,1)}}function u_(e){let t={geometries:0,textures:0},n={frame:0,calls:0,triangles:0,points:0,lines:0};return{memory:t,render:n,programs:null,autoReset:!0,reset:function(){n.calls=0,n.triangles=0,n.points=0,n.lines=0},update:function(t,r,i){switch(n.calls++,r){case e.TRIANGLES:n.triangles+=t/3*i;break;case e.LINES:n.lines+=t/2*i;break;case e.LINE_STRIP:n.lines+=i*(t-1);break;case e.LINE_LOOP:n.lines+=i*t;break;case e.POINTS:n.points+=i*t;break;default:z(`WebGLInfo: Unknown draw mode:`,r)}}}}function d_(e,t,n){let r=new WeakMap,i=new ba;return{update:function(a,o,s){let c=a.morphTargetInfluences,l=o.morphAttributes.position||o.morphAttributes.normal||o.morphAttributes.color,u=l===void 0?0:l.length,d=r.get(o);if(d===void 0||d.count!==u){d!==void 0&&d.texture.dispose();let e=o.morphAttributes.position!==void 0,n=o.morphAttributes.normal!==void 0,a=o.morphAttributes.color!==void 0,s=o.morphAttributes.position||[],c=o.morphAttributes.normal||[],l=o.morphAttributes.color||[],f=0;e===!0&&(f=1),n===!0&&(f=2),a===!0&&(f=3);let p=o.attributes.position.count*f,m=1;p>t.maxTextureSize&&(m=Math.ceil(p/t.maxTextureSize),p=t.maxTextureSize);let h=new Float32Array(p*m*4*u),g=new Ca(h,p,m,u);g.type=xt,g.needsUpdate=!0;let _=f*4;for(let t=0;t<u;t++){let r=s[t],o=c[t],u=l[t],d=p*m*4*t;for(let t=0;t<r.count;t++){let s=t*_;e===!0&&(i.fromBufferAttribute(r,t),h[d+s+0]=i.x,h[d+s+1]=i.y,h[d+s+2]=i.z,h[d+s+3]=0),n===!0&&(i.fromBufferAttribute(o,t),h[d+s+4]=i.x,h[d+s+5]=i.y,h[d+s+6]=i.z,h[d+s+7]=0),a===!0&&(i.fromBufferAttribute(u,t),h[d+s+8]=i.x,h[d+s+9]=i.y,h[d+s+10]=i.z,h[d+s+11]=u.itemSize===4?i.w:1)}}function v(){g.dispose(),r.delete(o),o.removeEventListener(`dispose`,v)}d={count:u,texture:g,size:new V(p,m)},r.set(o,d),o.addEventListener(`dispose`,v)}if(a.isInstancedMesh===!0&&a.morphTexture!==null)s.getUniforms().setValue(e,`morphTexture`,a.morphTexture,n);else{let t=0;for(let e=0;e<c.length;e++)t+=c[e];let n=o.morphTargetsRelative?1:1-t;s.getUniforms().setValue(e,`morphTargetBaseInfluence`,n),s.getUniforms().setValue(e,`morphTargetInfluences`,c)}s.getUniforms().setValue(e,`morphTargetsTexture`,d.texture,n),s.getUniforms().setValue(e,`morphTargetsTextureSize`,d.size)}}}function f_(e,t,n,r,i){let a=new WeakMap;function o(e){let t=e.target;t.removeEventListener(`dispose`,o),r.releaseStatesOfObject(t),n.remove(t.instanceMatrix),t.instanceColor!==null&&n.remove(t.instanceColor)}return{update:function(r){let s=i.render.frame,c=r.geometry,l=t.get(r,c);if(a.get(l)!==s&&(t.update(l),a.set(l,s)),r.isInstancedMesh&&(r.hasEventListener(`dispose`,o)===!1&&r.addEventListener(`dispose`,o),a.get(r)!==s&&(n.update(r.instanceMatrix,e.ARRAY_BUFFER),r.instanceColor!==null&&n.update(r.instanceColor,e.ARRAY_BUFFER),a.set(r,s))),r.isSkinnedMesh){let e=r.skeleton;a.get(e)!==s&&(e.update(),a.set(e,s))}return l},dispose:function(){a=new WeakMap}}}var p_={1:`LINEAR_TONE_MAPPING`,2:`REINHARD_TONE_MAPPING`,3:`CINEON_TONE_MAPPING`,4:`ACES_FILMIC_TONE_MAPPING`,6:`AGX_TONE_MAPPING`,7:`NEUTRAL_TONE_MAPPING`,5:`CUSTOM_TONE_MAPPING`};function m_(e,t,n,r,i,a){let o=new Sa(t,n,{type:e,depthBuffer:i,stencilBuffer:a,samples:r?4:0,storeMultisampledDepthBuffer:!1,storeMultisampledStencilBuffer:!1,resolveDepthBuffer:!1,resolveStencilBuffer:!1}),s=null,c=null,l=null,u=new sl;u.setAttribute(`position`,new bc([-1,3,0,-1,-1,0,3,-1,0],3)),u.setAttribute(`uv`,new bc([0,2,0,0,2,0],2));let d=new tp({uniforms:{tDiffuse:{value:null}},vertexShader:`
			precision highp float;

			uniform mat4 modelViewMatrix;
			uniform mat4 projectionMatrix;

			attribute vec3 position;
			attribute vec2 uv;

			varying vec2 vUv;

			void main() {
				vUv = uv;
				gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 );
			}`,fragmentShader:`
			precision highp float;

			uniform sampler2D tDiffuse;

			varying vec2 vUv;

			#include <tonemapping_pars_fragment>
			#include <colorspace_pars_fragment>

			void main() {
				gl_FragColor = texture2D( tDiffuse, vUv );

				#ifdef LINEAR_TONE_MAPPING
					gl_FragColor.rgb = LinearToneMapping( gl_FragColor.rgb );
				#elif defined( REINHARD_TONE_MAPPING )
					gl_FragColor.rgb = ReinhardToneMapping( gl_FragColor.rgb );
				#elif defined( CINEON_TONE_MAPPING )
					gl_FragColor.rgb = CineonToneMapping( gl_FragColor.rgb );
				#elif defined( ACES_FILMIC_TONE_MAPPING )
					gl_FragColor.rgb = ACESFilmicToneMapping( gl_FragColor.rgb );
				#elif defined( AGX_TONE_MAPPING )
					gl_FragColor.rgb = AgXToneMapping( gl_FragColor.rgb );
				#elif defined( NEUTRAL_TONE_MAPPING )
					gl_FragColor.rgb = NeutralToneMapping( gl_FragColor.rgb );
				#elif defined( CUSTOM_TONE_MAPPING )
					gl_FragColor.rgb = CustomToneMapping( gl_FragColor.rgb );
				#endif

				#ifdef SRGB_TRANSFER
					gl_FragColor = sRGBTransferOETF( gl_FragColor );
				#endif
			}`,depthTest:!1,depthWrite:!1}),f=new mu(u,d),p=new ih(-1,1,1,-1,0,1),m=null,h=null,g=!1,_,v=null,y=[],b=!1,x=performance.now();this.setSize=function(e,t){o.setSize(e,t),s!==null&&s.setSize(e,t),c!==null&&c.setSize(e,t);for(let n=0;n<y.length;n++){let r=y[n];r.setSize&&r.setSize(e,t)}},this.setEffects=function(e){y=e,b=y.length>0&&y[0].isRenderPass===!0;let t=o.width,n=o.height;y.length>0&&s===null&&(s=new Sa(t,n,{type:St,depthBuffer:!1,stencilBuffer:!1}),c=new Sa(t,n,{type:St,depthBuffer:!1,stencilBuffer:!1}));let r=i===!0&&y.some(e=>e.needsDepthTexture===!0);r!==(o.depthTexture!==null)&&(r===!0&&l===null&&(l=new hf(t,n),a===!0&&(l.format=on,l.type=Tt)),o.dispose(),o.depthTexture=r?l:null,o.resolveDepthBuffer=r,o.storeMultisampledDepthBuffer=r);for(let e=0;e<y.length;e++){let i=y[e];i.setSize&&i.setSize(t,n),r&&i.needsDepthTexture===!0&&i.setDepthTexture&&i.setDepthTexture(l)}},this.begin=function(e,t){if(g||e.toneMapping===0&&y.length===0)return!1;if(v=t,t!==null){let e=t.width,n=t.height;(o.width!==e||o.height!==n)&&this.setSize(e,n)}return b===!1&&e.setRenderTarget(o),_=e.toneMapping,e.toneMapping=0,!0},this.hasRenderPass=function(){return b},this.end=function(e){e.toneMapping=_,g=!0;let t=performance.now(),n=(t-x)/1e3;x=t;let r=o,i=s;for(let t=0;t<y.length;t++){let a=y[t];a.enabled!==!1&&(a.render(e,i,r,n),a.needsSwap!==!1&&(r=i,i=i===s?c:s))}if(m!==e.outputColorSpace||h!==e.toneMapping){m=e.outputColorSpace,h=e.toneMapping,d.defines={},la.getTransfer(m)===`srgb`&&(d.defines.SRGB_TRANSFER=``);let t=p_[h];t&&(d.defines[t]=``),d.needsUpdate=!0}d.uniforms.tDiffuse.value=r.texture,e.setRenderTarget(v),e.render(f,p),v=null,g=!1},this.isCompositing=function(){return g},this.dispose=function(){o.dispose(),s!==null&&s.dispose(),c!==null&&c.dispose(),l!==null&&l.dispose(),u.dispose(),d.dispose()}}var h_=new ya,g_=new hf(1,1),__=new gf(1),v_=new Ca,y_=new wa,b_=new mf,x_=[],S_=[],C_=new Float32Array(16),w_=new Float32Array(9),T_=new Float32Array(4);function E_(e,t,n){let r=e[0];if(r<=0||r>0)return e;let i=t*n,a=x_[i];if(a===void 0&&(a=new Float32Array(i),x_[i]=a),t!==0){r.toArray(a,0);for(let r=1,i=0;r!==t;++r)i+=n,e[r].toArray(a,i)}return a}function e1(e,t){if(e.length!==t.length)return!1;for(let n=0,r=e.length;n<r;n++)if(e[n]!==t[n])return!1;return!0}function t1(e,t){for(let n=0,r=t.length;n<r;n++)e[n]=t[n]}function n1(e,t){let n=S_[t];n===void 0&&(n=new Int32Array(t),S_[t]=n);for(let r=0;r!==t;++r)n[r]=e.allocateTextureUnit();return n}function r1(e,t){let n=this.cache;n[0]!==t&&(e.uniform1f(this.addr,t),n[0]=t)}function i1(e,t){let n=this.cache;if(t.x!==void 0)(n[0]!==t.x||n[1]!==t.y)&&(e.uniform2f(this.addr,t.x,t.y),n[0]=t.x,n[1]=t.y);else{if(e1(n,t))return;e.uniform2fv(this.addr,t),t1(n,t)}}function a1(e,t){let n=this.cache;if(t.x!==void 0)(n[0]!==t.x||n[1]!==t.y||n[2]!==t.z)&&(e.uniform3f(this.addr,t.x,t.y,t.z),n[0]=t.x,n[1]=t.y,n[2]=t.z);else if(t.r!==void 0)(n[0]!==t.r||n[1]!==t.g||n[2]!==t.b)&&(e.uniform3f(this.addr,t.r,t.g,t.b),n[0]=t.r,n[1]=t.g,n[2]=t.b);else{if(e1(n,t))return;e.uniform3fv(this.addr,t),t1(n,t)}}function o1(e,t){let n=this.cache;if(t.x!==void 0)(n[0]!==t.x||n[1]!==t.y||n[2]!==t.z||n[3]!==t.w)&&(e.uniform4f(this.addr,t.x,t.y,t.z,t.w),n[0]=t.x,n[1]=t.y,n[2]=t.z,n[3]=t.w);else{if(e1(n,t))return;e.uniform4fv(this.addr,t),t1(n,t)}}function s1(e,t){let n=this.cache,r=t.elements;if(r===void 0){if(e1(n,t))return;e.uniformMatrix2fv(this.addr,!1,t),t1(n,t)}else{if(e1(n,r))return;T_.set(r),e.uniformMatrix2fv(this.addr,!1,T_),t1(n,r)}}function c1(e,t){let n=this.cache,r=t.elements;if(r===void 0){if(e1(n,t))return;e.uniformMatrix3fv(this.addr,!1,t),t1(n,t)}else{if(e1(n,r))return;w_.set(r),e.uniformMatrix3fv(this.addr,!1,w_),t1(n,r)}}function l1(e,t){let n=this.cache,r=t.elements;if(r===void 0){if(e1(n,t))return;e.uniformMatrix4fv(this.addr,!1,t),t1(n,t)}else{if(e1(n,r))return;C_.set(r),e.uniformMatrix4fv(this.addr,!1,C_),t1(n,r)}}function u1(e,t){let n=this.cache;t=Number(t),n[0]!==t&&(e.uniform1i(this.addr,t),n[0]=t)}function d1(e,t){let n=this.cache;if(t.x!==void 0)(n[0]!==t.x||n[1]!==t.y)&&(e.uniform2i(this.addr,t.x,t.y),n[0]=t.x,n[1]=t.y);else{if(e1(n,t))return;e.uniform2iv(this.addr,t),t1(n,t)}}function f1(e,t){let n=this.cache;if(t.x!==void 0)(n[0]!==t.x||n[1]!==t.y||n[2]!==t.z)&&(e.uniform3i(this.addr,t.x,t.y,t.z),n[0]=t.x,n[1]=t.y,n[2]=t.z);else{if(e1(n,t))return;e.uniform3iv(this.addr,t),t1(n,t)}}function p1(e,t){let n=this.cache;if(t.x!==void 0)(n[0]!==t.x||n[1]!==t.y||n[2]!==t.z||n[3]!==t.w)&&(e.uniform4i(this.addr,t.x,t.y,t.z,t.w),n[0]=t.x,n[1]=t.y,n[2]=t.z,n[3]=t.w);else{if(e1(n,t))return;e.uniform4iv(this.addr,t),t1(n,t)}}function m1(e,t){let n=this.cache;n[0]!==t&&(e.uniform1ui(this.addr,t),n[0]=t)}function h1(e,t){let n=this.cache;if(t.x!==void 0)(n[0]!==t.x||n[1]!==t.y)&&(e.uniform2ui(this.addr,t.x,t.y),n[0]=t.x,n[1]=t.y);else{if(e1(n,t))return;e.uniform2uiv(this.addr,t),t1(n,t)}}function g1(e,t){let n=this.cache;if(t.x!==void 0)(n[0]!==t.x||n[1]!==t.y||n[2]!==t.z)&&(e.uniform3ui(this.addr,t.x,t.y,t.z),n[0]=t.x,n[1]=t.y,n[2]=t.z);else{if(e1(n,t))return;e.uniform3uiv(this.addr,t),t1(n,t)}}function _1(e,t){let n=this.cache;if(t.x!==void 0)(n[0]!==t.x||n[1]!==t.y||n[2]!==t.z||n[3]!==t.w)&&(e.uniform4ui(this.addr,t.x,t.y,t.z,t.w),n[0]=t.x,n[1]=t.y,n[2]=t.z,n[3]=t.w);else{if(e1(n,t))return;e.uniform4uiv(this.addr,t),t1(n,t)}}function v1(e){return e.version===0&&(e.compareFunction=519,e.needsUpdate=!0),e}function y1(e,t,n){let r=this.cache,i=n.allocateTextureUnit(),a;r[0]!==i&&(e.uniform1i(this.addr,i),r[0]=i),a=this.type===e.SAMPLER_2D_SHADOW?v1(g_):h_,n.setTexture2D(t||a,i)}function b1(e,t,n){let r=this.cache,i=n.allocateTextureUnit();r[0]!==i&&(e.uniform1i(this.addr,i),r[0]=i),n.setTexture3D(t||y_,i)}function x1(e,t,n){let r=this.cache,i=n.allocateTextureUnit(),a;r[0]!==i&&(e.uniform1i(this.addr,i),r[0]=i),a=this.type===e.SAMPLER_CUBE_SHADOW?v1(__):b_,n.setTextureCube(t||a,i)}function S1(e,t,n){let r=this.cache,i=n.allocateTextureUnit();r[0]!==i&&(e.uniform1i(this.addr,i),r[0]=i),n.setTexture2DArray(t||v_,i)}function C1(e,t){e.uniform1fv(this.addr,t)}function w1(e,t){let n=E_(t,this.size,2);e.uniform2fv(this.addr,n)}function T1(e,t){let n=E_(t,this.size,3);e.uniform3fv(this.addr,n)}function E1(e,t){let n=E_(t,this.size,4);e.uniform4fv(this.addr,n)}function e0(e,t){let n=E_(t,this.size,4);e.uniformMatrix2fv(this.addr,!1,n)}function t0(e,t){let n=E_(t,this.size,9);e.uniformMatrix3fv(this.addr,!1,n)}function n0(e,t){let n=E_(t,this.size,16);e.uniformMatrix4fv(this.addr,!1,n)}function r0(e,t){e.uniform1iv(this.addr,t)}function i0(e,t){e.uniform2iv(this.addr,t)}function a0(e,t){e.uniform3iv(this.addr,t)}function o0(e,t){e.uniform4iv(this.addr,t)}function s0(e,t){e.uniform1uiv(this.addr,t)}function c0(e,t){e.uniform2uiv(this.addr,t)}function l0(e,t){e.uniform3uiv(this.addr,t)}function u0(e,t){e.uniform4uiv(this.addr,t)}function d0(e,t,n){let r=this.cache,i=t.length,a=n1(n,i),o;e1(r,a)||(e.uniform1iv(this.addr,a),t1(r,a)),o=this.type===e.SAMPLER_2D_SHADOW?v1(g_):h_;for(let e=0;e!==i;++e)n.setTexture2D(t[e]||o,a[e])}function f0(e,t,n){let r=this.cache,i=t.length,a=n1(n,i);e1(r,a)||(e.uniform1iv(this.addr,a),t1(r,a));for(let e=0;e!==i;++e)n.setTexture3D(t[e]||y_,a[e])}function p0(e,t,n){let r=this.cache,i=t.length,a=n1(n,i),o;e1(r,a)||(e.uniform1iv(this.addr,a),t1(r,a)),o=this.type===e.SAMPLER_CUBE_SHADOW?v1(__):b_;for(let e=0;e!==i;++e)n.setTextureCube(t[e]||o,a[e])}function m0(e,t,n){let r=this.cache,i=t.length,a=n1(n,i);e1(r,a)||(e.uniform1iv(this.addr,a),t1(r,a));for(let e=0;e!==i;++e)n.setTexture2DArray(t[e]||v_,a[e])}var h0=class{constructor(e,t,n){this.id=e,this.addr=n,this.cache=[],this.type=t.type,this.setValue=function(e){switch(e){case 5126:return r1;case 35664:return i1;case 35665:return a1;case 35666:return o1;case 35674:return s1;case 35675:return c1;case 35676:return l1;case 5124:case 35670:return u1;case 35667:case 35671:return d1;case 35668:case 35672:return f1;case 35669:case 35673:return p1;case 5125:return m1;case 36294:return h1;case 36295:return g1;case 36296:return _1;case 35678:case 36198:case 36298:case 36306:case 35682:return y1;case 35679:case 36299:case 36307:return b1;case 35680:case 36300:case 36308:case 36293:return x1;case 36289:case 36303:case 36311:case 36292:return S1}}(t.type)}},g0=class{constructor(e,t,n){this.id=e,this.addr=n,this.cache=[],this.type=t.type,this.size=t.size,this.setValue=function(e){switch(e){case 5126:return C1;case 35664:return w1;case 35665:return T1;case 35666:return E1;case 35674:return e0;case 35675:return t0;case 35676:return n0;case 5124:case 35670:return r0;case 35667:case 35671:return i0;case 35668:case 35672:return a0;case 35669:case 35673:return o0;case 5125:return s0;case 36294:return c0;case 36295:return l0;case 36296:return u0;case 35678:case 36198:case 36298:case 36306:case 35682:return d0;case 35679:case 36299:case 36307:return f0;case 35680:case 36300:case 36308:case 36293:return p0;case 36289:case 36303:case 36311:case 36292:return m0}}(t.type)}},_0=class{constructor(e){this.id=e,this.seq=[],this.map={}}setValue(e,t,n){let r=this.seq;for(let i=0,a=r.length;i!==a;++i){let a=r[i];a.setValue(e,t[a.id],n)}}},v0=/(\w+)(\])?(\[|\.)?/g;function y0(e,t){e.seq.push(t),e.map[t.id]=t}function b0(e,t,n){let r=e.name,i=r.length;for(v0.lastIndex=0;;){let a=v0.exec(r),o=v0.lastIndex,s=a[1],c=a[2]===`]`,l=a[3];if(c&&(s|=0),l===void 0||l===`[`&&o+2===i){y0(n,l===void 0?new h0(s,e,t):new g0(s,e,t));break}{let e=n.map[s];e===void 0&&(e=new _0(s),y0(n,e)),n=e}}}var x0=class{constructor(e,t){this.seq=[],this.map={};let n=e.getProgramParameter(t,e.ACTIVE_UNIFORMS);for(let r=0;r<n;++r){let n=e.getActiveUniform(t,r);b0(n,e.getUniformLocation(t,n.name),this)}let r=[],i=[];for(let t of this.seq)t.type===e.SAMPLER_2D_SHADOW||t.type===e.SAMPLER_CUBE_SHADOW||t.type===e.SAMPLER_2D_ARRAY_SHADOW?r.push(t):i.push(t);r.length>0&&(this.seq=r.concat(i))}setValue(e,t,n,r){let i=this.map[t];i!==void 0&&i.setValue(e,n,r)}setOptional(e,t,n){let r=t[n];r!==void 0&&this.setValue(e,n,r)}static upload(e,t,n,r){for(let i=0,a=t.length;i!==a;++i){let a=t[i],o=n[a.id];o.needsUpdate!==!1&&a.setValue(e,o.value,r)}}static seqWithValue(e,t){let n=[];for(let r=0,i=e.length;r!==i;++r){let i=e[r];i.id in t&&n.push(i)}return n}};function S0(e,t,n){let r=e.createShader(t);return e.shaderSource(r,n),e.compileShader(r),r}var C0=37297,w0=0,T0=new U;function E0(e,t,n){let r=e.getShaderParameter(t,e.COMPILE_STATUS),i=(e.getShaderInfoLog(t)||``).trim();if(r&&i===``)return``;let a=/ERROR: 0:(\d+)/.exec(i);if(a){let r=parseInt(a[1]);return n.toUpperCase()+`

`+i+`

`+function(e,t){let n=e.split(`
`),r=[],i=Math.max(t-6,0),a=Math.min(t+6,n.length);for(let e=i;e<a;e++){let i=e+1;r.push(`${i===t?`>`:` `} ${i}: ${n[e]}`)}return r.join(`
`)}(e.getShaderSource(t),r)}return i}var ev={1:`Linear`,2:`Reinhard`,3:`Cineon`,4:`ACESFilmic`,6:`AgX`,7:`Neutral`,5:`Custom`},tv=new H;function nv(e){return e!==``}function rv(e,t){let n=t.numSpotLightShadows+t.numSpotLightMaps-t.numSpotLightShadowsWithMaps;return e.replace(/NUM_SUN_LIGHTS/g,t.numSunLights).replace(/NUM_DIR_LIGHTS/g,t.numDirLights).replace(/NUM_SPOT_LIGHTS/g,t.numSpotLights).replace(/NUM_SPOT_LIGHT_MAPS/g,t.numSpotLightMaps).replace(/NUM_SPOT_LIGHT_COORDS/g,n).replace(/NUM_RECT_AREA_LIGHTS/g,t.numRectAreaLights).replace(/NUM_POINT_LIGHTS/g,t.numPointLights).replace(/NUM_HEMI_LIGHTS/g,t.numHemiLights).replace(/NUM_SUN_LIGHT_SHADOWS/g,t.numSunLightShadows).replace(/NUM_DIR_LIGHT_SHADOWS/g,t.numDirLightShadows).replace(/NUM_SPOT_LIGHT_SHADOWS_WITH_MAPS/g,t.numSpotLightShadowsWithMaps).replace(/NUM_SPOT_LIGHT_SHADOWS/g,t.numSpotLightShadows).replace(/NUM_POINT_LIGHT_SHADOWS/g,t.numPointLightShadows).replace(/NUM_LIGHT_PROBE_GRIDS/g,t.numLightProbeGrids)}function iv(e,t){return e.replace(/NUM_CLIPPING_PLANES/g,t.numClippingPlanes).replace(/UNION_CLIPPING_PLANES/g,t.numClippingPlanes-t.numClipIntersection)}var av=/^[ \t]*#include +<([\w\d./]+)>/gm;function ov(e){return e.replace(av,sv)}function sv(e,t){let n=K[t];if(n===void 0)throw Error(`THREE.WebGLProgram: Can not resolve #include <`+t+`>`);return ov(n)}var cv=/#pragma unroll_loop_start\s+for\s*\(\s*int\s+i\s*=\s*(\d+)\s*;\s*i\s*<\s*(\d+)\s*;\s*i\s*\+\+\s*\)\s*{([\s\S]+?)}\s+#pragma unroll_loop_end/g;function lv(e){return e.replace(cv,uv)}function uv(e,t,n,r){let i=``;for(let e=parseInt(t);e<parseInt(n);e++)i+=r.replace(/\[\s*i\s*\]/g,`[ `+e+` ]`).replace(/UNROLLED_LOOP_INDEX/g,e);return i}function dv(e){let t=`precision ${e.precision} float;
	precision ${e.precision} int;
	precision ${e.precision} sampler2D;
	precision ${e.precision} samplerCube;
	precision ${e.precision} sampler3D;
	precision ${e.precision} sampler2DArray;
	precision ${e.precision} sampler2DShadow;
	precision ${e.precision} samplerCubeShadow;
	precision ${e.precision} sampler2DArrayShadow;
	precision ${e.precision} isampler2D;
	precision ${e.precision} isampler3D;
	precision ${e.precision} isamplerCube;
	precision ${e.precision} isampler2DArray;
	precision ${e.precision} usampler2D;
	precision ${e.precision} usampler3D;
	precision ${e.precision} usamplerCube;
	precision ${e.precision} usampler2DArray;
	`;return e.precision===`highp`?t+=`
#define HIGH_PRECISION`:e.precision===`mediump`?t+=`
#define MEDIUM_PRECISION`:e.precision===`lowp`&&(t+=`
#define LOW_PRECISION`),t}var fv={1:`SHADOWMAP_TYPE_PCF`,3:`SHADOWMAP_TYPE_VSM`},pv={302:`ENVMAP_MODE_REFRACTION`},mv={0:`ENVMAP_BLENDING_MULTIPLY`,1:`ENVMAP_BLENDING_MIX`,2:`ENVMAP_BLENDING_ADD`};function hv(e,t,n,r){let i=e.getContext(),a=n.defines,o=n.vertexShader,s=n.fragmentShader,c=function(e){return fv[e.shadowMapType]||`SHADOWMAP_TYPE_BASIC`}(n),l=n.envMapPMREM===!0?`ENVMAP_TYPE_PMREM`:`ENVMAP_TYPE_CUBE`,u=n.envMap===!1?`ENVMAP_MODE_REFLECTION`:pv[n.envMapMode]||`ENVMAP_MODE_REFLECTION`,d=n.envMap===!1?`ENVMAP_BLENDING_NONE`:mv[n.combine]||`ENVMAP_BLENDING_NONE`,f=[n.extensionClipCullDistance?`#extension GL_ANGLE_clip_cull_distance : require`:``,n.extensionMultiDraw?`#extension GL_ANGLE_multi_draw : require`:``].filter(nv).join(`
`),p=function(e){let t=[];for(let n in e){let r=e[n];r!==!1&&t.push(`#define `+n+` `+r)}return t.join(`
`)}(a),m=i.createProgram(),h,g,_=n.glslVersion?`#version `+n.glslVersion+`
`:``;n.isRawShaderMaterial?((h=[`#define SHADER_TYPE `+n.shaderType,`#define SHADER_NAME `+n.shaderName,p].filter(nv).join(`
`)).length>0&&(h+=`
`),(g=[`#define SHADER_TYPE `+n.shaderType,`#define SHADER_NAME `+n.shaderName,p].filter(nv).join(`
`)).length>0&&(g+=`
`)):(h=[dv(n),`#define SHADER_TYPE `+n.shaderType,`#define SHADER_NAME `+n.shaderName,p,n.extensionClipCullDistance?`#define USE_CLIP_DISTANCE`:``,n.batching?`#define USE_BATCHING`:``,n.batchingColor?`#define USE_BATCHING_COLOR`:``,n.instancing?`#define USE_INSTANCING`:``,n.instancingColor?`#define USE_INSTANCING_COLOR`:``,n.instancingMorph?`#define USE_INSTANCING_MORPH`:``,n.useFog&&n.fog?`#define USE_FOG`:``,n.useFog&&n.fogExp2?`#define FOG_EXP2`:``,n.map?`#define USE_MAP`:``,n.envMap?`#define USE_ENVMAP`:``,n.envMap?`#define `+u:``,n.lightMap?`#define USE_LIGHTMAP`:``,n.aoMap?`#define USE_AOMAP`:``,n.bumpMap?`#define USE_BUMPMAP`:``,n.normalMap?`#define USE_NORMALMAP`:``,n.normalMapObjectSpace?`#define USE_NORMALMAP_OBJECTSPACE`:``,n.normalMapTangentSpace?`#define USE_NORMALMAP_TANGENTSPACE`:``,n.displacementMap?`#define USE_DISPLACEMENTMAP`:``,n.emissiveMap?`#define USE_EMISSIVEMAP`:``,n.anisotropy?`#define USE_ANISOTROPY`:``,n.anisotropyMap?`#define USE_ANISOTROPYMAP`:``,n.clearcoatMap?`#define USE_CLEARCOATMAP`:``,n.clearcoatRoughnessMap?`#define USE_CLEARCOAT_ROUGHNESSMAP`:``,n.clearcoatNormalMap?`#define USE_CLEARCOAT_NORMALMAP`:``,n.diffuseRoughnessMap?`#define USE_DIFFUSE_ROUGHNESSMAP`:``,n.iridescenceMap?`#define USE_IRIDESCENCEMAP`:``,n.iridescenceThicknessMap?`#define USE_IRIDESCENCE_THICKNESSMAP`:``,n.specularMap?`#define USE_SPECULARMAP`:``,n.specularColorMap?`#define USE_SPECULAR_COLORMAP`:``,n.specularIntensityMap?`#define USE_SPECULAR_INTENSITYMAP`:``,n.roughnessMap?`#define USE_ROUGHNESSMAP`:``,n.metalnessMap?`#define USE_METALNESSMAP`:``,n.alphaMap?`#define USE_ALPHAMAP`:``,n.alphaHash?`#define USE_ALPHAHASH`:``,n.transmission?`#define USE_TRANSMISSION`:``,n.transmissionMap?`#define USE_TRANSMISSIONMAP`:``,n.thicknessMap?`#define USE_THICKNESSMAP`:``,n.sheenColorMap?`#define USE_SHEEN_COLORMAP`:``,n.sheenRoughnessMap?`#define USE_SHEEN_ROUGHNESSMAP`:``,n.mapUv?`#define MAP_UV `+n.mapUv:``,n.alphaMapUv?`#define ALPHAMAP_UV `+n.alphaMapUv:``,n.lightMapUv?`#define LIGHTMAP_UV `+n.lightMapUv:``,n.aoMapUv?`#define AOMAP_UV `+n.aoMapUv:``,n.emissiveMapUv?`#define EMISSIVEMAP_UV `+n.emissiveMapUv:``,n.bumpMapUv?`#define BUMPMAP_UV `+n.bumpMapUv:``,n.normalMapUv?`#define NORMALMAP_UV `+n.normalMapUv:``,n.displacementMapUv?`#define DISPLACEMENTMAP_UV `+n.displacementMapUv:``,n.metalnessMapUv?`#define METALNESSMAP_UV `+n.metalnessMapUv:``,n.roughnessMapUv?`#define ROUGHNESSMAP_UV `+n.roughnessMapUv:``,n.anisotropyMapUv?`#define ANISOTROPYMAP_UV `+n.anisotropyMapUv:``,n.clearcoatMapUv?`#define CLEARCOATMAP_UV `+n.clearcoatMapUv:``,n.clearcoatNormalMapUv?`#define CLEARCOAT_NORMALMAP_UV `+n.clearcoatNormalMapUv:``,n.clearcoatRoughnessMapUv?`#define CLEARCOAT_ROUGHNESSMAP_UV `+n.clearcoatRoughnessMapUv:``,n.diffuseRoughnessMapUv?`#define DIFFUSE_ROUGHNESSMAP_UV `+n.diffuseRoughnessMapUv:``,n.iridescenceMapUv?`#define IRIDESCENCEMAP_UV `+n.iridescenceMapUv:``,n.iridescenceThicknessMapUv?`#define IRIDESCENCE_THICKNESSMAP_UV `+n.iridescenceThicknessMapUv:``,n.sheenColorMapUv?`#define SHEEN_COLORMAP_UV `+n.sheenColorMapUv:``,n.sheenRoughnessMapUv?`#define SHEEN_ROUGHNESSMAP_UV `+n.sheenRoughnessMapUv:``,n.specularMapUv?`#define SPECULARMAP_UV `+n.specularMapUv:``,n.specularColorMapUv?`#define SPECULAR_COLORMAP_UV `+n.specularColorMapUv:``,n.specularIntensityMapUv?`#define SPECULAR_INTENSITYMAP_UV `+n.specularIntensityMapUv:``,n.transmissionMapUv?`#define TRANSMISSIONMAP_UV `+n.transmissionMapUv:``,n.thicknessMapUv?`#define THICKNESSMAP_UV `+n.thicknessMapUv:``,n.vertexTangents&&n.flatShading===!1?`#define USE_TANGENT`:``,n.vertexNormals?`#define HAS_NORMAL`:``,n.vertexColors?`#define USE_COLOR`:``,n.vertexAlphas?`#define USE_COLOR_ALPHA`:``,n.vertexUv1s?`#define USE_UV1`:``,n.vertexUv2s?`#define USE_UV2`:``,n.vertexUv3s?`#define USE_UV3`:``,n.pointsUvs?`#define USE_POINTS_UV`:``,n.flatShading?`#define FLAT_SHADED`:``,n.skinning?`#define USE_SKINNING`:``,n.morphTargets?`#define USE_MORPHTARGETS`:``,n.morphNormals&&n.flatShading===!1?`#define USE_MORPHNORMALS`:``,n.morphColors?`#define USE_MORPHCOLORS`:``,n.morphTargetsCount>0?`#define MORPHTARGETS_TEXTURE_STRIDE `+n.morphTextureStride:``,n.morphTargetsCount>0?`#define MORPHTARGETS_COUNT `+n.morphTargetsCount:``,n.doubleSided?`#define DOUBLE_SIDED`:``,n.flipSided?`#define FLIP_SIDED`:``,n.shadowMapEnabled?`#define USE_SHADOWMAP`:``,n.shadowMapEnabled?`#define `+c:``,n.sizeAttenuation?`#define USE_SIZEATTENUATION`:``,n.logarithmicDepthBuffer?`#define USE_LOGARITHMIC_DEPTH_BUFFER`:``,n.reversedDepthBuffer?`#define USE_REVERSED_DEPTH_BUFFER`:``,`uniform mat4 modelMatrix;`,`uniform mat4 modelViewMatrix;`,`uniform mat4 projectionMatrix;`,`uniform mat4 viewMatrix;`,`uniform mat3 normalMatrix;`,`uniform vec3 cameraPosition;`,`uniform bool isOrthographic;`,`#ifdef USE_INSTANCING`,`	attribute mat4 instanceMatrix;`,`#endif`,`#ifdef USE_INSTANCING_COLOR`,`	attribute vec3 instanceColor;`,`#endif`,`#ifdef USE_INSTANCING_MORPH`,`	uniform sampler2D morphTexture;`,`#endif`,`attribute vec3 position;`,`attribute vec3 normal;`,`attribute vec2 uv;`,`#ifdef USE_UV1`,`	attribute vec2 uv1;`,`#endif`,`#ifdef USE_UV2`,`	attribute vec2 uv2;`,`#endif`,`#ifdef USE_UV3`,`	attribute vec2 uv3;`,`#endif`,`#ifdef USE_TANGENT`,`	attribute vec4 tangent;`,`#endif`,`#if defined( USE_COLOR_ALPHA )`,`	attribute vec4 color;`,`#elif defined( USE_COLOR )`,`	attribute vec3 color;`,`#endif`,`#ifdef USE_SKINNING`,`	attribute vec4 skinIndex;`,`	attribute vec4 skinWeight;`,`#endif`,`
`].filter(nv).join(`
`),g=[dv(n),`#define SHADER_TYPE `+n.shaderType,`#define SHADER_NAME `+n.shaderName,p,n.useFog&&n.fog?`#define USE_FOG`:``,n.useFog&&n.fogExp2?`#define FOG_EXP2`:``,n.alphaToCoverage?`#define ALPHA_TO_COVERAGE`:``,n.map?`#define USE_MAP`:``,n.matcap?`#define USE_MATCAP`:``,n.envMap?`#define USE_ENVMAP`:``,n.envMap?`#define `+l:``,n.envMap?`#define `+u:``,n.envMap?`#define `+d:``,n.envMapPMREM?`#define ENVMAP_MAX_LOD `+n.envMapMaxLod+`.0`:``,n.envMapPMREM?`#define ENVMAP_SIZE `+n.envMapSize+`.0`:``,n.lightMap?`#define USE_LIGHTMAP`:``,n.aoMap?`#define USE_AOMAP`:``,n.bumpMap?`#define USE_BUMPMAP`:``,n.normalMap?`#define USE_NORMALMAP`:``,n.normalMapObjectSpace?`#define USE_NORMALMAP_OBJECTSPACE`:``,n.normalMapTangentSpace?`#define USE_NORMALMAP_TANGENTSPACE`:``,n.packedNormalMap?`#define USE_PACKED_NORMALMAP`:``,n.emissiveMap?`#define USE_EMISSIVEMAP`:``,n.anisotropy?`#define USE_ANISOTROPY`:``,n.anisotropyMap?`#define USE_ANISOTROPYMAP`:``,n.clearcoat?`#define USE_CLEARCOAT`:``,n.clearcoatMap?`#define USE_CLEARCOATMAP`:``,n.clearcoatRoughnessMap?`#define USE_CLEARCOAT_ROUGHNESSMAP`:``,n.clearcoatNormalMap?`#define USE_CLEARCOAT_NORMALMAP`:``,n.diffuseRoughness?`#define USE_DIFFUSE_ROUGHNESS`:``,n.diffuseRoughnessMap?`#define USE_DIFFUSE_ROUGHNESSMAP`:``,n.dispersion?`#define USE_DISPERSION`:``,n.retroreflection?`#define USE_RETROREFLECTION`:``,n.iridescence?`#define USE_IRIDESCENCE`:``,n.iridescenceMap?`#define USE_IRIDESCENCEMAP`:``,n.iridescenceThicknessMap?`#define USE_IRIDESCENCE_THICKNESSMAP`:``,n.specularMap?`#define USE_SPECULARMAP`:``,n.specularColorMap?`#define USE_SPECULAR_COLORMAP`:``,n.specularIntensityMap?`#define USE_SPECULAR_INTENSITYMAP`:``,n.roughnessMap?`#define USE_ROUGHNESSMAP`:``,n.metalnessMap?`#define USE_METALNESSMAP`:``,n.alphaMap?`#define USE_ALPHAMAP`:``,n.alphaTest?`#define USE_ALPHATEST`:``,n.alphaHash?`#define USE_ALPHAHASH`:``,n.sheen?`#define USE_SHEEN`:``,n.sheenColorMap?`#define USE_SHEEN_COLORMAP`:``,n.sheenRoughnessMap?`#define USE_SHEEN_ROUGHNESSMAP`:``,n.transmission?`#define USE_TRANSMISSION`:``,n.transmissionMap?`#define USE_TRANSMISSIONMAP`:``,n.thicknessMap?`#define USE_THICKNESSMAP`:``,n.vertexTangents&&n.flatShading===!1?`#define USE_TANGENT`:``,n.vertexColors||n.instancingColor?`#define USE_COLOR`:``,n.vertexAlphas||n.batchingColor?`#define USE_COLOR_ALPHA`:``,n.vertexUv1s?`#define USE_UV1`:``,n.vertexUv2s?`#define USE_UV2`:``,n.vertexUv3s?`#define USE_UV3`:``,n.pointsUvs?`#define USE_POINTS_UV`:``,n.gradientMap?`#define USE_GRADIENTMAP`:``,n.flatShading?`#define FLAT_SHADED`:``,n.doubleSided?`#define DOUBLE_SIDED`:``,n.flipSided?`#define FLIP_SIDED`:``,n.shadowMapEnabled?`#define USE_SHADOWMAP`:``,n.shadowMapEnabled?`#define `+c:``,n.premultipliedAlpha?`#define PREMULTIPLIED_ALPHA`:``,n.decodeVideoTexture?`#define DECODE_VIDEO_TEXTURE`:``,n.decodeVideoTextureEmissive?`#define DECODE_VIDEO_TEXTURE_EMISSIVE`:``,n.logarithmicDepthBuffer?`#define USE_LOGARITHMIC_DEPTH_BUFFER`:``,n.reversedDepthBuffer?`#define USE_REVERSED_DEPTH_BUFFER`:``,`uniform mat4 viewMatrix;`,`uniform vec3 cameraPosition;`,`uniform bool isOrthographic;`,n.toneMapping===0?``:`#define TONE_MAPPING`,n.toneMapping===0?``:K.tonemapping_pars_fragment,n.toneMapping===0?``:function(e,t){let n=ev[t];return n===void 0?(R(`WebGLProgram: Unsupported toneMapping:`,t),`vec3 toneMapping( vec3 color ) { return LinearToneMapping( color ); }`):`vec3 toneMapping( vec3 color ) { return `+n+`ToneMapping( color ); }`}(`toneMapping`,n.toneMapping),n.dithering?`#define DITHERING`:``,n.opaque?`#define OPAQUE`:``,K.colorspace_pars_fragment,function(e,t){let n=function(e){la._getMatrix(T0,la.workingColorSpace,e);let t=`mat3( ${T0.elements.map(e=>e.toFixed(4))} )`;switch(la.getTransfer(e)){case ai:return[t,`LinearTransferOETF`];case oi:return[t,`sRGBTransferOETF`];default:return R(`WebGLProgram: Unsupported color space: `,e),[t,`LinearTransferOETF`]}}(t);return[`vec4 ${e}( vec4 value ) {`,`	return ${n[1]}( vec4( ${n[0]} * value.rgb, value.a ) );`,`}`].join(`
`)}(`linearToOutputTexel`,n.outputColorSpace),(la.getLuminanceCoefficients(tv),[`float luminance( const in vec3 rgb ) {`,`	const vec3 weights = vec3( ${tv.x.toFixed(4)}, ${tv.y.toFixed(4)}, ${tv.z.toFixed(4)} );`,`	return dot( weights, rgb );`,`}`].join(`
`)),n.useDepthPacking?`#define DEPTH_PACKING `+n.depthPacking:``,`
`].filter(nv).join(`
`)),o=ov(o),o=rv(o,n),o=iv(o,n),s=ov(s),s=rv(s,n),s=iv(s,n),o=lv(o),s=lv(s),n.isRawShaderMaterial!==!0&&(_=`#version 300 es
`,h=[f,`#define attribute in`,`#define varying out`,`#define texture2D texture`].join(`
`)+`
`+h,g=[`#define varying in`,n.glslVersion===`300 es`?``:`layout(location = 0) out highp vec4 pc_fragColor;`,n.glslVersion===`300 es`?``:`#define gl_FragColor pc_fragColor`,`#define gl_FragDepthEXT gl_FragDepth`,`#define texture2D texture`,`#define textureCube texture`,`#define texture2DProj textureProj`,`#define texture2DLodEXT textureLod`,`#define texture2DProjLodEXT textureProjLod`,`#define textureCubeLodEXT textureLod`,`#define texture2DGradEXT textureGrad`,`#define texture2DProjGradEXT textureProjGrad`,`#define textureCubeGradEXT textureGrad`].join(`
`)+`
`+g);let v=_+h+o,y=_+g+s,b=S0(i,i.VERTEX_SHADER,v),x=S0(i,i.FRAGMENT_SHADER,y);i.attachShader(m,b),i.attachShader(m,x),n.index0AttributeName===void 0?n.hasPositionAttribute===!0&&i.bindAttribLocation(m,0,`position`):i.bindAttribLocation(m,0,n.index0AttributeName),i.linkProgram(m);function S(t){if(e.debug.checkShaderErrors){let n=i.getProgramInfoLog(m)||``,r=i.getShaderInfoLog(b)||``,a=i.getShaderInfoLog(x)||``,o=n.trim(),s=r.trim(),c=a.trim(),l=!0,u=!0;if(i.getProgramParameter(m,i.LINK_STATUS)===!1){if(l=!1,typeof e.debug.onShaderError==`function`)e.debug.onShaderError(i,m,b,x);else{let e=E0(i,b,`vertex`),n=E0(i,x,`fragment`);z(`WebGLProgram: Shader Error `+i.getError()+` - VALIDATE_STATUS `+i.getProgramParameter(m,i.VALIDATE_STATUS)+`

Material Name: `+t.name+`
Material Type: `+t.type+`

Program Info Log: `+o+`
`+e+`
`+n)}}else o===``?(s===``||c===``)&&(u=!1):R(`WebGLProgram: Program Info Log:`,o);u&&(t.diagnostics={runnable:l,programLog:o,vertexShader:{log:s,prefix:h},fragmentShader:{log:c,prefix:g}})}i.deleteShader(b),i.deleteShader(x),C=new x0(i,m),w=function(e,t){let n={},r=e.getProgramParameter(t,e.ACTIVE_ATTRIBUTES);for(let i=0;i<r;i++){let r=e.getActiveAttrib(t,i),a=r.name,o=1;r.type===e.FLOAT_MAT2&&(o=2),r.type===e.FLOAT_MAT3&&(o=3),r.type===e.FLOAT_MAT4&&(o=4),n[a]={type:r.type,location:e.getAttribLocation(t,a),locationSize:o}}return n}(i,m)}let C;this.getUniforms=function(){return C===void 0&&S(this),C};let w;this.getAttributes=function(){return w===void 0&&S(this),w};let T=n.rendererExtensionParallelShaderCompile===!1;return this.isReady=function(){return T===!1&&(T=i.getProgramParameter(m,C0)),T},this.destroy=function(){r.releaseStatesOfProgram(this),i.deleteProgram(m),this.program=void 0},this.type=n.shaderType,this.name=n.shaderName,this.id=w0++,this.cacheKey=t,this.usedTimes=1,this.program=m,this.vertexShader=b,this.fragmentShader=x,this}var gv=0,_v=class{constructor(){this.shaderCache=new Map,this.materialCache=new Map}update(e,t,n){let r=this._getShaderCacheForMaterial(e);return r.has(t)===!1&&(r.add(t),t.usedTimes++),r.has(n)===!1&&(r.add(n),n.usedTimes++),this}remove(e){let t=this.materialCache.get(e);for(let e of t)e.usedTimes--,e.usedTimes===0&&this.shaderCache.delete(e.code);return this.materialCache.delete(e),this}getVertexShaderStage(e){return this._getShaderStage(e.vertexShader)}getFragmentShaderStage(e){return this._getShaderStage(e.fragmentShader)}dispose(){this.shaderCache.clear(),this.materialCache.clear()}_getShaderCacheForMaterial(e){let t=this.materialCache,n=t.get(e);return n===void 0&&(n=new Set,t.set(e,n)),n}_getShaderStage(e){let t=this.shaderCache,n=t.get(e);return n===void 0&&(n=new vv(e),t.set(e,n)),n}},vv=class{constructor(e){this.id=gv++,this.code=e,this.usedTimes=0}};function yv(e,t,n,r,i,a){let o=new co,s=new _v,c=new Set,l=[],u=new Map,d=r.logarithmicDepthBuffer,f={MeshDepthMaterial:`depth`,MeshDistanceMaterial:`distance`,MeshNormalMaterial:`normal`,MeshBasicMaterial:`basic`,MeshLambertMaterial:`lambert`,MeshPhongMaterial:`phong`,MeshToonMaterial:`toon`,MeshStandardMaterial:`physical`,MeshPhysicalMaterial:`physical`,MeshMatcapMaterial:`matcap`,LineBasicMaterial:`basic`,LineDashedMaterial:`dashed`,PointsMaterial:`points`,ShadowMaterial:`shadow`,SpriteMaterial:`sprite`};function p(e){return c.add(e),e===0?`uv`:`uv${e}`}return{getParameters:function(i,o,l,u,m,h){var g;let _=u.fog,v=m.geometry,y=i.isMeshStandardMaterial||i.isMeshLambertMaterial||i.isMeshPhongMaterial?u.environment:null,b=i.isMeshStandardMaterial||i.isMeshLambertMaterial&&!i.envMap||i.isMeshPhongMaterial&&!i.envMap,x=t.get(i.envMap||y,b),S=f[i.type],C=r.precision;i.precision!==null&&(C=r.getMaxPrecision(i.precision))!==i.precision&&R(`WebGLProgram.getParameters:`,i.precision,`not supported, using`,C,`instead.`);let w=v.morphAttributes.position||v.morphAttributes.normal||v.morphAttributes.color,T=w===void 0?0:w.length,E=0,D,O,k,A;if(v.morphAttributes.position!==void 0&&(E=1),v.morphAttributes.normal!==void 0&&(E=2),v.morphAttributes.color!==void 0&&(E=3),S){let e=hg[S];D=e.vertexShader,O=e.fragmentShader}else{D=i.vertexShader,O=i.fragmentShader;let e=s.getVertexShaderStage(i),t=s.getFragmentShaderStage(i);s.update(i,e,t),k=e.id,A=t.id}let j=e.getRenderTarget(),ee=e.state.buffers.depth.getReversed(),M=m.isInstancedMesh===!0,te=m.isBatchedMesh===!0,ne=!!i.map,re=!!i.matcap,ie=!!x,ae=ie&&x.isPMREMTexture===!0,oe=!!i.aoMap,se=!!i.lightMap,ce=!!i.bumpMap&&i.wireframe===!1,N=!!i.normalMap,le=!!i.displacementMap,ue=!!i.emissiveMap,de=!!i.metalnessMap,fe=!!i.roughnessMap,pe=i.anisotropy>0,me=i.clearcoat>0,he=i.diffuseRoughness>0,ge=i.dispersion>0,_e=i.retroreflectivity>0,ve=i.iridescence>0,ye=i.sheen>0,be=i.transmission>0,xe=pe&&!!i.anisotropyMap,Se=me&&!!i.clearcoatMap,Ce=me&&!!i.clearcoatNormalMap,we=me&&!!i.clearcoatRoughnessMap,P=he&&!!i.diffuseRoughnessMap,Te=ve&&!!i.iridescenceMap,Ee=ve&&!!i.iridescenceThicknessMap,et=ye&&!!i.sheenColorMap,F=ye&&!!i.sheenRoughnessMap,tt=!!i.specularMap,I=!!i.specularColorMap,L=!!i.specularIntensityMap,nt=be&&!!i.transmissionMap,rt=be&&!!i.thicknessMap,it=!!i.gradientMap,at=!!i.alphaMap,ot=i.alphaTest>0,st=!!i.alphaHash,ct=!!i.extensions,lt=0;i.toneMapped&&(j===null||j.isXRRenderTarget===!0)&&(lt=e.toneMapping);let ut=ae?x.isCompressedCubeTexture?x.image[0].mipmaps:x.mipmaps:null,dt={shaderID:S,shaderType:i.type,shaderName:i.name,vertexShader:D,fragmentShader:O,defines:i.defines,customVertexShaderID:k,customFragmentShaderID:A,isRawShaderMaterial:i.isRawShaderMaterial===!0,glslVersion:i.glslVersion,precision:C,batching:te,batchingColor:te&&m._colorsTexture!==null,instancing:M,instancingColor:M&&m.instanceColor!==null,instancingMorph:M&&m.morphTexture!==null,outputColorSpace:j===null?e.outputColorSpace:j.isXRRenderTarget===!0?j.texture.colorSpace:la.workingColorSpace,alphaToCoverage:!!i.alphaToCoverage,map:ne,matcap:re,envMap:ie,envMapMode:ie&&x.mapping,envMapPMREM:ae,envMapMaxLod:ae?ut.length-1:null,envMapSize:ae?ut[0].width:null,aoMap:oe,lightMap:se,bumpMap:ce,normalMap:N,displacementMap:le,emissiveMap:ue,normalMapObjectSpace:N&&i.normalMapType===1,normalMapTangentSpace:N&&i.normalMapType===0,packedNormalMap:N&&i.normalMapType===0&&((g=i.normalMap.format)===1030||g===37490||g===36285),metalnessMap:de,roughnessMap:fe,anisotropy:pe,anisotropyMap:xe,clearcoat:me,clearcoatMap:Se,clearcoatNormalMap:Ce,clearcoatRoughnessMap:we,diffuseRoughness:he,diffuseRoughnessMap:P,dispersion:ge,retroreflection:_e,iridescence:ve,iridescenceMap:Te,iridescenceThicknessMap:Ee,sheen:ye,sheenColorMap:et,sheenRoughnessMap:F,specularMap:tt,specularColorMap:I,specularIntensityMap:L,transmission:be,transmissionMap:nt,thicknessMap:rt,gradientMap:it,opaque:i.transparent===!1&&i.blending===1&&i.alphaToCoverage===!1,alphaMap:at,alphaTest:ot,alphaHash:st,combine:i.combine,mapUv:ne&&p(i.map.channel),aoMapUv:oe&&p(i.aoMap.channel),lightMapUv:se&&p(i.lightMap.channel),bumpMapUv:ce&&p(i.bumpMap.channel),normalMapUv:N&&p(i.normalMap.channel),displacementMapUv:le&&p(i.displacementMap.channel),emissiveMapUv:ue&&p(i.emissiveMap.channel),metalnessMapUv:de&&p(i.metalnessMap.channel),roughnessMapUv:fe&&p(i.roughnessMap.channel),anisotropyMapUv:xe&&p(i.anisotropyMap.channel),clearcoatMapUv:Se&&p(i.clearcoatMap.channel),clearcoatNormalMapUv:Ce&&p(i.clearcoatNormalMap.channel),clearcoatRoughnessMapUv:we&&p(i.clearcoatRoughnessMap.channel),diffuseRoughnessMapUv:P&&p(i.diffuseRoughnessMap.channel),iridescenceMapUv:Te&&p(i.iridescenceMap.channel),iridescenceThicknessMapUv:Ee&&p(i.iridescenceThicknessMap.channel),sheenColorMapUv:et&&p(i.sheenColorMap.channel),sheenRoughnessMapUv:F&&p(i.sheenRoughnessMap.channel),specularMapUv:tt&&p(i.specularMap.channel),specularColorMapUv:I&&p(i.specularColorMap.channel),specularIntensityMapUv:L&&p(i.specularIntensityMap.channel),transmissionMapUv:nt&&p(i.transmissionMap.channel),thicknessMapUv:rt&&p(i.thicknessMap.channel),alphaMapUv:at&&p(i.alphaMap.channel),vertexTangents:!!v.attributes.tangent&&(N||pe),vertexNormals:!!v.attributes.normal,vertexColors:i.vertexColors,vertexAlphas:i.vertexColors===!0&&!!v.attributes.color&&v.attributes.color.itemSize===4,pointsUvs:m.isPoints===!0&&!!v.attributes.uv&&(ne||at),fog:!!_,useFog:i.fog===!0,fogExp2:!!_&&_.isFogExp2,flatShading:i.wireframe===!1&&(i.flatShading===!0||v.attributes.normal===void 0&&N===!1&&(i.isMeshLambertMaterial||i.isMeshPhongMaterial||i.isMeshStandardMaterial||i.isMeshPhysicalMaterial)),sizeAttenuation:i.sizeAttenuation===!0,logarithmicDepthBuffer:d,reversedDepthBuffer:ee,skinning:m.isSkinnedMesh===!0,hasPositionAttribute:v.attributes.position!==void 0,morphTargets:v.morphAttributes.position!==void 0,morphNormals:v.morphAttributes.normal!==void 0,morphColors:v.morphAttributes.color!==void 0,morphTargetsCount:T,morphTextureStride:E,numSunLights:o.sun.length,numDirLights:o.directional.length,numPointLights:o.point.length,numSpotLights:o.spot.length,numSpotLightMaps:o.spotLightMap.length,numRectAreaLights:o.rectArea.length,numHemiLights:o.hemi.length,numSunLightShadows:o.sunShadowMap.length,numDirLightShadows:o.directionalShadowMap.length,numPointLightShadows:o.pointShadowMap.length,numSpotLightShadows:o.spotShadowMap.length,numSpotLightShadowsWithMaps:o.numSpotLightShadowsWithMaps,numLightProbeGrids:h.filter(e=>e.texture!==null).length,numClippingPlanes:a.numPlanes,numClipIntersection:a.numIntersection,dithering:i.dithering,shadowMapEnabled:e.shadowMap.enabled&&l.length>0,shadowMapType:e.shadowMap.type,toneMapping:lt,decodeVideoTexture:ne&&i.map.isVideoTexture===!0&&la.getTransfer(i.map.colorSpace)===`srgb`,decodeVideoTextureEmissive:ue&&i.emissiveMap.isVideoTexture===!0&&la.getTransfer(i.emissiveMap.colorSpace)===`srgb`,premultipliedAlpha:i.premultipliedAlpha,doubleSided:i.side===2,flipSided:i.side===1,useDepthPacking:i.depthPacking>=0,depthPacking:i.depthPacking||0,index0AttributeName:i.index0AttributeName,extensionClipCullDistance:ct&&i.extensions.clipCullDistance===!0&&n.has(`WEBGL_clip_cull_distance`),extensionMultiDraw:(ct&&i.extensions.multiDraw===!0||te)&&n.has(`WEBGL_multi_draw`),rendererExtensionParallelShaderCompile:n.has(`KHR_parallel_shader_compile`),customProgramCacheKey:i.customProgramCacheKey()};return dt.vertexUv1s=c.has(1),dt.vertexUv2s=c.has(2),dt.vertexUv3s=c.has(3),c.clear(),dt},getProgramCacheKey:function(e){let t=[];if(e.shaderID?t.push(e.shaderID):(t.push(e.customVertexShaderID),t.push(e.customFragmentShaderID)),e.defines!==void 0)for(let n in e.defines)t.push(n),t.push(e.defines[n]);return e.isRawShaderMaterial===!1&&(t.push(e.precision),t.push(e.outputColorSpace),t.push(e.envMapMode),t.push(e.envMapPMREM),t.push(e.envMapMaxLod),t.push(e.envMapSize),t.push(e.mapUv),t.push(e.alphaMapUv),t.push(e.lightMapUv),t.push(e.aoMapUv),t.push(e.bumpMapUv),t.push(e.normalMapUv),t.push(e.displacementMapUv),t.push(e.emissiveMapUv),t.push(e.metalnessMapUv),t.push(e.roughnessMapUv),t.push(e.anisotropyMapUv),t.push(e.clearcoatMapUv),t.push(e.clearcoatNormalMapUv),t.push(e.clearcoatRoughnessMapUv),t.push(e.diffuseRoughnessMapUv),t.push(e.iridescenceMapUv),t.push(e.iridescenceThicknessMapUv),t.push(e.sheenColorMapUv),t.push(e.sheenRoughnessMapUv),t.push(e.specularMapUv),t.push(e.specularColorMapUv),t.push(e.specularIntensityMapUv),t.push(e.transmissionMapUv),t.push(e.thicknessMapUv),t.push(e.combine),t.push(e.fogExp2),t.push(e.sizeAttenuation),t.push(e.morphTargetsCount),t.push(e.numSunLights),t.push(e.numDirLights),t.push(e.numPointLights),t.push(e.numSpotLights),t.push(e.numSpotLightMaps),t.push(e.numHemiLights),t.push(e.numRectAreaLights),t.push(e.numSunLightShadows),t.push(e.numDirLightShadows),t.push(e.numPointLightShadows),t.push(e.numSpotLightShadows),t.push(e.numSpotLightShadowsWithMaps),t.push(e.numLightProbeGrids),t.push(e.shadowMapType),t.push(e.toneMapping),t.push(e.numClippingPlanes),t.push(e.numClipIntersection),t.push(e.depthPacking),o.disableAll(),e.instancing&&o.enable(0),e.instancingColor&&o.enable(1),e.instancingMorph&&o.enable(2),e.matcap&&o.enable(3),e.envMap&&o.enable(4),e.normalMapObjectSpace&&o.enable(5),e.normalMapTangentSpace&&o.enable(6),e.clearcoat&&o.enable(7),e.iridescence&&o.enable(8),e.alphaTest&&o.enable(9),e.vertexColors&&o.enable(10),e.vertexAlphas&&o.enable(11),e.vertexUv1s&&o.enable(12),e.vertexUv2s&&o.enable(13),e.vertexUv3s&&o.enable(14),e.vertexTangents&&o.enable(15),e.anisotropy&&o.enable(16),e.alphaHash&&o.enable(17),e.batching&&o.enable(18),e.dispersion&&o.enable(19),e.retroreflection&&o.enable(24),e.diffuseRoughness&&o.enable(25),e.batchingColor&&o.enable(20),e.gradientMap&&o.enable(21),e.packedNormalMap&&o.enable(22),e.vertexNormals&&o.enable(23),t.push(o.mask),o.disableAll(),e.fog&&o.enable(0),e.useFog&&o.enable(1),e.flatShading&&o.enable(2),e.logarithmicDepthBuffer&&o.enable(3),e.reversedDepthBuffer&&o.enable(4),e.skinning&&o.enable(5),e.morphTargets&&o.enable(6),e.morphNormals&&o.enable(7),e.morphColors&&o.enable(8),e.premultipliedAlpha&&o.enable(9),e.shadowMapEnabled&&o.enable(10),e.doubleSided&&o.enable(11),e.flipSided&&o.enable(12),e.useDepthPacking&&o.enable(13),e.dithering&&o.enable(14),e.transmission&&o.enable(15),e.sheen&&o.enable(16),e.opaque&&o.enable(17),e.pointsUvs&&o.enable(18),e.decodeVideoTexture&&o.enable(19),e.decodeVideoTextureEmissive&&o.enable(20),e.alphaToCoverage&&o.enable(21),e.numLightProbeGrids>0&&o.enable(22),e.hasPositionAttribute&&o.enable(23),t.push(o.mask)),t.push(e.customProgramCacheKey),t.join()},getUniforms:function(e){let t=f[e.type],n;if(t){let e=hg[t];n=wf.clone(e.uniforms)}else n=e.uniforms;return n},acquireProgram:function(t,n){let r=u.get(n);return r===void 0?(r=new hv(e,n,t,i),l.push(r),u.set(n,r)):++r.usedTimes,r},releaseProgram:function(e){if(--e.usedTimes===0){let t=l.indexOf(e);l[t]=l[l.length-1],l.pop(),u.delete(e.cacheKey),e.destroy()}},releaseShaderCache:function(e){s.remove(e)},programs:l,dispose:function(){s.dispose()}}}function bv(){let e=new WeakMap;return{has:function(t){return e.has(t)},get:function(t){let n=e.get(t);return n===void 0&&(n={},e.set(t,n)),n},remove:function(t){e.delete(t)},update:function(t,n,r){e.get(t)[n]=r},dispose:function(){e=new WeakMap}}}function xv(e,t){return e.groupOrder===t.groupOrder?e.renderOrder===t.renderOrder?e.material.id===t.material.id?e.materialVariant===t.materialVariant?e.z===t.z?e.id-t.id:e.z-t.z:e.materialVariant-t.materialVariant:e.material.id-t.material.id:e.renderOrder-t.renderOrder:e.groupOrder-t.groupOrder}function Sv(e,t){return e.groupOrder===t.groupOrder?e.renderOrder===t.renderOrder?e.z===t.z?e.id-t.id:t.z-e.z:e.renderOrder-t.renderOrder:e.groupOrder-t.groupOrder}function Cv(){let e=[],t=0,n=[],r=[],i=[];function a(e){let t=0;return e.isInstancedMesh&&(t+=2),e.isSkinnedMesh&&(t+=1),t}function o(n,r,i,o,s,c){let l=e[t];return l===void 0?(l={id:n.id,object:n,geometry:r,material:i,materialVariant:a(n),groupOrder:o,renderOrder:n.renderOrder,z:s,group:c},e[t]=l):(l.id=n.id,l.object=n,l.geometry=r,l.material=i,l.materialVariant=a(n),l.groupOrder=o,l.renderOrder=n.renderOrder,l.z=s,l.group=c),t++,l}return{opaque:n,transmissive:r,transparent:i,init:function(){t=0,n.length=0,r.length=0,i.length=0},push:function(e,t,a,s,c,l,u){u.reversedDepth===!0&&(c=-c);let d=o(e,t,a,s,c,l);a.transmission>0?r.push(d):a.transparent===!0?i.push(d):n.push(d)},unshift:function(e,t,a,s,c,l){let u=o(e,t,a,s,c,l);a.transmission>0?r.unshift(u):a.transparent===!0?i.unshift(u):n.unshift(u)},finish:function(){for(let n=t,r=e.length;n<r;n++){let t=e[n];if(t.id===null)break;t.id=null,t.object=null,t.geometry=null,t.material=null,t.group=null}},sort:function(e,t){n.length>1&&n.sort(e||xv),r.length>1&&r.sort(t||Sv),i.length>1&&i.sort(t||Sv)}}}function wv(){let e=new WeakMap;return{get:function(t,n){let r=e.get(t),i;return r===void 0?(i=new Cv,e.set(t,[i])):n>=r.length?(i=new Cv,r.push(i)):i=r[n],i},dispose:function(){e=new WeakMap}}}function Tv(){let e={};return{get:function(t){if(e[t.id]!==void 0)return e[t.id];let n;switch(t.type){case`SunLight`:case`DirectionalLight`:n={direction:new H,color:new G};break;case`SpotLight`:n={position:new H,direction:new H,color:new G,distance:0,coneCos:0,penumbraCos:0,decay:0};break;case`PointLight`:n={position:new H,color:new G,distance:0,decay:0};break;case`HemisphereLight`:n={direction:new H,skyColor:new G,groundColor:new G};break;case`RectAreaLight`:n={color:new G,position:new H,halfWidth:new H,halfHeight:new H}}return e[t.id]=n,n}}}var Ev=0;function ey(e,t){return(t.castShadow?2:0)-(e.castShadow?2:0)+ +!!t.map-!!e.map}function ty(e){let t=new Tv,n=function(){let e={};return{get:function(t){if(e[t.id]!==void 0)return e[t.id];let n;switch(t.type){case`SunLight`:case`DirectionalLight`:case`SpotLight`:n={shadowIntensity:1,shadowBias:0,shadowNormalBias:0,shadowRadius:1,shadowMapSize:new V};break;case`PointLight`:n={shadowIntensity:1,shadowBias:0,shadowNormalBias:0,shadowRadius:1,shadowMapSize:new V,shadowCameraNear:1,shadowCameraFar:1e3}}return e[t.id]=n,n}}}(),r={version:0,hash:{sunLength:-1,directionalLength:-1,pointLength:-1,spotLength:-1,rectAreaLength:-1,hemiLength:-1,numSunShadows:-1,numDirectionalShadows:-1,numPointShadows:-1,numSpotShadows:-1,numSpotMaps:-1},ambient:[0,0,0],sun:[],sunShadow:[],sunShadowMap:[],sunShadowMatrix:[],sunShadowCascade:[],directional:[],directionalShadow:[],directionalShadowMap:[],directionalShadowMatrix:[],spot:[],spotLightMap:[],spotShadow:[],spotShadowMap:[],spotLightMatrix:[],rectArea:[],rectAreaLTC1:null,rectAreaLTC2:null,point:[],pointShadow:[],pointShadowMap:[],pointShadowMatrix:[],hemi:[],numSpotLightShadowsWithMaps:0},i=new H,a=new W,o=new W;return{setup:function(i){let a=0,o=0,s=0,c=0,l=0,u=0,d=0,f=0,p=0,m=0,h=0,g=0,_=0,v=0,y=0,b=0;i.sort(ey);for(let e=0,x=i.length;e<x;e++){let x=i[e],S=x.color,C=x.intensity,w=x.distance,T=null;if(x.shadow&&x.shadow.map&&(T=x.shadow.map.texture.format===1030?x.shadow.map.texture:x.shadow.map.depthTexture||x.shadow.map.texture),x.isAmbientLight)a+=S.r*C,o+=S.g*C,s+=S.b*C;else if(x.isSunLight){let e=t.get(x);if(e.color.copy(x.color).multiplyScalar(x.intensity),x.castShadow){let e=x.shadow,t=n.get(x);t.shadowIntensity=e.intensity,t.shadowBias=e.bias,t.shadowNormalBias=e.normalBias,t.shadowRadius=e.radius,t.shadowMapSize.copy(e.mapSize).multiply(e.getFrameExtents()),r.sunShadow[l]=t,r.sunShadowMap[l]=T;let i=e.getViewportCount();for(let t=0;t<i;t++)r.sunShadowMatrix[u+t]=e.getMatrix(t),r.sunShadowCascade[u+t]=e._cascadeData[t];u+=i,l++}r.sun[c]=e,c++}else if(x.isDirectionalLight){let e=t.get(x);if(e.color.copy(x.color).multiplyScalar(x.intensity),x.castShadow){let e=x.shadow,t=n.get(x);t.shadowIntensity=e.intensity,t.shadowBias=e.bias,t.shadowNormalBias=e.normalBias,t.shadowRadius=e.radius,t.shadowMapSize=e.mapSize,r.directionalShadow[d]=t,r.directionalShadowMap[d]=T,r.directionalShadowMatrix[d]=x.shadow.matrix,g++}r.directional[d]=e,d++}else if(x.isSpotLight){let e=t.get(x);e.position.setFromMatrixPosition(x.matrixWorld),e.color.copy(S).multiplyScalar(C),e.distance=w,e.coneCos=Math.cos(x.angle),e.penumbraCos=Math.cos(x.angle*(1-x.penumbra)),e.decay=x.decay,r.spot[p]=e;let i=x.shadow;if(x.map&&(r.spotLightMap[y]=x.map,y++,i.updateMatrices(x),x.castShadow&&b++),r.spotLightMatrix[p]=i.matrix,x.castShadow){let e=n.get(x);e.shadowIntensity=i.intensity,e.shadowBias=i.bias,e.shadowNormalBias=i.normalBias,e.shadowRadius=i.radius,e.shadowMapSize=i.mapSize,r.spotShadow[p]=e,r.spotShadowMap[p]=T,v++}p++}else if(x.isRectAreaLight){let e=t.get(x);e.color.copy(S).multiplyScalar(C),e.halfWidth.set(x.width*.5,0,0),e.halfHeight.set(0,x.height*.5,0),r.rectArea[m]=e,m++}else if(x.isPointLight){let e=t.get(x);if(e.color.copy(x.color).multiplyScalar(x.intensity),e.distance=x.distance,e.decay=x.decay,x.castShadow){let e=x.shadow,t=n.get(x);t.shadowIntensity=e.intensity,t.shadowBias=e.bias,t.shadowNormalBias=e.normalBias,t.shadowRadius=e.radius,t.shadowMapSize=e.mapSize,t.shadowCameraNear=e.camera.near,t.shadowCameraFar=e.camera.far,r.pointShadow[f]=t,r.pointShadowMap[f]=T,r.pointShadowMatrix[f]=x.shadow.matrix,_++}r.point[f]=e,f++}else if(x.isHemisphereLight){let e=t.get(x);e.skyColor.copy(x.color).multiplyScalar(C),e.groundColor.copy(x.groundColor).multiplyScalar(C),r.hemi[h]=e,h++}}m>0&&(e.has(`OES_texture_float_linear`)===!0?(r.rectAreaLTC1=q.LTC_FLOAT_1,r.rectAreaLTC2=q.LTC_FLOAT_2):(r.rectAreaLTC1=q.LTC_HALF_1,r.rectAreaLTC2=q.LTC_HALF_2)),r.ambient[0]=a,r.ambient[1]=o,r.ambient[2]=s;let x=r.hash;(x.sunLength!==c||x.directionalLength!==d||x.pointLength!==f||x.spotLength!==p||x.rectAreaLength!==m||x.hemiLength!==h||x.numSunShadows!==l||x.numDirectionalShadows!==g||x.numPointShadows!==_||x.numSpotShadows!==v||x.numSpotMaps!==y)&&(r.sun.length=c,r.directional.length=d,r.spot.length=p,r.rectArea.length=m,r.point.length=f,r.hemi.length=h,r.sunShadow.length=l,r.sunShadowMap.length=l,r.sunShadowMatrix.length=u,r.sunShadowCascade.length=u,r.directionalShadow.length=g,r.directionalShadowMap.length=g,r.directionalShadowMatrix.length=g,r.pointShadow.length=_,r.pointShadowMap.length=_,r.pointShadowMatrix.length=_,r.spotShadow.length=v,r.spotShadowMap.length=v,r.spotLightMatrix.length=v+y-b,r.spotLightMap.length=y,r.numSpotLightShadowsWithMaps=b,x.sunLength=c,x.directionalLength=d,x.pointLength=f,x.spotLength=p,x.rectAreaLength=m,x.hemiLength=h,x.numSunShadows=l,x.numDirectionalShadows=g,x.numPointShadows=_,x.numSpotShadows=v,x.numSpotMaps=y,r.version=Ev++)},setupView:function(e,t){let n=0,s=0,c=0,l=0,u=0,d=0,f=t.matrixWorldInverse;for(let t=0,p=e.length;t<p;t++){let p=e[t];if(p.isSunLight){let e=r.sun[n];e.direction.setFromMatrixPosition(p.matrixWorld),e.direction.transformDirection(f),n++}else if(p.isDirectionalLight){let e=r.directional[s];e.direction.setFromMatrixPosition(p.matrixWorld),i.setFromMatrixPosition(p.target.matrixWorld),e.direction.sub(i),e.direction.transformDirection(f),s++}else if(p.isSpotLight){let e=r.spot[l];e.position.setFromMatrixPosition(p.matrixWorld),e.position.applyMatrix4(f),e.direction.setFromMatrixPosition(p.matrixWorld),i.setFromMatrixPosition(p.target.matrixWorld),e.direction.sub(i),e.direction.transformDirection(f),l++}else if(p.isRectAreaLight){let e=r.rectArea[u];e.position.setFromMatrixPosition(p.matrixWorld),e.position.applyMatrix4(f),o.identity(),a.copy(p.matrixWorld),a.premultiply(f),o.extractRotation(a),e.halfWidth.set(p.width*.5,0,0),e.halfHeight.set(0,p.height*.5,0),e.halfWidth.applyMatrix4(o),e.halfHeight.applyMatrix4(o),u++}else if(p.isPointLight){let e=r.point[c];e.position.setFromMatrixPosition(p.matrixWorld),e.position.applyMatrix4(f),c++}else if(p.isHemisphereLight){let e=r.hemi[d];e.direction.setFromMatrixPosition(p.matrixWorld),e.direction.transformDirection(f),d++}}},state:r}}function ny(e){let t=new ty(e),n=[],r=[],i=[],a={lightsArray:n,shadowsArray:r,lightProbeGridArray:i,camera:null,lights:t,transmissionRenderTarget:{},textureUnits:0};return{init:function(e){a.camera=e,n.length=0,r.length=0,i.length=0},state:a,setupLights:function(){t.setup(n),i.sort((e,t)=>e.priority-t.priority||e.id-t.id)},setupLightsView:function(e){t.setupView(n,e)},pushLight:function(e){e.isLightProbeGrid?i.push(e):n.push(e)},pushShadow:function(e){r.push(e)}}}function ry(e){let t=new WeakMap;return{get:function(n,r=0){let i=t.get(n),a;return i===void 0?(a=new ny(e),t.set(n,[a])):r>=i.length?(a=new ny(e),i.push(a)):a=i[r],a},dispose:function(){t=new WeakMap}}}var iy=`void main() {
	gl_Position = vec4( position, 1.0 );
}`,ay=`uniform sampler2D shadow_pass;
uniform vec2 resolution;
uniform float radius;
void main() {
	const float samples = float( VSM_SAMPLES );
	float mean = 0.0;
	float squared_mean = 0.0;
	float uvStride = samples <= 1.0 ? 0.0 : 2.0 / ( samples - 1.0 );
	float uvStart = samples <= 1.0 ? 0.0 : - 1.0;
	for ( float i = 0.0; i < samples; i ++ ) {
		float uvOffset = uvStart + i * uvStride;
		#ifdef HORIZONTAL_PASS
			vec2 distribution = textureLod( shadow_pass, ( gl_FragCoord.xy + vec2( uvOffset, 0.0 ) * radius ) / resolution, 0.0 ).rg;
			mean += distribution.x;
			squared_mean += distribution.y * distribution.y + distribution.x * distribution.x;
		#else
			float depth = textureLod( shadow_pass, ( gl_FragCoord.xy + vec2( 0.0, uvOffset ) * radius ) / resolution, 0.0 ).r;
			mean += depth;
			squared_mean += depth * depth;
		#endif
	}
	mean = mean / samples;
	squared_mean = squared_mean / samples;
	float std_dev = sqrt( max( 0.0, squared_mean - mean * mean ) );
	gl_FragColor = vec4( mean, std_dev, 0.0, 1.0 );
}`,oy=[new H(1,0,0),new H(-1,0,0),new H(0,1,0),new H(0,-1,0),new H(0,0,1),new H(0,0,-1)],sy=[new H(0,-1,0),new H(0,-1,0),new H(0,0,1),new H(0,0,-1),new H(0,-1,0),new H(0,-1,0)],cy=new W,ly=new H,uy=new H;function dy(e,t,n){let r=new gd,i=new V,a=new V,o=new ba,s=new ap,c=new op,l={},u=n.maxTextureSize,d={0:1,1:0,2:2},f=new ep({defines:{VSM_SAMPLES:8},uniforms:{shadow_pass:{value:null},resolution:{value:new V},radius:{value:4}},vertexShader:iy,fragmentShader:ay}),p=f.clone();p.defines.HORIZONTAL_PASS=1;let m=new sl;m.setAttribute(`position`,new _c(new Float32Array([-1,-1,.5,3,-1,.5,-1,3,.5]),3));let h=new mu(m,f),g=this;this.enabled=!1,this.autoUpdate=!0,this.needsUpdate=!1,this.type=1;let _=this.type;this.render=function(t,n,s){if(g.enabled===!1||g.autoUpdate===!1&&g.needsUpdate===!1||t.length===0)return;this.type===2&&(R(`WebGLShadowMap: PCFSoftShadowMap has been removed. Using PCFShadowMap instead.`),this.type=1);let c=e.getRenderTarget(),l=e.getActiveCubeFace(),d=e.getActiveMipmapLevel(),f=e.state;f.setBlending(0),f.buffers.depth.getReversed()===!0?f.buffers.color.setClear(0,0,0,0):f.buffers.color.setClear(1,1,1,1),f.buffers.depth.setTest(!0),f.setScissorTest(!1);let p=_!==this.type;p&&n.traverse(function(e){e.material&&(Array.isArray(e.material)?e.material.forEach(e=>e.needsUpdate=!0):e.material.needsUpdate=!0)});for(let c=0,l=t.length;c<l;c++){let l=t[c],d=l.shadow;if(d===void 0){R(`WebGLShadowMap:`,l,`has no shadow.`);continue}if(d.autoUpdate===!1&&d.needsUpdate===!1)continue;i.copy(d.mapSize);let m=d.getFrameExtents();i.multiply(m),a.copy(d.mapSize),(i.x>u||i.y>u)&&(i.x>u&&(a.x=Math.floor(u/m.x),i.x=a.x*m.x,d.mapSize.x=a.x),i.y>u&&(a.y=Math.floor(u/m.y),i.y=a.y*m.y,d.mapSize.y=a.y));let h=e.state.buffers.depth.getReversed();if(d.camera._reversedDepth=h,d.map===null||p===!0){if(d.map!==null&&(d.map.depthTexture!==null&&(d.map.depthTexture.dispose(),d.map.depthTexture=null),d.map.dispose()),this.type===3){if(l.isPointLight){R(`WebGLShadowMap: VSM shadow maps are not supported for PointLights. Use PCF or BasicShadowMap instead.`);continue}d.map=new Sa(i.x,i.y,{format:ln,type:St,minFilter:ft,magFilter:ft,generateMipmaps:!1}),d.map.texture.name=l.name+`.shadowMap`,d.map.depthTexture=new hf(i.x,i.y,xt),d.map.depthTexture.name=l.name+`.shadowMapDepth`,d.map.depthTexture.format=an,d.map.depthTexture.compareFunction=null,d.map.depthTexture.minFilter=lt,d.map.depthTexture.magFilter=lt}else l.isPointLight?(d.map=new ag(i.x),d.map.depthTexture=new gf(i.x,bt)):(d.map=new Sa(i.x,i.y),d.map.depthTexture=new hf(i.x,i.y,bt)),d.map.depthTexture.name=l.name+`.shadowMap`,d.map.depthTexture.format=an,this.type===1?(d.map.depthTexture.compareFunction=h?518:515,d.map.depthTexture.minFilter=ft,d.map.depthTexture.magFilter=ft):(d.map.depthTexture.compareFunction=null,d.map.depthTexture.minFilter=lt,d.map.depthTexture.magFilter=lt);d.camera.updateProjectionMatrix()}d.map.isWebGLCubeRenderTarget!==!0&&(d.map.width!==i.x||d.map.height!==i.y)&&d.map.setSize(i.x,i.y);let g=d.map.isWebGLCubeRenderTarget?6:d.getViewportCount();l.isPointLight!==!0&&d.updateMatrices(l,s);let _=d.camera.layers.mask&0xfffffffe?d.camera.layers:s.layers;for(let t=0;t<g;t++){let i=d.getCamera(t);if(l.isPointLight){let e=d.camera,n=d.matrix,r=l.distance||e.far;r!==e.far&&(e.far=r,e.updateProjectionMatrix()),ly.setFromMatrixPosition(l.matrixWorld),e.position.copy(ly),uy.copy(e.position),uy.add(oy[t]),e.up.copy(sy[t]),e.lookAt(uy),e.updateMatrixWorld(),n.makeTranslation(-ly.x,-ly.y,-ly.z),cy.multiplyMatrices(e.projectionMatrix,e.matrixWorldInverse),d._frustum.setFromProjectionMatrix(cy,e.coordinateSystem,e.reversedDepth)}if(d.map.isWebGLCubeRenderTarget)e.setRenderTarget(d.map,t),e.clear();else{t===0&&(e.setRenderTarget(d.map),e.clear());let n=d.getViewport(t);o.set(a.x*n.x,a.y*n.y,a.x*n.z,a.y*n.w),f.viewport(o)}r=d.getFrustum(t),b(n,s,i,l,_,this.type)}d.isPointLightShadow!==!0&&this.type===3&&v(d,s),d.needsUpdate=!1}_=this.type,g.needsUpdate=!1,e.setRenderTarget(c,l,d)};function v(n,r){let a=t.update(h);f.defines.VSM_SAMPLES!==n.blurSamples&&(f.defines.VSM_SAMPLES=n.blurSamples,p.defines.VSM_SAMPLES=n.blurSamples,f.needsUpdate=!0,p.needsUpdate=!0),n.mapPass===null?n.mapPass=new Sa(i.x,i.y,{format:ln,type:St}):(n.mapPass.width!==n.map.width||n.mapPass.height!==n.map.height)&&n.mapPass.setSize(n.map.width,n.map.height),f.uniforms.shadow_pass.value=n.map.depthTexture,f.uniforms.resolution.value.set(n.map.width,n.map.height),f.uniforms.radius.value=n.radius,e.setRenderTarget(n.mapPass),e.clear(),e.renderBufferDirect(r,null,a,f,h,null),p.uniforms.shadow_pass.value=n.mapPass.texture,p.uniforms.resolution.value.set(n.map.width,n.map.height),p.uniforms.radius.value=n.radius,e.setRenderTarget(n.map),e.clear(),e.renderBufferDirect(r,null,a,p,h,null)}function y(t,n,r,i){let a=null,o=r.isPointLight===!0?t.customDistanceMaterial:t.customDepthMaterial;if(o!==void 0)a=o;else if(a=r.isPointLight===!0?c:s,e.localClippingEnabled&&n.clipShadows===!0&&Array.isArray(n.clippingPlanes)&&n.clippingPlanes.length!==0||n.displacementMap&&n.displacementScale!==0||n.alphaMap&&n.alphaTest>0||n.map&&n.alphaTest>0||n.alphaToCoverage===!0){let e=a.uuid,t=n.uuid,r=l[e];r===void 0&&(r={},l[e]=r);let i=r[t];i===void 0&&(i=a.clone(),r[t]=i,n.addEventListener(`dispose`,x)),a=i}if(a.visible=n.visible,a.wireframe=n.wireframe,i===3?a.side=n.shadowSide===null?n.side:n.shadowSide:a.side=n.shadowSide===null?d[n.side]:n.shadowSide,a.alphaMap=n.alphaMap,a.alphaTest=n.alphaToCoverage===!0?.5:n.alphaTest,a.map=n.map,a.clipShadows=n.clipShadows,a.clippingPlanes=n.clippingPlanes,a.clipIntersection=n.clipIntersection,a.displacementMap=n.displacementMap,a.displacementScale=n.displacementScale,a.displacementBias=n.displacementBias,a.wireframeLinewidth=n.wireframeLinewidth,a.linewidth=n.linewidth,r.isPointLight===!0&&a.isMeshDistanceMaterial===!0){let t=e.properties.get(a);t.light=r}return a}function b(n,i,a,o,s,c){if(n.visible===!1)return;if(n.layers.test(s)&&(n.isMesh||n.isLine||n.isPoints)&&(n.castShadow||n.receiveShadow&&c===3)&&(!n.frustumCulled||n.intersectsFrustum(r))){n.modelViewMatrix.multiplyMatrices(a.matrixWorldInverse,n.matrixWorld);let r=t.update(n),s=n.material;if(Array.isArray(s)){let t=r.groups;for(let l=0,u=t.length;l<u;l++){let u=t[l],d=s[u.materialIndex];if(d&&d.visible){let t=y(n,d,o,c);n.onBeforeShadow(e,n,i,a,r,t,u),e.renderBufferDirect(a,null,r,t,n,u),n.onAfterShadow(e,n,i,a,r,t,u)}}}else if(s.visible){let t=y(n,s,o,c);n.onBeforeShadow(e,n,i,a,r,t,null),e.renderBufferDirect(a,null,r,t,n,null),n.onAfterShadow(e,n,i,a,r,t,null)}}let l=n.children;for(let e=0,t=l.length;e<t;e++)b(l[e],i,a,o,s,c)}function x(e){e.target.removeEventListener(`dispose`,x);for(let t in l){let n=l[t],r=e.target.uuid;r in n&&(n[r].dispose(),delete n[r])}}}function fy(e,t){let n=new function(){let t=!1,n=new ba,r=null,i=new ba(0,0,0,0);return{setMask:function(n){r!==n&&!t&&(e.colorMask(n,n,n,n),r=n)},setLocked:function(e){t=e},setClear:function(t,r,a,o,s){s===!0&&(t*=o,r*=o,a*=o),n.set(t,r,a,o),i.equals(n)===!1&&(e.clearColor(t,r,a,o),i.copy(n))},reset:function(){t=!1,r=null,i.set(-1,0,0,0)}}},r=new function(){let n=!1,r=!1,i=null,a=null,o=null;return{setReversed:function(e){if(r!==e){let n=t.get(`EXT_clip_control`);e?n.clipControlEXT(n.LOWER_LEFT_EXT,n.ZERO_TO_ONE_EXT):n.clipControlEXT(n.LOWER_LEFT_EXT,n.NEGATIVE_ONE_TO_ONE_EXT),r=e;let i=o;o=null,this.setClear(i)}},getReversed:function(){return r},setTest:function(t){t?ce(e.DEPTH_TEST):N(e.DEPTH_TEST)},setMask:function(t){i!==t&&!n&&(e.depthMask(t),i=t)},setFunc:function(t){if(r&&(t=gi[t]),a!==t){switch(t){case 0:e.depthFunc(e.NEVER);break;case 1:e.depthFunc(e.ALWAYS);break;case 2:e.depthFunc(e.LESS);break;case 3:e.depthFunc(e.LEQUAL);break;case 4:e.depthFunc(e.EQUAL);break;case 5:e.depthFunc(e.GEQUAL);break;case 6:e.depthFunc(e.GREATER);break;case 7:e.depthFunc(e.NOTEQUAL);break;default:e.depthFunc(e.LEQUAL)}a=t}},setLocked:function(e){n=e},setClear:function(t){o!==t&&(o=t,r&&(t=1-t),e.clearDepth(t))},reset:function(){n=!1,i=null,a=null,o=null,r=!1}}},i=new function(){let t=!1,n=null,r=null,i=null,a=null,o=null,s=null,c=null,l=null;return{setTest:function(n){t||(n?ce(e.STENCIL_TEST):N(e.STENCIL_TEST))},setMask:function(r){n!==r&&!t&&(e.stencilMask(r),n=r)},setFunc:function(t,n,o){(r!==t||i!==n||a!==o)&&(e.stencilFunc(t,n,o),r=t,i=n,a=o)},setOp:function(t,n,r){(o!==t||s!==n||c!==r)&&(e.stencilOp(t,n,r),o=t,s=n,c=r)},setLocked:function(e){t=e},setClear:function(t){l!==t&&(e.clearStencil(t),l=t)},reset:function(){t=!1,n=null,r=null,i=null,a=null,o=null,s=null,c=null,l=null}}},a={},o=new WeakMap,s={},c={},l={},u=new WeakMap,d=[],f=null,p=!1,m=null,h=null,g=null,_=null,v=null,y=null,b=null,x=new G(0,0,0),S=0,C=!1,w=null,T=null,E=null,D=null,O=null,k=e.getParameter(e.MAX_COMBINED_TEXTURE_IMAGE_UNITS),A=!1,j=0,ee=e.getParameter(e.VERSION);ee.indexOf(`WebGL`)===-1?ee.indexOf(`OpenGL ES`)!==-1&&(j=parseFloat(/^OpenGL ES (\d)/.exec(ee)[1]),A=j>=2):(j=parseFloat(/^WebGL (\d)/.exec(ee)[1]),A=j>=1);let M=null,te={},ne=e.getParameter(e.SCISSOR_BOX),re=e.getParameter(e.VIEWPORT),ie=new ba().fromArray(ne),ae=new ba().fromArray(re);function oe(t,n,r,i){let a=new Uint8Array(4),o=e.createTexture();e.bindTexture(t,o),e.texParameteri(t,e.TEXTURE_MIN_FILTER,e.NEAREST),e.texParameteri(t,e.TEXTURE_MAG_FILTER,e.NEAREST);for(let o=0;o<r;o++)t===e.TEXTURE_3D||t===e.TEXTURE_2D_ARRAY?e.texImage3D(n,0,e.RGBA,1,1,i,0,e.RGBA,e.UNSIGNED_BYTE,a):e.texImage2D(n+o,0,e.RGBA,1,1,0,e.RGBA,e.UNSIGNED_BYTE,a);return o}let se={};se[e.TEXTURE_2D]=oe(e.TEXTURE_2D,e.TEXTURE_2D,1),se[e.TEXTURE_CUBE_MAP]=oe(e.TEXTURE_CUBE_MAP,e.TEXTURE_CUBE_MAP_POSITIVE_X,6),se[e.TEXTURE_2D_ARRAY]=oe(e.TEXTURE_2D_ARRAY,e.TEXTURE_2D_ARRAY,1,1),se[e.TEXTURE_3D]=oe(e.TEXTURE_3D,e.TEXTURE_3D,1,1),n.setClear(0,0,0,1),r.setClear(1),i.setClear(0),ce(e.DEPTH_TEST),r.setFunc(3),fe(!1),pe(1),ce(e.CULL_FACE),de(0);function ce(t){s[t]!==!0&&(e.enable(t),s[t]=!0)}function N(t){s[t]!==!1&&(e.disable(t),s[t]=!1)}let le={100:e.FUNC_ADD,101:e.FUNC_SUBTRACT,102:e.FUNC_REVERSE_SUBTRACT};le[103]=e.MIN,le[104]=e.MAX;let ue={200:e.ZERO,201:e.ONE,202:e.SRC_COLOR,204:e.SRC_ALPHA,210:e.SRC_ALPHA_SATURATE,208:e.DST_COLOR,206:e.DST_ALPHA,203:e.ONE_MINUS_SRC_COLOR,205:e.ONE_MINUS_SRC_ALPHA,209:e.ONE_MINUS_DST_COLOR,207:e.ONE_MINUS_DST_ALPHA,211:e.CONSTANT_COLOR,212:e.ONE_MINUS_CONSTANT_COLOR,213:e.CONSTANT_ALPHA,214:e.ONE_MINUS_CONSTANT_ALPHA};function de(t,n,r,i,a,o,s,c,l,u){if(t===0)p===!0&&(N(e.BLEND),p=!1);else if(p===!1&&(ce(e.BLEND),p=!0),t!==5){if(t!==m||u!==C){if((h!==100||v!==100)&&(e.blendEquation(e.FUNC_ADD),h=100,v=100),u)switch(t){case 1:e.blendFuncSeparate(e.ONE,e.ONE_MINUS_SRC_ALPHA,e.ONE,e.ONE_MINUS_SRC_ALPHA);break;case 2:e.blendFunc(e.ONE,e.ONE);break;case 3:e.blendFuncSeparate(e.ZERO,e.ONE_MINUS_SRC_COLOR,e.ZERO,e.ONE);break;case 4:e.blendFuncSeparate(e.DST_COLOR,e.ONE_MINUS_SRC_ALPHA,e.ZERO,e.ONE);break;default:z(`WebGLState: Invalid blending: `,t)}else switch(t){case 1:e.blendFuncSeparate(e.SRC_ALPHA,e.ONE_MINUS_SRC_ALPHA,e.ONE,e.ONE_MINUS_SRC_ALPHA);break;case 2:e.blendFuncSeparate(e.SRC_ALPHA,e.ONE,e.ONE,e.ONE);break;case 3:z(`WebGLState: SubtractiveBlending requires material.premultipliedAlpha = true`);break;case 4:z(`WebGLState: MultiplyBlending requires material.premultipliedAlpha = true`);break;default:z(`WebGLState: Invalid blending: `,t)}g=null,_=null,y=null,b=null,x.set(0,0,0),S=0,m=t,C=u}}else a||=n,o||=r,s||=i,(n!==h||a!==v)&&(e.blendEquationSeparate(le[n],le[a]),h=n,v=a),(r!==g||i!==_||o!==y||s!==b)&&(e.blendFuncSeparate(ue[r],ue[i],ue[o],ue[s]),g=r,_=i,y=o,b=s),(c.equals(x)===!1||l!==S)&&(e.blendColor(c.r,c.g,c.b,l),x.copy(c),S=l),m=t,C=!1}function fe(t){w!==t&&(t?e.frontFace(e.CW):e.frontFace(e.CCW),w=t)}function pe(t){t===0?N(e.CULL_FACE):(ce(e.CULL_FACE),t!==T&&(t===1?e.cullFace(e.BACK):t===2?e.cullFace(e.FRONT):e.cullFace(e.FRONT_AND_BACK))),T=t}function me(t,n,i){t?(ce(e.POLYGON_OFFSET_FILL),(D!==n||O!==i)&&(D=n,O=i,r.getReversed()&&(n=-n,i=-i),e.polygonOffset(n,i))):N(e.POLYGON_OFFSET_FILL)}return{buffers:{color:n,depth:r,stencil:i},enable:ce,disable:N,bindFramebuffer:function(t,n){return t===e.FRAMEBUFFER?l[e.DRAW_FRAMEBUFFER]===n&&l[e.READ_FRAMEBUFFER]===n?!1:(e.bindFramebuffer(e.FRAMEBUFFER,n),l[e.DRAW_FRAMEBUFFER]=n,l[e.READ_FRAMEBUFFER]=n,!0):l[t]!==n&&(e.bindFramebuffer(t,n),l[t]=n,!0)},getBoundFramebuffer:function(t){return t===e.FRAMEBUFFER&&(t=e.DRAW_FRAMEBUFFER),l[t]||null},drawBuffers:function(t,n){let r=d,i=!1;if(t){(r=u.get(n))===void 0&&(r=[],u.set(n,r));let a=t.textures;if(r.length!==a.length||r[0]!==e.COLOR_ATTACHMENT0){for(let t=0,n=a.length;t<n;t++)r[t]=e.COLOR_ATTACHMENT0+t;r.length=a.length,i=!0}}else r[0]!==e.BACK&&(r[0]=e.BACK,i=!0);i&&e.drawBuffers(r)},useProgram:function(t){return f!==t&&(e.useProgram(t),f=t,!0)},setBlending:de,setMaterial:function(t,a){t.side===2?N(e.CULL_FACE):ce(e.CULL_FACE);let o=t.side===1;a&&(o=!o),fe(o),t.blending===1&&t.transparent===!1?de(0):de(t.blending,t.blendEquation,t.blendSrc,t.blendDst,t.blendEquationAlpha,t.blendSrcAlpha,t.blendDstAlpha,t.blendColor,t.blendAlpha,t.premultipliedAlpha),r.setFunc(t.depthFunc),r.setTest(t.depthTest),r.setMask(t.depthWrite),n.setMask(t.colorWrite);let s=t.stencilWrite;i.setTest(s),s&&(i.setMask(t.stencilWriteMask),i.setFunc(t.stencilFunc,t.stencilRef,t.stencilFuncMask),i.setOp(t.stencilFail,t.stencilZFail,t.stencilZPass)),me(t.polygonOffset,t.polygonOffsetFactor,t.polygonOffsetUnits),t.alphaToCoverage===!0?ce(e.SAMPLE_ALPHA_TO_COVERAGE):N(e.SAMPLE_ALPHA_TO_COVERAGE)},setFlipSided:fe,setCullFace:pe,setLineWidth:function(t){t!==E&&(A&&e.lineWidth(t),E=t)},setPolygonOffset:me,setScissorTest:function(t){t?ce(e.SCISSOR_TEST):N(e.SCISSOR_TEST)},activeTexture:function(t){t===void 0&&(t=e.TEXTURE0+k-1),M!==t&&(e.activeTexture(t),M=t)},bindTexture:function(t,n,r){r===void 0&&(r=M===null?e.TEXTURE0+k-1:M);let i=te[r];i===void 0&&(i={type:void 0,texture:void 0},te[r]=i),(i.type!==t||i.texture!==n)&&(M!==r&&(e.activeTexture(r),M=r),e.bindTexture(t,n||se[t]),i.type=t,i.texture=n)},unbindTexture:function(){let t=te[M];t!==void 0&&t.type!==void 0&&(e.bindTexture(t.type,null),t.type=void 0,t.texture=void 0)},compressedTexImage2D:function(){try{e.compressedTexImage2D(...arguments)}catch(e){z(`WebGLState:`,e)}},compressedTexImage3D:function(){try{e.compressedTexImage3D(...arguments)}catch(e){z(`WebGLState:`,e)}},texImage2D:function(){try{e.texImage2D(...arguments)}catch(e){z(`WebGLState:`,e)}},texImage3D:function(){try{e.texImage3D(...arguments)}catch(e){z(`WebGLState:`,e)}},pixelStorei:function(t,n){c[t]!==n&&(e.pixelStorei(t,n),c[t]=n)},getParameter:function(t){return c[t]===void 0?e.getParameter(t):c[t]},updateUBOMapping:function(t,n){let r=o.get(n);r===void 0&&(r=new WeakMap,o.set(n,r));let i=r.get(t);i===void 0&&(i=e.getUniformBlockIndex(n,t.name),e.uniformBlockBinding(n,i,i),r.set(t,i))},uniformBlockBinding:function(t,n,r){let i=o.get(n).get(t);a[i]!==r&&(e.bindBufferBase(e.UNIFORM_BUFFER,i,r),a[i]=r)},texStorage2D:function(){try{e.texStorage2D(...arguments)}catch(e){z(`WebGLState:`,e)}},texStorage3D:function(){try{e.texStorage3D(...arguments)}catch(e){z(`WebGLState:`,e)}},texSubImage2D:function(){try{e.texSubImage2D(...arguments)}catch(e){z(`WebGLState:`,e)}},texSubImage3D:function(){try{e.texSubImage3D(...arguments)}catch(e){z(`WebGLState:`,e)}},compressedTexSubImage2D:function(){try{e.compressedTexSubImage2D(...arguments)}catch(e){z(`WebGLState:`,e)}},compressedTexSubImage3D:function(){try{e.compressedTexSubImage3D(...arguments)}catch(e){z(`WebGLState:`,e)}},scissor:function(t){ie.equals(t)===!1&&(e.scissor(t.x,t.y,t.z,t.w),ie.copy(t))},viewport:function(t){ae.equals(t)===!1&&(e.viewport(t.x,t.y,t.z,t.w),ae.copy(t))},reset:function(){e.disable(e.BLEND),e.disable(e.CULL_FACE),e.disable(e.DEPTH_TEST),e.disable(e.POLYGON_OFFSET_FILL),e.disable(e.SCISSOR_TEST),e.disable(e.STENCIL_TEST),e.disable(e.SAMPLE_ALPHA_TO_COVERAGE),e.blendEquation(e.FUNC_ADD),e.blendFunc(e.ONE,e.ZERO),e.blendFuncSeparate(e.ONE,e.ZERO,e.ONE,e.ZERO),e.blendColor(0,0,0,0),e.colorMask(!0,!0,!0,!0),e.clearColor(0,0,0,0),e.depthMask(!0),e.depthFunc(e.LESS),r.setReversed(!1),e.clearDepth(1),e.stencilMask(0xffffffff),e.stencilFunc(e.ALWAYS,0,0xffffffff),e.stencilOp(e.KEEP,e.KEEP,e.KEEP),e.clearStencil(0),e.cullFace(e.BACK),e.frontFace(e.CCW),e.polygonOffset(0,0),e.activeTexture(e.TEXTURE0),e.bindFramebuffer(e.FRAMEBUFFER,null),e.bindFramebuffer(e.DRAW_FRAMEBUFFER,null),e.bindFramebuffer(e.READ_FRAMEBUFFER,null),e.useProgram(null),e.lineWidth(1),e.scissor(0,0,e.canvas.width,e.canvas.height),e.viewport(0,0,e.canvas.width,e.canvas.height),e.pixelStorei(e.PACK_ALIGNMENT,4),e.pixelStorei(e.UNPACK_ALIGNMENT,4),e.pixelStorei(e.UNPACK_FLIP_Y_WEBGL,!1),e.pixelStorei(e.UNPACK_PREMULTIPLY_ALPHA_WEBGL,!1),e.pixelStorei(e.UNPACK_COLORSPACE_CONVERSION_WEBGL,e.BROWSER_DEFAULT_WEBGL),e.pixelStorei(e.PACK_ROW_LENGTH,0),e.pixelStorei(e.PACK_SKIP_PIXELS,0),e.pixelStorei(e.PACK_SKIP_ROWS,0),e.pixelStorei(e.UNPACK_ROW_LENGTH,0),e.pixelStorei(e.UNPACK_IMAGE_HEIGHT,0),e.pixelStorei(e.UNPACK_SKIP_PIXELS,0),e.pixelStorei(e.UNPACK_SKIP_ROWS,0),e.pixelStorei(e.UNPACK_SKIP_IMAGES,0),s={},c={},M=null,te={},l={},a={},u=new WeakMap,d=[],f=null,p=!1,m=null,h=null,g=null,_=null,v=null,y=null,b=null,x=new G(0,0,0),S=0,C=!1,w=null,T=null,E=null,D=null,O=null,ie.set(0,0,e.canvas.width,e.canvas.height),ae.set(0,0,e.canvas.width,e.canvas.height),n.reset(),r.reset(),i.reset()}}}function py(e,t,n,r,i,a,o){let s=t.has(`WEBGL_multisampled_render_to_texture`)?t.get(`WEBGL_multisampled_render_to_texture`):null,c=typeof navigator>`u`?!1:/OculusBrowser/g.test(navigator.userAgent),l=new V,u=new WeakMap,d=new Set,f,p=new WeakMap,m=new Set,h=new FinalizationRegistry(e=>m.delete(e)),g=!1;try{g=typeof OffscreenCanvas<`u`&&new OffscreenCanvas(1,1).getContext(`2d`)!==null}catch{}function _(e,t){return g?new OffscreenCanvas(e,t):di(`canvas`)}function v(e,t,n){let r=1,i=ge(e);if((i.width>n||i.height>n)&&(r=n/Math.max(i.width,i.height)),r<1){if(typeof HTMLImageElement<`u`&&e instanceof HTMLImageElement||typeof HTMLCanvasElement<`u`&&e instanceof HTMLCanvasElement||typeof ImageBitmap<`u`&&e instanceof ImageBitmap||typeof VideoFrame<`u`&&e instanceof VideoFrame){let n=Math.floor(r*i.width),a=Math.floor(r*i.height);f===void 0&&(f=_(n,a));let o=t?_(n,a):f;return o.width=n,o.height=a,o.getContext(`2d`).drawImage(e,0,0,n,a),R(`WebGLRenderer: Texture has been resized from (`+i.width+`x`+i.height+`) to (`+n+`x`+a+`).`),o}return`data`in e&&R(`WebGLRenderer: Image in DataTexture is too big (`+i.width+`x`+i.height+`).`),e}return e}function y(e){return e.type===1015&&(t.has(`OES_texture_float_linear`)===!1||t.has(`EXT_color_buffer_float`)===!1)?!1:e.generateMipmaps}function b(t){e.generateMipmap(t)}function x(t){return t.isWebGLCubeRenderTarget?e.TEXTURE_CUBE_MAP:t.isWebGL3DRenderTarget?e.TEXTURE_3D:t.isWebGLArrayRenderTarget||t.isCompressedArrayTexture?e.TEXTURE_2D_ARRAY:e.TEXTURE_2D}function S(n,r,i,a,o,s=!1){if(n!==null){if(e[n]!==void 0)return e[n];R(`WebGLRenderer: Attempt to use non-existing WebGL internal format '`+n+`'`)}let c;a&&((c=t.get(`EXT_texture_norm16`))||R(`WebGLRenderer: Unable to use normalized textures without EXT_texture_norm16 extension`));let l=r;if(r===e.RED&&(i===e.FLOAT&&(l=e.R32F),i===e.HALF_FLOAT&&(l=e.R16F),i===e.UNSIGNED_BYTE&&(l=e.R8),i===e.UNSIGNED_SHORT&&c&&(l=c.R16_EXT),i===e.SHORT&&c&&(l=c.R16_SNORM_EXT)),r===e.RED_INTEGER&&(i===e.UNSIGNED_BYTE&&(l=e.R8UI),i===e.UNSIGNED_SHORT&&(l=e.R16UI),i===e.UNSIGNED_INT&&(l=e.R32UI),i===e.BYTE&&(l=e.R8I),i===e.SHORT&&(l=e.R16I),i===e.INT&&(l=e.R32I)),r===e.RG&&(i===e.FLOAT&&(l=e.RG32F),i===e.HALF_FLOAT&&(l=e.RG16F),i===e.UNSIGNED_BYTE&&(l=e.RG8),i===e.UNSIGNED_SHORT&&c&&(l=c.RG16_EXT),i===e.SHORT&&c&&(l=c.RG16_SNORM_EXT)),r===e.RG_INTEGER&&(i===e.UNSIGNED_BYTE&&(l=e.RG8UI),i===e.UNSIGNED_SHORT&&(l=e.RG16UI),i===e.UNSIGNED_INT&&(l=e.RG32UI),i===e.BYTE&&(l=e.RG8I),i===e.SHORT&&(l=e.RG16I),i===e.INT&&(l=e.RG32I)),r===e.RGB_INTEGER&&(i===e.UNSIGNED_BYTE&&(l=e.RGB8UI),i===e.UNSIGNED_SHORT&&(l=e.RGB16UI),i===e.UNSIGNED_INT&&(l=e.RGB32UI),i===e.BYTE&&(l=e.RGB8I),i===e.SHORT&&(l=e.RGB16I),i===e.INT&&(l=e.RGB32I)),r===e.RGBA_INTEGER&&(i===e.UNSIGNED_BYTE&&(l=e.RGBA8UI),i===e.UNSIGNED_SHORT&&(l=e.RGBA16UI),i===e.UNSIGNED_INT&&(l=e.RGBA32UI),i===e.BYTE&&(l=e.RGBA8I),i===e.SHORT&&(l=e.RGBA16I),i===e.INT&&(l=e.RGBA32I)),r===e.RGB&&(i===e.UNSIGNED_SHORT&&c&&(l=c.RGB16_EXT),i===e.SHORT&&c&&(l=c.RGB16_SNORM_EXT),i===e.UNSIGNED_INT_5_9_9_9_REV&&(l=e.RGB9_E5),i===e.UNSIGNED_INT_10F_11F_11F_REV&&(l=e.R11F_G11F_B10F)),r===e.RGBA){let t=s?ai:la.getTransfer(o);i===e.FLOAT&&(l=e.RGBA32F),i===e.HALF_FLOAT&&(l=e.RGBA16F),i===e.UNSIGNED_BYTE&&(l=t===`srgb`?e.SRGB8_ALPHA8:e.RGBA8),i===e.UNSIGNED_SHORT&&c&&(l=c.RGBA16_EXT),i===e.SHORT&&c&&(l=c.RGBA16_SNORM_EXT),i===e.UNSIGNED_SHORT_4_4_4_4&&(l=e.RGBA4),i===e.UNSIGNED_SHORT_5_5_5_1&&(l=e.RGB5_A1)}return(l===e.R16F||l===e.R32F||l===e.RG16F||l===e.RG32F||l===e.RGBA16F||l===e.RGBA32F)&&t.get(`EXT_color_buffer_float`),l}function C(t,n){let r;return t?n===null||n===1014||n===1020?r=e.DEPTH24_STENCIL8:n===1015?r=e.DEPTH32F_STENCIL8:n===1012&&(r=e.DEPTH24_STENCIL8,R(`DepthTexture: 16 bit depth attachment is not supported with stencil. Using 24-bit attachment.`)):n===null||n===1014||n===1020?r=e.DEPTH_COMPONENT24:n===1015?r=e.DEPTH_COMPONENT32F:n===1012&&(r=e.DEPTH_COMPONENT16),r}function w(e,t){return y(e)===!0||e.isFramebufferTexture&&e.minFilter!==1003&&e.minFilter!==1006?Math.log2(Math.max(t.width,t.height))+1:e.mipmaps.length>0?e.mipmaps.length:e.isCompressedTexture&&Array.isArray(e.image)?t.mipmaps.length:1}function T(e){let t=new WeakRef(e);r.get(e).__ref=t,m.add(t),h.register(e,t,t)}function E(e){let t=r.get(e).__ref;t!==void 0&&(m.delete(t),h.unregister(t))}function D(e){k(e.target)}function O(e){A(e.target)}function k(e){e.removeEventListener(`dispose`,D),E(e),function(e){let t=r.get(e);if(t.__webglInit===void 0)return;let n=e.source,i=p.get(n);if(i){let r=i[t.__cacheKey];r.usedTimes--,r.usedTimes===0&&j(e),Object.keys(i).length===0&&p.delete(n)}r.remove(e)}(e),e.isVideoTexture&&u.delete(e),e.isHTMLTexture&&d.delete(e)}function A(t){t.removeEventListener(`dispose`,O),E(t),function(t){let n=r.get(t);n.__depthDisposeCallback&&n.__depthDisposeCallback();let i=t.depthTexture;if(i&&i.renderTarget===t&&k(i),t.isWebGLCubeRenderTarget)for(let t=0;t<6;t++){if(Array.isArray(n.__webglFramebuffer[t]))for(let r=0;r<n.__webglFramebuffer[t].length;r++)e.deleteFramebuffer(n.__webglFramebuffer[t][r]);else e.deleteFramebuffer(n.__webglFramebuffer[t]);n.__webglDepthbuffer&&e.deleteRenderbuffer(n.__webglDepthbuffer[t])}else{if(Array.isArray(n.__webglFramebuffer))for(let t=0;t<n.__webglFramebuffer.length;t++)e.deleteFramebuffer(n.__webglFramebuffer[t]);else e.deleteFramebuffer(n.__webglFramebuffer);if(n.__webglDepthbuffer&&e.deleteRenderbuffer(n.__webglDepthbuffer),n.__webglMultisampledFramebuffer&&e.deleteFramebuffer(n.__webglMultisampledFramebuffer),n.__webglColorRenderbuffer)for(let t=0;t<n.__webglColorRenderbuffer.length;t++)n.__webglColorRenderbuffer[t]&&e.deleteRenderbuffer(n.__webglColorRenderbuffer[t]);n.__webglDepthRenderbuffer&&e.deleteRenderbuffer(n.__webglDepthRenderbuffer)}let a=t.textures;for(let t=0,n=a.length;t<n;t++){let n=r.get(a[t]);n.__webglTexture&&(e.deleteTexture(n.__webglTexture),o.memory.textures--),r.remove(a[t])}r.remove(t)}(t)}function j(t){let n=r.get(t);e.deleteTexture(n.__webglTexture);let i=t.source,a=p.get(i);delete a[n.__cacheKey],o.memory.textures--}let ee=0;function M(t,i){let a=r.get(t);if(t.isVideoTexture&&function(e){let t=o.render.frame;u.get(e)!==t&&(u.set(e,t),e.update())}(t),t.isRenderTargetTexture===!1&&t.isExternalTexture!==!0&&t.version>0&&a.__version!==t.version){let e=t.image;if(e===null)R(`WebGLRenderer: Texture marked for update but no image data found.`);else if(e.complete===!1)R(`WebGLRenderer: Texture marked for update but image is incomplete`);else{ce(a,t,i);return}}else t.isExternalTexture&&(a.__webglTexture=t.sourceTexture?t.sourceTexture:null);n.bindTexture(e.TEXTURE_2D,a.__webglTexture,e.TEXTURE0+i)}function te(t,o){let s=r.get(t);t.version>0&&s.__version!==t.version?function(t,o,s){if(o.image.length!==6)return;let c=oe(t,o),l=o.source;n.bindTexture(e.TEXTURE_CUBE_MAP,t.__webglTexture,e.TEXTURE0+s);let u=r.get(l);if(l.version!==u.__version||c===!0){n.activeTexture(e.TEXTURE0+s);let t=la.getPrimaries(la.workingColorSpace),r=o.colorSpace===``?null:la.getPrimaries(o.colorSpace),d=o.colorSpace===``||t===r?e.NONE:e.BROWSER_DEFAULT_WEBGL;n.pixelStorei(e.UNPACK_FLIP_Y_WEBGL,o.flipY),n.pixelStorei(e.UNPACK_PREMULTIPLY_ALPHA_WEBGL,o.premultiplyAlpha),n.pixelStorei(e.UNPACK_ALIGNMENT,o.unpackAlignment),n.pixelStorei(e.UNPACK_COLORSPACE_CONVERSION_WEBGL,d);let f=o.isCompressedTexture||o.image[0].isCompressedTexture,p=o.image[0]&&o.image[0].isDataTexture,m=[];for(let e=0;e<6;e++)!f&&!p?m[e]=v(o.image[e],!0,i.maxCubemapSize):m[e]=p?o.image[e].image:o.image[e],m[e]=he(o,m[e]);let h=m[0],g=a.convert(o.format,o.colorSpace),_=a.convert(o.type),x=S(o.internalFormat,g,_,o.normalized,o.colorSpace),T=o.isVideoTexture!==!0,E=u.__version===void 0||c===!0,D=l.dataReady,O=w(o,h),k;if(ae(e.TEXTURE_CUBE_MAP,o),o.isDepthTexture){if(x=C(o.format===on,o.type),E){if(T)n.texStorage2D(e.TEXTURE_CUBE_MAP,1,x,h.width,h.height);else for(let t=0;t<6;t++)n.texImage2D(e.TEXTURE_CUBE_MAP_POSITIVE_X+t,0,x,h.width,h.height,0,g,_,null)}}else if(f){T&&E&&n.texStorage2D(e.TEXTURE_CUBE_MAP,O,x,h.width,h.height);for(let t=0;t<6;t++){k=m[t].mipmaps;for(let r=0;r<k.length;r++){let i=k[r];o.format===1023?T?D&&n.texSubImage2D(e.TEXTURE_CUBE_MAP_POSITIVE_X+t,r,0,0,i.width,i.height,g,_,i.data):n.texImage2D(e.TEXTURE_CUBE_MAP_POSITIVE_X+t,r,x,i.width,i.height,0,g,_,i.data):g===null?R(`WebGLRenderer: Attempt to load unsupported compressed texture format in .setTextureCube()`):T?D&&n.compressedTexSubImage2D(e.TEXTURE_CUBE_MAP_POSITIVE_X+t,r,0,0,i.width,i.height,g,i.data):n.compressedTexImage2D(e.TEXTURE_CUBE_MAP_POSITIVE_X+t,r,x,i.width,i.height,0,i.data)}}}else{if(k=o.mipmaps,T&&E){k.length>0&&O++;let t=ge(m[0]);n.texStorage2D(e.TEXTURE_CUBE_MAP,O,x,t.width,t.height)}for(let t=0;t<6;t++)if(p){T?D&&n.texSubImage2D(e.TEXTURE_CUBE_MAP_POSITIVE_X+t,0,0,0,m[t].width,m[t].height,g,_,m[t].data):n.texImage2D(e.TEXTURE_CUBE_MAP_POSITIVE_X+t,0,x,m[t].width,m[t].height,0,g,_,m[t].data);for(let r=0;r<k.length;r++){let i=k[r].image[t].image;T?D&&n.texSubImage2D(e.TEXTURE_CUBE_MAP_POSITIVE_X+t,r+1,0,0,i.width,i.height,g,_,i.data):n.texImage2D(e.TEXTURE_CUBE_MAP_POSITIVE_X+t,r+1,x,i.width,i.height,0,g,_,i.data)}}else{T?D&&n.texSubImage2D(e.TEXTURE_CUBE_MAP_POSITIVE_X+t,0,0,0,g,_,m[t]):n.texImage2D(e.TEXTURE_CUBE_MAP_POSITIVE_X+t,0,x,g,_,m[t]);for(let r=0;r<k.length;r++){let i=k[r];T?D&&n.texSubImage2D(e.TEXTURE_CUBE_MAP_POSITIVE_X+t,r+1,0,0,g,_,i.image[t]):n.texImage2D(e.TEXTURE_CUBE_MAP_POSITIVE_X+t,r+1,x,g,_,i.image[t])}}}y(o)&&o.mipmapsAutoUpdate===!0&&b(e.TEXTURE_CUBE_MAP),u.__version=l.version,o.onUpdate&&o.onUpdate(o)}t.__version=o.version}(s,t,o):n.bindTexture(e.TEXTURE_CUBE_MAP,s.__webglTexture,e.TEXTURE0+o)}let ne={[ot]:e.REPEAT,[st]:e.CLAMP_TO_EDGE,[ct]:e.MIRRORED_REPEAT},re={[lt]:e.NEAREST,[ut]:e.NEAREST_MIPMAP_NEAREST,[dt]:e.NEAREST_MIPMAP_LINEAR,[ft]:e.LINEAR,[pt]:e.LINEAR_MIPMAP_NEAREST,[mt]:e.LINEAR_MIPMAP_LINEAR},ie={512:e.NEVER,519:e.ALWAYS,513:e.LESS,515:e.LEQUAL,514:e.EQUAL,518:e.GEQUAL,516:e.GREATER,517:e.NOTEQUAL};function ae(n,a){let o=a.magFilter,s=a.minFilter;if(a.type===1015&&a.format!==1026&&a.format!==1027&&t.has(`OES_texture_float_linear`)===!1&&((o!==1003||s!==1003&&s!==1004)&&hi(`WebGLRenderer: Unable to use linear filtering with floating point textures. OES_texture_float_linear not supported on this device. Falling back to nearest filtering.`),o=lt,s=s!==1003&&s!==1006&&a.mipmaps.length>0?ut:lt),e.texParameteri(n,e.TEXTURE_WRAP_S,ne[a.wrapS]),e.texParameteri(n,e.TEXTURE_WRAP_T,ne[a.wrapT]),(n===e.TEXTURE_3D||n===e.TEXTURE_2D_ARRAY)&&e.texParameteri(n,e.TEXTURE_WRAP_R,ne[a.wrapR]),e.texParameteri(n,e.TEXTURE_MAG_FILTER,re[o]),e.texParameteri(n,e.TEXTURE_MIN_FILTER,re[s]),a.compareFunction&&(e.texParameteri(n,e.TEXTURE_COMPARE_MODE,e.COMPARE_REF_TO_TEXTURE),e.texParameteri(n,e.TEXTURE_COMPARE_FUNC,ie[a.compareFunction])),t.has(`EXT_texture_filter_anisotropic`)===!0){if(a.magFilter===1003||a.minFilter!==1005&&a.minFilter!==1008||a.type===1015&&t.has(`OES_texture_float_linear`)===!1)return;if(a.anisotropy>1||r.get(a).__currentAnisotropy){let o=t.get(`EXT_texture_filter_anisotropic`);e.texParameterf(n,o.TEXTURE_MAX_ANISOTROPY_EXT,Math.min(a.anisotropy,i.getMaxAnisotropy())),r.get(a).__currentAnisotropy=a.anisotropy}}}function oe(t,n){let r=!1;t.__webglInit===void 0&&(t.__webglInit=!0,n.addEventListener(`dispose`,D),T(n));let i=n.source,a=p.get(i);a===void 0&&(a={},p.set(i,a));let s=function(e){let t=[];return t.push(e.wrapS),t.push(e.wrapT),t.push(e.wrapR||0),t.push(e.magFilter),t.push(e.minFilter),t.push(e.anisotropy),t.push(e.internalFormat),t.push(e.format),t.push(e.type),t.push(e.generateMipmaps),t.push(e.mipmapsAutoUpdate),t.push(e.premultiplyAlpha),t.push(e.flipY),t.push(e.unpackAlignment),t.push(e.colorSpace),t.join()}(n);if(s!==t.__cacheKey){a[s]===void 0&&(a[s]={texture:e.createTexture(),usedTimes:0},o.memory.textures++,r=!0),a[s].usedTimes++;let i=a[t.__cacheKey];i!==void 0&&(a[t.__cacheKey].usedTimes--,i.usedTimes===0&&j(n)),t.__cacheKey=s,t.__webglTexture=a[s].texture}return r}function se(e,t,n){return Math.floor(Math.floor(e/n)/t)}function ce(t,o,s){let c=e.TEXTURE_2D;(o.isDataArrayTexture||o.isCompressedArrayTexture)&&(c=e.TEXTURE_2D_ARRAY),o.isData3DTexture&&(c=e.TEXTURE_3D);let l=oe(t,o),u=o.source;n.bindTexture(c,t.__webglTexture,e.TEXTURE0+s);let f=r.get(u);if(u.version!==f.__version||l===!0){if(n.activeTexture(e.TEXTURE0+s),!(typeof ImageBitmap<`u`&&o.image instanceof ImageBitmap)){let t=la.getPrimaries(la.workingColorSpace),r=o.colorSpace===``?null:la.getPrimaries(o.colorSpace),i=o.colorSpace===``||t===r?e.NONE:e.BROWSER_DEFAULT_WEBGL;n.pixelStorei(e.UNPACK_FLIP_Y_WEBGL,o.flipY),n.pixelStorei(e.UNPACK_PREMULTIPLY_ALPHA_WEBGL,o.premultiplyAlpha),n.pixelStorei(e.UNPACK_COLORSPACE_CONVERSION_WEBGL,i)}n.pixelStorei(e.UNPACK_ALIGNMENT,o.unpackAlignment);let r=v(o.image,!1,i.maxTextureSize);r=he(o,r);let p=a.convert(o.format,o.colorSpace),m=a.convert(o.type),h=S(o.internalFormat,p,m,o.normalized,o.colorSpace,o.isVideoTexture);ae(c,o);let g,_=o.mipmaps,x=o.isVideoTexture!==!0,T=f.__version===void 0||l===!0,E=u.dataReady,D=w(o,r);if(o.isDepthTexture)h=C(o.format===on,o.type),T&&(x?n.texStorage2D(e.TEXTURE_2D,1,h,r.width,r.height):n.texImage2D(e.TEXTURE_2D,0,h,r.width,r.height,0,p,m,null));else if(o.isDataTexture){if(_.length>0){x&&T&&n.texStorage2D(e.TEXTURE_2D,D,h,_[0].width,_[0].height);for(let t=0,r=_.length;t<r;t++)g=_[t],x?E&&n.texSubImage2D(e.TEXTURE_2D,t,0,0,g.width,g.height,p,m,g.data):n.texImage2D(e.TEXTURE_2D,t,h,g.width,g.height,0,p,m,g.data);o.generateMipmaps=!1}else x?(T&&n.texStorage2D(e.TEXTURE_2D,D,h,r.width,r.height),E&&function(t,r,i,a){let o=t.updateRanges;if(o.length===0)n.texSubImage2D(e.TEXTURE_2D,0,0,0,r.width,r.height,i,a,r.data);else{o.sort((e,t)=>e.start-t.start);let s=0;for(let e=1;e<o.length;e++){let t=o[s],n=o[e],i=t.start+t.count,a=se(n.start,r.width,4),c=se(t.start,r.width,4);n.start<=i+1&&a===c&&se(n.start+n.count-1,r.width,4)===a?t.count=Math.max(t.count,n.start+n.count-t.start):(++s,o[s]=n)}o.length=s+1;let c=n.getParameter(e.UNPACK_ROW_LENGTH),l=n.getParameter(e.UNPACK_SKIP_PIXELS),u=n.getParameter(e.UNPACK_SKIP_ROWS);n.pixelStorei(e.UNPACK_ROW_LENGTH,r.width);for(let t=0,s=o.length;t<s;t++){let s=o[t],c=Math.floor(s.start/4),l=Math.ceil(s.count/4),u=c%r.width,d=Math.floor(c/r.width);n.pixelStorei(e.UNPACK_SKIP_PIXELS,u),n.pixelStorei(e.UNPACK_SKIP_ROWS,d),n.texSubImage2D(e.TEXTURE_2D,0,u,d,l,1,i,a,r.data)}t.clearUpdateRanges(),n.pixelStorei(e.UNPACK_ROW_LENGTH,c),n.pixelStorei(e.UNPACK_SKIP_PIXELS,l),n.pixelStorei(e.UNPACK_SKIP_ROWS,u)}}(o,r,p,m)):n.texImage2D(e.TEXTURE_2D,0,h,r.width,r.height,0,p,m,r.data)}else if(o.isCompressedTexture){if(o.isCompressedArrayTexture){x&&T&&n.texStorage3D(e.TEXTURE_2D_ARRAY,D,h,_[0].width,_[0].height,r.depth);for(let t=0,i=_.length;t<i;t++)if(g=_[t],o.format!==1023){if(p!==null){if(x){if(E){if(o.layerUpdates.size>0){let r=ng(g.width,g.height,o.format,o.type);for(let i of o.layerUpdates){let a=g.data.subarray(i*r/g.data.BYTES_PER_ELEMENT,(i+1)*r/g.data.BYTES_PER_ELEMENT);n.compressedTexSubImage3D(e.TEXTURE_2D_ARRAY,t,0,0,i,g.width,g.height,1,p,a)}}else n.compressedTexSubImage3D(e.TEXTURE_2D_ARRAY,t,0,0,0,g.width,g.height,r.depth,p,g.data)}}else n.compressedTexImage3D(e.TEXTURE_2D_ARRAY,t,h,g.width,g.height,r.depth,0,g.data,0,0)}else R(`WebGLRenderer: Attempt to load unsupported compressed texture format in .uploadTexture()`)}else x?E&&n.texSubImage3D(e.TEXTURE_2D_ARRAY,t,0,0,0,g.width,g.height,r.depth,p,m,g.data):n.texImage3D(e.TEXTURE_2D_ARRAY,t,h,g.width,g.height,r.depth,0,p,m,g.data);o.layerUpdates.size>0&&o.clearLayerUpdates()}else{x&&T&&n.texStorage2D(e.TEXTURE_2D,D,h,_[0].width,_[0].height);for(let t=0,r=_.length;t<r;t++)g=_[t],o.format===1023?x?E&&n.texSubImage2D(e.TEXTURE_2D,t,0,0,g.width,g.height,p,m,g.data):n.texImage2D(e.TEXTURE_2D,t,h,g.width,g.height,0,p,m,g.data):p===null?R(`WebGLRenderer: Attempt to load unsupported compressed texture format in .uploadTexture()`):x?E&&n.compressedTexSubImage2D(e.TEXTURE_2D,t,0,0,g.width,g.height,p,g.data):n.compressedTexImage2D(e.TEXTURE_2D,t,h,g.width,g.height,0,g.data)}}else if(o.isDataArrayTexture){if(x){if(T&&n.texStorage3D(e.TEXTURE_2D_ARRAY,D,h,r.width,r.height,r.depth),E){if(o.layerUpdates.size>0){let t=ng(r.width,r.height,o.format,o.type);for(let i of o.layerUpdates){let a=r.data.subarray(i*t/r.data.BYTES_PER_ELEMENT,(i+1)*t/r.data.BYTES_PER_ELEMENT);n.texSubImage3D(e.TEXTURE_2D_ARRAY,0,0,0,i,r.width,r.height,1,p,m,a)}o.clearLayerUpdates()}else n.texSubImage3D(e.TEXTURE_2D_ARRAY,0,0,0,0,r.width,r.height,r.depth,p,m,r.data)}}else n.texImage3D(e.TEXTURE_2D_ARRAY,0,h,r.width,r.height,r.depth,0,p,m,r.data)}else if(o.isData3DTexture)x?(T&&n.texStorage3D(e.TEXTURE_3D,D,h,r.width,r.height,r.depth),E&&n.texSubImage3D(e.TEXTURE_3D,0,0,0,0,r.width,r.height,r.depth,p,m,r.data)):n.texImage3D(e.TEXTURE_3D,0,h,r.width,r.height,r.depth,0,p,m,r.data);else if(o.isFramebufferTexture){if(T){if(x)n.texStorage2D(e.TEXTURE_2D,D,h,r.width,r.height);else{let t=r.width,i=r.height;for(let r=0;r<D;r++)n.texImage2D(e.TEXTURE_2D,r,h,t,i,0,p,m,null),t>>=1,i>>=1}}}else if(o.isHTMLTexture){if(typeof e.texElementSubImage2D==`function`){let i=e.canvas,a;if(i.getAttribute(`content`)!==`drawable`&&i.setAttribute(`content`,`drawable`),r.hasAttribute(`drawable`)||r.setAttribute(`drawable`,``),r.parentNode!==i){i.appendChild(r),d.add(o),i.onpaint=e=>{let t=e.changedElements;for(let e of d)t.includes(e.image)&&(e.needsUpdate=!0)},i.requestPaint();return}try{a=i.getElementImageDefaultSize(r)}catch(e){if(e.name!==`InvalidStateError`)throw e;i.requestPaint();return}let s=Math.ceil(a.width),c=Math.ceil(a.height);if(s===0||c===0)return;(T||t.__width!==s||t.__height!==c)&&(n.texImage2D(e.TEXTURE_2D,0,e.RGBA8,s,c,0,e.RGBA,e.UNSIGNED_BYTE,null),t.__width=s,t.__height=c),e.texElementSubImage2D(e.TEXTURE_2D,0,0,0,r,{width:s,height:c}),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_MIN_FILTER,e.LINEAR),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_WRAP_S,e.CLAMP_TO_EDGE),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_WRAP_T,e.CLAMP_TO_EDGE)}}else if(_.length>0){if(x&&T){let t=ge(_[0]);n.texStorage2D(e.TEXTURE_2D,D,h,t.width,t.height)}for(let t=0,r=_.length;t<r;t++)g=_[t],x?E&&n.texSubImage2D(e.TEXTURE_2D,t,0,0,p,m,g):n.texImage2D(e.TEXTURE_2D,t,h,p,m,g);o.generateMipmaps=!1}else if(x){if(T){let t=ge(r);n.texStorage2D(e.TEXTURE_2D,D,h,t.width,t.height)}E&&n.texSubImage2D(e.TEXTURE_2D,0,0,0,p,m,r)}else n.texImage2D(e.TEXTURE_2D,0,h,p,m,r);y(o)&&o.mipmapsAutoUpdate===!0&&b(c),f.__version=u.version,o.onUpdate&&o.onUpdate(o)}t.__version=o.version}function N(t,i,o,c,l,u){let d=a.convert(o.format,o.colorSpace),f=a.convert(o.type),p=S(o.internalFormat,d,f,o.normalized,o.colorSpace),m=r.get(i),h=r.get(o);if(h.__renderTarget=i,!m.__hasExternalTextures){let t=Math.max(1,i.width>>u),r=Math.max(1,i.height>>u);l===e.TEXTURE_3D||l===e.TEXTURE_2D_ARRAY?n.texImage3D(l,u,p,t,r,i.depth,0,d,f,null):n.texImage2D(l,u,p,t,r,0,d,f,null)}n.bindFramebuffer(e.FRAMEBUFFER,t),me(i)?s.framebufferTexture2DMultisampleEXT(e.FRAMEBUFFER,c,l,h.__webglTexture,0,pe(i)):(l===e.TEXTURE_2D||l>=e.TEXTURE_CUBE_MAP_POSITIVE_X&&l<=e.TEXTURE_CUBE_MAP_NEGATIVE_Z)&&e.framebufferTexture2D(e.FRAMEBUFFER,c,l,h.__webglTexture,u),n.bindFramebuffer(e.FRAMEBUFFER,null)}function le(t,n,r){if(e.bindRenderbuffer(e.RENDERBUFFER,t),n.depthBuffer){let i=n.depthTexture,a=i&&i.isDepthTexture?i.type:null,o=C(n.stencilBuffer,a),c=n.stencilBuffer?e.DEPTH_STENCIL_ATTACHMENT:e.DEPTH_ATTACHMENT;me(n)?s.renderbufferStorageMultisampleEXT(e.RENDERBUFFER,pe(n),o,n.width,n.height):r?e.renderbufferStorageMultisample(e.RENDERBUFFER,pe(n),o,n.width,n.height):e.renderbufferStorage(e.RENDERBUFFER,o,n.width,n.height),e.framebufferRenderbuffer(e.FRAMEBUFFER,c,e.RENDERBUFFER,t)}else{let t=n.textures;for(let i=0;i<t.length;i++){let o=t[i],c=a.convert(o.format,o.colorSpace),l=a.convert(o.type),u=S(o.internalFormat,c,l,o.normalized,o.colorSpace);me(n)?s.renderbufferStorageMultisampleEXT(e.RENDERBUFFER,pe(n),u,n.width,n.height):r?e.renderbufferStorageMultisample(e.RENDERBUFFER,pe(n),u,n.width,n.height):e.renderbufferStorage(e.RENDERBUFFER,u,n.width,n.height)}}e.bindRenderbuffer(e.RENDERBUFFER,null)}function ue(t,i,a){let o=i.isWebGLCubeRenderTarget===!0;if(n.bindFramebuffer(e.FRAMEBUFFER,t),!(i.depthTexture&&i.depthTexture.isDepthTexture))throw Error(`THREE.WebGLTextures: renderTarget.depthTexture must be an instance of THREE.DepthTexture.`);let c=r.get(i.depthTexture);c.__renderTarget=i;let l=o?i.depthTexture.image[0]:i.depthTexture.image;c.__webglTexture&&l.width===i.width&&l.height===i.height||(l.width=i.width,l.height=i.height,i.depthTexture.needsUpdate=!0),o?te(i.depthTexture,0):M(i.depthTexture,0);let u=c.__webglTexture,d=pe(i),f=o?e.TEXTURE_CUBE_MAP_POSITIVE_X+a:e.TEXTURE_2D,p=i.depthTexture.format===1027?e.DEPTH_STENCIL_ATTACHMENT:e.DEPTH_ATTACHMENT;if(i.depthTexture.format===1026)me(i)?s.framebufferTexture2DMultisampleEXT(e.FRAMEBUFFER,p,f,u,0,d):e.framebufferTexture2D(e.FRAMEBUFFER,p,f,u,0);else if(i.depthTexture.format===1027)me(i)?s.framebufferTexture2DMultisampleEXT(e.FRAMEBUFFER,p,f,u,0,d):e.framebufferTexture2D(e.FRAMEBUFFER,p,f,u,0);else throw Error(`THREE.WebGLTextures: Unknown depthTexture format.`)}function de(t){let i=r.get(t),a=t.isWebGLCubeRenderTarget===!0;if(i.__boundDepthTexture!==t.depthTexture){let e=t.depthTexture;if(i.__depthDisposeCallback&&i.__depthDisposeCallback(),e){let t=()=>{delete i.__boundDepthTexture,delete i.__depthDisposeCallback,e.removeEventListener(`dispose`,t)};e.addEventListener(`dispose`,t),i.__depthDisposeCallback=t}i.__boundDepthTexture=e}if(t.depthTexture&&!i.__autoAllocateDepthBuffer){if(a)for(let e=0;e<6;e++)ue(i.__webglFramebuffer[e],t,e);else t.texture.mipmaps.length>0?ue(i.__webglFramebuffer[0],t,0):ue(i.__webglFramebuffer,t,0)}else if(a){i.__webglDepthbuffer=[];for(let r=0;r<6;r++)if(n.bindFramebuffer(e.FRAMEBUFFER,i.__webglFramebuffer[r]),i.__webglDepthbuffer[r]===void 0)i.__webglDepthbuffer[r]=e.createRenderbuffer(),le(i.__webglDepthbuffer[r],t,!1);else{let n=t.stencilBuffer?e.DEPTH_STENCIL_ATTACHMENT:e.DEPTH_ATTACHMENT,a=i.__webglDepthbuffer[r];e.bindRenderbuffer(e.RENDERBUFFER,a),e.framebufferRenderbuffer(e.FRAMEBUFFER,n,e.RENDERBUFFER,a)}}else if(t.texture.mipmaps.length>0?n.bindFramebuffer(e.FRAMEBUFFER,i.__webglFramebuffer[0]):n.bindFramebuffer(e.FRAMEBUFFER,i.__webglFramebuffer),i.__webglDepthbuffer===void 0)i.__webglDepthbuffer=e.createRenderbuffer(),le(i.__webglDepthbuffer,t,!1);else{let n=t.stencilBuffer?e.DEPTH_STENCIL_ATTACHMENT:e.DEPTH_ATTACHMENT,r=i.__webglDepthbuffer;e.bindRenderbuffer(e.RENDERBUFFER,r),e.framebufferRenderbuffer(e.FRAMEBUFFER,n,e.RENDERBUFFER,r)}n.bindFramebuffer(e.FRAMEBUFFER,null)}let fe=[];function pe(e){return Math.min(i.maxSamples,e.samples)}function me(e){let n=r.get(e);return e.samples>0&&t.has(`WEBGL_multisampled_render_to_texture`)===!0&&n.__useRenderToTexture!==!1}function he(e,t){let n=e.colorSpace,r=e.format,i=e.type;return e.isCompressedTexture===!0||e.isVideoTexture===!0||n!==`srgb-linear`&&n!==``&&(la.getTransfer(n)===`srgb`?(r!==1023||i!==1009)&&R(`WebGLTextures: sRGB encoded textures have to use RGBAFormat and UnsignedByteType.`):z(`WebGLTextures: Unsupported texture color space:`,n)),t}function ge(e){return typeof HTMLImageElement<`u`&&e instanceof HTMLImageElement?(l.width=e.naturalWidth||e.width,l.height=e.naturalHeight||e.height):typeof VideoFrame<`u`&&e instanceof VideoFrame?(l.width=e.displayWidth,l.height=e.displayHeight):(l.width=e.width,l.height=e.height),l}this.allocateTextureUnit=function(){let e=ee;return e>=i.maxTextures&&R(`WebGLTextures: Trying to use `+(e+1)+` texture units while this GPU supports only `+i.maxTextures),ee+=1,e},this.resetTextureUnits=function(){ee=0},this.getTextureUnits=function(){return ee},this.setTextureUnits=function(e){ee=e},this.setTexture2D=M,this.setTexture2DArray=function(t,i){let a=r.get(t);t.isRenderTargetTexture===!1&&t.version>0&&a.__version!==t.version?ce(a,t,i):(t.isExternalTexture&&(a.__webglTexture=t.sourceTexture?t.sourceTexture:null),n.bindTexture(e.TEXTURE_2D_ARRAY,a.__webglTexture,e.TEXTURE0+i))},this.setTexture3D=function(t,i){let a=r.get(t);t.isRenderTargetTexture===!1&&t.version>0&&a.__version!==t.version?ce(a,t,i):n.bindTexture(e.TEXTURE_3D,a.__webglTexture,e.TEXTURE0+i)},this.setTextureCube=te,this.rebindTextures=function(t,n,i){let a=r.get(t);n!==void 0&&N(a.__webglFramebuffer,t,t.texture,e.COLOR_ATTACHMENT0,e.TEXTURE_2D,0),i!==void 0&&de(t)},this.setupRenderTarget=function(t){let i=t.texture,s=r.get(t),c=r.get(i);t.addEventListener(`dispose`,O),T(t);let l=t.textures,u=t.isWebGLCubeRenderTarget===!0,d=l.length>1;if(d||(c.__webglTexture===void 0&&(c.__webglTexture=e.createTexture()),c.__version=i.version,o.memory.textures++),u){s.__webglFramebuffer=[];for(let t=0;t<6;t++)if(i.mipmaps.length>0){s.__webglFramebuffer[t]=[];for(let n=0;n<i.mipmaps.length;n++)s.__webglFramebuffer[t][n]=e.createFramebuffer()}else s.__webglFramebuffer[t]=e.createFramebuffer()}else{if(i.mipmaps.length>0){s.__webglFramebuffer=[];for(let t=0;t<i.mipmaps.length;t++)s.__webglFramebuffer[t]=e.createFramebuffer()}else s.__webglFramebuffer=e.createFramebuffer();if(d)for(let t=0,n=l.length;t<n;t++){let n=r.get(l[t]);n.__webglTexture===void 0&&(n.__webglTexture=e.createTexture(),o.memory.textures++)}if(t.samples>0&&me(t)===!1){s.__webglMultisampledFramebuffer=e.createFramebuffer(),s.__webglColorRenderbuffer=[],n.bindFramebuffer(e.FRAMEBUFFER,s.__webglMultisampledFramebuffer);for(let n=0;n<l.length;n++){let r=l[n];s.__webglColorRenderbuffer[n]=e.createRenderbuffer(),e.bindRenderbuffer(e.RENDERBUFFER,s.__webglColorRenderbuffer[n]);let i=a.convert(r.format,r.colorSpace),o=a.convert(r.type),c=S(r.internalFormat,i,o,r.normalized,r.colorSpace,t.isXRRenderTarget===!0),u=pe(t);e.renderbufferStorageMultisample(e.RENDERBUFFER,u,c,t.width,t.height),e.framebufferRenderbuffer(e.FRAMEBUFFER,e.COLOR_ATTACHMENT0+n,e.RENDERBUFFER,s.__webglColorRenderbuffer[n])}e.bindRenderbuffer(e.RENDERBUFFER,null),t.depthBuffer&&(s.__webglDepthRenderbuffer=e.createRenderbuffer(),le(s.__webglDepthRenderbuffer,t,!0)),n.bindFramebuffer(e.FRAMEBUFFER,null)}}if(u){n.bindTexture(e.TEXTURE_CUBE_MAP,c.__webglTexture),ae(e.TEXTURE_CUBE_MAP,i);for(let n=0;n<6;n++)if(i.mipmaps.length>0)for(let r=0;r<i.mipmaps.length;r++)N(s.__webglFramebuffer[n][r],t,i,e.COLOR_ATTACHMENT0,e.TEXTURE_CUBE_MAP_POSITIVE_X+n,r);else N(s.__webglFramebuffer[n],t,i,e.COLOR_ATTACHMENT0,e.TEXTURE_CUBE_MAP_POSITIVE_X+n,0);y(i)?b(e.TEXTURE_CUBE_MAP):i.mipmaps.length>0&&e.texParameteri(e.TEXTURE_CUBE_MAP,e.TEXTURE_MAX_LEVEL,i.mipmaps.length-1),n.unbindTexture()}else if(d){for(let i=0,a=l.length;i<a;i++){let a=l[i],o=r.get(a),c=e.TEXTURE_2D;(t.isWebGL3DRenderTarget||t.isWebGLArrayRenderTarget)&&(c=t.isWebGL3DRenderTarget?e.TEXTURE_3D:e.TEXTURE_2D_ARRAY),n.bindTexture(c,o.__webglTexture),ae(c,a),N(s.__webglFramebuffer,t,a,e.COLOR_ATTACHMENT0+i,c,0),y(a)&&b(c)}n.unbindTexture()}else{let r=e.TEXTURE_2D;if((t.isWebGL3DRenderTarget||t.isWebGLArrayRenderTarget)&&(r=t.isWebGL3DRenderTarget?e.TEXTURE_3D:e.TEXTURE_2D_ARRAY),n.bindTexture(r,c.__webglTexture),ae(r,i),i.mipmaps.length>0)for(let n=0;n<i.mipmaps.length;n++)N(s.__webglFramebuffer[n],t,i,e.COLOR_ATTACHMENT0,r,n);else N(s.__webglFramebuffer,t,i,e.COLOR_ATTACHMENT0,r,0);y(i)?b(r):i.mipmaps.length>0&&e.texParameteri(r,e.TEXTURE_MAX_LEVEL,i.mipmaps.length-1),n.unbindTexture()}t.depthBuffer&&de(t)},this.updateRenderTargetMipmap=function(e){let t=e.textures;for(let i=0,a=t.length;i<a;i++){let a=t[i];if(y(a)&&a.mipmapsAutoUpdate===!0){let t=x(e),i=r.get(a).__webglTexture;n.bindTexture(t,i),b(t),n.unbindTexture()}}},this.updateMultisampleRenderTarget=function(t){if(t.samples>0){if(me(t)===!1){let i=t.textures,a=t.width,o=t.height,s=e.COLOR_BUFFER_BIT,l=t.stencilBuffer?e.DEPTH_STENCIL_ATTACHMENT:e.DEPTH_ATTACHMENT,u=r.get(t),d=i.length>1;if(d)for(let t=0;t<i.length;t++)n.bindFramebuffer(e.FRAMEBUFFER,u.__webglMultisampledFramebuffer),e.framebufferRenderbuffer(e.FRAMEBUFFER,e.COLOR_ATTACHMENT0+t,e.RENDERBUFFER,null),n.bindFramebuffer(e.FRAMEBUFFER,u.__webglFramebuffer),e.framebufferTexture2D(e.DRAW_FRAMEBUFFER,e.COLOR_ATTACHMENT0+t,e.TEXTURE_2D,null,0);n.bindFramebuffer(e.READ_FRAMEBUFFER,u.__webglMultisampledFramebuffer),t.texture.mipmaps.length>0?n.bindFramebuffer(e.DRAW_FRAMEBUFFER,u.__webglFramebuffer[0]):n.bindFramebuffer(e.DRAW_FRAMEBUFFER,u.__webglFramebuffer);for(let n=0;n<i.length;n++){if(t.resolveDepthBuffer&&(t.depthBuffer&&(s|=e.DEPTH_BUFFER_BIT),t.stencilBuffer&&t.resolveStencilBuffer&&(s|=e.STENCIL_BUFFER_BIT)),d){e.framebufferRenderbuffer(e.READ_FRAMEBUFFER,e.COLOR_ATTACHMENT0,e.RENDERBUFFER,u.__webglColorRenderbuffer[n]);let t=r.get(i[n]).__webglTexture;e.framebufferTexture2D(e.DRAW_FRAMEBUFFER,e.COLOR_ATTACHMENT0,e.TEXTURE_2D,t,0)}e.blitFramebuffer(0,0,a,o,0,0,a,o,s,e.NEAREST),c===!0&&(fe.length=0,fe.push(e.COLOR_ATTACHMENT0+n),t.depthBuffer&&t.storeMultisampledDepthBuffer===!1&&fe.push(l),e.invalidateFramebuffer(e.READ_FRAMEBUFFER,fe))}if(n.bindFramebuffer(e.READ_FRAMEBUFFER,null),n.bindFramebuffer(e.DRAW_FRAMEBUFFER,null),d)for(let t=0;t<i.length;t++){n.bindFramebuffer(e.FRAMEBUFFER,u.__webglMultisampledFramebuffer),e.framebufferRenderbuffer(e.FRAMEBUFFER,e.COLOR_ATTACHMENT0+t,e.RENDERBUFFER,u.__webglColorRenderbuffer[t]);let a=r.get(i[t]).__webglTexture;n.bindFramebuffer(e.FRAMEBUFFER,u.__webglFramebuffer),e.framebufferTexture2D(e.DRAW_FRAMEBUFFER,e.COLOR_ATTACHMENT0+t,e.TEXTURE_2D,a,0)}n.bindFramebuffer(e.DRAW_FRAMEBUFFER,u.__webglMultisampledFramebuffer)}else if(t.depthBuffer&&t.storeMultisampledDepthBuffer===!1&&c){let n=t.stencilBuffer?e.DEPTH_STENCIL_ATTACHMENT:e.DEPTH_ATTACHMENT;e.invalidateFramebuffer(e.DRAW_FRAMEBUFFER,[n])}}},this.setupDepthRenderbuffer=de,this.setupFrameBufferTexture=N,this.useMultisampledRTT=me,this.dispose=function(){for(let e of m){let t=e.deref();t!==void 0&&(t.isRenderTarget===!0?A(t):k(t))}m.clear(),d.clear()}}function my(e,t){return{convert:function(n,r=``){let i,a=la.getTransfer(r);if(n===1009)return e.UNSIGNED_BYTE;if(n===1017)return e.UNSIGNED_SHORT_4_4_4_4;if(n===1018)return e.UNSIGNED_SHORT_5_5_5_1;if(n===35902)return e.UNSIGNED_INT_5_9_9_9_REV;if(n===35899)return e.UNSIGNED_INT_10F_11F_11F_REV;if(n===1010)return e.BYTE;if(n===1011)return e.SHORT;if(n===1012)return e.UNSIGNED_SHORT;if(n===1013)return e.INT;if(n===1014)return e.UNSIGNED_INT;if(n===1015)return e.FLOAT;if(n===1016)return e.HALF_FLOAT;if(n===1021)return e.ALPHA;if(n===1022)return e.RGB;if(n===1023)return e.RGBA;if(n===1026)return e.DEPTH_COMPONENT;if(n===1027)return e.DEPTH_STENCIL;if(n===1028)return e.RED;if(n===1029)return e.RED_INTEGER;if(n===1030)return e.RG;if(n===1031)return e.RG_INTEGER;if(n===1033)return e.RGBA_INTEGER;if(n===33776||n===33777||n===33778||n===33779){if(a===`srgb`){if((i=t.get(`WEBGL_compressed_texture_s3tc_srgb`))!==null){if(n===33776)return i.COMPRESSED_SRGB_S3TC_DXT1_EXT;if(n===33777)return i.COMPRESSED_SRGB_ALPHA_S3TC_DXT1_EXT;if(n===33778)return i.COMPRESSED_SRGB_ALPHA_S3TC_DXT3_EXT;if(n===33779)return i.COMPRESSED_SRGB_ALPHA_S3TC_DXT5_EXT}else return null}else if((i=t.get(`WEBGL_compressed_texture_s3tc`))!==null){if(n===33776)return i.COMPRESSED_RGB_S3TC_DXT1_EXT;if(n===33777)return i.COMPRESSED_RGBA_S3TC_DXT1_EXT;if(n===33778)return i.COMPRESSED_RGBA_S3TC_DXT3_EXT;if(n===33779)return i.COMPRESSED_RGBA_S3TC_DXT5_EXT}else return null}if(n===35840||n===35841||n===35842||n===35843){if((i=t.get(`WEBGL_compressed_texture_pvrtc`))!==null){if(n===35840)return i.COMPRESSED_RGB_PVRTC_4BPPV1_IMG;if(n===35841)return i.COMPRESSED_RGB_PVRTC_2BPPV1_IMG;if(n===35842)return i.COMPRESSED_RGBA_PVRTC_4BPPV1_IMG;if(n===35843)return i.COMPRESSED_RGBA_PVRTC_2BPPV1_IMG}else return null}if(n===36196||n===37492||n===37496||n===37488||n===37489||n===37490||n===37491){if((i=t.get(`WEBGL_compressed_texture_etc`))!==null){if(n===36196||n===37492)return a===`srgb`?i.COMPRESSED_SRGB8_ETC2:i.COMPRESSED_RGB8_ETC2;if(n===37496)return a===`srgb`?i.COMPRESSED_SRGB8_ALPHA8_ETC2_EAC:i.COMPRESSED_RGBA8_ETC2_EAC;if(n===37488)return i.COMPRESSED_R11_EAC;if(n===37489)return i.COMPRESSED_SIGNED_R11_EAC;if(n===37490)return i.COMPRESSED_RG11_EAC;if(n===37491)return i.COMPRESSED_SIGNED_RG11_EAC}else return null}if(n===37808||n===37809||n===37810||n===37811||n===37812||n===37813||n===37814||n===37815||n===37816||n===37817||n===37818||n===37819||n===37820||n===37821){if((i=t.get(`WEBGL_compressed_texture_astc`))!==null){if(n===37808)return a===`srgb`?i.COMPRESSED_SRGB8_ALPHA8_ASTC_4x4_KHR:i.COMPRESSED_RGBA_ASTC_4x4_KHR;if(n===37809)return a===`srgb`?i.COMPRESSED_SRGB8_ALPHA8_ASTC_5x4_KHR:i.COMPRESSED_RGBA_ASTC_5x4_KHR;if(n===37810)return a===`srgb`?i.COMPRESSED_SRGB8_ALPHA8_ASTC_5x5_KHR:i.COMPRESSED_RGBA_ASTC_5x5_KHR;if(n===37811)return a===`srgb`?i.COMPRESSED_SRGB8_ALPHA8_ASTC_6x5_KHR:i.COMPRESSED_RGBA_ASTC_6x5_KHR;if(n===37812)return a===`srgb`?i.COMPRESSED_SRGB8_ALPHA8_ASTC_6x6_KHR:i.COMPRESSED_RGBA_ASTC_6x6_KHR;if(n===37813)return a===`srgb`?i.COMPRESSED_SRGB8_ALPHA8_ASTC_8x5_KHR:i.COMPRESSED_RGBA_ASTC_8x5_KHR;if(n===37814)return a===`srgb`?i.COMPRESSED_SRGB8_ALPHA8_ASTC_8x6_KHR:i.COMPRESSED_RGBA_ASTC_8x6_KHR;if(n===37815)return a===`srgb`?i.COMPRESSED_SRGB8_ALPHA8_ASTC_8x8_KHR:i.COMPRESSED_RGBA_ASTC_8x8_KHR;if(n===37816)return a===`srgb`?i.COMPRESSED_SRGB8_ALPHA8_ASTC_10x5_KHR:i.COMPRESSED_RGBA_ASTC_10x5_KHR;if(n===37817)return a===`srgb`?i.COMPRESSED_SRGB8_ALPHA8_ASTC_10x6_KHR:i.COMPRESSED_RGBA_ASTC_10x6_KHR;if(n===37818)return a===`srgb`?i.COMPRESSED_SRGB8_ALPHA8_ASTC_10x8_KHR:i.COMPRESSED_RGBA_ASTC_10x8_KHR;if(n===37819)return a===`srgb`?i.COMPRESSED_SRGB8_ALPHA8_ASTC_10x10_KHR:i.COMPRESSED_RGBA_ASTC_10x10_KHR;if(n===37820)return a===`srgb`?i.COMPRESSED_SRGB8_ALPHA8_ASTC_12x10_KHR:i.COMPRESSED_RGBA_ASTC_12x10_KHR;if(n===37821)return a===`srgb`?i.COMPRESSED_SRGB8_ALPHA8_ASTC_12x12_KHR:i.COMPRESSED_RGBA_ASTC_12x12_KHR}else return null}if(n===36492||n===36494||n===36495){if((i=t.get(`EXT_texture_compression_bptc`))!==null){if(n===36492)return a===`srgb`?i.COMPRESSED_SRGB_ALPHA_BPTC_UNORM_EXT:i.COMPRESSED_RGBA_BPTC_UNORM_EXT;if(n===36494)return i.COMPRESSED_RGB_BPTC_SIGNED_FLOAT_EXT;if(n===36495)return i.COMPRESSED_RGB_BPTC_UNSIGNED_FLOAT_EXT}else return null}if(n===36283||n===36284||n===36285||n===36286){if((i=t.get(`EXT_texture_compression_rgtc`))!==null){if(n===36283)return i.COMPRESSED_RED_RGTC1_EXT;if(n===36284)return i.COMPRESSED_SIGNED_RED_RGTC1_EXT;if(n===36285)return i.COMPRESSED_RED_GREEN_RGTC2_EXT;if(n===36286)return i.COMPRESSED_SIGNED_RED_GREEN_RGTC2_EXT}else return null}return n===1020?e.UNSIGNED_INT_24_8:e[n]===void 0?null:e[n]}}}var hy=`
void main() {

	gl_Position = vec4( position, 1.0 );

}`,gy=`
uniform sampler2DArray depthColor;
uniform float depthWidth;
uniform float depthHeight;

void main() {

	vec2 coord = vec2( gl_FragCoord.x / depthWidth, gl_FragCoord.y / depthHeight );

	if ( coord.x >= 1.0 ) {

		gl_FragDepth = texture( depthColor, vec3( coord.x - 1.0, coord.y, 1 ) ).r;

	} else {

		gl_FragDepth = texture( depthColor, vec3( coord.x, coord.y, 0 ) ).r;

	}

}`,_y=class{constructor(){this.texture=null,this.mesh=null,this.depthNear=0,this.depthFar=0}init(e,t){if(this.texture===null){let n=new _f(e.texture);(e.depthNear!==t.depthNear||e.depthFar!==t.depthFar)&&(this.depthNear=e.depthNear,this.depthFar=e.depthFar),this.texture=n}}getMesh(e){if(this.texture!==null&&this.mesh===null){let t=e.cameras[0].viewport,n=new ep({vertexShader:hy,fragmentShader:gy,uniforms:{depthColor:{value:this.texture},depthWidth:{value:t.z},depthHeight:{value:t.w}}});this.mesh=new mu(new yf(20,20),n)}return this.mesh}reset(){this.texture=null,this.mesh=null}getDepthTexture(){return this.texture}},vy=class extends _i{constructor(e,t){super();let n=this,r=null,i=1,a=null,o=`local-floor`,s=1,c=null,l=null,u=null,d=null,f=null,p=null,m=typeof XRWebGLBinding<`u`,h=new _y,g={},_=t.getContextAttributes(),v=null,y=null,b=[],x=[],S=new V,C=null,w=null,T=new Em;T.viewport=new ba;let E=new Em;E.viewport=new ba;let D=[T,E],O=new mh,k=null,A=null;function j(e){let t=x.indexOf(e.inputSource);if(t===-1)return;let n=b[t];n!==void 0&&(n.update(e.inputSource,e.frame,c||a),n.dispatchEvent({type:e.type,data:e.inputSource}))}function ee(){r.removeEventListener(`select`,j),r.removeEventListener(`selectstart`,j),r.removeEventListener(`selectend`,j),r.removeEventListener(`squeeze`,j),r.removeEventListener(`squeezestart`,j),r.removeEventListener(`squeezeend`,j),r.removeEventListener(`end`,ee),r.removeEventListener(`inputsourceschange`,M);for(let e=0;e<b.length;e++){let t=x[e];t!==null&&(x[e]=null,b[e].disconnect(t))}k=null,A=null,h.reset();for(let e in g)delete g[e];if(e.setRenderTarget(v),f=null,d=null,u=null,r=null,y=null,re.stop(),n.isPresenting=!1,e.setPixelRatio(C),e.setSize(S.width,S.height,!1),w!==null){let e=w.camera;e.fov=w.fov,e.zoom=w.zoom,e.updateProjectionMatrix(),w=null}n.dispatchEvent({type:`sessionend`})}function M(e){for(let t=0;t<e.removed.length;t++){let n=e.removed[t],r=x.indexOf(n);r>=0&&(x[r]=null,b[r].disconnect(n))}for(let t=0;t<e.added.length;t++){let n=e.added[t],r=x.indexOf(n);if(r===-1){for(let e=0;e<b.length;e++)if(e>=x.length){x.push(n),r=e;break}else if(x[e]===null){x[e]=n,r=e;break}if(r===-1)break}let i=b[r];i&&i.connect(n)}}function te(e,t){t===null?e.matrixWorld.copy(e.matrix):e.matrixWorld.multiplyMatrices(t.matrixWorld,e.matrix),e.matrixWorldInverse.copy(e.matrixWorld).invert()}this.cameraAutoUpdate=!0,this.enabled=!1,this.isPresenting=!1,this.getController=function(e){let t=b[e];return t===void 0&&(t=new rs,b[e]=t),t.getTargetRaySpace()},this.getControllerGrip=function(e){let t=b[e];return t===void 0&&(t=new rs,b[e]=t),t.getGripSpace()},this.getHand=function(e){let t=b[e];return t===void 0&&(t=new rs,b[e]=t),t.getHandSpace()},this.setFramebufferScaleFactor=function(e){i=e,n.isPresenting===!0&&R(`WebXRManager: Cannot change framebuffer scale while presenting.`)},this.setReferenceSpaceType=function(e){o=e,n.isPresenting===!0&&R(`WebXRManager: Cannot change reference space type while presenting.`)},this.getReferenceSpace=function(){return c||a},this.setReferenceSpace=function(e){c=e},this.getBaseLayer=function(){return d===null?f:d},this.getBinding=function(){return u===null&&m&&(u=new XRWebGLBinding(r,t)),u},this.getFrame=function(){return p},this.getSession=function(){return r},this.setSession=async function(l){if((r=l)!==null){if(v=e.getRenderTarget(),r.addEventListener(`select`,j),r.addEventListener(`selectstart`,j),r.addEventListener(`selectend`,j),r.addEventListener(`squeeze`,j),r.addEventListener(`squeezestart`,j),r.addEventListener(`squeezeend`,j),r.addEventListener(`end`,ee),r.addEventListener(`inputsourceschange`,M),_.xrCompatible!==!0&&await t.makeXRCompatible(),C=e.getPixelRatio(),e.getSize(S),m&&`createProjectionLayer`in XRWebGLBinding.prototype){let n=null,a=null,o=null;_.depth&&(o=_.stencil?t.DEPTH24_STENCIL8:t.DEPTH_COMPONENT24,n=_.stencil?on:an,a=_.stencil?Tt:bt);let s={colorFormat:t.RGBA8,depthFormat:o,scaleFactor:i};u=this.getBinding(),d=u.createProjectionLayer(s),r.updateRenderState({layers:[d]}),e.setPixelRatio(1),e.setSize(d.textureWidth,d.textureHeight,!1),y=new Sa(d.textureWidth,d.textureHeight,{format:rn,type:ht,depthTexture:new hf(d.textureWidth,d.textureHeight,a,void 0,void 0,void 0,void 0,void 0,void 0,n),stencilBuffer:_.stencil,colorSpace:e.outputColorSpace,samples:_.antialias?4:0,resolveDepthBuffer:d.ignoreDepthValues===!1,resolveStencilBuffer:d.ignoreDepthValues===!1,storeMultisampledDepthBuffer:d.ignoreDepthValues===!1,storeMultisampledStencilBuffer:d.ignoreDepthValues===!1})}else{let n={antialias:_.antialias,alpha:!0,depth:_.depth,stencil:_.stencil,framebufferScaleFactor:i};f=new XRWebGLLayer(r,t,n),r.updateRenderState({baseLayer:f}),e.setPixelRatio(1),e.setSize(f.framebufferWidth,f.framebufferHeight,!1),y=new Sa(f.framebufferWidth,f.framebufferHeight,{format:rn,type:ht,colorSpace:e.outputColorSpace,stencilBuffer:_.stencil,resolveDepthBuffer:f.ignoreDepthValues===!1,resolveStencilBuffer:f.ignoreDepthValues===!1,storeMultisampledDepthBuffer:f.ignoreDepthValues===!1,storeMultisampledStencilBuffer:f.ignoreDepthValues===!1})}y.isXRRenderTarget=!0,this.setFoveation(s),c=null,a=await r.requestReferenceSpace(o),re.setContext(r),re.start(),n.isPresenting=!0,n.dispatchEvent({type:`sessionstart`})}},this.getEnvironmentBlendMode=function(){if(r!==null)return r.environmentBlendMode},this.getDepthTexture=function(){return h.getDepthTexture()},this.updateCamera=function(e){if(r===null)return;let t=e.near,n=e.far;h.texture!==null&&(h.depthNear>0&&(t=h.depthNear),h.depthFar>0&&(n=h.depthFar)),O.near=E.near=T.near=t,O.far=E.far=T.far=n,(k!==O.near||A!==O.far)&&(r.updateRenderState({depthNear:O.near,depthFar:O.far}),k=O.near,A=O.far),O.layers.mask=e.layers.mask|6,T.layers.mask=O.layers.mask&-5,E.layers.mask=O.layers.mask&-3;let i=e.parent,a=O.cameras;te(O,i);for(let e=0;e<a.length;e++)te(a[e],i);O.projectionMatrix.copy(T.projectionMatrix),O.projectionMatrixInverse.copy(T.projectionMatrixInverse),w===null&&e.isPerspectiveCamera&&(w={camera:e,fov:e.fov,zoom:e.zoom}),function(e,t,n){n===null?e.matrix.copy(t.matrixWorld):(e.matrix.copy(n.matrixWorld),e.matrix.invert(),e.matrix.multiply(t.matrixWorld)),e.matrix.decompose(e.position,e.quaternion,e.scale),e.updateMatrixWorld(!0),e.projectionMatrix.copy(t.projectionMatrix),e.projectionMatrixInverse.copy(t.projectionMatrixInverse),e.isPerspectiveCamera&&(e.fov=xi*2*Math.atan(1/e.projectionMatrix.elements[5]),e.zoom=1)}(e,O,i)},this.getCamera=function(){return O},this.getFoveation=function(){if(d!==null||f!==null)return s},this.setFoveation=function(e){s=e,d!==null&&(d.fixedFoveation=e),f!==null&&f.fixedFoveation!==void 0&&(f.fixedFoveation=e)},this.hasDepthSensing=function(){return h.texture!==null},this.getDepthSensingMesh=function(){return h.getMesh(O)},this.getCameraTexture=function(e){return g[e]};let ne=null,re=new rg;re.setAnimationLoop(function(t,i){if(l=i.getViewerPose(c||a),p=i,l!==null){let t=l.views;f!==null&&(e.setRenderTargetFramebuffer(y,f.framebuffer),e.setRenderTarget(y));let i=!1;t.length!==O.cameras.length&&(O.cameras.length=0,i=!0);for(let n=0;n<t.length;n++){let r=t[n],a=null;if(f!==null)a=f.getViewport(r);else{let t=u.getViewSubImage(d,r);a=t.viewport,n===0&&(e.setRenderTargetTextures(y,t.colorTexture,t.depthStencilTexture),e.setRenderTarget(y))}let o=D[n];o===void 0&&(o=new Em,o.layers.enable(n),o.viewport=new ba,D[n]=o),o.matrix.fromArray(r.transform.matrix),o.matrix.decompose(o.position,o.quaternion,o.scale),o.projectionMatrix.fromArray(r.projectionMatrix),o.projectionMatrixInverse.copy(o.projectionMatrix).invert(),o.viewport.set(a.x,a.y,a.width,a.height),n===0&&(O.matrix.copy(o.matrix),O.matrix.decompose(O.position,O.quaternion,O.scale)),i===!0&&O.cameras.push(o)}let a=r.enabledFeatures;if(a&&a.includes(`depth-sensing`)&&r.depthUsage==`gpu-optimized`&&m){u=n.getBinding();let e=u.getDepthInformation(t[0]);e&&e.isValid&&e.texture&&h.init(e,r.renderState)}if(a&&a.includes(`camera-access`)&&m){e.state.unbindTexture(),u=n.getBinding();for(let e=0;e<t.length;e++){let n=t[e].camera;if(n){let e=g[n];e||(e=new _f,g[n]=e);let t=u.getCameraImage(n);e.sourceTexture=t}}}}for(let e=0;e<b.length;e++){let t=x[e],n=b[e];t!==null&&n!==void 0&&n.update(t,i,c||a)}ne&&ne(t,i),i.detectedPlanes&&n.dispatchEvent({type:`planesdetected`,data:i}),p=null}),this.setAnimationLoop=function(e){ne=e},this.dispose=function(){}}},yy=new W,by=new U;by.set(-1,0,0,0,1,0,0,0,1);function xy(e,t){function n(e,t){e.matrixAutoUpdate===!0&&e.updateMatrix(),t.value.copy(e.matrix)}function r(e,r){e.opacity.value=r.opacity,r.color&&e.diffuse.value.copy(r.color),r.emissive&&e.emissive.value.copy(r.emissive).multiplyScalar(r.emissiveIntensity),r.map&&(e.map.value=r.map,n(r.map,e.mapTransform)),r.alphaMap&&(e.alphaMap.value=r.alphaMap,n(r.alphaMap,e.alphaMapTransform)),r.bumpMap&&(e.bumpMap.value=r.bumpMap,n(r.bumpMap,e.bumpMapTransform),e.bumpScale.value=r.bumpScale,r.side===1&&(e.bumpScale.value*=-1)),r.normalMap&&(e.normalMap.value=r.normalMap,n(r.normalMap,e.normalMapTransform),e.normalScale.value.copy(r.normalScale),r.side===1&&e.normalScale.value.negate()),r.displacementMap&&(e.displacementMap.value=r.displacementMap,n(r.displacementMap,e.displacementMapTransform),e.displacementScale.value=r.displacementScale,e.displacementBias.value=r.displacementBias),r.emissiveMap&&(e.emissiveMap.value=r.emissiveMap,n(r.emissiveMap,e.emissiveMapTransform)),r.specularMap&&(e.specularMap.value=r.specularMap,n(r.specularMap,e.specularMapTransform)),r.alphaTest>0&&(e.alphaTest.value=r.alphaTest);let i=t.get(r),a=i.envMap,o=i.envMapRotation;a&&(e.envMap.value=a,e.envMapRotation.value.setFromMatrix4(yy.makeRotationFromEuler(o)).transpose(),a.isCubeTexture&&a.isRenderTargetTexture===!1&&e.envMapRotation.value.premultiply(by),e.reflectivity.value=r.reflectivity,e.ior.value=r.ior,e.refractionRatio.value=r.refractionRatio),r.lightMap&&(e.lightMap.value=r.lightMap,e.lightMapIntensity.value=r.lightMapIntensity,n(r.lightMap,e.lightMapTransform)),r.aoMap&&(e.aoMap.value=r.aoMap,e.aoMapIntensity.value=r.aoMapIntensity,n(r.aoMap,e.aoMapTransform))}return{refreshFogUniforms:function(t,n){n.color.getRGB(t.fogColor.value,Cf(e)),n.isFog?(t.fogNear.value=n.near,t.fogFar.value=n.far):n.isFogExp2&&(t.fogDensity.value=n.density)},refreshMaterialUniforms:function(e,i,a,o,s){i.isNodeMaterial?i.uniformsNeedUpdate=!1:i.isMeshBasicMaterial?r(e,i):i.isMeshLambertMaterial?(r(e,i),i.envMap&&(e.envMapIntensity.value=i.envMapIntensity)):i.isMeshToonMaterial?(r(e,i),function(e,t){t.gradientMap&&(e.gradientMap.value=t.gradientMap)}(e,i)):i.isMeshPhongMaterial?(r(e,i),function(e,t){e.specular.value.copy(t.specular),e.shininess.value=Math.max(t.shininess,1e-4)}(e,i),i.envMap&&(e.envMapIntensity.value=i.envMapIntensity)):i.isMeshStandardMaterial?(r(e,i),function(e,t){e.metalness.value=t.metalness,t.metalnessMap&&(e.metalnessMap.value=t.metalnessMap,n(t.metalnessMap,e.metalnessMapTransform)),e.roughness.value=t.roughness,t.roughnessMap&&(e.roughnessMap.value=t.roughnessMap,n(t.roughnessMap,e.roughnessMapTransform)),t.envMap&&(e.envMapIntensity.value=t.envMapIntensity)}(e,i),i.isMeshPhysicalMaterial&&function(e,t,r){e.ior.value=t.ior,t.diffuseRoughness>0&&(e.diffuseRoughness.value=t.diffuseRoughness,t.diffuseRoughnessMap&&(e.diffuseRoughnessMap.value=t.diffuseRoughnessMap,n(t.diffuseRoughnessMap,e.diffuseRoughnessMapTransform))),t.sheen>0&&(e.sheenColor.value.copy(t.sheenColor).multiplyScalar(t.sheen),e.sheenRoughness.value=t.sheenRoughness,t.sheenColorMap&&(e.sheenColorMap.value=t.sheenColorMap,n(t.sheenColorMap,e.sheenColorMapTransform)),t.sheenRoughnessMap&&(e.sheenRoughnessMap.value=t.sheenRoughnessMap,n(t.sheenRoughnessMap,e.sheenRoughnessMapTransform))),t.clearcoat>0&&(e.clearcoat.value=t.clearcoat,e.clearcoatRoughness.value=t.clearcoatRoughness,t.clearcoatMap&&(e.clearcoatMap.value=t.clearcoatMap,n(t.clearcoatMap,e.clearcoatMapTransform)),t.clearcoatRoughnessMap&&(e.clearcoatRoughnessMap.value=t.clearcoatRoughnessMap,n(t.clearcoatRoughnessMap,e.clearcoatRoughnessMapTransform)),t.clearcoatNormalMap&&(e.clearcoatNormalMap.value=t.clearcoatNormalMap,n(t.clearcoatNormalMap,e.clearcoatNormalMapTransform),e.clearcoatNormalScale.value.copy(t.clearcoatNormalScale),t.side===1&&e.clearcoatNormalScale.value.negate())),t.dispersion>0&&(e.dispersion.value=t.dispersion),t.retroreflectivity>0&&(e.retroreflectivity.value=t.retroreflectivity),t.iridescence>0&&(e.iridescence.value=t.iridescence,e.iridescenceIOR.value=t.iridescenceIOR,e.iridescenceThicknessMinimum.value=t.iridescenceThicknessMinimum,e.iridescenceThicknessMaximum.value=t.iridescenceThicknessMaximum,t.iridescenceMap&&(e.iridescenceMap.value=t.iridescenceMap,n(t.iridescenceMap,e.iridescenceMapTransform)),t.iridescenceThicknessMap&&(e.iridescenceThicknessMap.value=t.iridescenceThicknessMap,n(t.iridescenceThicknessMap,e.iridescenceThicknessMapTransform))),t.transmission>0&&(e.transmission.value=t.transmission,e.transmissionSamplerMap.value=r.texture,e.transmissionSamplerSize.value.set(r.width,r.height),t.transmissionMap&&(e.transmissionMap.value=t.transmissionMap,n(t.transmissionMap,e.transmissionMapTransform)),e.thickness.value=t.thickness,t.thicknessMap&&(e.thicknessMap.value=t.thicknessMap,n(t.thicknessMap,e.thicknessMapTransform)),e.attenuationDistance.value=t.attenuationDistance,e.attenuationColor.value.copy(t.attenuationColor)),t.anisotropy>0&&(e.anisotropyVector.value.set(t.anisotropy*Math.cos(t.anisotropyRotation),t.anisotropy*Math.sin(t.anisotropyRotation)),t.anisotropyMap&&(e.anisotropyMap.value=t.anisotropyMap,n(t.anisotropyMap,e.anisotropyMapTransform))),e.specularIntensity.value=t.specularIntensity,e.specularColor.value.copy(t.specularColor),t.specularColorMap&&(e.specularColorMap.value=t.specularColorMap,n(t.specularColorMap,e.specularColorMapTransform)),t.specularIntensityMap&&(e.specularIntensityMap.value=t.specularIntensityMap,n(t.specularIntensityMap,e.specularIntensityMapTransform))}(e,i,s)):i.isMeshMatcapMaterial?(r(e,i),function(e,t){t.matcap&&(e.matcap.value=t.matcap)}(e,i)):i.isMeshDepthMaterial?r(e,i):i.isMeshDistanceMaterial?(r(e,i),function(e,n){let r=t.get(n).light;e.referencePosition.value.setFromMatrixPosition(r.matrixWorld),e.nearDistance.value=r.shadow.camera.near,e.farDistance.value=r.shadow.camera.far}(e,i)):i.isMeshNormalMaterial?r(e,i):i.isLineBasicMaterial?(function(e,t){e.diffuse.value.copy(t.color),e.opacity.value=t.opacity,t.map&&(e.map.value=t.map,n(t.map,e.mapTransform))}(e,i),i.isLineDashedMaterial&&function(e,t){e.dashSize.value=t.dashSize,e.totalSize.value=t.dashSize+t.gapSize,e.scale.value=t.scale}(e,i)):i.isPointsMaterial?function(e,t,r,i){e.diffuse.value.copy(t.color),e.opacity.value=t.opacity,e.size.value=t.size*r,e.scale.value=i*.5,t.map&&(e.map.value=t.map,n(t.map,e.uvTransform)),t.alphaMap&&(e.alphaMap.value=t.alphaMap,n(t.alphaMap,e.alphaMapTransform)),t.alphaTest>0&&(e.alphaTest.value=t.alphaTest)}(e,i,a,o):i.isSpriteMaterial?function(e,t){e.diffuse.value.copy(t.color),e.opacity.value=t.opacity,e.rotation.value=t.rotation,t.map&&(e.map.value=t.map,n(t.map,e.mapTransform)),t.alphaMap&&(e.alphaMap.value=t.alphaMap,n(t.alphaMap,e.alphaMapTransform)),t.alphaTest>0&&(e.alphaTest.value=t.alphaTest)}(e,i):i.isShadowMaterial?(e.color.value.copy(i.color),e.opacity.value=i.opacity):i.isShaderMaterial&&(i.uniformsNeedUpdate=!1)}}}function Sy(e,t,n,r){let i={},a={};function o(t,n,r,i){if(function(e,t,n,r){let i=e.value,a=t+`_`+n;if(Array.isArray(i)){r[a]===void 0&&(r[a]=[]);let e=r[a],t=!1;for(let n=0;n<i.length;n++)c(i[n],e,n)===!0&&(t=!0);return t}return c(i,r,a)}(t,n,r,i)===!0){let n=t.__offset,r=t.value;if(Array.isArray(r)){let e=0;for(let n=0;n<r.length;n++){let i=r[n],a=l(i,!0);s(i,t.__data,e),e+=a.storage/Float32Array.BYTES_PER_ELEMENT}}else s(r,t.__data,0);e.bufferSubData(e.UNIFORM_BUFFER,n,t.__data)}}function s(e,t,n){typeof e==`number`||typeof e==`boolean`?t[n]=e:e.isMatrix3?(t[n]=e.elements[0],t[n+1]=e.elements[1],t[n+2]=e.elements[2],t[n+3]=0,t[n+4]=e.elements[3],t[n+5]=e.elements[4],t[n+6]=e.elements[5],t[n+7]=0,t[n+8]=e.elements[6],t[n+9]=e.elements[7],t[n+10]=e.elements[8],t[n+11]=0):ArrayBuffer.isView(e)?t.set(e.subarray(0,t.length-n),n):e.toArray(t,n)}function c(e,t,n){if(t[n]===void 0)return t[n]=typeof e==`number`||typeof e==`boolean`?e:ArrayBuffer.isView(e)?e.slice():e.clone(),!0;{let r=t[n];if(typeof e==`number`||typeof e==`boolean`){if(r!==e)return t[n]=e,!0}else if(ArrayBuffer.isView(e))return!0;else if(r.equals(e)===!1)return r.copy(e),!0}return!1}function l(e,t){let n={boundary:0,storage:0};return typeof e==`number`||typeof e==`boolean`?(n.boundary=4,n.storage=4):e.isVector2?(n.boundary=8,n.storage=8):e.isVector3||e.isColor?(n.boundary=16,n.storage=12):e.isVector4?(n.boundary=16,n.storage=16):e.isMatrix3?(n.boundary=16,n.storage=48):e.isMatrix4?(n.boundary=16,n.storage=64):e.isTexture?R(`WebGLRenderer: Texture samplers can not be part of an uniforms group.`):ArrayBuffer.isView(e)?(n.boundary=16,n.storage=e.byteLength):R(`WebGLRenderer: Unsupported uniform value type.`,e),t===!0&&(n.boundary=16,n.storage=Math.ceil(n.storage/16)*16),n}function u(t){let n=t.target;n.removeEventListener(`dispose`,u),e.deleteBuffer(i[n.id]),delete i[n.id],delete a[n.id]}return{bind:function(e,t){let n=t.program;r.uniformBlockBinding(e,n,i[e.id])},update:function(n,s){let c=i[n.id];c===void 0&&(function(e){let t=e.uniforms,n=0;for(let e=0,r=t.length;e<r;e++){let r=Array.isArray(t[e])?t[e]:[t[e]];for(let i=0,a=r.length;i<a;i++){let a=r[i],o=Array.isArray(a.value)?a.value:[a.value],s=Array.isArray(t[e])||Array.isArray(a.value),c=n;for(let e=0,t=o.length;e<t;e++){let t=l(o[e],s),r=n%16,i=r%t.boundary,a=r+i;n+=i,a!==0&&16-a<t.storage&&(n+=16-a),e===0&&(c=n),n+=t.storage}a.__data=new(a.type===`int`?Int32Array:a.type===`uint`?Uint32Array:Float32Array)((n-c)/Float32Array.BYTES_PER_ELEMENT),a.__offset=c}}let r=n%16;return r>0&&(n+=16-r),e.__size=n,e.__cache={},this}(n),c=function(t){let n=e.createBuffer(),r=t.__size,i=t.usage;return e.bindBuffer(e.UNIFORM_BUFFER,n),e.bufferData(e.UNIFORM_BUFFER,r,i),e.bindBuffer(e.UNIFORM_BUFFER,null),n}(n),i[n.id]=c,n.addEventListener(`dispose`,u));let d=s.program;r.updateUBOMapping(n,d);let f=t.render.frame;a[n.id]!==f&&(function(t){let n=i[t.id],r=t.uniforms,a=t.__cache;e.bindBuffer(e.UNIFORM_BUFFER,n);for(let e=0,t=r.length;e<t;e++){let t=r[e];if(Array.isArray(t))for(let n=0,r=t.length;n<r;n++)o(t[n],e,n,a);else o(t,e,0,a)}e.bindBuffer(e.UNIFORM_BUFFER,null)}(n),a[n.id]=f)},dispose:function(){for(let t in i)e.deleteBuffer(i[t]);i={},a={}}}}var Cy=new Uint16Array([12469,15057,12620,14925,13266,14620,13807,14376,14323,13990,14545,13625,14713,13328,14840,12882,14931,12528,14996,12233,15039,11829,15066,11525,15080,11295,15085,10976,15082,10705,15073,10495,13880,14564,13898,14542,13977,14430,14158,14124,14393,13732,14556,13410,14702,12996,14814,12596,14891,12291,14937,11834,14957,11489,14958,11194,14943,10803,14921,10506,14893,10278,14858,9960,14484,14039,14487,14025,14499,13941,14524,13740,14574,13468,14654,13106,14743,12678,14818,12344,14867,11893,14889,11509,14893,11180,14881,10751,14852,10428,14812,10128,14765,9754,14712,9466,14764,13480,14764,13475,14766,13440,14766,13347,14769,13070,14786,12713,14816,12387,14844,11957,14860,11549,14868,11215,14855,10751,14825,10403,14782,10044,14729,9651,14666,9352,14599,9029,14967,12835,14966,12831,14963,12804,14954,12723,14936,12564,14917,12347,14900,11958,14886,11569,14878,11247,14859,10765,14828,10401,14784,10011,14727,9600,14660,9289,14586,8893,14508,8533,15111,12234,15110,12234,15104,12216,15092,12156,15067,12010,15028,11776,14981,11500,14942,11205,14902,10752,14861,10393,14812,9991,14752,9570,14682,9252,14603,8808,14519,8445,14431,8145,15209,11449,15208,11451,15202,11451,15190,11438,15163,11384,15117,11274,15055,10979,14994,10648,14932,10343,14871,9936,14803,9532,14729,9218,14645,8742,14556,8381,14461,8020,14365,7603,15273,10603,15272,10607,15267,10619,15256,10631,15231,10614,15182,10535,15118,10389,15042,10167,14963,9787,14883,9447,14800,9115,14710,8665,14615,8318,14514,7911,14411,7507,14279,7198,15314,9675,15313,9683,15309,9712,15298,9759,15277,9797,15229,9773,15166,9668,15084,9487,14995,9274,14898,8910,14800,8539,14697,8234,14590,7790,14479,7409,14367,7067,14178,6621,15337,8619,15337,8631,15333,8677,15325,8769,15305,8871,15264,8940,15202,8909,15119,8775,15022,8565,14916,8328,14804,8009,14688,7614,14569,7287,14448,6888,14321,6483,14088,6171,15350,7402,15350,7419,15347,7480,15340,7613,15322,7804,15287,7973,15229,8057,15148,8012,15046,7846,14933,7611,14810,7357,14682,7069,14552,6656,14421,6316,14251,5948,14007,5528,15356,5942,15356,5977,15353,6119,15348,6294,15332,6551,15302,6824,15249,7044,15171,7122,15070,7050,14949,6861,14818,6611,14679,6349,14538,6067,14398,5651,14189,5311,13935,4958,15359,4123,15359,4153,15356,4296,15353,4646,15338,5160,15311,5508,15263,5829,15188,6042,15088,6094,14966,6001,14826,5796,14678,5543,14527,5287,14377,4985,14133,4586,13869,4257,15360,1563,15360,1642,15358,2076,15354,2636,15341,3350,15317,4019,15273,4429,15203,4732,15105,4911,14981,4932,14836,4818,14679,4621,14517,4386,14359,4156,14083,3795,13808,3437,15360,122,15360,137,15358,285,15355,636,15344,1274,15322,2177,15281,2765,15215,3223,15120,3451,14995,3569,14846,3567,14681,3466,14511,3305,14344,3121,14037,2800,13753,2467,15360,0,15360,1,15359,21,15355,89,15346,253,15325,479,15287,796,15225,1148,15133,1492,15008,1749,14856,1882,14685,1886,14506,1783,14324,1608,13996,1398,13702,1183]),wy=null,Ty=class{constructor(e={}){let{canvas:t=function(){let e=di(`canvas`);return e.style.display=`block`,e}(),context:n=null,depth:r=!0,stencil:i=!1,alpha:a=!1,antialias:o=!1,premultipliedAlpha:s=!0,preserveDrawingBuffer:c=!1,powerPreference:l=`default`,failIfMajorPerformanceCaveat:u=!1,reversedDepthBuffer:d=!1,outputBufferType:f=ht}=e;this.isWebGLRenderer=!0;let p;if(n!==null){if(typeof WebGLRenderingContext<`u`&&n instanceof WebGLRenderingContext)throw Error(`THREE.WebGLRenderer: WebGL 1 is not supported since r163.`);p=n.getContextAttributes().alpha}else p=a;let m=f,h=new Set([dn,un,cn]),g=new Set([ht,bt,vt,Tt,Ct,wt]),_=new Uint32Array(4),v=new Int32Array(4),y={textures:[],min:[],max:[],resolution:[],intensity:[]},b=null,x=null,S=[],C=[],w=null;this.domElement=t,this.debug={checkShaderErrors:!0,diagnostics:{keywords:!1},onShaderError:null},this.autoClear=!0,this.autoClearColor=!0,this.autoClearDepth=!0,this.autoClearStencil=!0,this.sortObjects=!0,this.clippingPlanes=[],this.localClippingEnabled=!1,this.toneMapping=0,this.toneMappingExposure=1,this.transmissionResolutionScale=1;let T=this,E=!1,D=null,O=null,k=null,A=null;this._outputColorSpace=ri;let j=0,ee=0,M=null,te=-1,ne=null,re=new ba,ie=new ba,ae=null,oe=new G(0),se=0,ce=t.width,N=t.height,le=1,ue=null,de=null,fe=new ba(0,0,ce,N),pe=new ba(0,0,ce,N),me=!1,he=new gd,ge=new vd,_e=!1,ve=!1,ye=new W,be=new H,xe=new ba,Se={background:null,fog:null,environment:null,overrideMaterial:null,isScene:!0},Ce=!1;function we(){return M===null?le:1}let P=n;function Te(e,n){return t.getContext(e,n)}let Ee,et,F,tt,I,L,nt,rt,it,at,ot,ct,lt,ut,dt,pt,gt,_t,yt,xt,Et,en,tn;try{let e={alpha:!0,depth:r,stencil:i,antialias:o,premultipliedAlpha:s,preserveDrawingBuffer:c,powerPreference:l,failIfMajorPerformanceCaveat:u};if(`setAttribute`in t&&t.setAttribute(`data-engine`,`three.js r188`),t.addEventListener(`webglcontextlost`,an,!1),t.addEventListener(`webglcontextrestored`,on,!1),t.addEventListener(`webglcontextcreationerror`,sn,!1),P===null){let t=`webgl2`;if((P=Te(t,e))===null)throw Te(t)?Error(`THREE.WebGLRenderer: Error creating WebGL context with your selected attributes.`):Error(`THREE.WebGLRenderer: Error creating WebGL context.`)}nn()}catch(e){throw t.removeEventListener(`webglcontextlost`,an,!1),t.removeEventListener(`webglcontextrestored`,on,!1),t.removeEventListener(`webglcontextcreationerror`,sn,!1),z(`WebGLRenderer: `+e.message),e}function nn(){Ee=new s_(P),Ee.init(),Et=new my(P,Ee),et=new Sg(P,Ee,e,Et),F=new fy(P,Ee),et.reversedDepthBuffer&&d&&F.buffers.depth.setReversed(!0),O=P.createFramebuffer(),k=P.createFramebuffer(),A=P.createFramebuffer(),tt=new u_(P),I=new bv,L=new py(P,Ee,F,I,et,Et,tt),nt=new o_(T),rt=new ig(P),en=new bg(P,rt),it=new c_(P,rt,tt,en),at=new f_(P,it,rt,en,tt),_t=new d_(P,et,L),dt=new Cg(I),ot=new yv(T,nt,Ee,et,en,dt),ct=new xy(T,I),lt=new wv,ut=new ry(Ee),gt=new yg(T,nt,F,at,p,s),pt=new dy(T,at,et),tn=new Sy(P,tt,et,F),yt=new xg(P,Ee,tt),xt=new l_(P,Ee,tt),tt.programs=ot.programs,T.capabilities=et,T.extensions=Ee,T.properties=I,T.renderLists=lt,T.shadowMap=pt,T.state=F,T.info=tt}m!==1009&&(w=new m_(m,t.width,t.height,o,r,i));let rn=new vy(T,P);function an(e){e.preventDefault(),pi(`WebGLRenderer: Context Lost.`),E=!0}function on(){pi(`WebGLRenderer: Context Restored.`),E=!1;let e=tt.autoReset,t=pt.enabled,n=pt.autoUpdate,r=pt.needsUpdate,i=pt.type;nn(),tt.autoReset=e,pt.enabled=t,pt.autoUpdate=n,pt.needsUpdate=r,pt.type=i}function sn(e){z(`WebGLRenderer: A WebGL context could not be created. Reason: `,e.statusMessage)}function fn(e){let t=e.target;t.removeEventListener(`dispose`,fn),function(e){(function(e){let t=I.get(e).programs;t!==void 0&&(t.forEach(function(e){ot.releaseProgram(e)}),e.isShaderMaterial||e.isNodeMaterial)&&ot.releaseShaderCache(e)})(e),I.remove(e)}(t)}function pn(e,t,n,r){D!==null&&e.isNodeMaterial&&D.setObject(r,e),_e===!0&&dt.setState(e,n,!1),e.transparent===!0&&e.side===2&&e.forceSinglePass===!1?(e.side=1,e.needsUpdate=!0,wn(e,t,r),e.side=0,e.needsUpdate=!0,wn(e,t,r),e.side=2):wn(e,t,r)}this.xr=rn,this.getContext=function(){return P},this.getContextAttributes=function(){return P.getContextAttributes()},this.forceContextLoss=function(){let e=Ee.get(`WEBGL_lose_context`);e&&e.loseContext()},this.forceContextRestore=function(){let e=Ee.get(`WEBGL_lose_context`);e&&e.restoreContext()},this.getPixelRatio=function(){return le},this.setPixelRatio=function(e){e!==void 0&&e!==le&&(le=e,this.setSize(ce,N,!1))},this.getSize=function(e){return e.set(ce,N)},this.setSize=function(e,n,r=!0){rn.isPresenting?R(`WebGLRenderer: Can't change size while VR device is presenting.`):(ce=e,N=n,t.width=Math.floor(e*le),t.height=Math.floor(n*le),r===!0&&(t.style.width=e+`px`,t.style.height=n+`px`),w!==null&&w.setSize(t.width,t.height),this.setViewport(0,0,e,n))},this.getDrawingBufferSize=function(e){return e.set(ce*le,N*le).floor()},this.setDrawingBufferSize=function(e,n,r){ce=e,N=n,le=r,t.width=Math.floor(e*r),t.height=Math.floor(n*r),w!==null&&w.setSize(t.width,t.height),this.setViewport(0,0,e,n)},this.setEffects=function(e){if(m===1009)z(`WebGLRenderer: setEffects() requires outputBufferType set to HalfFloatType or FloatType.`);else{if(e){for(let t=0;t<e.length;t++)if(e[t].isOutputPass===!0){R(`WebGLRenderer: OutputPass is not needed in setEffects(). Tone mapping and color space conversion are applied automatically.`);break}}w.setEffects(e||[])}},this.getCurrentViewport=function(e){return e.copy(re)},this.getViewport=function(e){return e.copy(fe)},this.setViewport=function(e,t,n,r){e.isVector4?fe.set(e.x,e.y,e.z,e.w):fe.set(e,t,n,r),F.viewport(re.copy(fe).multiplyScalar(we()).round())},this.getScissor=function(e){return e.copy(pe)},this.setScissor=function(e,t,n,r){e.isVector4?pe.set(e.x,e.y,e.z,e.w):pe.set(e,t,n,r),F.scissor(ie.copy(pe).multiplyScalar(we()).round())},this.getScissorTest=function(){return me},this.setScissorTest=function(e){F.setScissorTest(me=e)},this.setOpaqueSort=function(e){ue=e},this.setTransparentSort=function(e){de=e},this.getClearColor=function(e){return e.copy(gt.getClearColor())},this.setClearColor=function(){gt.setClearColor(...arguments)},this.getClearAlpha=function(){return gt.getClearAlpha()},this.setClearAlpha=function(){gt.setClearAlpha(...arguments)},this.clear=function(e=!0,t=!0,n=!0){let r=0;if(e){let e=!1;if(M!==null){let t=M.texture.format;e=h.has(t)}if(e){let e=M.texture.type,t=g.has(e),n=gt.getClearColor(),r=gt.getClearAlpha(),i=n.r,a=n.g,o=n.b;t?(_[0]=i,_[1]=a,_[2]=o,_[3]=r,P.clearBufferuiv(P.COLOR,0,_)):(v[0]=i,v[1]=a,v[2]=o,v[3]=r,P.clearBufferiv(P.COLOR,0,v))}else r|=P.COLOR_BUFFER_BIT}t&&(r|=P.DEPTH_BUFFER_BIT,this.state.buffers.depth.setMask(!0)),n&&(r|=P.STENCIL_BUFFER_BIT,this.state.buffers.stencil.setMask(0xffffffff)),r!==0&&P.clear(r)},this.clearColor=function(){this.clear(!0,!1,!1)},this.clearDepth=function(){this.clear(!1,!0,!1)},this.clearStencil=function(){this.clear(!1,!1,!0)},this.setNodesHandler=function(e){e.setRenderer(this),D=e},this.dispose=function(){t.removeEventListener(`webglcontextlost`,an,!1),t.removeEventListener(`webglcontextrestored`,on,!1),t.removeEventListener(`webglcontextcreationerror`,sn,!1),w!==null&&w.dispose(),gt.dispose(),lt.dispose(),ut.dispose(),L.dispose(),I.dispose(),nt.dispose(),at.dispose(),it.dispose(),en.dispose(),tn.dispose(),ot.dispose(),rn.dispose(),rn.removeEventListener(`sessionstart`,hn),rn.removeEventListener(`sessionend`,gn),_n.stop()},this.renderBufferDirect=function(e,t,n,r,i,a){t===null&&(t=Se);let o=i.isMesh&&i.matrixWorld.determinantAffine()<0,s=function(e,t,n,r,i){t.isScene!==!0&&(t=Se),L.resetTextureUnits();let a=t.fog,o=r.isMeshStandardMaterial||r.isMeshLambertMaterial||r.isMeshPhongMaterial?t.environment:null,s=M===null?T.outputColorSpace:M.isXRRenderTarget===!0?M.texture.colorSpace:la.workingColorSpace,c=r.isMeshStandardMaterial||r.isMeshLambertMaterial&&!r.envMap||r.isMeshPhongMaterial&&!r.envMap,l=nt.get(r.envMap||o,c),u=r.vertexColors===!0&&!!n.attributes.color&&n.attributes.color.itemSize===4,d=!!n.attributes.tangent&&(!!r.normalMap||r.anisotropy>0),f=!!n.morphAttributes.position,p=!!n.morphAttributes.normal,m=!!n.morphAttributes.color,h=0;r.toneMapped&&(M===null||M.isXRRenderTarget===!0)&&(h=T.toneMapping);let g=n.morphAttributes.position||n.morphAttributes.normal||n.morphAttributes.color,_=g===void 0?0:g.length,v=I.get(r),b=x.state.lights;if(_e===!0&&(ve===!0||e!==ne)){let t=e===ne&&r.id===te;dt.setState(r,e,t)}let S=!1,C=!1;r.version===v.__version?v.needsLights&&v.lightsStateVersion!==b.state.version||i.isBatchedMesh&&v.batching===!1||!i.isBatchedMesh&&v.batching===!0||i.isBatchedMesh&&v.batchingColor===!0&&i._colorsTexture===null||i.isBatchedMesh&&v.batchingColor===!1&&i._colorsTexture!==null||i.isInstancedMesh&&v.instancing===!1||!i.isInstancedMesh&&v.instancing===!0||i.isSkinnedMesh&&v.skinning===!1||!i.isSkinnedMesh&&v.skinning===!0||i.isInstancedMesh&&v.instancingColor===!0&&i.instanceColor===null||i.isInstancedMesh&&v.instancingColor===!1&&i.instanceColor!==null||i.isInstancedMesh&&v.instancingMorph===!0&&i.morphTexture===null||i.isInstancedMesh&&v.instancingMorph===!1&&i.morphTexture!==null?S=!0:v.envMap===l?r.fog===!0&&v.fog!==a||v.numClippingPlanes!==void 0&&(v.numClippingPlanes!==dt.numPlanes||v.numIntersection!==dt.numIntersection)?S=!0:v.vertexAlphas===u&&v.vertexTangents===d&&v.morphTargets===f&&v.morphNormals===p&&v.morphColors===m&&v.morphTargetsCount===_&&v.numLightProbeGrids===Cn(x.state.lightProbeGridArray)?(v.outputColorSpace!==s||v.toneMapping!==h)&&(C=!0):S=!0:S=!0:(S=!0,v.__version=r.version);let w=v.currentProgram;(S===!0||C===!0)&&(w=C===!0?function(e,t,n,r,i){let a=I.get(e),o=a.currentProgram.id+`,`+r+`,`+i,s=a.programVariants.get(o);return s===void 0?(s=wn(e,t,n),a.programVariants.set(o,s)):(a.currentProgram=s,a.uniformsList=null,a.outputColorSpace=r,a.toneMapping=i),s}(r,t,i,s,h):wn(r,t,i),D&&r.isNodeMaterial&&D.onUpdateProgram(r,w,v));let E=!1,O=!1,k=!1,A=w.getUniforms(),j=v.uniforms;if(F.useProgram(w.program)&&(k=O=E=!0),r.id!==te&&(te=r.id,O=!0),E||ne!==e){F.buffers.depth.getReversed()&&e.reversedDepth!==!0&&(e._reversedDepth=!0,e.updateProjectionMatrix()),A.setValue(P,`projectionMatrix`,e.projectionMatrix),A.setValue(P,`viewMatrix`,e.matrixWorldInverse);let t=A.map.cameraPosition;t!==void 0&&t.setValue(P,be.setFromMatrixPosition(e.matrixWorld)),et.logarithmicDepthBuffer&&A.setValue(P,`logDepthBufFC`,2/(Math.log(e.far+1)/Math.LN2)),(r.isMeshPhongMaterial||r.isMeshToonMaterial||r.isMeshLambertMaterial||r.isMeshBasicMaterial||r.isMeshStandardMaterial||r.isShaderMaterial)&&A.setValue(P,`isOrthographic`,e.isOrthographicCamera===!0),ne!==e&&(ne=e,k=O=!0)}if(v.needsLights&&(b.state.sunShadowMap.length>0&&A.setValue(P,`sunShadowMap`,b.state.sunShadowMap,L),b.state.directionalShadowMap.length>0&&A.setValue(P,`directionalShadowMap`,b.state.directionalShadowMap,L),b.state.spotShadowMap.length>0&&A.setValue(P,`spotShadowMap`,b.state.spotShadowMap,L),b.state.pointShadowMap.length>0&&A.setValue(P,`pointShadowMap`,b.state.pointShadowMap,L)),i.isSkinnedMesh){A.setOptional(P,i,`bindMatrix`),A.setOptional(P,i,`bindMatrixInverse`);let e=i.skeleton;e&&(e.boneTexture===null&&e.computeBoneTexture(),A.setValue(P,`boneTexture`,e.boneTexture,L))}i.isBatchedMesh&&(A.setOptional(P,i,`batchingTexture`),A.setValue(P,`batchingTexture`,i._matricesTexture,L),A.setOptional(P,i,`batchingIdTexture`),A.setValue(P,`batchingIdTexture`,i._indirectTexture,L),A.setOptional(P,i,`batchingColorTexture`),i._colorsTexture!==null&&A.setValue(P,`batchingColorTexture`,i._colorsTexture,L));let ee=n.morphAttributes;if((ee.position!==void 0||ee.normal!==void 0||ee.color!==void 0)&&_t.update(i,n,w),(O||v.receiveShadow!==i.receiveShadow)&&(v.receiveShadow=i.receiveShadow,A.setValue(P,`receiveShadow`,i.receiveShadow)),(r.isMeshStandardMaterial||r.isMeshLambertMaterial||r.isMeshPhongMaterial)&&r.envMap===null&&t.environment!==null&&(j.envMapIntensity.value=t.environmentIntensity),j.dfgLUT!==void 0&&(j.dfgLUT.value=(wy===null&&(wy=new ed(Cy,16,16,ln,St),wy.name=`DFG_LUT`,wy.minFilter=ft,wy.magFilter=ft,wy.wrapS=st,wy.wrapT=st,wy.generateMipmaps=!1,wy.needsUpdate=!0),wy)),O){if(A.setValue(P,`toneMappingExposure`,T.toneMappingExposure),v.needsLights&&function(e,t){e.ambientLightColor.needsUpdate=t,e.sunLights.needsUpdate=t,e.sunLightShadows.needsUpdate=t,e.directionalLights.needsUpdate=t,e.directionalLightShadows.needsUpdate=t,e.pointLights.needsUpdate=t,e.pointLightShadows.needsUpdate=t,e.spotLights.needsUpdate=t,e.spotLightShadows.needsUpdate=t,e.rectAreaLights.needsUpdate=t,e.hemisphereLights.needsUpdate=t}(j,k),a&&r.fog===!0&&ct.refreshFogUniforms(j,a),ct.refreshMaterialUniforms(j,r,le,N,x.state.transmissionRenderTarget[e.id]),v.needsLights&&v.numLightProbeGrids>0){let e=y,t=0;for(let n of x.state.lightProbeGridArray)n.texture!==null&&(e.textures[t]=n.texture,e.min[t]=n.boundingBox.min,e.max[t]=n.boundingBox.max,e.resolution[t]=n.resolution,e.intensity[t]=n.intensity,t++);for(let n in e)e[n].length=t;j.probesSH.value=e.textures,j.probesMin.value=e.min,j.probesMax.value=e.max,j.probesResolution.value=e.resolution,j.probesIntensity.value=e.intensity}x0.upload(P,Tn(v),j,L)}if(r.isShaderMaterial&&r.uniformsNeedUpdate===!0&&(x0.upload(P,Tn(v),j,L),r.uniformsNeedUpdate=!1),r.isSpriteMaterial&&A.setValue(P,`center`,i.center),A.setValue(P,`modelViewMatrix`,i.modelViewMatrix),A.setValue(P,`normalMatrix`,i.normalMatrix),A.setValue(P,`modelMatrix`,i.matrixWorld),r.uniformsGroups!==void 0){let e=r.uniformsGroups;for(let t=0,n=e.length;t<n;t++){let n=e[t];tn.update(n,w),tn.bind(n,w)}}return w}(e,t,n,r,i);F.setMaterial(r,o);let c=n.index,l=1;if(r.wireframe===!0){if((c=it.getWireframeAttribute(n))===void 0)return;l=2}let u=n.drawRange,d=n.attributes.position,f=u.start*l,p=(u.start+u.count)*l;a!==null&&(f=Math.max(f,a.start*l),p=Math.min(p,(a.start+a.count)*l)),c===null?d!=null&&(f=Math.max(f,0),p=Math.min(p,d.count)):(f=Math.max(f,0),p=Math.min(p,c.count));let m=p-f;if(m<0||m===1/0)return;en.setup(i,r,s,n,c);let h,g=yt;if(c!==null&&(h=rt.get(c),(g=xt).setIndex(h)),i.isMesh)r.wireframe===!0?(F.setLineWidth(r.wireframeLinewidth*we()),g.setMode(P.LINES)):g.setMode(P.TRIANGLES);else if(i.isLine){let e=r.linewidth;e===void 0&&(e=1),F.setLineWidth(e*we()),i.isLineSegments?g.setMode(P.LINES):i.isLineLoop?g.setMode(P.LINE_LOOP):g.setMode(P.LINE_STRIP)}else i.isPoints?g.setMode(P.POINTS):i.isSprite&&g.setMode(P.TRIANGLES);if(i.isBatchedMesh){if(Ee.get(`WEBGL_multi_draw`))g.renderMultiDraw(i._multiDrawStarts,i._multiDrawCounts,i._multiDrawCount);else{let e=i._multiDrawStarts,t=i._multiDrawCounts,n=i._multiDrawCount,a=c?rt.get(c).bytesPerElement:1,o=I.get(r).currentProgram.getUniforms();for(let r=0;r<n;r++)o.setValue(P,`_gl_DrawID`,r),g.render(e[r]/a,t[r])}}else if(i.isInstancedMesh)g.renderInstances(f,m,i.count);else if(n.isInstancedBufferGeometry){let e=n._maxInstanceCount===void 0?1/0:n._maxInstanceCount,t=Math.min(n.instanceCount,e);g.renderInstances(f,m,t)}else g.render(f,m)},this.compile=function(e,t,n=null){n===null&&(n=e),D!==null&&D.renderStart(e,t,n),x=ut.get(n),x.init(t),C.push(x),n.traverseVisible(function(e){e.isLight&&e.layers.test(t.layers)&&(x.pushLight(e),e.castShadow&&x.pushShadow(e))}),e!==n&&e.traverseVisible(function(e){e.isLight&&e.layers.test(t.layers)&&(x.pushLight(e),e.castShadow&&x.pushShadow(e))}),x.setupLights(),D!==null&&D.updateLights(x.state.lightsArray),ve=this.localClippingEnabled,(_e=dt.init(this.clippingPlanes,ve))===!0&&dt.setGlobalState(this.clippingPlanes,t),D!==null&&pt.render(x.state.shadowsArray,n,t);let r=new Set;return e.traverse(function(e){if(!(e.isMesh||e.isPoints||e.isLine||e.isSprite))return;let i=e.material;if(i){if(Array.isArray(i))for(let a=0;a<i.length;a++){let o=i[a];pn(o,n,t,e),r.add(o)}else pn(i,n,t,e),r.add(i)}}),x=C.pop(),D!==null&&D.renderEnd(),r},this.compileAsync=function(e,t,n=null){let r=this.compile(e,t,n);return new Promise(t=>{function n(){r.forEach(function(e){let t=I.get(e).currentProgram;(t===void 0||t.isReady())&&r.delete(e)}),r.size===0?t(e):setTimeout(n,10)}Ee.get(`KHR_parallel_shader_compile`)===null?setTimeout(n,10):n()})};let mn=null;function hn(){_n.stop()}function gn(){_n.start()}let _n=new rg;function vn(e,t,n,r){if(e.visible===!1)return;if(e.layers.test(t.layers)){if(e.isGroup)n=e.renderOrder;else if(e.isLOD)e.autoUpdate===!0&&e.update(t);else if(e.isLight)x.pushLight(e),e.castShadow&&x.pushShadow(e);else if(e.isSprite){let i=t.isArrayCamera?ge:he;if(!e.frustumCulled||e.intersectsFrustum(i)){r&&xe.setFromMatrixPosition(e.matrixWorld).applyMatrix4(ye);let i=at.update(e),a=e.material;a.visible&&b.push(e,i,a,n,xe.z,null,t)}}else if(e.isMesh||e.isLine||e.isPoints){let i=t.isArrayCamera?ge:he;if(!e.frustumCulled||e.intersectsFrustum(i)){let i=at.update(e),a=e.material;if(r&&(e.boundingSphere===void 0?(i.boundingSphere===null&&i.computeBoundingSphere(),xe.copy(i.boundingSphere.center)):(e.boundingSphere===null&&e.computeBoundingSphere(),xe.copy(e.boundingSphere.center)),xe.applyMatrix4(e.matrixWorld).applyMatrix4(ye)),Array.isArray(a)){let r=i.groups;for(let o=0,s=r.length;o<s;o++){let s=r[o],c=a[s.materialIndex];c&&c.visible&&b.push(e,i,c,n,xe.z,s,t)}}else a.visible&&b.push(e,i,a,n,xe.z,null,t)}}}let i=e.children;for(let e=0,a=i.length;e<a;e++)vn(i[e],t,n,r)}function yn(e,t,n,r){let{opaque:i,transmissive:a,transparent:o}=e;x.setupLightsView(n),_e===!0&&dt.setGlobalState(T.clippingPlanes,n),r&&F.viewport(re.copy(r)),i.length>0&&xn(i,t,n),a.length>0&&xn(a,t,n),o.length>0&&xn(o,t,n),F.buffers.depth.setTest(!0),F.buffers.depth.setMask(!0),F.buffers.color.setMask(!0),F.setPolygonOffset(!1)}function bn(e,t,n,r){if((n.isScene===!0?n.overrideMaterial:null)!==null)return;if(x.state.transmissionRenderTarget[r.id]===void 0){let e=Ee.has(`EXT_color_buffer_half_float`)||Ee.has(`EXT_color_buffer_float`);x.state.transmissionRenderTarget[r.id]=new Sa(1,1,{generateMipmaps:!0,type:e?St:ht,minFilter:mt,samples:Math.max(4,et.samples),stencilBuffer:i,resolveDepthBuffer:!1,resolveStencilBuffer:!1,storeMultisampledDepthBuffer:!1,storeMultisampledStencilBuffer:!1,colorSpace:la.workingColorSpace})}let a=x.state.transmissionRenderTarget[r.id],o=r.viewport||re;a.setSize(o.z*T.transmissionResolutionScale,o.w*T.transmissionResolutionScale);let s=T.getRenderTarget(),c=T.getActiveCubeFace(),l=T.getActiveMipmapLevel();T.setRenderTarget(a),T.getClearColor(oe),(se=T.getClearAlpha())<1&&T.setClearColor(0xffffff,.5),T.clear(),Ce&&gt.render(n);let u=T.toneMapping;T.toneMapping=0;let d=r.viewport;if(r.viewport!==void 0&&(r.viewport=void 0),x.setupLightsView(r),_e===!0&&dt.setGlobalState(T.clippingPlanes,r),xn(e,n,r),L.updateMultisampleRenderTarget(a),L.updateRenderTargetMipmap(a),Ee.has(`WEBGL_multisampled_render_to_texture`)===!1){let e=!1;for(let i=0,a=t.length;i<a;i++){let{object:a,geometry:o,material:s,group:c}=t[i];if(s.side===2&&a.layers.test(r.layers)){let t=s.side;s.side=1,s.needsUpdate=!0,Sn(a,n,r,o,s,c),s.side=t,s.needsUpdate=!0,e=!0}}e===!0&&(L.updateMultisampleRenderTarget(a),L.updateRenderTargetMipmap(a))}T.setRenderTarget(s,c,l),T.setClearColor(oe,se),d!==void 0&&(r.viewport=d),T.toneMapping=u}function xn(e,t,n){let r=t.isScene===!0?t.overrideMaterial:null;for(let i=0,a=e.length;i<a;i++){let a=e[i],{object:o,geometry:s,group:c}=a,l=a.material;l.allowOverride===!0&&r!==null&&(l=r),o.layers.test(n.layers)&&Sn(o,t,n,s,l,c)}}function Sn(e,t,n,r,i,a){D!==null&&i.isNodeMaterial&&D.setObject(e,i),e.onBeforeRender(T,t,n,r,i,a),e.modelViewMatrix.multiplyMatrices(n.matrixWorldInverse,e.matrixWorld),e.normalMatrix.getNormalMatrix(e.modelViewMatrix),i.onBeforeRender(T,t,n,r,e,a),i.transparent===!0&&i.side===2&&i.forceSinglePass===!1?(i.side=1,i.needsUpdate=!0,T.renderBufferDirect(n,t,r,i,e,a),i.side=0,i.needsUpdate=!0,T.renderBufferDirect(n,t,r,i,e,a),i.side=2):T.renderBufferDirect(n,t,r,i,e,a),e.onAfterRender(T,t,n,r,i,a)}function Cn(e){let t=0;for(let n of e)n.texture!==null&&t++;return t}function wn(e,t,n){t.isScene!==!0&&(t=Se);let r=I.get(e),i=x.state.lights,a=x.state.shadowsArray,o=i.state.version,s=ot.getParameters(e,i.state,a,t,n,x.state.lightProbeGridArray),c=ot.getProgramCacheKey(s),l=r.programs;r.environment=e.isMeshStandardMaterial||e.isMeshLambertMaterial||e.isMeshPhongMaterial?t.environment:null,r.fog=t.fog;let u=e.isMeshStandardMaterial||e.isMeshLambertMaterial&&!e.envMap||e.isMeshPhongMaterial&&!e.envMap;r.envMap=nt.get(e.envMap||r.environment,u),r.envMapRotation=r.environment!==null&&e.envMap===null?t.environmentRotation:e.envMapRotation,l===void 0&&(e.addEventListener(`dispose`,fn),l=new Map,r.programs=l,r.programVariants=new Map);let d=l.get(c);if(d!==void 0){if(r.currentProgram===d&&r.lightsStateVersion===o)return En(e,s),d}else s.uniforms=ot.getUniforms(e),D!==null&&e.isNodeMaterial&&D.build(e,n,s),e.onBeforeCompile(s,T),d=ot.acquireProgram(s,c),l.set(c,d),r.uniforms=s.uniforms;let f=r.uniforms;return(!e.isShaderMaterial&&!e.isRawShaderMaterial||e.clipping===!0)&&(f.clippingPlanes=dt.uniform),En(e,s),r.needsLights=e.isMeshLambertMaterial||e.isMeshToonMaterial||e.isMeshPhongMaterial||e.isMeshStandardMaterial||e.isShadowMaterial||e.isShaderMaterial&&e.lights===!0,r.lightsStateVersion=o,r.needsLights&&(f.ambientLightColor.value=i.state.ambient,f.sunLights.value=i.state.sun,f.sunLightShadows.value=i.state.sunShadow,f.directionalLights.value=i.state.directional,f.directionalLightShadows.value=i.state.directionalShadow,f.spotLights.value=i.state.spot,f.spotLightShadows.value=i.state.spotShadow,f.rectAreaLights.value=i.state.rectArea,f.ltc_1.value=i.state.rectAreaLTC1,f.ltc_2.value=i.state.rectAreaLTC2,f.pointLights.value=i.state.point,f.pointLightShadows.value=i.state.pointShadow,f.hemisphereLights.value=i.state.hemi,f.sunShadowMatrix.value=i.state.sunShadowMatrix,f.sunShadowCascade.value=i.state.sunShadowCascade,f.directionalShadowMatrix.value=i.state.directionalShadowMatrix,f.spotLightMatrix.value=i.state.spotLightMatrix,f.spotLightMap.value=i.state.spotLightMap,f.pointShadowMatrix.value=i.state.pointShadowMatrix),r.numLightProbeGrids=Cn(x.state.lightProbeGridArray),r.currentProgram=d,r.uniformsList=null,d}function Tn(e){if(e.uniformsList===null){let t=e.currentProgram.getUniforms();e.uniformsList=x0.seqWithValue(t.seq,e.uniforms)}return e.uniformsList}function En(e,t){let n=I.get(e);n.outputColorSpace=t.outputColorSpace,n.batching=t.batching,n.batchingColor=t.batchingColor,n.instancing=t.instancing,n.instancingColor=t.instancingColor,n.instancingMorph=t.instancingMorph,n.skinning=t.skinning,n.morphTargets=t.morphTargets,n.morphNormals=t.morphNormals,n.morphColors=t.morphColors,n.morphTargetsCount=t.morphTargetsCount,n.numClippingPlanes=t.numClippingPlanes,n.numIntersection=t.numClipIntersection,n.vertexAlphas=t.vertexAlphas,n.vertexTangents=t.vertexTangents,n.toneMapping=t.toneMapping}function er(e){let t=I.get(e);return(t.__readFormat!==e.format||t.__readType!==e.type)&&(t.__readFormat=e.format,t.__readType=e.type,t.__formatReadable=et.textureFormatReadable(e.format),t.__typeReadable=et.textureTypeReadable(e.type)),t}_n.setAnimationLoop(function(e){mn&&mn(e)}),typeof self<`u`&&_n.setContext(self),this.setAnimationLoop=function(e){mn=e,rn.setAnimationLoop(e),e===null?_n.stop():_n.start()},rn.addEventListener(`sessionstart`,hn),rn.addEventListener(`sessionend`,gn),this.render=function(e,t){if(t!==void 0&&t.isCamera!==!0){z(`WebGLRenderer.render: camera is not an instance of THREE.Camera.`);return}if(E===!0)return;D!==null&&D.renderStart(e,t);let n=rn.enabled===!0&&rn.isPresenting===!0,r=w!==null&&(M===null||n)&&w.begin(T,M);if(e.matrixWorldAutoUpdate===!0&&e.updateMatrixWorld(),t.parent===null&&t.matrixWorldAutoUpdate===!0&&t.updateMatrixWorld(),rn.enabled===!0&&rn.isPresenting===!0&&(w===null||w.isCompositing()===!1)&&(rn.cameraAutoUpdate===!0&&rn.updateCamera(t),t=rn.getCamera()),e.isScene===!0&&e.onBeforeRender(T,e,t,M),x=ut.get(e,C.length),x.init(t),x.state.textureUnits=L.getTextureUnits(),C.push(x),ye.multiplyMatrices(t.projectionMatrix,t.matrixWorldInverse),t.isArrayCamera?ge.setFromArrayCamera(t):he.setFromProjectionMatrix(ye,ui,t.reversedDepth),ve=this.localClippingEnabled,_e=dt.init(this.clippingPlanes,ve),b=lt.get(e,S.length),b.init(),S.push(b),this.info.render.frame++,rn.enabled===!0&&rn.isPresenting===!0){let e=T.xr.getDepthSensingMesh();e!==null&&vn(e,t,-1/0,T.sortObjects)}vn(e,t,0,T.sortObjects),b.finish(),D!==null&&D.updateLights(x.state.lightsArray),T.sortObjects===!0&&b.sort(ue,de),(Ce=rn.enabled===!1||rn.isPresenting===!1||rn.hasDepthSensing()===!1)&&gt.addToRenderList(b,e),this.info.autoReset===!0&&this.info.reset(),_e===!0&&dt.beginShadows();let i=x.state.shadowsArray;if(pt.render(i,e,t),_e===!0&&dt.endShadows(),(r&&w.hasRenderPass())===!1){let n=b.opaque,r=b.transmissive;if(x.setupLights(),t.isArrayCamera){let i=t.cameras;if(r.length>0)for(let t=0,a=i.length;t<a;t++)bn(n,r,e,i[t]);Ce&&gt.render(e);for(let t=0,n=i.length;t<n;t++){let n=i[t];yn(b,e,n,n.viewport)}}else r.length>0&&bn(n,r,e,t),Ce&&gt.render(e),yn(b,e,t)}M!==null&&ee===0&&(L.updateMultisampleRenderTarget(M),L.updateRenderTargetMipmap(M)),r&&w.end(T),e.isScene===!0&&e.onAfterRender(T,e,t),en.resetDefaultState(),te=-1,ne=null,C.pop(),C.length>0?(x=C[C.length-1],L.setTextureUnits(x.state.textureUnits),_e===!0&&dt.setGlobalState(T.clippingPlanes,x.state.camera)):x=null,S.pop(),b=S.length>0?S[S.length-1]:null,D!==null&&D.renderEnd()},this.getActiveCubeFace=function(){return j},this.getActiveMipmapLevel=function(){return ee},this.getRenderTarget=function(){return M},this.setRenderTargetTextures=function(e,t,n){let r=I.get(e);r.__autoAllocateDepthBuffer=e.resolveDepthBuffer===!1,r.__autoAllocateDepthBuffer===!1&&(r.__useRenderToTexture=!1),I.get(e.texture).__webglTexture=t,I.get(e.depthTexture).__webglTexture=r.__autoAllocateDepthBuffer?void 0:n,r.__hasExternalTextures=!0},this.setRenderTargetFramebuffer=function(e,t){let n=I.get(e);n.__webglFramebuffer=t,n.__useDefaultFramebuffer=t===void 0},this.setRenderTarget=function(e,t=0,n=0){M=e,j=t,ee=n;let r=null,i=!1,a=!1;if(e){let o=I.get(e);if(o.__useDefaultFramebuffer!==void 0){F.bindFramebuffer(P.FRAMEBUFFER,o.__webglFramebuffer),re.copy(e.viewport),ie.copy(e.scissor),ae=e.scissorTest,F.viewport(re),F.scissor(ie),F.setScissorTest(ae),te=-1;return}if(o.__webglFramebuffer===void 0)L.setupRenderTarget(e);else if(o.__hasExternalTextures)L.rebindTextures(e,I.get(e.texture).__webglTexture,I.get(e.depthTexture).__webglTexture);else if(e.depthBuffer){let t=e.depthTexture;if(o.__boundDepthTexture!==t){if(t!==null&&I.has(t)&&(e.width!==t.image.width||e.height!==t.image.height))throw Error(`THREE.WebGLRenderer: Attached DepthTexture is initialized to the incorrect size.`);L.setupDepthRenderbuffer(e)}}let s=e.texture;(s.isData3DTexture||s.isDataArrayTexture||s.isCompressedArrayTexture)&&(a=!0);let c=I.get(e).__webglFramebuffer;e.isWebGLCubeRenderTarget?(r=Array.isArray(c[t])?c[t][n]:c[t],i=!0):r=e.samples>0&&L.useMultisampledRTT(e)===!1?I.get(e).__webglMultisampledFramebuffer:Array.isArray(c)?c[n]:c,re.copy(e.viewport),ie.copy(e.scissor),ae=e.scissorTest}else re.copy(fe).multiplyScalar(le).round(),ie.copy(pe).multiplyScalar(le).round(),ae=me;if(n!==0&&(r=O),F.bindFramebuffer(P.FRAMEBUFFER,r)&&F.drawBuffers(e,r),F.viewport(re),F.scissor(ie),F.setScissorTest(ae),i){let r=I.get(e.texture);P.framebufferTexture2D(P.FRAMEBUFFER,P.COLOR_ATTACHMENT0,P.TEXTURE_CUBE_MAP_POSITIVE_X+t,r.__webglTexture,n)}else if(a)for(let r=0;r<e.textures.length;r++){let i=I.get(e.textures[r]);P.framebufferTextureLayer(P.FRAMEBUFFER,P.COLOR_ATTACHMENT0+r,i.__webglTexture,n,t)}else if(e!==null&&n!==0){let t=I.get(e.texture);P.framebufferTexture2D(P.FRAMEBUFFER,P.COLOR_ATTACHMENT0,P.TEXTURE_2D,t.__webglTexture,n)}te=-1},this.readRenderTargetPixels=function(e,t,n,r,i,a,o,s=0){if(!(e&&e.isWebGLRenderTarget)){z(`WebGLRenderer.readRenderTargetPixels: renderTarget is not THREE.WebGLRenderTarget.`);return}let c=I.get(e).__webglFramebuffer;if(e.isWebGLCubeRenderTarget&&o!==void 0&&(c=c[o]),Array.isArray(c)&&(c=c[0]),c){let o=F.getBoundFramebuffer(P.READ_FRAMEBUFFER);F.bindFramebuffer(P.READ_FRAMEBUFFER,c);try{let o=e.textures[s],c=o.format,l=o.type;e.textures.length>1&&P.readBuffer(P.COLOR_ATTACHMENT0+s);let u=er(o);if(u.__formatReadable===!1){z(`WebGLRenderer.readRenderTargetPixels: renderTarget is not in RGBA or implementation defined format.`);return}if(u.__typeReadable===!1){z(`WebGLRenderer.readRenderTargetPixels: renderTarget is not in UnsignedByteType or implementation defined type.`);return}t>=0&&t<=e.width-r&&n>=0&&n<=e.height-i&&P.readPixels(t,n,r,i,Et.convert(c),Et.convert(l),a)}finally{F.bindFramebuffer(P.READ_FRAMEBUFFER,o)}}},this.readRenderTargetPixelsAsync=async function(e,t,n,r,i,a,o,s=0){if(!(e&&e.isWebGLRenderTarget))throw Error(`THREE.WebGLRenderer.readRenderTargetPixels: renderTarget is not THREE.WebGLRenderTarget.`);let c=I.get(e).__webglFramebuffer;if(e.isWebGLCubeRenderTarget&&o!==void 0&&(c=c[o]),Array.isArray(c)&&(c=c[0]),c){if(t>=0&&t<=e.width-r&&n>=0&&n<=e.height-i){let o=F.getBoundFramebuffer(P.READ_FRAMEBUFFER);F.bindFramebuffer(P.READ_FRAMEBUFFER,c);let l=e.textures[s],u=l.format,d=l.type;e.textures.length>1&&P.readBuffer(P.COLOR_ATTACHMENT0+s);let f=er(l);if(f.__formatReadable===!1)throw Error(`THREE.WebGLRenderer.readRenderTargetPixelsAsync: renderTarget is not in RGBA or implementation defined format.`);if(f.__typeReadable===!1)throw Error(`THREE.WebGLRenderer.readRenderTargetPixelsAsync: renderTarget is not in UnsignedByteType or implementation defined type.`);let p=P.createBuffer();P.bindBuffer(P.PIXEL_PACK_BUFFER,p),P.bufferData(P.PIXEL_PACK_BUFFER,a.byteLength,P.STREAM_READ),P.readPixels(t,n,r,i,Et.convert(u),Et.convert(d),0),P.bindBuffer(P.PIXEL_PACK_BUFFER,null),F.bindFramebuffer(P.READ_FRAMEBUFFER,o);let m=P.fenceSync(P.SYNC_GPU_COMMANDS_COMPLETE,0);return P.flush(),await function(e,t,n){return new Promise(function(r,i){function a(){switch(e.clientWaitSync(t,e.SYNC_FLUSH_COMMANDS_BIT,0)){case e.WAIT_FAILED:i();break;case e.TIMEOUT_EXPIRED:setTimeout(a,n);break;default:r()}}setTimeout(a,n)})}(P,m,4),P.bindBuffer(P.PIXEL_PACK_BUFFER,p),P.getBufferSubData(P.PIXEL_PACK_BUFFER,0,a),P.bindBuffer(P.PIXEL_PACK_BUFFER,null),P.deleteBuffer(p),P.deleteSync(m),a}throw Error(`THREE.WebGLRenderer.readRenderTargetPixelsAsync: requested read bounds are out of range.`)}},this.copyFramebufferToTexture=function(e,t=null,n=0){let r=2**-n,i=Math.floor(e.image.width*r),a=Math.floor(e.image.height*r),o=t===null?0:t.x,s=t===null?0:t.y;L.setTexture2D(e,0),F.activeTexture(P.TEXTURE0),P.copyTexSubImage2D(P.TEXTURE_2D,n,0,0,o,s,i,a),F.unbindTexture()},this.copyTextureToTexture=function(e,t,n=null,r=null,i=0,a=0){let o,s,c,l,u,d,f,p,m,h=e.isCompressedTexture?e.mipmaps[a]:e.image;if(n!==null)o=n.max.x-n.min.x,s=n.max.y-n.min.y,c=n.isBox3?n.max.z-n.min.z:1,l=n.min.x,u=n.min.y,d=n.isBox3?n.min.z:0;else{let t=2**-i;o=Math.floor(e.width*t),s=Math.floor(e.height*t),c=e.isDataArrayTexture?h.depth:e.isData3DTexture?Math.floor(h.depth*t):1,d=u=l=0}r===null?m=p=f=0:(f=r.x,p=r.y,m=r.z);let g=Et.convert(t.format),_=Et.convert(t.type),v;t.isData3DTexture?(L.setTexture3D(t,0),v=P.TEXTURE_3D):t.isDataArrayTexture||t.isCompressedArrayTexture?(L.setTexture2DArray(t,0),v=P.TEXTURE_2D_ARRAY):(L.setTexture2D(t,0),v=P.TEXTURE_2D),F.activeTexture(P.TEXTURE0),F.pixelStorei(P.UNPACK_FLIP_Y_WEBGL,t.flipY),F.pixelStorei(P.UNPACK_PREMULTIPLY_ALPHA_WEBGL,t.premultiplyAlpha),F.pixelStorei(P.UNPACK_ALIGNMENT,t.unpackAlignment);let y=F.getParameter(P.UNPACK_ROW_LENGTH),b=F.getParameter(P.UNPACK_IMAGE_HEIGHT),x=F.getParameter(P.UNPACK_SKIP_PIXELS),S=F.getParameter(P.UNPACK_SKIP_ROWS),C=F.getParameter(P.UNPACK_SKIP_IMAGES);F.pixelStorei(P.UNPACK_ROW_LENGTH,h.width),F.pixelStorei(P.UNPACK_IMAGE_HEIGHT,h.height),F.pixelStorei(P.UNPACK_SKIP_PIXELS,l),F.pixelStorei(P.UNPACK_SKIP_ROWS,u),F.pixelStorei(P.UNPACK_SKIP_IMAGES,d);let w=e.isDataArrayTexture||e.isData3DTexture,T=t.isDataArrayTexture||t.isData3DTexture;if(e.isDepthTexture){let n=I.get(e),r=I.get(t),h=I.get(n.__renderTarget),g=I.get(r.__renderTarget);F.bindFramebuffer(P.READ_FRAMEBUFFER,h.__webglFramebuffer),F.bindFramebuffer(P.DRAW_FRAMEBUFFER,g.__webglFramebuffer);for(let n=0;n<c;n++)w&&(P.framebufferTextureLayer(P.READ_FRAMEBUFFER,P.COLOR_ATTACHMENT0,I.get(e).__webglTexture,i,d+n),P.framebufferTextureLayer(P.DRAW_FRAMEBUFFER,P.COLOR_ATTACHMENT0,I.get(t).__webglTexture,a,m+n)),P.blitFramebuffer(l,u,l+o,u+s,f,p,f+o,p+s,P.DEPTH_BUFFER_BIT,P.NEAREST);F.bindFramebuffer(P.READ_FRAMEBUFFER,null),F.bindFramebuffer(P.DRAW_FRAMEBUFFER,null)}else if(i!==0||e.isRenderTargetTexture||I.has(e)){let n=I.get(e),r=I.get(t);F.bindFramebuffer(P.READ_FRAMEBUFFER,k),F.bindFramebuffer(P.DRAW_FRAMEBUFFER,A);for(let e=0;e<c;e++)w?P.framebufferTextureLayer(P.READ_FRAMEBUFFER,P.COLOR_ATTACHMENT0,n.__webglTexture,i,d+e):P.framebufferTexture2D(P.READ_FRAMEBUFFER,P.COLOR_ATTACHMENT0,P.TEXTURE_2D,n.__webglTexture,i),T?P.framebufferTextureLayer(P.DRAW_FRAMEBUFFER,P.COLOR_ATTACHMENT0,r.__webglTexture,a,m+e):P.framebufferTexture2D(P.DRAW_FRAMEBUFFER,P.COLOR_ATTACHMENT0,P.TEXTURE_2D,r.__webglTexture,a),i===0?T?P.copyTexSubImage3D(v,a,f,p,m+e,l,u,o,s):P.copyTexSubImage2D(v,a,f,p,l,u,o,s):P.blitFramebuffer(l,u,l+o,u+s,f,p,f+o,p+s,P.COLOR_BUFFER_BIT,P.NEAREST);F.bindFramebuffer(P.READ_FRAMEBUFFER,null),F.bindFramebuffer(P.DRAW_FRAMEBUFFER,null)}else T?e.isDataTexture||e.isData3DTexture?P.texSubImage3D(v,a,f,p,m,o,s,c,g,_,h.data):t.isCompressedArrayTexture?P.compressedTexSubImage3D(v,a,f,p,m,h.width,h.height,c,g,h.data):P.texSubImage3D(v,a,f,p,m,o,s,c,g,_,h):e.isDataTexture?P.texSubImage2D(P.TEXTURE_2D,a,f,p,o,s,g,_,h.data):e.isCompressedTexture?P.compressedTexSubImage2D(P.TEXTURE_2D,a,f,p,h.width,h.height,g,h.data):P.texSubImage2D(P.TEXTURE_2D,a,f,p,o,s,g,_,h);F.pixelStorei(P.UNPACK_ROW_LENGTH,y),F.pixelStorei(P.UNPACK_IMAGE_HEIGHT,b),F.pixelStorei(P.UNPACK_SKIP_PIXELS,x),F.pixelStorei(P.UNPACK_SKIP_ROWS,S),F.pixelStorei(P.UNPACK_SKIP_IMAGES,C),a===0&&t.generateMipmaps===!0&&t.mipmapsAutoUpdate===!0&&P.generateMipmap(v),F.unbindTexture()},this.initRenderTarget=function(e){I.get(e).__webglFramebuffer===void 0&&L.setupRenderTarget(e)},this.initTexture=function(e){e.isCubeTexture?L.setTextureCube(e,0):e.isData3DTexture?L.setTexture3D(e,0):e.isDataArrayTexture||e.isCompressedArrayTexture?L.setTexture2DArray(e,0):L.setTexture2D(e,0),F.unbindTexture()},this.resetState=function(){j=0,ee=0,M=null,F.reset(),en.reset()},typeof __THREE_DEVTOOLS__<`u`&&__THREE_DEVTOOLS__.dispatchEvent(new CustomEvent(`observe`,{detail:this}))}get coordinateSystem(){return ui}get outputColorSpace(){return this._outputColorSpace}set outputColorSpace(e){this._outputColorSpace=e;let t=this.getContext();t.drawingBufferColorSpace=la._getDrawingBufferColorSpace(e),t.unpackColorSpace=la._getUnpackColorSpace()}};new Int32Array(new Float64Array(1).buffer);function Ey(e,t){if(t===0)return console.warn(`THREE.BufferGeometryUtils.toTrianglesDrawMode(): Geometry already defined as triangles.`),e;if(t===2||t===1){let n=e.getIndex();if(n===null){let t=[],r=e.getAttribute(`position`);if(r!==void 0){for(let e=0;e<r.count;e++)t.push(e);e.setIndex(t),n=e.getIndex()}else return console.error(`THREE.BufferGeometryUtils.toTrianglesDrawMode(): Undefined position attribute. Processing not possible.`),e}let r=n.count-2,i=[];if(t===2)for(let e=1;e<=r;e++)i.push(n.getX(0)),i.push(n.getX(e)),i.push(n.getX(e+1));else for(let e=0;e<r;e++)e%2==0?(i.push(n.getX(e)),i.push(n.getX(e+1)),i.push(n.getX(e+2))):(i.push(n.getX(e+2)),i.push(n.getX(e+1)),i.push(n.getX(e)));return i.length/3!==r&&console.error(`THREE.BufferGeometryUtils.toTrianglesDrawMode(): Unable to generate correct amount of triangles.`),e.setIndex(i),e.clearGroups(),e}return console.error(`THREE.BufferGeometryUtils.toTrianglesDrawMode(): Unknown draw mode:`,t),e}function e2(e){let t=new Map,n=new Map,r=e.clone();return t2(e,r,function(e,r){t.set(r,e),n.set(e,r)}),r.traverse(function(e){if(!e.isSkinnedMesh)return;let r=t.get(e),i=r.skeleton.bones;e.skeleton=r.skeleton.clone(),e.bindMatrix.copy(r.bindMatrix),e.skeleton.bones=i.map(function(e){return n.get(e)}),e.bind(e.skeleton,e.bindMatrix)}),r}function t2(e,t,n){n(e,t);for(let r=0;r<e.children.length;r++)t2(e.children[r],t.children[r],n)}var n2=class extends sm{constructor(e){super(e),this.dracoLoader=null,this.ktx2Loader=null,this.meshoptDecoder=null,this.pluginCallbacks=[],this.register(function(e){return new c2(e)}),this.register(function(e){return new l2(e)}),this.register(function(e){return new u2(e)}),this.register(function(e){return new y2(e)}),this.register(function(e){return new b2(e)}),this.register(function(e){return new x2(e)}),this.register(function(e){return new f2(e)}),this.register(function(e){return new p2(e)}),this.register(function(e){return new m2(e)}),this.register(function(e){return new h2(e)}),this.register(function(e){return new s2(e)}),this.register(function(e){return new g2(e)}),this.register(function(e){return new d2(e)}),this.register(function(e){return new v2(e)}),this.register(function(e){return new _2(e)}),this.register(function(e){return new a2(e)}),this.register(function(e){return new S2(e,J.EXT_MESHOPT_COMPRESSION)}),this.register(function(e){return new S2(e,J.KHR_MESHOPT_COMPRESSION)}),this.register(function(e){return new C2(e)})}load(e,t,n,r){let i=this,a;if(this.resourcePath!==``)a=this.resourcePath;else if(this.path!==``){let t=sh.extractUrlBase(e);a=sh.resolveURL(t,this.path)}else a=sh.extractUrlBase(e);this.manager.itemStart(e);let o=function(t){r?r(t):console.error(t),i.manager.itemError(e),i.manager.itemEnd(e)},s=new um(this.manager);s.setPriority(this.priority),s.setCache(this.cache),s.setPath(this.path),s.setResponseType(`arraybuffer`),s.setRequestHeader(this.requestHeader),s.setWithCredentials(this.withCredentials),s.load(e,function(n){try{i.parse(n,a,function(n){t(n),i.manager.itemEnd(e)},o)}catch(e){o(e)}},n,o)}setDRACOLoader(e){return this.dracoLoader=e,this}setKTX2Loader(e){return this.ktx2Loader=e,this}setMeshoptDecoder(e){return this.meshoptDecoder=e,this}register(e){return this.pluginCallbacks.indexOf(e)===-1&&this.pluginCallbacks.push(e),this}unregister(e){return this.pluginCallbacks.indexOf(e)!==-1&&this.pluginCallbacks.splice(this.pluginCallbacks.indexOf(e),1),this}parse(e,t,n,r){let i,a={},o={},s=new TextDecoder;if(typeof e==`string`)i=JSON.parse(e);else if(e instanceof ArrayBuffer){if(s.decode(new Uint8Array(e,0,4))===w2){try{a[J.KHR_BINARY_GLTF]=new e4(e)}catch(e){r&&r(e);return}i=JSON.parse(a[J.KHR_BINARY_GLTF].content)}else i=JSON.parse(s.decode(e))}else i=e;if(i.asset===void 0||i.asset.version[0]<2){r&&r(Error(`THREE.GLTFLoader: Unsupported asset. glTF versions >=2.0 are supported.`));return}let c=new w4(i,{path:t||this.resourcePath||``,crossOrigin:this.crossOrigin,priority:this.priority,cache:this.cache,withCredentials:this.withCredentials,requestHeader:this.requestHeader,manager:this.manager,ktx2Loader:this.ktx2Loader,meshoptDecoder:this.meshoptDecoder});c.fileLoader.setRequestHeader(this.requestHeader);for(let e=0;e<this.pluginCallbacks.length;e++){let t=this.pluginCallbacks[e](c);t.name||console.error(`THREE.GLTFLoader: Invalid plugin found: missing name`),o[t.name]=t,a[t.name]=!0}if(i.extensionsUsed)for(let e=0;e<i.extensionsUsed.length;++e){let t=i.extensionsUsed[e],n=i.extensionsRequired||[];switch(t){case J.KHR_MATERIALS_UNLIT:a[t]=new o2;break;case J.KHR_DRACO_MESH_COMPRESSION:a[t]=new t4(i,this.dracoLoader);break;case J.KHR_TEXTURE_TRANSFORM:a[t]=new n4;break;case J.KHR_MESH_QUANTIZATION:a[t]=new r4;break;default:n.indexOf(t)>=0&&o[t]===void 0&&console.warn(`THREE.GLTFLoader: Unknown extension "`+t+`".`)}}c.setExtensions(a),c.setPlugins(o),c.parse(n,r)}parseAsync(e,t){let n=this;return new Promise(function(r,i){n.parse(e,t,r,i)})}};function r2(){let e={};return{get:function(t){return e[t]},add:function(t,n){e[t]=n},remove:function(t){delete e[t]},removeAll:function(){e={}}}}function i2(e,t,n){let r=e.json.materials[t];return r.extensions&&r.extensions[n]?r.extensions[n]:null}var J={KHR_BINARY_GLTF:`KHR_binary_glTF`,KHR_DRACO_MESH_COMPRESSION:`KHR_draco_mesh_compression`,KHR_LIGHTS_PUNCTUAL:`KHR_lights_punctual`,KHR_MATERIALS_CLEARCOAT:`KHR_materials_clearcoat`,KHR_MATERIALS_DIFFUSE_ROUGHNESS:`KHR_materials_diffuse_roughness`,KHR_MATERIALS_DISPERSION:`KHR_materials_dispersion`,KHR_MATERIALS_IOR:`KHR_materials_ior`,KHR_MATERIALS_SHEEN:`KHR_materials_sheen`,KHR_MATERIALS_SPECULAR:`KHR_materials_specular`,KHR_MATERIALS_TRANSMISSION:`KHR_materials_transmission`,KHR_MATERIALS_IRIDESCENCE:`KHR_materials_iridescence`,KHR_MATERIALS_ANISOTROPY:`KHR_materials_anisotropy`,KHR_MATERIALS_UNLIT:`KHR_materials_unlit`,KHR_MATERIALS_VOLUME:`KHR_materials_volume`,KHR_TEXTURE_BASISU:`KHR_texture_basisu`,KHR_TEXTURE_TRANSFORM:`KHR_texture_transform`,KHR_MESH_QUANTIZATION:`KHR_mesh_quantization`,KHR_MATERIALS_EMISSIVE_STRENGTH:`KHR_materials_emissive_strength`,EXT_MATERIALS_BUMP:`EXT_materials_bump`,EXT_TEXTURE_WEBP:`EXT_texture_webp`,EXT_TEXTURE_AVIF:`EXT_texture_avif`,EXT_MESHOPT_COMPRESSION:`EXT_meshopt_compression`,KHR_MESHOPT_COMPRESSION:`KHR_meshopt_compression`,EXT_MESH_GPU_INSTANCING:`EXT_mesh_gpu_instancing`},a2=class{constructor(e){this.parser=e,this.name=J.KHR_LIGHTS_PUNCTUAL,this.cache={refs:{},uses:{}}}_markDefs(){let e=this.parser,t=this.parser.json.nodes||[];for(let n=0,r=t.length;n<r;n++){let r=t[n];r.extensions&&r.extensions[this.name]&&r.extensions[this.name].light!==void 0&&e._addNodeRef(this.cache,r.extensions[this.name].light)}}_loadLight(e){let t=this.parser,n=`light:`+e,r=t.cache.get(n);if(r)return r;let i=t.json,a=((i.extensions&&i.extensions[this.name]||{}).lights||[])[e],o,s=new G(0xffffff);a.color!==void 0&&s.setRGB(a.color[0],a.color[1],a.color[2],ii);let c=a.range===void 0?0:a.range;switch(a.type){case`directional`:(o=new oh(s)).target.position.set(0,0,-1),o.add(o.target);break;case`point`:o=new rh(s),o.distance=c;break;case`spot`:o=new th(s),o.distance=c,a.spot=a.spot||{},a.spot.innerConeAngle=a.spot.innerConeAngle===void 0?0:a.spot.innerConeAngle,a.spot.outerConeAngle=a.spot.outerConeAngle===void 0?Math.PI/4:a.spot.outerConeAngle,o.angle=a.spot.outerConeAngle,o.penumbra=1-a.spot.innerConeAngle/a.spot.outerConeAngle,o.target.position.set(0,0,-1),o.add(o.target);break;default:throw Error(`THREE.GLTFLoader: Unexpected light type: `+a.type)}return o.position.set(0,0,0),v4(o,a),a.intensity!==void 0&&(o.intensity=a.intensity),o.name=t.createUniqueName(a.name||`light_`+e),r=Promise.resolve(o),t.cache.add(n,r),r}getDependency(e,t){if(e===`light`)return this._loadLight(t)}createNodeAttachment(e){let t=this,n=this.parser,r=n.json.nodes[e],i=(r.extensions&&r.extensions[this.name]||{}).light;return i===void 0?null:this._loadLight(i).then(function(e){return n._getNodeRef(t.cache,i,e)})}},o2=class{constructor(){this.name=J.KHR_MATERIALS_UNLIT}getMaterialType(){return Cl}extendParams(e,t,n){let r=[];e.color=new G(1,1,1),e.opacity=1;let i=t.pbrMetallicRoughness;if(i){if(Array.isArray(i.baseColorFactor)){let t=i.baseColorFactor;e.color.setRGB(t[0],t[1],t[2],ii),e.opacity=t[3]}i.baseColorTexture!==void 0&&r.push(n.assignTexture(e,`map`,i.baseColorTexture,ri))}return Promise.all(r)}},s2=class{constructor(e){this.parser=e,this.name=J.KHR_MATERIALS_EMISSIVE_STRENGTH}extendMaterialParams(e,t){let n=i2(this.parser,e,this.name);return n===null||n.emissiveStrength!==void 0&&(t.emissiveIntensity=n.emissiveStrength),Promise.resolve()}},c2=class{constructor(e){this.parser=e,this.name=J.KHR_MATERIALS_CLEARCOAT}getMaterialType(e){return i2(this.parser,e,this.name)===null?null:rp}extendMaterialParams(e,t){let n=i2(this.parser,e,this.name);if(n===null)return Promise.resolve();let r=[];if(n.clearcoatFactor!==void 0&&(t.clearcoat=n.clearcoatFactor),n.clearcoatTexture!==void 0&&r.push(this.parser.assignTexture(t,`clearcoatMap`,n.clearcoatTexture)),n.clearcoatRoughnessFactor!==void 0&&(t.clearcoatRoughness=n.clearcoatRoughnessFactor),n.clearcoatRoughnessTexture!==void 0&&r.push(this.parser.assignTexture(t,`clearcoatRoughnessMap`,n.clearcoatRoughnessTexture)),n.clearcoatNormalTexture!==void 0&&(r.push(this.parser.assignTexture(t,`clearcoatNormalMap`,n.clearcoatNormalTexture)),n.clearcoatNormalTexture.scale!==void 0)){let e=n.clearcoatNormalTexture.scale;t.clearcoatNormalScale=new V(e,e)}return Promise.all(r)}},l2=class{constructor(e){this.parser=e,this.name=J.KHR_MATERIALS_DIFFUSE_ROUGHNESS}getMaterialType(e){return i2(this.parser,e,this.name)===null?null:rp}extendMaterialParams(e,t){let n=i2(this.parser,e,this.name);if(n===null)return Promise.resolve();let r=[];return t.diffuseRoughness=n.diffuseRoughnessFactor===void 0?0:n.diffuseRoughnessFactor,n.diffuseRoughnessTexture!==void 0&&r.push(this.parser.assignTexture(t,`diffuseRoughnessMap`,n.diffuseRoughnessTexture)),Promise.all(r)}},u2=class{constructor(e){this.parser=e,this.name=J.KHR_MATERIALS_DISPERSION}getMaterialType(e){return i2(this.parser,e,this.name)===null?null:rp}extendMaterialParams(e,t){let n=i2(this.parser,e,this.name);return n===null||(t.dispersion=n.dispersion===void 0?0:n.dispersion),Promise.resolve()}},d2=class{constructor(e){this.parser=e,this.name=J.KHR_MATERIALS_IRIDESCENCE}getMaterialType(e){return i2(this.parser,e,this.name)===null?null:rp}extendMaterialParams(e,t){let n=i2(this.parser,e,this.name);if(n===null)return Promise.resolve();let r=[];return n.iridescenceFactor!==void 0&&(t.iridescence=n.iridescenceFactor),n.iridescenceTexture!==void 0&&r.push(this.parser.assignTexture(t,`iridescenceMap`,n.iridescenceTexture)),n.iridescenceIor!==void 0&&(t.iridescenceIOR=n.iridescenceIor),n.iridescenceThicknessMinimum!==void 0&&(t.iridescenceThicknessMinimum=n.iridescenceThicknessMinimum),n.iridescenceThicknessMaximum!==void 0&&(t.iridescenceThicknessMaximum=n.iridescenceThicknessMaximum),n.iridescenceThicknessTexture!==void 0&&r.push(this.parser.assignTexture(t,`iridescenceThicknessMap`,n.iridescenceThicknessTexture)),Promise.all(r)}},f2=class{constructor(e){this.parser=e,this.name=J.KHR_MATERIALS_SHEEN}getMaterialType(e){return i2(this.parser,e,this.name)===null?null:rp}extendMaterialParams(e,t){let n=i2(this.parser,e,this.name);if(n===null)return Promise.resolve();let r=[];if(t.sheenColor=new G(0,0,0),t.sheenRoughness=0,t.sheen=1,n.sheenColorFactor!==void 0){let e=n.sheenColorFactor;t.sheenColor.setRGB(e[0],e[1],e[2],ii)}return n.sheenRoughnessFactor!==void 0&&(t.sheenRoughness=n.sheenRoughnessFactor),n.sheenColorTexture!==void 0&&r.push(this.parser.assignTexture(t,`sheenColorMap`,n.sheenColorTexture,ri)),n.sheenRoughnessTexture!==void 0&&r.push(this.parser.assignTexture(t,`sheenRoughnessMap`,n.sheenRoughnessTexture)),Promise.all(r)}},p2=class{constructor(e){this.parser=e,this.name=J.KHR_MATERIALS_TRANSMISSION}getMaterialType(e){return i2(this.parser,e,this.name)===null?null:rp}extendMaterialParams(e,t){let n=i2(this.parser,e,this.name);if(n===null)return Promise.resolve();let r=[];return n.transmissionFactor!==void 0&&(t.transmission=n.transmissionFactor),n.transmissionTexture!==void 0&&r.push(this.parser.assignTexture(t,`transmissionMap`,n.transmissionTexture)),Promise.all(r)}},m2=class{constructor(e){this.parser=e,this.name=J.KHR_MATERIALS_VOLUME}getMaterialType(e){return i2(this.parser,e,this.name)===null?null:rp}extendMaterialParams(e,t){let n=i2(this.parser,e,this.name);if(n===null)return Promise.resolve();let r=[];t.thickness=n.thicknessFactor===void 0?0:n.thicknessFactor,n.thicknessTexture!==void 0&&r.push(this.parser.assignTexture(t,`thicknessMap`,n.thicknessTexture)),t.attenuationDistance=n.attenuationDistance||1/0;let i=n.attenuationColor||[1,1,1];return t.attenuationColor=new G().setRGB(i[0],i[1],i[2],ii),Promise.all(r)}},h2=class{constructor(e){this.parser=e,this.name=J.KHR_MATERIALS_IOR}getMaterialType(e){return i2(this.parser,e,this.name)===null?null:rp}extendMaterialParams(e,t){let n=i2(this.parser,e,this.name);return n===null||(t.ior=n.ior===void 0?1.5:n.ior,t.ior===0&&(t.ior=1e3)),Promise.resolve()}},g2=class{constructor(e){this.parser=e,this.name=J.KHR_MATERIALS_SPECULAR}getMaterialType(e){return i2(this.parser,e,this.name)===null?null:rp}extendMaterialParams(e,t){let n=i2(this.parser,e,this.name);if(n===null)return Promise.resolve();let r=[];t.specularIntensity=n.specularFactor===void 0?1:n.specularFactor,n.specularTexture!==void 0&&r.push(this.parser.assignTexture(t,`specularIntensityMap`,n.specularTexture));let i=n.specularColorFactor||[1,1,1];return t.specularColor=new G().setRGB(i[0],i[1],i[2],ii),n.specularColorTexture!==void 0&&r.push(this.parser.assignTexture(t,`specularColorMap`,n.specularColorTexture,ri)),Promise.all(r)}},_2=class{constructor(e){this.parser=e,this.name=J.EXT_MATERIALS_BUMP}getMaterialType(e){return i2(this.parser,e,this.name)===null?null:rp}extendMaterialParams(e,t){let n=i2(this.parser,e,this.name);if(n===null)return Promise.resolve();let r=[];return t.bumpScale=n.bumpFactor===void 0?1:n.bumpFactor,n.bumpTexture!==void 0&&r.push(this.parser.assignTexture(t,`bumpMap`,n.bumpTexture)),Promise.all(r)}},v2=class{constructor(e){this.parser=e,this.name=J.KHR_MATERIALS_ANISOTROPY}getMaterialType(e){return i2(this.parser,e,this.name)===null?null:rp}extendMaterialParams(e,t){let n=i2(this.parser,e,this.name);if(n===null)return Promise.resolve();let r=[];return n.anisotropyStrength!==void 0&&(t.anisotropy=n.anisotropyStrength),n.anisotropyRotation!==void 0&&(t.anisotropyRotation=n.anisotropyRotation),n.anisotropyTexture!==void 0&&r.push(this.parser.assignTexture(t,`anisotropyMap`,n.anisotropyTexture)),Promise.all(r)}},y2=class{constructor(e){this.parser=e,this.name=J.KHR_TEXTURE_BASISU}loadTexture(e){let t=this.parser,n=t.json,r=n.textures[e];if(!r.extensions||!r.extensions[this.name])return null;let i=r.extensions[this.name],a=t.options.ktx2Loader;if(!a){if(n.extensionsRequired&&n.extensionsRequired.indexOf(this.name)>=0)throw Error(`THREE.GLTFLoader: setKTX2Loader must be called before loading KTX2 textures`);return null}return t.loadTextureImage(e,i.source,a)}},b2=class{constructor(e){this.parser=e,this.name=J.EXT_TEXTURE_WEBP}loadTexture(e){let t=this.name,n=this.parser,r=n.json,i=r.textures[e];if(!i.extensions||!i.extensions[t])return null;let a=i.extensions[t],o=r.images[a.source],s=n.textureLoader;if(o.uri){let e=n.options.manager.getHandler(o.uri);e!==null&&(s=e)}return n.loadTextureImage(e,a.source,s)}},x2=class{constructor(e){this.parser=e,this.name=J.EXT_TEXTURE_AVIF}loadTexture(e){let t=this.name,n=this.parser,r=n.json,i=r.textures[e];if(!i.extensions||!i.extensions[t])return null;let a=i.extensions[t],o=r.images[a.source],s=n.textureLoader;if(o.uri){let e=n.options.manager.getHandler(o.uri);e!==null&&(s=e)}return n.loadTextureImage(e,a.source,s)}},S2=class{constructor(e,t){this.name=t,this.parser=e}loadBufferView(e){let t=this.parser.json,n=t.bufferViews[e];if(n.extensions&&n.extensions[this.name]){let e=n.extensions[this.name],r=this.parser.getDependency(`buffer`,e.buffer),i=this.parser.options.meshoptDecoder;if(!i||!i.supported){if(t.extensionsRequired&&t.extensionsRequired.indexOf(this.name)>=0)throw Error(`THREE.GLTFLoader: setMeshoptDecoder must be called before loading compressed files`);return null}return r.then(function(t){let n=e.byteOffset||0,r=e.byteLength||0,a=e.count,o=e.byteStride,s=new Uint8Array(t,n,r);return i.decodeGltfBufferAsync?i.decodeGltfBufferAsync(a,o,s,e.mode,e.filter).then(function(e){return e.buffer}):i.ready.then(function(){let t=new ArrayBuffer(a*o);return i.decodeGltfBuffer(new Uint8Array(t),a,o,s,e.mode,e.filter),t})})}return null}},C2=class{constructor(e){this.name=J.EXT_MESH_GPU_INSTANCING,this.parser=e}createNodeMesh(e){let t=this.parser.json,n=t.nodes[e];if(!n.extensions||!n.extensions[this.name]||n.mesh===void 0)return null;let r=t.meshes[n.mesh];for(let e of r.primitives)if(e.mode!==s4.TRIANGLES&&e.mode!==s4.TRIANGLE_STRIP&&e.mode!==s4.TRIANGLE_FAN&&e.mode!==void 0)return null;let i=n.extensions[this.name].attributes,a=[],o={};for(let e in i)a.push(this.parser.getDependency(`accessor`,i[e]).then(t=>(o[e]=t,o[e])));return a.length<1?null:(a.push(this.parser.createNodeMesh(e)),Promise.all(a).then(e=>{let t=e.pop(),n=t.isGroup?t.children:[t],r=e[0].count,i=[];for(let e of n){let t=new W,n=new H,a=new ra,s=new H(1,1,1),c=new fd(e.geometry,e.material,r);for(let e=0;e<r;e++)o.TRANSLATION&&n.fromBufferAttribute(o.TRANSLATION,e),o.ROTATION&&a.fromBufferAttribute(o.ROTATION,e),o.SCALE&&s.fromBufferAttribute(o.SCALE,e),c.setMatrixAt(e,t.compose(n,a,s));let l=null;for(let e in o)if(e===`_COLOR_0`){let t=o[e];c.instanceColor=new id(t.array,t.itemSize,t.normalized)}else if(e!==`TRANSLATION`&&e!==`ROTATION`&&e!==`SCALE`){if(l===null){let e=c.geometry;l=new sl,l.name=e.name;for(let t in e.attributes)l.setAttribute(t,e.attributes[t]);for(let t in e.morphAttributes)l.morphAttributes[t]=e.morphAttributes[t];e.index!==null&&l.setIndex(e.index),l.morphTargetsRelative=e.morphTargetsRelative;for(let t of e.groups)l.addGroup(t.start,t.count,t.materialIndex);e.boundingBox!==null&&(l.boundingBox=e.boundingBox.clone()),e.boundingSphere!==null&&(l.boundingSphere=e.boundingSphere.clone()),l.drawRange.start=e.drawRange.start,l.drawRange.count=e.drawRange.count,l.userData=Object.assign({},e.userData),c.geometry=l}let t=o[e];l.setAttribute(e,new id(t.array,t.itemSize,t.normalized))}es.prototype.copy.call(c,e),this.parser.assignFinalMaterial(c),i.push(c)}return t.isGroup?(t.clear(),t.add(...i),t):i[0]}))}},w2=`glTF`,T2=12,E2={JSON:0x4e4f534a,BIN:5130562},e4=class{constructor(e){this.name=J.KHR_BINARY_GLTF,this.content=null,this.body=null;let t=new DataView(e,0,T2),n=new TextDecoder;if(this.header={magic:n.decode(new Uint8Array(e.slice(0,4))),version:t.getUint32(4,!0),length:t.getUint32(8,!0)},this.header.magic!==w2)throw Error(`THREE.GLTFLoader: Unsupported glTF-Binary header.`);if(this.header.version<2)throw Error(`THREE.GLTFLoader: Legacy binary file detected.`);let r=this.header.length-T2,i=new DataView(e,T2),a=0;for(;a<r;){let t=i.getUint32(a,!0);a+=4;let r=i.getUint32(a,!0);if(a+=4,r===E2.JSON){let r=new Uint8Array(e,T2+a,t);this.content=n.decode(r)}else if(r===E2.BIN){let n=T2+a;this.body=e.slice(n,n+t)}a+=t}if(this.content===null)throw Error(`THREE.GLTFLoader: JSON content not found.`)}},t4=class{constructor(e,t){if(!t)throw Error(`THREE.GLTFLoader: No DRACOLoader instance provided.`);this.name=J.KHR_DRACO_MESH_COMPRESSION,this.json=e,this.dracoLoader=t,this.dracoLoader.preload()}decodePrimitive(e,t){let n=this.json,r=this.dracoLoader,i=e.extensions[this.name].bufferView,a=e.extensions[this.name].attributes,o={},s={},c={};for(let e in a){let t=f4[e]||e.toLowerCase();o[t]=a[e]}for(let t in e.attributes){let r=f4[t]||t.toLowerCase();if(a[t]!==void 0){let i=n.accessors[e.attributes[t]];c[r]=c4[i.componentType].name,s[r]=i.normalized===!0}}return t.getDependency(`bufferView`,i).then(function(e){return new Promise(function(t,n){r.decodeDracoFile(e,function(e){for(let t in e.attributes){let n=e.attributes[t],r=s[t];r!==void 0&&(n.normalized=r)}t(e)},o,c,ii,n)})})}},n4=class{constructor(){this.name=J.KHR_TEXTURE_TRANSFORM}extendTexture(e,t){if((t.texCoord===void 0||t.texCoord===e.channel)&&t.offset===void 0&&t.rotation===void 0&&t.scale===void 0)return e;if(e=e.clone(),t.texCoord!==void 0&&(e.channel=t.texCoord),t.offset!==void 0&&e.offset.fromArray(t.offset),t.rotation!==void 0&&(e.rotation=t.rotation),t.scale!==void 0&&e.repeat.fromArray(t.scale),t.rotation!==void 0){let t=Math.cos(e.rotation),n=Math.sin(e.rotation);e.matrix.set(e.repeat.x*t,e.repeat.y*n,e.offset.x,-e.repeat.x*n,e.repeat.y*t,e.offset.y,0,0,1),e.matrixAutoUpdate=!1}return e.needsUpdate=!0,e}},r4=class{constructor(){this.name=J.KHR_MESH_QUANTIZATION}},i4=class extends dp{constructor(e,t,n,r){super(e,t,n,r)}copySampleValue_(e){let t=this.resultBuffer,n=this.sampleValues,r=this.valueSize,i=e*r*3+r;for(let e=0;e!==r;e++)t[e]=n[i+e];return t}interpolate_(e,t,n,r){let i=this.resultBuffer,a=this.sampleValues,o=this.valueSize,s=o*2,c=o*3,l=r-t,u=(n-t)/l,d=u*u,f=d*u,p=e*c,m=p-c,h=-2*f+3*d,g=f-d,_=1-h,v=g-d+u;for(let e=0;e!==o;e++){let t=a[m+e+o],n=a[m+e+s]*l,r=a[p+e+o],c=a[p+e]*l;i[e]=_*t+v*n+h*r+g*c}return i}},a4=new ra,o4=class extends i4{interpolate_(e,t,n,r){let i=super.interpolate_(e,t,n,r);return a4.fromArray(i).normalize().toArray(i),i}},s4={FLOAT:5126,FLOAT_MAT3:35675,FLOAT_MAT4:35676,FLOAT_VEC2:35664,FLOAT_VEC3:35665,FLOAT_VEC4:35666,LINEAR:9729,REPEAT:10497,SAMPLER_2D:35678,POINTS:0,LINES:1,LINE_LOOP:2,LINE_STRIP:3,TRIANGLES:4,TRIANGLE_STRIP:5,TRIANGLE_FAN:6,UNSIGNED_BYTE:5121,UNSIGNED_SHORT:5123},c4={5120:Int8Array,5121:Uint8Array,5122:Int16Array,5123:Uint16Array,5125:Uint32Array,5126:Float32Array},l4={9728:lt,9729:ft,9984:ut,9985:pt,9986:dt,9987:mt},u4={33071:st,33648:ct,10497:ot},d4={SCALAR:1,VEC2:2,VEC3:3,VEC4:4,MAT2:4,MAT3:9,MAT4:16},f4={POSITION:`position`,NORMAL:`normal`,TANGENT:`tangent`,TEXCOORD_0:`uv`,TEXCOORD_1:`uv1`,TEXCOORD_2:`uv2`,TEXCOORD_3:`uv3`,COLOR_0:`color`,WEIGHTS_0:`skinWeight`,JOINTS_0:`skinIndex`},p4={scale:`scale`,translation:`position`,rotation:`quaternion`,weights:`morphTargetInfluences`},m4={CUBICSPLINE:void 0,LINEAR:Sr,STEP:xr},h4={OPAQUE:`OPAQUE`,MASK:`MASK`,BLEND:`BLEND`};function g4(e){return e.DefaultMaterial===void 0&&(e.DefaultMaterial=new np({color:0xffffff,emissive:0,metalness:1,roughness:1,transparent:!1,depthTest:!0,side:0})),e.DefaultMaterial}function _4(e,t,n){for(let r in n.extensions)e[r]===void 0&&(t.userData.gltfExtensions=t.userData.gltfExtensions||{},t.userData.gltfExtensions[r]=n.extensions[r])}function v4(e,t){t.extras!==void 0&&(typeof t.extras==`object`?Object.assign(e.userData,t.extras):console.warn(`THREE.GLTFLoader: Ignoring primitive type .extras, `+t.extras))}function y4(e,t){if(e.updateMorphTargets(),t.weights!==void 0)for(let n=0,r=t.weights.length;n<r;n++)e.morphTargetInfluences[n]=t.weights[n];if(t.extras&&Array.isArray(t.extras.targetNames)){let n=t.extras.targetNames;if(e.morphTargetInfluences.length===n.length){e.morphTargetDictionary={};for(let t=0,r=n.length;t<r;t++)e.morphTargetDictionary[n[t]]=t}else console.warn(`THREE.GLTFLoader: Invalid extras.targetNames length. Ignoring names.`)}}function b4(e){let t,n=e.extensions&&e.extensions[J.KHR_DRACO_MESH_COMPRESSION];if(t=n?`draco:`+n.bufferView+`:`+n.indices+`:`+x4(n.attributes):e.indices+`:`+x4(e.attributes)+`:`+e.mode,e.targets!==void 0)for(let n=0,r=e.targets.length;n<r;n++)t+=`:`+x4(e.targets[n]);return t}function x4(e){let t=``,n=Object.keys(e).sort();for(let r=0,i=n.length;r<i;r++)t+=n[r]+`:`+e[n[r]]+`;`;return t}function S4(e){switch(e){case Int8Array:return 1/127;case Uint8Array:return 1/255;case Int16Array:return 1/32767;case Uint16Array:return 1/65535;default:throw Error(`THREE.GLTFLoader: Unsupported normalized accessor component type.`)}}var C4=new W,w4=class{constructor(e={},t={}){this.json=e,this.extensions={},this.plugins={},this.options=t,this.cache=new r2,this.associations=new Map,this.primitiveCache={},this.nodeCache={},this.meshCache={refs:{},uses:{}},this.cameraCache={refs:{},uses:{}},this.lightCache={refs:{},uses:{}},this.sourceCache={},this.textureCache={},this.nodeNamesUsed=new Map;let n=!1,r=-1,i=!1,a=-1;if(typeof navigator<`u`&&navigator.userAgent!==void 0){let e=navigator.userAgent;n=/^((?!chrome|android).)*safari/i.test(e)===!0;let t=e.match(/Version\/(\d+)/);r=n&&t?parseInt(t[1],10):-1,i=e.indexOf(`Firefox`)>-1,a=i?e.match(/Firefox\/([0-9]+)\./)[1]:-1}this.textureLoader=typeof createImageBitmap>`u`||n&&r<17||i&&a<98?new pm(this.options.manager):new uh(this.options.manager),this.textureLoader.setPriority(this.options.priority),this.textureLoader.setCache(this.options.cache),this.textureLoader.setCrossOrigin(this.options.crossOrigin),this.textureLoader.setWithCredentials(this.options.withCredentials),this.textureLoader.setRequestHeader(this.options.requestHeader),this.fileLoader=new um(this.options.manager),this.fileLoader.setPriority(this.options.priority),this.fileLoader.setCache(this.options.cache),this.fileLoader.setResponseType(`arraybuffer`),(this.options.withCredentials||this.options.crossOrigin===`use-credentials`)&&this.fileLoader.setWithCredentials(!0)}setExtensions(e){this.extensions=e}setPlugins(e){this.plugins=e}parse(e,t){let n=this,r=this.json,i=this.extensions;this.cache.removeAll(),this.nodeCache={},this._invokeAll(function(e){return e._markDefs&&e._markDefs()}),Promise.all(this._invokeAll(function(e){return e.beforeRoot&&e.beforeRoot()})).then(function(){return Promise.all([n.getDependencies(`scene`),n.getDependencies(`animation`),n.getDependencies(`camera`)])}).then(function(t){let a={scene:t[0][r.scene||0],scenes:t[0],animations:t[1],cameras:t[2],asset:r.asset,parser:n,userData:{}};return _4(i,a,r),v4(a,r),Promise.all(n._invokeAll(function(e){return e.afterRoot&&e.afterRoot(a)})).then(function(){for(let e of a.scenes)e.updateMatrixWorld();e(a)})}).catch(t)}_markDefs(){let e=this.json.nodes||[],t=this.json.skins||[],n=this.json.meshes||[];for(let n=0,r=t.length;n<r;n++){let r=t[n].joints;for(let t=0,n=r.length;t<n;t++)e[r[t]].isBone=!0}for(let t=0,r=e.length;t<r;t++){let r=e[t];r.mesh!==void 0&&(this._addNodeRef(this.meshCache,r.mesh),r.skin!==void 0&&(n[r.mesh].isSkinnedMesh=!0)),r.camera!==void 0&&this._addNodeRef(this.cameraCache,r.camera)}}_addNodeRef(e,t){t!==void 0&&(e.refs[t]===void 0&&(e.refs[t]=e.uses[t]=0),e.refs[t]++)}_getNodeRef(e,t,n){if(e.refs[t]<=1)return n;let r=n.clone(),i=(e,t)=>{let n=this.associations.get(e);n!=null&&this.associations.set(t,n);for(let[n,r]of e.children.entries())i(r,t.children[n])};return i(n,r),r.name+=`_instance_`+e.uses[t]++,r}_invokeOne(e){let t=Object.values(this.plugins);t.push(this);for(let n=0;n<t.length;n++){let r=e(t[n]);if(r)return r}return null}_invokeAll(e){let t=Object.values(this.plugins);t.unshift(this);let n=[];for(let r=0;r<t.length;r++){let i=e(t[r]);i&&n.push(i)}return n}getDependency(e,t){let n=e+`:`+t,r=this.cache.get(n);if(!r){switch(e){case`scene`:r=this.loadScene(t);break;case`node`:r=this._invokeOne(function(e){return e.loadNode&&e.loadNode(t)});break;case`mesh`:r=this._invokeOne(function(e){return e.loadMesh&&e.loadMesh(t)});break;case`accessor`:r=this.loadAccessor(t);break;case`bufferView`:r=this._invokeOne(function(e){return e.loadBufferView&&e.loadBufferView(t)});break;case`buffer`:r=this.loadBuffer(t);break;case`material`:r=this._invokeOne(function(e){return e.loadMaterial&&e.loadMaterial(t)});break;case`texture`:r=this._invokeOne(function(e){return e.loadTexture&&e.loadTexture(t)});break;case`skin`:r=this.loadSkin(t);break;case`animation`:r=this._invokeOne(function(e){return e.loadAnimation&&e.loadAnimation(t)});break;case`camera`:r=this.loadCamera(t);break;default:if(!(r=this._invokeOne(function(n){return n!=this&&n.getDependency&&n.getDependency(e,t)})))throw Error(`Unknown type: `+e)}this.cache.add(n,r)}return r}getDependencies(e){let t=this.cache.get(e);if(!t){let n=this,r=this.json[e+(e===`mesh`?`es`:`s`)]||[];t=Promise.all(r.map(function(t,r){return n.getDependency(e,r)})),this.cache.add(e,t)}return t}loadBuffer(e){let t=this.json.buffers[e],n=this.fileLoader;if(t.type&&t.type!==`arraybuffer`)throw Error(`THREE.GLTFLoader: `+t.type+` buffer type is not supported.`);if(t.uri===void 0&&e===0)return Promise.resolve(this.extensions[J.KHR_BINARY_GLTF].body);let r=this.options;return new Promise(function(e,i){n.load(sh.resolveURL(t.uri,r.path),e,void 0,function(){i(Error(`THREE.GLTFLoader: Failed to load buffer "`+t.uri+`".`))})})}loadBufferView(e){let t=this.json.bufferViews[e];return this.getDependency(`buffer`,t.buffer).then(function(e){let n=t.byteLength||0,r=t.byteOffset||0;return e.slice(r,r+n)})}loadAccessor(e){let t=this,n=this.json,r=this.json.accessors[e];if(r.bufferView===void 0&&r.sparse===void 0){let e=d4[r.type],t=c4[r.componentType],n=r.normalized===!0,i=new t(r.count*e);return Promise.resolve(new _c(i,e,n))}let i=[];return r.bufferView===void 0?i.push(null):i.push(this.getDependency(`bufferView`,r.bufferView)),r.sparse!==void 0&&(i.push(this.getDependency(`bufferView`,r.sparse.indices.bufferView)),i.push(this.getDependency(`bufferView`,r.sparse.values.bufferView))),Promise.all(i).then(function(e){let i=e[0],a=d4[r.type],o=c4[r.componentType],s=o.BYTES_PER_ELEMENT,c=s*a,l=r.byteOffset||0,u=r.bufferView===void 0?void 0:n.bufferViews[r.bufferView].byteStride,d=r.normalized===!0,f,p;if(u&&u!==c){let e=Math.floor(l/u),n=`InterleavedBuffer:`+r.bufferView+`:`+r.componentType+`:`+e+`:`+r.count,c=t.cache.get(n);c||(f=new o(i,e*u,r.count*u/s),c=new cl(f,u/s),t.cache.add(n,c)),p=new dl(c,a,l%u/s,d)}else f=i===null?new o(r.count*a):new o(i,l,r.count*a),p=new _c(f,a,d);if(r.sparse!==void 0){let t=d4.SCALAR,n=c4[r.sparse.indices.componentType],s=r.sparse.indices.byteOffset||0,c=r.sparse.values.byteOffset||0,l=new n(e[1],s,r.sparse.count*t),u=new o(e[2],c,r.sparse.count*a);i!==null&&(p=new _c(p.array.slice(),p.itemSize,p.normalized)),p.normalized=!1;for(let e=0,t=l.length;e<t;e++){let t=l[e];if(p.setX(t,u[e*a]),a>=2&&p.setY(t,u[e*a+1]),a>=3&&p.setZ(t,u[e*a+2]),a>=4&&p.setW(t,u[e*a+3]),a>=5)throw Error(`THREE.GLTFLoader: Unsupported itemSize in sparse BufferAttribute.`)}p.normalized=d}return p})}loadTexture(e){let t=this.json,n=this.options,r=t.textures[e].source,i=t.images[r],a=this.textureLoader;if(i.uri){let e=n.manager.getHandler(i.uri);e!==null&&(a=e)}return this.loadTextureImage(e,r,a)}loadTextureImage(e,t,n){let r=this,i=this.json,a=i.textures[e],o=i.images[t],s=(o.uri||o.bufferView)+`:`+a.sampler;if(this.textureCache[s])return this.textureCache[s];let c=this.loadImageSource(t,n).then(function(t){t.flipY=!1,t.name=a.name||o.name||``,t.name===``&&typeof o.uri==`string`&&o.uri.startsWith(`data:image/`)===!1&&(t.name=o.uri);let n=(i.samplers||{})[a.sampler]||{};return t.magFilter=l4[n.magFilter]||1006,t.minFilter=l4[n.minFilter]||1008,t.wrapS=u4[n.wrapS]||1e3,t.wrapT=u4[n.wrapT]||1e3,t.generateMipmaps=!t.isCompressedTexture&&t.minFilter!==1003&&t.minFilter!==1006,r.associations.set(t,{textures:e}),t}).catch(function(){return null});return this.textureCache[s]=c,c}loadImageSource(e,t){let n=this,r=this.json,i=this.options;if(this.sourceCache[e]!==void 0)return this.sourceCache[e].then(e=>e.clone());let a=r.images[e],o=self.URL||self.webkitURL,s=a.uri||``,c=!1,l;if(t.isKTX2Loader===!0&&a.bufferView!==void 0)l=n.getDependency(`bufferView`,a.bufferView).then(function(e){return new Promise(function(n,r){t.parse(e,n,r)})});else{if(a.bufferView!==void 0)s=n.getDependency(`bufferView`,a.bufferView).then(function(e){c=!0;let t=new Blob([e],{type:a.mimeType});return s=o.createObjectURL(t)});else if(a.uri===void 0)throw Error(`THREE.GLTFLoader: Image `+e+` is missing URI and bufferView`);l=Promise.resolve(s).then(function(e){return new Promise(function(n,r){let a=n;t.isImageBitmapLoader===!0&&(a=function(e){let t=new ya(e);t.needsUpdate=!0,n(t)}),t.load(sh.resolveURL(e,i.path),a,void 0,r)})})}let u=l.then(function(e){var t;return c===!0&&o.revokeObjectURL(s),v4(e,a),e.userData.mimeType=a.mimeType||((t=a.uri).search(/\.jpe?g($|\?)/i)>0||t.search(/^data\:image\/jpeg/)===0?`image/jpeg`:t.search(/\.webp($|\?)/i)>0||t.search(/^data\:image\/webp/)===0?`image/webp`:t.search(/\.ktx2($|\?)/i)>0||t.search(/^data\:image\/ktx2/)===0?`image/ktx2`:`image/png`),e}).catch(function(e){throw console.error(`THREE.GLTFLoader: Couldn't load texture`,s),e});return this.sourceCache[e]=u,u}assignTexture(e,t,n,r){let i=this;return this.getDependency(`texture`,n.index).then(function(a){if(!a)return null;if(n.texCoord!==void 0&&n.texCoord>0&&(a=a.clone(),a.channel=n.texCoord),i.extensions[J.KHR_TEXTURE_TRANSFORM]){let e=n.extensions===void 0?void 0:n.extensions[J.KHR_TEXTURE_TRANSFORM];if(e){let t=i.associations.get(a);a=i.extensions[J.KHR_TEXTURE_TRANSFORM].extendTexture(a,e),i.associations.set(a,t)}}return r!==void 0&&(a.colorSpace=r),e[t]=a,a})}assignFinalMaterial(e){let t=e.geometry,n=e.material,r=t.attributes.tangent===void 0,i=t.attributes.color!==void 0,a=t.attributes.normal===void 0;if(e.isPoints){let e=`PointsMaterial:`+n.uuid,t=this.cache.get(e);t||(t=new sf,_l.prototype.copy.call(t,n),t.color.copy(n.color),t.map=n.map,t.sizeAttenuation=!1,this.cache.add(e,t)),n=t}else if(e.isLine){let e=`LineBasicMaterial:`+n.uuid,t=this.cache.get(e);t||(t=new yd,_l.prototype.copy.call(t,n),t.color.copy(n.color),t.map=n.map,this.cache.add(e,t)),n=t}if(r||i||a){let e=`ClonedMaterial:`+n.uuid+`:`;r&&(e+=`derivative-tangents:`),i&&(e+=`vertex-colors:`),a&&(e+=`flat-shading:`);let t=this.cache.get(e);t||(t=n.clone(),i&&(t.vertexColors=!0),a&&(t.flatShading=!0),r&&(t.normalScale&&(t.normalScale.y*=-1),t.clearcoatNormalScale&&(t.clearcoatNormalScale.y*=-1)),this.cache.add(e,t),this.associations.set(t,this.associations.get(n))),n=t}e.material=n}getMaterialType(){return np}loadMaterial(e){let t=this,n=this.json,r=this.extensions,i=n.materials[e],a,o={},s=i.extensions||{},c=[];if(s[J.KHR_MATERIALS_UNLIT]){let e=r[J.KHR_MATERIALS_UNLIT];a=e.getMaterialType(),c.push(e.extendParams(o,i,t))}else{let n=i.pbrMetallicRoughness||{};if(o.color=new G(1,1,1),o.opacity=1,Array.isArray(n.baseColorFactor)){let e=n.baseColorFactor;o.color.setRGB(e[0],e[1],e[2],ii),o.opacity=e[3]}n.baseColorTexture!==void 0&&c.push(t.assignTexture(o,`map`,n.baseColorTexture,ri)),o.metalness=n.metallicFactor===void 0?1:n.metallicFactor,o.roughness=n.roughnessFactor===void 0?1:n.roughnessFactor,n.metallicRoughnessTexture!==void 0&&(c.push(t.assignTexture(o,`metalnessMap`,n.metallicRoughnessTexture)),c.push(t.assignTexture(o,`roughnessMap`,n.metallicRoughnessTexture))),a=this._invokeOne(function(t){return t.getMaterialType&&t.getMaterialType(e)}),c.push(Promise.all(this._invokeAll(function(t){return t.extendMaterialParams&&t.extendMaterialParams(e,o)})))}i.doubleSided===!0&&(o.side=2);let l=i.alphaMode||h4.OPAQUE;if(l===h4.BLEND?(o.transparent=!0,o.depthWrite=!1):(o.transparent=!1,l===h4.MASK&&(o.alphaTest=i.alphaCutoff===void 0?.5:i.alphaCutoff)),i.normalTexture!==void 0&&a!==Cl&&(c.push(t.assignTexture(o,`normalMap`,i.normalTexture)),o.normalScale=new V(1,1),i.normalTexture.scale!==void 0)){let e=i.normalTexture.scale;o.normalScale.set(e,e)}if(i.occlusionTexture!==void 0&&a!==Cl&&(c.push(t.assignTexture(o,`aoMap`,i.occlusionTexture)),i.occlusionTexture.strength!==void 0&&(o.aoMapIntensity=i.occlusionTexture.strength)),i.emissiveFactor!==void 0&&a!==Cl){let e=i.emissiveFactor;o.emissive=new G().setRGB(e[0],e[1],e[2],ii)}return i.emissiveTexture!==void 0&&a!==Cl&&c.push(t.assignTexture(o,`emissiveMap`,i.emissiveTexture,ri)),Promise.all(c).then(function(){let n=new a(o);return i.name&&(n.name=i.name),v4(n,i),t.associations.set(n,{materials:e}),i.extensions&&_4(r,n,i),n})}createUniqueName(e){let t=wh.sanitizeNodeName(e||``);if(this.nodeNamesUsed.has(t)){let e=this.nodeNamesUsed.get(t)+1;return this.nodeNamesUsed.set(t,e),t+`_`+e}return this.nodeNamesUsed.set(t,0),t}loadGeometries(e){let t=this,n=this.extensions,r=this.primitiveCache;function i(e){return n[J.KHR_DRACO_MESH_COMPRESSION].decodePrimitive(e,t).then(function(n){return T4(n,e,t)})}let a=[];for(let n=0,o=e.length;n<o;n++){let o=e[n],s=b4(o),c=r[s];if(c)a.push(c.promise);else{let e;e=o.extensions&&o.extensions[J.KHR_DRACO_MESH_COMPRESSION]?i(o):T4(new sl,o,t),o.mode===s4.TRIANGLE_STRIP?e=e.then(e=>Ey(e,1)):o.mode===s4.TRIANGLE_FAN&&(e=e.then(e=>Ey(e,2))),r[s]={primitive:o,promise:e},a.push(e)}}return Promise.all(a)}loadMesh(e){let t=this,n=this.json,r=this.extensions,i=n.meshes[e],a=i.primitives,o=[];for(let e=0,t=a.length;e<t;e++){let t=a[e].material===void 0?g4(this.cache):this.getDependency(`material`,a[e].material);o.push(t)}return o.push(t.loadGeometries(a)),Promise.all(o).then(async function(n){let o=n.slice(0,n.length-1),s=n[n.length-1],c=[];for(let n=0,l=s.length;n<l;n++){let l=s[n],u=a[n],d,f=o[n];if(u.mode===s4.TRIANGLES||u.mode===s4.TRIANGLE_STRIP||u.mode===s4.TRIANGLE_FAN||u.mode===void 0){let e=i.isSkinnedMesh===!0,t=l.hasAttribute(`skinIndex`)&&l.hasAttribute(`skinWeight`);e&&t===!1&&console.warn(`THREE.GLTFLoader: Missing skinIndex or skinWeight attributes. Skinning disabled.`),d=e&&t?new Tu(l,f):new mu(l,f),d.isSkinnedMesh===!0&&d.normalizeSkinWeights()}else if(u.mode===s4.LINES)d=new af(l,f);else if(u.mode===s4.LINE_STRIP)d=new ef(l,f);else if(u.mode===s4.LINE_LOOP)d=new of(l,f);else if(u.mode===s4.POINTS)d=new ff(l,f);else throw Error(`THREE.GLTFLoader: Primitive mode unsupported: `+u.mode);Object.keys(d.geometry.morphAttributes).length>0&&y4(d,i),d.name=t.createUniqueName(i.name||`mesh_`+e),v4(d,i),u.extensions&&_4(r,d,u),t.assignFinalMaterial(d),c.push(d)}for(let n=0,r=c.length;n<r;n++)t.associations.set(c[n],{meshes:e,primitives:n});if(c.length===1)return i.extensions&&_4(r,c[0],i),c[0];let l=new ts;i.extensions&&_4(r,l,i),t.associations.set(l,{meshes:e});for(let e=0,t=c.length;e<t;e++)l.add(c[e]);return l})}loadCamera(e){let t,n=this.json.cameras[e],r=n[n.type];if(!r)console.warn(`THREE.GLTFLoader: Missing camera parameters.`);else return n.type===`perspective`?t=new Em(na.radToDeg(r.yfov),r.aspectRatio||1,r.znear||1,r.zfar||2e6):n.type===`orthographic`&&(t=new ih(-r.xmag,r.xmag,r.ymag,-r.ymag,r.znear,r.zfar)),n.name&&(t.name=this.createUniqueName(n.name)),v4(t,n),Promise.resolve(t)}loadSkin(e){let t=this.json.skins[e],n=[];for(let e=0,r=t.joints.length;e<r;e++)n.push(this._loadNodeShallow(t.joints[e]));return t.inverseBindMatrices===void 0?n.push(null):n.push(this.getDependency(`accessor`,t.inverseBindMatrices)),Promise.all(n).then(function(e){let n=e.pop(),r=[],i=[];for(let a=0,o=e.length;a<o;a++){let o=e[a];if(o){r.push(o);let e=new W;n!==null&&e.fromArray(n.array,a*16),i.push(e)}else console.warn(`THREE.GLTFLoader: Joint "%s" could not be found.`,t.joints[a])}return new rd(r,i)})}loadAnimation(e){let t=this.json,n=this,r=t.animations[e],i=r.name?r.name:`animation_`+e,a=[],o=[],s=[],c=[],l=[];for(let e=0,t=r.channels.length;e<t;e++){let t=r.channels[e],n=r.samplers[t.sampler],i=t.target,u=i.node,d=r.parameters===void 0?n.input:r.parameters[n.input],f=r.parameters===void 0?n.output:r.parameters[n.output];i.node!==void 0&&(a.push(this.getDependency(`node`,u)),o.push(this.getDependency(`accessor`,d)),s.push(this.getDependency(`accessor`,f)),c.push(n),l.push(i))}return Promise.all([Promise.all(a),Promise.all(o),Promise.all(s),Promise.all(c),Promise.all(l)]).then(function(e){let t=e[0],a=e[1],o=e[2],s=e[3],c=e[4],l=[];for(let e=0,r=t.length;e<r;e++){let r=t[e],i=a[e],u=o[e],d=s[e],f=c[e];if(r===void 0)continue;r.updateMatrix&&r.updateMatrix();let p=n._createAnimationTracks(r,i,u,d,f);if(p)for(let e=0;e<p.length;e++)l.push(p[e])}let u=new nm(i,void 0,l);return v4(u,r),u})}createNodeMesh(e){let t=this.json,n=this,r=t.nodes[e];return r.mesh===void 0?null:n.getDependency(`mesh`,r.mesh).then(function(e){let t=n._getNodeRef(n.meshCache,r.mesh,e);return r.weights!==void 0&&t.traverse(function(e){if(e.isMesh)for(let t=0,n=r.weights.length;t<n;t++)e.morphTargetInfluences[t]=r.weights[t]}),t})}loadNode(e){let t=this.json,n=this,r=t.nodes[e],i=n._loadNodeShallow(e),a=[],o=r.children||[];for(let e=0,t=o.length;e<t;e++)a.push(n.getDependency(`node`,o[e]));let s=r.skin===void 0?Promise.resolve(null):n.getDependency(`skin`,r.skin);return Promise.all([i,Promise.all(a),s]).then(function(e){let t=e[0],n=e[1],r=e[2];r!==null&&t.traverse(function(e){e.isSkinnedMesh&&e.bind(r,C4)});for(let e=0,r=n.length;e<r;e++)t.add(n[e]);if(t.userData.pivot!==void 0&&n.length>0){let e=t.userData.pivot,r=n[0];t.pivot=new H().fromArray(e),t.position.x-=e[0],t.position.y-=e[1],t.position.z-=e[2],r.position.set(0,0,0),delete t.userData.pivot}return t})}_loadNodeShallow(e){let t=this.json,n=this.extensions,r=this;if(this.nodeCache[e]!==void 0)return this.nodeCache[e];let i=t.nodes[e],a=i.name?r.createUniqueName(i.name):``,o=[],s=r._invokeOne(function(t){return t.createNodeMesh&&t.createNodeMesh(e)});return s&&o.push(s),i.camera!==void 0&&o.push(r.getDependency(`camera`,i.camera).then(function(e){return r._getNodeRef(r.cameraCache,i.camera,e)})),r._invokeAll(function(t){return t.createNodeAttachment&&t.createNodeAttachment(e)}).forEach(function(e){o.push(e)}),this.nodeCache[e]=Promise.all(o).then(function(t){let o;if((o=i.isBone===!0?new Eu:t.length>1?new ts:t.length===1?t[0]:new es)!==t[0])for(let e=0,n=t.length;e<n;e++)o.add(t[e]);if(i.name&&(o.userData.name=i.name,o.name=a),v4(o,i),i.extensions&&_4(n,o,i),i.matrix!==void 0){let e=new W;e.fromArray(i.matrix),o.applyMatrix4(e)}else i.translation!==void 0&&o.position.fromArray(i.translation),i.rotation!==void 0&&o.quaternion.fromArray(i.rotation),i.scale!==void 0&&o.scale.fromArray(i.scale);if(!r.associations.has(o))r.associations.set(o,{});else if(i.mesh!==void 0&&r.meshCache.refs[i.mesh]>1){let e=r.associations.get(o);r.associations.set(o,{...e})}return r.associations.get(o).nodes=e,o}),this.nodeCache[e]}loadScene(e){let t=this.extensions,n=this.json.scenes[e],r=this,i=new ts;n.name&&(i.name=r.createUniqueName(n.name)),v4(i,n),n.extensions&&_4(t,i,n);let a=n.nodes||[],o=[];for(let e=0,t=a.length;e<t;e++)o.push(r.getDependency(`node`,a[e]));return Promise.all(o).then(function(e){for(let t=0,n=e.length;t<n;t++){let n=e[t];n.parent===null?i.add(n):i.add(e2(n))}return r.associations=(e=>{let t=new Map;for(let[e,n]of r.associations)(e instanceof _l||e instanceof ya)&&t.set(e,n);return e.traverse(e=>{let n=r.associations.get(e);n!=null&&t.set(e,n)}),t})(i),i})}_createAnimationTracks(e,t,n,r,i){let a=[],o=e.name?e.name:e.uuid,s=[],c;function l(e){e.morphTargetInfluences&&s.push(e.name?e.name:e.uuid)}switch(p4[i.path]===p4.weights?(l(e),e.isGroup&&e.children.forEach(l)):s.push(o),p4[i.path]){case p4.weights:c=wp;break;case p4.rotation:c=Ep;break;case p4.translation:case p4.scale:c=tm;break;default:c=n.itemSize===1?wp:tm}let u=r.interpolation===void 0?Sr:m4[r.interpolation],d=this._getArrayFromAccessor(n);for(let e=0,n=s.length;e<n;e++){let n=new c(s[e]+`.`+p4[i.path],t.array,d,u);r.interpolation===`CUBICSPLINE`&&this._createCubicSplineTrackInterpolant(n),a.push(n)}return a}_getArrayFromAccessor(e){let t=e.array;if(e.normalized){let e=S4(t.constructor),n=new Float32Array(t.length);for(let r=0,i=t.length;r<i;r++)n[r]=t[r]*e;t=n}return t}_createCubicSplineTrackInterpolant(e){e.createInterpolant=function(e){return new(this instanceof Ep?o4:i4)(this.times,this.values,this.getValueSize()/3,e)},e.createInterpolant.isInterpolantFactoryMethodGLTFCubicSpline=!0}};function T4(e,t,n){let r=t.attributes,i=[];function a(t,r){return n.getDependency(`accessor`,t).then(function(t){e.setAttribute(r,t)})}for(let t in r){let n=f4[t]||t.toLowerCase();n in e.attributes||i.push(a(r[t],n))}if(t.indices!==void 0&&!e.index){let r=n.getDependency(`accessor`,t.indices).then(function(t){e.setIndex(t)});i.push(r)}return la.workingColorSpace!==`srgb-linear`&&`COLOR_0`in r&&console.warn(`THREE.GLTFLoader: Converting vertex colors from "srgb-linear" to "${la.workingColorSpace}" not supported.`),v4(e,t),function(e,t,n){let r=t.attributes,i=new Ts;if(r.POSITION!==void 0){let e=n.json.accessors[r.POSITION],t=e.min,a=e.max;if(t!==void 0&&a!==void 0){if(i.set(new H(t[0],t[1],t[2]),new H(a[0],a[1],a[2])),e.normalized){let t=S4(c4[e.componentType]);i.min.multiplyScalar(t),i.max.multiplyScalar(t)}}else{console.warn(`THREE.GLTFLoader: Missing min/max properties for accessor POSITION.`);return}}else return;let a=t.targets;if(a!==void 0){let e=new H,t=new H;for(let r=0,i=a.length;r<i;r++){let i=a[r];if(i.POSITION!==void 0){let r=n.json.accessors[i.POSITION],a=r.min,o=r.max;if(a!==void 0&&o!==void 0){if(t.setX(Math.max(Math.abs(a[0]),Math.abs(o[0]))),t.setY(Math.max(Math.abs(a[1]),Math.abs(o[1]))),t.setZ(Math.max(Math.abs(a[2]),Math.abs(o[2]))),r.normalized){let e=S4(c4[r.componentType]);t.multiplyScalar(e)}e.max(t)}else console.warn(`THREE.GLTFLoader: Missing min/max properties for accessor POSITION.`)}}i.expandByVector(e)}e.boundingBox=i;let o=new wc;i.getCenter(o.center),o.radius=i.min.distanceTo(i.max)/2,e.boundingSphere=o}(e,t,n),Promise.all(i).then(function(){return t.targets===void 0?e:function(e,t,n){let r=!1,i=!1,a=!1;for(let e=0,n=t.length;e<n;e++){let n=t[e];if(n.POSITION!==void 0&&(r=!0),n.NORMAL!==void 0&&(i=!0),n.COLOR_0!==void 0&&(a=!0),r&&i&&a)break}if(!r&&!i&&!a)return Promise.resolve(e);let o=[],s=[],c=[];for(let l=0,u=t.length;l<u;l++){let u=t[l];if(r){let t=u.POSITION===void 0?e.attributes.position:n.getDependency(`accessor`,u.POSITION);o.push(t)}if(i){let t=u.NORMAL===void 0?e.attributes.normal:n.getDependency(`accessor`,u.NORMAL);s.push(t)}if(a){let t=u.COLOR_0===void 0?e.attributes.color:n.getDependency(`accessor`,u.COLOR_0);c.push(t)}}return Promise.all([Promise.all(o),Promise.all(s),Promise.all(c)]).then(function(t){let n=t[0],o=t[1],s=t[2];return r&&(e.morphAttributes.position=n),i&&(e.morphAttributes.normal=o),a&&(e.morphAttributes.color=s),e.morphTargetsRelative=!0,e})}(e,t.targets,n)})}var E4=[`pip`,`bramble`,`olive`,`tofu`,`mochi`],e3=[`hearth`,`pantry`,`moon`,`quilt`,`attic`],t3=[`inn`,`props`,`study`,`pip`,`curl`,`bramble`,`olive`,`tofu`,`mochi`],n3=[`entry`,`hearth`,`pantry`,`moon`,`quilt`,`attic`],r3=[`blinkL`,`blinkR`,`smile`,`surprise`,`sleepy`,`inhale`],i3=[`Root`,`Body`,`Head`,`EarL`,`EarR`,`ArmL`,`ArmR`,`LegL`,`LegR`,`Tail`],a3=(e,...t)=>({nodes:[...i3,...t],morphs:r3,maxTriangles:8e3,maxBytes:614400,maxMaterials:6,height:e}),o3=[`SnowmanBase`,`SnowmanMiddle`,`SnowmanHead`,`SnowmanFace`,`SnowmanArms`,`SnowmanScarf`,`SnowmanHat`],s3={pip:a3(.55),bramble:a3(1.25,`CapTip`),olive:a3(.75,`Specs`),tofu:a3(.65,`EarTipL`,`EarTipR`),mochi:a3(.6,`Tail2`,`Tail3`),curl:{nodes:[],morphs:[],maxTriangles:8e3,maxBytes:614400,maxMaterials:6},inn:{nodes:[`Door`,`FireAnchor`,`Mobile`,`Smoke`,`DoorStep`,`StairBottom`,`StairTop`,...e3.flatMap(e=>[`Bed_${e}`,`Stand_${e}`,`Lamp_${e}`])],morphs:[],maxTriangles:4e4,maxBytes:2621440,maxStaticPrimitives:25,moving:[`Door`,`Mobile`]},props:{nodes:[`Tree1`,`Tree2`,`Tree3`,`LampPost`,`Fence`,`Mug`,`Pillow`,`Candle`,`Guestbook`,`KeepAcorn`,`KeepHoneyJar`,`KeepFeather`,`KeepCarrot`,`KeepBell`,...e3.map(e=>`Blanket_${e}`)],morphs:[],maxTriangles:12e3,maxBytes:2097152},study:{nodes:[`StudyClock`,`ClockHand`,`ClockAnchor`,...o3,`Snowball`,`Sled`,`SnowFort`],morphs:[],maxTriangles:9e3,maxBytes:409600}},c3={pip:`KeepAcorn`,bramble:`KeepHoneyJar`,olive:`KeepFeather`,tofu:`KeepCarrot`,mochi:`KeepBell`},l3=3.36;function u3(e){return n3.indexOf(e)}var d3=class extends Error{file;constructor(e,t){super(`3D model "${e}" could not be used: ${t}`),this.file=e,this.name=`AssetError`}};function f3(e){let t=e.parser.json;e.scene.traverse(n=>{let r=e.parser.associations.get(n);if(r?.nodes===void 0)return;let i=t.nodes?.[r.nodes]?.name;i&&(n.name=i)})}async function p3(e,t){let n=await fetch(e);if(!n.ok)throw Error(`the server answered ${n.status}`);let r=Number(n.headers.get(`content-length`))||0;if(!n.body||!r)return n.arrayBuffer();let i=n.body.getReader(),a=[],o=0;for(;;){let{done:e,value:n}=await i.read();if(e)break;a.push(n),o+=n.byteLength,t(Math.min(1,o/r))}let s=new Uint8Array(o),c=0;for(let e of a)s.set(e,c),c+=e.byteLength;return s.buffer}async function m3(e,t){let n=new Float32Array(t3.length),r=(e,r)=>{n[e]=r;let i=0;for(let e of n)i+=e;t(i/t3.length)},i=await Promise.all(t3.map(async(t,n)=>{let i=await e(t,e=>r(n,e*.95));return function(e,t){let n=new Set,r=new Set;t.traverse(e=>{if(n.add(e.name),e instanceof mu&&e.morphTargetDictionary)for(let t of Object.keys(e.morphTargetDictionary))r.add(t)});let i=s3[e],a=[...i.nodes.filter(e=>!n.has(e)).map(e=>`node ${e}`),...i.morphs.filter(e=>!r.has(e)).map(e=>`morph ${e}`)];if(a.length)throw new d3(`models/${e}.glb`,`missing ${a.join(`, `)}`)}(t,i),r(n,1),[t,i]}));return Object.fromEntries(i)}var h3=Math.PI*2,g3=Math.PI/180;function _3(e,t,n){return e<t?t:e>n?n:e}function v3(e){return e<0?0:e>1?1:e}function Y(e,t,n){return e+(t-e)*n}function X(e,t,n){let r=v3((n-e)/(t-e));return r*r*(3-2*r)}function y3(e,t,n,r){return t+(e-t)*Math.exp(-n*r)}function b3(e,t,n,r,i){return X(e,t,i)*(1-X(n,r,i))}function x3(e){let t=(e+Math.PI)%h3;return t<0&&(t+=h3),t-Math.PI}function S3(e,t){return Math.sin(e*.73+t*1.7)*.5+Math.sin(e*1.31+t*4.1)*.3+Math.sin(e*.37+t*7.9)*.2}var C3=class{s;constructor(e){this.s=e>>>0||1}next(){this.s=this.s+0x6d2b79f5>>>0;let e=this.s;return e=Math.imul(e^e>>>15,e|1),(((e^=e+Math.imul(e^e>>>7,e|61))^e>>>14)>>>0)/4294967296}range(e,t){return e+(t-e)*this.next()}},w3=class{size;x;target;v;hz;zeta;constructor(e,t=3,n=.8){this.size=e,this.x=new Float32Array(e),this.v=new Float32Array(e),this.target=new Float32Array(e),this.hz=new Float32Array(e).fill(t),this.zeta=new Float32Array(e).fill(n)}tune(e,t,n){this.hz[e]=t,this.zeta[e]=n}kick(e,t){this.v[e]=this.v[e]+t}snap(){this.x.set(this.target),this.v.fill(0)}step(e){let{x:t,v:n,target:r,hz:i,zeta:a,size:o}=this;for(let s=0;s<o;s++){let o=h3*i[s],c=1+2*e*a[s]*o,l=e*o*o,u=e*l,d=1/(c+u),f=t[s],p=n[s],m=r[s];t[s]=(c*f+e*p+u*m)*d,n[s]=(p+l*(m-f))*d}}},T3=.34,E3=class{hops;length;px;py;pz;start;lift;climb;along;constructor(e,t){let n=[e[0].x],r=[e[0].y],i=[e[0].z],a=[],o=[],s=[];for(let c=1;c<e.length;c++){let l=e[c-1],u=e[c],d=u.via??`floor`,f=Math.hypot(u.x-l.x,u.y-l.y,u.z-l.z);if(f<.02)continue;let p=d===`climb`?Math.max(.24,t*.7):t,m=d===`leap`?1:Math.max(1,Math.round(f/p));for(let e=1;e<=m;e++){let t=e/m;n.push(l.x+(u.x-l.x)*t),r.push(l.y+(u.y-l.y)*t),i.push(l.z+(u.z-l.z)*t);let c=Math.abs(u.y-l.y)/m;a.push(d===`leap`?1.7:d===`climb`?.8:1),o.push(d===`leap`?.2+c*.55:d===`climb`?.02:.05+f/m*.2+c*.5),s.push(+(d===`climb`))}}this.hops=a.length,this.px=Float32Array.from(n),this.py=Float32Array.from(r),this.pz=Float32Array.from(i),this.lift=Float32Array.from(o),this.climb=Uint8Array.from(s),this.start=new Float32Array(this.hops+1),this.along=new Float32Array(this.hops+1);let c=0;for(let e of a)c+=e;let l=0;for(let e=0;e<this.hops;e++)l+=a[e]/c,this.start[e+1]=l,this.along[e+1]=this.along[e]+Math.hypot(n[e+1]-n[e],r[e+1]-r[e],i[e+1]-i[e]);this.start[this.hops]=1,this.length=this.along[this.hops]}sample(e,t){let n=v3(e),r=0;for(;r<this.hops-1&&n>=this.start[r+1];)r++;let i=this.start[r],a=v3((n-i)/(this.start[r+1]-i)),o=v3((a-T3)/.6599999999999999),s=o+(o*o*(3-2*o)-o)*.45,c=this.px[r],l=this.py[r],u=this.pz[r],d=this.px[r+1]-c,f=this.py[r+1]-l,p=this.pz[r+1]-u;return t.x=c+d*s,t.y=l+f*s,t.z=u+p*s,t.lift=this.lift[r]*4*o*(1-o),t.yaw=Math.hypot(d,p)>.04?Math.atan2(d,p):NaN,t.air=o,t.ground=Math.min(1,a/T3),t.hop=r,t.climbing=this.climb[r]===1,t.distance=this.along[r]+(this.along[r+1]-this.along[r])*s,t}},e6=0,t6=1,n6=2,r6=3,i6=4,a6=5,o6=6,s6=7,c6=8,l6=9,u6=10,d6=11,f6=12,p6=13,m6=14,h6=15,g6=16,_6=17,v6=18,y6=19,b6=20,x6=21,S6=22,C6=23,w6=24,T6=25,E6={pip:{stride:.34,energy:.55,sleepPeriod:3.6,sink:.16,headTurnHz:2.8},bramble:{stride:.52,energy:.12,sleepPeriod:5.4,sink:.22,headTurnHz:1.7},olive:{stride:.4,energy:.3,sleepPeriod:4.6,sink:.14,headTurnHz:4.2},tofu:{stride:.5,energy:1,sleepPeriod:3.9,sink:.16,headTurnHz:3.4},mochi:{stride:.42,energy:.75,sleepPeriod:4,sink:.16,headTurnHz:3.2}},eb=.55,tb=class{id;rig;ball;stage;effect;position=new H(0,-50,0);anchorPoint=new H;headWorld=new H;springs=new w3(26,2.6,.85);traits;yaw=0;sleep=0;seated=0;inhale=0;smile=0;blink=0;walking=!1;present=!1;moved=!0;isBall=!1;rng;seed;bones;walk={x:0,y:0,z:0,lift:0,yaw:0,air:0,ground:0,hop:0,climbing:!1,distance:0};goal=new H;carry=new H;path=null;pathRoom=null;walkT=0;entering=null;enterT=0;phase=`away`;stageKey=``;surprise=0;sleepy=0;lidL=0;lidR=0;hopY=0;hopV=0;lastHop=-1;nextBlink=2;blinkClock=9;nextFlick=3;nextGlance=1;lookYaw=0;lookPitch=0;lookTilt=0;nextYawn=6;yawnClock=9;breathClock=0;copyClock=0;copyKey=-1;smiled=!1;startled=!1;wave=0;uncurl=1;pop=1;ballSpin=0;ballYaw=0;gagWeight=0;moustache=0;earHome=new H;floorY=0;constructor(e,t,n,r,i=null){this.id=e,this.rig=t,this.stage=n,this.effect=r,this.ball=i,this.traits=E6[e],this.seed=e.charCodeAt(0)+e.length*3.7,this.rng=new C3(this.seed*1e3);let a=[`Root`,`Body`,`Head`,`EarL`,`EarR`,`EarTipL`,`EarTipR`,`ArmL`,`ArmR`,`LegL`,`LegR`,`Tail`,`Tail2`,`Tail3`,`CapTip`];this.bones=Object.fromEntries(a.map(e=>[e,t.bone(e)]));let o=this.springs;o.tune(u6,this.traits.headTurnHz,.9),o.tune(l6,3.2,.75),o.tune(d6,3,.7),o.tune(a6,4.2,.42);for(let e of[f6,p6,m6,h6])o.tune(e,4.2,.42);o.tune(g6,3.2,.3);for(let e of[_6,v6,y6,b6])o.tune(e,3.6,.65);for(let e of[C6,w6,T6])o.tune(e,2.4,.45);this.hide()}hide(){this.present=!1,this.rig.visible=!1,this.ball&&(this.ball.mesh.visible=!1),this.phase=`away`,this.stageKey=``,this.path=null,this.entering=null,this.pathRoom=null}lowerTo(e){this.floorY=e}cheer(e=1){this.springs.kick(a6,1.6*e),this.springs.kick(p6,-5*e),this.springs.kick(l6,-1.5*e)}hop(e){this.hopY>.001||this.sleep>.5?this.springs.kick(a6,1.2):this.hopV=e}shakeHead(){this.springs.kick(u6,14)}get enterProgress(){return this.entering?this.enterT:0}get walkProgress(){return this.path?this.walkT:1}get knocking(){return this.phase===`knocking`}update(e,t,n,r,i,a=null){let o=t.screen===`morning`;if(e.phase===`away`&&!o){this.present&&this.hide();return}let{dt:s,time:c}=t,l=t.reduced?.25:1,u=this.springs.target;u.fill(0);let d=this.present;this.present=!0;let f=this.position.x,p=this.position.y,m=this.position.z,h=0,g=0,_=0,v=0,y=0,b=!1;if(this.walking=!1,a){if(this.goal.set(a.x,this.floorY,a.z),this.path=null,this.pathRoom=null,this.entering=null,h=a.yaw,(a.holding!==null||a.action===`place`)&&(h=Math.atan2(Math.sin(h),Math.cos(h)+.6)),a.moving){this.walking=!0;let e=a.uncurl<eb;_=e?0:a.lift,y=a.air,v=a.ground,this.walk.lift=_,this.walk.hop=a.hop,this.walk.distance=a.distance,this.walk.yaw=a.yaw,a.hop!==this.lastHop&&(this.lastHop=a.hop,this.springs.kick(a6,-1.2),e||this.effect(`land`,this))}}else if(o)this.stage.groupSpot(r,i,this.goal),this.goal.y=this.floorY,this.path=null,this.pathRoom=null,this.entering=null,h=_3(-this.goal.x*.06,-.3,.3);else if(e.phase===`knocking`||e.phase===`choosing`)this.phase!==e.phase&&e.phase===`choosing`&&(this.enterT=this.phase===`knocking`?-.28:0),this.entering??=this.stage.enterPath(this.traits.stride),this.enterT=e.phase===`choosing`?Math.min(1,this.enterT+s/1.25):0,this.entering.sample(this.enterT,this.walk),this.goal.set(this.walk.x,this.walk.y,this.walk.z),this.enterT>0&&this.enterT<1&&(this.walking=!0,_=this.walk.lift,y=this.walk.air,v=this.walk.ground),this.path=null,this.pathRoom=null;else if(e.room){if(this.pathRoom!==e.room){this.pathRoom=e.room;let t=e.phase===`walking`;this.path=t?this.stage.walkPath(e.room,this.traits.stride):null,this.walkT=0,this.lastHop=-1}if(this.entering=null,this.path){let t=e.phase===`walking`?e.walk:1,n=y3(this.walkT,t,16,s);this.walkT=Math.max(this.walkT,Math.min(n,this.walkT+s*.6)),t===1&&this.walkT>.9985&&(this.path=null)}if(this.path){let e=this.path.sample(this.walkT,this.walk);this.goal.set(e.x,e.y,e.z),this.walking=!0,_=e.lift*(t.reduced?.6:1),y=e.air,v=e.ground,b=e.climbing,h=b?Math.PI:Number.isNaN(e.yaw)?this.yaw:e.yaw,b||(h=Math.atan2(Math.sin(h),Math.cos(h)+.55)),e.hop!==this.lastHop&&(this.lastHop=e.hop,this.springs.kick(a6,-1.5),this.effect(`land`,this)),g=X(.5,1,e.hop===this.path.hops-1?y:0),h*=1-g}else this.goal.copy(this.stage.bed(e.room)),g=1}let x=a?`snow`:o?`morning`:`inn`,S=!d||x!==this.stageKey;S?this.carry.set(0,0,0):this.phase!==e.phase&&(this.carry.set(f-this.goal.x,p-this.goal.y,m-this.goal.z),this.carry.lengthSq()>2.5&&this.carry.set(0,0,0)),this.stageKey=x,this.phase=e.phase,this.carry.multiplyScalar(Math.exp(-9*s)),this.position.copy(this.goal).add(this.carry),this.moved=S||this.walking||this.position.distanceToSquared(this.anchorPoint)>1e-5||this.hopY>0,this.seated=g;let C=e.mirror,w=e.phase===`asleep`&&!o,T=o?0:v3(e.phase===`drowsy`?.55+e.sleepiness*.3:e.sleepiness*.55);this.sleep=y3(this.sleep,+!!w,w?1.7:4,s);let E=this.sleep,D=1-E,O=C.smile*(1-E*.75)+(o?.35*(1-C.smile):0),k=C.surprise*D,A=Math.max(C.eyesClosed*D,E),j=C.breath,ee=T*.42*D,M=T*.5*D+E*.55;this.breathClock+=s/this.traits.sleepPeriod;let te=.5-.5*Math.cos(h3*(this.breathClock%1)-Math.sin(h3*(this.breathClock%1))*.5);t.frozen&&!w&&(j=.18+.12*te),j=Y(j,te*.85,E),E>.8&&this.breathClock>=1&&this.effect(`snore`,this),this.breathClock>=1&&--this.breathClock;let ne=D*l;u[i6]=.018*S3(c*.8,this.seed)*ne,u[s6]=.05*S3(c*.6,this.seed+3)*ne,u[c6]=.025*S3(c*.9,this.seed+5)*ne,u[w6]=.22*S3(c*1.6,this.seed+8)*ne,u[T6]=.18*S3(c*1.3,this.seed+11)*ne;let re=a!==null&&!a.moving&&![`pat`,`scoop`,`place`].includes(a.action)&&a.action!==`throw`&&a.action!==`dive`;this.glance(t,n||o||t.screen===`setup`||re,D,a?this.yaw:0),u[u6]=this.lookYaw*.78,u[s6]=u[s6]+this.lookYaw*.22,u[l6]=this.lookPitch,u[d6]=this.lookTilt,this.nextFlick-=s,this.nextFlick<0&&(this.nextFlick=this.rng.range(2.2,6.5)/(.6+this.traits.energy),E<.5||this.rng.next()<.3)&&this.springs.kick(this.rng.next()<.5?m6:h6,9*l);let ie=this.seed%2<1?1:-1;u[d6]=u[d6]+O*.12*ie*D,u[p6]=u[p6]-O*.16+T*.35+E*.55,u[f6]=-k*.2+T*.15,u[a6]=(j-.4)*.028+k*.05,u[l6]=u[l6]-j*.055*D-k*.1;let ae=j*.16+O*.2+k*.9;u[v6]=ae,u[b6]=ae,O>.5&&!this.smiled&&D>.6&&this.cheer(.7*l),this.smiled=O>(this.smiled?.35:.5),k>.55&&!this.startled&&!t.frozen&&this.hop(1.5*l),this.startled=k>(this.startled?.35:.55);let oe=this.rig.metrics.height;if(u[x6]=g*1.32,u[_6]=g*.45,u[y6]=g*.45,u[t6]=-g*oe*.035-E*oe*this.traits.sink,u[r6]=-E*.2,u[n6]=E*oe*.1,T>.05&&D>.3){let e=(c*.21+this.seed)%1,t=X(0,.82,e)*(1-X(.86,.93,e))*l;u[l6]=u[l6]+T*(.1+.3*t)*D,u[d6]=u[d6]+T*.14*S3(c*.5,this.seed)*D,u[o6]=T*.05*D,u[a6]=u[a6]-.035*T,ee=Math.min(.72,ee+t*.3*T)}if(E>.001&&(u[d6]=u[d6]+E*.3*ie,u[l6]=u[l6]+E*(.08-te*.05),u[c6]=u[c6]+E*.05*ie,u[f6]=u[f6]+E*.1,this.id===`mochi`&&(u[w6]=u[w6]+E*.75,u[T6]=u[T6]+E*.8)),this.walking){let e=this.walk.hop%2?1:-1,t=Math.sin(Math.PI*y);b?(u[_6]=1.9+e*.6,u[y6]=1.9-e*.6,u[S6]=e*.35,u[w6]=e*.4,u[l6]=-.2,u[u6]=e*.25):(u[i6]=e*.1*t,u[o6]=.07,u[S6]=e*.55*t,u[v6]=.25+.5*t,u[b6]=.25+.5*t,u[_6]=e*.4*t,u[y6]=-e*.4*t,u[p6]=u[p6]+.3*t,u[u6]=u[u6]*.5,u[a6]=-.07*Math.sin(Math.PI*v)*(1-X(0,.05,y))+.05*t)}else if(a){let e=a.t,t=X(0,.12,e)*(1-X(.88,1,e)),n=2.05+.4*Math.sin(this.wave+=s*(5.4+this.traits.energy*2.5)*l);switch(a.action){case`look`:u[d6]=u[d6]+.2*ie*t,u[o6]=.07*t;break;case`wave`:u[b6]=.3+t*n,u[c6]=u[c6]+.06*t;break;case`cheer`:_+=oe*.24*Math.abs(Math.sin(c*6.2+this.seed))*t*l,u[v6]=.3+2.1*t,u[b6]=.3+t*n;break;case`sit`:u[x6]=1.32*t,u[_6]=.45*t,u[y6]=.45*t,u[t6]=-oe*.1*t,u[i6]=u[i6]+.05*Math.sin(c*1.5+this.seed)*t*l;break;case`pat`:{let e=Math.sin(c*7.5+this.seed)*t;u[_6]=1.25*t+.35*e,u[y6]=1.25*t-.35*e,u[o6]=.16*t,u[l6]=u[l6]+.08*t,u[a6]=u[a6]+.03*e;break}case`scoop`:{let t=b3(0,.18,.6,.85,e),n=Math.sin(c*11+this.seed)*t*l;u[o6]=.62*t,u[l6]=u[l6]+.1*t,u[a6]=u[a6]-.07*t,u[_6]=1.3+.35*n-.35*t,u[y6]=1.3-.35*n-.35*t,u[w6]=.3*n;break}case`place`:{let t=b3(.12,.42,.6,.85,e);_+=oe*.22*Math.sin(Math.PI*X(.3,.6,e))*l,u[_6]=1.35+.95*t,u[y6]=1.35+.95*t,u[o6]=-.08*t+.14*b3(.55,.65,.75,.9,e),u[l6]=u[l6]-.2*t;break}case`buried`:{let t=b3(0,.07,.13,.18,e),n=b3(.14,.18,.64,.7,e),r=Math.sin(c*15)*n*(.4+.6*X(-.2,.3,Math.sin(c*2.7))),i=b3(.68,.72,.76,.84,e);u[r6]=.55*t-1.5*n,u[t6]=oe*.2*n,u[n6]=oe*.42*n,u[v6]=2.2*t+n*(1.3+.4*r)+2*i,u[b6]=2.2*t+n*(1.3-.4*r)+2*i,u[S6]=.75*r,u[x6]=.15*n,u[w6]=.5*r,u[a6]=-.12*n,_+=oe*.5*Math.sin(Math.PI*X(.67,.78,e)),u[u6]=.7*Math.sin(c*24)*b3(.78,.81,.88,.93,e),u[d6]=u[d6]+.2*ie*X(.9,.96,e),A=Math.max(A,b3(.78,.8,.88,.92,e));break}case`throw`:{let t=X(0,.3,e)*(1-X(.38,.46,e)),n=b3(.38,.46,.6,.9,e);u[b6]=1.7*t+.4*n,u[y6]=-.7*t+2.1*n,u[s6]=-.35*t+.3*n,u[o6]=-.1*t+.22*n;break}case`flake`:{let n=Math.sin(Math.PI*X(.5,.66,e));_+=oe*.38*n*l,u[l6]=-.42*t*(1-X(.68,.76,e)),u[v6]=.5*t+1.5*n,u[b6]=.5*t+1.5*n;break}case`dive`:{let t=b3(.2,.3,.74,.82,e);_+=oe*.95*Math.sin(Math.PI*X(.13,.3,e))*l,u[a6]=-.18*b3(0,.08,.12,.15,e),u[r6]=1.3*t,u[t6]=oe*.06*t,u[S6]=.5*Math.sin(c*13)*t*l,u[w6]=.6*Math.sin(c*12)*t,u[u6]=.6*Math.sin(c*26)*b3(.82,.85,.92,.97,e)*l,A=Math.max(A,t);break}case`flop`:{let t=b3(.05,.12,.88,.95,e),n=Math.sin(c*2.6)*l;u[r6]=-1.36*t,u[t6]=oe*.13*t,u[v6]=t*(1.1+.75*n),u[b6]=t*(1.1+.75*n),u[l6]=.25*t,A=Math.max(A,t*X(-.2,.2,Math.sin(c*.9)))}}}else if(e.phase===`choosing`&&!o)u[b6]=1.9+.35*(.5+.5*Math.sin(c*5.2))*l,u[d6]=u[d6]+.12,O=Math.max(O,.45);else if(o){this.wave+=s*(5.4+this.traits.energy*2.5)*l;let e=X(-.2,.4,Math.sin(c*.7+this.seed*2.1));u[r%2?v6:b6]=.3+e*(2.05+.4*Math.sin(this.wave)),u[c6]=u[c6]+e*.05*(r%2?-1:1)}if(a?.holding!=null&&a.overhead&&a.action!==`buried`){let e=Math.sin(c*3.1+this.seed)*a.strain*l;u[_6]=0,u[y6]=0,u[v6]=2.55,u[b6]=2.55,u[c6]=u[c6]+.17*e,u[i6]=u[i6]-.07*e,u[a6]=u[a6]-.06*a.strain}else a?.holding!=null&&a.action!==`place`&&a.action!==`buried`&&(u[_6]=1.35,u[y6]=1.35,u[v6]=.12,u[b6]=.12,u[o6]=u[o6]-.1-.12*a.strain,u[c6]=u[c6]+.12*Math.sin(c*3.1+this.seed)*a.strain*l);if(this.nextYawn-=s*+(T>.3&&!w),this.nextYawn<0&&C.smile<.4&&C.eyesClosed<.4&&(this.nextYawn=this.rng.range(8,14),this.yawnClock=0),this.yawnClock+=s/2.3,this.yawnClock<1&&D>.5&&!this.walking){let e=b3(0,.3,.66,1,this.yawnClock);k=Math.max(k,e),A=Math.max(A,X(.3,.8,e)),O*=1-e,M*=1-e,u[l6]=u[l6]-.3*e,u[v6]=u[v6]+1.7*e,u[b6]=u[b6]+1.5*e,u[a6]=u[a6]+.05*e,n||(j=Math.max(j,e))}t.frozen&&D>.5&&!this.walking&&!o&&(u[u6]=.5*Math.sin(c*1.15+this.seed)*l,u[p6]=u[p6]-.15);let se=0;e.giggling&&!w&&(se=l,O=1,A=Math.max(A,X(-.3,.3,Math.sin(c*1.9+this.seed))),u[l6]=u[l6]-.1,u[_6]=1,u[y6]=1,u[v6]=.1,u[b6]=.1),e.giggling&&w&&(se=.35*l,O=Math.max(O,.6),M*=.4,j=v3(j*.6+.3*Math.abs(Math.sin(c*9))*l),u[a6]=u[a6]+.018*Math.sin(c*18)*l);let ce=0,N=0,le=0,ue=0;if(this.gagWeight=y3(this.gagWeight,e.gag&&!e.giggling?1:0,14,s),e.gag&&!e.giggling){let t=e.gag.t;if(M=ee=A=0,e.gag.index===0){let e=b3(.1,.2,.68,.72,t),n=X(.16,.36,t)*(1-X(.765,.8,t));ce=e>0?c*26:0,u[p6]=1.5*X(.04,.12,t)*(1-X(.8,.9,t)),u[g6]=0,le=oe*(.36*n+.05*Math.sin(c*7)*n*e),u[a6]=t<.14?-.22*X(0,.12,t):t>.8?-.3*(1-X(.84,.95,t)):.06,u[i6]=.17*Math.sin(c*3.1)*n*e,u[x6]=n*.1,u[S6]=.7*Math.sin(c*11)*n*e,u[v6]=1.35*n,u[b6]=1.35*n,O=+(t<.7),k=+(t>.7&&t<.83),A=t>.82?1-X(.92,.98,t):b3(.735,.742,.748,.756,t),u[l6]=t>.7&&t<.8?.25:-.1,t>.8&&this.lastHop!==-2&&(this.lastHop=-2,this.springs.kick(a6,-3),this.effect(`dizzy`,this)),t<.5&&(this.lastHop=-1)}else if(e.gag.index===1){ue=b3(.05,.2,.8,.84,t);let e=b3(.02,.14,.8,.84,t),n=b3(.6,.76,.79,.82,t),r=b3(.81,.83,.87,.95,t);u[f6]=-.5*r,u[p6]=.13*Math.sin(c*13)*b3(.3,.36,.5,.56,t)-.12*n+.5*r,u[g6]=-.4*r,u[o6]=-.17*e+.4*r,u[v6]=.95*e,u[b6]=.95*e,u[_6]=.3*e+r,u[y6]=.3*e+r,u[i6]=.13*Math.sin(t*h3*3)*e*(1-n),u[l6]=-.16*e-.35*n+.6*r,u[a6]=.07*e+.08*n-.2*r,j=e,M=.7*e*(1-n),ee=.4*e*(1-n),k=Math.max(n,r*.6),O=0,A=Math.max(r,n*.6),t>.82&&this.lastHop!==-3&&(this.lastHop=-3,this.springs.kick(f6,-26),this.effect(`puff`,this)),t<.5&&(this.lastHop=-1)}else{let e=X(.03,.13,t)*(1-X(.56,.66,t)),n=b3(.12,.17,.52,.57,t),r=c*15;N=Math.PI*e+(t>.56?Math.PI*2*X(.56,.68,t):0),u[c6]=.34*Math.sin(r)*n,u[d6]=-.3*Math.sin(r)*n,u[w6]=.9*Math.sin(r)*n,u[m6]=.5*Math.sin(r)*n,u[h6]=-.5*Math.sin(r)*n,u[v6]=(1.1+.5*Math.sin(r))*n,u[b6]=(1.1-.5*Math.sin(r))*n,u[u6]=1.15*b3(.28,.33,.42,.47,t),le=oe*.05*Math.abs(Math.sin(r))*n;let i=X(.74,.83,t)*(1-X(.93,.98,t));u[i6]=-1.42*i,u[e6]=-oe*.45*i,u[t6]=oe*.2*i,u[x6]=g*1.32*(1-X(.66,.72,t))+0,u[S6]=.5*Math.sin(c*22)*b3(.86,.87,.9,.92,t),O=+(t<.66),k=b3(.66,.69,.8,.84,t),A=Math.max(+(i>.95),0),t>.82&&this.lastHop!==-4&&(this.lastHop=-4,this.springs.kick(a6,-2),this.effect(`dizzy`,this)),t<.5&&(this.lastHop=-1)}}if(e.copy?.showing&&!w){let t=e.copy.sequence[e.copy.step],n=e.copy.step;if(this.copyKey!==n&&(this.copyClock=0),this.copyKey=n,this.copyClock+=s,t){M=ee=0;let e=this.copyPose(t,u,ie);O=t===`smile`?e:0,A=t===`blink`||t===`eyesClosed`?e:0,k=0,j=t===`breath`?e:.25}}else this.copyKey=-1;this.ball?this.updateBall(e.uncurl,u,t,O,j,g):this.rig.visible=!0;let de=this.pop<1?Y(.55,1,X(.25,.75,this.pop)):1,fe=this.springs;S&&fe.snap(),fe.step(s),S&&(this.yaw=h),this.yaw+=x3(h-this.yaw)*(1-Math.exp(-10*s)),this.hopV-=9*s,this.hopY+=this.hopV*s,this.hopY<=0&&(this.hopV<-.6&&fe.kick(a6,this.hopV*1.4),this.hopY=0,this.hopV=0),this.smile=y3(this.smile,v3(O),O>this.smile?18:9,s),this.surprise=y3(this.surprise,v3(k),k>this.surprise?20:9,s),this.sleepy=y3(this.sleepy,v3(M),6,s),this.inhale=y3(this.inhale,v3(j),13,s),this.updateLids(A,ee,n,w,s),this.moustache=y3(this.moustache,ue,16,s),this.applyFace(),this.applyBones(_+this.hopY+le,N,ce,se*Math.sin(c*46)*oe*.012,de,c),this.anchorPoint.copy(this.position)}glance(e,t,n,r){if(this.nextGlance-=e.dt,this.nextGlance<0){let n=this.traits.energy;this.nextGlance=this.rng.range(1.4,4.5)/(.7+n*.6);let i=t?this.rng.next()<.88:this.rng.next()<.4,a=e.reduced?.3:1;if(i){let t=e.camera.x-this.position.x,n=e.camera.z-this.position.z,i=e.camera.y-(this.position.y+this.rig.metrics.height*.75);this.lookYaw=_3(x3(Math.atan2(t,n)-r),-.55,.55)*.8,this.lookPitch=_3(-Math.atan2(i,Math.hypot(t,n)),-.25,.2)*.7}else this.lookYaw=this.rng.range(-.6,.6)*a,this.lookPitch=this.rng.range(-.16,.1)*a;let o=this.id===`olive`?.3:.1;this.lookTilt=this.rng.next()<.45?this.rng.range(-o,o)*a:0}n<.5&&(this.lookYaw=y3(this.lookYaw,0,3,e.dt),this.lookPitch=y3(this.lookPitch,0,3,e.dt),this.lookTilt=0)}copyPose(e,t,n){let r=this.copyClock;switch(t[y6]=.5,t[_6]=.5,e){case`smile`:{let e=b3(.05,.3,1.5,1.8,r%2);return t[d6]=.3*e*n,t[p6]=-.25*e,t[_6]=1.5*e,t[y6]=1.5*e,t[w6]=.7*Math.sin(r*11)*e,e}case`blink`:{let e=r%1.5,n=Math.max(b3(.15,.24,.36,.48,e),b3(.68,.77,.89,1.01,e));return t[l6]=.16*n,t[a6]=-.05*n,n}case`breath`:{let e=.5-.5*Math.cos(h3*r/3.2);return t[a6]=.13*e-.03,t[v6]=.2+1.15*e,t[b6]=.2+1.15*e,t[l6]=-.22*e,e}case`eyesClosed`:{let e=X(.05,.3,r);return t[l6]=-.12*e,t[i6]=.06*Math.sin(r*1.7)*e,t[_6]=1.1*e,t[y6]=1.1*e,e}}}updateBall(e,t,n,r,i,a){let o=this.ball,s=this.uncurl;this.uncurl=n.screen===`morning`?1:e;let c=this.isBall;this.isBall=this.uncurl<eb,c&&!this.isBall&&this.present&&s>0&&(this.pop=0,this.effect(`puff`,this)),this.pop<1&&(this.pop=Math.min(1,this.pop+n.dt/.42));let l=this.isBall||this.pop<.3;if(o.mesh.visible=l,this.rig.visible=!this.isBall&&this.pop>=.22,!this.isBall){let e=1-X(eb,1,this.uncurl);t[o6]=t[o6]+.35*e,t[l6]=t[l6]+.34*e,t[_6]=t[_6]+1.1*e,t[y6]=t[y6]+1.1*e,t[a6]=t[a6]-.13*e}if(!l)return;let u=o.radius,d=o.mesh,{time:f,dt:p}=n,m=X(0,eb,this.uncurl),h=0;this.walking?(this.ballSpin=this.walk.distance/u,h=this.ballSpin,this.ballYaw+=x3((Number.isNaN(this.walk.yaw)?this.ballYaw:this.walk.yaw)-this.ballYaw)*(1-Math.exp(-12*p))):(this.ballSpin=y3(x3(this.ballSpin),0,7,p),this.ballYaw=y3(x3(this.ballYaw),0,7,p),h=this.ballSpin);let g=(1-m)*.012*Math.sin(f*31)*(Math.sin(f*1.4)>.55),_=r*.07*Math.sin(f*12),v=this.phase===`knocking`?Math.max(0,Math.sin(f*9))*.08:0,y=this.pop<1&&!this.isBall?1-X(0,.3,this.pop)*.55:1,b=1+i*.035,x=this.springs.x[a6];d.rotation.set(h-.42*m-r*.12,this.ballYaw+_,g+_*.6,`YXZ`),d.scale.set(y*b*(1-x*.4),y*b*(1+x*.6),y*b*(1-x*.4));let S=this.walking?this.walk.lift:0;d.position.set(this.position.x,this.position.y+u*d.scale.y+S+this.hopY+m*r*.02*Math.abs(Math.sin(f*6))-a*.01,this.position.z+v)}updateLids(e,t,n,r,i){this.nextBlink-=i,this.nextBlink<0&&(this.nextBlink=this.rng.range(2.4,5.5)*(n?2.4:1),this.blinkClock=0),this.blinkClock+=i;let a=+(this.blinkClock<.13),o=r?1:Math.max(v3(e),a,t);this.lidL=y3(this.lidL,o,o>this.lidL?32:12,i),this.lidR=y3(this.lidR,o,o>this.lidR?32:11,i),this.blink=this.lidL}applyFace(){let e=this.rig;e.setMorph(`blinkL`,this.lidL),e.setMorph(`blinkR`,this.lidR);let t=this.surprise,n=this.smile*(1-t);e.setMorph(`surprise`,t),e.setMorph(`smile`,n),e.setMorph(`sleepy`,this.sleepy*(1-t)*(1-n*.85)),e.setMorph(`inhale`,this.inhale)}applyBones(e,t,n,r,i,a){let o=this.springs.x,s=this.bones,c=s.Root,l=_3(o[a6],-.4,.3);c.position.set(this.position.x+o[e6],this.position.y+o[t6]+e+r,this.position.z+o[n6]),c.rotation.set(o[r6],this.yaw+t,o[i6]),c.scale.set(i*(1-l*.5),i*(1+l),i*(1-l*.5)),s.Body.rotation.set(o[o6],o[s6],o[c6]),s.Head.rotation.set(o[l6],o[u6],o[d6]);let u=_3(this.hopV*.12,-.5,.5),d=o[p6]+o[m6]+u,f=o[p6]+o[h6]+u;s.EarL.rotation.set(o[f6],n,-d),s.EarR.rotation.set(o[f6],-n,f);let p=_3(o[g6]+o[f6]*.12,-.28,.28);s.EarTipL?.rotation.set(p,0,_3(-d*.35,-.2,.2)),s.EarTipR?.rotation.set(p,0,_3(f*.35,-.2,.2)),s.EarTipL&&s.EarTipR&&this.wearMoustache(s.EarL,s.EarR,s.EarTipL,s.EarTipR,d,f),s.ArmL.rotation.set(-o[_6],0,o[v6]),s.ArmR.rotation.set(-o[y6],0,-o[b6]),s.LegL.rotation.set(-(o[x6]+o[S6]),0,0),s.LegR.rotation.set(-(o[x6]-o[S6]),0,0);let m=this.smile*.32*Math.sin(a*11)*(1-this.sleep);s.Tail.rotation.set(o[C6],_3(o[w6]+m,s.Tail2?0:-.6,.6),0),s.Tail2?.rotation.set(0,_3(o[T6]+o[w6]*.6+m*.8,-.05,.32),0),s.Tail3?.rotation.set(0,_3(o[T6]+o[w6]*.8+m,-.05,.32),0),s.CapTip?.rotation.set(-o[l6]*.8+u,0,_3(-o[d6]*1.2+.1*Math.sin(a*1.3)*(1-this.sleep),-.14,.5)),c.updateWorldMatrix(!1,!0),s.Head.getWorldPosition(this.headWorld)}wearMoustache(e,t,n,r,i,a){this.earHome.lengthSq()===0&&this.earHome.copy(e.position);let o=this.moustache<.002?0:this.moustache,s=this.earHome,c=Y(s.x,.014,o),l=Y(s.y,.056,o*o),u=Y(s.z,.146,Math.sqrt(o))+.05*Math.sin(Math.PI*o);e.position.set(c,l,u),t.position.set(-c,l,u),e.rotation.z=-i-1.75*o,t.rotation.z=a+1.75*o,e.scale.setScalar(1-.12*o),t.scale.setScalar(1-.12*o),n.rotation.z=Y(n.rotation.z,.3,o),r.rotation.z=Y(r.rotation.z,-.3,o)}},nb=new H,rb=new H;function ib(e,t,n,r=()=>!0){e.updateWorldMatrix(!0,!0);let i=[];return e.traverse(e=>{e instanceof mu&&r(e)&&i.push({mesh:e,matrix:new W().multiplyMatrices(t,e.matrixWorld),bone:n(e)})}),i}function ab(e,t){let n=0,r=0;for(let{mesh:t}of e){let e=t.geometry;n+=e.attributes.position.count,r+=e.index?e.index.count:e.attributes.position.count}let i=new Float32Array(n*3),a=new Float32Array(n*3),o=new Uint16Array(n*4),s=new Uint16Array(n*4),c=t.skinned?new Uint8Array(n*4):null,l=t.skinned?new Uint8Array(n*4):null,u=n>65535?new Uint32Array(r):new Uint16Array(r),d={},f={};if(t.morphs)for(let e of r3)d[e]=new Float32Array(n*3),f[e]=new Float32Array(n*3);let p=new U,m=new U,h=new G,g=0,_=0;for(let{mesh:n,matrix:r,bone:v}of e){let e=n.geometry,y=e.attributes.position;e.attributes.normal||e.computeVertexNormals();let b=e.attributes.normal,x=e.attributes.color,S=n.material;p.getNormalMatrix(r),m.setFromMatrix4(r);let C=S.emissiveIntensity/8,w=y.count;for(let e=0;e<w;e++){let t=(g+e)*3,n=(g+e)*4;nb.fromBufferAttribute(y,e).applyMatrix4(r).toArray(i,t),rb.fromBufferAttribute(b,e).applyMatrix3(p).normalize().toArray(a,t),h.copy(S.color),x&&h.setRGB(h.r*x.getX(e),h.g*x.getY(e),h.b*x.getZ(e)),o[n]=Math.min(1,h.r)*65535,o[n+1]=Math.min(1,h.g)*65535,o[n+2]=Math.min(1,h.b)*65535,o[n+3]=65535,s[n]=Math.min(1,S.emissive.r*C)*65535,s[n+1]=Math.min(1,S.emissive.g*C)*65535,s[n+2]=Math.min(1,S.emissive.b*C)*65535,s[n+3]=S.roughness*65535,c&&l&&(c[n]=v,l[n]=255)}if(t.morphs&&n.morphTargetDictionary)for(let t of r3){let r=n.morphTargetDictionary[t];if(r===void 0)continue;let i=e.morphAttributes.position?.[r],a=e.morphAttributes.normal?.[r],o=d[t],s=f[t];for(let t=0;t<w;t++){let n=(g+t)*3;i&&(nb.fromBufferAttribute(i,t),e.morphTargetsRelative||nb.sub(rb.fromBufferAttribute(y,t)),nb.applyMatrix3(m).toArray(o,n)),a&&(nb.fromBufferAttribute(a,t),e.morphTargetsRelative||nb.sub(rb.fromBufferAttribute(b,t)),nb.applyMatrix3(p).toArray(s,n))}}if(e.index)for(let t=0;t<e.index.count;t++)u[_++]=g+e.index.getX(t);else for(let e=0;e<w;e++)u[_++]=g+e;g+=w}let v=new sl;return v.setAttribute(`position`,new _c(i,3)),v.setAttribute(`normal`,new _c(a,3)),v.setAttribute(`color`,new _c(o,4,!0)),v.setAttribute(`surface`,new _c(s,4,!0)),c&&l&&(v.setAttribute(`skinIndex`,new _c(c,4)),v.setAttribute(`skinWeight`,new _c(l,4,!0))),v.setIndex(new _c(u,1)),t.morphs&&(v.morphTargetsRelative=!0,v.morphAttributes.position=r3.map(e=>new _c(d[e],3)),v.morphAttributes.normal=r3.map(e=>new _c(f[e],3))),v.computeBoundingBox(),v.computeBoundingSphere(),v}function ob(e,t=new W,n){return ab(ib(e,t,()=>0,n),{skinned:!1,morphs:!1})}function sb(e){e.traverse(e=>{if(!(e instanceof mu))return;e.geometry.dispose();let t=Array.isArray(e.material)?e.material:[e.material];for(let e of t)e.dispose()})}var cb=Math.tan(14*g3),lb=class e{camera=new Em(28,16/9,.1,140);focus=new H;closeness=0;springs=new w3(8,.5,1);width=1280;height=720;shifted=0;px=new w3(2,1.1,1);started=!1;constructor(){this.set(0,4.3,22,0,3.2,0,0)}set(e,t,n,r,i,a,o){let s=this.springs.target;s[0]=e,s[1]=t,s[2]=n,s[3]=r,s[4]=i,s[5]=a,s[6]=o,s[7]=0}static distance(e,t){return e/t/(2*cb)}pointer(e,t){this.px.target[0]=_3(e,-1,1),this.px.target[1]=_3(t,-1,1)}wide(e,t=0,n=1){let r=Math.max(9.3/(2*cb),12.7/(2*cb*e))*n;this.set(1.1+t*.4,4.5,r,t,3.12,-.6,0)}close(t,n,r,i,a=0){let o=e.distance(n,Y(r<1.5?.33:.4,.27,a)),s=_3((i-t.x)*.5+.22,-.5,.5);this.set(t.x+s*o*.32,t.y+o*.075,t.z+o,t.x,t.y-n*Y(.17,-.05,a),t.z,1)}shift(e){this.springs.target[7]=e}morning(e){let t=_3(e/(16/9),.7,1.3),n=Y(24.5,21.5,_3((e-1.33)/.45,0,1));this.set(-3.1,1.75,n,-3.1+(t-1)*1.2,3.25,0,0)}study(e){let t=_3((e-1.15)/.45,0,1),n=Y(7.2,10.9,t),r=Math.max(n/(2*cb*e),11.6);this.set(2.1,2.5,4.6+r,1.85,Y(.4,1.75,t),1.5,0),this.shift(.175*t)}snap(){this.started=!1}update(e,t,n){let r=this.springs;this.started||(this.started=!0,r.snap()),r.step(e),this.px.step(e);let i=r.x;this.closeness=i[6];let a=Math.hypot(i[0]-i[3],i[1]-i[4],i[2]-i[5]),o=n?0:.0035*a,s=n?0:a*Y(.05,.035,this.closeness);this.camera.position.set(i[0]+this.px.x[0]*s+Math.sin(t*.21)*o,i[1]-this.px.x[1]*s*.45+Math.sin(t*.27+1)*o*.6,i[2]),this.focus.set(i[3],i[4],i[5]),this.camera.lookAt(this.focus),this.camera.updateMatrixWorld(),Math.abs(i[7]-this.shifted)>1e-4&&this.project()}resize(e,t){this.width=e,this.height=t,this.camera.aspect=e/t,this.project()}project(){let{width:e,height:t}=this;this.shifted=this.springs.x[7],this.camera.setViewOffset(e,t,-this.shifted*e,0,e,t)}},ub={left:-.75,right:5.2,back:2.7,front:7},db={x:-1.05,z:2.2},fb=.85,pb=1.5,mb=.62,hb={x:5.15,z:4.7},gb={x:.55,z:3.5},_b=[{x:2.35,z:2.55},{x:3.75,z:2.3},{x:.95,z:2.1},{x:5.1,z:2.2}],vb={pip:{speed:1.25,stride:.36,size:.26,likes:[[`throw`,2],[`look`,2],[`wave`,1.5],[`pat`,1],[`run`,3]]},bramble:{speed:.95,stride:.55,size:.45,likes:[[`pat`,4],[`flop`,1.6],[`sit`,2],[`throw`,1.2],[`wave`,1]]},olive:{speed:.9,stride:.42,size:.34,likes:[[`flake`,3.5],[`sit`,2.4],[`look`,2],[`pat`,1.5]]},tofu:{speed:1.7,stride:.6,size:.24,likes:[[`run`,3],[`throw`,2.5],[`wave`,1.6],[`copter`,.5],[`look`,1]]},mochi:{speed:1.55,stride:.48,size:.28,likes:[[`dive`,3.5],[`run`,2],[`throw`,1.5],[`look`,2]]}},yb={run:[.2,.6],look:[2.6,4.2],wave:[2.4,3.4],sit:[7,13],cheer:[3.6,4.2],pat:[3.5,6.5],throw:[1.1,1.3],flake:[2.6,4],dive:[2.6,3.4],flop:[6,9],copter:[5,5.4],scoop:[2,2.6],place:[1.3,1.6],buried:[5.2,6.2]},bb=26,xb=.45,Sb=.62,Cb=.68,wb=.45,Tb=3,Eb=.16,e8=class{mates;balls=[0,1,2].map(()=>({x:0,y:0,z:0,live:!1}));flights=this.balls.map(()=>({t:0,from:{x:0,y:0,z:0},to:`pip`}));rng;events=[];phase=`ready`;running=!1;solid=[];snowman=_b[0];need=`snow`;heft=0;camera={x:0,z:16};constructor(e){this.rng=new C3(e),this.mates=E4.map((e,t)=>({...vb[e],id:e,x:-.1+t*1.2,z:4.2+t%2*1.4,yaw:0,action:`wave`,t:0,moving:!1,distance:0,hop:0,air:0,ground:0,lift:0,smile:.6,surprise:0,uncurl:1,plan:`look`,goal:{x:0,z:0},friend:null,lengthS:2.5+t*.4,timeS:0,runS:0,v:0,sinceLookS:0,thrown:!1,holding:null,bulk:1,overhead:!1,strain:0,laughS:0,tripAt:0}))}setSnowmen(e,t){this.snowman=_b[t%_b.length],this.solid=[{...db,r:fb},{...hb,r:.95},{...gb,r:.5}];for(let t=0;t<Math.min(e,_b.length);t++)this.solid.push({..._b[t],r:mb})}drain(){return this.events.splice(0)}update(e,t,n){if(t.phase!==this.phase){this.phase=t.phase;for(let e of this.mates)this.begin(e,`cheer`,this.rng.range(0,.35))}else if(this.running&&!t.running&&t.phase!==`ready`)for(let e of this.mates)e.moving||this.begin(e,`look`);this.running=t.running;let r=(n?.55:1)*(t.phase===`break`?1.2:t.running?.85:.75);for(let t of this.mates)t.sinceLookS+=e,t.laughS=Math.max(0,t.laughS-e),t.moving?this.move(t,e,r):this.act(t,e,n),t.uncurl=t.id===`pip`?y3(t.uncurl,t.moving&&t.v>.3&&t.holding===null?0:1,6,e):1;this.fly(e)}begin(e,t,n=0){e.holding!==null&&t!==`place`&&t!==`buried`&&(e.holding=null,this.events.push({type:`drop`,guest:e.id}));let[r,i]=yb[t];e.action=t,e.moving=!1,e.v=0,e.air=0,e.lift=0,e.ground=0,e.timeS=-n,e.t=0,e.lengthS=this.rng.range(r,i),e.thrown=!1,(t===`look`||t===`wave`||t===`cheer`)&&(e.sinceLookS=0),t===`cheer`&&this.events.push({type:`cheer`,guest:e.id})}next(e,t){if(e.friend=null,e.holding!==null){this.go(e,`place`,this.besideSnowman(e));let n=Math.hypot(e.goal.x-e.x,e.goal.z-e.z);e.tripAt=!t&&e.holding===`snow`&&n>.8&&this.rng.next()<.045+.085*this.heft&&!this.mates.some(e=>e.action===`buried`)?n*this.rng.range(.35,.7):0;return}let n=!this.running&&this.phase!==`ready`,r=`look`;if(n)r=this.rng.next()<.6?`sit`:`look`;else if(this.phase===`focus`&&typeof this.need==`number`&&!this.mates.some(t=>t!==e&&t.plan===`scoop`&&t.holding===null&&(t.moving||t.action===`scoop`)))r=`scoop`;else if(e.sinceLookS<bb){r=this.choose(e,t);let n=this.mates.filter(t=>t!==e&&(t.holding!==null||t.plan===`scoop`||t.action===`scoop`)).length,i=this.phase===`focus`&&this.need!==null&&n<Tb+ +(this.heft>.4);e.action===`buried`&&i?r=`scoop`:e.action===`place`&&this.phase===`focus`&&this.rng.next()<.75?r=this.rng.next()<.4-.25*this.heft||!i?`pat`:`scoop`:i&&(r===`pat`||n<=this.heft*1.5&&this.rng.next()<.6+.3*this.heft)&&(r=`scoop`)}else this.rng.next()<.45&&(r=`wave`);if(e.plan=r,r===`scoop`)return this.go(e,r,this.digSpot(e));if(e.goal=r===`pat`?this.besideSnowman(e):this.freeSpot(e),r===`throw`||r===`run`&&this.rng.next()<(this.phase===`break`?.7:.35)){let t=this.mates.filter(t=>t!==e&&t.action!==`flop`);e.friend=t[Math.floor(this.rng.next()*t.length)]?.id??null}if(Math.hypot(e.goal.x-e.x,e.goal.z-e.z)<.3||(r===`look`||r===`throw`)&&this.rng.next()<.5)return this.begin(e,r===`run`?`look`:r);this.go(e,r,e.goal)}go(e,t,n){e.plan=t,e.goal=n,e.action=`run`,e.moving=!0,e.runS=0}besideSnowman(e){let t=this.side(e)*this.rng.range(.95,1.4),n=mb+e.size*.95;return{x:_3(this.snowman.x+Math.sin(t)*n,ub.left,ub.right),z:_3(this.snowman.z+Math.cos(t)*n,ub.back,ub.front)}}side(e){return e.x<this.snowman.x&&this.snowman.x>1.5?-1:1}digSpot(e){if(this.need!==`snow`)return{x:gb.x+(e.x<gb.x?-1:1)*(.55+e.size),z:gb.z+.25};let t=this.freeSpot(e),n=-1/0;for(let r=0;r<8;r++){let r=this.side(e)*this.rng.range(.55,1.35),i=this.rng.range(1.6,2.7),a={x:this.snowman.x+Math.sin(r)*i,z:this.snowman.z+Math.cos(r)*i};if(a.x<ub.left||a.x>ub.right||a.z<ub.back||a.z>ub.front)continue;let o=1;for(let t of this.solid)o=Math.min(o,Math.hypot(a.x-t.x,a.z-t.z)-t.r-e.size);for(let t of this.mates)t!==e&&(o=Math.min(o,Math.hypot(a.x-t.x,a.z-t.z)-t.size-e.size));o>n&&(n=o,t=a)}return t}choose(e,t){let n=this.phase!==`break`,r=0,i=vb[e.id].likes.map(([e,i])=>{let a=i;return(e===`run`||e===`throw`)&&(a*=t?.3:n?.75:1.6),e===`copter`&&(a*=t||n?0:1),e===`pat`&&(a*=this.phase===`focus`?1.7:0),e===`sit`&&!n&&(a*=.3),r+=a,[e,a]}),a=this.rng.next()*r;for(let[e,t]of i)if((a-=t)<=0&&t>0)return e;return`look`}freeSpot(e){let t={x:e.x,z:e.z},n=-1/0;for(let r=0;r<7;r++){let r={x:this.rng.range(ub.left,ub.right),z:this.rng.range(ub.back+.6,ub.front)},i=3;for(let t of this.solid)i=Math.min(i,Math.hypot(r.x-t.x,r.z-t.z)-t.r-e.size);for(let t of this.mates)t!==e&&(i=Math.min(i,Math.hypot(r.x-t.x,r.z-t.z)-t.size-e.size));let a=Math.min(i,.8)-Math.abs(Math.hypot(r.x-e.x,r.z-e.z)-2.2)*.15;a>n&&(n=a,t=r)}return t}move(e,t,n){e.runS+=t;let r=e.plan===`run`&&e.friend?this.mates.find(t=>t.id===e.friend):null,i=r??e.goal,a=i.x-e.x,o=i.z-e.z,s=Math.hypot(a,o),c=r?r.size+e.size+.12:.1;if(e.tripAt>0&&e.holding!==null&&s<e.tripAt)return e.tripAt=0,this.begin(e,`buried`);let l=e.holding!==null&&s>.5;if(s<c||e.runS>(r?7:l?18:9))return l?this.begin(e,`look`):(r&&s<c+.1&&(this.events.push({type:`hit`,guest:r.id}),r.surprise=1,!r.moving&&r.action!==`flop`&&this.next(r,!1)),this.begin(e,e.plan===`run`?`look`:e.plan));a/=s,o/=s;for(let t of this.solid)[a,o]=this.avoid(e,t,t.r,a,o);for(let t of this.mates)t!==e&&t!==r&&([a,o]=this.avoid(e,t,t.size,a,o));let u=e.speed*n*(r?1.2:e.holding===null?1:.74-.14*e.strain)*_3(s/.7,.45,1);e.v=y3(e.v,u,5,t),e.yaw+=x3(Math.atan2(a,o)-e.yaw)*(1-Math.exp(-7*t));let d=e.v*t,f=e.distance/e.stride;e.hop=Math.floor(f);let p=f-e.hop;e.distance+=d,e.air=p,e.ground=0,e.lift=Math.sin(Math.PI*p)*(.07+e.size*.28)*v3(e.v/e.speed+.2),e.x=_3(e.x+Math.sin(e.yaw)*d,ub.left,ub.right),e.z=_3(e.z+Math.cos(e.yaw)*d,ub.back,ub.front);for(let n of this.solid)this.push(e,n,n.r,t);e.x=_3(e.x,ub.left,ub.right),e.z=_3(e.z,ub.back,ub.front),e.smile=y3(e.smile,r?1:.55,4,t),e.surprise=y3(e.surprise,0,4,t)}avoid(e,t,n,r,i){let a=t.x-e.x,o=t.z-e.z,s=Math.hypot(a,o)||.001,c=s-n-e.size;if(c>.7||(a*r+o*i)/s<.1)return[r,i];let l=a*i-o*r>0?1:-1,u=1.5*v3(1-c/.7),d=r+-o/s*l*u,f=i+a/s*l*u,p=Math.hypot(d,f)||1;return[d/p,f/p]}push(e,t,n,r){let i=e.x-t.x,a=e.z-t.z,o=Math.hypot(i,a)||.001,s=n+e.size*.8;if(o>=s)return;let c=Math.min(s-o,1.8*r);e.x+=i/o*c,e.z+=a/o*c}act(e,t,n){e.timeS+=t,e.t=v3(e.timeS/e.lengthS);let r=Math.atan2(this.camera.x-e.x,this.camera.z-e.z),i=r,a=.35;if(e.action===`scoop`){if(i=r+(this.snowman.x>e.x?.6:-.6),a=.3,e.t>=Cb&&e.holding===null&&!e.thrown){e.thrown=!0,e.holding=this.need??`snow`,e.bulk=(.9+e.size*1.5)*(1+1.15*this.heft)*this.rng.range(.92,1.12);let t=e.bulk*.12/(e.size*2.4);e.overhead=e.holding===`snow`&&t>.36,e.strain=e.holding===`snow`?v3((t-.2)/.3):0,this.events.push({type:`take`,guest:e.id,load:e.holding})}}else if(e.action===`buried`){if(i=r+.35,a=+(e.t>.8),e.t<.68&&(e.surprise=Math.max(e.surprise,e.t<.16?1:.5)),e.t>=.16&&!e.thrown){e.thrown=!0,this.events.push({type:`thud`,guest:e.id});for(let t of this.mates)t!==e&&t.holding===null&&Math.hypot(t.x-e.x,t.z-e.z)<3&&(t.laughS=this.rng.range(1.8,3))}e.t>=.68&&e.holding!==null&&(e.holding=null,this.events.push({type:`popOut`,guest:e.id}))}else if(e.action===`place`)i=Math.atan2(this.snowman.x-e.x,this.snowman.z-e.z),a=.8,e.t>=wb&&e.holding!==null&&(this.events.push({type:`place`,guest:e.id,load:e.holding}),e.holding=null);else if(e.action===`pat`)i=Math.atan2(this.snowman.x-e.x,this.snowman.z-e.z);else if(e.action===`throw`&&e.friend){let t=this.mates.find(t=>t.id===e.friend);i=Math.atan2(t.x-e.x,t.z-e.z),a=.9,e.t>=xb&&!e.thrown&&(e.thrown=!0,this.launch(e))}else e.action===`dive`?i=r+.75:e.action===`flake`?a=e.t>.55?1:.2:e.action===`wave`||e.action===`cheer`||e.action===`flop`?a=1:e.action===`look`&&(a=e.t>.3?.85:.1);e.action===`dive`&&e.t>.3&&!e.thrown&&(e.thrown=!0,this.events.push({type:`puff`,guest:e.id})),e.yaw+=x3(i-e.yaw)*(1-Math.exp(-6*t)),e.smile=y3(e.smile,a,5,t),e.surprise=y3(e.surprise,0,2.5,t);for(let n of this.mates){if(n===e)continue;let r=e.x-n.x,i=e.z-n.z,a=Math.hypot(r,i)||.001,o=(e.size+n.size)*1.05;a<o&&(e.x+=r/a*(o-a)*3*t,e.z+=i/a*(o-a)*3*t)}e.x=_3(e.x,ub.left,ub.right),e.z=_3(e.z,ub.back,ub.front),e.timeS>=e.lengthS&&this.next(e,n)}launch(e){let t=this.balls.findIndex(e=>!e.live);t<0||!e.friend||(this.balls[t].live=!0,this.flights[t]={t:0,from:{x:e.x,y:e.size*1.9,z:e.z},to:e.friend})}fly(e){for(let t=0;t<this.balls.length;t++){let n=this.balls[t];if(!n.live)continue;let r=this.flights[t],i=this.mates.find(e=>e.id===r.to);r.t+=e/Sb;let a=v3(r.t);n.x=r.from.x+(i.x-r.from.x)*a,n.z=r.from.z+(i.z-r.from.z)*a,n.y=r.from.y+(i.size*1.8-r.from.y)*a+Math.sin(Math.PI*a)*.7,r.t<1||(n.live=!1,i.surprise=1,this.events.push({type:`hit`,guest:i.id}))}}},t8=[0,.32,.58,.8,.85,.9,.95],n8=[.32,.26,.19],r8=.77,i8=3,a8=7;function o8(e){return e.progress<.999?e.remainingS/(1-e.progress):Math.max(e.remainingS,1)}function s8(e){let t=o8(e),n=Math.min(t*.25,_3(t*.12,30,60));return v3(e.progress*t/Math.max(1,t-n))}var c8=class{snow=0;placed=new Set;helped=0;get done(){return this.snow>=.77&&this.placed.size===4}clear(){this.snow=0,this.placed.clear()}jump(e){this.snow=Math.min(e,r8);for(let t=i8;t<a8;t++)e>=t8[t]&&this.placed.add(t)}press(e,t){e===`snow`?this.snow=Math.max(this.snow,t>.76?r8:t):this.placed.add(e)}need(e,t){if(e<.77||this.snow<.77)return`snow`;for(let n=i8;n<a8;n++)if(e>=t8[n]&&!this.placed.has(n)&&!t.has(n))return n;return null}catchUp(e,t,n){let r=n?0:_3(70/t,.05,.3),i=Math.min(e,r8);i-this.snow>r&&(this.snow=i,this.helped++);let a=[];for(let e=i8;e<a8;e++)n&&!this.placed.has(e)&&(this.placed.add(e),this.helped++,a.push(e));return a}};function l8(e=32){let t=new C3(77),n=e**3,r=new Float32Array(n);for(let e=0;e<n;e++)r[e]=t.next();let i=(t,n,i)=>r[(i+e)%e*e*e+(n+e)%e*e+(t+e)%e],a=new Uint8Array(n*4),o=0;for(let t=0;t<e;t++)for(let n=0;n<e;n++)for(let r=0;r<e;r++)a[o++]=127.5+127.5*(i(r+1,n,t)-i(r-1,n,t)),a[o++]=127.5+127.5*(i(r,n+1,t)-i(r,n-1,t)),a[o++]=127.5+127.5*(i(r,n,t+1)-i(r,n,t-1)),a[o++]=255*(i(r,n,t)*.5+(i(r+1,n,t)+i(r,n+1,t)+i(r,n,t+1))/6);let s=new wa(a,e,e,e);return s.format=rn,s.type=ht,s.wrapS=s.wrapT=s.wrapR=ot,s.minFilter=mt,s.magFilter=ft,s.generateMipmaps=!0,s.needsUpdate=!0,s}var u8=`
attribute vec4 surface;
varying vec4 vSurface;
varying vec3 vWorldP;
varying vec3 vRestP;
#ifdef DRAPE
uniform vec4 uDrapeC;   // centre, blend
uniform vec3 uDrapeR;   // radii
#endif
`,d8=`
#ifdef DRAPE
{
  vec3 d = (transformed - uDrapeC.xyz) / uDrapeR;
  float flat2 = dot(d.xz, d.xz);
  float dome = uDrapeC.y + uDrapeR.y * sqrt(max(0.0, 1.0 - flat2));
  float skirt = smoothstep(1.9, 0.55, flat2);
  float lift = max(0.0, dome - transformed.y) * skirt * uDrapeC.w;
  // The hem stays where it is, so the cloth stretches instead of opening a gap.
  transformed.y += lift * smoothstep(-0.20, -0.02, position.y);
}
#endif
`,f8=`
precision highp sampler3D;
uniform sampler3D uNoise;
uniform vec3 uLampPos[6];
uniform vec3 uLampCol[6];
uniform vec3 uFrontPos[6];
uniform vec3 uFrontCol[6];
uniform vec3 uAmbient[6];
uniform float uEmit[6];
uniform vec4 uOccluder[6];
uniform vec3 uFirePos;
uniform vec3 uFireCol;
uniform vec3 uHemiSky;
uniform vec3 uHemiGround;
uniform vec3 uRim;
uniform vec3 uGable;
uniform float uUpperFloor;
uniform float uSparkle;
uniform vec3 uHover;
uniform float uFelt;
varying vec4 vSurface;
varying vec3 vWorldP;
varying vec3 vRestP;

// Soft shadow of a sphere towards a light at distance maxT.
float ballShadow(vec3 ro, vec3 rd, float maxT, vec4 ball) {
  vec3 oc = ro - ball.xyz;
  float b = dot(oc, rd);
  float closest = dot(oc, oc) - b * b;
  float t = -b;
  if (t < 0.0 || t > maxT) return 1.0;
  float d = sqrt(max(0.0, closest)) - ball.w * 0.86;
  return mix(1.0, smoothstep(0.0, 1.0, d / (t * 0.34 + 0.05)), smoothstep(0.0, 0.25, t));
}
float glossy(vec3 n, vec3 l, vec3 v, float rough) {
  float power = mix(220.0, 6.0, sqrt(rough));
  return pow(max(0.0, dot(n, normalize(l + v))), power) * mix(1.6, 0.035, smoothstep(0.1, 0.75, rough));
}
vec3 roomLamp(vec3 p, vec3 n, vec3 v, vec3 lamp, vec3 colour, vec3 albedo, float rough, float wrap, float reach, vec4 ball) {
  vec3 l = lamp - p;
  float d = length(l);
  l /= d;
  float lit = clamp((dot(n, l) + wrap) / (1.0 + wrap), 0.0, 1.0);
  float fall = 1.0 / (1.0 + (d * d) / (reach * reach));
#ifndef IS_GUEST
  if (lit * fall > 0.02) lit *= ballShadow(p + n * 0.01, l, d, ball);
#endif
  return colour * fall * (albedo * lit + glossy(n, l, v, rough) * step(0.0, dot(n, l)));
}
`,p8=`
#include <normal_fragment_maps>
vec4 felt = texture(uNoise, vRestP * uFelt);
float feltAmount = smoothstep(0.3, 0.7, vSurface.a);
normal = normalize(normal + (viewMatrix * vec4(felt.xyz * 2.0 - 1.0, 0.0)).xyz * 0.26 * feltAmount);
diffuseColor.rgb *= 1.0 + (felt.a - 0.5) * 0.22 * feltAmount;
`,m8=`
#include <lights_fragment_end>
{
  vec3 wn = normalize(inverseTransformDirection(normal, viewMatrix));
  vec3 wv = normalize(cameraPosition - vWorldP);
  vec3 q = vWorldP + wn * 0.07;
  int column = int(clamp(floor((q.x + 5.04) / 3.36), 0.0, 2.0));
  bool upper = q.y > uUpperFloor - 0.1;
  int room = column + (upper ? 3 : 0);
  float inside = smoothstep(5.13, 5.03, abs(q.x))
    * smoothstep(-2.74, -2.62, q.z) * smoothstep(0.5, 0.0, q.z)
    * smoothstep(uUpperFloor + 2.5, uUpperFloor + 2.36, q.y) * smoothstep(-0.12, -0.02, q.y);
  vec3 albedo = diffuseColor.rgb;
  float rough = vSurface.a;
  float facing = clamp(dot(wn, wv), 0.0, 1.0);
  float fuzz = pow(1.0 - facing, 3.0) * smoothstep(0.35, 0.8, rough);
  vec3 add = vec3(0.0);

  // Open air: sky above, snow bounce below. A little of it reaches into the rooms.
  vec3 hemi = mix(uHemiGround, uHemiSky, wn.y * 0.5 + 0.5);
  add += hemi * albedo * (1.0 - inside * 0.72);

  if (inside > 0.001) {
    float floorY = upper ? uUpperFloor : 0.0;
    float centre = float(column - 1) * 3.36;
    // Cheap room occlusion: corners, skirting and ceiling edges go darker.
    vec3 rel = vec3(1.6 - abs(vWorldP.x - centre), vWorldP.y - floorY, vWorldP.z + 2.6);
    float nook = smoothstep(-0.25, 0.7, rel.x) * smoothstep(-0.3, 0.55, rel.y)
      * smoothstep(-0.35, 0.9, rel.z) * smoothstep(-0.35, 0.8, 2.4 - rel.y);
    vec4 ball = uOccluder[room];
#ifndef IS_GUEST
    vec3 toBall = ball.xyz - vWorldP;
    float bd = length(toBall);
    nook *= 1.0 - 0.75 * clamp(dot(wn, toBall / bd) * 0.6 + 0.4, 0.0, 1.0) * min(1.0, (ball.w * ball.w) / (bd * bd));
#else
    nook = mix(1.0, nook, 0.35);
#endif
    vec3 room3 = uAmbient[room] * albedo * mix(0.42, 1.0, nook) * (0.86 + 0.14 * wn.y);
    room3 += roomLamp(vWorldP, wn, wv, uLampPos[room], uLampCol[room], albedo, rough, 0.3, 1.15, ball);
    room3 += roomLamp(vWorldP, wn, wv, uFrontPos[room], uFrontCol[room], albedo, rough, 0.45, 2.6, ball);
    if (room == 1) room3 += roomLamp(vWorldP, wn, wv, uFirePos, uFireCol, albedo, rough, 0.3, 0.95, ball);
    room3 += (uFrontCol[room] * 0.55 + uAmbient[room]) * albedo * fuzz * 0.9;
    add += room3 * inside;
  }

  // Lamplight spilling onto the snow and onto guests standing outside.
  float outside = 1.0 - inside;
  if (vWorldP.z > -0.4 && vWorldP.y < 2.2 && outside > 0.0) {
    vec3 spill = vec3(0.0);
    for (int i = 0; i < 3; i++) {
      vec3 l = vec3(float(i - 1) * 3.36, 0.9, -0.9) - vWorldP;
      float d2 = dot(l, l);
      spill += uFrontCol[i] * clamp(dot(wn, l) / sqrt(d2) * 0.7 + 0.3, 0.0, 1.0) / (1.0 + d2 * 0.42);
    }
    add += spill * albedo * outside * 1.15 * smoothstep(-0.4, 0.3, vWorldP.z);
  }
  // Fairy lights under the gable.
  if (vWorldP.z > -0.6 && vWorldP.y > uUpperFloor + 2.2 && outside > 0.0) {
    vec3 l = vec3(clamp(vWorldP.x, -3.2, 3.2) * 0.8, uUpperFloor + 2.5, 1.5) - vWorldP;
    float d2 = dot(l, l);
    add += uGable * clamp(dot(wn, l) / sqrt(d2) * 0.8 + 0.2, 0.0, 1.0) / (1.0 + d2 * 0.35) * albedo * outside;
  }
  add += uRim * fuzz * outside * (albedo * 0.7 + 0.3);

  // Fresh snow glints.
  if (uSparkle > 0.0 && wn.y > 0.35 && min(albedo.r, albedo.b) > 0.5) {
    vec3 cell = floor(vWorldP * 26.0);
    vec3 h = fract(sin(vec3(dot(cell, vec3(12.99, 78.23, 37.7)), dot(cell, vec3(39.3, 11.1, 83.1)), dot(cell, vec3(73.1, 52.2, 9.1)))) * 43758.5);
    vec3 facet = normalize(h * 2.0 - 1.0 + wn);
    add += vec3(1.0, 0.95, 0.85) * uSparkle * step(0.93, h.x) * pow(max(0.0, dot(facet, wv)), 24.0) * outside;
  }

  add += uHover * (0.25 + 1.6 * pow(1.0 - facing, 2.0));
  float glow = inside > 0.5 || (vWorldP.z < 0.2 && abs(vWorldP.x) < 5.3 && vWorldP.y < uUpperFloor + 2.5 && vWorldP.y > 0.0) ? uEmit[room] : 1.0;
  add += vSurface.rgb * ${8 .toFixed(1)} * glow;
  reflectedLight.directDiffuse += add;
}
`;function h8(e,t={}){let n=new ip({vertexColors:!0}),r=new G(0,0,0),i=t.drape?{centre:new ba,radii:new H(1,1,1)}:null;n.hover=r,n.drape=i,n.defines={...n.defines},t.guest&&(n.defines.IS_GUEST=``),i&&(n.defines.DRAPE=``);let a={value:t.felt??5};return n.onBeforeCompile=t=>{Object.assign(t.uniforms,e,{uHover:{value:r},uFelt:a}),i&&(t.uniforms.uDrapeC={value:i.centre},t.uniforms.uDrapeR={value:i.radii}),t.vertexShader=t.vertexShader.replace(`#include <common>`,`#include <common>
${u8}`).replace(`#include <begin_vertex>`,`#include <begin_vertex>
vSurface = surface;
vRestP = position;
${d8}`).replace(`#include <project_vertex>`,`#include <project_vertex>
vWorldP = (modelMatrix * vec4(transformed, 1.0)).xyz;`),t.fragmentShader=t.fragmentShader.replace(`#include <common>`,`#include <common>
${f8}`).replace(`#include <normal_fragment_maps>`,p8).replace(`#include <lights_fragment_end>`,m8)},n.customProgramCacheKey=()=>`clay-${t.guest?`g`:``}${i?`d`:``}`,n}var g8=class{root=new ts;bones=new Map;mesh;material;metrics;rest=new Map;constructor(e,t,n){t.updateWorldMatrix(!0,!0);let r=s3[e].nodes,i=[],a=[],o=[];t.traverse(e=>{if(!r.includes(e.name)||this.bones.has(e.name))return;let t=new Eu;t.name=e.name;let n=e.parent;for(;n&&!this.bones.has(n.name);)n=n.parent;let s=n?this.bones.get(n.name):this.root;(n?new W().copy(n.matrixWorld).invert().multiply(e.matrixWorld):e.matrixWorld).decompose(t.position,t.quaternion,t.scale),t.rotation.order=`YXZ`,s.add(t),this.bones.set(e.name,t),i.push(e.name),a.push(e.matrixWorld.clone()),o.push(t)});for(let e of o)this.rest.set(e,e.position.clone());let s=ib(t,new W,e=>{let t=e;for(;t&&!i.includes(t.name);)t=t.parent;return t?i.indexOf(t.name):0}),c=ab(s,{skinned:!0,morphs:!0});this.metrics=function(e,t,n,r){let i=e.attributes.position,a=new H,o=new Ts,s=new Ts,c=new Ts,l=0;for(let e of n){let n=t[e.bone];for(let t=0;t<e.count;t++,l++)a.fromBufferAttribute(i,l),n===`Head`&&o.expandByPoint(a),n===`Body`&&c.expandByPoint(a),e.face&&s.expandByPoint(a)}e.computeBoundingBox();let u=new H().setFromMatrixPosition(r[t.indexOf(`LegL`)]);return{height:e.boundingBox.max.y,head:o,face:s,body:c,legLength:u.y}}(c,i,s.map(e=>({count:e.mesh.geometry.attributes.position.count,bone:e.bone,face:e.mesh.morphTargetDictionary?.blinkL!==void 0})),a),sb(t),this.material=h8(n,{guest:!0,felt:9}),this.mesh=new Tu(c,this.material),this.mesh.name=e,this.mesh.frustumCulled=!1,this.mesh.castShadow=!0,this.mesh.receiveShadow=!0,this.root.updateWorldMatrix(!0,!0),this.mesh.bind(new rd(o,a.map(e=>e.clone().invert())),new W),this.mesh.morphTargetInfluences=r3.map(()=>0),this.mesh.morphTargetDictionary=Object.fromEntries(r3.map((e,t)=>[e,t]))}bone(e){return this.bones.get(e)??null}restPosition(e){return this.rest.get(e)}setMorph(e,t){this.mesh.morphTargetInfluences[r3.indexOf(e)]=t}set visible(e){this.mesh.visible=e}get visible(){return this.mesh.visible}dispose(){this.mesh.geometry.dispose(),this.mesh.skeleton.dispose(),this.material.dispose()}},_8=`
attribute vec4 iPos;    // xyz, size
attribute vec4 iCol;
attribute vec4 iMisc;   // kind, rotation, seed, pull towards the camera
varying vec2 vUv;
varying vec4 vCol;
varying vec2 vKind;
void main() {
  vUv = position.xy;
  vCol = iCol;
  vKind = iMisc.xz;
  float c = cos(iMisc.y), s = sin(iMisc.y);
  vec2 q = mat2(c, s, -s, c) * position.xy * iPos.w;
  if (iMisc.x > 5.5) {
    gl_Position = projectionMatrix * viewMatrix * vec4(iPos.xyz + vec3(q.x, 0.0, q.y * 0.7), 1.0);
  } else {
    vec4 v = viewMatrix * vec4(iPos.xyz, 1.0);
    v.xyz -= normalize(v.xyz) * iMisc.w;
    v.xy += q;
    gl_Position = projectionMatrix * v;
  }
}`,v8=`
uniform float uTime;
varying vec2 vUv;
varying vec4 vCol;
varying vec2 vKind;
float seg(vec2 p, vec2 a, vec2 b) {
  vec2 pa = p - a, ba = b - a;
  return length(pa - ba * clamp(dot(pa, ba) / dot(ba, ba), 0.0, 1.0));
}
void main() {
  float r = length(vUv);
  vec4 o = vec4(0.0);
  float w = fwidth(vUv.x) * 1.2;
  if (vKind.x < 0.5) {
    float g = max(0.0, exp(-r * r * 5.0) - 0.0068);
    o = vec4(vCol.rgb * g * vCol.a, 0.0);
  } else if (vKind.x < 1.5) {
    vec2 p = vUv;
    float t = uTime * 2.6 + vKind.y * 9.0;
    float h = p.y * 0.5 + 0.5;
    p.x += (sin(h * 5.0 - t * 2.1) * 0.13 + sin(h * 9.0 - t * 3.3) * 0.06) * h;
    float wide = 0.62 * sqrt(max(0.0, h)) * pow(max(0.0, 1.0 - h), 0.75) * 1.55;
    float f = smoothstep(wide, wide * 0.55, abs(p.x)) * smoothstep(0.0, 0.10, h);
    float core = smoothstep(wide * 0.66, 0.0, abs(p.x)) * smoothstep(0.75, 0.12, h);
    vec3 c = mix(vec3(1.0, 0.36, 0.10), vec3(1.0, 0.86, 0.45), core);
    o = vec4(c * f * vCol.a, f * 0.55 * vCol.a);
  } else if (vKind.x < 2.5) {
    float g = smoothstep(1.0, 0.1, r + 0.10 * sin(atan(vUv.y, vUv.x) * 5.0 + vKind.y * 20.0));
    g *= vCol.a;
    o = vec4(vCol.rgb * g * (0.86 + 0.14 * vUv.y), g);
  } else if (vKind.x < 3.5) {
    float d = min(min(seg(vUv, vec2(-0.45, 0.5), vec2(0.45, 0.5)), seg(vUv, vec2(0.45, 0.5), vec2(-0.45, -0.5))),
      seg(vUv, vec2(-0.45, -0.5), vec2(0.45, -0.5)));
    float g = smoothstep(0.17 + w, 0.17 - w, d);
    float edge = smoothstep(0.34, 0.12, d) * 0.4;
    o = vec4(vCol.rgb * g + vec3(0.10, 0.14, 0.28) * edge * (1.0 - g), max(g, edge)) * vCol.a;
  } else if (vKind.x < 4.5) {
    float a = atan(vUv.x, vUv.y);
    float k = cos(floor(0.5 + a / 1.25664) * 1.25664 - a) * r;
    float g = smoothstep(0.42 + w + 0.22, 0.42 - w, k + r * 0.22);
    o = vec4(vCol.rgb * g, g) * vCol.a;
  } else if (vKind.x < 5.5) {
    vec2 p = vec2(abs(vUv.x), vUv.y * 0.95 + 0.45);
    float d = p.x + p.y > 1.0
      ? length(p - vec2(0.25, 0.75)) - 0.35355
      : sqrt(min(dot(p - vec2(0.0, 1.0), p - vec2(0.0, 1.0)), dot(p - 0.5 * max(p.x + p.y, 0.0), p - 0.5 * max(p.x + p.y, 0.0)))) * sign(p.x - p.y);
    float g = smoothstep(w, -w, d);
    o = vec4(vCol.rgb * g, g) * vCol.a;
  } else {
    float g = smoothstep(1.0, 0.0, r);
    o = vec4(vCol.rgb * g * vCol.a, g * vCol.a);
  }
  gl_FragColor = o;
}`,y8=192,b8=96,x8=class{mesh;pos=new Float32Array(768);col=new Float32Array(768);misc=new Float32Array(768);attributes;n=0;pool=new Float32Array(1536);next=0;rng=new C3(4711);constructor(){let e=new ch;e.setAttribute(`position`,new _c(new Float32Array([-1,-1,0,1,-1,0,1,1,0,-1,1,0]),3)),e.setIndex([0,1,2,0,2,3]),this.attributes=[this.pos,this.col,this.misc].map(e=>new id(e,4).setUsage(li)),e.setAttribute(`iPos`,this.attributes[0]),e.setAttribute(`iCol`,this.attributes[1]),e.setAttribute(`iMisc`,this.attributes[2]),this.mesh=new mu(e,new ep({vertexShader:_8,fragmentShader:v8,uniforms:{uTime:{value:0}},transparent:!0,depthWrite:!1,toneMapped:!1,side:2,blending:5,blendSrc:201,blendDst:205})),this.mesh.frustumCulled=!1,this.mesh.renderOrder=10}begin(e){this.n=0,this.mesh.material.uniforms.uTime.value=e}put(e,t,n,r,i,a,o,s,c,l=0,u=0,d=.25){if(this.n>=y8||c<=.002)return;let f=this.n++*4,{pos:p,col:m,misc:h}=this;p[f]=t,p[f+1]=n,p[f+2]=r,p[f+3]=i,m[f]=a,m[f+1]=o,m[f+2]=s,m[f+3]=c,h[f]=e,h[f+1]=l,h[f+2]=u,h[f+3]=d}spawn(e,t,n,r,i,a,o,s,c,l,u,d,f,p){let m=this.next*16;this.next=(this.next+1)%b8;let h=this.pool;h[m]=t,h[m+1]=n,h[m+2]=r,h[m+3]=i,h[m+4]=a,h[m+5]=o,h[m+6]=0,h[m+7]=s,h[m+8]=c,h[m+9]=l,h[m+10]=e,h[m+11]=u,h[m+12]=d,h[m+13]=f,h[m+14]=p,h[m+15]=this.rng.next()}burst(e,t,n,r,i,a,o,s,c,l){for(let u=0;u<t;u++){let d=u/t*Math.PI*2+this.rng.next(),f=a*(.6+this.rng.next()*.7);this.spawn(e,n,r,i,Math.cos(d)*f,Math.abs(Math.sin(d))*f+a*.4,.2,.7+this.rng.next()*.6,o*(.7+this.rng.next()*.6),.3,s,c,l,.95)}}end(e){let t=this.pool;for(let n=0;n<b8;n++){let r=n*16,i=t[r+7];if(!(i>0))continue;let a=t[r+6]=t[r+6]+e;if(a>=i){t[r+7]=0;continue}let o=Math.exp(-1.1*e);for(let n=0;n<3;n++)t[r+3+n]=t[r+3+n]*o,t[r+n]=t[r+n]+t[r+3+n]*e;let s=a/i,c=t[r+10],l=t[r+15],u=Math.min(1,s*6)*Math.min(1,(1-s)*2.2),d=c===3?Math.sin(a*1.9+l*6)*.07:0,f=c===3?Math.sin(a*1.4+l*6)*.25:c===4?a*2+l*6:0;this.put(c,t[r]+d,t[r+1],t[r+2],t[r+8]*(1+t[r+9]*s),t[r+11],t[r+12],t[r+13],t[r+14]*u,f,l,.12)}for(let e of this.attributes)e.clearUpdateRanges(),e.addUpdateRange(0,this.n*4),e.needsUpdate=!0;this.mesh.geometry.instanceCount=this.n}dispose(){this.mesh.geometry.dispose(),this.mesh.material.dispose()}};function S8(e=900){let t=new C3(90210),n=new Float32Array(e*4);for(let e=0;e<n.length;e++)n[e]=t.next();let r=new sl;r.setAttribute(`position`,new _c(new Float32Array(e*3),3)),r.setAttribute(`seed`,new _c(n,4));let i=new ff(r,new ep({uniforms:{uTime:{value:0},uHeight:{value:800},uAmount:{value:1}},vertexShader:`
attribute vec4 seed;
uniform float uTime, uHeight, uAmount;
varying float vA;
void main() {
  vec3 p;
  float fall = 0.45 + seed.w * 0.45;
  p.y = 12.5 - mod(seed.y * 13.0 + uTime * fall, 13.0);
  p.x = (seed.x - 0.5) * 30.0 + sin(uTime * 0.5 + seed.w * 40.0) * 0.45 + sin(uTime * 0.13 + seed.z * 9.0) * 0.8;
  p.z = mix(-9.0, 13.0, seed.z);
  float roof = 5.05 + max(0.0, 5.6 - abs(p.x)) * 0.46;
  float in3 = step(abs(p.x), 5.9) * step(-3.3, p.z) * step(p.z, 0.45) * step(p.y, roof);
  vec4 v = viewMatrix * vec4(p, 1.0);
  gl_Position = projectionMatrix * v;
  float size = 0.030 + 0.034 * seed.w;
  gl_PointSize = clamp(size * projectionMatrix[1][1] * uHeight * 0.5 / max(0.5, -v.z) * 2.0, 1.5, 26.0);
  vA = (1.0 - in3) * smoothstep(1.2, 3.5, -v.z) * smoothstep(-0.4, 0.4, p.y) * smoothstep(12.5, 11.0, p.y)
    * (0.45 + 0.5 * seed.w) * step(seed.x * 0.37 + seed.y * 0.63, uAmount);
}`,fragmentShader:`
varying float vA;
void main() {
  float r = length(gl_PointCoord - 0.5) * 2.0;
  float a = smoothstep(1.0, 0.25, r) * vA;
  if (a < 0.004) discard;
  gl_FragColor = vec4(vec3(0.93, 0.96, 1.0) * a, a);
}`,transparent:!0,depthWrite:!1,toneMapped:!1,blending:5,blendSrc:201,blendDst:205}));return i.frustumCulled=!1,i.renderOrder=8,i}var C8=.62;function w8(e,t){let n=e.getObjectByName(t);if(!n)throw Error(`inn.glb has no node ${t}`);return n.getWorldPosition(new H)}var T8=class{openings;entry;doorX;stairBottom;stairTop;beds=new Map;stands=new Map;ray=new Eh;probe;constructor(e,t,n){e.updateWorldMatrix(!0,!0),this.probe=new mu(t,n),this.entry=w8(e,`Stand_entry`),this.doorX=w8(e,`DoorStep`).x,this.stairBottom=w8(e,`StairBottom`),this.stairTop=w8(e,`StairTop`);for(let t of e3)this.beds.set(t,w8(e,`Bed_${t}`)),this.stands.set(t,w8(e,`Stand_${t}`));let r=this.stairTop.y,i=this.entry.z,a=(e,t)=>[.35,.8,1.25].every(n=>this.clear(e-.45,t+n,i,1,0,0,.9)),o=l3/2;this.openings={arches:[a(-o,0),a(o,0),a(-o,r),a(o,r)],hatch:this.clear(this.stairTop.x,r+.6,this.stairTop.z,0,-1,0,1.4),doorway:this.clear(this.doorX,1,-1.9,0,0,-1,1.3)}}clear(e,t,n,r,i,a,o){return this.ray.set(new H(e,t,n),new H(r,i,a)),this.ray.far=o,this.ray.intersectObject(this.probe,!1).length===0}groundAt(e,t,n=1.2){return this.ray.set(new H(e,n,t),new H(0,-1,0)),this.ray.far=4,this.ray.intersectObject(this.probe,!1)[0]?.point.y??0}enterPath(e){let t=this.openings.doorway?-3.25:-2.95;return new E3([{x:this.doorX,y:0,z:t},{x:this.doorX,y:0,z:-1.7},{x:this.entry.x,y:this.entry.y,z:this.entry.z}],e)}walkPath(e,t){return new E3(this.route(e),t)}route(e){let t=u3(e),n=t%3,r=t>=3,i=this.stands.get(e),a=this.beds.get(e),{arches:o,hatch:s}=this.openings,c=[{x:this.entry.x,y:this.entry.y,z:this.entry.z}],l=(e,t,n,r=`floor`)=>{c.push({x:e,y:t,z:n,via:r})},u=e=>n===0||o[e*2]&&(n===1||o[e*2+1]);if(r&&s&&u(1)){let e=this.entry.z;l(this.stairBottom.x,this.stairBottom.y,e),l(this.stairBottom.x,this.stairBottom.y,this.stairBottom.z),l(this.stairTop.x,this.stairTop.y,this.stairTop.z,`climb`),l(this.stairTop.x,this.stairTop.y,e)}else if(r||!u(0)){let e=this.entry.x;l(e,this.groundAt(e,C8),C8),l(i.x,this.groundAt(i.x,C8),C8),r&&l(i.x,i.y,i.z,`leap`)}return l(i.x,i.y,i.z),l(a.x,a.y,a.z,`leap`),c}bed(e){return this.beds.get(e)}groupSpot(e,t,n){let r=e-(t-1)/2;return n.set(-5+r*1.3,0,9.2-Math.abs(r)*.14+e%2*.45)}},E8=`
varying vec3 vDir;
void main() {
  vec4 view = inverse(projectionMatrix) * vec4(position.xy, 1.0, 1.0);
  vDir = (inverse(mat3(viewMatrix))) * (view.xyz / view.w);
  gl_Position = vec4(position.xy, 1.0, 1.0);
}`,ex=`
varying vec3 vDir;
uniform float uDawn;
uniform float uTime;
uniform float uRidge[48];
uniform vec3 uHorizon;
float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
}
float ridge(float a) {
  float u = clamp((a + 0.62) / 1.24, 0.0, 0.9999) * ${47 .toFixed(1)};
  int i = int(u);
  float f = fract(u);
  f = f * f * (3.0 - 2.0 * f);
  return mix(uRidge[i], uRidge[min(i + 1, 47)], f);
}
void main() {
  vec3 d = normalize(vDir);
  float a = atan(d.x, -d.z);
  float e = d.y;
  vec3 night = mix(vec3(0.30, 0.35, 0.55), vec3(0.075, 0.115, 0.235), smoothstep(-0.02, 0.30, e));
  vec3 dawn = mix(vec3(1.0, 0.84, 0.62), vec3(0.98, 0.70, 0.64), smoothstep(0.0, 0.12, e));
  dawn = mix(dawn, vec3(0.56, 0.62, 0.86), smoothstep(0.10, 0.34, e));
  vec3 c = mix(night, dawn, uDawn);

  // Stars.
  vec2 cell = vec2(a * 70.0, e * 70.0);
  vec2 id = floor(cell);
  float h = hash(id);
  vec2 at = fract(cell) - 0.5 - (vec2(hash(id + 7.0), hash(id + 13.0)) - 0.5) * 0.7;
  float star = step(0.86, h) * smoothstep(0.13, 0.0, length(at)) * (0.55 + 0.45 * sin(uTime * (0.6 + h * 1.7) + h * 90.0));
  c += star * vec3(0.85, 0.9, 1.0) * (1.0 - uDawn) * smoothstep(0.03, 0.2, e);
  // Moon.
  vec2 m = vec2(a - 0.30, e - 0.135);
  float md = length(m);
  float disc = smoothstep(0.0245, 0.0225, md);
  c = mix(c, vec3(1.0, 0.95, 0.83) - 0.10 * noise(m * 150.0), disc * (1.0 - uDawn));
  c += vec3(0.42, 0.45, 0.55) * exp(-md * md * 260.0) * (1.0 - uDawn) * (1.0 - disc) * 0.7;
  // Sun, rising behind the ridge.
  vec2 s = vec2(a + 0.255, e - mix(-0.06, 0.118, uDawn));
  float sd = length(s);
  c += vec3(1.0, 0.62, 0.30) * exp(-sd * sd * 30.0) * 0.34 * uDawn;
  float rays = 0.5 + 0.5 * sin(atan(s.y, s.x) * 14.0 + uTime * 0.05);
  c += vec3(1.0, 0.8, 0.5) * rays * 0.07 * exp(-sd * 7.0) * smoothstep(0.05, 0.14, sd) * uDawn;
  c = mix(c, vec3(1.0, 0.965, 0.84), smoothstep(0.047, 0.0435, sd) * uDawn);
  // Soft clouds at dawn.
  float cl = smoothstep(0.52, 0.85, noise(vec2(a * 7.0 + uTime * 0.006, e * 38.0)) * 0.7 + noise(vec2(a * 19.0, e * 80.0)) * 0.3);
  c = mix(c, vec3(1.0, 0.88, 0.82), cl * 0.45 * uDawn * smoothstep(0.08, 0.16, e));

  // The breathing mountains.
  float detail = (noise(vec2(a * 42.0, 1.0)) - 0.5) * 0.012 + (noise(vec2(a * 110.0, 5.0)) - 0.5) * 0.005;
  float base = 0.052 + ridge(a) * 0.115;
  float top = base + detail;
  float px = fwidth(e) * 1.2;
  float body = smoothstep(top + px, top - px, e);
  float below = top - e;
  float cap = smoothstep(0.0, 0.004, 0.030 + (noise(vec2(a * 46.0 + below * 60.0, below * 55.0)) - 0.5) * 0.036 + (noise(vec2(a * 120.0 - below * 90.0, below * 90.0)) - 0.5) * 0.014 + ridge(a) * 0.018 - (base - e));
  vec3 rockN = mix(vec3(0.20, 0.25, 0.43), vec3(0.42, 0.50, 0.70), cap * 0.75);
  vec3 rockD = mix(vec3(0.60, 0.52, 0.66), vec3(1.0, 0.86, 0.80), cap);
  rockD = mix(rockD, rockD * vec3(0.80, 0.80, 0.95), smoothstep(-0.02, 0.02, dFdx(base) / max(fwidth(a), 1e-5) * 0.05));
  vec3 rock = mix(rockN, rockD, uDawn);
  rock += vec3(1.0, 0.75, 0.45) * exp(-below * 210.0) * exp(-abs(s.x) * 5.0) * 0.55 * uDawn;
  rock = mix(rock, uHorizon, smoothstep(top * 0.75, 0.0, e) * 0.85);
  c = mix(c, rock, body);
  // Nearer rounded hills with a fringe of firs.
  float hill = 0.018 + 0.016 * sin(a * 7.0 + 0.8) + 0.010 * sin(a * 17.0 + 2.0);
  float fir = abs(fract(a * 130.0) - 0.5) * 2.0;
  hill += (1.0 - fir) * 0.012 * step(0.35, noise(vec2(floor(a * 130.0 + 0.0) * 0.37, 9.0)));
  float hb = smoothstep(hill + px, hill - px, e);
  c = mix(c, mix(mix(vec3(0.17, 0.22, 0.38), vec3(0.55, 0.50, 0.68), uDawn), uHorizon, smoothstep(hill, -0.02, e)), hb);
  c += (hash(gl_FragCoord.xy) - 0.5) / 255.0;
  gl_FragColor = vec4(c, 1.0);
}`,tx=class{mesh;horizon=new G;sunDirection=new H(-.42,.42,-.35);target=new Float32Array(48);ridge=new Float32Array(48);constructor(){let e=new sl;e.setAttribute(`position`,new _c(new Float32Array([-1,-1,0,3,-1,0,-1,3,0]),3));let t=new ep({vertexShader:E8,fragmentShader:ex,uniforms:{uDawn:{value:0},uTime:{value:0},uRidge:{value:this.ridge},uHorizon:{value:this.horizon}},depthWrite:!1,toneMapped:!1});this.mesh=new mu(e,t),this.mesh.frustumCulled=!1,this.mesh.renderOrder=5,this.setSkyline([]),this.ridge.set(this.target)}setSkyline(e){let t=e.length<2||e.every(e=>!(e>.001));for(let n=0;n<48;n++){let r=n/47;if(t){this.target[n]=.34+.2*Math.sin(r*19)+.13*Math.sin(r*41+1);continue}let i=r*(e.length-1),a=Math.min(e.length-2,Math.floor(i)),o=e[a]??0,s=o+((e[a+1]??o)-o)*(i-a);this.target[n]=Number.isFinite(s)?Math.min(1,Math.max(0,s)):0}}update(e,t,n){let r=this.mesh.material.uniforms;r.uTime.value=e,r.uDawn.value=t;for(let e=0;e<48;e++)this.ridge[e]=y3(this.ridge[e],this.target[e],1.6,n)}dispose(){this.mesh.geometry.dispose(),this.mesh.material.dispose()}},nx=-.2,rx=1.3,ix=new G(`#ffb765`),ax=new G(`#4a5480`),ox=new G(`#ffd3a4`),sx=new G(`#9db8ff`),cx=new G(`#ffcf96`),lx={bramble:`hearth`,pip:`pantry`,mochi:`moon`,tofu:`quilt`,olive:`attic`};function ux(e,t,n){let r=e.attributes.position,i=_3(Math.round(t+45),0,90),a=_3(Math.round(n+38),0,60);return r.getY(a*91+i)}function dx(){return{night:1,timeS:0,frozen:!1,attending:null,roomOf:{},allAsleep:!1,lightsOut:null,result:null,guests:E4.map(e=>({id:e,phase:`awake`,room:lx[e],walk:1,sleepiness:0,uncurl:1,mirror:{smile:0,breath:0,eyesClosed:0,surprise:0},giggling:!1,gag:null,copy:null}))}}var fx=class{canvas;source;renderer;scene=new us;rig=new lb;shared=function(){let e=()=>Array.from({length:6},()=>new H),t=()=>Array.from({length:6},()=>new G(0,0,0));return{uNoise:{value:l8()},uLampPos:{value:e()},uLampCol:{value:t()},uFrontPos:{value:e()},uFrontCol:{value:t()},uAmbient:{value:t()},uEmit:{value:new Float32Array(6).fill(1)},uOccluder:{value:Array.from({length:6},()=>new ba(0,-50,0,.01))},uFirePos:{value:new H},uFireCol:{value:new G(0,0,0)},uHemiSky:{value:new G},uHemiGround:{value:new G},uRim:{value:new G},uGable:{value:new G},uUpperFloor:{value:2.56},uSparkle:{value:0}}}();sprites=new x8;snow=S8();sky=new tx;key=new oh(0xffffff,1);fog=new ls(4871296,27,58);rng=new C3(20261225);actors=new Map;list=[];blankets=new Map;keepsakes=new Map;statics=[];clay=h8(this.shared,{felt:5});stage=null;door=null;mobile=null;backdrop=null;fire=new H;smoke=new H;lamps=[];streetLamps=[];level=new Float32Array(6).fill(.8);roomGlow=new Float32Array(6);title=dx();yard=dx();study={phase:`ready`,running:!1,progress:0,remainingS:1500,round:1};play=null;studyThings=[];clockHand=null;handAngle=0;snowmen=[];lumps=[];extras=[];flying=[];freshYard=!0;finished=!1;snowballs=[];frame={time:0,dt:0,screen:`title`,reduced:!1,frozen:!1,camera:this.rig.camera.position};screen=`title`;settings={muted:!1,volume:1,reducedMotion:!1};snapshot=null;hover=null;time=0;dawn=0;dark=0;pulsePhase=0;emberAt=0;smokeAt=0;rattle=0;doorOpen=0;sparkle=0;lost=!1;disposed=!1;capturing=!1;shadowDawn=-1;width=1280;height=720;maxRatio=_3(window.devicePixelRatio||1,.75,1.25);ratio=this.maxRatio;slowFor=0;fastFor=0;fps=60;lastFrameMs=0;v=new H;w=new H;constructor(e,t){this.canvas=e,this.source=t,this.renderer=new Ty({canvas:e,antialias:!0,powerPreference:`high-performance`,alpha:!1}),this.renderer.toneMapping=4,this.renderer.toneMappingExposure=1,this.renderer.shadowMap.enabled=!0,this.renderer.shadowMap.type=1,this.renderer.shadowMap.autoUpdate=!1,this.renderer.info.autoReset=!1,this.scene.fog=this.fog,this.scene.add(this.sky.mesh,this.sprites.mesh,this.snow,this.key,this.key.target),this.key.castShadow=!0,this.key.shadow.mapSize.set(1024,1024);let n=this.key.shadow.camera;n.left=-13,n.right=13,n.top=11,n.bottom=-9,n.near=1,n.far=50,this.key.shadow.bias=-6e-4,this.key.shadow.normalBias=.05,this.key.shadow.radius=4,e.addEventListener(`webglcontextlost`,this.onLost),e.addEventListener(`webglcontextrestored`,this.onRestored),window.addEventListener(`pointermove`,this.onPointer,{passive:!0});let r=e.getBoundingClientRect();this.resize(r.width||window.innerWidth,r.height||window.innerHeight)}onLost=e=>{e.preventDefault(),this.lost=!0};onRestored=()=>{this.lost=!1,this.shadowDawn=-1};onPointer=e=>{this.rig.pointer(e.clientX/Math.max(1,window.innerWidth)*2-1,e.clientY/Math.max(1,window.innerHeight)*2-1)};async load(e){let t=await m3(this.source,t=>e(t*.9));if(!this.disposed){this.buildInn(t.inn),this.buildProps(t.props),this.buildStudy(t.study);for(let e of E4)this.buildGuest(e,t);e(.95),this.actors.forEach(e=>{e.rig.visible=!0}),await this.renderer.compileAsync(this.scene,this.rig.camera),this.actors.forEach(e=>e.hide()),e(1)}}solid(e,t=this.clay,n=!0){let r=new mu(e,t);return r.castShadow=n,r.receiveShadow=!0,this.scene.add(r),r}buildInn(e){e.updateWorldMatrix(!0,!0);let t=new Set,n=n=>{let r=e.getObjectByName(n);r.traverse(e=>t.add(e));let i=ob(r,r.matrixWorld.clone().invert()),a=this.solid(i,h8(this.shared,{felt:5}));return r.matrixWorld.decompose(a.position,a.quaternion,a.scale),a};this.door=n(`Door`),this.mobile=n(`Mobile`);let r=ob(e,new W,e=>!t.has(e));this.statics.push(this.solid(r)),this.stage=new T8(e,r,this.clay),this.fire.copy(w8(e,`FireAnchor`)),this.smoke.copy(w8(e,`Smoke`));let i=[`entry`,`hearth`,`pantry`,`moon`,`quilt`,`attic`].map(t=>w8(e,`Lamp_${t}`));this.lamps.push(...i);let a=this.stage.stairTop.y,o=this.shared;o.uUpperFloor.value=a,o.uFirePos.value.copy(this.fire).add(this.v.set(0,.22,.42));for(let e=0;e<6;e++){o.uLampPos.value[e].copy(i[e]).z+=.16;let t=e>=3?a:0;o.uFrontPos.value[e].set((e%3-1)*l3+.35,t+1.95,.75)}if(!this.stage.openings.doorway){let e=new yf(1.36,1.86),t=e.attributes.position.count,n=new Float32Array(t*4),r=new Float32Array(t*4);for(let i=0;i<t;i++){let t=e.attributes.position.getY(i)<0?1:.35;n.set([.02,.03,.07,1],i*4),r.set([.01*t,.015*t,.034*t,1],i*4)}e.setAttribute(`color`,new _c(n,4)),e.setAttribute(`surface`,new _c(r,4)),this.backdrop=this.solid(e,this.clay,!1),this.backdrop.position.set(this.stage.doorX,.96,this.door.position.z-.05)}sb(e)}buildProps(e){let t=t=>{let n=e.getObjectByName(t);return n.updateWorldMatrix(!0,!0),ob(n,n.matrixWorld.clone().invert())},n=function(e){let t=new yf(90,60,90,60);t.rotateX(-Math.PI/2);let n=t.attributes.position,r=n.count,i=new Float32Array(r*4),a=new Float32Array(r*4),o=e.next()*9;for(let e=0;e<r;e++){let t=n.getX(e),s=n.getZ(e)-8,c=Math.hypot(t/7.4,(s+1)/3.4),l=Math.sin(t*.42+o)*Math.cos(s*.5+1)*.28+Math.sin(t*.17+s*.23)*.5;n.setXYZ(e,t,nx+(s>1.5&&Math.abs(t+4)<8?.25:1)*l*X(1,2.4,c)*.6,e>=r-91?70:s);let u=.93+.05*Math.sin(t*1.3+s);i.set([.8*u,.87*u,.97*u,1],e*4),a.set([0,0,0,.9],e*4)}return t.setAttribute(`color`,new _c(i,4)),t.setAttribute(`surface`,new _c(a,4)),t.deleteAttribute(`uv`),t.computeVertexNormals(),t}(this.rng),r=this.solid(n,h8(this.shared,{felt:1.4}),!1);r.renderOrder=2,this.statics.push(r);let i=[],a=new Map,o=new es,s=(e,r,s,c=1,l=0,u=.05)=>{a.has(e)||a.set(e,t(e)),o.position.set(r,ux(n,r,s)-u,s),o.rotation.set(0,l,0),o.scale.setScalar(c),o.updateMatrix(),i.push({geometry:a.get(e),matrix:o.matrix.clone()})};for(let[e,t,n,r]of[[`Tree1`,-8.2,-3.4,1.7],[`Tree2`,-10.4,-1.2,1.6],[`Tree3`,-7.3,-.6,1.25],[`Tree1`,-12.6,-5,2],[`Tree2`,-9.6,-7,1.9],[`Tree1`,8.3,-3.2,1.75],[`Tree3`,7.4,-.3,1.4],[`Tree2`,10.2,-1.6,1.7],[`Tree1`,12.4,-4.8,2.1],[`Tree2`,9.4,-7.4,2],[`Tree3`,11.6,1.2,1.3],[`Tree1`,15.4,-3,1.9],[`Tree3`,-14.8,-2.2,1.7]])s(e,t,n,r,this.rng.range(0,h3));for(let[e,t]of[[-7.6,2],[7.7,2]])s(`LampPost`,e,t,1.12),this.streetLamps.push(new H(e,ux(n,e,t)+1.12*1.85,t));s(`Fence`,9.75,1.7,1,-.06),s(`Fence`,11.75,1.55,1,.1),s(`Fence`,-9.8,1.75,1,.05),s(`Fence`,-11.8,1.6,1,-.08);let c=this.solid(function(e){let t=0,n=0;for(let{geometry:r}of e)t+=r.attributes.position.count,n+=r.index.count;let r=new Float32Array(t*3),i=new Float32Array(t*3),a=new Uint16Array(t*4),o=new Uint16Array(t*4),s=new Uint32Array(n),c=0,l=0;for(let{geometry:t,matrix:n}of e){let e=t.clone().applyMatrix4(n);r.set(e.attributes.position.array,c*3),i.set(e.attributes.normal.array,c*3),a.set(e.attributes.color.array,c*4),o.set(e.attributes.surface.array,c*4);for(let t=0;t<e.index.count;t++)s[l++]=c+e.index.getX(t);c+=e.attributes.position.count,e.dispose()}let u=new sl;return u.setAttribute(`position`,new _c(r,3)),u.setAttribute(`normal`,new _c(i,3)),u.setAttribute(`color`,new _c(a,4,!0)),u.setAttribute(`surface`,new _c(o,4,!0)),u.setIndex(new _c(s,1)),u}(i));c.renderOrder=1,this.statics.push(c),a.forEach(e=>e.dispose());for(let e of e3){let n=this.solid(t(`Blanket_${e}`),h8(this.shared,{drape:!0,felt:7}),!1),r=this.stage.bed(e);n.position.copy(r),this.blankets.set(e,n)}for(let e of E4){let n=this.solid(t(c3[e]),this.clay,!1);n.visible=!1,this.keepsakes.set(e,n)}sb(e)}buildStudy(e){let t=t=>{let n=e.getObjectByName(t);return n.updateWorldMatrix(!0,!0),ob(n,n.matrixWorld.clone().invert())},n=(e,t,n,r=0)=>{let i=this.solid(e);return i.position.set(t,this.groundUnder(t,n)-.02,n),i.rotation.y=r,i.visible=!1,i},r=n(t(`StudyClock`),db.x,db.z,.12),i=e.getObjectByName(`ClockAnchor`).position,a=this.solid(t(`ClockHand`),this.clay,!1);r.add(a),a.position.copy(i),this.clockHand=a;let o=r.geometry.boundingBox;r.scale.setScalar(rx),r.position.y-=(o.max.y-o.min.y)*rx*.25,r.rotation.z=.12,this.studyThings.push(n(function(e,t){let n=[0,t,0],r=[];for(let i=1;i<=14;i++)for(let a=0;a<40;a++){let o=a/40*h3,s=i/14,c=1+.3*Math.cos(o-.5)+.07*Math.sin(o*3+1),l=(1-s*s)**2*(1+.12*Math.sin(o*2+s*5));n.push(Math.cos(o)*e*s*c,t*l-.05*s,Math.sin(o)*e*s*.8*c);let u=1+(i-1)*40+a,d=1+(i-1)*40+(a+1)%40;i===1?r.push(0,d,u):r.push(u-40,d,u,u-40,d-40,d)}let i=n.length/3,a=new Float32Array(i*4),o=new Float32Array(i*4);for(let e=0;e<i;e++)a.set([.8,.87,.97,1],e*4),o.set([0,0,0,.9],e*4);let s=new sl;return s.setAttribute(`position`,new _c(new Float32Array(n),3)),s.setAttribute(`color`,new _c(a,4)),s.setAttribute(`surface`,new _c(o,4)),s.setIndex(r),s.computeVertexNormals(),s}(1.35,.72),db.x+.05,db.z+.1),r,n(t(`Sled`),gb.x,gb.z,-.5),n(t(`SnowFort`),hb.x,hb.z,-.35));let s=o3.map(t);_b.forEach((e,t)=>{let r=[0,-.25,.3,-.4][t],i=s.map(t=>n(t,e.x,e.z,r));this.snowmen.push({parts:i,home:i[0].position.clone(),turn:r,build:new c8,snow:0,shadowed:-1,shadowedParts:0})});let c=t(`Snowball`);for(let e=0;e<3;e++)this.snowballs.push(n(c,0,0));for(let e=0;e<10;e++)this.lumps.push(n(c,0,0));for(let e of s.slice(3))this.extras.push(n(e,0,0));for(let e of[...this.snowballs,...this.lumps,...this.extras])e.castShadow=!1;sb(e)}buildGuest(e,t){let n=new g8(e,t[e],this.shared),r=null;if(e===`pip`){let e=ob(t.curl),n=e.boundingBox,i=(n.max.y-n.min.y)/2;e.translate(0,-(n.max.y+n.min.y)/2,-(n.max.z+n.min.z)/2),r={mesh:this.solid(e,h8(this.shared,{guest:!0,felt:9}),!1),radius:i},sb(t.curl)}n.mesh.castShadow=!1,this.scene.add(n.root,n.mesh);let i=new tb(e,n,this.stage,this.onEffect,r);this.actors.set(e,i),this.list.push(i)}onEffect=(e,t)=>{let n=t.position,r=t.rig.metrics.height,i=this.sprites;if(e===`snore`){let e=.03+r*.075;i.spawn(3,t.headWorld.x+r*.24,t.headWorld.y+r*.36,t.headWorld.z+.18,.09,.26,.05,2.7,e,.9,.86,.91,1,.95)}else e===`puff`?i.burst(2,7,n.x,n.y+r*.4,n.z+.2,.55,.12,.98,.9,.8):e===`dizzy`?i.burst(4,5,t.headWorld.x,t.headWorld.y+r*.35,t.headWorld.z+.1,.5,.08,1,.84,.4):n.z>.2&&i.burst(2,3,n.x,n.y+.04,n.z,.25,.08,.93,.96,1)};handle(e){for(let t of e)switch(t.type){case`knock`:this.rattle=1;break;case`caught`:this.actors.get(t.guest)?.cheer(.45);break;case`uncurled`:this.above(`pip`,5,5,.075,.95,.5,.5),this.actors.get(`pip`)?.cheer(1.2);break;case`gagSurvived`:this.above(`tofu`,4,5,.07,1,.84,.4);break;case`gagFailed`:this.actors.get(`tofu`)?.cheer(1.2);break;case`copyOk`:this.actors.get(`mochi`)?.cheer(1),this.above(`mochi`,4,4,.07,1,.84,.4);break;case`copyMiss`:this.actors.get(`mochi`)?.shakeHead();break;case`giggleSpread`:this.above(t.to,5,3,.06,1,.72,.45),this.actors.get(t.to)?.cheer(1);break;case`arrived`:this.above(t.guest,5,2,.06,.95,.55,.55);break;case`stirred`:this.actors.get(t.guest)?.cheer(1.1);break;case`innHop`:for(let e of this.list)e.present&&e.hop(1.7*(this.settings.reducedMotion?.4:1));break;case`chime`:this.sparkle=1}}above(e,t,n,r,i,a,o){let s=this.actors.get(e);s?.present&&this.sprites.burst(t,n,s.headWorld.x,s.headWorld.y+s.rig.metrics.height*.42,s.headWorld.z+.15,.42,r,i,a,o)}setScreen(e){if(e===this.screen)return;let t=e===`morning`||this.screen===`morning`||e===`snowday`||this.screen===`snowday`;this.screen=e;let n=e===`snowday`;this.play=n?new e8(Math.random()*1e9|0):null,this.study={phase:`ready`,running:!1,progress:0,remainingS:1500,round:1};for(let e of this.studyThings)e.visible=n;for(let e of this.snowmen){e.snow=0,e.build.clear();for(let t of e.parts)t.visible=!1}for(let e of[...this.snowballs,...this.lumps,...this.extras])e.visible=!1;this.flying=[],this.freshYard=!0,this.finished=!1,this.shadowDawn=-1,t&&this.rig.snap()}setSettings(e){this.settings={...e}}setSkyline(e){this.sky.setSkyline(e)}setStudy(e){e.phase===`ready`&&this.study.phase===`focus`&&(this.finished=this.study.progress>.97),e.phase!==`ready`&&(this.finished=!1),this.study={...e}}setHover(e){this.hover=e}render(e,t,n){if(this.disposed||this.lost||this.capturing||!this.stage||document.hidden)return;let r=performance.now();this.adapt(r-this.lastFrameMs),this.lastFrameMs=r;let i=_3(n,0,.05);this.time+=i;let a=this.screen===`night`||this.screen===`lightsOut`||this.screen===`morning`,o=this.play?this.playOutside(this.play,i):e&&a?e:this.animateTitle(t);this.snapshot=o;let s=this.frame;s.time=this.time,s.dt=i,s.screen=this.screen,s.reduced=this.settings.reducedMotion,s.frozen=o.frozen&&this.screen===`night`;let c=0;for(let e of o.guests)this.actors.has(e.id)&&c++;let l=0;for(let e of this.list){let t=null;for(let n of o.guests)n.id===e.id&&(t=n);let n=this.play?.mates.find(t=>t.id===e.id)??null;n&&e.lowerTo(this.groundUnder(n.x,n.z)),t?e.update(t,s,o.attending===e.id,l++,c,n):e.present&&e.hide()}this.play&&this.updateLoads(this.play,i),this.aim(o),this.rig.update(i,this.time,s.reduced),this.fog.near=Math.max(27,this.rig.camera.position.z+8),this.fog.far=this.fog.near+31,this.light(o,t,i),this.moveDoor(i),this.moveBlankets(o,i),this.decorate(t,i),this.draw()}playOutside(e,t){let{study:n}=this,r=this.rig.camera.position;e.camera.x=r.x,e.camera.z=r.z,this.updateSnowmen(e,t),e.update(t,n,this.settings.reducedMotion);for(let t of e.drain()){let n=this.actors.get(t.guest);t.type===`place`?this.release(e.mates.find(e=>e.id===t.guest),t.load):t.type===`thud`||t.type===`popOut`?(this.sprites.burst(2,t.type===`thud`?9:14,n.position.x,n.position.y+.25,n.position.z+.2,.75,.14,.96,.97,1),t.type===`popOut`&&this.above(t.guest,4,5,.07,1,.84,.4)):t.type===`cheer`?(n.cheer(.8),this.above(t.guest,5,2,.06,1,.6,.5)):(this.sprites.burst(2,6,n.position.x,n.position.y+n.rig.metrics.height*(t.type===`hit`?.7:.15),n.position.z+.15,.5,.1,.96,.97,1),t.type===`hit`&&n.cheer(1.3))}this.snowballs.forEach((n,r)=>{let i=e.balls[r];n.visible=i.live,n.position.set(i.x,i.y+nx,i.z),n.rotation.x+=t*9});let i=-(n.remainingS/3600)*h3;this.handAngle+=(i-this.handAngle)*(1-Math.exp(-7*t)),this.clockHand.rotation.z=this.handAngle;let a=this.yard;for(let t of a.guests){let n=e.mates.find(e=>e.id===t.id);t.room=null,t.uncurl=n.uncurl,t.mirror.smile=n.smile,t.mirror.surprise=n.surprise,t.mirror.breath=.5-.5*Math.cos(this.time*1.5+n.size*9),t.giggling=n.laughS>0&&!n.moving,t.gag=n.action===`copter`&&!n.moving?{index:0,t:n.t}:null}return a}showSnowman(e){let t=0;e.parts.forEach((n,r)=>{let i=n.geometry.boundingBox,a=r<3?X(t8[r],t8[r]+n8[r],e.snow):+!!e.build.placed.has(r);n.visible=a>.005;let o=pb*(r<3?Y(.3,1,Math.cbrt(a)):1);n.scale.setScalar(o),n.position.set(e.home.x,e.home.y+(r>0&&r<3?t-i.min.y*o:0),e.home.z),n.rotation.y=e.turn;let s=e.parts[r+1]?.geometry.boundingBox;r<2&&s&&(t=n.position.y-e.home.y+i.max.y*o-(i.max.y-s.min.y)*pb)}),(Math.abs(e.snow-e.shadowed)>.012||e.build.placed.size!==e.shadowedParts)&&(e.shadowed=e.snow,e.shadowedParts=e.build.placed.size,this.renderer.shadowMap.needsUpdate=!0)}updateSnowmen(e,t){let{study:n}=this,r=(n.round-1)%_b.length;if(e.need=null,n.phase!==`ready`||this.finished){let i=o8(n),a=s8(n),o=new Set(this.flying.filter(e=>!e.stuck).map(e=>e.load));for(let t of e.mates)t.holding!==null&&o.add(t.holding);this.snowmen.forEach((e,o)=>{let s=o<r||o===r&&n.phase!==`focus`,c=s?1:o===r?a:0;c===0&&(e.build.clear(),e.snow=0),this.freshYard&&(e.build.jump(c),e.snow=e.build.snow),c>0&&e.build.catchUp(c,i,s).length>0&&this.sprites.burst(2,8,e.home.x,e.home.y+1.5,e.home.z+.5,.4,.1,.96,.97,1),e.snow=Math.min(e.build.snow,e.snow+Math.max(.02,(e.build.snow-e.snow)*2.2)*t),this.showSnowman(e)}),n.phase===`focus`&&(e.need=this.snowmen[r].build.need(a,o),e.heft=function(e){return v3(Math.log(1500/Math.max(60,e))/Math.log(5))}(i)),this.freshYard=!1}e.setSnowmen(this.snowmen.filter(e=>e.snow>.01).length,r)}paws(e,t,n){let{height:r,body:i,head:a}=e.rig.metrics,o=t.holding===null||t.holding===`snow`?.12*t.bulk:.14;if(t.overhead)return n.set(e.headWorld.x,e.headWorld.y+(a.max.y-a.min.y)*.72+o*.82,e.headWorld.z);let s=i.max.z*.9+o*.55;return n.set(e.headWorld.x+Math.sin(e.yaw)*s,e.headWorld.y-r*.06,e.headWorld.z+Math.cos(e.yaw)*s)}updateLoads(e,t){let n=this.snowmen[(this.study.round-1)%_b.length];for(let e of this.lumps)e.visible=!1;for(let e of this.extras)e.visible=!1;let r=0,i=(e,t,n,i)=>{let a=e===`snow`?this.lumps[r++]:this.extras[e-3];if(!a)return;a.visible=!0,a.scale.setScalar(i),a.rotation.y=n;let o=e===`snow`?this.w.set(0,0,0):a.geometry.boundingBox.getCenter(this.w).multiplyScalar(i),s=o.x*Math.cos(n)+o.z*Math.sin(n),c=o.z*Math.cos(n)-o.x*Math.sin(n);a.position.set(t.x-s,t.y-o.y,t.z-c)};for(let t of e.mates){if(t.holding===null)continue;let e=this.actors.get(t.id),n=t.holding===`snow`?t.bulk:pb*.9,a=this.paws(e,t,this.v);if(t.action===`buried`){let o=.12*n,s=X(.03,Eb,t.t),c=e.rig.metrics.height,l=o<c*.36,u=this.w.set(t.x,this.groundUnder(t.x,t.z)+(l?c*.4+o*.7:o*.62),t.z-c*(l?.02:.24));a.lerp(u,s),a.y+=Math.sin(Math.PI*s)*.45;let d=+(t.t>.16),f=d*.035*Math.sin(this.time*17)*!this.settings.reducedMotion;i(`snow`,a,e.yaw,n),this.lumps[r-1]?.scale.set(n*(1+.22*d+f),n*(1-.2*d-f),n*(1+.15*d))}else i(t.holding,a,e.yaw,n)}for(let e of this.flying){e.t+=t/(e.stuck?5:.42);let r=v3(e.t);e.stuck?i(`snow`,e.to,e.yaw,e.size*(1-X(.35,1,r))+.01):(this.v.lerpVectors(e.from,e.to,r),this.v.y+=Math.sin(Math.PI*r)*.22,i(e.load,this.v,Y(e.yaw,n.turn,e.load===`snow`?0:r),Y(e.size,e.load===`snow`?e.size:pb,r)),e.t<1||(this.sprites.burst(2,5,e.to.x,e.to.y,e.to.z+.1,.35,.09,.96,.97,1),e.load===`snow`?(n.build.press(`snow`,s8(this.study)),e.stuck=!0,e.t=0):n.build.press(e.load,1)))}this.flying=this.flying.filter(e=>e.t<1)}release(e,t){let n=this.snowmen[(this.study.round-1)%_b.length],r=this.actors.get(e.id),i=this.paws(r,e,new H),a=t===`snow`?e.bulk:pb*.9,o=new H;if(t===`snow`){let e=n.snow<t8[1]?0:n.snow<t8[2]?1:2,t=n.parts[e],r=t.geometry.boundingBox,a=Math.max(t.scale.x,.45*pb),s=(r.max.x-r.min.x)/2*a,c=t.visible?t.position.y+(r.min.y+r.max.y)/2*a:n.home.y+s*.6,l=Math.atan2(i.x-n.home.x,i.z-n.home.z)+this.rng.range(-.5,.5),u=this.rng.range(.1,.9);o.set(n.home.x+Math.sin(l)*Math.cos(u)*s*.92,c+Math.sin(u)*s*.92,n.home.z+Math.cos(l)*Math.cos(u)*s*.92)}else{let e=n.parts[t].geometry.boundingBox.getCenter(o).multiplyScalar(pb);o.set(n.home.x+e.x*Math.cos(n.turn)+e.z*Math.sin(n.turn),n.home.y+e.y,n.home.z+e.z*Math.cos(n.turn)-e.x*Math.sin(n.turn))}this.flying.push({load:t,from:i,to:o,t:0,yaw:r.yaw,size:a,stuck:!1}),this.flying.length>7&&this.flying.shift()}animateTitle(e){let t=this.time,n=this.screen===`setup`&&e.source!==`none`&&e.tracking===`ok`,r=this.title;r.attending=this.screen===`setup`?`pip`:null;for(let i=0;i<r.guests.length;i++){let a=r.guests[i],o=(t/9+i*.37)%1,s=a.mirror;s.breath=n?e.breath.level:.5-.5*Math.cos(t*1.25+i*1.3),s.smile=n?e.smile:X(.05,.12,o)*(1-X(.55,.65,o)),s.eyesClosed=n&&e.eyesClosed?1:0,s.surprise=n?e.surprise:0}return r}aim(e){let t=this.width/this.height;if(this.screen===`morning`){this.rig.morning(t);return}if(this.screen===`snowday`){this.rig.study(t);return}let n=!1;for(let t of e.guests)(t.phase===`choosing`||t.phase===`walking`&&t.id===e.attending)&&(n=!0);let r=e.attending?this.actors.get(e.attending):void 0,i=!1,a=0;for(let t of e.guests)t.id===e.attending&&t.room&&(t.phase===`awake`||t.phase===`drowsy`||t.phase===`asleep`)&&(i=!0),t.id===e.attending&&(t.gag||t.copy)&&(a=t.gag?1:.4);if(r&&i&&!n&&this.screen!==`lightsOut`){let e=r.rig.metrics.head,n=_3(e.max.y-e.min.y,.3,.8),i=this.v.set(r.position.x,r.position.y+(e.max.y+e.min.y)/2,r.position.z),o=Math.round(r.position.x/l3)*l3;this.rig.close(i,n,t,o,a),this.screen===`setup`&&this.rig.shift(.31);return}let o=this.screen===`title`||this.screen===`consent`?X(1.35,1.7,t):0;this.rig.wide(t,0,Y(this.screen===`lightsOut`?.97:1,1.12,o));let s=!1;for(let t of e.guests)t.phase===`choosing`&&(s=!0);this.rig.shift(s&&this.screen===`night`?-.135*X(1.3,1.75,t):.165*o)}light(e,t,n){var r;let i=this.screen===`morning`||this.screen===`snowday`;this.dawn=y3(this.dawn,+!!i,i?.9:3,n),i&&this.dawn>.995&&(this.dawn=1);let a=this.dawn,o=this.screen===`lightsOut`?X(0,.25,e.lightsOut?.progress??0):0;this.dark=y3(this.dark,o,2.2,n);let s=this.shared;for(let e=0;e<6;e++)this.roomGlow[e]=e===0?.85:.72;for(let t of e.guests){if(!t.room||i)continue;let n=u3(t.room);t.phase===`asleep`?this.roomGlow[n]=.2:t.phase!==`walking`&&(this.roomGlow[n]=Y(1,.5,v3(t.sleepiness))+(e.attending===t.id?.06:0))}for(let e=0;e<6;e++){let t=(i?.5:this.roomGlow[e])*(1-this.dark*.9),r=this.level[e]=y3(this.level[e],t,1.5,n),a=r*(1+.012*Math.sin(this.time*7.3+e*2));s.uLampCol.value[e].copy(ix).multiplyScalar(2.5*a),s.uFrontCol.value[e].setRGB(1,.8,.6).multiplyScalar(.3+.85*r),s.uAmbient.value[e].setRGB(Y(.1,.27,r),Y(.13,.2,r),Y(.24,.17,r)),s.uEmit.value[e]=.05+.5*Math.min(1,r*1.1)}if(this.hover?.room){let e=.34+.08*Math.sin(this.time*4),t=s.uAmbient.value[u3(this.hover.room)];t.setRGB(t.r+e*1.2,t.g+e,t.b+e*.7)}let c=0;t.pulseBpm!==null&&(this.pulsePhase=(this.pulsePhase+n*t.pulseBpm/60)%1,c=(r=this.pulsePhase,Math.exp(-(((r-.08)/.055)**2))+Math.exp(-(((r-.3)/.07)**2))*.45));let l=this.settings.reducedMotion?1:1+.1*Math.sin(this.time*11.3)*Math.sin(this.time*7.1)+.05*Math.sin(this.time*23);this.fireLevel=(l+c*.4)*(1-this.dark*.72)*Y(1,.45,a),s.uFireCol.value.setRGB(1,.42,.13).multiplyScalar(2.4*this.fireLevel),s.uHemiSky.value.setRGB(Y(.115,.62,a),Y(.165,.58,a),Y(.36,.72,a)),s.uHemiGround.value.setRGB(Y(.075,.46,a),Y(.095,.38,a),Y(.19,.4,a)),s.uRim.value.setRGB(Y(.16,.75,a),Y(.23,.5,a),Y(.45,.32,a)),s.uGable.value.setRGB(1,.62,.32).multiplyScalar(3.2*(1-a*.85)*(1-this.dark*.6)),s.uSparkle.value=Y(.5,.9,a),this.key.color.copy(sx).lerp(cx,a),this.key.intensity=Y(1.05,2.7,a),this.key.position.set(Y(8,-14,a),Y(15,9,a),Y(14,11,a)),this.key.target.position.set(0,2,0),(Math.abs(this.dawn-this.shadowDawn)>.04||this.dawn===1&&this.shadowDawn!==1)&&(this.shadowDawn=this.dawn,this.key.updateMatrixWorld(),this.key.target.updateMatrixWorld(),this.renderer.shadowMap.needsUpdate=!0),this.fog.color.copy(ax).lerp(ox,a),this.sky.horizon.setRGB(Y(.29,1,a),Y(.33,.83,a),Y(.5,.64,a)),this.sky.update(this.time,a,n),this.snow.material.uniforms.uTime.value=this.time,this.snow.material.uniforms.uAmount.value=(this.settings.reducedMotion?.4:1)*Y(1,this.play?.7:.25,a);for(let e=0;e<6;e++)s.uOccluder.value[e].set(0,-50,0,.01);for(let e of this.list){if(!e.present||e.position.z>.1||e.position.z<-2.6)continue;let t=_3(Math.floor((e.position.x+l3*1.5)/l3),0,2)+(e.position.y>s.uUpperFloor.value-.4?3:0),n=e.rig.metrics.body,r=_3((n.max.x-n.min.x)*.5,.12,.45);s.uOccluder.value[t].set(e.position.x,e.position.y+r*1.05,e.position.z,r)}for(let e of this.list){let t=this.hover?.guest===e.id?.1+.03*Math.sin(this.time*5):0,r=e.rig.material.hover;r.setRGB(y3(r.r,t,12,n),y3(r.g,t*.8,12,n),y3(r.b,t*.45,12,n)),e.ball?.mesh.material.hover.copy(r)}}fireLevel=1;moveDoor(e){let t=0;for(let e of this.list){let n=e.enterProgress;n!==0&&(t=Math.max(t,X(-.28,-.02,n)*(1-X(.72,.98,n))))}this.doorOpen=y3(this.doorOpen,t,9,e),this.rattle=Math.max(0,this.rattle-e*1.4);let n=Math.sin(this.rattle*60)*.02*this.rattle,r=this.door;r.rotation.y=-1.75*this.doorOpen-Math.abs(n);let i=this.hover?.door?.12:this.rattle*.05,a=r.material.hover;a.setRGB(y3(a.r,i,12,e),y3(a.g,i*.8,12,e),y3(a.b,i*.45,12,e)),this.backdrop&&(this.backdrop.visible=this.doorOpen>.01);let o=this.mobile;o.rotation.y=Math.sin(this.time*.35)*.5,o.rotation.z=Math.sin(this.time*.9)*.03}cover=new Map;moveBlankets(e,t){for(let[n,r]of this.blankets){let i=null;if(this.screen!==`morning`)for(let t of e.guests)t.room===n&&t.phase!==`walking`&&(i=this.actors.get(t.id)??null);let a=i?i.sleep:0,o=y3(this.cover.get(n)??0,a,3.5,t);this.cover.set(n,o);let s=this.stage.bed(n),c=o*o*(3-2*o),l=Y(1,3.1,c);r.scale.set(1,1,l),r.position.set(s.x,s.y+.02,s.z+Y(.6,.36,c));let u=r.material.drape;if(i&&!i.isBall){let e=i.rig.metrics,t=e.height,n=(e.body.max.x-e.body.min.x)*.5;u.centre.set(0,Y(.01,-.12,v3((t-.55)/.7)),(s.z+t*.1-r.position.z)/l,c),u.radii.set(n*1.25+.05,(e.body.max.y-e.body.min.y)*.62+this.breathOf(i)*.05*t,t*.5/l)}else u.centre.w=0}}breathOf(e){return e.inhale}decorate(e,t){let n=this.sprites,r=this.time,i=this.dawn;n.begin(r),this.rig.closeness;for(let e=0;e<6;e++){let t=this.lamps[e],r=this.level[e];n.put(0,t.x,t.y,t.z+.1,.62,1,.66,.3,.34*r*(1-i*.6)),n.put(0,t.x,t.y,t.z+.1,1.5,1,.55,.22,.12*r*(1-i*.6))}for(let e of this.streetLamps)n.put(0,e.x,e.y,e.z,.75,1,.76,.42,.5*(1-i*.75)),n.put(0,e.x,e.y,e.z,2.6,1,.6,.28,.16*(1-i*.75));let a=this.fire,o=v3(this.fireLevel);if(o>.03){let e=.3*(.55+.45*o);n.put(1,a.x-.13,a.y+e*.62,a.z+.1,e*.72,1,1,1,o,.06,.2,.05),n.put(1,a.x+.14,a.y+e*.58,a.z+.11,e*.66,1,1,1,o,-.08,.6,.06),n.put(1,a.x,a.y+e*.9,a.z+.13,e,1,1,1,o,0,.9,.08)}if(n.put(0,a.x,a.y+.1,a.z+.3,.85,1,.42,.13,.36*this.fireLevel),this.emberAt-=t,this.emberAt<0&&(this.emberAt=this.rng.range(.25,.7)/(.35+this.fireLevel),n.spawn(0,a.x+this.rng.range(-.2,.2),a.y+.1,a.z+.2,this.rng.range(-.08,.08),this.rng.range(.4,.7),.08,this.rng.range(.7,1.4),.035,-.4,1,.62,.22,1)),this.smokeAt-=t,this.smokeAt<0){this.smokeAt=.55;let e=Y(.52,.95,i);n.spawn(2,this.smoke.x+this.rng.range(-.06,.06),this.smoke.y+.05,this.smoke.z,.22,.62,.02,5.2,.2,2.4,e,Y(.57,.86,i),Y(.74,.84,i),.3)}this.sparkle>0&&(this.sparkle-=t*.5,this.rng.next()<.35&&n.spawn(4,this.rng.range(-5,5),this.rng.range(.5,5),.3,0,.3,0,1.4,.08,.2,1,.88,.5,.9));let s=this.screen===`morning`;if(this.play)for(let e of this.play.mates){let t=this.actors.get(e.id).rig.metrics.height;n.put(6,e.x+.1,this.groundUnder(e.x,e.z)+.03,e.z,t*(.56-Math.min(.16,e.lift*.3)),.3,.26,.44,.75,0,0,0)}let c=0;for(let e of this.list){let t=this.keepsakes.get(e.id);if(t.visible=s&&e.present&&(this.snapshot?.result?.keepsakes.includes(e.id)??!1),s&&e.present){let i=this.groundUnder(e.position.x,e.position.z);if(e.lowerTo(i),n.put(6,e.position.x+.12,i+.03,e.position.z,e.rig.metrics.height*.58,.3,.26,.44,.8,0,0,0),t.visible){let i=e.position.x+.48,a=e.position.z+.62;t.position.set(i,this.groundUnder(i,a)+.01,a),t.rotation.y=.35*Math.sin(r*.8+c),n.put(6,i,t.position.y+.02,a,.24,.3,.26,.44,.4,0,0,0)}c++}else!s&&!this.play&&e.present&&e.walking&&e.position.z>.15&&n.put(6,e.position.x,e.position.y+.03,e.position.z,e.rig.metrics.height*.4,.05,.07,.16,.45,0,0,0)}n.end(t)}groundUnder(e,t){let n=this.statics[1].geometry,r=Math.floor(e),i=Math.floor(t),a=e-r,o=t-i;return Y(Y(ux(n,r,i),ux(n,r+1,i),a),Y(ux(n,r,i+1),ux(n,r+1,i+1),a),o)}draw(){this.renderer.info.reset(),this.renderer.render(this.scene,this.rig.camera)}toScreen(e){return e.project(this.rig.camera),e.x=(e.x*.5+.5)*this.width,e.y=(-e.y*.5+.5)*this.height,e}pick(e,t){if(!this.stage||this.play)return null;let n=null,r=1/0;for(let i of this.list){if(!i.present||i.position.z<-2.4)continue;let a=i.isBall?i.rig.metrics.height*.7:i.rig.metrics.height,o=this.v.set(i.position.x,i.position.y+a*.5,i.position.z),s=o.distanceTo(this.rig.camera.position);this.toScreen(o);let c=Math.max(20,a*.56/s/Math.tan(this.rig.camera.fov*Math.PI/360)*this.height*.5);Math.hypot((e-o.x)/(c*.85),(t-o.y)/c)<1&&s<r&&(r=s,n=i.id)}if(n)return{guest:n};let i=this.rig.camera.position,a=this.w.set(e/this.width*2-1,-(t/this.height)*2+1,.5).unproject(this.rig.camera).sub(i),o=(-.6-i.z)/a.z;if(!(o>0))return null;let s=i.x+a.x*o,c=i.y+a.y*o,l=this.shared.uUpperFloor.value;if(Math.abs(s)>5.04||c<-.1||c>l*2)return null;let u=_3(Math.floor(s/l3+1.5),0,2)+(c>l?3:0);if(u===0)return{door:!0};for(let e of e3)if(u3(e)===u)return{room:e};return null}anchor(e){if(!this.stage)return null;let t=this.v;if(`guest`in e){let n=this.actors.get(e.guest);if(!n?.present)return null;let r=n.isBall?n.rig.metrics.height*.75:n.rig.metrics.height;t.set(n.position.x,n.position.y+r*1.06,n.position.z)}else if(`room`in e){let n=u3(e.room);t.set((n%3-1)*l3,(n>=3?this.shared.uUpperFloor.value:0)+2.1,0)}else t.set(this.stage.doorX,2.15,-2.2);return this.toScreen(t),t.z>1||t.x<0||t.y<0||t.x>this.width||t.y>this.height?null:{x:t.x,y:t.y}}async capturePostcard(e){if(this.lost||!this.stage)throw Error(`The picture could not be taken because the 3D view is not running.`);let t=1600,n=document.createElement(`canvas`);n.width=t,n.height=1e3;let r=n.getContext(`2d`);if(!r)throw Error(`This browser could not create the postcard.`);await document.fonts?.load(`600 54px "Fredoka Variable"`).catch(()=>void 0);let{width:i,height:a}=this;this.capturing=!0;try{this.renderer.setPixelRatio(1),this.renderer.setSize(t,1e3,!1),this.rig.resize(t,1e3),this.snow.material.uniforms.uHeight.value=1e3,this.draw(),r.drawImage(this.renderer.domElement,0,0,t,1e3)}finally{this.capturing=!1,this.resize(i,a),this.draw()}let o=r.createLinearGradient(0,790,0,1e3);o.addColorStop(0,`rgba(38,28,62,0)`),o.addColorStop(1,`rgba(38,28,62,0.62)`),r.fillStyle=o,r.fillRect(0,790,t,210),r.strokeStyle=`#fbebd3`,r.lineWidth=26,r.strokeRect(13,13,1574,974),r.fillStyle=`#fff4e0`,r.textAlign=`center`,r.textBaseline=`alphabetic`;let s=58;do r.font=`600 ${s}px "Fredoka Variable", Fredoka, "Trebuchet MS", sans-serif`;while(r.measureText(e).width>1420&&--s>24);r.shadowColor=`rgba(30,20,50,0.55)`,r.shadowBlur=14,r.fillText(e,t/2,934);let c=await new Promise(e=>n.toBlob(e,`image/png`));if(!c)throw Error(`This browser could not save the postcard.`);return new Uint8Array(await c.arrayBuffer())}resize(e,t){this.width=Math.max(1,e),this.height=Math.max(1,t),this.renderer.setPixelRatio(this.ratio),this.renderer.setSize(this.width,this.height,!1),this.rig.resize(this.width,this.height),this.snow.material.uniforms.uHeight.value=this.renderer.domElement.height}adapt(e){e<=0||e>250||(this.fps=Y(this.fps,1e3/e,.05),this.slowFor=e>20?this.slowFor+e:Math.max(0,this.slowFor-e*.5),this.fastFor=e<17.5?this.fastFor+e:0,this.slowFor>1e3&&this.ratio>.75?(this.ratio=Math.max(.75,this.ratio-.125),this.slowFor=0,this.fastFor=-2e4,this.resize(this.width,this.height)):this.fastFor>8e3&&this.ratio<this.maxRatio&&(this.ratio=Math.min(this.maxRatio,this.ratio+.125),this.fastFor=-2e4,this.resize(this.width,this.height)))}stats(){let e=this.renderer.info.render;return{fps:Math.round(this.fps),drawCalls:e.calls,triangles:e.triangles,pixelRatio:this.renderer.getPixelRatio()}}get debug(){return{stage:this.stage,actors:this.actors,camera:this.rig}}dispose(){if(!this.disposed){this.disposed=!0,this.canvas.removeEventListener(`webglcontextlost`,this.onLost),this.canvas.removeEventListener(`webglcontextrestored`,this.onRestored),window.removeEventListener(`pointermove`,this.onPointer),this.scene.traverse(e=>{e instanceof mu&&(e.geometry.dispose(),e.material.dispose())});for(let e of this.list)e.rig.dispose();this.sprites.dispose(),this.snow.geometry.dispose(),this.snow.material.dispose(),this.sky.dispose(),this.shared.uNoise.value.dispose(),this.key.dispose(),this.scene.clear(),this.renderer.dispose()}}},px={moon:[`quilt`],quilt:[`moon`,`attic`,`hearth`],attic:[`quilt`,`pantry`],hearth:[`quilt`,`pantry`],pantry:[`hearth`,`attic`]},mx={1:[`pip`,`bramble`,`olive`],2:[`bramble`,`tofu`,`pip`,`olive`],3:[`tofu`,`olive`,`mochi`,`bramble`,`pip`]},Z={phase:{drowsyAt:.6,awakeBelow:.45,stirredTo:.78},arrivals:{firstKnockS:1.2,nextKnockS:2.2,impatientS:45,maxWideAwake:2,knockAgainS:6,walkS:{hearth:2.4,pantry:2.8,quilt:3.4,moon:3.8,attic:4.2},refocusS:2.4,refocusFromNobodyS:6},nightPace:{1:.7,2:.94,3:.97},breath:{perSecond:.023,maxCreditS:8,rushedFactor:.5,share:{pip:1,bramble:1,olive:.25,tofu:.2,mochi:.2}},pip:{minSmile:.12,fullSmile:.45,uncurlS:4,uncurledSleepiness:.4,uncurlPerBreathS:.012,neighbourUncurl:.12},falseEnding:{laterChance:.6,bramble:{at:.86,to:.66},olive:{at:.95,to:.68}},bramble:{smileLoss:.03,smileLossMaxS:6},olive:{blinkGain:.055,minGapS:.5,lazyGapS:1.4,blinkCap:.8,closedEarly:.05,closedLate:.1,stareAfterS:6,stareLoss:.01,notch:.2},tofu:{durationS:[4.5,5.5,6.5],gain:[.3,.32,.4],pauseMinS:1.6,pauseMaxS:3.4,straightFaceS:.4,composeMaxS:5,graceS:.7,smileLimit:.35,smileHoldS:.2,talkHoldS:.6,laughS:2,easierLimit:.08,easierS:.6,failsUntilTired:4,rememberMinS:12,rememberMaxS:18},mochi:{showS:[1.6,1.4,1.2,1,1.5],turnS:{smile:6,blink:6,breath:10,eyesClosed:7},cheerS:1.1,teaseS:1.3,gain:[.18,.18,.18,.18,.4],smileLevel:.22,smileHoldS:.4,blinkDelayS:.35,breathRise:.4,closedS:1.2,missesUntilSwap:2,missesUntilMercy:4},giggle:{broadSmile:.6,rearmBelow:.4,spreadAfterS:1,spreadUntilS:5,staggerS:.45,lastsS:2.6,passOnAfterS:1.1,maxDepth:3,immuneS:8,loss:.1,lossDecay:.8,stirExposureS:1.6,exposureDecay:.5,maxStirs:2,stirGiggleS:1.4,dreamS:1.2},cosy:{attended:.012,unattended:.004,unattendedCap:.58,stepGuestCap:.94,settle:.007,settleQuietS:5},patience:{afterS:45,lullS:11,rate:.01,growth:6e-4,max:.03},yawn:{afterS:5,lastsS:1.8},hop:{surprise:.6,rearmBelow:.3,cooldownS:8},lightsOut:{closedS:4,reopenDecay:.5,unreadGraceS:5,readGraceS:14,unaidedS:6,openHoldS:.25,unreadMorningS:2.2,longestWaitS:15},stars:{goodNeighbours:{1:2,2:2,3:3},strayGiggles:{1:1,2:1,3:2}},mirror:{tauS:.055,neighbour:.35,blinkS:.18,waitingBreath:.2}},Q=.03333333333333333,hx=e=>e>0?e<1?e:1:0,gx=(e,t,n)=>hx((e-t)/(n-t)),_x={pip:3.1,bramble:5.6,olive:4.4,tofu:3.5,mochi:3.8},vx={night:1,timeS:0,frozen:!1,guests:[],attending:null,roomOf:{},allAsleep:!1,lightsOut:null,result:null};function yx(e,t){return t.breath.ready||e.phase!==`awake`&&e.phase!==`drowsy`?!1:e.id===`pip`?e.uncurl>=1:e.id===`bramble`||e.copy?.stage===`turn`&&e.copy.sequence[e.copy.step]===`breath`}var bx=class{snapshot=vx;n=null;out=[];frozen=!1;broadS=0;broadArmed=!0;talkS=0;sinceBreathS=99;blinkS=0;eyesEverRead=!1;hopArmed=!0;hopWaitS=0;resumeS=0;dispatch(e){if(e.type===`startNight`){let t=f(Math.imul(e.seed|0,31)+e.night);this.n={id:e.night,rng:t,timeS:0,guests:mx[e.night].map(n=>{let r=function(e,t){let n=null;if(e===`mochi`){let e=[`smile`,`blink`,`breath`];for(let n=e.length-1;n>0;n--){let r=Math.floor(t()*(n+1));[e[n],e[r]]=[e[r],e[n]]}n={sequence:[...e,e[t()<.5?0:1],`eyesClosed`],step:0,stage:`show`,timer:-1,holdS:0,lowBreath:1,misses:0}}return{id:e,phase:`away`,room:null,walkS:0,sleepiness:0,uncurl:e===`pip`?0:1,attendedS:0,lullS:0,rememberS:Z.tofu.rememberMinS,yawnS:0,beats:0,giggleS:0,giggleDepth:0,passOnS:0,immuneS:0,giggles:0,quietS:99,exposureS:0,stirs:0,besideSleeper:null,sinceBlinkS:0,best:0,fakeOut:!1,closedS:0,gag:e===`tofu`?{index:0,stage:`pause`,timer:1.2,straightS:0,smileS:0,fails:0}:null,copy:n,idle:t(),mirror:{smile:0,breath:.3,eyesClosed:0,surprise:0}}}(n,t);return r.fakeOut=(n===`bramble`||n===`olive`)&&(e.night===1||t()<Z.falseEnding.laterChance),r}),arrived:0,knockTimer:Z.arrivals.firstKnockS,knockAgainS:0,sinceArrivalS:0,attending:null,wantAttend:null,refocusS:0,strayGiggles:0,dullS:0,allAsleep:!1,lightsOut:null,result:null},this.out=[],this.broadS=this.talkS=this.blinkS=this.hopWaitS=this.resumeS=0,this.sinceBreathS=99,this.broadArmed=this.hopArmed=!0,this.eyesEverRead=!1,this.frozen=!1,this.publish();return}let t=this.n;if(t&&!t.result){if(e.type===`openDoor`){let e=t.guests.find(e=>e.phase===`knocking`);e&&(e.phase=`choosing`)}else if(e.type===`assignRoom`){let n=t.guests.find(t=>t.id===e.guest);n&&(n.phase===`choosing`||n.phase===`knocking`)&&px[e.room]&&!t.guests.some(t=>t.room===e.room)&&(n.room=e.room,n.phase=`walking`,n.walkS=0,this.out.push({type:`roomAssigned`,guest:n.id,room:e.room}))}else e.type===`attend`?this.attend(t,e.guest):t.allAsleep&&!t.lightsOut&&(t.lightsOut={progress:0,chimed:!1,timeS:0,openS:0,chimedS:0,sawClosed:!1},t.attending=null);this.publish()}}step(e,t){let n=this.n;if(n){let r=this.frozen,i=e.tracking===`ok`;this.frozen=!i&&!n.lightsOut,i||(this.broadS=this.talkS=this.blinkS=0),this.frozen||n.result||(r&&(this.resumeS=.8),n.timeS+=Q,i&&this.sense(n,e,t),n.lightsOut?this.lightsOut(n,e):n.allAsleep||this.play(n,e,t)),this.reflect(n,e),this.publish()}let r=this.out;return this.out=[],r}sense(e,t,n){this.resumeS=Math.max(0,this.resumeS-Q),this.blinkS=Math.max(0,this.blinkS-Q),this.sinceBreathS+=Q,n.some(e=>e.type===`blink`)&&(this.blinkS=Z.mirror.blinkS,this.eyesEverRead=!0),t.eyesClosed&&(this.eyesEverRead=!0);let r=hx(t.smile);r>=Z.giggle.broadSmile?this.broadS+=Q:r<Z.giggle.rearmBelow&&(this.broadS=0),this.talkS=t.talking?this.talkS+Q:0;let i=hx(t.surprise);if(this.hopWaitS=Math.max(0,this.hopWaitS-Q),i<Z.hop.rearmBelow&&(this.hopArmed=!0),i>=Z.hop.surprise&&this.hopArmed&&this.hopWaitS===0&&!e.lightsOut){this.hopArmed=!1,this.hopWaitS=Z.hop.cooldownS,this.out.push({type:`innHop`});for(let t of e.guests)t.giggleS>0&&t.gag?.stage!==`laughing`&&(t.giggleS=0,t.passOnS=0),t.exposureS=0}}get spreading(){return this.broadS>Z.giggle.spreadAfterS&&this.broadS<Z.giggle.spreadUntilS}play(e,t,n){this.arrivals(e);for(let t of e.guests)t.sinceBlinkS+=Q,t.quietS+=Q,t.immuneS=Math.max(0,t.immuneS-Q);let r=e.attending?this.guest(e,e.attending):null;r&&(r.phase===`awake`||r.phase===`drowsy`)&&(r.attendedS+=Q,this.breathe(e,r,t,n),r.id===`pip`?this.pip(r,t):r.id===`bramble`?this.bramble(r):r.id===`olive`?this.olive(e,r,t,n):r.id===`tofu`?this.tofu(e,r,t):this.mochi(r,t,n),this.patience(r),this.falseEnding(r));for(let e of n)e.type===`breath`&&(this.sinceBreathS=0);let i=e.guests.find(e=>e.gag&&e.gag.stage!==`done`);if(i&&i!==r&&(i.phase===`awake`||i.phase===`drowsy`)&&this.rememberJoke(e,i),this.contagion(e,r),this.cosiness(e),this.phases(e),this.refocus(e,r),this.yawn(e,r),e.guests.every(e=>e.phase===`asleep`)){e.allAsleep=!0;for(let t of e.guests)t.giggleS=0;this.out.push({type:`allAsleep`})}}arrivals(e){e.sinceArrivalS+=Q;let t=e.guests.find(e=>e.phase===`knocking`||e.phase===`choosing`||e.phase===`walking`);if(t){if(t.phase===`knocking`)e.knockAgainS-=Q,e.knockAgainS<=0&&this.knock(e,t);else if(t.phase===`walking`&&t.room&&(t.walkS+=Q,t.walkS>=Z.arrivals.walkS[t.room])){t.phase=`awake`,e.arrived++,e.sinceArrivalS=0,e.knockTimer=Z.arrivals.nextKnockS,this.out.push({type:`arrived`,guest:t.id,room:t.room});let n=e.attending?this.guest(e,e.attending):null;e.wantAttend!==t.id&&n&&n.phase!==`asleep`||this.attend(e,t.id)}return}let n=e.guests[e.arrived];if(!n||n.phase!==`away`)return;let r=e.guests[e.arrived-1],i=!r||r.phase===`drowsy`||r.phase===`asleep`,a=e.guests.filter(e=>e.phase===`awake`).length;(i||e.sinceArrivalS>Z.arrivals.impatientS&&a<Z.arrivals.maxWideAwake)&&(e.knockTimer-=Q,e.knockTimer<=0&&this.knock(e,n))}knock(e,t){t.phase=`knocking`,e.knockAgainS=Z.arrivals.knockAgainS,this.out.push({type:`knock`,guest:t.id})}attend(e,t){if(e.lightsOut)return;if(e.wantAttend=null,t!==null){let n=e.guests.find(e=>e.id===t);if(!n)return;if(n.phase===`walking`){e.wantAttend=t;return}if(n.phase!==`awake`&&n.phase!==`drowsy`&&n.phase!==`asleep`)return}if(e.attending===t)return;let n=e.attending?this.guest(e,e.attending):null;n?.gag&&n.gag.stage===`running`&&(n.gag.stage=`pause`,n.gag.timer=1),n?.copy&&n.copy.stage===`turn`&&(n.copy.stage=`show`,n.copy.timer=-1),e.attending=t,e.refocusS=0,this.broadS=0}refocus(e,t){if(t&&t.phase!==`asleep`){e.refocusS=0;return}if(e.refocusS+=Q,e.refocusS<(t?Z.arrivals.refocusS:Z.arrivals.refocusFromNobodyS))return;let n=e.guests.find(e=>e.phase===`awake`)??e.guests.find(e=>e.phase===`drowsy`);n&&this.attend(e,n.id)}breathe(e,t,n,r){if(n.breath.ready)for(let n of r){if(n.type!==`breath`)continue;let r=Math.min(Math.max(0,n.durationMs/1e3||0),Z.breath.maxCreditS,this.sinceBreathS+.5),i=Z.breath.rushedFactor+(1-Z.breath.rushedFactor)*hx(n.pace);t.uncurl<1?this.uncurl(t,r*i*Z.pip.uncurlPerBreathS):this.addSleep(t,r*i*Z.breath.perSecond*Z.breath.share[t.id]*Z.nightPace[e.id]),this.caught(t,`breath`)}}pip(e,t){e.uncurl>=1||t.smile<Z.pip.minSmile||(this.uncurl(e,hx(t.smile/Z.pip.fullSmile)*Q/Z.pip.uncurlS),e.uncurl<1&&Math.floor(e.uncurl*4)>e.beats&&(e.beats=Math.floor(e.uncurl*4),this.caught(e,`smile`)))}uncurl(e,t){e.uncurl>=1||(e.uncurl=hx(e.uncurl+t),e.uncurl>.9999&&(e.uncurl=1,this.out.push({type:`uncurled`})),e.sleepiness=Math.max(e.sleepiness,e.uncurl*Z.pip.uncurledSleepiness))}bramble(e){this.broadS>.3&&this.broadS<Z.bramble.smileLossMaxS&&(e.sleepiness=hx(e.sleepiness-Z.bramble.smileLoss*Q))}olive(e,t,n,r){let i=Z.olive;if(r.some(e=>e.type===`blink`)&&t.sinceBlinkS>=i.minGapS){let n=.5+.5*gx(t.sinceBlinkS,i.minGapS,i.lazyGapS);t.sinceBlinkS=0,t.sleepiness<i.blinkCap&&(t.sleepiness=Math.min(i.blinkCap,t.sleepiness+i.blinkGain*n*Z.nightPace[e.id])),this.caught(t,`blink`)}if(n.eyesClosed){t.sinceBlinkS=0;let e=Math.floor(t.closedS);t.closedS+=Q,Math.floor(t.closedS)>e&&this.caught(t,`eyesClosed`),this.addSleep(t,(t.sleepiness>=i.blinkCap-1e-6?i.closedLate:i.closedEarly)*Q)}else if(t.closedS=0,this.eyesEverRead&&t.sinceBlinkS>i.stareAfterS){let e=Math.floor(t.best/i.notch+1e-6)*i.notch;t.sleepiness>e&&(t.sleepiness=Math.max(e,t.sleepiness-i.stareLoss*Q))}t.best=Math.max(t.best,t.sleepiness)}tofu(e,t,n){let r=t.gag,i=Z.tofu;if(r.stage===`done`)return;if(r.timer-=Q,r.stage===`laughing`){if(r.timer>0)return;r.fails>=i.failsUntilTired?this.gagDone(e,t,r):this.gagPause(e,r);return}let a=i.smileLimit+r.fails*i.easierLimit,o=n.smile>=a;if(r.stage===`pause`){r.straightS=o||n.talking?0:r.straightS+Q,r.timer<=0&&(r.straightS>=i.straightFaceS||r.timer<-i.composeMaxS)&&(r.stage=`running`,r.timer=this.gagLength(r),r.smileS=0,this.out.push({type:`gagStart`,index:r.index}));return}let s=this.gagLength(r)-r.timer<i.graceS||this.resumeS>0;r.smileS=o&&!s?r.smileS+Q:0,r.smileS>=i.smileHoldS||!s&&this.talkS>=i.talkHoldS?(r.fails++,this.out.push({type:`gagFailed`,index:r.index}),t.giggleS=i.laughS,t.giggleDepth=0,t.passOnS=.8,r.stage=`laughing`,r.timer=i.laughS):r.timer<=0&&this.gagDone(e,t,r)}rememberJoke(e,t){t.rememberS-=Q,t.rememberS>0||(t.rememberS=Z.tofu.rememberMinS+e.rng()*(Z.tofu.rememberMaxS-Z.tofu.rememberMinS),t.giggleS=Z.tofu.laughS,t.giggleDepth=0,t.passOnS=.8)}gagLength(e){return Math.max(2,Z.tofu.durationS[e.index]-e.fails*Z.tofu.easierS)}gagPause(e,t){t.stage=`pause`,t.straightS=0,t.timer=Z.tofu.pauseMinS+e.rng()*(Z.tofu.pauseMaxS-Z.tofu.pauseMinS)}gagDone(e,t,n){this.out.push({type:`gagSurvived`,index:n.index}),t.lullS=0,t.sleepiness=hx(t.sleepiness+Z.tofu.gain[n.index]),n.fails=0,n.index===2?(n.stage=`done`,t.sleepiness=1,t.giggleS=0):(n.index++,this.gagPause(e,n))}mochi(e,t,n){let r=e.copy,i=Z.mochi;if(r.stage===`done`)return;r.timer===-1&&this.showFace(r,t),r.timer-=Q;let a=r.sequence[r.step];if(r.stage!==`turn`){if(r.timer>0)return;r.stage===`show`?(r.stage=`turn`,r.timer=i.turnS[a],r.holdS=0,r.lowBreath=1):(r.stage=`show`,r.timer=-1);return}let o=i.turnS[a]-r.timer;r.lowBreath=Math.min(r.lowBreath,hx(t.breath.level));let s=!1;if(a===`smile`?(r.holdS=t.smile>=i.smileLevel?r.holdS+Q:0,s=r.holdS>=i.smileHoldS):a===`eyesClosed`?(r.holdS=t.eyesClosed?r.holdS+Q:0,s=r.holdS>=i.closedS):s=a===`blink`?o>=i.blinkDelayS&&n.some(e=>e.type===`blink`):t.breath.ready&&(t.breath.phase===`inhale`&&t.breath.level-r.lowBreath>=i.breathRise||o>1.2&&n.some(e=>e.type===`breath`)),!s&&r.timer<=0){if(this.out.push({type:`copyMiss`,step:r.step}),r.misses++,r.misses<i.missesUntilMercy){r.misses%i.missesUntilSwap===0&&(r.sequence[r.step]=this.easierFace(a,t)),e.giggleS=i.teaseS,e.giggleDepth=0,e.passOnS=.8,r.stage=`tease`,r.timer=i.teaseS;return}s=!0}else s&&this.caught(e,a);s&&(this.out.push({type:`copyOk`,step:r.step}),e.lullS=0,e.sleepiness=hx(e.sleepiness+i.gain[r.step]),r.misses=0,r.step===r.sequence.length-1?(r.stage=`done`,e.sleepiness=1):(r.step++,r.stage=`cheer`,r.timer=i.cheerS))}showFace(e,t){e.sequence[e.step]===`breath`&&!t.breath.ready&&(e.sequence[e.step]=`blink`),e.stage=`show`,e.timer=Z.mochi.showS[e.step],this.out.push({type:`copyShow`,face:e.sequence[e.step]})}easierFace(e,t){let n=[];return this.eyesEverRead&&n.push(`blink`),t.breath.ready&&n.push(`breath`),n.push(`smile`,`blink`),n.find(t=>t!==e)}falseEnding(e){if(!e.fakeOut||e.phase!==`drowsy`||e.id!==`bramble`&&e.id!==`olive`)return;let t=Z.falseEnding[e.id];e.sleepiness<t.at||(e.fakeOut=!1,e.sleepiness=t.to,e.closedS=0,e.lullS=0,this.out.push({type:`stirred`,guest:e.id,reason:`falseEnding`}))}yawn(e,t){for(let t of e.guests)t.yawnS=Math.max(0,t.yawnS-Q);e.dullS=this.out.length>0?0:e.dullS+Q,!t||e.dullS<Z.yawn.afterS||t.phase!==`awake`&&t.phase!==`drowsy`||t.gag?.stage===`running`||t.copy!==null&&t.copy.stage!==`done`||(e.dullS=0,t.yawnS=Z.yawn.lastsS)}patience(e){e.lullS+=Q;let t=Math.max(e.attendedS-Z.patience.afterS,e.lullS-Z.patience.lullS);if(t<=0)return;let n=Math.min(Z.patience.max,Z.patience.rate+t*Z.patience.growth)*Q;e.uncurl<1?this.uncurl(e,n*3):e.sleepiness=hx(e.sleepiness+n)}contagion(e,t){let n=new Set;t&&this.spreading&&this.neighbours(e,t).forEach((r,i)=>{n.add(r),this.broadS>Z.giggle.spreadAfterS+i*Z.giggle.staggerS&&this.catchGiggle(e,t,r,1)});for(let r of e.guests)if(!(r.giggleS<=0)&&(r.giggleS=Math.max(0,r.giggleS-Q),r.phase!==`asleep`)){r.quietS=0;for(let t of this.neighbours(e,r))n.add(t);if(r.passOnS>0&&(r.passOnS-=Q,r.passOnS<=0&&r.giggleDepth<Z.giggle.maxDepth))for(let n of this.neighbours(e,r))n!==t&&this.catchGiggle(e,r,n,r.giggleDepth+1)}for(let t of e.guests)t.phase===`asleep`?(t.exposureS=n.has(t)?t.exposureS+Q:Math.max(0,t.exposureS-Z.giggle.exposureDecay*Q),t.stirs<Z.giggle.maxStirs&&t.exposureS>=Z.giggle.stirExposureS*(t.stirs+1)&&(t.stirs++,t.exposureS=0,t.phase=`drowsy`,t.sleepiness=Z.phase.stirredTo,t.giggleS=Z.giggle.stirGiggleS,t.giggleDepth=Z.giggle.maxDepth,t.quietS=0,t.immuneS=Z.giggle.immuneS,e.strayGiggles++,this.out.push({type:`stirred`,guest:t.id,reason:`giggle`}))):t.exposureS=0}catchGiggle(e,t,n,r){n.immuneS>0||n.giggleS>0||(n.phase===`asleep`?(n.giggleS=Z.giggle.dreamS,n.immuneS=Z.giggle.immuneS,this.out.push({type:`giggleSpread`,from:t.id,to:n.id})):(n.phase===`awake`||n.phase===`drowsy`)&&n.gag?.stage!==`laughing`&&(n.giggleS=Z.giggle.lastsS,n.giggleDepth=r,n.passOnS=Z.giggle.passOnAfterS,n.immuneS=Z.giggle.immuneS,this.out.push({type:`giggleSpread`,from:t.id,to:n.id}),n.uncurl<1?this.uncurl(n,Z.pip.neighbourUncurl):(n.sleepiness=hx(n.sleepiness-Z.giggle.loss*Z.giggle.lossDecay**n.giggles),n.giggles++,e.strayGiggles++)))}cosiness(e){let t=Z.cosy;for(let n of e.guests){if(n.phase!==`awake`&&n.phase!==`drowsy`||n.uncurl<1||n.giggleS>0)continue;let r=n.id===e.attending,i=Math.min(2,this.neighbours(e,n).filter(e=>e.phase===`asleep`).length);r?this.addSleep(n,i*t.attended*Q):(n.phase===`drowsy`||n.sleepiness<t.unattendedCap)&&this.addSleep(n,i*t.unattended*Q),!r&&n.phase===`drowsy`&&n.quietS>t.settleQuietS&&(n.sleepiness=hx(n.sleepiness+t.settle*Q))}}addSleep(e,t){let n=e.gag&&e.gag.stage!==`done`||e.copy&&e.copy.stage!==`done`?Z.cosy.stepGuestCap:1;e.sleepiness<n&&(e.sleepiness=Math.min(n,e.sleepiness+t))}phases(e){for(let t of e.guests)t.phase===`awake`&&t.sleepiness>=Z.phase.drowsyAt&&(t.phase=`drowsy`,this.out.push({type:`drowsy`,guest:t.id})),t.phase===`drowsy`&&t.sleepiness>=1-1e-9?(t.sleepiness=1,t.phase=`asleep`,t.giggleS=0,t.exposureS=0,t.gag&&(t.gag.stage=`done`),t.copy&&(t.copy.stage=`done`),t.besideSleeper??=this.neighbours(e,t).some(e=>e.phase===`asleep`),this.out.push({type:`asleep`,guest:t.id})):t.phase===`drowsy`&&t.sleepiness<Z.phase.awakeBelow&&(t.phase=`awake`,this.out.push(t.quietS<3?{type:`stirred`,guest:t.id,reason:`giggle`}:{type:`stirred`,guest:t.id}))}lightsOut(e,t){let n=e.lightsOut,r=Z.lightsOut;n.timeS+=Q;let i=t.tracking===`ok`,a=i&&t.eyesClosed;a&&(n.sawClosed=!0),n.chimed?(n.chimedS+=Q,n.openS=a?0:n.openS+Q,(n.openS>=(i&&n.sawClosed?r.openHoldS:r.unreadMorningS)||n.chimedS>r.longestWaitS)&&(e.result=this.score(e),this.out.push({type:`morning`,result:e.result}))):(a?n.progress+=Q/r.closedS:n.timeS>(i&&this.eyesEverRead?r.readGraceS:r.unreadGraceS)?n.progress+=Q/r.unaidedS:i&&(n.progress=Math.max(0,n.progress-r.reopenDecay*Q/r.closedS)),n.progress>=1&&(n.progress=1,n.chimed=!0,this.out.push({type:`chime`})))}score(e){let t=e.guests.filter(e=>e.besideSleeper).length,n=1;t>=Z.stars.goodNeighbours[e.id]&&n++,e.strayGiggles<=Z.stars.strayGiggles[e.id]&&n++;let r=e.guests.filter(e=>e.stirs===0).map(e=>e.id);return{night:e.id,stars:n,strayGiggles:e.strayGiggles,goodNeighbours:t,keepsakes:r.length>0?r:[e.guests[0].id]}}guest(e,t){return e.guests.find(e=>e.id===t)}neighbours(e,t){if(!t.room)return[];let n=px[t.room];return e.guests.filter(e=>e.room!==null&&e.phase!==`walking`&&n.includes(e.room))}caught(e,t){e.lullS=0,this.out.push({type:`caught`,guest:e.id,what:t})}reflect(e,t){let n=t.tracking===`ok`,r=1-Math.exp(-Q/Z.mirror.tauS),i=e.attending?this.guest(e,e.attending):null,a=i?this.neighbours(e,i):[],o=n&&(t.eyesClosed||this.blinkS>0)?1:0;for(let s of e.guests){s.idle=(s.idle+Q/(_x[s.id]*(s.phase===`asleep`?1.25:1)))%1;let e=.5-.5*Math.cos(s.idle*Math.PI*2),c=s.phase===`asleep`,l=n?s===i?1:a.includes(s)?Z.mirror.neighbour:0:0,u=c?l*.35:l,d=hx(t.smile)*u,f=hx(t.surprise)*u,p=t.breath.ready?e+(hx(t.breath.level)-e)*l:e,m=gx(s.sleepiness,.25,1)*.55,h=c?1:Math.max(m,o*l);n&&s===i&&yx(s,t)&&(p=Z.mirror.waitingBreath);let g=n&&s===i?this.mochiFace(s.copy):null;if(g){let{act:e,t}=g,n=Math.sin(Math.PI*hx(t))**.5;d=e===`smile`?n:.1,f=0,h=e===`eyesClosed`?n:e===`blink`?+(t>.3&&t<.5):0,e===`breath`&&(p=Math.sin(Math.PI*hx(t)))}if(n&&s===i&&s.yawnS>0){let e=Math.sin(Math.PI*hx(1-s.yawnS/Z.yawn.lastsS));f=Math.max(f,.75*e),h=Math.max(h,.85*e),!t.breath.ready&&!yx(s,t)&&(p=Math.max(p,e))}s.giggleS>0&&(d=Math.max(d,.9)),s.mirror.smile+=(d-s.mirror.smile)*r,s.mirror.surprise+=(f-s.mirror.surprise)*r,s.mirror.breath+=(p-s.mirror.breath)*r,s.mirror.eyesClosed+=(h-s.mirror.eyesClosed)*r}}mochiFace(e){return!e||e.timer<=0?null:e.stage===`show`?{act:e.sequence[e.step],t:1-e.timer/Z.mochi.showS[e.step]}:e.stage===`cheer`?{act:e.sequence[e.step-1],t:1-e.timer/Z.mochi.cheerS}:null}publish(){let e=this.n;if(!e)return;let t={};for(let n of e.guests)n.room&&(t[n.room]=n.id);this.snapshot={night:e.id,timeS:e.timeS,frozen:this.frozen,attending:e.attending,roomOf:t,allAsleep:e.allAsleep,lightsOut:e.lightsOut?{progress:e.lightsOut.progress,chimed:e.lightsOut.chimed}:null,result:e.result,guests:e.guests.map(e=>({id:e.id,phase:e.phase,room:e.room,walk:e.phase===`walking`&&e.room?hx(e.walkS/Z.arrivals.walkS[e.room]):+!!e.room,sleepiness:e.sleepiness,uncurl:e.uncurl,mirror:{...e.mirror},giggling:e.giggleS>0,gag:e.gag?.stage===`running`?{index:e.gag.index,t:hx(1-e.gag.timer/this.gagLength(e.gag))}:null,copy:e.copy&&e.copy.stage!==`done`?{sequence:[...e.copy.sequence],step:e.copy.step,showing:e.copy.stage===`show`}:null}))}}},xx={pip:`Pip`,bramble:`Bramble`,olive:`Olive`,tofu:`Tofu`,mochi:`Mochi`},Sx={moon:`Moon Room`,quilt:`Quilt Room`,attic:`Attic`,hearth:`Hearth Room`,pantry:`Pantry`},Cx=7,wx=12,Tx={smile:`smile`,blink:`blink once`,breath:`take a deep breath`,eyesClosed:`close your eyes`},Ex=class{key=``;shownS=0;quietS=0;reset(){this.key=``,this.shownS=0,this.quietS=0}update(e,t,n){let r=e.guests.find(t=>t.id===e.attending),i=r?function(e){if(e.phase!==`awake`&&e.phase!==`drowsy`)return null;switch(e.id){case`pip`:return e.uncurl<1?{need:`smile`,key:`smile`,intro:`Pip is shy. Try a smile.`,stuck:`Keep a gentle smile until Pip peeks out.`}:{need:`breath`,key:`breath`,intro:`Now breathe slowly together.`,stuck:`Easy breath in, long breath out. Pip follows you.`};case`bramble`:return{need:`breath`,key:`breath`,intro:`Bramble breathes when you do. Nice and slow.`,stuck:`Easy breath in, long breath out. No hurry.`};case`olive`:return e.sleepiness<.799999?{need:`blink`,key:`blink`,intro:`Olive copies your blinks. Blink lazily.`,stuck:`Blink, pause, blink again. Each one makes Olive heavier.`}:{need:`eyesClosed`,key:`rest`,intro:`Nearly there. Rest your eyes closed.`,stuck:`Keep your eyes closed for a slow count of two.`};case`tofu`:return{need:`still`,key:`still`,intro:`Tofu wants a laugh. Keep a straight face!`,stuck:`No smiling, no talking. Outlast three silly faces.`};case`mochi`:{let t=e.copy?.sequence[e.copy.step];if(!e.copy||!t)return{need:`watch`,key:`watch`,intro:`Watch Mochi closely.`,stuck:`Watch Mochi closely.`};let n=`${e.copy.step}:${t}`;return e.copy.showing?{need:`watch`,key:`watch:${n}`,intro:`Watch what Mochi does.`,stuck:`Watch what Mochi does.`}:{need:t,key:n,intro:`Your turn: ${Tx[t]}.`,stuck:`Copy Mochi: ${Tx[t]}.`}}}}(r):null;if(!r||!i)return this.key=``,null;let a=`${r.id}/${i.key}`;a===this.key?e.frozen||(this.shownS+=n,this.quietS+=n):(this.key=a,this.shownS=0,this.quietS=0),t.some(e=>e.type===`caught`&&e.guest===r.id||e.type===`gagSurvived`||e.type===`copyOk`||e.type===`uncurled`)&&(this.quietS=0);let o=this.quietS>=wx,s=o?`stuck`:this.shownS<Cx||r.id===`mochi`?`intro`:`quiet`;return{guest:r.id,need:i.need,text:o?i.stuck:i.intro,mode:s}}};function e5(e,t){return px[e].flatMap(e=>{let n=t.roomOf[e];return n?[{room:e,guest:n,asleep:t.guests.find(e=>e.id===n)?.phase===`asleep`}]:[]})}var t5=6e4,n5=9e4,r5=720*t5,i5={focusMin:{min:5,max:90,step:5},breakMin:{min:1,max:30,step:1},rounds:{min:1,max:8,step:1}},a5=()=>({settings:{focusMin:25,breakMin:5,rounds:4},today:{date:``,focuses:0},run:null}),o5=e=>typeof e==`object`&&!!e&&!Array.isArray(e),s5=e=>typeof e==`number`&&Number.isFinite(e)&&e>=0,c5=(e,t)=>s5(e)&&Number.isInteger(e)&&e<=t;function l5(e,t){if(typeof t!=`number`||!Number.isFinite(t))return null;let{min:n,max:r,step:i}=i5[e];return Math.min(r,Math.max(n,Math.round(t/i)*i))}function u5(e,t){return o5(e)?{focusMin:l5(`focusMin`,e.focusMin)??t.focusMin,breakMin:l5(`breakMin`,e.breakMin)??t.breakMin,rounds:l5(`rounds`,e.rounds)??t.rounds}:t}var d5=(e,t)=>(t===`focus`?e.focusMin:e.breakMin)*t5;function f5(e){let t=new Date(e);return`${t.getFullYear()}-${String(t.getMonth()+1).padStart(2,`0`)}-${String(t.getDate()).padStart(2,`0`)}`}var p5=class{view;save;speed;finished=null;welcomeBack=!1;seenLeftMs=1/0;round=1;constructor(e,t,n){this.save=e,this.speed=t,e.run&&!this.stillOpen(e.run,n)&&(e.run=null),this.round=e.run?.round??1,this.view=e.run?`offer`:`ready`}set(e){return this.view===`ready`&&(this.save.settings=u5({...this.save.settings,...e},this.save.settings),!0)}start(e){return this.view===`ready`&&(this.save.run={phase:`focus`,round:1,endsAt:null,leftMs:0,pausedAt:e,done:0,focusedMs:0},this.begin(`focus`,1,e,!0),this.view=`running`,!0)}carryOn(e){return this.view===`offer`&&(this.view=`running`,this.save.run.endsAt===null&&this.toggle(e),!0)}toggle(e){let t=this.save.run;return this.view!==`running`||!t?!1:(t.endsAt===null?this.resume(t,e):(t.leftMs=this.leftMs(e),t.endsAt=null,t.pausedAt=e),!0)}skip(e){return this.view===`running`&&(this.bankFocus(e),this.next(e,!0),!0)}end(e){return this.view===`running`&&(this.bankFocus(e),this.finish(),!0)}again(){return this.view!==`done`&&this.view!==`offer`?!1:(this.save.run=null,this.finished=null,this.round=1,this.view=`ready`,!0)}tick(e){let t=this.save.run;if(!t||t.endsAt===null)return null;if(this.view===`offer`)return t.endsAt<=e&&this.again(),null;let n=(t.endsAt-e)*this.speed;if(n>this.seenLeftMs+2e3*this.speed&&(n=this.seenLeftMs,t.endsAt=e+n/this.speed),this.seenLeftMs=n,n>0)return null;let r=e-t.endsAt>n5,i=t.phase===`focus`?`focusDone`:`breakDone`;if(t.phase===`focus`){t.done++,t.focusedMs+=d5(this.save.settings,`focus`);let e=f5(t.endsAt);this.save.today={date:e,focuses:this.focusesOn(e)+1}}return this.next(e,!r),this.welcomeBack=r&&this.view===`running`,i}stillOpen(e,t){return e.endsAt===null?t>=e.pausedAt&&t-e.pausedAt<r5:e.endsAt>t&&(e.endsAt-t)*this.speed<=d5(this.save.settings,e.phase)+1e3}leftMs(e){let t=this.save.run;if(!t)return d5(this.save.settings,`focus`);let n=t.endsAt===null?t.leftMs:(t.endsAt-e)*this.speed;return Math.min(d5(this.save.settings,t.phase),Math.max(0,n))}resume(e,t){e.endsAt=t+e.leftMs/this.speed,e.pausedAt=null,this.seenLeftMs=e.leftMs,this.welcomeBack=!1}begin(e,t,n,r){let i=this.save.run;Object.assign(i,{phase:e,round:t,leftMs:d5(this.save.settings,e),endsAt:null,pausedAt:n}),this.round=t,r&&this.resume(i,n)}next(e,t){let n=this.save.run;this.welcomeBack=!1,n.phase===`break`?this.begin(`focus`,n.round+1,e,t):n.round<this.save.settings.rounds?this.begin(`break`,n.round,e,t):this.finish()}finish(){let{done:e,focusedMs:t}=this.save.run,n=Math.floor(t/t5+1e-6);this.save.run=null,this.welcomeBack=!1,this.finished=e>0||n>0?{rounds:e,minutes:n}:null,this.view=this.finished?`done`:`ready`,this.finished||(this.round=1)}bankFocus(e){let t=this.save.run;t.phase===`focus`&&(t.focusedMs+=d5(this.save.settings,`focus`)-this.leftMs(e))}focusesOn(e){return this.save.today.date===e?this.save.today.focuses:0}state(e){let t=this.save.run;if(this.view!==`running`||!t)return{phase:`ready`,running:!1,progress:0,remainingS:this.save.settings.focusMin*60,round:this.round};let n=this.leftMs(e),r=d5(this.save.settings,t.phase);return{phase:t.phase,running:t.endsAt!==null,round:t.round,remainingS:n/1e3,progress:(r-n)/r}}model(e){let t=this.save.run;return{view:this.view,settings:this.save.settings,phase:t?.phase??`focus`,round:t?.round??1,running:t!==null&&t.endsAt!==null,time:function(e){let t=Math.max(0,Math.ceil(e/1e3-1e-6));return`${Math.floor(t/60)}:${String(t%60).padStart(2,`0`)}`}(this.leftMs(e)),welcomeBack:this.welcomeBack,finished:this.finished,today:this.focusesOn(f5(e))}}},m5=`copycat-inn`,h5=[`pip`,`bramble`,`olive`,`tofu`,`mochi`],g5=[1,2,3];function _5(e=!1){return{version:1,nights:{},settings:{muted:!1,volume:.7,reducedMotion:e},study:a5()}}var v5=e=>typeof e==`object`&&!!e&&!Array.isArray(e),y5=e=>Math.min(1,Math.max(0,e));function b5(e){if(!v5(e))return null;let{stars:t,keepsakes:n,skyline:r}=e;return t!==1&&t!==2&&t!==3?null:{stars:t,keepsakes:Array.isArray(n)?h5.filter(e=>n.includes(e)):[],skyline:Array.isArray(r)?r.slice(0,64).map(e=>typeof e==`number`&&Number.isFinite(e)?y5(e):0):[]}}function x5(e,t=!1){let n=_5(t),r;if(!e)return n;try{r=JSON.parse(e)}catch{return n}if(!v5(r)||r.version!==1)return n;n.settings=function(e,t){return v5(e)?{muted:typeof e.muted==`boolean`?e.muted:t.muted,volume:typeof e.volume==`number`&&Number.isFinite(e.volume)?y5(e.volume):t.volume,reducedMotion:typeof e.reducedMotion==`boolean`?e.reducedMotion:t.reducedMotion}:t}(r.settings,n.settings),n.study=function(e){let t=a5();if(!o5(e))return t;t.settings=u5(e.settings,t.settings);let n=e.today;return o5(n)&&typeof n.date==`string`&&/^\d{4}-\d{2}-\d{2}$/.test(n.date)&&c5(n.focuses,999)&&(t.today={date:n.date,focuses:n.focuses}),t.run=function(e,t){if(!o5(e))return null;let{phase:n,round:r,endsAt:i,leftMs:a,pausedAt:o,done:s,focusedMs:c}=e;return n!==`focus`&&n!==`break`||!c5(r,t.rounds)||r<1||!c5(s,r)||!s5(c)||c>r*d5(t,`focus`)||!s5(a)||a>d5(t,n)?null:s5(i)&&o===null||i===null&&s5(o)?{phase:n,round:r,endsAt:i,leftMs:a,pausedAt:o,done:s,focusedMs:c}:null}(e.run,t.settings),t}(r.study);let i=r.nights;if(v5(i))for(let e of g5){let t=b5(i[e]);t&&(n.nights[e]=t)}return n}function S5(e){return g5.find(t=>!e.nights[t])??1}function C5(e,t){return t===1||e.nights[t]!==void 0||e.nights[t-1]!==void 0}var w5=`#2b1d1a`;function T5(e,t,n,r,i){return[32-e,32+e].map(e=>{if(r===`asleep`)return`<path d="M${e-n} ${t} q${n} ${n*1.1} ${n*2} 0" fill="none" stroke="${w5}" stroke-width="2.2" stroke-linecap="round"/>`;let a=`<ellipse cx="${e}" cy="${t}" rx="${n}" ry="${n*1.12}" fill="${w5}"/><circle cx="${e-n*.3}" cy="${t-n*.38}" r="${n*.34}" fill="#fff"/><circle cx="${e+n*.35}" cy="${t+n*.4}" r="${n*.16}" fill="#fff" opacity=".8"/>`;return r===`drowsy`?`${a}<path d="M${e-n-.9} ${t+.6} v-${n*.6} a${n+.9} ${n*1.1} 0 0 1 ${2*n+1.8} 0 v${n*.6} z" fill="${i}"/><path d="M${e-n-.9} ${t+.6} h${2*n+1.8}" stroke="${w5}" stroke-width="1.6" stroke-linecap="round"/>`:a}).join(``)}function E5(e,t){return`<path d="${t===`smile`?`M26.5 ${e-1} q5.5 7 11 0`:`M29 ${e} q1.5 2 3 0 q1.5 2 3 0`}" fill="none" stroke="${w5}" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/>`}var e7=(e,t,n=3.6)=>`<ellipse cx="${32-e}" cy="${t}" rx="${n}" ry="${n*.66}" fill="#f2a3a0" opacity=".9"/><ellipse cx="${32+e}" cy="${t}" rx="${n}" ry="${n*.66}" fill="#f2a3a0" opacity=".9"/>`,t7={pip:e=>`
    <path d="M32 5 l4 5 5.5-3.4 2 6 6.4-1 0 6.4 6 1.8-2.2 6 5 4-4 5 3 5.6-5.6 3.2 .6 6.2-6.4 .4-2 6-6.3-1.600H26l-6.3 1.6-2-6-6.4-.4 .6-6.2-5.6-3.2 3-5.6-4-5 5-4-2.2-6 6-1.8 0-6.4 6.4 1 2-6 5.5 3.400z" fill="#7a4f3a" stroke="#5c3828" stroke-width="1.6" stroke-linejoin="round"/>
    <circle cx="17" cy="22" r="4.6" fill="#a8745a"/><circle cx="47" cy="22" r="4.6" fill="#a8745a"/>
    <path d="M32 24 c4-6 17-3 17 10 c0 11-8 17-17 17 s-17-6-17-17 c0-13 13-16 17-10z" fill="#fbebd3"/>
    ${T5(8.5,35,3.7,e,`#e8cfae`)}${e7(12.5,41.5)}<ellipse cx="32" cy="39.5" rx="3" ry="2.3" fill="${w5}"/>${E5(44,e)}
    <path d="M17 50 q15 9 30 0 l1.5 5 q-16.5 9-33 0z" fill="#c8505a"/><path d="M41 54 l5 7.5-7 .5-2-6z" fill="#b0404c"/>`,bramble:e=>`
    <circle cx="14" cy="24" r="7.5" fill="#b9793f"/><circle cx="50" cy="24" r="7.5" fill="#b9793f"/><circle cx="14" cy="24" r="4" fill="#e6b07a"/><circle cx="50" cy="24" r="4" fill="#e6b07a"/>
    <path d="M32 15 c14 0 23 9 23 22 s-10 22-23 22 S9 50 9 37 s9-22 23-22z" fill="#c98a4b"/>
    <ellipse cx="32" cy="46" rx="11" ry="8.5" fill="#f3d3a4"/>
    ${T5(11,36,3.6,e,`#b9793f`)}${e7(17,43.5,4)}<ellipse cx="32" cy="41.5" rx="4" ry="2.8" fill="${w5}"/>${E5(47,e)}
    <path d="M13 24 C15 9 27 3 39 6 C49 8.5 55 15 57 25 C52 20 48 18.5 44 19 C36 15 22 16 13 24z" fill="#5b7fa8"/><path d="M23 10.5 l5 6 M32 5.7 l5.5 10 M43 7.6 l2.5 10.8" stroke="#fbebd3" stroke-width="3.4"/>
    <path d="M12 25.5 Q28 14 47 20.5" stroke="#fbebd3" stroke-width="5" stroke-linecap="round" fill="none"/><circle cx="57" cy="28" r="4.6" fill="#fbebd3"/>`,olive:e=>`
    <path d="M13 6 q6 2 11 9 l-13 6z M51 6 q-6 2-11 9 l13 6z" fill="#8f6238"/>
    <path d="M32 11 c15 0 23 10 23 24 s-9 25-23 25 S9 49 9 35 s8-24 23-24z" fill="#ad7a48"/>
    <path d="M32 24 c3-6 21-7 21 9 c0 10-10 16-21 20 c-11-4-21-10-21-20 c0-16 18-15 21-9z" fill="#fbe6c4"/>
    ${T5(10,33,6,e,`#d9a870`)}${e7(15.5,43.5,3)}
    <circle cx="22" cy="33" r="9" fill="none" stroke="#d8a23a" stroke-width="2"/><circle cx="42" cy="33" r="9" fill="none" stroke="#d8a23a" stroke-width="2"/><path d="M31 32 q1-1.2 2 0" stroke="#d8a23a" stroke-width="2" fill="none"/>
    <path d="M28.5 40 h7 l-3.5 6.500z" fill="#ff8a4c" stroke="#d96a30" stroke-width="1" stroke-linejoin="round"/>
    <path d="M22 54 q2.5 3 5 0 q2.5 3 5 0 q2.5 3 5 0 q2.5 3 5 0" stroke="#fbe6c4" stroke-width="2" fill="none" stroke-linecap="round"/>`,tofu:e=>`
    <path d="M22 27 C13 20 12 4 18 3 C25 2 28 15 28 25z M42 27 C51 20 53 7 47 4 C40 1 36 15 36 25z" fill="#f7ead6" stroke="#dfcbb0" stroke-width="1.4"/>
    <path d="M22 22 C17 17 16 8 18.5 7.5 C22 7 24 15 24.5 22z M42 22 C47 17 48.5 10 46 8.5 C42.5 7 40 15 39.5 22z" fill="#f2a3a0"/>
    <path d="M32 20 c14 0 21 8 21 18 s-8 17-21 17 S11 48 11 38 s7-18 21-18z" fill="#fdf5e8" stroke="#dfcbb0" stroke-width="1.4"/>
    ${T5(10,37,4,e,`#ecdcc3`)}${e7(15.5,44)}<path d="M29.5 40.5 h5 l-2.5 2.800z" fill="#e07f86" stroke="#e07f86" stroke-width="1.4" stroke-linejoin="round"/>${E5(45.5,e)}
    <path d="M15 53 q17 8 34 0 l2 8 H13z" fill="#e0a83c"/><circle cx="32" cy="59" r="1.5" fill="#fbebd3"/>`,mochi:e=>`
    <path d="M11 30 L10 11 L26 20z M53 30 L54 11 L38 20z" fill="#e8793a" stroke="#e8793a" stroke-width="3" stroke-linejoin="round"/>
    <path d="M32 18 c13 0 23 8 23 19 c0 9-12 20-23 20 S9 46 9 37 c0-11 10-19 23-19z" fill="#f08a48"/>
    <path d="M9.5 38 c8-3 17 0 22.5 6 c5.5-6 14.5-9 22.5-6 c-1 9-12 19-22.5 19 S10.5 47 9.5 38z" fill="#fdf1df"/>
    ${T5(10.5,36,3.8,e,`#d96f33`)}${e7(16.5,43.5,3.4)}<ellipse cx="32" cy="43.5" rx="3" ry="2.2" fill="${w5}"/>${E5(48,e)}
    <path d="M14 25 C15 11 24 7 32 7 s17 4 18 18 C40 19.5 24 19.5 14 25z" fill="#3f9a94"/><path d="M12.5 26.5 Q32 15 51.5 26.5" stroke="#2f7a76" stroke-width="5" stroke-linecap="round" fill="none"/><path d="M15 25 l1-3 M21 22.3 l.7-3 M28 20.8 l.3-3 M36 20.8 l-.3-3 M43 22.3 l-.7-3 M49 25 l-1-3" stroke="#6cc0ba" stroke-width="1.4" stroke-linecap="round"/><circle cx="32" cy="5.5" r="4.5" fill="#fbebd3"/>`};function n7(e,t=`awake`){return`<svg viewBox="0 0 64 64" aria-hidden="true" focusable="false">${t7[e](t)}</svg>`}var r7=(e,t=``)=>`<svg viewBox="0 0 48 48" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" stroke-width="3.6" stroke-linecap="round" stroke-linejoin="round">${t}<path d="${e}"/></svg>`,i7=(e,t,n,r=2.6)=>`<circle cx="${e}" cy="${n}" r="${r}" fill="currentColor" stroke="none"/><circle cx="${t}" cy="${n}" r="${r}" fill="currentColor" stroke="none"/>`,a7=`<circle cx="24" cy="24" r="19"/>`,o7={smile:r7(`M14.5 27 q9.5 11 19 0`,a7+i7(17.5,30.5,19)),still:r7(`M16.5 31 h15`,a7+i7(17.5,30.5,20)),breath:r7(`M6 18 h21 a5.5 5.5 0 1 0-5.3-7 M6 26 h31 a5.5 5.5 0 1 1-5.3 7 M6 34 h15 a4.5 4.5 0 1 1-4.3 5.8`),blink:r7(`M6 21 q18 17 36 0 M24 30 v7 M12.5 27.5 l-4 5.5 M35.5 27.5 l4 5.5`),eyesClosed:r7(`M4 24 q7.5 8 15 0 M29 24 q7.5 8 15 0 M29 11 h7 l-7 6 h7`,``),watch:r7(`M4 24 q20-25 40 0 q-20 25-40 0z`,`<circle cx="24" cy="24" r="6" fill="currentColor"/>`),surprise:r7(`M24 28.5 a4 5 0 1 0 .1 0z`,a7+i7(17,31,18.5)),none:r7(`M24 24 h.1`),zzz:r7(`M8 24 h13 L8 40 h13 M27 8 h13 L27 24 h13`),giggle:r7(`M12.5 26 h23 q-2 12-11.5 12 s-9.5-2-11.5-12z M13 19.5 l4-3.5 4 3.5 M27 19.5 l4-3.5 4 3.5`,a7),star:`<svg viewBox="0 0 48 48" aria-hidden="true" focusable="false"><path d="M24 5 l5.8 12 13.2 1.8-9.6 9.2 2.4 13.200L24 34.8 12.2 41.200l2.4-13.200L5 18.8 18.2 17z" fill="currentColor" stroke="currentColor" stroke-width="4" stroke-linejoin="round"/><path class="stitch" d="M24 10.5 l4.3 9 9.9 1.3-7.2 6.9 1.8 9.800L24 32.700l-8.8 4.8 1.8-9.8-7.2-6.9 9.9-1.300z" fill="none" stroke="#fff" stroke-opacity=".65" stroke-width="1.5" stroke-dasharray="3 2.6" stroke-linecap="round"/></svg>`,door:r7(`M13 42 V12 q0-6 6-6 h10 q6 0 6 6 v30 M7 42 h34`,`<circle cx="29" cy="25" r="2" fill="currentColor" stroke="none"/>`),camera:r7(`M7 15 h22 q4 0 4 4 v11 q0 4-4 4 H9 q-4 0-4-4 V19 q0-4 4-4 M33 22 l10-6 v17 l-10-6`),paw:`<svg viewBox="0 0 48 48" aria-hidden="true" focusable="false" fill="currentColor"><path d="M24 23 c7 0 13 7 13 13 c0 5-4 6-7 5 c-4-1.5-8-1.5-12 0 c-3 1-7 0-7-5 c0-6 6-13 13-13z"/><ellipse cx="10" cy="21" rx="4.2" ry="5.6"/><ellipse cx="38" cy="21" rx="4.2" ry="5.6"/><ellipse cx="18.5" cy="12" rx="4.4" ry="6.2"/><ellipse cx="29.5" cy="12" rx="4.4" ry="6.2"/></svg>`,pause:r7(`M17 12 v24 M31 12 v24`),play:r7(`M16 10 l22 14 l-22 14z`),skip:r7(`M12 11 l18 13 l-18 13z M36 11 v26`),clock:r7(`M24 14 v11 l7 5`,`<circle cx="24" cy="25" r="17"/><path d="M19 4 h10"/>`),sound:r7(`M8 19 h7 l10-9 v28 l-10-9 h-7z M32 18 q5 6 0 12 M37 12 q10 12 0 24`),muted:r7(`M8 19 h7 l10-9 v28 l-10-9 h-7z M33 19 l9 10 M42 19 l-9 10`),gear:r7(`M24 5 v6 M24 37 v6 M5 24 h6 M37 24 h6 M10.5 10.5 l4.3 4.3 M33.2 33.2 l4.3 4.3 M37.5 10.5 l-4.3 4.3 M14.8 33.2 l-4.3 4.3`,`<circle cx="24" cy="24" r="10"/>`),card:r7(`M7 11 h34 q2 0 2 2 v22 q0 2-2 2 H7 q-2 0-2-2 V13 q0-2 2-2z M24 17 v14 M31 18 h6 v6 h-6z M10 20 h8 M10 27 h6`),book:r7(`M24 13 q-8-6-18-4 v28 q10-2 18 4 q8-6 18-4 V9 q-10-2-18 4 v28`)},s7={pip:{name:`an acorn`,art:`<svg viewBox="0 0 48 48" aria-hidden="true"><path d="M12 21 q0 17 12 23 q12-6 12-23z" fill="#c08a5a"/><path d="M9 21 q0-11 15-11 t15 11 q-15 5-30 0z" fill="#7a4f3a"/><path d="M24 10 q0-5 4-6" stroke="#5c3828" stroke-width="3" fill="none" stroke-linecap="round"/><path d="M17 25 q0 9 5 13" stroke="#e6b98a" stroke-width="2.5" fill="none" stroke-linecap="round"/></svg>`},bramble:{name:`a honey jar`,art:`<svg viewBox="0 0 48 48" aria-hidden="true"><path d="M12 15 h24 q5 5 5 13 q0 15-7 15 H14 q-7 0-7-15 q0-8 5-13z" fill="#ffc978"/><path d="M7.2 29 q8 5 16 0 t17.6 0 q0 14-7 14 H14 q-7 0-6.8-14z" fill="#f0a23c"/><rect x="10" y="7" width="28" height="9" rx="4" fill="#c8505a"/><path d="M14 20 q-3 4-3 8" stroke="#fff" stroke-width="2.5" fill="none" stroke-linecap="round" opacity=".8"/></svg>`},olive:{name:`a feather`,art:`<svg viewBox="0 0 48 48" aria-hidden="true"><path d="M38 5 C18 7 9 20 13 35 C30 37 41 25 38 5z" fill="#ad7a48"/><path d="M38 5 C30 14 18 25 8 43" stroke="#fbe6c4" stroke-width="2.6" fill="none" stroke-linecap="round"/><path d="M27 17 l1-8 M21 24 l-2-8 M25 20 l9 1 M19 27 l10 3" stroke="#fbe6c4" stroke-width="1.8" stroke-linecap="round"/></svg>`},tofu:{name:`a carrot`,art:`<svg viewBox="0 0 48 48" aria-hidden="true"><path d="M31 11 q8 4 6 11 Q24 38 8 42 Q11 25 24 12 q3-2 7-1z" fill="#ff8a4c"/><path d="M22 20 l5 4 M17 28 l5 4 M31 24 l-3-3" stroke="#d96a30" stroke-width="2.2" stroke-linecap="round"/><path d="M32 14 q-2-8 3-10 M34 14 q3-6 9-5 M35 16 q6-1 8 4" stroke="#7e9b6b" stroke-width="3.6" fill="none" stroke-linecap="round"/></svg>`},mochi:{name:`a little bell`,art:`<svg viewBox="0 0 48 48" aria-hidden="true"><path d="M24 8 q12 0 13 15 q0 9 4 12 H7 q4-3 4-12 Q12 8 24 8z" fill="#ffc978"/><path d="M7 35 h34" stroke="#d8a23a" stroke-width="4" stroke-linecap="round"/><circle cx="24" cy="40" r="4" fill="#a8745a"/><circle cx="24" cy="7" r="3" fill="none" stroke="#c8505a" stroke-width="3"/><path d="M17 15 q-2 4-2 9" stroke="#fff" stroke-width="2.5" fill="none" stroke-linecap="round" opacity=".8"/></svg>`}};function $(e,t,...n){let[r,...i]=e.split(`.`),a=document.createElement(r);i.length&&(a.className=i.join(` `)),r===`button`&&(a.type=`button`);for(let[e,n]of Object.entries(t??{}))n!==void 0&&n!==!1&&(typeof n==`function`?a.addEventListener(e.replace(/^on/,``),n):a.setAttribute(e,n===!0?``:String(n)));for(let e of n)e&&a.append(e);return a}var c7=document.createElement(`template`);function l7(e,t=``){c7.innerHTML=e;let n=c7.content.firstElementChild;return t&&n.setAttribute(`class`,t),n}function u7(e,t){e.textContent!==t&&(e.textContent=t)}function d7(e,t,n){n===null?e.hasAttribute(t)&&e.removeAttribute(t):e.getAttribute(t)!==n&&e.setAttribute(t,n)}function f7(e,t,n){e.style.getPropertyValue(t)!==n&&e.style.setProperty(t,n)}var p7=5e3,m7=`Copycat Inn`,h7=e=>l7(o7[e],`icon`),g7=(e,t)=>`${e} ${t}${e===1?``:`s`}`,_7=[{key:`focusMin`,name:`Focus`,unit:`min`},{key:`breakMin`,name:`Short break`,unit:`min`},{key:`rounds`,name:`Rounds`,unit:``}];function v7({focusMin:e,breakMin:t,rounds:n}){let r=e*n+t*(n-1),i=Math.floor(r/60),a=r%60;return`${[i?`${i} h`:``,a?`${a} min`:``].filter(Boolean).join(` `)} in all`}function y7(e){let t=$(`div.${e}`,{"aria-hidden":`true`});return{el:t,set:e=>{for(;t.childElementCount>e.length;)t.lastElementChild.remove();for(;t.childElementCount<e.length;)t.append($(`span`));[...e].forEach((e,n)=>{let r=t.children[n];u7(r,e),r.classList.toggle(`colon`,e===`:`)})}}}var b7=class{root;act;card=$(`div.paper.study-card`);mini=y7(`mini`);view=null;fill=()=>{};settings;showSound=null;quietTimer;at=``;constructor(e,t,n){this.act=e,this.settings=n,this.root=$(`section.screen.snowday`,{tabindex:`-1`,"aria-label":`Snow Day`},this.card,this.mini.el);for(let e of[`pointermove`,`pointerdown`,`keydown`,`wheel`])window.addEventListener(e,this.wake,{passive:!0});this.update(t),this.wake()}get running(){return this.view===`running`}dispose(){clearTimeout(this.quietTimer);for(let e of[`pointermove`,`pointerdown`,`keydown`,`wheel`])window.removeEventListener(e,this.wake);document.title=m7}setSettings(e){this.settings=e,this.showSound?.()}wake=e=>{if(e?.type===`pointermove`){let{screenX:t,screenY:n}=e,r=`${t}/${n}`;if(r===this.at)return;this.at=r}this.root.removeAttribute(`data-quiet`),clearTimeout(this.quietTimer),this.quietTimer=setTimeout(()=>{this.root.setAttribute(`data-quiet`,``),this.root.hasAttribute(`data-running`)&&this.card.contains(document.activeElement)&&this.root.focus({preventScroll:!0})},p7)};update(e){if(e.view!==this.view){let t=this.card.contains(document.activeElement);this.view=e.view,this.showSound=null,this.card.replaceChildren(...{ready:()=>this.ready(),offer:()=>this.offer(),running:()=>this.timer(),done:()=>this.done()}[e.view]()),d7(this.root,`data-view`,e.view),t&&this.card.querySelector(`[data-first]`)?.focus({preventScroll:!0})}this.fill(e),d7(this.root,`data-running`,e.view===`running`&&e.running?``:null),d7(this.root,`data-phase`,e.phase),e.view===`running`&&this.mini.set(e.time);let t=e?.view===`done`?`Session over · ${m7}`:e?.view===`running`?`${e.time} ${e.running?e.phase===`focus`?`Focus`:`Break`:`Paused`}`:m7;document.title!==t&&(document.title=t)}button(e,t,n,r){return $(`button.${e}`,{onclick:()=>this.act(n)},r&&h7(r),$(`span.label`,null,t))}first(e){return e.dataset.first=``,e}ready(){let e=$(`p.fine`),t=$(`p.fine`),n,r=_7.map(({key:e,name:t,unit:r})=>{let{min:i,max:a,step:o}=i5[e],s=$(`output`,{"aria-live":`polite`}),c=r=>$(`button.knob`,{"aria-label":`${r<0?`Less`:`More`}: ${t}`,onclick:()=>this.act({type:`studySet`,patch:{[e]:n[e]+r*o}})},r<0?`−`:`+`),l=c(-1),u=c(1);return{el:$(`div.stepper`,{role:`group`,"aria-label":t,"data-key":e},$(`span`,null,t),l,s,u),fill:()=>{u7(s,r?`${n[e]} ${r}`:String(n[e])),d7(l,`aria-disabled`,n[e]<=i?`true`:null),d7(u,`aria-disabled`,n[e]>=a?`true`:null)}}});return this.fill=i=>{n=i.settings;for(let e of r)e.fill();u7(e,v7(i.settings)),t.hidden=i.today===0,u7(t,`${g7(i.today,`focus round`)} today`)},[$(`h2`,null,`Snow Day`),$(`p`,null,`You study, they play. Your camera stays off, so they only pretend to see you.`),$(`div.steppers`,null,...r.map(e=>e.el)),$(`div.study-facts`,null,e,t),$(`div.row`,null,this.first(this.button(`felt.berry`,`Start`,{type:`studyStart`},`play`)),this.button(`link.dark`,`Front door`,{type:`home`}))]}offer(){let e=$(`p`);return this.fill=t=>{let n=t.phase===`focus`?`focus ${t.round} of ${t.settings.rounds}`:`the break`;u7(e,t.running?`The clock kept going. ${t.time} left of ${n}.`:`The clock was paused with ${t.time} left of ${n}.`)},[$(`h2`,null,`Back in the snow?`),e,$(`div.row`,null,this.first(this.button(`felt.berry`,`Carry on`,{type:`studyCarryOn`},`play`)),this.button(`link.dark`,`Set a new timer`,{type:`studyAgain`}))]}timer(){let e=$(`h2`),t=y7(`time`),n=$(`span.sr`,{role:`timer`,"aria-live":`off`}),r=$(`p.fine`),i=this.first(this.button(`felt.berry`,`Pause`,{type:`studyToggle`},`pause`)),a=!0;return this.fill=o=>{u7(e,o.phase===`focus`?`Focus ${o.round} of ${o.settings.rounds}`:`Break`),t.set(o.time),u7(n,`${o.time} left`),u7(r,o.welcomeBack?`Welcome back. This part waits until you are ready.`:o.running?o.phase===`break`?`Then focus ${o.round+1} of ${o.settings.rounds}`:o.round===o.settings.rounds?`The last one`:`Then a ${o.settings.breakMin} minute break`:`Paused. The snow can wait.`),a!==o.running&&(a=o.running,u7(i.querySelector(`.label`),a?`Pause`:o.welcomeBack?`Start`:`Resume`),i.querySelector(`.icon`).replaceWith(h7(a?`pause`:`play`)))},[e,t.el,n,r,$(`div.row`,null,i,this.button(`link.dark`,`Skip`,{type:`studySkip`},`skip`),this.button(`link.dark`,`End`,{type:`studyEnd`})),this.sound()]}sound(){let e=$(`button.mute`,{onclick:()=>this.act({type:`settings`,patch:{muted:!this.settings.muted}})}),t=$(`input`,{type:`range`,min:`0`,max:`100`,step:`5`,"aria-label":`Music volume`,oninput:()=>this.act({type:`settings`,patch:{volume:Number(t.value)/100,muted:!1}})}),n=null;return this.showSound=()=>{let r=this.settings,i=String(Math.round(r.volume*100));t.value!==i&&(t.value=i),n!==r.muted&&(n=r.muted,e.replaceChildren(h7(n?`muted`:`sound`)),d7(e,`aria-label`,n?`Turn the sound on`:`Mute`),d7(e,`title`,n?`Turn the sound on (M)`:`Mute (M)`))},this.showSound(),$(`div.study-sound`,null,e,t)}done(){let e=$(`p`),t=$(`p.fine`);return this.fill=({finished:n,today:r})=>{let i=n?[n.rounds?g7(n.rounds,`round`):``,g7(n.minutes,`minute`)]:[];u7(e,`${i.filter(Boolean).join(`, `)}. The snowman thanks you.`),t.hidden=r===0,u7(t,`${g7(r,`focus round`)} today`)},[$(`h2`,null,`Mittens off`),e,t,$(`div.row`,null,this.first(this.button(`felt.berry`,`Again`,{type:`studyAgain`},`clock`)),this.button(`felt.honey`,`Front door`,{type:`home`},`door`))]}},x7=[1,2,3],S7=[`moon`,`quilt`,`attic`,`hearth`,`pantry`],C7=[`pip`,`bramble`,`olive`,`tofu`,`mochi`],w7=Z.stars,T7=2400,E7=(e,t=`icon`)=>l7(o7[e],t),e9=(e,t=`awake`,n=`face`)=>l7(n7(e,t),n);function t9(e){let t=$(`span.stars`,{role:`img`,"aria-label":`${e} of 3 stars`});for(let n=1;n<=3;n++)t.append(E7(`star`,n<=e?`star on`:`star`));return t}var n9=`<path d="M24 23 c7 0 13 7 13 13 c0 5-4 6-7 5 c-4-1.500-8-1.500-12 0 c-3 1-7 0-7-5 c0-6 6-13 13-13z"/><ellipse cx="10" cy="21" rx="4.200" ry="5.600"/><ellipse cx="38" cy="21" rx="4.200" ry="5.600"/><ellipse cx="18.500" cy="12" rx="4.400" ry="6.200"/><ellipse cx="29.500" cy="12" rx="4.400" ry="6.200"/>`,r9=class{act;stage=$(`main.stage`,{tabindex:`-1`});modal=$(`div.modal`);badge=$(`div.badge`);gain=`1.0`;toasts=$(`div.toasts`,{"aria-hidden":`true`});live=$(`div.sr`,{role:`status`,"aria-live":`polite`});dim=$(`div.dim`);night=null;study=null;setupView=null;lights=null;postcardNote=null;source=null;mirror=null;settings={muted:!1,volume:.7,reducedMotion:!1};focusBefore=null;liveFlip=!1;opened=!1;constructor(e,t){this.act=t,e.append(this.dim,this.stage,this.toasts,this.modal,this.badge,this.live),e.addEventListener(`click`,e=>{(this.night||this.study?.running)&&e.detail>0&&e.target instanceof Element&&e.target.closest(`button`)?.blur()}),e.append(l7(`<svg width="0" height="0" aria-hidden="true" class="defs"><filter id="torn" x="-4%" y="-4%" width="108%" height="108%"><feTurbulence type="fractalNoise" baseFrequency=".014" numOctaves="2" seed="11"/><feDisplacementMap in="SourceGraphic" scale="11" xChannelSelector="R" yChannelSelector="G"/></filter></svg>`))}button(e,t,n,r,i){return $(`button.${e}`,{onclick:()=>this.act(n)},r&&E7(r),$(`span.label`,null,t,i?$(`small`,null,i):null))}iconButton(e,t,n,r){return $(`button.peg`,{"aria-label":t,title:r?`${t} (${r})`:t,onclick:()=>this.act(n)},E7(e))}setScreen(e,t){this.night=null,this.study?.dispose(),this.study=null,this.setupView=null,this.lights=null,this.postcardNote=null,document.body.dataset.screen=e,this.toasts.replaceChildren();let n={title:()=>this.title(t),consent:()=>this.consent(t),setup:()=>this.setupScreen(),night:()=>this.nightScreen(t),lightsOut:()=>this.lightsOutScreen(),morning:()=>this.morning(t),guestbook:()=>this.guestbook(t),snowday:()=>(this.study=new b7(this.act,t.study,this.settings)).root}[e]();this.stage.replaceChildren(n);let r=n.querySelector(`[data-first]`);!this.modal.firstChild&&this.opened&&(r??this.stage).focus({preventScroll:!0}),this.opened=!0}title(e){let t=this.button(`felt.berry.big`,`Play with my camera`,{type:`playCamera`},`camera`,e.online?`on your own computer`:e.cameraSupported?`smile, blink and breathe`:`needs Chrome or Edge`);t.dataset.first=``;let n=$(`div.windows`,{role:`group`,"aria-label":`Choose a night`});for(let t of x7){let r=C5(e.save,t),i=e.save.nights[t];n.append($(`button.window`,{disabled:!r,"aria-pressed":String(e.night===t),"aria-label":`Night ${t}${i?`, ${i.stars} of 3 stars`:r?``:`, opens after the night before`}`,onclick:()=>this.act({type:`pickNight`,night:t})},$(`span.pane`),$(`span.window-name`,null,`Night ${t}`),i?t9(i.stars):$(`span.window-note`,null,r?`ready`:`dark`)))}return $(`section.screen.title`,{"aria-label":`Front door`},$(`div.title-col`,null,$(`h1`,null,function(){let e=[[`C`,48,92,-6,`#fbebd3`],[`o`,106,95,4,`#ffc978`],[`p`,157,90,-3,`#fbebd3`],[`y`,207,93,5,`#f2a3a0`],[`c`,253,90,-4,`#fbebd3`],[`a`,300,94,3,`#ffc978`],[`t`,341,90,-5,`#fbebd3`],[`I`,212,182,-4,`#f2a3a0`],[`n`,254,184,4,`#fbebd3`],[`n`,306,181,-3,`#ffc978`]],t=(t,n=0)=>e.map(([e,r,i,a,o])=>`<text x="${r}" y="${i+n}" transform="rotate(${a} ${r} ${i})" text-anchor="middle" ${t.replace(`FILL`,o)}>${e}</text>`).join(``);return l7(`<svg viewBox="0 0 380 206" role="img" aria-label="Copycat Inn">
    <g stroke-linejoin="round" stroke-linecap="round">
      <path d="M83 57 L85 33 L103 47z M112 47 L131 35 L131 59z" fill="#5a3524" stroke="#5a3524" stroke-width="13"/>
      ${t(`fill="#3a2119" stroke="#3a2119" stroke-width="19"`,6)}
      ${t(`fill="#5a3524" stroke="#5a3524" stroke-width="18"`)}
      <path d="M85 55 L87 38 L101 48z M113 48 L128 40 L129 57z" fill="#ffc978" stroke="#ffc978" stroke-width="4"/>
      <path d="M89 51 L90 44 L96 48.500z M118 49 L125 45 L125 52z" fill="#f2a3a0"/>
      ${t(`fill="FILL" stroke="FILL" stroke-width="8"`)}
      ${t(`fill="none" stroke="#96603c" stroke-width="4.4" stroke-dasharray="6 5" stroke-linecap="butt"`)}
      ${t(`fill="FILL"`)}
    </g>
    <g transform="translate(74 116) rotate(-14) scale(1.150)" color="#c8505a"><g fill="#5a3524" stroke="#5a3524" stroke-width="9" stroke-linejoin="round">${n9}</g><g fill="#c8505a">${n9}</g></g>
  </svg>`,`logo`)}()),$(`p.tagline`,null,`Five sleepless animals. They catch whatever your face and breath do.`),$(`div.choices`,null,t,this.button(`felt.moss`,`Play in Paw Mode`,{type:`playPaw`},`paw`,`keyboard or touch, no camera`),this.button(`snow-entry`,`Snow Day`,{type:`snowday`},`clock`,`study timer with lofi`)),n,$(`div.links`,null,this.button(`link`,`Guestbook`,{type:`guestbook`},`book`),this.button(`link`,`Settings`,{type:`openSettings`},`gear`))))}consent(e){let t=this.button(`felt.berry`,`Turn on my camera`,{type:`agree`},`camera`);t.dataset.first=``;let n=e.health&&!e.health.hasKey;return $(`section.screen.middle`,{"aria-labelledby":`consent-h`},$(`div.paper.consent`,null,$(`h2`,{id:`consent-h`},`Before the camera wakes up`),$(`ul.facts`,null,...a.map(e=>$(`li`,null,E7(e.icon),$(`div`,null,$(`h3`,null,e.title),$(`p`,null,e.text))))),$(`p.fine`,null,xf),n?$(`p.notice`,{role:`note`},`No Presage API key was found on the server, so the camera cannot start yet. Paw Mode works right now.`):null,$(`div.row`,null,t,this.button(`felt.moss`,e.nightWaits?`Carry on in Paw Mode`:`Play without a camera`,{type:`playPaw`},`paw`),this.button(`link.dark`,e.nightWaits?`Back to the night`:`Back`,{type:`decline`}))))}setupScreen(){let e=$(`video.preview`,{playsinline:!0,"aria-label":`Your camera, mirrored`});e.muted=!0;let t=$(`h2`),n=$(`p.setup-text`,{"aria-live":`polite`}),r=$(`div.thread`),i=$(`div.setup-pip`,{"aria-hidden":`true`},e9(`pip`)),a=this.button(`link.dark`,`Skip this step`,{type:`skipStep`});a.hidden=!0;let o=$(`section.screen.setup`,{"aria-label":`Camera setup`},$(`div.mirror-frame`,null,e,$(`div.mirror-wait`,null,E7(`camera`))),$(`div.paper.setup-note`,null,i,$(`div`,null,t,n,r,$(`div.row`,null,a,this.button(`link.dark`,`Use Paw Mode instead`,{type:`playPaw`}))))),s=`awake`;return this.setupView={root:o,update:(c,l)=>{e.srcObject!==l&&(e.srcObject=l,l&&e.play().catch(()=>{})),d7(o,`data-step`,c.step),d7(o,`data-live`,l?``:null),u7(t,_h[c.step].title),u7(n,c.hint??_h[c.step].text),f7(r,`--p`,c.progress.toFixed(2)),u7(a.querySelector(`.label`),c.step===`find`?`Start anyway`:`Skip this step`),a.hidden=!c.canSkip;let u=c.step===`smile`&&c.progress>.35?`smile`:`awake`;u!==s&&(s=u,i.replaceChildren(e9(`pip`,s)))}},o}setSetup(e,t){this.setupView?.update(e,t)}nightScreen(e){return this.night=new a9(this.act,e,this.button(`felt.berry.knock`,`Open the door`,{type:`openDoor`},`door`),this.iconButton(`pause`,`Pause`,{type:`pause`},`Esc`)),this.night.root}setNight(e){this.night?.update(e)}lightsOutScreen(){let e=$(`h2`),t=$(`p`),n=$(`div.thread.light`),r=$(`button.felt.dusk`,null,E7(`eyesClosed`),$(`span.label`,null,`Hold to close your eyes`,$(`small`,null,`or hold Space`)));i9(r,e=>this.act({type:`holdEyes`,on:e}));let i=$(`section.screen.lights`,{"aria-label":`Lights out`},$(`div.lights-text`,null,e,t),$(`div.lights-hold`,null,n,r));return this.lights=r=>{d7(i,`data-phase`,r.phase),u7(e,{close:`Lights out`,wait:`Shhh…`,open:`Good morning`}[r.phase]),u7(t,{close:r.unseen?`The inn cannot see you just now. Rest anyway, the chime will come.`:`Everyone is asleep. Close your eyes until the chime, about four seconds.`,wait:`Stay like that. Listen for the chime.`,open:r.paw?`Let go to open your eyes.`:`Open your eyes.`}[r.phase]),f7(n,`--p`,r.progress.toFixed(2))},i}setStudy(e){this.study?.update(e)}setLightsOut(e){this.lights?.(e)}morning(e){let t=e.result,n=e.night<3?this.button(`felt.berry`,`On to night ${e.night+1}`,{type:`nextNight`},`door`):this.button(`felt.berry`,`Read the guestbook`,{type:`guestbook`},`book`);return n.dataset.first=``,this.postcardNote=$(`p.fine`,{role:`status`}),$(`section.screen.morning`,{"aria-labelledby":`morning-h`},$(`div.paper.morning-card`,null,$(`h2`,{id:`morning-h`},e.night===3?`The whole inn slept`:`Everyone slept in`),t?this.reasons(t):null,t&&t.keepsakes.length>0?$(`div.keeps`,null,$(`span.hand`,null,t.keepsakes.length<mx[t.night].length?`From guests who slept right through`:`Left on the pillows`),$(`ul`,null,...t.keepsakes.map(e=>$(`li`,{title:`${xx[e]} left ${s7[e].name}`},l7(s7[e].art),$(`span.sr`,null,`${xx[e]} left ${s7[e].name}`))))):null,$(`p.hand`,null,e.save.nights[e.night]?.skyline.length?i[e.breathFrom]:`No breath was recorded last night, so these are ordinary hills.`),$(`div.row`,null,n,this.button(`felt.honey`,`Save postcard`,{type:`savePostcard`},`card`)),this.postcardNote,$(`div.row.quiet`,null,e.night<3?this.button(`link.dark`,`Guestbook`,{type:`guestbook`}):this.button(`link.dark`,`Play night 1 again`,{type:`nextNight`}),this.button(`link.dark`,`Front door`,{type:`home`}))))}reasons(e){let t=w7.goodNeighbours[e.night],n=w7.strayGiggles[e.night],r=e.goodNeighbours>=t,i=e.strayGiggles<=n,a=`${e.goodNeighbours||`No one`} nodded off beside a sleeper`,o=e.strayGiggles===0?`Not one stray giggle`:e.strayGiggles===1?`One stray giggle`:`${e.strayGiggles} stray giggles`,s=[[!0,`Everyone fell asleep`],[r,r?a:`${a}. Try for ${t}.`],[i,i?o:`${o}. Try for ${n} or fewer.`]];return $(`ul.reasons`,{"aria-label":`${e.stars} of 3 stars`},...s.map(([e,t])=>$(`li`,null,E7(`star`,e?`star on`:`star`),$(`span`,null,t),$(`span.sr`,null,e?` (star earned)`:` (no star)`))))}postcard(e){this.postcardNote&&u7(this.postcardNote,{busy:`Licking the stamp…`,saved:`Saved with your downloads.`,failed:`The postcard smudged. Please try again.`}[e])}guestbook(e){let{save:t}=e,n=new Set(x7.flatMap(e=>t.nights[e]?.keepsakes??[])),r=e=>{let n=t.nights[e],r=C5(t,e);return $(`article.entry`,null,$(`header`,null,$(`h3`,null,`Night ${e}`),n?t9(n.stars):null),n?function(e){let t=Math.max(2,e.length),n=Array.from({length:t},(n,r)=>[r/(t-1)*200,47-(e[r]??0)*30]),r=n.slice(1).map(([e,t],r)=>{let[i,a]=n[r],o=(i+e)/2;return`C${o.toFixed(1)} ${a.toFixed(1)} ${o.toFixed(1)} ${t.toFixed(1)} ${e.toFixed(1)} ${t.toFixed(1)}`}).join(` `);return l7(`<svg viewBox="0 8 200 44" preserveAspectRatio="xMidYMax slice" aria-hidden="true"><rect width="200" height="60" fill="#f6cfa6"/><circle cx="156" cy="20" r="9" fill="#fff1cf"/><path d="M0 60 L0 ${n[0][1].toFixed(1)} ${r} L200 60z" fill="#7284ad" stroke="#eaf1fa" stroke-width="2.4" stroke-linejoin="round"/><path d="M0 60 V49 q50-7 100-1 t100-3 v15z" fill="#eaf1fa"/></svg>`,`skyline`)}(n.skyline):$(`div.skyline.empty`,null,r?`No one has slept here yet`:`Still snowed in`),this.withDisabled(this.button(`link.dark`,n?`Host it again`:`Host this night`,{type:`replayNight`,night:e}),!r))},i=this.button(`felt.berry`,`Close the book`,{type:`home`},`door`);return i.dataset.first=``,$(`section.screen.middle`,{"aria-labelledby":`book-h`},$(`div.book`,null,$(`div.leaf.left`,null,$(`h2`,{id:`book-h`},`Guestbook`),r(1),r(2)),$(`div.leaf.right`,null,r(3),$(`div.shelf`,null,$(`h3`,null,`Keepsakes`),$(`ul`,null,...C7.map(e=>n.has(e)?$(`li`,{title:`From ${xx[e]}: ${s7[e].name}`},l7(s7[e].art),$(`span`,null,xx[e])):$(`li.missing`,null,$(`i`,{"aria-hidden":`true`},`?`),$(`span`,null,xx[e]))))),$(`div.row`,null,i))))}withDisabled(e,t){return e.disabled=t,e}setDialog(e,t){if(this.modal.firstChild===null&&e&&(this.focusBefore=document.activeElement),this.stage.inert=e!==null,document.body.toggleAttribute(`data-dialog`,e!==null),!e){this.modal.replaceChildren();let e=this.focusBefore instanceof HTMLElement&&this.focusBefore.isConnected?this.focusBefore:null;(this.night?this.stage:e??this.stage).focus({preventScroll:!0}),this.focusBefore=null;return}let n=this.dialogContent(e,t),r=$(`div.paper.sheet.${e.kind}`,{role:`dialog`,"aria-modal":`true`,"aria-labelledby":`dialog-h`},...n);this.modal.replaceChildren(r),(r.querySelector(`[data-first]`)??r.querySelector(`button`))?.focus({preventScroll:!0})}dialogContent(e,t){let n=e=>$(`h2`,{id:`dialog-h`},e),r=e=>(e.dataset.first=``,e),i=e=>{if(e.then===`menu`)return[r(this.button(`felt.berry`,`All right`,{type:`resume`},`door`))];let t=this.button(`felt.moss`,e.then===`night`?`Carry on in Paw Mode`:`Play in Paw Mode`,{type:`playPaw`},`paw`),n=this.button(`felt.berry`,`Turn the camera back on`,{type:`retryCamera`},`camera`),i=this.button(`link.dark`,`Leave for the front door`,{type:`home`});return e.away?[r(n),t,i]:[r(t),n,i]};switch(e.kind){case`pause`:return[$(`div.pause-side`,null,n(`Taking a breather`),$(`p`,null,`The night waits for you.`),$(`div.stack`,null,r(this.button(`felt.berry`,`Back to the inn`,{type:`resume`},`door`)),this.button(`felt.honey`,`Settings`,{type:`openSettings`},`gear`),t.paw?this.button(`felt.moss`,`Use my camera`,{type:`retryCamera`},`camera`):this.button(`felt.moss`,`Switch to Paw Mode`,{type:`playPaw`},`paw`),this.button(`link.dark`,`Leave for the front door`,{type:`home`}))),this.howTo(t.paw)];case`settings`:return this.settingsContent(n,r);case`cameraOff`:return[n(`The camera is off`),$(`p`,null,[e.away?`You were away for a while, so the inn turned your camera off.`:``,e.then===`night`?`Your night is right where you left it.`:``].join(` `).trim()),$(`div.stack`,null,...i(e))];case`failure`:{let t=gh[e.reason],i=this.button(`felt.berry`,`Try the camera again`,{type:`retryCamera`},`camera`),a=this.button(`felt.moss`,`Play in Paw Mode`,{type:`playPaw`},`paw`);return[n(t.title),$(`p`,null,t.text),$(`div.stack`,null,...t.retry?[r(i),a]:[r(a)],this.button(`link.dark`,`Leave for the front door`,{type:`home`}))]}case`gpuLost`:return[n(`The lanterns flickered`),$(`p`,null,`The graphics driver took a break. The inn usually comes back by itself. If not, reload the page.`),$(`div.stack`,null,r(this.button(`felt.berry`,`Reload`,{type:`reload`})))];case`endStudy`:return[n(`Stop in the middle?`),$(`p`,null,`This focus is not over yet. Its minutes still count, the round does not.`),$(`div.stack`,null,r(this.button(`felt.berry`,`Keep going`,{type:`studyKeep`},`play`)),this.button(`felt.honey`,`End the session`,{type:`studyEndNow`},`door`))];case`fatal`:return[n(`The inn could not open`),$(`p`,null,e.detail),$(`div.stack`,null,r(this.button(`felt.berry`,`Reload`,{type:`reload`})))]}}howTo(e){let t=e?[[`Space`,`hold to breathe in, let go to breathe out`],[`S`,`hold to smile`],[`B`,`tap to blink`],[`E`,`hold to close your eyes`],[`W`,`hold to gasp`]]:[[`Your face`,`smiles, blinks and closed eyes are caught`],[`Your breath`,`slow and easy works best`]];return t.push([`1 to 5`,`give a guest a room`],[`← →`,`visit another guest`],[`M`,`sound on or off`]),$(`dl.howto`,null,...t.map(([e,t])=>$(`div`,null,$(`dt`,null,e),$(`dd`,null,t))))}settingsContent(e,t){let n=this.settings,r=$(`input`,{type:`range`,min:`0`,max:`100`,step:`5`,value:String(Math.round(n.volume*100)),id:`volume`,oninput:()=>this.act({type:`settings`,patch:{volume:Number(r.value)/100}})}),i=(e,t,n)=>{let r=$(`input`,{type:`checkbox`,checked:t,onchange:()=>this.act({type:`settings`,patch:n(r.checked)})});return $(`label.toggle`,null,$(`span`,null,e),r,$(`i.switch`,{"aria-hidden":`true`}))},a=$(`div.erase`),o=()=>{let e=$(`button.felt.honey`,{onclick:()=>s(!0)},`Keep it`);a.replaceChildren($(`p`,null,`Tear out every page? Stars, keepsakes, skylines and Snow Day times go for good.`),$(`div.row`,null,$(`button.felt.berry`,{onclick:()=>{this.act({type:`erase`}),s(!0,!0)}},`Erase it all`),e)),e.focus()},s=(e=!1,t=!1)=>{let n=$(`button.link.dark`,{onclick:o},E7(`book`),$(`span.label`,null,`Erase guestbook`));a.replaceChildren(n,...t?[$(`p.fine`,null,`All pages erased.`)]:[]),e&&n.focus()};return s(),[e(`Settings`),$(`div.fields`,null,$(`label.slider`,{for:`volume`},$(`span`,null,`Volume`),r),i(`Mute all sound`,n.muted,e=>({muted:e})),i(`Reduced motion`,n.reducedMotion,e=>({reducedMotion:e}))),a,$(`div.stack`,null,t(this.button(`felt.berry`,`Done`,{type:`closeSettings`})))]}setSource(e,t,n){document.body.toggleAttribute(`data-lamp`,n.dim);let r=n.gain.toFixed(1);if(r!==this.gain&&document.body.style.setProperty(`--camera-gain`,this.gain=r),e!==this.source&&(this.source=e,document.body.dataset.source=e,this.mirror=null,e===`none`&&this.badge.replaceChildren(),e===`paw`&&this.badge.replaceChildren($(`div.patch`,{"data-testid":`paw-label`},E7(`paw`),$(`span`,null,$(`b`,null,`Paw Mode`),$(`span.sr`,null,`: `),$(`small`,null,`simulated signals`)))),e===`camera`)){let e=l7(`<svg viewBox="0 0 48 48" aria-hidden="true"><ellipse cx="24" cy="24" rx="18" ry="19" fill="#f8dcc0"/><path class="m-eyes" fill="none" stroke="#2b1d1a" stroke-width="3.400" stroke-linecap="round"/><path class="m-mouth" fill="none" stroke="#2b1d1a" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg>`),t=$(`div.hand-mirror`,{title:`What the inn sees in you`},e);this.badge.replaceChildren($(`div.patch.live`,{role:`group`,"aria-label":`Camera is on`},t,$(`span`,null,$(`b`,null,$(`i.lamp`,{"aria-hidden":`true`}),`Camera on`)),$(`button.stop`,{onclick:()=>this.act({type:`stopCamera`}),"aria-label":`Stop camera`},`Stop`))),this.mirror={root:t,eyes:e.querySelector(`.m-eyes`),mouth:e.querySelector(`.m-mouth`)}}if(this.mirror){let e=function(e,t,n){let r=1+e*8;return{mouth:n>.5&&e<.5?`M24 28 a3.5 4 0 1 0 .1 0z`:`M${16-e*1.5} ${30-e*1.5} Q24 ${30+r} ${32+e*1.5} ${30-e*1.5}`,eyes:t?`M12.5 20 q4 4 8 0 M27.5 20 q4 4 8 0`:`M16.5 18 v3.5 M31.5 18 v3.5`}}(Math.round(t.smile*10)/10,t.eyesClosed,t.surprise);d7(this.mirror.mouth,`d`,e.mouth),d7(this.mirror.eyes,`d`,e.eyes),d7(this.mirror.root,`data-foggy`,t.tracking===`ok`||t.tracking===`warming`?null:``)}}setSettings(e){this.settings=e,this.study?.setSettings(e),document.documentElement.toggleAttribute(`data-still`,e.reducedMotion)}feedback(e,t,n){let r=$(`div.toast`,{"data-tone":t},E7(n),e);this.toasts.replaceChildren(r),setTimeout(()=>r.remove(),T7)}announce(e){this.liveFlip=!this.liveFlip,this.live.textContent=this.liveFlip?e:`${e}\xA0`}};function i9(e,t){let n=!1,r=r=>{r!==n&&(n=r,e.classList.toggle(`held`,n),t(n))};e.addEventListener(`pointerdown`,t=>{t.button===0&&(t.preventDefault(),e.setPointerCapture(t.pointerId),r(!0))});for(let t of[`pointerup`,`pointercancel`,`lostpointercapture`,`blur`])e.addEventListener(t,()=>r(!1));e.addEventListener(`contextmenu`,e=>e.preventDefault()),e.addEventListener(`keydown`,e=>{(e.code===`Space`||e.code===`Enter`)&&(e.preventDefault(),e.stopPropagation(),r(!0))}),e.addEventListener(`keyup`,e=>{(e.code===`Space`||e.code===`Enter`)&&(e.preventDefault(),e.stopPropagation(),r(!1))})}var a9=class{root;act;guests=new Map;tag;tagName=$(`b`);tagThread=$(`div.thread`);door;note;noteText=$(`p`);noteIcon=$(`div.need`);steps=$(`div.steps`,{"aria-hidden":`true`});rack;rackTitle=$(`h2`);rackNote=$(`p.rack-note`,{"aria-live":`polite`});keys=new Map;lost=$(`div.lost`,{role:`status`,hidden:!0},E7(`watch`),$(`span`));paws=new Map;noteKey=``;rackKey=``;stepKey=``;joke=0;constructor(e,t,n,r){this.act=e,this.door=n,n.hidden=!0,this.tag=$(`div.guest-tag`,{hidden:!0},this.tagName,this.tagThread),this.note=$(`div.paper.note`,{hidden:!0},this.noteIcon,$(`div`,null,this.noteText,this.steps));let i=$(`div.beds`,{role:`group`,"aria-label":`Guests tonight`}),a=$(`div.cluster`,null,$(`span.night-name`,null,`Night ${t.night}`),i);this.guestRow=i;let o=$(`div.board`,{role:`group`,"aria-label":`Rooms`});o.append(l7(`<svg class="yarn" viewBox="0 0 300 200" preserveAspectRatio="none" aria-hidden="true"><path data-a="moon" data-b="quilt" d="M50 58 Q100 78 150 58"/><path data-a="quilt" data-b="attic" d="M150 58 Q200 78 250 58"/><path data-a="quilt" data-b="hearth" d="M150 58 Q142 108 150 152"/><path data-a="attic" data-b="pantry" d="M250 58 Q258 108 250 152"/><path data-a="hearth" data-b="pantry" d="M150 152 Q200 172 250 152"/></svg>`,`yarn`)),S7.forEach((t,n)=>{let r=$(`span.hook`),i=$(`button.key`,{"data-room":t,onclick:()=>e({type:`chooseRoom`,room:t}),onpointerenter:()=>e({type:`previewRoom`,room:t}),onpointerleave:()=>e({type:`previewRoom`,room:null}),onfocus:()=>e({type:`previewRoom`,room:t}),onblur:()=>e({type:`previewRoom`,room:null})},r,$(`span.key-name`,null,$(`kbd`,null,String(n+1)),Sx[t]));this.keys.set(t,{el:i,hook:r}),o.append(i)}),o.append($(`span.entry-door`,{"aria-hidden":`true`},E7(`door`))),this.rack=$(`div.rack`,{hidden:!0},$(`div.rack-head`,null,this.rackTitle),o,this.rackNote),this.root=$(`section.screen.night`,{"aria-label":`Night ${t.night}`},a,$(`div.corner`,null,r),this.lost,this.tag,n,this.note,this.rack,t.paw?this.pads():null)}guestRow;pads(){let e=(e,t,n,r)=>{let i=$(`button.pad`,{"data-pad":e,"aria-label":r?`Hold to ${t.toLowerCase()} (key ${n})`:`${t} (key ${n})`},E7(e===`none`?`surprise`:e),$(`span.pad-name`,null,t),$(`kbd`,{"aria-hidden":`true`},n));return r?i9(i,e=>this.act({type:`paw`,input:{[r]:e}})):(i.addEventListener(`pointerdown`,e=>{e.preventDefault(),this.act({type:`pawBlink`})}),i.addEventListener(`click`,e=>{e.detail===0&&this.act({type:`pawBlink`})})),this.paws.set(e,i),i};return $(`div.pads`,{role:`group`,"aria-label":`Paw Mode controls`},e(`breath`,`Breathe in`,`Space`,`inhale`),e(`smile`,`Smile`,`S`,`smile`),e(`blink`,`Blink`,`B`,null),e(`eyesClosed`,`Close eyes`,`E`,`eyesClosed`),e(`none`,`Gasp`,`W`,`surprise`))}update(e){let{snapshot:t,signal:n,guide:r}=e;this.updateGuests(e);let i=t.guests.find(e=>e.id===t.attending),a=i&&(i.phase===`awake`||i.phase===`drowsy`);this.tag.hidden=!a||!e.anchors.guest||e.choosing!==null,a&&e.anchors.guest&&(u7(this.tagName,xx[i.id]),f7(this.tagThread,`--p`,i.sleepiness.toFixed(2)),s9(this.tag,e.anchors.guest)),this.door.hidden=e.knocking===null,e.knocking&&(u7(this.door.querySelector(`.label`),`${xx[e.knocking]} is knocking. Open up!`),this.door.classList.toggle(`free`,e.anchors.door===null),e.anchors.door?s9(this.door,e.anchors.door):this.door.style.transform=``),this.updateRack(e);let o=r!==null&&e.choosing===null&&!e.settling;if(this.note.hidden=!o,r){let e=`${r.guest}/${r.need}/${r.mode}/${r.text}`;e!==this.noteKey&&(this.noteKey=e,this.noteIcon.replaceChildren(e9(r.guest,r.need===`smile`?`smile`:`awake`),$(`span.need-icon`,null,E7(r.need))),u7(this.noteText,r.text),d7(this.note,`data-mode`,r.mode),d7(this.note,`data-guest`,r.guest),d7(this.note,`data-need`,r.need));let t=r.need===`breath`?n.breath.level:r.need===`smile`||r.need===`still`?n.smile:+!!n.eyesClosed;f7(this.noteIcon,`--echo`,t.toFixed(2))}this.updateSteps(i);let s={breath:n.breath.phase===`inhale`,smile:n.smile>.4,eyesClosed:n.eyesClosed,none:n.surprise>.4};for(let[e,t]of this.paws)t.classList.toggle(`wanted`,o&&e===r?.need),t.classList.toggle(`lit`,s[e]===!0);let c=n.source===`camera`,l=c&&t.frozen,u=c&&!l&&o&&r?.need===`breath`&&!n.breath.ready;this.lost.hidden=!l&&!u,l?u7(this.lost.lastElementChild,n.hint??`Where did you go? The night waits.`):u&&u7(this.lost.lastElementChild,n.hint??`${xx[r.guest]} cannot feel your breath yet. Sit still, shoulders in view.`)}updateSteps(e){let t=``,n=[];if(e?.id===`tofu`){let t=this.joke=e.gag?.index??this.joke;n=[0,1,2].map(e=>({done:e<t,now:e===t}))}else if(e?.id===`mochi`&&e.copy){let{step:t,sequence:r,showing:i}=e.copy;n=r.map((e,n)=>({done:n<t,now:n===t,...n<t||n===t&&i?{icon:e}:{}}))}(t=n.map(e=>`${+!!e.done}${+!!e.now}${e.icon??``}`).join(`|`))!==this.stepKey&&(this.stepKey=t,this.steps.replaceChildren(...n.map(e=>$(`i`,{"data-done":e.done,"data-now":e.now},e.icon?E7(e.icon):null))))}updateGuests(e){for(let t of e.snapshot.guests){let n=this.guests.get(t.id);if(!n){let e=$(`span.bed-art`),r=$(`button.bed`,{"data-guest":t.id,onclick:()=>this.act({type:`attend`,guest:t.id})},e);n={el:r,art:e,state:``},this.guests.set(t.id,n),this.guestRow.append(r)}let r=e.snapshot.attending===t.id,i=`${t.phase}/${r}`;if(i===n.state)continue;n.state=i;let a=t.phase===`asleep`?`asleep`:t.phase===`drowsy`?`drowsy`:`awake`;n.art.replaceChildren(e9(t.id,a),...t.phase===`asleep`?[E7(`zzz`,`zzz`)]:t.phase===`knocking`?[E7(`door`,`zzz`)]:[]);let o={away:`on the way`,knocking:`at the door`,choosing:`waiting for a room`,walking:`walking to bed`,awake:`awake`,drowsy:`getting sleepy`,asleep:`asleep`}[t.phase];d7(n.el,`aria-label`,`${xx[t.id]}, ${o}`),d7(n.el,`title`,`${xx[t.id]}: ${o}`),d7(n.el,`data-phase`,t.phase),d7(n.el,`aria-pressed`,String(r)),n.el.disabled=t.phase!==`awake`&&t.phase!==`drowsy`}}updateRack(e){let{choosing:t,hoverRoom:n,snapshot:r}=e;if(this.rack.hidden=t===null,!t){this.rackKey=``;return}let i=`${t}/${n}/${S7.map(e=>`${r.roomOf[e]}${r.guests.find(t=>t.id===r.roomOf[e])?.phase}`).join()}`;if(i!==this.rackKey){this.rackKey=i,u7(this.rackTitle,`A room for ${xx[t]}?`);for(let[e,{el:t,hook:i}]of this.keys){let a=r.roomOf[e],o=r.guests.find(e=>e.id===a)?.phase===`asleep`;i.replaceChildren(a?e9(a,o?`asleep`:`awake`):l7(o9,`key-art`),...a&&o?[E7(`zzz`,`zzz`)]:[]),d7(t,`data-taken`,a?``:null),d7(t,`aria-disabled`,a?`true`:null),d7(t,`data-hot`,e===n&&!a?``:null);let s=e5(e,r).map(e=>`${xx[e.guest]} ${e.asleep?`asleep`:`awake`}`);d7(t,`aria-label`,a?`${Sx[e]}, taken by ${xx[a]}`:`${Sx[e]}, ${s.length?`next to ${s.join(` and `)}`:`nobody next door`}`)}for(let e of this.rack.querySelectorAll(`.yarn path`)){let{a:t,b:i}=e.dataset,a=t===n?i:i===n?t:null;d7(e,`data-hot`,a&&n&&!r.roomOf[n]?r.roomOf[a]?`guest`:`empty`:null)}u7(this.rackNote,n&&!r.roomOf[n]?function(e,t,n){let r=e5(t,n);if(r.length===0)return`${Sx[t]}: nobody next door.`;let i=r.map(e=>`${xx[e.guest]} (${e.asleep?`asleep`:`awake`})`).join(` and `),a=r.filter(e=>!e.asleep).map(e=>xx[e.guest]),o=`${Sx[t]}: next to ${i}.`;return e===`tofu`?`${o} Big laughs may wake ${r.map(e=>xx[e.guest]).join(` and `)}.`:a.length===0?`${o} Sleepers next door are soothing.`:a.length===1&&a[0]===`Tofu`?`${o} Tofu's jokes travel through walls.`:o}(t,n,r):t===`tofu`?`Tofu is a joker. Sleepers next door may giggle.`:Object.keys(r.roomOf).length===0?`Pick a key. Yarn joins rooms that share a wall or floor.`:`Moods travel along the yarn. Sleepers calm their neighbours.`)}}},o9=`<svg viewBox="0 0 48 48" aria-hidden="true"><path d="M24 4 v6" stroke="#4a2c1e" stroke-width="3" stroke-linecap="round"/><circle cx="24" cy="15" r="7" fill="none" stroke="#e8b04a" stroke-width="5"/><path d="M24 22 v20 M24 33 h7 M24 40 h8" stroke="#e8b04a" stroke-width="5" stroke-linecap="round"/><path d="M19.500 11.500 a6 6 0 0 1 4-2.500" stroke="#fff1cf" stroke-width="1.800" stroke-linecap="round" fill="none"/></svg>`;function s9(e,t){let n=e.offsetWidth/2+10,r=Math.min(window.innerWidth-n,Math.max(n,t.x)),i=Math.min(window.innerHeight-24,Math.max(96+e.offsetHeight,t.y));e.style.transform=`translate(${r.toFixed(1)}px, ${i.toFixed(1)}px) translate(-50%, -100%)`}var c9={title:[`consent`,`night`,`guestbook`,`snowday`],consent:[`setup`,`title`,`night`],setup:[`night`,`title`,`consent`],night:[`lightsOut`,`title`,`setup`,`consent`],lightsOut:[`morning`,`title`,`setup`,`consent`],morning:[`night`,`guestbook`,`title`],guestbook:[`title`,`night`,`consent`],snowday:[`title`]};function l9(e,t){return c9[e].includes(t)}var u9=1/30,d9=.25,f9=class{acc=0;lastMs=null;frame(e,t,n){let r=this.lastMs===null?0:Math.min(d9,Math.max(0,(e-this.lastMs)/1e3));if(this.lastMs=e,!n)return this.acc=0,{dtS:r,steps:0};this.acc+=r*t;let i=Math.floor(this.acc/u9+1e-9);return this.acc=Math.max(0,this.acc-i*u9),{dtS:r,steps:i}}},p9=new Set([`localhost`,`127.0.0.1`,`[::1]`]),m9=2.6,h9=2e3,g9=.4,_9=12,v9=15,y9=1e4,b9=2.5,x9=[`no-key`,`auth`,`credits`,`network`,`no-camera`,`camera-busy`,`low-fps`,`metric-not-authorized`,`unknown`,`denied`,`no-picture`,`browser`,`unsupported`,`slow-camera`,`online`];function S9(e){if(typeof e!=`object`||!e)return`unknown`;let{reason:t,name:n,message:r}=e;return n===`NotAllowedError`||n===`SecurityError`?`denied`:x9.find(e=>e===t||e===r)||(n===`NotFoundError`||n===`OverconstrainedError`?`no-camera`:n===`NotReadableError`||n===`AbortError`?`camera-busy`:`unknown`)}var C9=class{screen=`title`;dialog=null;save;night;d;stepper=new f9;guide=new Ex;guideModel=null;guideSpoken=``;health=null;result=null;skyline=[];pawClockMs;lastFrameMs;dialogBelow=null;hidden=!1;nightRunning=!1;settleS=null;hoverRoom=null;holdingEyes=!1;cameraWanted=!1;agreed=!1;cancelAway=null;breathSources=new Set;cameraTicket=0;study;stopStudyClock=null;gagRunning=!1;copyMissed=!1;lastCaught=new Map;simTimeS=0;setup=null;constructor(e){this.d=e,this.save=e.store.load(),this.night=S5(this.save),this.lastFrameMs=e.now(),this.pawClockMs=this.lastFrameMs,this.study=new p5(this.save.study,e.speed,e.wall())}start(){this.applySettings(),this.showSavedSkyline(),this.go(`title`,!0),this.study.view===`offer`&&this.openSnowDay()}setHealth(e){this.health=e,this.screen===`consent`&&this.d.ui.setScreen(`consent`,this.context())}frame(e){let{hub:t,sim:n,view:r,audio:i}=this.d,a=t.state.source===`paw`,o=a?this.d.speed:1,s=(this.screen===`night`||this.screen===`lightsOut`)&&!this.paused,{dtS:c,steps:l}=this.stepper.frame(e,o,s),u=Math.max(0,e-this.lastFrameMs);if(this.lastFrameMs=e,l>0){let r=a?this.pawClockMs:e,i=a&&o>1?l*u9*1e3:a?u:0;for(let e=1;e<=l&&(t.update(r+i*e/l),t.state.breath.ready&&this.breathSources.add(a?`paw`:`camera`),this.route(n.step(this.simSignal(),t.drainEvents())),this.screen===`night`||this.screen===`lightsOut`);e++);a&&(this.pawClockMs=r+i)}else a&&(this.pawClockMs+=o>1&&s?0:u),t.update(a?this.pawClockMs:e),s||t.drainEvents();this.watchCamera(),this.setup&&this.screen===`setup`&&!this.dialog&&this.stepSetup(c);let d=t.state;this.screen===`snowday`&&this.stepStudy();let f=this.nightRunning||this.screen===`morning`?n.snapshot:null;r.render(f,d,this.paused&&this.screen!==`snowday`?0:c),i.update(f,d,c),this.showSource(),this.screen===`night`&&this.presentNight(n.snapshot,d),this.screen===`lightsOut`&&this.presentLightsOut(n.snapshot)}showSource(){let{hub:e,ui:t}=this.d,n=e.state,r=e.stream!==null||n.source===`camera`&&n.tracking!==`off`;t.setSource(r?`camera`:n.source===`paw`?`paw`:`none`,n,{dim:r&&e.dim===!0,gain:e.gain??1})}get paused(){return this.dialog!==null||this.hidden}simSignal(){let e=this.d.hub.state;return this.screen===`lightsOut`&&this.holdingEyes?{...e,tracking:`ok`,eyesClosed:!0}:e}route(e){let{sim:t,view:n,audio:r,ui:i}=this.d;if(this.simTimeS+=u9,e.length>0){n.handle(e),r.handle(e),this.copyMissed=!1;for(let t of e)this.react(t)}let a=this.guide.update(t.snapshot,e,u9);this.guideModel=a,a&&a.text!==this.guideSpoken&&(this.guideSpoken=a.text,i.announce(a.text)),this.settleS!==null&&(t.snapshot.allAsleep?(this.settleS-=.03333333333333333)<=0&&(this.settleS=null,t.dispatch({type:`beginLightsOut`}),this.go(`lightsOut`)):this.settleS=null)}react(e){let{ui:t}=this.d;switch(e.type){case`knock`:t.announce(`Knock knock. ${xx[e.guest]} is at the door.`);break;case`caught`:{let n=`${e.guest}/${e.what}`;if(this.simTimeS-(this.lastCaught.get(n)??-1/0)<b9)break;this.lastCaught.set(n,this.simTimeS);let r=xx[e.guest],i={smile:`${r} caught your smile`,blink:`${r} caught your blink`,breath:`${r} breathed with you`,eyesClosed:`${r} is resting too`}[e.what];t.feedback(i,`warm`,e.what);break}case`uncurled`:this.tell(`Hello, Pip!`,`warm`,`smile`);break;case`gagStart`:this.gagRunning=!0;break;case`gagSurvived`:this.tell(this.gagRunning?e.index>=2?`Not even a smirk. Tofu gives up!`:`Straight face! ${e.index+1} of 3`:`Tofu is tired of that joke now`,`warm`,`still`),this.gagRunning=!1;break;case`gagFailed`:this.gagRunning=!1,this.tell(`Ha! Tofu got you. Same joke again.`,`oops`,`giggle`);break;case`copyOk`:this.tell(this.copyMissed?`Mochi lets that one count`:this.isLastCopy(e.step)?`A perfect copycat!`:`Copied!`,`warm`,`star`);break;case`copyMiss`:this.copyMissed=!0,this.tell(`Not quite. Mochi shows you again.`,`oops`,`watch`);break;case`giggleSpread`:this.tell(`The giggles reached ${xx[e.to]}`,`oops`,`giggle`);break;case`drowsy`:this.tell(`${xx[e.guest]} is getting sleepy`,`sleepy`,`zzz`);break;case`stirred`:e.reason===`falseEnding`?this.tell(e.guest===`olive`?`Olive opened one eye. Just checking!`:`${xx[e.guest]} snored so loudly it woke ${xx[e.guest]}`,`news`,`zzz`):this.tell(`${xx[e.guest]} is awake again`,`oops`,`giggle`);break;case`innHop`:this.tell(`What a gasp! The whole inn jumped`,`news`,`surprise`);break;case`asleep`:this.tell(`${xx[e.guest]} is fast asleep`,`sleepy`,`zzz`);break;case`allAsleep`:this.settleS=m9,t.announce(`Every guest is asleep. Time for lights out.`);break;case`chime`:t.announce(`The chime rang. Open your eyes.`);break;case`morning`:this.finishNight(e.result)}}isLastCopy(e){let t=this.d.sim.snapshot.guests.find(e=>e.copy)?.copy;return t!=null&&e>=t.sequence.length-1}tell(e,t,n){this.d.ui.feedback(e,t,n),this.d.ui.announce(e)}presentNight(e,t){let{view:n,ui:r}=this.d,i=t=>e.guests.find(e=>e.phase===t)?.id??null,a=i(`knocking`);r.setNight({snapshot:e,signal:t,guide:this.guideModel,choosing:i(`choosing`),knocking:a,hoverRoom:this.hoverRoom,settling:this.settleS!==null,anchors:{guest:e.attending?n.anchor({guest:e.attending}):null,door:a?n.anchor({door:!0}):null}})}presentLightsOut(e){let t=this.simSignal(),n=e.lightsOut,r=n?.chimed?`open`:t.eyesClosed?`wait`:`close`;this.d.ui.setLightsOut({phase:r,progress:n?.progress??0,signal:t,paw:t.source===`paw`,unseen:t.source===`camera`&&t.tracking!==`ok`})}context(){return{save:this.save,night:this.night,paw:this.d.hub.state.source===`paw`,stream:this.d.hub.stream,result:this.result,health:this.health,cameraSupported:this.d.cameraSupported,online:this.d.online===!0,nightWaits:this.nightRunning,breathFrom:this.breathFrom,study:this.study.model(this.d.wall())}}get breathFrom(){let e=this.breathSources;return e.size===2?`both`:e.has(`paw`)?`paw`:`camera`}go(e,t=!1){(t||l9(this.screen,e))&&(this.screen=e,this.hoverRoom=null,this.d.view.setHover(null),this.releasePaw(),this.d.view.setScreen(e),this.d.audio.setScreen(e),this.d.ui.setScreen(e,this.context()))}show(e){this.dialog=e,this.dialogBelow=null,this.releasePaw(),this.d.ui.setDialog(e,this.context())}releasePaw(){this.holdingEyes=!1,this.d.hub.setPaw({inhale:!1,smile:!1,eyesClosed:!1,surprise:!1})}applySettings(){let e=this.save.settings;this.d.view.setSettings(e),this.d.audio.setSettings(e),this.d.ui.setSettings(e)}showSavedSkyline(){let e=[3,2,1].map(e=>this.save.nights[e]?.skyline).find(e=>e&&e.length>0);e&&this.d.view.setSkyline(e)}beginNight(e){this.night=e,this.result=null,this.settleS=null,this.guide.reset(),this.guideModel=null,this.guideSpoken=``,this.lastCaught.clear(),this.breathSources.clear(),this.nightRunning=!0,this.d.hub.drainEvents(),this.d.sim.dispatch({type:`startNight`,night:e,seed:this.d.seed()}),this.d.hub.beginRecording(),this.go(`night`)}finishNight(e){this.result=e,this.nightRunning=!1,this.skyline=this.d.hub.endRecording(64);let t=this.save.nights[e.night];this.save.nights[e.night]={stars:Math.max(t?.stars??1,e.stars),keepsakes:[...new Set([...t?.keepsakes??[],...e.keepsakes])],skyline:this.skyline},this.d.store.write(this.save),this.d.view.setSkyline(this.skyline.length>0?this.skyline:Array(64).fill(0)),this.go(`morning`)}abandonNight(){this.nightRunning&&this.d.hub.endRecording(64),this.nightRunning=!1,this.settleS=null}playNight(e){C5(this.save,e)&&(this.night=e,this.d.hub.state.source===`none`?this.go(`consent`):this.beginNight(e))}async startCamera(){let{hub:e}=this.d;if(!this.d.cameraSupported)return this.show({kind:`failure`,reason:this.d.online?`online`:`browser`});if(!this.agreed)return this.show(null),this.go(`consent`,!0);let t=++this.cameraTicket;this.show(null),this.setup={step:`starting`,timeS:0,smileS:0,unseenS:0},this.screen!==`setup`&&this.go(`setup`,!0),this.pushSetup();try{if(await e.useCamera(),t!==this.cameraTicket){this.cameraWanted||await e.stop();return}this.cameraWanted=!0,this.setup?.step===`starting`&&this.nextStep(`find`)}catch(e){if(t!==this.cameraTicket)return;await this.cameraFailed(S9(e))}}async cameraFailed(e){this.cameraWanted=!1,this.setup=null,this.show({kind:`failure`,reason:e}),await this.quietStop()}async stopCamera(){this.cameraTicket++,this.cameraWanted=!1,this.setup=null,this.nightRunning&&this.show({kind:`cameraOff`,away:!1,then:`night`}),await this.quietStop(),this.screen===`setup`&&!this.nightRunning&&this.go(`title`),this.d.ui.announce(`Camera is off.`)}async stopWhileAway(){(this.cameraWanted||this.setup)&&(this.cameraTicket++,this.cameraWanted=!1,this.setup=null,this.dialog?.kind!==`gpuLost`&&this.show({kind:`cameraOff`,away:!0,then:this.nightRunning?`night`:this.screen===`setup`?`setup`:`menu`}),await this.quietStop(),this.showSource())}async quietStop(){try{await this.d.hub.stop()}catch{}}watchCamera(){if(!this.cameraWanted)return;let e=this.d.hub.state;if(e.source===`camera`&&e.tracking!==`off`)return;let t=this.d.hub.failure??`unknown`;this.cameraFailed(t)}async switchToPaw(){this.cameraTicket++,this.cameraWanted=!1,this.setup=null,await this.quietStop(),this.d.hub.usePaw(),this.pawClockMs=Math.max(this.pawClockMs,this.d.now()),this.show(null),this.nightRunning?this.backToNight():this.beginNight(this.night)}backToNight(){this.go(this.d.sim.snapshot.lightsOut?`lightsOut`:`night`,!0)}decline(){if(!this.nightRunning)return void this.leave();this.backToNight(),this.show(this.d.hub.state.source===`none`?{kind:`cameraOff`,away:!1,then:`night`}:{kind:`pause`})}openSnowDay(){l9(this.screen,`snowday`)&&(this.cameraTicket++,this.cameraWanted=!1,this.quietStop(),this.go(`snowday`),this.stopStudyClock??=this.d.every(1e3,()=>this.stepStudy()),this.stepStudy())}stepStudy(){let{view:e,audio:t,ui:n}=this.d,r=this.d.wall(),i=this.study.tick(r),a=this.study.state(r);return e.setStudy(a),i?t.setStudy(a,i):t.setStudy(a),i&&this.studyMoved(),n.setStudy(this.study.model(r)),i!==null}studyMoved(){this.d.store.write(this.save);let e=this.study.model(this.d.wall());this.dialog?.kind===`endStudy`&&(e.view!==`running`||e.phase!==`focus`)&&this.show(null);let t=e.phase===`focus`?`Focus ${e.round} of ${e.settings.rounds}.`:`Break time.`;this.d.ui.announce(e.view===`done`?`The session is over.`:e.view===`running`?e.welcomeBack?`Welcome back. Next: ${t}`:e.running?t:`Paused.`:`The timer is ready to set.`)}changeStudy(e){this.screen===`snowday`&&!this.stepStudy()&&e(this.d.wall())&&(this.studyMoved(),this.stepStudy())}endStudy(){let e=this.study.model(this.d.wall());this.screen===`snowday`&&e.view===`running`&&(e.phase===`focus`?this.show({kind:`endStudy`}):this.changeStudy(e=>this.study.end(e)))}leaveSnowDay(){this.stopStudyClock?.(),this.stopStudyClock=null,this.screen===`snowday`&&this.study.again()}nextStep(e){if(this.setup){if(this.setup.step=e,this.setup.timeS=0,this.setup.smileS=0,e===`neutral`){let e=this.cameraTicket;this.d.hub.captureNeutral(h9).then(()=>{e===this.cameraTicket&&this.setup?.step===`neutral`&&this.nextStep(`smile`)},()=>{e===this.cameraTicket&&this.setup?.step===`neutral`&&this.nextStep(`find`)})}e===`done`?(this.setup=null,this.nightRunning?this.backToNight():this.beginNight(this.night)):this.pushSetup()}}stepSetup(e){let t=this.setup;if(!t)return;t.timeS+=e,(t.step===`find`||t.step===`neutral`)&&(t.unseenS+=e);let n=this.d.hub.state,r=n.tracking===`ok`||n.tracking===`warming`;if(t.step===`find`&&r&&n.hint===null&&t.timeS>.8)return this.nextStep(`neutral`);if(t.step===`smile`&&(t.smileS=n.smile>.5?t.smileS+e:0,t.smileS>=g9))return this.nextStep(n.breath.ready?`done`:`breath`);if(t.step===`breath`&&n.breath.ready&&t.timeS>1)return this.nextStep(`done`);this.pushSetup()}pushSetup(){let e=this.setup;if(!e)return;let t=this.d.hub.state,n={starting:0,find:0,neutral:e.timeS*1e3/h9,smile:t.smile,breath:e.timeS/12,done:1}[e.step],r={step:e.step,hint:t.hint,progress:Math.min(1,Math.max(0,n)),canSkip:e.step===`find`?e.unseenS>v9:(e.step===`smile`||e.step===`breath`)&&e.timeS>_9};this.d.ui.setSetup(r,this.d.hub.stream)}act(e){let{hub:t,sim:n,view:r,ui:i}=this.d;switch(e.type){case`playCamera`:this.d.cameraSupported?this.go(`consent`):this.show({kind:`failure`,reason:this.d.online?`online`:`browser`});break;case`agree`:this.agreed=!0,this.startCamera();break;case`decline`:this.decline();break;case`playPaw`:this.switchToPaw();break;case`retryCamera`:this.startCamera();break;case`stopCamera`:this.stopCamera();break;case`skipStep`:this.setup?.step===`smile`?this.nextStep(t.state.breath.ready?`done`:`breath`):(this.setup?.step===`breath`||this.setup?.step===`find`)&&this.nextStep(`done`);break;case`home`:this.leave();break;case`pickNight`:C5(this.save,e.night)&&(this.night=e.night,i.setScreen(`title`,this.context()));break;case`openDoor`:this.screen===`night`&&!this.paused&&n.dispatch({type:`openDoor`});break;case`chooseRoom`:this.chooseRoom(e.room);break;case`previewRoom`:this.hoverRoom!==e.room&&(this.hoverRoom=e.room,r.setHover(e.room?{room:e.room}:null));break;case`attend`:this.screen===`night`&&!this.paused&&n.dispatch({type:`attend`,guest:e.guest});break;case`pause`:this.pause();break;case`resume`:(this.dialog?.kind===`pause`||this.dialog?.kind===`cameraOff`&&this.dialog.then===`menu`)&&this.show(null);break;case`openSettings`:{let e=this.dialog;this.show({kind:`settings`}),this.dialogBelow=e;break}case`closeSettings`:this.dialog?.kind===`settings`&&this.show(this.dialogBelow);break;case`settings`:this.save.settings={...this.save.settings,...e.patch},this.applySettings(),this.d.store.write(this.save);break;case`erase`:{let e=this.save.settings;this.d.store.erase(),this.save={..._5(),settings:e},this.study=new p5(this.save.study,this.d.speed,this.d.wall()),this.night=this.nightRunning?this.night:1,this.skyline=[],r.setSkyline(Array(64).fill(0)),i.announce(`The guestbook is empty again.`),(this.screen===`title`||this.screen===`guestbook`)&&i.setScreen(this.screen,this.context());break}case`nextNight`:this.playNight(this.night<3?this.night+1:1);break;case`replayNight`:this.playNight(e.night);break;case`guestbook`:this.go(`guestbook`);break;case`savePostcard`:this.savePostcard();break;case`paw`:if(this.paused)break;this.screen===`lightsOut`&&e.input.eyesClosed!==void 0&&(this.holdingEyes=e.input.eyesClosed),t.setPaw(e.input);break;case`pawBlink`:this.paused||t.pawBlink();break;case`holdEyes`:this.holdingEyes=e.on&&this.screen===`lightsOut`&&!this.paused;break;case`snowday`:this.openSnowDay();break;case`studySet`:this.screen===`snowday`&&this.study.set(e.patch)&&(this.d.store.write(this.save),this.stepStudy());break;case`studyStart`:this.changeStudy(e=>this.study.start(e));break;case`studyCarryOn`:this.changeStudy(e=>this.study.carryOn(e));break;case`studyToggle`:this.changeStudy(e=>this.study.toggle(e));break;case`studySkip`:this.changeStudy(e=>this.study.skip(e));break;case`studyEnd`:this.endStudy();break;case`studyEndNow`:if(this.dialog?.kind!==`endStudy`)break;this.show(null),this.changeStudy(e=>this.study.end(e));break;case`studyKeep`:this.dialog?.kind===`endStudy`&&this.show(null);break;case`studyAgain`:this.changeStudy(()=>this.study.again());break;case`reload`:this.d.reload()}}chooseRoom(e){let{sim:t,ui:n}=this.d;if(this.screen!==`night`||this.paused)return;let r=t.snapshot.guests.find(e=>e.phase===`choosing`);if(!r)return;let i=t.snapshot.roomOf[e];i?n.announce(`${Sx[e]} is taken by ${xx[i]}.`):(this.hoverRoom=null,this.d.view.setHover(null),t.dispatch({type:`assignRoom`,guest:r.id,room:e}),n.announce(`${xx[r.id]} takes the ${Sx[e]}.`))}async leave(){this.cameraTicket++,this.cameraWanted=!1,this.setup=null,this.abandonNight(),this.leaveSnowDay(),this.show(null),this.night=S5(this.save),this.showSavedSkyline(),this.go(`title`,!0),await this.quietStop()}pause(){this.screen!==`night`&&this.screen!==`lightsOut`||this.dialog||this.show({kind:`pause`})}async savePostcard(){let{ui:e,view:t}=this.d;e.postcard(`busy`);try{let n=await t.capturePostcard(`Night ${this.night} at Copycat Inn`);this.d.download(n,`copycat-inn-night-${this.night}.png`),e.postcard(`saved`)}catch{e.postcard(`failed`)}}fatal(e){this.cameraTicket++,this.cameraWanted=!1,this.setup=null,this.stopStudyClock&&(this.stopStudyClock(),this.stopStudyClock=null,this.d.audio.setStudy({...this.study.state(this.d.wall()),running:!1})),this.quietStop().then(()=>this.showSource()),this.show({kind:`fatal`,detail:e})}gpuLost(e){e?this.show({kind:`gpuLost`}):this.dialog?.kind===`gpuLost`&&this.show(this.nightRunning?this.d.hub.state.source===`none`?{kind:`cameraOff`,away:!0,then:`night`}:{kind:`pause`}:null)}setHidden(e){this.hidden=e,this.screen===`snowday`?this.stopStudyClock&&this.stepStudy():(this.cancelAway?.(),this.cancelAway=null,e&&((this.cameraWanted||this.setup)&&(this.cancelAway=this.d.later(y9,()=>void this.stopWhileAway())),this.releasePaw(),this.pause()))}pointerMove(e,t){if(this.screen!==`night`||this.paused)return!1;let n=this.d.view.pick(e,t),r=this.d.sim.snapshot,i=r.guests.some(e=>e.phase===`choosing`),a=n?i&&n.room&&!r.roomOf[n.room]?{room:n.room}:n.door&&r.guests.some(e=>e.phase===`knocking`)?{door:!0}:n.guest&&this.canAttend(n.guest)?{guest:n.guest}:null:null;return this.hoverRoom=a&&`room`in a&&a.room?a.room:null,this.d.view.setHover(a),a!==null}pointerDown(e,t){if(this.screen!==`night`||this.paused)return;let n=this.d.view.pick(e,t);if(!n)return;let r=this.d.sim.snapshot.guests;n.room&&r.some(e=>e.phase===`choosing`)?this.chooseRoom(n.room):n.door&&r.some(e=>e.phase===`knocking`)?this.act({type:`openDoor`}):n.guest&&this.canAttend(n.guest)&&this.act({type:`attend`,guest:n.guest})}canAttend(e){let t=this.d.sim.snapshot.guests.find(t=>t.id===e);return t!==void 0&&(t.phase===`awake`||t.phase===`drowsy`)}studyKey(e,t,n,r){return!t||n||this.dialog?!1:e===`KeyM`?(this.act({type:`settings`,patch:{muted:!this.save.settings.muted}}),!0):e!==`Space`||r||this.study.view!==`running`?!1:(this.act({type:`studyToggle`}),!0)}key(e,t,n,r){if(t&&e===`Escape`&&!n)return this.dialog?.kind===`settings`?this.act({type:`closeSettings`}):this.dialog?.kind===`pause`?this.act({type:`resume`}):this.dialog?.kind===`endStudy`?this.act({type:`studyKeep`}):this.screen===`snowday`?this.dialog||this.endStudy():this.pause(),!0;if(this.screen===`snowday`)return this.studyKey(e,t,n,r);if(this.dialog||this.screen!==`night`&&this.screen!==`lightsOut`)return!1;if(this.screen===`lightsOut`&&e===`Space`&&!r)return this.holdingEyes=t,!0;if(!t||n)return!1;if(e===`KeyP`)return this.pause(),!0;if(e===`KeyM`)return this.act({type:`settings`,patch:{muted:!this.save.settings.muted}}),!0;if(this.screen!==`night`)return!1;let i=this.d.sim.snapshot.guests;if(e===`Enter`&&!r&&i.some(e=>e.phase===`knocking`))return this.act({type:`openDoor`}),!0;let a=w9[e];if(a&&i.some(e=>e.phase===`choosing`))return this.chooseRoom(a),!0;if((e===`ArrowRight`||e===`ArrowLeft`)&&!r){let t=i.filter(e=>this.canAttend(e.id));if(t.length===0)return!1;let n=t[(t.findIndex(e=>e.id===this.d.sim.snapshot.attending)+(e===`ArrowRight`?1:t.length-1)+t.length)%t.length];return n&&this.act({type:`attend`,guest:n.id}),!0}return!1}},w9={Digit1:`moon`,Digit2:`quilt`,Digit3:`attic`,Digit4:`hearth`,Digit5:`pantry`},T9=document.querySelector(`#world`),E9=document.querySelector(`#ui`),eS=document.querySelector(`#loading`);function tS(e,t){let n=URL.createObjectURL(new Blob([e],{type:`image/png`})),r=document.createElement(`a`);r.href=n,r.download=t,r.click(),setTimeout(()=>URL.revokeObjectURL(n),1e4)}async function nS(){return null}(async function(e){let t=e.createWorldView(T9),n=eS.querySelector(`.thread`);t.resize(window.innerWidth,window.innerHeight),await Promise.all([t.load(e=>n.style.setProperty(`--p`,e.toFixed(2))),document.fonts.load(`600 20px "Fredoka Variable"`).catch(()=>{})]);let r=e.createAudio(),i=new r9(E9,e=>a.act(e)),a=new C9({hub:e.createSignalHub(),sim:e.createSim(),view:t,audio:r,ui:i,store:function(e,t){return{load(){let n=null;try{n=e().getItem(m5)}catch{}return x5(n,t())},write(t){try{e().setItem(m5,JSON.stringify(t))}catch{}},erase(){try{e().removeItem(m5)}catch{}}}}(()=>window.localStorage,()=>matchMedia(`(prefers-reduced-motion: reduce)`).matches),speed:function(e,t){if(!p9.has(e))return 1;let n=Number(new URLSearchParams(t).get(`speed`));return Number.isFinite(n)&&n>=1&&n<=20?n:1}(location.hostname,location.search),now:()=>performance.now(),seed:()=>Math.random()*0xffffffff>>>0,download:tS,reload:()=>location.reload(),later:(e,t)=>{let n=setTimeout(t,e);return()=>clearTimeout(n)},every:(e,t)=>{let n=setInterval(t,e);return()=>clearInterval(n)},wall:()=>Date.now(),cameraSupported:!1,online:!0});a.start(),nS().then(e=>a.setHealth(e)),eS.hidden=!0;let o=()=>void r.unlock().catch(()=>{});window.addEventListener(`pointerdown`,o,{once:!0,capture:!0}),window.addEventListener(`keydown`,o,{once:!0,capture:!0}),window.addEventListener(`resize`,()=>t.resize(window.innerWidth,window.innerHeight)),T9.addEventListener(`pointermove`,e=>{T9.style.cursor=a.pointerMove(e.clientX,e.clientY)?`pointer`:``}),T9.addEventListener(`pointerdown`,e=>{e.button===0&&a.pointerDown(e.clientX,e.clientY)});let s=e=>e instanceof Element&&e.closest(`button, input:not([type=range]), a`)!==null;window.addEventListener(`keydown`,e=>{e.ctrlKey||e.metaKey||e.altKey||a.key(e.code,!0,e.repeat,s(e.target))&&e.preventDefault()}),window.addEventListener(`keyup`,e=>{a.key(e.code,!1,!1,s(e.target))&&e.preventDefault()}),window.addEventListener(`blur`,()=>a.act({type:`paw`,input:{inhale:!1,smile:!1,eyesClosed:!1,surprise:!1}})),document.addEventListener(`visibilitychange`,()=>a.setHidden(document.hidden)),T9.addEventListener(`webglcontextlost`,e=>{e.preventDefault(),a.gpuLost(!0)}),T9.addEventListener(`webglcontextrestored`,()=>a.gpuLost(!1));let c=!1,l=e=>{if(!c)try{a.frame(e),requestAnimationFrame(l)}catch(e){c=!0,console.error(e),a.fatal(`Something tripped in the hallway. Your guestbook is safe. Reloading usually fixes it.`)}};requestAnimationFrame(l)})({createSignalHub:e,createSim:function(){return new bx},createWorldView:function(e){return new fx(e,function(e){let t=new n2;return async(n,r)=>{let i=`models/${n}.glb`;try{let n=await p3(e+i,r);if(n.byteLength<20||new DataView(n).getUint32(0,!0)!==0x46546c67)throw Error(`the file is missing or is not a GLB`);let a=await t.parseAsync(n,e+`models/`);return f3(a),a.scene}catch(e){throw new d3(i,e instanceof Error?e.message:String(e))}}}(`/Copycat-Inn/`))},createAudio:function(){return new it}}).catch(function(e){console.error(e);let t=e instanceof Error?e.message:String(e);eS.hidden=!1,eS.classList.add(`failed`),eS.querySelector(`h1`).textContent=`The inn could not open`,eS.querySelector(`p`).textContent=`Something did not load: ${t}`;let n=eS.querySelector(`button`);n.hidden=!1,n.addEventListener(`click`,()=>location.reload()),n.focus()});