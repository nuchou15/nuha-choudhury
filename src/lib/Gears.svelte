<script>
  import { gearPath } from './gear.js';
  // Two meshing gears, very faint, turning slowly while the power is on
  const big = gearPath(150, 24, 16), small = gearPath(75, 12, 12);
</script>

<svg class="gears" viewBox="0 0 800 500" preserveAspectRatio="xMaxYMax slice" aria-hidden="true">
  <g transform="translate(640 380)"><g class="spin" style="--t:90s"><path d={big} /><circle r="60" /><circle r="12" /></g></g>
  <g transform="translate(823 252)"><g class="spin rev" style="--t:45s"><path d={small} /><circle r="30" /><circle r="8" /></g></g>
</svg>

<style>
  .gears{position:fixed;inset:0;width:100%;height:100%;z-index:0;pointer-events:none;opacity:.07}
  path,circle{fill:none;stroke:#e9e6df;stroke-width:3}
  .spin{transform-box:fill-box;transform-origin:center;animation:spin var(--t) linear infinite;animation-play-state:paused}
  .rev{animation-direction:reverse}
  :global(body.on) .spin{animation-play-state:running}
  @keyframes spin{to{transform:rotate(360deg)}}
</style>
