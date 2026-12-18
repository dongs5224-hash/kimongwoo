/* 대한민국 걷기 여권 — 노선도 엔진
   164개 시·군 경계(여행 지도와 같은 좌표계) 위에, 각 길의 실제 인증센터(시·종점)를 잇는 노선을 그린다.
   완료한 구간은 인주색 굵은 실선 + 밝은 외곽선, 다음 구간은 금색 대시 + 맥박 표식,
   아직 걷지 않은 구간은 연한 회색 점선으로 물러난다. */
const WMAP=(function(){
  const NS='http://www.w3.org/2000/svg';
  const VBW=520, VBH=580;
  const LAND_BOX=[18,36,484,502];
  const TRAIL_IDS=['h','n','s','d','o','j','r','b'];
  const TRAIL_COLOR={h:'--t-h',n:'--t-n',s:'--t-s',d:'--t-d',o:'--t-o',j:'--t-j',r:'--t-r',b:'--t-b'};
  const PROV_TINT={ '강원':'a','경기':'b','인천':'b','서울':'b','충북':'c','충남':'c','대전':'c','세종':'c',
    '경북':'c','대구':'c','경남':'b','부산':'b','울산':'b','전북':'a','전남':'a','광주':'a','제주':'b' };

  function mk(tag,attrs,parent){
    const n=document.createElementNS(NS,tag);
    if(attrs) for(const k in attrs) n.setAttribute(k,attrs[k]);
    if(parent) parent.appendChild(n);
    return n;
  }
  function mkEl(tag,cls,parent){ const n=document.createElement(tag); if(cls) n.className=cls; if(parent) parent.appendChild(n); return n; }
  function clamp(v,a,b){ return v<a?a:v>b?b:v; }
  function ease(t){ return t<0.5? 2*t*t : 1-Math.pow(-2*t+2,2)/2; }

  function create(host,opt){
    opt=opt||{};
    const mini=!!opt.mini;
    const isDone=opt.isDone||function(){return false;};
    const getState=opt.state||function(tid,ci){ return isDone(tid,ci)?'done':'todo'; };
    const getMode=opt.mode||function(){ return 'all'; };
    const onCourse=opt.onCourse||function(){};
    const onCenter=opt.onCenter||function(){};

    const svg=mk('svg',{viewBox:`0 0 ${VBW} ${VBH}`,class:'wmap'+(mini?' mini':''),preserveAspectRatio:'xMidYMid meet'});
    svg.setAttribute('role','img');
    svg.setAttribute('aria-label','대한민국 걷기 여권 노선도');
    host.appendChild(svg);

    const vp=mk('g',{class:'mvp'},svg);
    mk('rect',{x:-600,y:-600,width:1720,height:1780,class:'ly-sea'},vp);
    const gra=mk('g',{class:'ly-grid'},vp);
    for(let x=-40;x<=560;x+=40) mk('line',{x1:x,y1:-40,x2:x,y2:620},gra);
    for(let y=-40;y<=620;y+=40) mk('line',{x1:-40,y1:y,x2:560,y2:y},gra);
    const sea=mk('g',{class:'ly-seaname'},vp);
    sea.innerHTML='<text x="436" y="196">동 해</text><text x="436" y="207" class="en">East Sea</text>'+
      '<text x="44" y="302">서 해</text><text x="44" y="313" class="en">West Sea</text>'+
      '<text x="272" y="452">남 해</text><text x="272" y="463" class="en">South Sea</text>';
    // 시·군 경계 (코스트 헤일로 + 실제 면)
    const gCoast=mk('g',{class:'ly-coast'},vp);
    const gFill=mk('g',{class:'ly-regions'},vp);
    REGIONS_DATA.forEach(r=>{
      mk('path',{d:r.d,'vector-effect':'non-scaling-stroke'},gCoast);
      const p=mk('path',{d:r.d,'vector-effect':'non-scaling-stroke'},gFill);
      p.style.fill=`var(--land-${PROV_TINT[r.prov]||'a'})`;
    });
    // 섬 점
    const isl=mk('g',{class:'ly-islands'},vp);
    WALK.islands.forEach(([x,y,n])=>{
      mk('circle',{cx:x,cy:y,r:2.4,class:'isl'},isl);
      const t=mk('text',{x:x,y:y-3.4,class:'isl-lbl'},isl);
      t.textContent=n.replace(' 천진항','').replace(' 운진항','');
    });
    // 노선 (외곽선 → 선 → 터치판)
    const gHalo=mk('g',{class:'ly-halo'},vp);
    const gRoutes=mk('g',{class:'ly-routes'},vp);
    const gHit=mk('g',{class:'ly-hit'},vp);
    const routeEls={}, haloEls={};
    TRAIL_IDS.forEach(tid=>{
      routeEls[tid]=[]; haloEls[tid]=[];
      (WALK.paths[tid]||[]).forEach((rec,ci)=>{
        const d=rec[0], isF=rec[1], isL=rec[2];
        const h=mk('path',{d:d,class:'halo','vector-effect':'non-scaling-stroke'},gHalo);
        h.setAttribute('data-t',tid); h.setAttribute('data-i',ci);
        const p=mk('path',{d:d,class:'rt'+(isL?' loop':'')+(isF?' ferry':''),'vector-effect':'non-scaling-stroke'},gRoutes);
        p.style.stroke=`var(${TRAIL_COLOR[tid]})`;
        p.setAttribute('data-t',tid); p.setAttribute('data-i',ci);
        routeEls[tid].push(p); haloEls[tid].push(h);
        if(!mini){
          const hit=mk('path',{d:d,class:'rt-hit','vector-effect':'non-scaling-stroke'},gHit);
          hit.setAttribute('data-t',tid); hit.setAttribute('data-i',ci);
          hit.addEventListener('click',ev=>{ ev.stopPropagation(); onCourse(tid,ci); });
        }
      });
    });
    // 마커 (작은 점 먼저, 주요 인증센터는 위에)
    const gMarkMin=mk('g',{class:'ly-markers min'},vp);
    const gMarkMaj=mk('g',{class:'ly-markers maj'},vp);
    const gLabel=mk('g',{class:'ly-labels'},vp);
    const gProg=mk('g',{class:'ly-prog'},vp);
    const gUser=mk('g',{class:'ly-user'},vp);
    const markers={};
    TRAIL_IDS.forEach(tid=>{
      (WALK.nodes[tid]||[]).forEach((n,i)=>{
        const x=n[0],y=n[1],isMaj=n[4],off=n[5];
        if(off) return;
        if(mini && !isMaj) return;
        const g=mk('g',{class:'mk'+(isMaj?' maj':'')+(mini?' mini':'')},isMaj?gMarkMaj:gMarkMin);
        g.setAttribute('data-t',tid); g.setAttribute('data-i',i);
        let ring=null, tick=null;
        if(isMaj){
          ring=mk('circle',{cx:0,cy:0,r:3.4,class:'mk-ring'},g);
          mk('circle',{cx:0,cy:0,r:1.15,class:'mk-dot'},g);
          tick=mk('path',{d:'M-1.6,0.1 L-0.4,1.35 L1.7,-1.25',class:'mk-tick'},g);
        }else{
          mk('circle',{cx:0,cy:0,r:1.75,class:'mk-dot'},g);
        }
        if(!mini){
          mk('circle',{cx:0,cy:0,r:isMaj?7.5:5.2,class:'mk-hit'},g);
          g.addEventListener('click',ev=>{ ev.stopPropagation(); onCenter(tid,i); });
        }
        g.style.setProperty('--mc',`var(${TRAIL_COLOR[tid]})`);
        markers[tid+'#'+i]={g,x,y,maj:isMaj,ring,tick};
      });
    });

    let baseScale=1, offX=0, offY=0;
    let k=1, tx=0, ty=0, active='all';
    let anim=null;
    let progEls={}, progPos={}, curEl=null, curPos=null, userEl=null, userPos=null;

    function measure(){
      const r=svg.getBoundingClientRect();
      if(!r.width||!r.height) return false;
      baseScale=Math.min(r.width/VBW, r.height/VBH);
      offX=(r.width-VBW*baseScale)/2;
      offY=(r.height-VBH*baseScale)/2;
      return true;
    }
    function vbSize(){
      const r=svg.getBoundingClientRect();
      const bs=baseScale||1;
      const w=(r.width||1)/bs, h=(r.height||1)/bs;
      return {w,h, cx:((r.width||1)/2-offX)/bs, cy:((r.height||1)/2-offY)/bs,
              top:(0-offY)/bs, left:(0-offX)/bs};
    }
    function applyTransform(){
      vp.setAttribute('transform',`translate(${tx.toFixed(2)} ${ty.toFixed(2)}) scale(${k.toFixed(4)})`);
    }
    function scaleDetails(){
      const s=1/(k*baseScale);
      const tr=`scale(${s.toFixed(4)})`;
      for(const key in markers){
        const m=markers[key];
        m.g.setAttribute('transform',`translate(${m.x} ${m.y}) ${tr}`);
      }
      for(const tid in progEls){
        const p=progPos[tid];
        if(p) progEls[tid].setAttribute('transform',`translate(${p.x} ${p.y}) ${tr}`);
      }
      if(curEl&&curPos) curEl.setAttribute('transform',`translate(${curPos.x} ${curPos.y}) ${tr}`);
      if(userEl&&userPos) userEl.setAttribute('transform',`translate(${userPos.x} ${userPos.y}) ${tr}`);
      isl.querySelectorAll('circle,text').forEach(n=>{
        const x=+n.getAttribute('cx')||+n.getAttribute('x');
        const y=+n.getAttribute('cy')||+n.getAttribute('y');
        n.setAttribute('transform',`translate(${x} ${y}) ${tr} translate(${-x} ${-y})`);
      });
      sea.querySelectorAll('text').forEach(n=>{
        const x=+n.getAttribute('x'), y=+n.getAttribute('y');
        n.setAttribute('transform',`translate(${x} ${y}) scale(${(Math.min(s,1)*1.0).toFixed(3)}) translate(${-x} ${-y})`);
      });
    }
    function updateVisibility(){
      const showMinor = k>=(active==='all'?2.2:1.6);
      for(const key in markers){
        const m=markers[key];
        const t=m.g.getAttribute('data-t');
        const vis=(active==='all'||active===t)&&(m.maj||showMinor);
        m.g.classList.toggle('hide',!vis);
      }
      svg.classList.toggle('zoomed',k>1.6);
    }
    function drawLabels(){
      gLabel.innerHTML='';
      if(mini) return;
      if(active==='all' && k<1.4) return;
      const placed=[];
      const cands=[];
      TRAIL_IDS.forEach(tid=>{
        if(active!=='all'&&active!==tid) return;
        (WALK.nodes[tid]||[]).forEach((n,i)=>{
          if(!n[4]||n[5]) return;
          cands.push({tid,x:n[0],y:n[1],text:n[3],major:active===tid});
        });
      });
      cands.sort((a,b)=> (b.major?1:0)-(a.major?1:0));
      const s=1/(k*baseScale);
      const minD=(active==='all'?38:32)/baseScale;
      cands.forEach(c=>{
        const sx=c.x*k+tx, sy=c.y*k+ty;
        for(let i=0;i<placed.length;i++){
          if(Math.hypot(placed[i].x-sx,placed[i].y-sy)<minD) return;
        }
        placed.push({x:sx,y:sy});
        const t=mk('text',{class:'mlbl'+(active==='all'?' all':''),'vector-effect':'non-scaling-stroke'},gLabel);
        t.textContent=c.text;
        t.setAttribute('transform',`translate(${(c.x+5.5*s).toFixed(2)} ${(c.y-5.5*s).toFixed(2)}) scale(${s.toFixed(4)})`);
      });
    }
    function redraw(){ applyTransform(); scaleDetails(); updateVisibility(); }
    function stopAnim(){ if(anim){ cancelAnimationFrame(anim); anim=null; } }
    function animTo(nk,ntx,nty,dur){
      stopAnim();
      const k0=k,tx0=tx,ty0=ty,t0=performance.now();
      if(!dur){ k=nk;tx=ntx;ty=nty; redraw(); drawLabels(); return; }
      const step=(now)=>{
        const p=clamp((now-t0)/dur,0,1), e=ease(p);
        k=k0+(nk-k0)*e; tx=tx0+(ntx-tx0)*e; ty=ty0+(nty-ty0)*e;
        applyTransform();
        if(Math.abs(k-k0)>0.0001) scaleDetails();
        if(p<1) anim=requestAnimationFrame(step);
        else { anim=null; scaleDetails(); updateVisibility(); drawLabels(); }
      };
      anim=requestAnimationFrame(step);
    }
    function clampPan(){
      tx=clamp(tx, VBW-VBW*k-150, 150);
      ty=clamp(ty, VBH-VBH*k-150, 150);
    }
    function reset(animate){
      focusBox(LAND_BOX, animate===false?false:true, 8);
    }
    function focusBox(b,animate,padScale,maxK){
      const {w,h,cx:vcx,top}=vbSize();
      const pad=(padScale==null?4:padScale);
      const inset=mini?0:Math.min(70, h*0.16);
      const availH=Math.max(60,h-inset);
      const nk=clamp(Math.min(w/(b[2]+pad*2), availH/(b[3]+pad*2)),1.02,maxK||4.6);
      const cx=b[0]+b[2]/2, cy=b[1]+b[3]/2;
      animTo(nk, clamp(vcx-cx*nk, VBW-VBW*nk-150, 150),
            clamp(top+inset+availH/2-cy*nk, VBH-VBH*nk-150, 150), animate===false?0:460);
    }
    function focus(tid,animate){
      if(tid==='all'){ reset(); return; }
      if(getMode()==='mine'){
        const pb=progressBox(tid);
        if(pb){ focusBox(pb,animate,1.5,7.2); return; }
      }
      const b=WALK.focus[tid];
      if(!b) return;
      focusBox(b,animate,9);
    }
    /* 완료·진행 중 구간을 감싸는 상자 (tid 없으면 전국) */
    function progressBox(tid){
      let x0=1e9,y0=1e9,x1=-1e9,y1=-1e9,any=false;
      TRAIL_IDS.forEach(t=>{
        if(tid && t!==tid) return;
        (WALK.paths[t]||[]).forEach((rec,ci)=>{
          const s=getState(t,ci);
          if(s!=='done'&&s!=='prog') return;
          const nums=rec[0].match(/-?\d+(\.\d+)?/g)||[];
          for(let j=0;j+1<nums.length;j+=2){
            const x=+nums[j], y=+nums[j+1];
            if(x<x0)x0=x; if(x>x1)x1=x; if(y<y0)y0=y; if(y>y1)y1=y;
            any=true;
          }
        });
      });
      if(!any) return null;
      const w=x1-x0, h=y1-y0;
      return [x0-w*0.15-2, y0-h*0.15-2, Math.max(w*1.3,4)+4, Math.max(h*1.3,4)+4];
    }
    function fitMyProgress(animate){
      const b=progressBox(null);
      if(!b){ reset(animate); return false; }
      focusBox(b,animate,2,8.2);
      return true;
    }
    function focusCourse(tid,ci){
      const rec=(WALK.paths[tid]||[])[ci];
      if(!rec) return;
      const nums=rec[0].match(/-?\d+(\.\d+)?/g)||[];
      let x0=1e9,y0=1e9,x1=-1e9,y1=-1e9;
      for(let i=0;i<nums.length;i+=2){
        const x=+nums[i], y=+nums[i+1];
        if(x<x0)x0=x; if(x>x1)x1=x; if(y<y0)y0=y; if(y>y1)y1=y;
      }
      focusBox([x0,y0,Math.max(x1-x0,14),Math.max(y1-y0,14)],true,3);
    }
    function pairOf(tid,ci){ const p=(WALK.pairs[tid]||[])[ci]; return p; }
    function focusCenter(tid,i){
      const n=(WALK.nodes[tid]||[])[i]; if(!n) return;
      focusBox([n[0]-9,n[1]-9,18,18],true,0);
    }
    function setActive(tid,animate){
      active=tid||'all';
      svg.dataset.active=active;
      svg.classList.toggle('focus-on',active!=='all');
      refresh();
      updateVisibility(); drawLabels();
      if(!mini) setChipBar();
      if(animate!==false) focus(active,true);
      if(opt.onActive) opt.onActive(active);
    }
    function setChipBar(){
      if(mini||!opt.chips) return;
      opt.chips.innerHTML='';
      const add=(id,label,color)=>{
        const b=mkEl('button','mchip'+(active===id?' on':''),opt.chips);
        b.type='button';
        b.setAttribute('aria-pressed',String(active===id));
        if(color) b.innerHTML=`<i style="background:var(${color})"></i>`;
        b.appendChild(document.createTextNode(label));
        b.addEventListener('click',()=>setActive(id,true));
      };
      add('all','모든 길');
      TRAIL_IDS.forEach(t=>add(t,opt.shortName?opt.shortName(t):t,TRAIL_COLOR[t]));
    }
    function centerDone(tid,i){
      const ps=WALK.paths[tid]||[];
      if(i<ps.length && isDone(tid,i)) return true;
      if(i>0 && isDone(tid,i-1)) return true;
      return false;
    }
    /* 코스 선의 중간 지점 (경로 좌표의 절반 위치) */
    function midOfPath(tid,ci){
      const rec=(WALK.paths[tid]||[])[ci]; if(!rec) return null;
      const nums=rec[0].match(/-?\d+(\.\d+)?/g)||[];
      const pts=Math.floor(nums.length/2);
      if(pts<1) return null;
      const mid=Math.floor(pts/2);
      if(nums.length < mid*2+2) return null;
      return [ +nums[mid*2], +nums[mid*2+1] ];
    }
    /* 진행 상태에 맞춰 노선·마커·맥박 표식을 다시 그린다 */
    const motionOK=!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
    function pulseRing(parent,cls,r0,r1,dur,op0){
      const c=mk('circle',{cx:0,cy:0,r:r0,class:cls},parent);
      if(motionOK){
        mk('animate',{attributeName:'r',values:r0+';'+r1,dur:dur,repeatCount:'indefinite'},c);
        mk('animate',{attributeName:'opacity',values:op0+';0',dur:dur,repeatCount:'indefinite'},c);
      }
      return c;
    }
    function refresh(){
      const mode=(getMode()==='mine')?'mine':'all';
      const focusOn=(active!=='all');
      const st={};
      let hasProg=false;
      TRAIL_IDS.forEach(tid=>{
        st[tid]=[];
        (WALK.paths[tid]||[]).forEach((rec,ci)=>{
          const s=getState(tid,ci);
          st[tid][ci]=s;
          if(s==='prog') hasProg=true;
        });
      });
      svg.setAttribute('data-mode',mode);
      svg.classList.toggle('has-prog',hasProg);
      const faintOn=(mode==='mine'&&hasProg);

      TRAIL_IDS.forEach(tid=>{
        (WALK.paths[tid]||[]).forEach((rec,ci)=>{
          const s=st[tid][ci]||'todo';
          const p=routeEls[tid][ci], h=haloEls[tid][ci];
          if(!p) return;
          const ferry=!!rec[1];
          const focusDim=focusOn && active!==tid;
          let color=`var(${TRAIL_COLOR[tid]})`, w=2.2, o=0.42, dash='';
          if(s==='done'){
            color='var(--seal)'; w=(mode==='all'?3.6:5.0); o=1;
          }else if(s==='prog'){
            color='var(--prog)'; w=(mode==='all'?3.8:4.6); o=1;
            dash=ferry?'2.4 3.2':'5.2 3.6';
          }else{
            if(ferry){ w=1.5; o=0.42; dash='2.2 2.8'; }
            if(faintOn){ color='var(--ink3)'; w=ferry?1.0:1.1; o=ferry?0.22:0.27; dash='1.7 3.6'; }
          }
          if(focusDim) o*=(faintOn&&s==='todo')?0.5:(mode==='all'?0.34:(s==='done'||s==='prog'?0.4:0.18));
          p.style.stroke=color;
          p.style.strokeWidth=w+'px';
          p.style.opacity=String(o);
          p.style.strokeDasharray=dash;
          p.classList.toggle('done',s==='done');
          p.classList.toggle('prog',s==='prog');
          if(h){
            if(s==='done'||s==='prog'){
              h.style.opacity=String(focusDim?0.2:(s==='done'?0.95:0.8));
              h.style.strokeWidth=(s==='done'?(mode==='all'?7:8.8):6.6)+'px';
            }else h.style.opacity='0';
          }
        });
      });

      for(const key in markers){
        const m=markers[key];
        const tid=m.g.getAttribute('data-t'), ni=+m.g.getAttribute('data-i');
        const d=centerDone(tid,ni);
        m.g.classList.toggle('done',d);
        const focusDim=focusOn && active!==tid;
        let o=1;
        if(focusDim) o=d?0.22:0.12;
        else if(faintOn && !d) o=0.28;
        m.g.style.opacity=String(o);
        if(m.ring){
          m.ring.setAttribute('r', d?(mode==='all'?3.8:4.6):3.4);
        }
      }

      /* 다음 구간 맥박 표식 + 현재 도달 지점 */
      gProg.innerHTML='';
      progEls={}; progPos={}; curEl=null; curPos=null;
      let progCount=0;
      TRAIL_IDS.forEach(tid=>{ if(st[tid].indexOf('prog')>=0) progCount++; });
      TRAIL_IDS.forEach(tid=>{
        const ci=st[tid].indexOf('prog');
        if(ci<0) return;
        const mid=midOfPath(tid,ci);
        if(!mid) return;
        const g=mk('g',{class:'pmk'},gProg);
        mk('circle',{cx:0,cy:0,r:9.5,class:'pmk-halo'},g);
        pulseRing(g,'pmk-pulse',3,13,'1.9s','.55');
        mk('circle',{cx:0,cy:0,r:3.8,class:'pmk-core'},g);
        if(!mini && progCount<=2){
          const t=mk('text',{x:0,y:-12,class:'pmk-txt'},g);
          t.textContent='다음 구간';
        }
        g.style.opacity=String((focusOn && active!==tid)?0.4:1);
        progEls[tid]=g; progPos[tid]={x:mid[0],y:mid[1]};
      });
      const cp=opt.curPoint?opt.curPoint():null;
      if(cp){
        const n=(WALK.nodes[cp.tid]||[])[cp.node];
        if(n){
          const g=mk('g',{class:'cmk'},gProg);
          pulseRing(g,'cmk-wave',4,15,'2.6s','.6');
          mk('circle',{cx:0,cy:0,r:5.6,class:'cmk-ring'},g);
          const dot=mk('circle',{cx:0,cy:0,r:1.5,class:'cmk-dot'},g);
          dot.style.fill='var(--seal)';
          if(!mini){
            const t=mk('text',{x:0,y:14,class:'cmk-txt'},g);
            t.textContent='여기까지 완료';
          }
          g.style.opacity=String((focusOn && active!==cp.tid)?0.32:1);
          curEl=g; curPos={x:n[0],y:n[1]};
        }
      }
      /* 내 위치 마커 (위치 권한을 허용했을 때만) */
      gUser.innerHTML=''; userEl=null; userPos=null;
      const up=opt.userPos?opt.userPos():null;
      if(up && isFinite(up[0]) && isFinite(up[1])){
        const ug=mk('g',{class:'umk'},gUser);
        pulseRing(ug,'umk-wave',5,17,'2.2s','.55');
        mk('circle',{cx:0,cy:0,r:mini?4.2:6.2,class:'umk-ring'},ug);
        mk('circle',{cx:0,cy:0,r:mini?2.2:3.2,class:'umk-dot'},ug);
        if(!mini){
          const ut=mk('text',{x:0,y:-11,class:'umk-txt'},ug);
          ut.textContent='내 위치';
        }
        userEl=ug; userPos={x:up[0],y:up[1]};
        userEl.setAttribute('transform',`translate(${userPos.x} ${userPos.y}) scale(${(1/(k*baseScale)).toFixed(4)})`);
      }
      scaleDetails();
      if(!mini){ drawLabels(); }
    }
    function focusUser(animate){
      const up=opt.userPos?opt.userPos():null;
      if(!up) return false;
      focusBox([up[0]-4,up[1]-4,8,8], animate===false?false:true, 0, 9);
      return true;
    }

    // ---- drag / tap ----
    let drag=null, lastTap=0;
    if(!mini){
      svg.addEventListener('pointerdown',e=>{
        drag={id:e.pointerId,x:e.clientX,y:e.clientY,tx:tx,ty:ty,moved:false};
      });
      svg.addEventListener('pointermove',e=>{
        if(!drag) return;
        const dx=e.clientX-drag.x, dy=e.clientY-drag.y;
        if(!drag.moved && Math.abs(dx)+Math.abs(dy)>5){
          drag.moved=true;
          try{ svg.setPointerCapture(drag.id); }catch(err){}
        }
        if(!drag.moved) return;
        tx=drag.tx+dx/(baseScale*k); ty=drag.ty+dy/(baseScale*k);
        clampPan(); applyTransform();
      });
      const endDrag=e=>{
        if(!drag) return;
        const moved=drag.moved; drag=null;
        if(moved){ drawLabels(); return; }
        const r=svg.getBoundingClientRect();
        const now=Date.now();
        if(now-lastTap<320){ zoomAt(1.9,e.clientX-r.left,e.clientY-r.top); lastTap=0; }
        else lastTap=now;
      };
      svg.addEventListener('pointerup',endDrag);
      svg.addEventListener('pointercancel',()=>{drag=null;});
    }
    function zoomAt(f,px,py){
      const nk=clamp(k*f,1,9);
      if(Math.abs(nk-k)<0.001) return;
      const bx=(px-offX)/baseScale, by=(py-offY)/baseScale;   // viewBox 좌표
      const ax=(bx-tx)/k, ay=(by-ty)/k;                        // 그 점의 지도 좌표
      k=nk; tx=bx-ax*nk; ty=by-ay*nk;
      clampPan(); redraw(); drawLabels();
    }
    function zoomCenter(f){
      const r=svg.getBoundingClientRect();
      zoomAt(f,(r.width||1)/2,(r.height||1)/2);
    }

    measure();
    if(typeof ResizeObserver!=='undefined'){
      try{ new ResizeObserver(()=>{ if(measure()){ redraw(); drawLabels(); } }).observe(svg); }catch(e){}
    }
    requestAnimationFrame(()=>{ if(measure()){ if(!mini) setChipBar(); reset(); refresh();
      if(getMode()==='mine' && active==='all') fitMyProgress(false); } });

    return {
      svg,setActive,focus,focusCourse,focusCenter,focusUser,reset,refresh,zoomCenter,fitMyProgress,
      get active(){return active;},
      get zoomK(){return k;},
      zoomIn:()=>zoomCenter(1.5),
      zoomOut:()=>zoomCenter(1/1.5),
      pairOf,
    };
  }
  return {create};
})();
