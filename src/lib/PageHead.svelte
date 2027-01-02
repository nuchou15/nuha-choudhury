<script>
  let { title, sub, wide = false, compact = false } = $props();
</script>

<!-- The painted scene shows through here; each page looks at a different part of it -->
<header class={['head', compact && 'compact']}>
  <div class={['wrap', wide && 'wide']}>
    <h1 class="title">{title}</h1>
    {#if sub}<p class="sub"><span>{sub}</span></p>{/if}
  </div>
</header>

<style>
  .head{min-height:clamp(300px,calc(52vh / var(--z)),520px);display:flex;align-items:flex-end;padding:40px 0 30px}
  .wrap{width:100%}
  h1{font-size:clamp(54px,10vw,118px);line-height:.95}
  .sub{margin-top:26px;font-size:21px;line-height:1.75;max-width:32em}
  .sub span{background:var(--ink);padding:5px 14px;border-radius:6px;-webkit-box-decoration-break:clone;box-decoration-break:clone}
  /* computers: content starts right under the menu. Phones keep the open sky, which is where the lever sits */
  @media(min-width:900px){
    .head{min-height:0;padding:30px 0 12px}
    h1{font-size:84px}
    .sub{margin-top:20px;max-width:none}
    .compact{padding:0 0 22px}
    .compact h1{font-size:118px}
  }
</style>
