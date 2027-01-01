<script>
  import { onMount } from 'svelte';
  import { reduced } from './fx.js';
  let { grid, res, level, li, onturn } = $props();
  let host = $state(), board = $state();

  onMount(() => {
    let gone = false;
    import('./three/board.js').then(({ createBoard }) => {
      if (!gone) board = createBoard(host, { onTurn: (r, c) => onturn(r, c), reduced });
    });
    return () => { gone = true; board?.dispose(); };
  });
  // Redraw whenever the grid, its result or the level changes
  $effect(() => { board?.setGame(grid, res, level, li); });
</script>

<div class="board3d" bind:this={host}></div>

<style>
  .board3d{width:100%;aspect-ratio:1.5/1;max-height:74vh;border:1px solid var(--line);border-radius:12px;overflow:hidden;background:#0b0d0f}
  .board3d:focus-within{border-color:var(--amber)}
  @media(max-width:700px){.board3d{aspect-ratio:1.1/1}}
</style>
