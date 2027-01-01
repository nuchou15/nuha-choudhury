<script>
  import { site } from '../lib/content.js';
  import PageHead from '../lib/PageHead.svelte';
  import Gallery from '../lib/Gallery.svelte';
</script>

<PageHead title="Projects" sub="Selected work from the bench." />

<main class="wrap pad">
  {#each site.projects as p, i}
    <article class="project" class:flip={i % 2}>
      <Gallery items={p.media} title={p.title} />
      <div class="text">
        <div class="num mono">PROJECT {String(i + 1).padStart(2, '0')}</div>
        <h2>{p.title}</h2>
        <div class="tags mono">{p.tags}</div>
        <p>{p.desc}</p>
        {#if p.link}<a class="btn ghost" href={p.link}>Read the write-up</a>{/if}
      </div>
    </article>
  {/each}
</main>

<style>
  .project{display:grid;grid-template-columns:1fr 1fr;gap:40px;align-items:center;padding:40px 0;border-top:1px solid var(--line)}
  .project:first-child{border-top:0;padding-top:0}
  .project > :global(.gallery){min-width:0}
  .flip > :global(.gallery){order:2}
  .num{font-size:12px;color:var(--amber);letter-spacing:.14em}
  h2{font:800 30px/1.15 var(--sans);margin:6px 0 4px;letter-spacing:-.01em}
  .tags{font-size:13px;color:var(--muted);margin-bottom:12px}
  p{color:#c9c6bf}
  .btn{margin-top:20px}
  @media(max-width:760px){.project{grid-template-columns:1fr}.flip > :global(.gallery){order:0}}
</style>
