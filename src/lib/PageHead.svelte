<script>
  let { title, sub, children } = $props();
</script>

<!-- Add public/images/hero.jpg to show a photo behind every header -->
<header class="head" style="--img:url('images/hero.jpg')">
  <div class="wrap">
    {#if title}<h1 class="glow">{title}</h1>{/if}
    {@render children?.()}
    {#if sub}<p class="sub">{sub}</p>{/if}
  </div>
</header>

<style>
  .head{position:relative;padding:clamp(44px,10vh,100px) 0 clamp(40px,8vh,76px);border-bottom:2px solid var(--brass);
    background:linear-gradient(rgba(14,16,18,.72),rgba(14,16,18,.92)),var(--img) center/cover,linear-gradient(#202428,#121416)}
  h1{font:800 clamp(40px,8vw,84px)/1.05 var(--sans);letter-spacing:-.025em}
  .sub{margin-top:14px;color:var(--muted);font-size:20px;max-width:36em}
</style>
