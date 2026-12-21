// 수정 22 + 3부 2장 13장(목표 막대를 블록 그림으로) · 2부·3부 공용 목표 처리
(function(){
  const H=window.HG,D=H.ui.draw;
  const colors=['material','parts','medical','energy'];

  function drawBlock(ctx,color,x,y,size){
    const im=H.img('block_'+color);
    if(im)H.drawFit(ctx,im,x,y,size,size);
  }
  function drawAnyBlocks(ctx,x,y,size){
    // 네 블록을 2×2로 모은 그림 (기본 12×12 × 4 → 전체 약 22~24px)
    const s=size*.52, off=size*.27;
    drawBlock(ctx,'material',x-off,y-off,s);
    drawBlock(ctx,'parts',x+off,y-off,s);
    drawBlock(ctx,'medical',x-off,y+off,s);
    drawBlock(ctx,'energy',x+off,y+off,s);
  }
  function drawItemIcon(ctx,item,x,y,ic){
    if(item.icon==='any')drawAnyBlocks(ctx,x,y,ic);
    else if(item.icon==='shield'&&H.p3ch1Art?.drawShieldIcon)H.p3ch1Art.drawShieldIcon(ctx,x,y,ic*.78);
    else if(item.iconFn)item.iconFn(ctx,x,y,ic);
    else if(item.icon)drawBlock(ctx,item.icon,x,y,ic);
  }
  // 공용 목표 막대 렌더러 (13장): 블록 그림 + 숫자, 넘치면 글자 크기 자동 축소
  function drawGoalItems(ctx,R,items,extraRight){
    const pad=10, rightW=extraRight?extraRight.w+6:0;
    const availW=R.w-pad*2-rightW;
    let fs=13, ic=21, gap=8, igap=3;
    const measure=()=>{
      ctx.font='900 '+fs+'px '+H.ui.font;
      let total=0;
      items.forEach((it,idx)=>{
        if(idx>0)total+=gap;
        if(it.icon||it.iconFn)total+=ic+(it.text?igap:0);
        if(it.text)total+=ctx.measureText(it.text).width;
      });
      return total;
    };
    ctx.save();
    while(measure()>availW&&fs>8.5){
      fs-=0.5;
      ic=Math.max(14,Math.round(fs*1.55));
      gap=Math.max(4,Math.round(fs*0.55));
      igap=Math.max(2,Math.round(fs*0.22));
    }
    const w=measure();
    const cy=R.y+R.h/2;
    let x=R.x+pad+(availW-w)/2;
    ctx.textAlign='left';ctx.textBaseline='middle';
    items.forEach((it,idx)=>{
      if(idx>0)x+=gap;
      if(it.icon||it.iconFn){
        drawItemIcon(ctx,it,x+ic/2,cy,ic);
        x+=ic+(it.text?igap:0);
      }
      if(it.text){
        ctx.font='900 '+fs+'px '+H.ui.font;
        ctx.fillStyle=it.color||'#fff4da';
        ctx.fillText(it.text,x,cy+0.5);
        x+=ctx.measureText(it.text).width;
      }
    });
    if(extraRight&&extraRight.draw){
      extraRight.draw(ctx,R.x+R.w-pad-extraRight.w,cy,extraRight.w);
    }
    ctx.restore();
  }
  H.goalDraw={drawBlock,drawAnyBlocks,drawGoalItems};

  H.modes.PuzzleChapter=class extends H.modes.p2 {
    constructor(play){
      super(play);
      this.received={};this.pending={};
      this.previewCount=0;
    }
    accepts(color){
      return this.S.any || (this.S.pair ? !!this.S.pair[color] : this.st.block===color);
    }
    onBoard(name,d){
      super.onBoard(name,d);
      // 기본 색의 비행은 공통 모드에서 시작한다. 나머지 색과 여유 판 특수 블록도 반영한다.
      if(name==='clear'&&d.color!==this.st.block&&this.kind!=='judge'&&this.accepts(d.color))
        this.launch('block_'+d.color,d);
      if(name==='special'&&this.S.any){
        for(const [r,c] of d.other?[[d.r,d.c],d.other]:[[d.r,d.c]])
          this.launch('block_'+(this.bd.cell(r,c)?.b?.color||this.st.block),{r,c});
      }
    }
    launch(img,d){
      if(!this.S.pair)return super.launch(img,d);
      const color=d.color;
      if(!this.S.pair[color]||(this.received[color]||0)+(this.pending[color]||0)>=this.S.pair[color])return;
      if(!this.needMore())return;
      super.launch(img,d);
      // 다섯 번째부터는 마지막 비행에 합쳐지므로 색별 도착량도 같이 기록한다.
      const f=this.flies[this.flies.length-1];
      (f.colors??=[]).push(color);
      this.pending[color]=(this.pending[color]||0)+1;
    }
    arrive(f){
      if(f.colors)for(const color of f.colors){
        this.pending[color]--;
        this.received[color]=(this.received[color]||0)+1;
      }
      super.arrive(f);
    }
    goalBand(d){
      const S=this.S;
      if(this.lr&&(S.slide||S.fall)) d.labelAt={...d.labelAt,y:48};
      if(this.kind==='judge'||this.id===33||this.id===39||this.id===88)return d;
      d.badge=(ctx,x,y,s)=>S.any?drawAnyBlocks(ctx,x,y,s):drawBlock(ctx,this.st.block,x,y,s);
      d.people=null;
      if(S.any||S.pair){
        d.cells=p=>p.board.grid.flatMap((row,r)=>row.flatMap((k,c)=>k.b&&!k.wet&&this.accepts(k.b.color)?[[r,c]]:[]));
      }
      const pair=S.pair&&Object.keys(S.pair);
      d.goalIcon=(ctx,x,y,s)=>{
        if(pair)pair.forEach((k,i)=>drawBlock(ctx,k,x+(i-.5)*s*.48,y+(i-.5)*s*.30,s*.68));
        else if(S.any)drawAnyBlocks(ctx,x,y,s);
        else drawBlock(ctx,this.st.block,x,y,s);
      };
      const value=k=>(this.received[k]||0)+'/'+S.pair[k];
      d.label=()=>pair?pair.map(value):[this.kind==='rescue'?this.got+'/'+S.need:this.done()+'/'+S.need];
      // 13장: 2부·3부 모든 수집 판의 목표 막대를 블록 그림(22×22) + 숫자로 표시
      d.drawGoalBand=(ctx,R)=>{
        if(pair){
          const items=pair.map(k=>{
            const done=(this.received[k]||0)>=S.pair[k];
            return {icon:k,text:value(k)+(done?'✓':''),color:done?'#7fff94':'#fff4da'};
          });
          drawGoalItems(ctx,R,items);
          return;
        }
        const cur=this.kind==='rescue'?this.got:this.done();
        const items=[{icon:S.any?'any':this.st.block,text:cur+'/'+S.need,color:'#fff4da'}];
        drawGoalItems(ctx,R,items);
      };
      return d;
    }
    async flyDebris(r,col,pic){
      this.drop={r,col,pic,k:0};
      H.sfx.play('swish');
      await this.tw.to(this.drop,{k:1},.6);
      this.drop=null;H.sfx.play('thud');this.bd.kick(2,.22);
    }
    drawDebris(c,r,col){
      if(this.frozen||this.boardOff)return;
      const b=this.boardBox(),w=b.cs,x=b.x+(col+.5)*w,y=b.y+(r+.5)*w;
      c.save();
      c.fillStyle='rgba(0,0,0,.35)';c.beginPath();c.ellipse(x,y+6,w*.43,w*.22,0,0,Math.PI*2);c.fill();
      if(this.drop){
        const {pic,k}=this.drop,s=this.scene;
        const x0=s.x+10,y0=s.y+Math.min(s.h*.55,185);
        H.drawFit(c,H.img(pic),x0+(x-x0)*k,y0+(y-y0)*k-65*Math.sin(Math.PI*k),w,w,k*9);
      }else{
        const rad=13+1.6*Math.sin(this.t*Math.PI*2/.6);
        c.lineWidth=2;c.strokeStyle='#fff4cc';c.fillStyle='#db3022';
        c.beginPath();c.arc(x,y-w/2+10,rad,0,Math.PI*2);c.fill();c.stroke();
        D.text(c,'!',x,y-w/2+10,[18,900],'#fff','center');
      }
      c.restore();
    }
    drawConvo(c){
      super.drawConvo(c);
      if(this.drop)this.drawDebris(c,this.drop.r,this.drop.col);
      else if(this.flying)this.drawDebris(c,0,this.flying.col);
      else if(this.arrow)this.drawDebris(c,this.arrow[0]+1,this.arrow[1]);
      if((this.arrow||this.flying)&&!this.drop&&this.previewCount<=3&&!this.frozen&&!this.boardOff){
        const R=this.play.mission.s.labelAt;
        const b=this.boardBox(),dest=this.flying?b.x+(this.flying.col+.5)*b.cs:0;
        const x=this.lr?R.x+R.w/2:dest<117?166:68,y=R.y+R.h+7;
        c.save();D.rr(c,x-53,y-7,106,15,6);c.fillStyle='#271521';c.fill();
        D.text(c,'다음 이동에 잔해!',x,y,[12,900],'#ffae4e','center'); // 임시
        c.restore();
      }
    }
  };
})();
