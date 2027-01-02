<script>
  import { site } from './content.js';
  let { route } = $props();
  const links = [['home', 'Home'], ['projects', 'Projects'], ['game', 'Converter Game'], ['contact', 'Contact']];
  // The voltmeter needle swings to a new reading for every page
  const heading = { home: -58, projects: -18, game: 20, contact: 56 };
</script>

<header class="bar">
  <div class="wrap">
    <a class="who" href="#home">
      <svg class="meter" viewBox="0 0 48 48" aria-hidden="true">
        <rect x="3" y="5" width="42" height="38" rx="8" fill="#17a598" stroke="#1a0f33" stroke-width="3" />
        <path d="M8 31a16 16 0 0 1 32 0z" fill="#fff6df" stroke="#1a0f33" stroke-width="2.5" stroke-linejoin="round" />
        <path d="M13 28l3 1M17.500 21l2 3M24 18.500v3.500M30.500 21l-2 3" stroke="#1a0f33" stroke-width="2" stroke-linecap="round" /><path d="M31 21q5 3 5.500 8" fill="none" stroke="#e9452f" stroke-width="3" />
        <path class="needle" style="transform:rotate({heading[route]}deg)" d="M24 31V19" stroke="#e9452f" stroke-width="3" stroke-linecap="round" /><circle cx="24" cy="32" r="3.500" fill="#1a0f33" /><circle cx="24" cy="38.500" r="1.800" fill="#ffc23d" />
      </svg>
      {site.name}
    </a>
    <nav aria-label="Main">
      {#each links as [id, label]}<a href="#{id}" aria-current={route === id ? 'page' : undefined}>{label}</a>{/each}
    </nav>
  </div>
</header>

<style>
  .bar{position:sticky;top:0;z-index:30;border-bottom:4px solid var(--ink);background:var(--brush),linear-gradient(#a8603a,#7c4030);background-blend-mode:soft-light;box-shadow:0 4px 0 var(--amber),0 8px 0 var(--ink)}
  .bar .wrap{display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:4px 24px;padding-top:8px;padding-bottom:8px;padding-right:clamp(16px,4vw,36px)}
  .who{display:flex;align-items:center;gap:10px;font:700 27px/1 var(--display);text-decoration:none;color:#fff6df;text-shadow:2px 2px 0 var(--ink)}
  .meter{width:42px;height:42px;flex:none}
  .needle{transform-origin:24px 31px;transition:transform 1.1s cubic-bezier(.3,1.9,.5,1)}
  nav{display:flex;gap:4px;flex-wrap:wrap}
  nav a{font-weight:800;font-size:18px;text-decoration:none;color:#fff3d9;padding:6px 14px;border:3px solid transparent;border-radius:var(--hand);text-shadow:1px 1px 0 var(--ink)}
  nav a:hover{background:rgba(26,15,51,.45)}
  nav a[aria-current='page']{color:var(--ink);text-shadow:none;background:var(--amber);border-color:var(--ink)}
  @media(max-width:700px){.who{font-size:23px}.meter{width:34px;height:34px}nav{margin:0 -8px}nav a{font-size:16px;padding:4px 9px}}
  @media(max-width:380px){nav{gap:0}nav a{font-size:15px;padding:4px 7px}}
</style>
