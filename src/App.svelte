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

  // Laptops and desktops: scale the whole page so it has the same proportions on every screen.
  // Pages are laid out for a 1440 x 720 window. Phones keep their own layout.
  function fitScreen() {
    const z = innerWidth < 900 ? 1 : Math.min(2.4, Math.max(.72, Math.min(innerWidth / 1440, innerHeight / 720)));
    document.documentElement.style.setProperty('--z', z.toFixed(4));
  }
  fitScreen();
  function onHash() { route = fromHash(); scrollTo({ top: 0, behavior: 'instant' }); }

  // Toggle the body class that every "lit" style hangs off
  $effect(() => { document.body.classList.toggle('on', sys.power); });
</script>

<svelte:window onhashchange={onHash} onresize={fitScreen} />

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
