<script>
  import { onMount } from 'svelte';
  import { reduced } from './power.svelte.js';
  let { grid, res, level, run, onturn } = $props();
  let host = $state(), board = $state.raw(), failed = $state(false);

  onMount(() => {
    let gone = false;
    import('./three/board.js').then(({ createBoard }) => {
      if (gone) return;
      try { board = createBoard(host, { onTurn: (r, c, d) => onturn(r, c, d), reduced }); } catch (e) { console.warn('3D board unavailable', e); host.replaceChildren(); failed = true; }
    }).catch(() => { failed = true; });
    return () => { gone = true; board?.dispose(); };
  });
  // Redraw whenever the grid, its result or the level changes
  $effect(() => { board?.setGame(grid, res, level, run); });
</script>

<div class="board3d" bind:this={host}></div>
{#if failed}<p>This game needs WebGL, which is switched off or missing in this browser.</p>{/if}

<style>
  .board3d{width:100%;aspect-ratio:1.5/1;max-height:calc(80vh / var(--z));border:5px solid var(--ink);border-radius:10px;overflow:hidden;background:#3b2770;box-shadow:0 0 0 5px var(--amber),0 0 0 9px var(--ink),14px 16px 0 2px var(--ink)}
  .board3d :global(canvas:focus-visible){outline:4px solid var(--ac);outline-offset:-4px}
  @media(max-width:700px){.board3d{aspect-ratio:1.35/1}}
</style>
