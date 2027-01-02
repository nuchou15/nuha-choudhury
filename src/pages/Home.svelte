<script>
  import { site } from '../lib/content.js';
</script>

<main class="hero">
  <div class="wrap">
    <h1 class="title">{#each site.name.split(' ') as w}<span>{w}{' '}</span>{/each}</h1>
    <p class="tag">{site.tagline}</p>
    <div class="panel blurb"><p>{site.blurb}</p></div>
    <div class="go">
      <a class="btn cta" href="#projects">View my projects <span aria-hidden="true">→</span></a>
      <a class="btn ghost cta res" href={site.resume} target="_blank" rel="noopener">Resume</a>
    </div>
  </div>
</main>

<style>
  .hero{flex:1;display:flex;align-items:center;padding:28px 0}
  .wrap{width:100%;max-width:min(1900px,88vw);display:flex;flex-direction:column;align-items:flex-start}
  h1{font-size:clamp(64px,min(10.5vw,17.5vh),168px);line-height:.86}
  h1 span{display:block;width:max-content}
  .tag{margin:clamp(26px,3.4vh,44px) 0 20px;font-weight:800;font-size:clamp(20px,2vw,27px);line-height:1.3;text-shadow:0 0 3px var(--ink),2px 2px 0 var(--ink),-1px -1px 0 var(--ink),1px -1px 0 var(--ink),-1px 1px 0 var(--ink),0 3px 8px var(--ink)}
  .blurb{max-width:min(31em,46vw);padding:22px 30px;font-size:clamp(20px,1.75vw,27px);line-height:1.45}
  .go{display:flex;flex-wrap:wrap;gap:16px 22px;margin-top:30px}
  .cta{min-height:76px;padding:18px 52px;font-size:clamp(26px,2.2vw,34px);border-width:4px;box-shadow:6px 7px 0 var(--ink)}
  .res{padding:18px 38px}
  .cta:hover{box-shadow:9px 11px 0 var(--ink)}
  .cta span{transition:transform .2s}
  .cta:hover span{transform:translateX(8px)}
  @media(max-width:900px){
    .hero{align-items:flex-start;padding:22px 0 230px}
    .wrap{max-width:none}
    .tag{margin:22px 0 16px}
    .blurb{max-width:36em;order:1;margin-top:24px;padding:18px 22px}
    .go{width:100%;margin-top:0;gap:14px}
    .cta{width:100%;min-height:68px;padding:14px 20px}.res{min-height:56px;padding:10px 20px;font-size:22px}
  }
</style>
