<script>
  import { LEVELS, CHAPTERS, CONV, setup, generate, solve, clicks, starsFor, fmt } from '../lib/pipe.js';
  import { sys } from '../lib/power.svelte.js';
  import { play, setSound } from '../lib/sfx.js';
  import PageHead from '../lib/PageHead.svelte';
  import Board3D from '../lib/Board3D.svelte';

  // Progress is remembered in this browser only
  const KEY = 'converter-game', load = () => { try { return JSON.parse(localStorage.getItem(KEY)) ?? {}; } catch { return {}; } };
  const saved = load();
  let stars = $state(saved.stars ?? {}), shift = $state(saved.shift ?? 0);
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify({ stars, shift })); } catch { /* private mode */ } };

  const first = setup(LEVELS[0]);
  let li = $state(0), run = $state(0), endless = $state(false), sound = $state(false);
  let level = $state.raw(LEVELS[0]), info = $state.raw(first), grid = $state(first.grid);
  let moves = $state(0), hints = $state(0), earned = $state(0);
  const res = $derived(solve(grid, level));
  const total = $derived(Object.values(stars).reduce((a, b) => a + b, 0));
  // Only explain the parts that are on this board
  const kinds = $derived([...new Set(grid.flat().map(t => t.k))]);
  const shown = $derived(Object.keys(CONV).filter(k => kinds.includes(k) || (kinds.includes('O') && level.parts.includes(k))));

  function begin(lv) { level = lv; info = setup(lv); grid = info.grid; moves = hints = earned = 0; run++; }
  function start(i) { endless = false; li = i; begin(LEVELS[i]); }
  function startShift() { endless = true; begin(generate(shift)); }
  function next() { if (endless) startShift(); else if (li < LEVELS.length - 1) start(li + 1); else startShift(); }

  function change(r, c, n, sfx) {
    const t = grid[r][c], was = res.good, hadBad = res.bad.size;
    if (t.k === 'O') t.mod = (t.mod + n + level.parts.length) % level.parts.length; else t.rot = (t.rot + n + 4) % 4;
    if (res.win) finish(); else play(res.good > was ? 'live' : res.bad.size > hadBad ? 'zap' : sfx);
  }
  function turn(r, c, dir = 1) {
    const t = grid[r][c];
    if (t.fixed || earned) return; // a solved board stays solved
    moves++; change(r, c, dir, t.k === 'O' ? 'swap' : 'turn');
  }
  function finish() {
    earned = starsFor(moves, info.par, hints); play('win'); sys.power = true; // solving a level lights the island
    if (endless) shift++; else if (earned > (stars[li] ?? 0)) stars[li] = earned;
    save();
  }
  // Puts the first wrong tile (counting from the source) where it belongs
  function hint() {
    if (earned) return;
    for (const { r, c } of info.path) { const n = clicks(grid[r][c], info.sol[r][c], level); if (n) { hints++; moves++; change(r, c, n, 'turn'); return; } }
  }
  function toggleSound() { sound = !sound; setSound(sound); play('live'); }
  $effect(() => () => setSound(false));
</script>

