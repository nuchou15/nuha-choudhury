<script>
  import { LEVELS, build, solve, fmt } from '../lib/pipe.js';
  import PageHead from '../lib/PageHead.svelte';
  import Board3D from '../lib/Board3D.svelte';

  let li = $state(0);
  let grid = $state(build(0));
  let moves = $state(0);
  let done = $state([]);
  const level = $derived(LEVELS[li]);
  const res = $derived(solve(grid, level));
  $effect(() => { if (res.win && !done.includes(li)) done = [...done, li]; });

  const color = s => (s.t === 'AC' ? 'var(--ac)' : 'var(--amber)');

  function turn(r, c) {
    const t = grid[r][c];
    if (t.fixed) return;
    t.rot = (t.rot + 1) % 4; moves++;
  }
  function start(i) { li = i; grid = build(i); moves = 0; }
</script>

<PageHead title="Converter Game" sub="Click the tiles to route power from the source to the load, fixing the voltage and type on the way." />

<main class="wrap pad">
  <div class="levels" role="group" aria-label="Levels">
    {#each LEVELS as lv, i}
      <button class="lv mono" class:cur={i === li} class:ok={done.includes(i)} onclick={() => start(i)}>{i + 1}{done.includes(i) ? ' ✓' : ''}</button>
    {/each}
  </div>

  <div class="layout">
    <Board3D {grid} {res} {level} {li} onturn={turn} />

    <aside class="side">
      <h2>Level {li + 1}: {level.name}</h2>
      <p class="hint">{level.hint}</p>
      <div class="chips mono">
        <span class="chip" style="border-color:{color(level.source)}">Source {fmt(level.source)}</span>
        <span class="chip" style="border-color:var(--good)">Load needs {fmt(level.need)}</span>
      </div>
      <p class="msg" class:win={res.win} class:err={res.overload || res.bad.size} role="status">{res.msg}</p>
      <div class="actions">
        <button class="btn ghost" onclick={() => start(li)}>Reset</button>
        {#if res.win && li < LEVELS.length - 1}<button class="btn" onclick={() => start(li + 1)}>Next level →</button>{/if}
      </div>
      {#if res.win && li === LEVELS.length - 1}<p class="msg win">All levels complete. You solved it in {moves} moves.</p>{/if}
      <p class="moves mono">Moves: {moves}</p>
      <ul class="legend">
        <li><b class="mono">RECT</b> Rectifier: AC in, DC out</li>
        <li><b class="mono">BUCK</b> Buck: DC in, half the voltage</li>
        <li><b class="mono">BOOST</b> Boost: DC in, double the voltage</li>
        <li><b class="mono">INV</b> Inverter: DC in, AC out</li>
        <li><b class="mono">XFMR</b> Transformer: AC in, half the voltage</li>
        <li>The arrow shows the direction of flow; the ring marks the input. Keyboard: click the board, use the arrow keys and press Enter.</li>
      </ul>
    </aside>
  </div>
</main>

<style>
  .levels{display:flex;gap:8px;margin-bottom:24px;flex-wrap:wrap}
  .lv{background:var(--panel);border:1px solid var(--line);color:var(--muted);padding:6px 16px;border-radius:6px;cursor:pointer;font-size:14px}
  .lv.cur{border-color:var(--amber);color:var(--text)}.lv.ok{color:var(--good)}
  .layout{display:grid;grid-template-columns:minmax(0,1.6fr) minmax(260px,1fr);gap:34px;align-items:start}
  .side h2{font:800 26px/1.2 var(--sans);letter-spacing:-.01em}
  .hint{margin-top:8px;color:#c9c6bf}
  .chips{display:flex;flex-wrap:wrap;gap:8px;margin:16px 0}
  .chip{font-size:13px;border:1px solid;border-radius:999px;padding:4px 12px;background:var(--panel)}
  .msg{min-height:52px;font:500 15px var(--mono);color:var(--muted);margin-bottom:12px}
  .msg.win{color:var(--good)}.msg.err{color:var(--bad)}
  .actions{display:flex;gap:10px;flex-wrap:wrap}
  .moves{margin-top:14px;font-size:13px;color:var(--muted)}
  .legend{margin:20px 0 0;padding:0;list-style:none;font-size:15px;color:var(--muted);display:grid;gap:6px}
  .legend b{color:var(--amber);margin-right:6px;font-size:13px}
  @media(max-width:900px){.layout{grid-template-columns:1fr}}
</style>
