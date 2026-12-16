import { installScenery, renderLand, neighbours } from "./landscape.mjs";

let world, idle;
self.onmessage = ({data: { art, terrain, size, seen, view }}) => {
  clearTimeout(idle);
  if (art) installScenery(art);
  if (terrain) world = { size, terrain };
  world.seen = seen;
  const image = renderLand(world, view).transferToImageBitmap();
  self.postMessage(image, [image]);

  const ring = neighbours(world, view);
  function warm() {
    if (!ring.next().done) idle = setTimeout(warm, 8);
  }
  idle = setTimeout(warm, 60);
};