{#snippet row(n)}<span class="stars" role="img" aria-label="{n} of 3 stars">{#each [1, 2, 3] as k}<i class={k <= n && 'got'}>★</i>{/each}</span>{/snippet}

<PageHead wide title="Converter Game" sub="Route power from the sources to the loads, fixing the voltage and type on the way. Solve a level to light the island." />

<main class="wrap pad wide">
  <div class="picker">
    {#each CHAPTERS as ch}
      <div class="chapter" role="group" aria-label="{ch.name} levels">
        <b>{ch.name}</b>
        <div class="levels">
          {#each LEVELS.slice(ch.from, ch.to) as lv, k}
            <button class={['lv', !endless && ch.from + k === li && 'cur', stars[ch.from + k] && 'ok']} aria-label="Level {ch.from + k + 1}: {lv.name}" aria-current={!endless && ch.from + k === li} onclick={() => start(ch.from + k)}>{ch.from + k + 1}{@render row(stars[ch.from + k] ?? 0)}</button>
          {/each}
        </div>
      </div>
    {/each}
    <div class="chapter"><b>Endless</b><div class="levels"><button class={['lv', 'end', endless && 'cur']} onclick={startShift}>Shift {shift + 1}<small>new puzzle</small></button></div></div>
  </div>

  <div class="layout">
    <div>
      <Board3D {grid} {res} {level} {run} onturn={turn} />
      <div class="bar">
        <span class="moves">Moves <b>{moves}</b> <small>3 stars in {info.par + 3} or fewer</small></span>
        <button class="btn ghost" onclick={hint} disabled={!!earned}>Hint</button>
        <button class="btn ghost" onclick={() => begin(level)}>Restart</button>
        <button class="btn ghost" aria-pressed={sound} onclick={toggleSound}>Sound {sound ? 'on' : 'off'}</button>
      </div>
    </div>

    <aside class="panel side">
      <h2>{endless ? 'Endless' : `Level ${li + 1}`}: {level.name}</h2>
      <p class="hint">{level.hint}</p>
      <div class="chips">
        {#each level.sources as s}<span class={['chip', s.t]}>Source {fmt(s)}</span>{/each}
        {#each level.needs as s}<span class="chip need">Needs {fmt(s)}</span>{/each}
        {#if kinds.includes('F')}<span class="chip fuse">Fuse max {level.fuse} V</span>{/if}
      </div>
      <p class={['msg', res.win && 'win', (res.overload || res.bad.size > 0) && !res.win && 'err']} role="status">{res.msg}</p>
      {#if earned}
        <div class="done">
          {@render row(earned)}
          <p>{earned === 3 ? 'Perfect engineering!' : hints ? 'Solved with a hint. Try it without for 3 stars.' : 'Solved! Fewer moves earns more stars.'}</p>
          <button class="btn next" onclick={next}>{endless ? 'Next shift' : li < LEVELS.length - 1 ? 'Next level' : 'Play endless'} →</button>
        </div>
      {/if}
      <ul class="legend">
        {#each shown as k}<li><b>{CONV[k].abbr}</b>{CONV[k].name}: {CONV[k].about}</li>{/each}
        {#if kinds.includes('O')}<li><b>SOCKET</b>Gold tile: click to swap the part inside</li>{/if}
        {#if kinds.includes('F')}<li><b>FUSE</b>Blows above {level.fuse} V</li>{/if}
        {#if kinds.includes('C')}<li><b>BRIDGE</b>Two cables cross without touching</li>{/if}
        <li class="keys">Click turns a tile, right click turns it back. Arrows show the direction of flow. Keyboard: click the board, then use the arrow keys and Enter.</li>
      </ul>
      <p class="total">Stars collected: <b>{total}</b> of {LEVELS.length * 3}</p>
    </aside>
  </div>
</main>

<style>
  .picker{display:flex;flex-wrap:wrap;gap:14px 26px;margin-bottom:24px}
  .chapter > b{display:inline-block;margin-bottom:7px;padding:1px 12px;background:var(--ink);border-radius:6px;font-weight:800;font-size:17px}
  .levels{display:flex;gap:8px;flex-wrap:wrap}
  .lv{min-width:58px;min-height:58px;display:flex;flex-direction:column;align-items:center;justify-content:center;background:var(--night2);border:3px solid var(--ink);color:#fff3d9;padding:4px 8px;border-radius:var(--hand);cursor:pointer;font:800 21px/1.1 var(--sans);box-shadow:3px 4px 0 var(--ink)}
  .lv:hover{background:#573c9c}
  .lv.ok{background:#0f7d76}
  .lv.cur{background:var(--amber);color:var(--ink)}
  .lv.end{padding:4px 16px}.lv small{font-size:14px}
  .stars{font-size:13px;line-height:1;letter-spacing:1px;white-space:nowrap}
  .stars i{font-style:normal;color:rgba(0,0,0,.4)}.stars i.got{color:#ffe06a}
  .lv.cur .stars i.got{color:#a3264f}
  .layout{display:grid;grid-template-columns:minmax(0,2.1fr) minmax(290px,1fr);gap:34px;align-items:start}
  .bar{display:flex;flex-wrap:wrap;align-items:center;gap:12px;margin-top:30px}
  .moves{margin-right:auto;background:var(--ink);padding:8px 16px;border-radius:8px;line-height:1.25}
  .moves b{font-size:24px;color:var(--amber);font-weight:800}.moves small{display:block;font-size:15px;color:var(--soft)}
  .btn:disabled{opacity:.5;cursor:default;transform:none}
  .side{padding:26px 28px}
  .side h2{font:800 34px/1 var(--display)}
  .hint{margin-top:10px}
  .chips{display:flex;flex-wrap:wrap;gap:8px;margin:16px 0}
  .chip{font-weight:800;font-size:16px;border:3px solid var(--amber);border-radius:var(--hand);padding:3px 12px;background:var(--ink)}
  .chip.AC{border-color:var(--ac)}.chip.need{border-color:var(--good)}.chip.fuse{border-color:var(--bad)}
  .msg{min-height:58px;font-weight:800;color:var(--soft)}
  .msg.win{color:var(--good);min-height:0}.msg.err{color:var(--bad)}
  .done{margin:10px 0 4px;animation:pop .45s cubic-bezier(.3,1.7,.5,1)}
  .done .stars{font-size:46px;letter-spacing:4px}.done .stars i{color:rgba(255,255,255,.18)}.done .stars i.got{color:var(--amber);text-shadow:2px 3px 0 var(--ink)}
  .next{margin-top:12px;width:100%;min-height:60px;font-size:23px}
  @keyframes pop{from{transform:scale(.7);opacity:0}}
  .legend{margin:16px 0 0;padding:0;list-style:none;font-size:17px;line-height:1.4;color:var(--soft);display:grid;gap:5px}
  .legend b{color:var(--amber);margin-right:7px;font-weight:800}
  .keys{margin-top:6px;font-size:16px}
  .total{margin-top:14px}.total b{color:var(--amber)}
  @media(max-width:1000px){.layout{grid-template-columns:minmax(0,1fr)}}
  @media(max-width:500px){.lv{min-width:54px;min-height:54px}.moves{width:100%}.bar .btn{flex:1;padding:10px 8px}}
</style>
