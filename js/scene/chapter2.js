// 2부 2장 사건 전환과 구름고래의 방송
(function () {
  const HG=window.HG, T=HG.text.ch2, D=HG.ui.draw;
  HG.PlaceScreen=class {
    constructor(place,play,done) { this.place=place; this.play=play; this.done=done; this.t=0; this.music=true; }
    enter() { HG.ui.clear(); }
    update(dt) { this.t+=dt; if (this.t>=1.65) this.done(); }
    draw(ctx) {
      this.play.drawWorld(ctx);
      ctx.save(); ctx.globalAlpha=Math.min(1,this.t/0.6);
      ctx.fillStyle='#050610'; ctx.fillRect(0,0,360,640);
      ctx.globalAlpha=Math.max(0,Math.min(1,(this.t-0.35)*4,(1.65-this.t)*4));
      D.text(ctx,this.place,180,320,'title',HG.ui.T.color.cream,'center'); ctx.restore();
    }
  };
  HG.WhaleScreen=class extends HG.NewsScreen {
    constructor(done) { super(done); this.finishChapter=done; this.index=-1; this.time=0; }
    enter() {
      HG.ui.clear(); this.dialog=new HG.Dialog(HG.ui.layer(12),true);
      HG.sfx.play('radio');
    }
    nextLine() {
      this.time=0; this.index++;
      const line=[T.broadcast,T.voice,null,T.engine][this.index];
      if (!line) { this.dialog.hide(); if (this.index===2) HG.sfx.play('radio'); return; }
      this.dialog.show({who:line[0],text:line[2]},'L');
    }
    update(dt) {
      this.time+=dt;
      if (this.index===-1 && this.time>0.75 || this.index===2 && this.time>1.65) this.nextLine();
      if (this.index===4 && this.time>0.85) return this.finishChapter();
      this.dialog.update(dt);
      if (this.index===0) this.dialog.text.style.transform='translate('+Math.sin(this.time*52)*0.9+'px,-232px)';
    }
    pointer(type) {
      if (type==='up' && this.dialog.line && !this.dialog.advance()) this.nextLine();
    }
    draw(ctx) {
      const i=this.index;
      HG.scene.drawCover(ctx,HG.img('ch2_fire_3'));
      if (i<=0) HG.scene.drawFig(ctx,'neoul2_bunker_sit',180,565,110,false,1);
      if (i>=2) {
        const box=HG.newsCfg.tv, strip=HG.newsCfg.strip;
        ctx.fillStyle='rgba(5,7,21,0.86)'; ctx.fillRect(0,0,360,640);
        ctx.save(); ctx.globalAlpha=i===2?Math.min(1,this.time/0.4):1;
        ctx.save(); this.clipR(ctx,box.x,box.y,box.w,box.h);
        this.fill(ctx,HG.img('news_whale'),box.x,box.y,box.w,box.h); ctx.restore();
        this.frame(ctx,box.x,box.y,box.w,box.h);
        ctx.fillStyle='#bc3630';ctx.fillRect(6,strip.y,strip.boxW,strip.h);
        D.text(ctx,'속보',39,377,'title','#fff','center');
        D.text(ctx,T.breaking,82,377,[16,800],'#ffefd0','left'); ctx.restore();
      }
      if (i===1 || i===3 || i===4) {
        const face=i===1?T.voice[1]:T.engine[1];
        HG.scene.drawFig(ctx,'neoul2_face_'+(this.dialog.blink>0?6:face),i===1?180:294,477,i===1?248:94,false,1);
      }
      ctx.save();
      if (i===0) ctx.translate(0,-232); // 정함: 벙커의 너울이 라디오 창에 가리지 않게 한다.
      this.dialog.draw(ctx); ctx.restore();
      if (i===4) {
        ctx.fillStyle='rgba(0,0,0,'+Math.min(1,this.time/0.8)+')';ctx.fillRect(0,0,360,640);
      }
    }
    exit() { this.dialog.hide(); HG.ui.clear(); }
  };
})();
