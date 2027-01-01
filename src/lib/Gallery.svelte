<script>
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
  const broken = e => { e.currentTarget.style.display = 'none'; };
</script>

<svelte:window onkeydown={key} />

<div class="gallery" role="group" aria-roledescription="carousel" aria-label="{title} pictures">
  <div class="frame">
    {#if cur.note}
      <div class="ph note">{cur.note}</div>
    {:else if cur.type === 'video'}
      <div class="ph">{cur.src}</div>
      <!-- svelte-ignore a11y_media_has_caption -->
      <video src={cur.src} controls preload="metadata" aria-label={cur.alt} onerror={broken}></video>
    {:else}
      <div class="ph">{cur.src}</div>
      <button class="zoom" onclick={() => (open = true)} aria-label="Enlarge picture: {cur.alt}">
        <img src={cur.src} alt={cur.alt} onerror={broken} />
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
        <button role="tab" aria-selected={k === i} aria-label="Picture {k + 1} of {n}" class="dot" class:on={k === i} onclick={() => (i = k)}></button>
      {/each}
    </div>
  {/if}
</div>

{#if open}
  <div class="lb" role="dialog" aria-modal="true" aria-label="{title} gallery" tabindex="-1" onclick={() => (open = false)} onkeydown={null}>
    <button class="x" bind:this={closeBtn} aria-label="Close" onclick={() => (open = false)}>✕</button>
    {#if n > 1}
      <button class="arr l" aria-label="Previous picture" onclick={e => { e.stopPropagation(); go(-1); }}>‹</button>
      <button class="arr r" aria-label="Next picture" onclick={e => { e.stopPropagation(); go(1); }}>›</button>
    {/if}
    {#if cur.note}
      <div class="bignote" onclick={e => e.stopPropagation()}>{cur.note}</div>
    {:else if cur.type === 'video'}
      <!-- svelte-ignore a11y_media_has_caption -->
      <video class="big" src={cur.src} controls onclick={e => e.stopPropagation()}></video>
    {:else}
      <img class="big" src={cur.src} alt={cur.alt} onclick={e => e.stopPropagation()} />
    {/if}
    <div class="cap mono">{i + 1} / {n} · {cur.alt ?? cur.note}</div>
  </div>
{/if}

<style>
  .frame{position:relative;aspect-ratio:4/3;border-radius:10px;overflow:hidden;border:1px solid var(--line);background:
    linear-gradient(var(--line) 1px,transparent 1px) 0 0/24px 24px,linear-gradient(90deg,var(--line) 1px,transparent 1px) 0 0/24px 24px,var(--panel);transition:border-color .2s}
  .frame:hover{border-color:var(--brass)}
  .ph{position:absolute;inset:0;display:grid;place-items:center;padding:20px;text-align:center;font:13px var(--mono);color:var(--muted)}
  .ph.note{font-size:15px;color:var(--amber)}
  .zoom{position:absolute;inset:0;padding:0;border:0;background:#0b0d0f;cursor:zoom-in}
  .zoom img,.frame video{position:absolute;inset:0;width:100%;height:100%;object-fit:contain;background:#0b0d0f}
  .arr{position:absolute;top:50%;transform:translateY(-50%);width:42px;height:42px;border-radius:50%;border:1px solid var(--line);background:rgba(14,16,18,.78);color:var(--text);font:400 26px/1 var(--sans);cursor:pointer;display:grid;place-items:center;padding:0 0 3px;z-index:2}
  .arr:hover{border-color:var(--amber);color:var(--amber)}
  .arr.l{left:10px}.arr.r{right:10px}
  .dots{display:flex;justify-content:center;gap:8px;margin-top:12px}
  .dot{width:12px;height:12px;border-radius:50%;border:1px solid var(--muted);background:transparent;padding:0;cursor:pointer}
  .dot.on{background:var(--amber);border-color:var(--amber)}
  /* enlarged view */
  .lb{position:fixed;inset:0;z-index:100;background:rgba(5,6,7,.93);display:grid;place-items:center;padding:56px 70px 64px;cursor:zoom-out}
  .big{max-width:100%;max-height:100%;object-fit:contain;border-radius:6px;cursor:default}
  .bignote{font:18px var(--mono);color:var(--amber);cursor:default}
  .x{position:absolute;top:14px;right:16px;width:42px;height:42px;border-radius:50%;border:1px solid var(--line);background:var(--panel);color:var(--text);font-size:18px;cursor:pointer}
  .x:hover{border-color:var(--amber)}
  .cap{position:absolute;bottom:18px;left:0;right:0;text-align:center;font-size:13px;color:var(--muted)}
  .lb .arr{position:absolute}
  @media(max-width:700px){.lb{padding:56px 12px 64px}.lb .arr.l{left:6px}.lb .arr.r{right:6px}}
</style>
