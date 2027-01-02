<script>
  import { sys } from './lib/power.svelte.js';
  import { site } from './lib/content.js';
  import Backdrop from './lib/Backdrop.svelte';
  import Nav from './lib/Nav.svelte';
  import Lever from './lib/Lever.svelte';
  import Home from './pages/Home.svelte';
  import Projects from './pages/Projects.svelte';
  import Game from './pages/Game.svelte';
  import Contact from './pages/Contact.svelte';

  const routes = ['home', 'projects', 'game', 'contact'];
  const fromHash = () => (routes.includes(location.hash.slice(1)) ? location.hash.slice(1) : 'home');
  let route = $state(fromHash());
  function onHash() { route = fromHash(); scrollTo({ top: 0, behavior: 'instant' }); }

  // Toggle the body class that every "lit" style hangs off
  $effect(() => { document.body.classList.toggle('on', sys.power); });
</script>

<svelte:window onhashchange={onHash} />

<!-- Filters that give panels a hand-cut, painted edge -->
<svg class="sr" aria-hidden="true">
  <filter id="rough" x="-5%" y="-5%" width="110%" height="110%"><feTurbulence type="fractalNoise" baseFrequency=".022" numOctaves="3" seed="4" /><feDisplacementMap in="SourceGraphic" scale="9" xChannelSelector="R" yChannelSelector="G" /></filter>
</svg>

<Backdrop {route} />
<Lever home={route === 'home'} />

<div class="page">
  <Nav {route} />
  {#if route === 'home'}<Home />
  {:else if route === 'projects'}<Projects />
  {:else if route === 'game'}<Game />
  {:else}<Contact />{/if}
  <footer><span>{site.name} · {site.location}</span></footer>
</div>
