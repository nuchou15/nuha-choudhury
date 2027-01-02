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

<div class="screen">
<PageHead compact title="Contact" sub="Open to internships and collaborations." />

<main class="wrap pad">
  <div class="poster card">
    <div class="mail">{site.email}</div>
    <div class="row">
      <button class="btn" onclick={copy}>{label}</button>
      <a class="btn ghost" href="mailto:{site.email}">Send an email</a>
      <a class="btn ghost" href={site.resume} download>Download resume</a>
    </div>
    <div class="lines">
      {#each lines as [name, href, text]}
        <a {href} download={name === 'Resume' ? '' : undefined}><b>{name}</b><span>{text}</span></a>
      {/each}
    </div>
  </div>
</main>
</div>

<style>
  /* title and card share one screen, so there is nothing to scroll to */
  .screen{flex:1;display:flex;flex-direction:column;justify-content:center}
  @media(min-width:900px){.pad{padding-top:0;padding-bottom:12px}}
  .card{position:relative;isolation:isolate;max-width:800px;padding:28px clamp(20px,4vw,38px);color:var(--ink)}
  .mail{font:800 clamp(27px,5vw,50px)/1.05 var(--display);overflow-wrap:anywhere}
  .row{display:flex;flex-wrap:wrap;gap:16px;margin-top:20px}
  .lines{margin-top:22px;display:grid;grid-template-columns:minmax(0,1.35fr) minmax(0,1fr);column-gap:30px}
  @media(max-width:700px){.lines{grid-template-columns:minmax(0,1fr)}}
  .lines a{display:flex;justify-content:space-between;gap:4px 16px;flex-wrap:wrap;padding:12px 6px;border-top:3px dashed rgba(90,46,60,.4);text-decoration:none}
  .lines a:hover{background:rgba(233,69,47,.16)}
  .lines b{font-weight:800}
  .lines span{color:var(--sepia);overflow-wrap:anywhere}
</style>
