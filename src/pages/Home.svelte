<script>
  import { site } from '../lib/content.js';
  import Home3D from '../lib/Home3D.svelte';
</script>

<h1 class="sr">{site.name}</h1>
<Home3D name={site.name} />

<main class="wrap pad">
  <p class="tag mono">{site.tagline}</p>
  <div class="panel blurb"><p>{site.blurb}</p></div>
  <div class="cta"><a class="btn big" href="#projects">View my projects <span aria-hidden="true">→</span></a></div>
</main>

<style>
  .tag{color:var(--amber);font-size:14px;margin-bottom:18px}
  .blurb{font-size:21px;line-height:1.65;max-width:44em}
  .cta{margin-top:44px}
</style>
