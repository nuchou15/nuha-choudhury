<script>
  import { sys } from './power.svelte.js';
  import { gearPath } from './gear.js';
  let h = $state(230), y = $state(0), dragging = $state(false);
  let slot, moved = false, top = 0;
  const travel = $derived(h - 46);
  const gear = gearPath(24, 10, 5);

  // Snap the knob to its resting place whenever power changes or a drag ends
  $effect(() => { if (!dragging) y = sys.power ? travel : 0; });

  function down(e) { dragging = true; moved = false; top = slot.getBoundingClientRect().top; e.currentTarget.setPointerCapture(e.pointerId); }
  function move(e) { if (!dragging) return; moved = true; y = Math.max(0, Math.min(travel, e.clientY - top - 23)); }
  function up() { if (!dragging) return; dragging = false; if (moved) sys.power = y > travel * .5; }
  function click() { if (moved) { moved = false; return; } sys.power = !sys.power; }
</script>

<aside class="lever" aria-label="Main power lever">
  <span class="lab">POWER</span>
  <div class="slotw" bind:clientHeight={h} bind:this={slot}>
    <i class="slot"></i>
    <svg class="pinion" viewBox="-30 -30 60 60" aria-hidden="true" style="transform:rotate({(y / travel) * 300}deg);{dragging ? 'transition:none' : ''}">
      <path d={gear} /><circle r="9" />
    </svg>
    <button class="knob" class:drag={dragging} style="transform:translateY({y}px)" aria-pressed={sys.power}
      aria-label="Main power lever. Press, or drag down, to switch the power on."
      onpointerdown={down} onpointermove={move} onpointerup={up} onclick={click}></button>
  </div>
  <i class="lamp"></i>
  {#if !sys.power}<span class="tip">pull down</span>{/if}
</aside>

<style>
  .lever{position:fixed;right:16px;top:50%;transform:translateY(-50%);z-index:45;width:118px;padding:16px 10px 14px;display:flex;flex-direction:column;align-items:center;gap:8px;
    background:linear-gradient(160deg,#2a2e32,#15181b);border:1px solid #3a4046;border-radius:12px;box-shadow:0 14px 30px rgba(0,0,0,.6),inset 0 1px 0 rgba(255,255,255,.07)}
  .lab{font:500 12px var(--mono);letter-spacing:.18em;color:var(--muted)}
  .slotw{position:relative;width:90px;height:230px}
  .slot{position:absolute;left:58%;top:0;bottom:0;width:16px;margin-left:-8px;border-radius:8px;background:#07080a;box-shadow:inset 0 2px 6px #000,0 1px 0 #3a4046}
  .pinion{position:absolute;left:-10px;top:50%;width:48px;height:48px;margin-top:-24px;transition:transform .45s cubic-bezier(.3,1.5,.5,1)}
  .pinion path,.pinion circle{fill:#2a2d30;stroke:var(--brass);stroke-width:2}
  .knob{position:absolute;left:58%;top:0;width:44px;height:44px;margin-left:-22px;padding:0;border:0;border-radius:50%;cursor:grab;touch-action:none;
    background:radial-gradient(circle at 35% 30%,#ffd48a,var(--amber) 55%,#8a5410);box-shadow:inset -3px -4px 7px rgba(0,0,0,.45),0 6px 8px rgba(0,0,0,.6);
    transition:transform .45s cubic-bezier(.3,1.5,.5,1)}
  .knob.drag{transition:none;cursor:grabbing}
  .lamp{width:16px;height:16px;border-radius:50%;background:#3a3d40;box-shadow:inset 0 2px 3px #000;transition:.5s}
  :global(body.on) .lamp{background:var(--amber);box-shadow:0 0 16px 5px rgba(255,178,62,.8)}
  .tip{font:12px var(--mono);color:var(--muted);animation:bob 1.4s ease-in-out infinite}
  @keyframes bob{50%{transform:translateY(5px)}}
  @media(max-width:899px){.lever{top:auto;bottom:10px;right:8px;transform:scale(.72);transform-origin:bottom right}}
</style>
