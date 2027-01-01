<script>
  import { tick, untrack, onMount } from 'svelte';
  import { sys } from './lib/power.svelte.js';
  import { flickAll, roomLights } from './lib/fx.js';
  import { site } from './lib/content.js';
  import Nav from './lib/Nav.svelte';
  import Lever from './lib/Lever.svelte';
  import Gears from './lib/Gears.svelte';
  import Home from './pages/Home.svelte';
  import Projects from './pages/Projects.svelte';
  import Game from './pages/Game.svelte';
  import Contact from './pages/Contact.svelte';

  const routes = ['home', 'projects', 'game', 'contact'];
  const fromHash = () => (routes.includes(location.hash.slice(1)) ? location.hash.slice(1) : 'home');
  let route = $state(fromHash());
  let dark = $state();
  let firstPower = true;

  function onHash() { route = fromHash(); scrollTo(0, 0); }

  // Toggle the body class that every "lit" style hangs off
  $effect(() => { document.body.classList.toggle('on', sys.power); });

  // Power just came on: room lights flicker, text stutters to life
  $effect(() => {
    const on = sys.power;
    if (firstPower) { firstPower = false; return; }
    if (on && dark) { roomLights(dark, true); tick().then(() => flickAll('.glow, nav a')); }
  });

  // New page while powered: its headings stutter on
  $effect(() => {
    route;
    untrack(() => { if (sys.power) tick().then(() => flickAll()); });
  });

  // Now and then the lights stutter
  onMount(() => {
    const id = setInterval(() => {
      if (!sys.power || document.hidden || !dark) return;
      roomLights(dark, false); flickAll();
    }, 18000);
    return () => clearInterval(id);
  });
</script>

<svelte:window onhashchange={onHash} />

<Gears />
<div class="dark" bind:this={dark}></div>
{#if route !== 'home'}<Lever />{/if}

<div class="page" class:home={route === 'home'}>
  <Nav {route} />
  {#if route === 'home'}<Home />
  {:else if route === 'projects'}<Projects />
  {:else if route === 'game'}<Game />
  {:else}<Contact />{/if}
  <footer>{site.name} · {site.location}</footer>
</div>
