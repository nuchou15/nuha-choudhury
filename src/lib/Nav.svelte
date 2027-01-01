<script>
  import { site } from './content.js';
  let { route } = $props();
  const links = [['home', 'Home'], ['projects', 'Projects'], ['game', 'Converter Game'], ['contact', 'Contact']];
</script>

<header class="bar">
  <div class="wrap">
    <a class="who" href="#home">{site.name}</a>
    <nav aria-label="Main">
      {#each links as [id, label]}
        <a href="#{id}" aria-current={route === id ? 'page' : undefined}><i class="bulb"></i>{label}</a>
      {/each}
    </nav>
  </div>
</header>

<style>
  .bar{position:sticky;top:0;z-index:30;background:rgba(14,16,18,.9);backdrop-filter:blur(8px);border-bottom:1px solid var(--line)}
  .wrap{display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:6px 24px;padding-top:12px;padding-bottom:12px}
  .who{font:800 15px var(--sans);letter-spacing:.06em;text-decoration:none}
  nav{display:flex;gap:4px;flex-wrap:wrap}
  nav a{font:500 14px var(--mono);text-decoration:none;color:var(--muted);padding:7px 12px;border-radius:6px;display:flex;align-items:center;gap:8px}
  nav a:hover{color:var(--text)}
  nav a[aria-current='page']{color:var(--text);background:var(--panel2)}
  .bulb{width:8px;height:8px;border-radius:50%;background:#3a3d40;transition:.5s}
  :global(body.on) .bulb{background:var(--amber);box-shadow:0 0 8px 2px rgba(255,178,62,.7)}
</style>
