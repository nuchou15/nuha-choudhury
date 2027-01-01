<script>
  import { onMount } from 'svelte';
  import { sys } from './power.svelte.js';
  import { reduced } from './fx.js';
  let { name } = $props();
  let host = $state(), scene = $state();

  // three.js is loaded on demand so the rest of the site stays light
  onMount(() => {
    let gone = false;
    import('./three/home.js').then(({ createHome }) => {
      if (!gone) scene = createHome(host, { name, reduced, onToggle: on => { sys.power = on; } });
    });
    return () => { gone = true; scene?.dispose(); };
  });
  // keep the 3D lever in step with the shared power state
  $effect(() => { scene?.setPower(sys.power); });
</script>

<div class="stage" bind:this={host}></div>
<button class="toggle mono" onclick={() => (sys.power = !sys.power)} aria-pressed={sys.power}>
  {sys.power ? 'Power: on. Click to switch off' : 'Power: off. Click here, or drag the lever, to switch on'}
</button>

<style>
  .stage{width:100%;height:clamp(420px,76vh,740px);border-bottom:2px solid var(--brass);background:#0b0d0f}
  .toggle{display:block;margin:14px auto 0;background:none;border:1px solid var(--line);color:var(--muted);padding:6px 14px;border-radius:6px;cursor:pointer;font-size:13px}
  .toggle:hover{color:var(--text);border-color:var(--amber)}
</style>
