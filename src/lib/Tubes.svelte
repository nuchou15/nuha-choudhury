<script>
  // Spells a name in vacuum tubes. Spaces start a new row of tubes.
  let { name } = $props();
  const words = $derived(name.split(' ').map(w => [...w].map(ch => ({ ch, d: (Math.random() * 1.4).toFixed(2) }))));
</script>

<h1 class="tubes" aria-label={name}>
  {#each words as word}
    <div class="word" aria-hidden="true">
      {#each word as t}
        <span class="tube" style="--d:{t.d}s">
          <span class="glass"><i class="halo"></i><b class="ch">{t.ch}</b><b class="ch hot">{t.ch}</b></span>
          <span class="base"></span>
        </span>
      {/each}
    </div>
  {/each}
</h1>

<style>
  .tubes{--ts:clamp(42px,8.4vw,92px);display:flex;flex-wrap:wrap;gap:22px 44px;margin:0}
  .word{position:relative;display:flex;gap:calc(var(--ts)*.14);padding-bottom:12px}
  .word::after{content:'';position:absolute;left:-10px;right:-10px;bottom:0;height:12px;border-radius:3px;background:linear-gradient(#5a5f64,#2a2d30);box-shadow:0 4px 8px rgba(0,0,0,.6)}
  .tube{position:relative;width:calc(var(--ts)*.74);display:flex;flex-direction:column;align-items:center;z-index:1}
  .glass{position:relative;width:100%;height:calc(var(--ts)*1.42);overflow:hidden;border-radius:999px 999px 8px 8px/46% 46% 6px 6px;border:1.5px solid rgba(255,235,200,.25);
    background:linear-gradient(90deg,rgba(255,255,255,.2),rgba(255,255,255,.03) 20%,rgba(0,0,0,.25) 82%,rgba(0,0,0,.55)),rgba(30,24,18,.7);box-shadow:inset 0 0 14px rgba(0,0,0,.75)}
  .glass::before{content:'';position:absolute;top:5%;left:32%;width:36%;height:6%;border-radius:50%;background:linear-gradient(#d4d7db,#6a6d72);z-index:3}
  .glass::after{content:'';position:absolute;left:0;right:0;bottom:0;height:46%;background:linear-gradient(90deg,transparent 30%,rgba(170,150,120,.45) 30% 33%,transparent 33% 67%,rgba(170,150,120,.45) 67% 70%,transparent 70%)}
  .halo{position:absolute;inset:0;opacity:0;background:radial-gradient(ellipse at 50% 55%,rgba(255,190,90,.85),rgba(255,120,30,.35) 55%,transparent 78%)}
  .ch{position:absolute;left:0;right:0;top:50%;transform:translateY(-47%);text-align:center;font:200 calc(var(--ts)*.92)/1 var(--thin);color:#6a5a45;z-index:2}
  .ch.hot{color:#fff4d6;opacity:0;text-shadow:0 0 5px #ffcf7a,0 0 14px #ff9d2e,0 0 32px rgba(255,120,20,.8)}
  .base{position:relative;width:80%;height:calc(var(--ts)*.28);border-radius:3px 3px 6px 6px;background:linear-gradient(90deg,#6a5524,#e0c070 30%,var(--brass) 55%,#6a5524);box-shadow:0 3px 5px rgba(0,0,0,.65)}
  .base::after{content:'';position:absolute;inset:0;border-radius:inherit;background:repeating-linear-gradient(180deg,transparent 0 5px,rgba(0,0,0,.3) 5px 6px)}
  :global(body.on) .halo,:global(body.on) .hot{animation:on 1.1s steps(1) var(--d) forwards,idle 9s linear calc(var(--d) + 1.2s) infinite}
  @keyframes on{0%{opacity:0}10%{opacity:1}18%{opacity:.15}30%{opacity:1}42%{opacity:.35}55%{opacity:1}70%{opacity:.55}100%{opacity:1}}
  @keyframes idle{0%,92%,100%{opacity:1}93%{opacity:.45}94%{opacity:1}96%{opacity:.7}97%{opacity:1}}
</style>
