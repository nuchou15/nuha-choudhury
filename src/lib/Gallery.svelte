<script>
  import { gearPath } from './gear.js';
  // A small gallery: arrows + dots under the picture, click a picture to enlarge it.
  let { items, title } = $props();
  let i = $state(0), open = $state(false), closeBtn = $state();
  const n = $derived(items.length);
  const cur = $derived(items[i]);
  const go = d => { i = (i + d + n) % n; };

  function key(e) {
    if (!open) return;
    if (e.key === 'Escape') open = false;
    else if (e.key === 'ArrowLeft') go(-1);
    else if (e.key === 'ArrowRight') go(1);
  }
  $effect(() => { if (open) closeBtn?.focus(); });
  // Pictures that are not in public/images/ yet get a drawn placeholder instead
  let missing = $state({});
  const gear = gearPath(44, 12, 9);
</script>

<svelte:window onkeydown={key} />

<div class="gallery" role="group" aria-roledescription="carousel" aria-label="{title} pictures">
  <div class="frame">
    {#if cur.note || missing[cur.src]}
      <div class="ph">
        <svg viewBox="-60 -50 120 100" aria-hidden="true"><g class="spin"><path d={gear} /><circle r="15" /></g></svg>
        <span>{cur.note ?? `${cur.alt} (picture coming soon)`}</span>
      </div>
    {:else if cur.type === 'video'}
      <!-- svelte-ignore a11y_media_has_caption -->
      <video src={cur.src} controls preload="metadata" aria-label={cur.alt} onerror={() => (missing[cur.src] = true)}></video>
    {:else}
      <button class="zoom" onclick={() => (open = true)} aria-label="Enlarge picture: {cur.alt}">
        <img src={cur.src} alt={cur.alt} onerror={() => (missing[cur.src] = true)} />
      </button>
    {/if}
    {#if n > 1}
      <button class="arr l" aria-label="Previous picture" onclick={() => go(-1)}>‹</button>
      <button class="arr r" aria-label="Next picture" onclick={() => go(1)}>›</button>
    {/if}
  </div>
  {#if n > 1}
    <div class="dots" role="tablist" aria-label="Choose picture">
      {#each items as _, k}
        <button role="tab" aria-selected={k === i} aria-label="Picture {k + 1} of {n}" class={['dot', k === i && 'on']} onclick={() => (i = k)}></button>
      {/each}
    </div>
  {/if}
</div>

{#if open}
  <!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_noninteractive_element_interactions -->
  <div class="lb" role="dialog" aria-modal="true" aria-label="{title} gallery" tabindex="-1" onclick={() => (open = false)}>
    <button class="x" bind:this={closeBtn} aria-label="Close" onclick={() => (open = false)}>✕</button>
    {#if n > 1}
      <button class="arr l" aria-label="Previous picture" onclick={e => { e.stopPropagation(); go(-1); }}>‹</button>
      <button class="arr r" aria-label="Next picture" onclick={e => { e.stopPropagation(); go(1); }}>›</button>
    {/if}
    {#if cur.note || missing[cur.src]}
      <div class="bignote">{cur.note ?? `${cur.alt} (picture coming soon)`}</div>
    {:else if cur.type === 'video'}
      <!-- svelte-ignore a11y_media_has_caption -->
      <video class="big" src={cur.src} controls onclick={e => e.stopPropagation()}></video>
    {:else}
      <img class="big" src={cur.src} alt={cur.alt} onclick={e => e.stopPropagation()} />
    {/if}
    <div class="cap">{i + 1} / {n} · {cur.alt ?? cur.note}</div>
  </div>
{/if}

<style>
  .frame{position:relative;aspect-ratio:4/3;border:4px solid var(--ink);border-radius:4px;overflow:hidden;background:var(--brush),linear-gradient(150deg,#2bb3a6,#3a5fb0 55%,#8a4fb0);background-blend-mode:soft-light}
  .ph{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:8px;padding:16px 56px;text-align:center;font-weight:800;font-size:18px;line-height:1.3;color:#fff6df;text-shadow:0 0 3px var(--ink),1px 2px 0 var(--ink)}
  .ph svg{width:44%;max-height:60%}
  .ph path{fill:var(--amber);stroke:var(--ink);stroke-width:4}.ph circle{fill:#3a5fb0;stroke:var(--ink);stroke-width:4}
  .spin{animation:spin 16s linear infinite}
  @keyframes spin{to{transform:rotate(360deg)}}
  .zoom{position:absolute;inset:0;padding:0;border:0;background:var(--night);cursor:zoom-in}
  .zoom img,.frame video{position:absolute;inset:0;width:100%;height:100%;object-fit:contain;background:var(--night)}
  .arr{position:absolute;top:50%;transform:translateY(-50%);width:44px;height:44px;border-radius:50%;border:3px solid var(--ink);background:var(--amber);color:var(--ink);font:800 28px/1 var(--sans);cursor:pointer;display:grid;place-items:center;padding:0 0 4px;z-index:2}
  .arr:hover{background:#ffe08a}
  .arr.l{left:8px}.arr.r{right:8px}
  .dots{display:flex;justify-content:center;gap:8px;margin-top:12px}
  .dot{width:18px;height:18px;border-radius:50%;border:3px solid var(--ink);background:transparent;padding:0;cursor:pointer}
  .dot.on{background:var(--red)}
  /* enlarged view */
  .lb{position:fixed;inset:0;z-index:100;background:rgba(26,15,51,.95);display:grid;place-items:center;padding:60px 74px 68px;cursor:zoom-out}
  .big{max-width:100%;max-height:calc(100vh / var(--z) - 128px);object-fit:contain;border:4px solid var(--paper);border-radius:4px;cursor:default}
  .bignote{font:700 30px var(--display);color:var(--amber)}
  .x{position:absolute;top:12px;right:16px;width:44px;height:44px;border-radius:50%;border:3px solid var(--ink);background:var(--red);color:#fff;font-size:18px;font-weight:800;cursor:pointer}
  .cap{position:absolute;bottom:18px;left:0;right:0;text-align:center;font-size:17px;color:var(--text)}
  @media(max-width:700px){.lb{padding:60px 12px 68px}}
</style>
