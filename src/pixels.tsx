// Small, palette-based sprites keep the same hard pixel edges at different sizes.
function Pixel({
  map,
  colors,
  size,
}: {
  map: string;
  colors: Record<string, string>;
  size: number;
}) {
  const lines = map
    .trim()
    .split("\n")
    .map((r) => r.trim());
  const paths: Record<string, string> = {};
  lines.forEach((r, y) =>
    Array.from(r).forEach((c, x) => {
      if (colors[c]) paths[c] = (paths[c] || "") + "M" + x + " " + y + "h1v1h-1z";
    }),
  );
  const width = Math.max(...lines.map((r) => r.length));
  return (
    <svg
      width={size}
      height={Math.round((size * lines.length) / width)}
      viewBox={`0 0 ${width} ${lines.length}`}
      shapeRendering="crispEdges"
      aria-hidden="true"
    >
      {Object.entries(paths).map(([key, d]) => (
        <path key={key} d={d} fill={colors[key]} />
      ))}
    </svg>
  );
}
export function Star({ size = 26 }) {
  return (
    <Pixel
      size={size}
      colors={{ d: "#e89011", o: "#ffb91e", y: "#ffda40", w: "#fffab1" }}
      map={`
...........o..
....o.....oyo.
...oyo.....o..
...oyo........
..oyyyo.......
.oywwyyo......
oywwyyyyo.....
.oyyyoyd...o..
..oyyod...oyo.
...yod...oyyyo
...od.....oyo.
...d.......d..
`}
    />
  );
}
export function Flame({ size = 42 }) {
  return (
    <Pixel
      size={size}
      colors={{
        d: "#ce4433",
        r: "#ff5429",
        o: "#ff8523",
        g: "#ffb52e",
        y: "#ffe859",
        w: "#fff7b3",
      }}
      map={`
........dd.......
........drd......
.......drord.....
.......droord....
......droooord...
..d..drooooood...
..drdrooooooord..
.drooooggoogord..
.drooooggggoordd.
drooooggyggoooord
droooggyyygoooord
drooggywwygggoord
droggywwwyygggord
.drogywwwwwygord.
.drogywwwwyygord.
..drogwwwwygord..
...drrogggoord...
.....ddrrrdd.....
.......ddd.......
`}
    />
  );
}
export function Chest({ size = 45 }) {
  return (
    <Pixel
      size={size}
      colors={{
        k: "#51283e",
        b: "#9d4938",
        d: "#ca6533",
        o: "#f89428",
        y: "#ffd441",
        w: "#fff398",
        p: "#ffbc1f",
      }}
      map={`
....p..................
...pwp..............p..
....p..............pwp.
....kkkkkkkkkkkkkk..p..
...kwyyyyolllyyyyok....
..kwyobddddddddoyyok...
..kyyyoyyyyyyyyyoyyk...
..kykyoooddddooyokyk...
..kykyoooddddooyokyk...
..kkkkkkkkyyykkkkkkk...
..koyyyyyykwkyyyyyok...
..kykdddddkokddddkyk...
..kykdbbbbkkkdbbbkyk...
..kyykbbbbbbbbbbkyyk...
..koyoyyyyyyyyyyyook...
...kkkkkkkkkkkkkkkk....
`.replace("lll", "ooo")}
    />
  );
}
export function Avatar({ id = 0, size = 40 }: { id?: number; size?: number }) {
  const hair =
    ["#322741", "#442041", "#992f40", "#232542", "#271d51", "#943f18", "#382942"][id] || "#322741";
  const cloth = ["#8061ef", "#ed8731", "#138676", "#5470e6", "#b4459f", "#93ae37", "#f7ab0e"][id];
  const tall = [1, 3, 4].includes(id);
  return (
    <span
      className="avatar"
      style={{
        width: size,
        height: size,
        background: ["#ddd3ff", "#ffe6c2", "#ccf1e9", "#c6dafe", "#f0cdfe", "#e7f5c1", "#ffed9f"][
          id
        ],
      }}
    >
      <Pixel
        size={size * 0.94}
        colors={{
          d: hair,
          b: id === 2 ? "#dd604e" : "#574057",
          s: id === 3 ? "#ae674a" : "#ef9866",
          f: id === 3 ? "#d78b61" : "#ffcb92",
          k: "#271e38",
          p: "#e57b63",
          v: cloth,
          w: "#fff5dc",
          y: "#ffc828",
        }}
        map={
          (id === 6
            ? `....y..yy..y....
....yyyyyyyy....
....ywywwywy....`
            : `................
......dddd......
....dddbbddd....`) +
          `
...dbbbdddddd...
..dbdddddddbdd..
..dddddddddddd..
..dddfddffddfd..
..ddfffsfffdfd..
.sddfffffffffds.
.sfdffkfffkfffs.
..ssffkfffkffs..
..` +
          (tall ? "dd" : "..") +
          `fppffffppf` +
          (tall ? "dd" : "..") +
          `.
` +
          (tall ? "..dd" : "....") +
          `sffkkffs` +
          (tall ? "dd.." : "....") +
          `
` +
          (tall ? "..ddd" : ".....") +
          `ssssss` +
          (tall ? "ddd.." : ".....") +
          `
...kkvffffvkk...
..kvvvvwwvvvvk..
.kvvwvvvvvvwvvk.
.kvvwvvvvvvwvvk.
`
        }
      />
    </span>
  );
}
export function Plant() {
  return (
    <svg viewBox="0 0 52 49" width="100%" shapeRendering="crispEdges" aria-hidden="true">
      <path fill="#d7d1ef" d="M3 46h45v1H3zM10 47h29v1H10z" />
      <path
        fill="#33455a"
        d="M23 30V18h-4v-5h-2V5h2V2h4v2h3v4h2v8h-2v6h2v-7h3v-3h3v-2h6v2h2v6h-2v3h-3v2h-6v2h-3v6zM9 14h6v2h4v2h2v4h2v6h-7v-2h-4v-3h-2v-3H8v-5h1z"
      />
      <path
        fill="#47a278"
        d="M21 4h2v2h2v3h1v6h-2v3h-2v-4h-2V9h-1V5h2zM30 22v-6h3v-2h2v-2h5v5h-2v3h-3v1h-3v1zM10 16h5v2h3v2h2v3h1v3h-4v-2h-4v-3h-2v-2h-1z"
      />
      <path
        fill="#99da6d"
        d="M19 5h3v4h1v4h-2v-3h-2zM31 17h3v-2h2v-2h4v2h-3v2h-2v1h-2v2h-2zM10 16h5v2h2v2h-4v-2h-3z"
      />
      <path fill="#49365a" d="M13 28h23v6h-2v7h-2v4h-2v1H18v-2h-2v-4h-1v-6h-2z" />
      <path fill="#9983e8" d="M15 30h19v3H15zM17 35h15v5h-2v4H19v-3h-2z" />
      <path fill="#d1b5ff" d="M15 30h15v2H15zM17 35h12v5h-2v4h-8v-3h-2z" />
      <path fill="#fff4f0" d="M16 30h5v1h-5zM18 36h2v4h-2zM24 36h2v2h-2z" />
      <path fill="#f6b929" d="M46 21h1v2h2v1h-2v2h-1v-2h-2v-1h2zM6 32h1v2h2v1H7v2H6v-2H4v-1h2z" />
    </svg>
  );
}
export function Cat() {
  return (
    <svg viewBox="0 0 70 49" width="100%" shapeRendering="crispEdges" aria-hidden="true">
      <path fill="#d7d1ef" d="M2 46h64v1H2zM13 47h46v1H13z" />
      <path fill="#42304e" d="M12 39h46v7H12zM10 32h46v7H10z" />
      <path fill="#8a64e5" d="M14 40h43v5H14z" />
      <path fill="#c9affc" d="M19 40h37v4H19z" />
      <path fill="#fff3d9" d="M23 41h33v2H23zM12 34h39v3H12z" />
      <path fill="#d77951" d="M11 33h43v5H11v-1h38v-3H11z" />
      <path fill="#ffac53" d="M52 33h2v4h-2zM16 34h3v5h-3z" />
      <path
        fill="#633b48"
        d="M11 29h2v-9h2v-5h2v-2h2v2h2v2h6v-2h2v-2h2v3h2v3h3v-2h4v-2h9v1h4v2h3v3h2v4h2v5h3v2h-2v2h-6v-2H31v1H14v-2h-3z"
      />
      <path
        fill="#df7740"
        d="M14 28v-6h2v-6h2v1h2v2h8v-2h2v-1h1v6h4v-1h2v-2h4v-2h8v1h4v2h2v3h2v5h2v3h2v1h-5v-2H31v1H15v-1h-2v-2z"
      />
      <path
        fill="#ffae51"
        d="M14 29v-6h2v-6h2v1h2v1h8v-1h2v3h2v3h2v-2h3v-2h3v-2h8v1h4v2h2v2h1v4h-2v2H34v1H15v-1z"
      />
      <path
        fill="#fff0cc"
        d="M14 28h2v-2h4v1h2v-2h4v2h2v-1h4v2h2v2h-4v1H16v-1h-2zM36 28h6v1h4v1H35zM56 29h3v2h2v1h-4z"
      />
      <path
        fill="#c76033"
        d="M19 19h2v3h-2zM23 19h2v4h-2zM27 19h2v2h-2zM42 17h2v5h-2zM47 17h2v4h-2zM52 20h2v3h-2zM53 27h3v2h-3z"
      />
      <path
        fill="#563346"
        d="M17 24h1v1h3v-1h1v2h-5zM26 24h1v1h3v-1h1v2h-5zM23 26h2v1h-2zM22 27h1v1h-1zM25 27h1v1h-1zM33 24h1v5h-1zM34 30h8v-1h-3v-2h5v-1h7v2h-5v2h7v1H34z"
      />
      <path
        fill="#9d86d6"
        d="M7 10h6v1h-1v1h-1v1h-1v1h3v1H7v-1h1v-1h1v-1h1v-1H7zM12 2h7v2h-2v1h-1v1h-1v1h4v1h-7V6h2V5h1V4h1V3h-4z"
      />
      <path fill="#ffbc31" d="M59 10h2v2h2v2h-2v2h-2v-2h-2v-2h2zM4 25h1v2h2v1H5v2H4v-2H2v-1h2z" />
    </svg>
  );
}
