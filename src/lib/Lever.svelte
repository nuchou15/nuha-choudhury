<script>
  import { sys } from './power.svelte.js';
  import { gearPath } from './gear.js';
  let { home = false } = $props();
  let h = $state(190), y = $state(0), dragging = $state(false);
  let slot, moved = false, top = 0, from = 0;
  const travel = $derived(h - 50);
  const gear = gearPath(24, 10, 6);

  // Snap the knob to its resting place whenever power changes or a drag ends
  $effect(() => { if (!dragging) y = sys.power ? travel : 0; });

  // Measured in on-screen pixels, so it still works when the lever is scaled down on phones
  function down(e) { dragging = true; moved = false; from = e.clientY; const r = slot.getBoundingClientRect(); top = r.top; e.currentTarget.setPointerCapture(e.pointerId); }
  function move(e) {
    if (!dragging || (!moved && Math.abs(e.clientY - from) < 5)) return;
    moved = true; const k = slot.getBoundingClientRect().height / h; y = Math.max(0, Math.min(travel, (e.clientY - top) / k - 25));
  }
  function up() { if (!dragging) return; dragging = false; if (moved) sys.power = y > travel * .5; }
  function click() { if (moved) { moved = false; return; } sys.power = !sys.power; }
</script>

<aside class={['lever', home && 'home']} aria-label="Main power lever">
  <svg class="bolt" viewBox="0 0 60 60" aria-hidden="true"><path d="M30 4L57 52H3z" fill="#ffc23d" stroke="#1a0f33" stroke-width="5" stroke-linejoin="round" /><path d="M33 18L22 36h7l-3 12 13-17h-7z" fill="#1a0f33" /></svg>
  <span class="lab">Power</span>
  <div class="slotw" bind:clientHeight={h} bind:this={slot}>
    <i class="slot"></i>
    <svg class="pinion" viewBox="-30 -30 60 60" aria-hidden="true" style="transform:rotate({(y / travel) * 300}deg);{dragging ? 'transition:none' : ''}"><path d={gear} /><circle r="8" /></svg>
    <button class={['knob', dragging && 'drag']} style="transform:translateY({y}px)" aria-pressed={sys.power}
      aria-label="Main power lever. Press, or drag down, to switch the power on."
      onpointerdown={down} onpointermove={move} onpointerup={up} onpointercancel={up} onclick={click}></button>
  </div>
  <span class="tip">{sys.power ? 'on' : 'pull down'}</span>
</aside>

<style>
  .lever{zoom:var(--z);position:fixed;right:18px;top:54%;transform:translateY(-50%);z-index:45;width:112px;padding:26px 8px 10px;display:flex;flex-direction:column;align-items:center;gap:6px;isolation:isolate}
  .lever::before{content:'';position:absolute;inset:0;z-index:-1;border:4px solid var(--ink);border-radius:14px;filter:url(#rough);background:var(--brush),linear-gradient(160deg,#2bb3a6,#0c6a6f);background-blend-mode:soft-light;box-shadow:6px 7px 0 var(--ink)}
  .bolt{position:absolute;top:-28px;left:50%;width:54px;margin-left:-27px}
  .lab{font:700 24px/1 var(--display);color:#fff6df;text-shadow:2px 2px 0 var(--ink)}
  .slotw{position:relative;width:90px;height:190px}
  .slot{position:absolute;left:62%;top:0;bottom:0;width:18px;margin-left:-9px;border-radius:9px;background:var(--ink);box-shadow:0 0 0 3px var(--amber),0 0 0 6px var(--ink)}
  .pinion{position:absolute;left:-10px;top:50%;width:56px;height:56px;margin-top:-28px;transition:transform .45s cubic-bezier(.3,1.5,.5,1)}
  .pinion path{fill:var(--amber);stroke:var(--ink);stroke-width:3}.pinion circle{fill:var(--ink)}
  .knob{position:absolute;left:62%;top:0;width:50px;height:50px;margin-left:-25px;padding:0;border:4px solid var(--ink);border-radius:50%;cursor:grab;touch-action:none;
    background:radial-gradient(circle at 33% 28%,#ffd9c4 0 13%,#ff6a4d 15% 52%,#c62c3a 54%);transition:transform .45s cubic-bezier(.3,1.5,.5,1)}
  :global(body.on) .knob{background:radial-gradient(circle at 33% 28%,#fff 0 16%,#ffe06a 18% 50%,#ff8a2a 52%);box-shadow:0 0 24px 7px rgba(255,150,50,.85)}
  .knob.drag{transition:none;cursor:grabbing}
  .tip{font-weight:800;font-size:16px;line-height:1.2;color:#fff6df}
  /* phones: sits in the open sky and scrolls away, so it never covers text */
  @media(max-width:899px){.lever{position:absolute;z-index:20;top:124px;right:10px;transform:scale(.62);transform-origin:top right}.lever.home{top:auto;bottom:86px;transform-origin:bottom right}}
</style>
