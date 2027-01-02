<script>
  import { site } from '../lib/content.js';
  import PageHead from '../lib/PageHead.svelte';
  import Gallery from '../lib/Gallery.svelte';
</script>

<PageHead title="Projects" sub="Selected work from the bench." />

<main class="wrap pad">
  {#each site.projects as p, i}
    <article class={['project', i % 2 && 'flip']}>
      <div class="poster">
        <i class="nail"></i>
        <div class="num">Project {String(i + 1).padStart(2, '0')}</div>
        <Gallery items={p.media} title={p.title} />
        <h2>{p.title}</h2>
      </div>
      <div class="panel text">
        <div class="tags">{p.tags}</div>
        <p>{p.desc}</p>
        {#if p.link}<a class="btn" href={p.link}>Read the write-up</a>{/if}
      </div>
    </article>
  {/each}
</main>

<style>
  .project{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);align-items:center;margin-bottom:76px}
  .poster{position:relative;isolation:isolate;z-index:1;padding:26px 30px 28px;transform:rotate(-1.6deg);color:var(--sepia)}
  .text{margin-left:-14px;padding:34px 36px 36px 48px}
  .flip .poster{order:2;transform:rotate(1.4deg)}
  .flip .text{margin:0 -14px 0 0;padding:34px 48px 36px 36px}
  .num{text-align:center;font:800 clamp(40px,4.6vw,60px)/.9 var(--display);margin-bottom:16px}
  .nail{position:absolute;top:9px;left:50%;width:18px;height:18px;margin-left:-9px;border-radius:50%;border:3px solid var(--ink);background:radial-gradient(circle at 35% 30%,#fff 0 18%,var(--amber) 20%)}
  h2{font:800 clamp(28px,3vw,38px)/1 var(--display);text-align:center;text-wrap:balance;margin-top:20px}
  .tags{font-weight:800;font-size:17px;line-height:1.4;color:var(--amber);margin-bottom:12px}
  .btn{margin-top:20px}
  @media(max-width:860px){.project{grid-template-columns:minmax(0,1fr)}.flip .poster{order:0}.poster{padding:24px 20px}.text,.flip .text{margin:-14px 0 0;padding:38px 24px 28px}}
</style>
