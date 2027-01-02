<script>
  let { title, sub, wide = false } = $props();
</script>

<!-- The painted scene shows through here; each page looks at a different part of it -->
<header class="head">
  <div class={['wrap', wide && 'wide']}>
    <h1 class="title">{title}</h1>
    {#if sub}<p class="sub"><span>{sub}</span></p>{/if}
  </div>
</header>

<style>
  .head{min-height:clamp(300px,52vh,520px);display:flex;align-items:flex-end;padding:40px 0 30px}
  .wrap{width:100%}
  h1{font-size:clamp(54px,10vw,118px);line-height:.95}
  .sub{margin-top:26px;font-size:21px;line-height:1.75;max-width:32em}
  .sub span{background:var(--ink);padding:5px 14px;border-radius:6px;-webkit-box-decoration-break:clone;box-decoration-break:clone}
</style>
