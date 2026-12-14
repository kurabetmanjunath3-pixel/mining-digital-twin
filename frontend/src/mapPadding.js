// Space around a place when the map zooms to it, so that panels lying over
// the map do not hide it.

const EDGE = 48;

// At least this share of the map stays free for the place itself
const MIN_FREE = 0.4;


// mapRect and overlayRects: { left, top, right, bottom } in screen pixels
export function getMapPadding(mapRect, overlayRects = []) {
  const width = mapRect.right - mapRect.left;
  const height = mapRect.bottom - mapRect.top;

  const covered = { top: 0, right: 0, bottom: 0, left: 0 };

  for (const rect of overlayRects) {
    const left = Math.max(rect.left, mapRect.left);
    const right = Math.min(rect.right, mapRect.right);
    const top = Math.max(rect.top, mapRect.top);
    const bottom = Math.min(rect.bottom, mapRect.bottom);

    if (right <= left || bottom <= top) {
      continue;
    }

    // Keep clear of the side that costs the map the least space
    const cost = {
      left: (right - mapRect.left) / width,
      right: (mapRect.right - left) / width,
      top: (bottom - mapRect.top) / height,
      bottom: (mapRect.bottom - top) / height
    };

    const side = Object.keys(cost).reduce(
      (best, name) => (cost[name] < cost[best] ? name : best)
    );

    covered[side] = Math.max(
      covered[side],
      cost[side] *
        (side === "left" || side === "right" ? width : height)
    );
  }

  const fit = (first, second, size) => {
    const edge = Math.min(EDGE, size * 0.1);
    const a = covered[first] + edge;
    const b = covered[second] + edge;
    const scale = Math.min(1, (size * (1 - MIN_FREE)) / (a + b));

    return {
      [first]: Math.round(a * scale),
      [second]: Math.round(b * scale)
    };
  };

  return {
    ...fit("top", "bottom", height),
    ...fit("left", "right", width)
  };
}


// Where the details of a feature open when it is clicked. Kept free even
// while closed, because that click usually comes next. Matches
// .feature-inspector in App.css.
function inspectorRect(mapRect) {
  const width = mapRect.right - mapRect.left;
  const height = mapRect.bottom - mapRect.top;

  return width < 600
    ? { ...mapRect, top: mapRect.bottom - height * 0.55 }
    : { ...mapRect, left: mapRect.right - 318 };
}


// Padding for the panels that are on the screen now
export function measureMapPadding(mapElement) {
  const { left, top, right, bottom } =
    mapElement.getBoundingClientRect();

  const mapRect = { left, top, right, bottom };

  const overlays = document.querySelectorAll(
    ".left-panel, .right-panel, .hotspot-map-legend"
  );

  return getMapPadding(mapRect, [
    inspectorRect(mapRect),
    ...[...overlays].map((element) => element.getBoundingClientRect())
  ]);
}
