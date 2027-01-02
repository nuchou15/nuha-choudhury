<script>
  // The painted world behind every page. three.js loads on demand; until then (or if the
  // browser has no WebGL) the CSS sky below is shown instead.
  import { onMount } from 'svelte';
  import { sys, reduced } from './power.svelte.js';
  let { route } = $props();
  let host = $state(), world = $state.raw();

  onMount(() => {
    let gone = false;
    import('./three/world.js').then(({ createWorld }) => {
      if (gone) return;
      try { world = createWorld(host, { reduced, route, power: sys.power }); } catch (e) { console.warn('3D backdrop unavailable', e); host.replaceChildren(); }
    }).catch(e => console.warn('3D backdrop unavailable', e));
    return () => { gone = true; world?.dispose(); };
  });
  $effect(() => { world?.setRoute(route); });
  $effect(() => { world?.setPower(sys.power); });
</script>

<div class={['world', world && 'ready']} bind:this={host} aria-hidden="true"></div>

<style>
  .world{position:fixed;inset:0;z-index:0;background:linear-gradient(#2a2f86,#5b3fae 35%,#b04fb4 62%,#ff7fa0 78%,#3a3f92 78.2%,#252a6e);transition:background 1s}
  :global(body.on) .world{background:linear-gradient(#2f9fb8,#e8608f 40%,#ff9a5a 62%,#ffdf86 78%,#159a9c 78.2%,#0d6b7d)}
  .world :global(canvas){opacity:0;transition:opacity .7s}
  .world.ready :global(canvas){opacity:1}
</style>
