<script>
  import { site } from '../lib/content.js';
  import PageHead from '../lib/PageHead.svelte';
  let label = $state('Copy address');
  async function copy() {
    try { await navigator.clipboard.writeText(site.email); label = 'Copied'; } catch { label = 'Copy failed'; }
    setTimeout(() => (label = 'Copy address'), 1800);
  }
  const lines = [
    ['LinkedIn', site.linkedin, site.linkedin.replace('https://', '')],
    ['GitHub', site.github, site.github.replace('https://', '')],
    ['Phone', 'tel:' + site.phone.replace(/[^+\d]/g, ''), site.phone],
    ['Resume', site.resume, 'PDF']
  ];
</script>

<PageHead title="Contact" sub="Open to internships and collaborations." />

<main class="wrap pad">
  <div class="panel card">
    <div class="mail">{site.email}</div>
    <div class="row">
      <button class="btn" onclick={copy}>{label}</button>
      <a class="btn ghost" href="mailto:{site.email}">Send an email</a>
      <a class="btn ghost" href={site.resume} download>Download resume</a>
    </div>
    <div class="lines">
      {#each lines as [name, href, text]}
        <a {href} download={name === 'Resume' ? '' : undefined}>{name}<span class="mono">{text}</span></a>
      {/each}
    </div>
  </div>
</main>

<style>
  .card{max-width:760px}
  .mail{font:800 clamp(22px,4.6vw,40px) var(--sans);letter-spacing:-.02em;word-break:break-all}
  .row{display:flex;flex-wrap:wrap;gap:12px;margin-top:22px}
  .lines{margin-top:26px}
  .lines a{display:flex;justify-content:space-between;gap:16px;flex-wrap:wrap;padding:14px 2px;border-bottom:1px solid var(--line);text-decoration:none}
  .lines a:hover span{color:var(--amber)}
  .lines span{font-size:14px;color:var(--muted)}
</style>
