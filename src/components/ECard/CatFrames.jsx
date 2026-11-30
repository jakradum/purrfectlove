// Borders built from traced Gemini art in /public/ecard. The card is drawn in a 500 x 700 space.
// Each side repeats a line tile (stretched slightly so a whole number fits), the tile's line
// runs along the frame's centre line, and a corner cat covers the top-left join.

const W = 500;
const H = 700;

const TILES = {
  yarn: { src: '/ecard/tile-yarn.svg', w: 960, h: 149, anchor: 103.5, length: 150 },
  wire: { src: '/ecard/tile-wire.svg', w: 1233, h: 328, anchor: 110, length: 170 },
  stitch: { src: '/ecard/tile-stitch.svg', w: 891, h: 198, anchor: 99, length: 120 },
};

const CORNERS = {
  // joinX / joinY: where the cat's ink meets the top and left frame lines (measured from the art).
  yarn: { src: '/ecard/corner-yarn.svg', w: 126, h: 105, joinX: 98, joinY: 61 },
  lights: { src: '/ecard/corner-lights.svg', w: 104, h: 118, joinX: 86, joinY: 121 },
  sleep: { src: '/ecard/corner-sleep.svg', w: 130, h: 91, joinX: 112, joinY: 83 },
};

function Side({ tile, from, to }) {
  const len = Math.hypot(to[0] - from[0], to[1] - from[1]);
  const angle = (Math.atan2(to[1] - from[1], to[0] - from[0]) * 180) / Math.PI;
  const count = Math.max(1, Math.round(len / tile.length));
  const step = len / count;
  const scale = tile.length / tile.w;
  const height = tile.h * scale;
  return (
    <g transform={`translate(${from[0]} ${from[1]}) rotate(${angle})`}>
      {Array.from({ length: count }, (_, i) => (
        <image
          key={i}
          href={tile.src}
          x={i * step}
          y={-tile.anchor * scale}
          width={step + 0.5}
          height={height}
          preserveAspectRatio="none"
        />
      ))}
    </g>
  );
}

function Frame({ tile, corner, inset }) {
  const c = CORNERS[corner];
  const pad = 6;
  const tuck = 4; // lines start just underneath the cat's ink so the join is hidden
  const b = [W - inset, inset];
  const d = [W - inset, H - inset];
  const e = [inset, H - inset];
  return (
    <g>
      <Side tile={TILES[tile]} from={[c.joinX - tuck, inset]} to={b} />
      <Side tile={TILES[tile]} from={b} to={d} />
      <Side tile={TILES[tile]} from={d} to={e} />
      <Side tile={TILES[tile]} from={e} to={[inset, c.joinY - tuck]} />
      <image href={c.src} x={pad} y={pad} width={c.w} height={c.h} />
    </g>
  );
}

export const CAT_FRAMES = [
  { id: 'yarn', label: 'Wolle', render: () => <Frame tile="yarn" corner="yarn" inset={24} /> },
  { id: 'lights', label: 'Lichterkette', render: () => <Frame tile="wire" corner="lights" inset={24} /> },
  { id: 'stitch', label: 'Stich', render: () => <Frame tile="stitch" corner="sleep" inset={20} /> },
];

export const MAIN_ART = { src: '/ecard/main-bauble.svg', w: 1912, h: 1525 };
