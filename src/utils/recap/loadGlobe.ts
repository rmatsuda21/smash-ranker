import type { GeoPermissibleObjects } from "d3-geo";
import type { GeometryCollection, Topology } from "topojson-specification";

// What the globe draws with: the projection library and the world's shapes.
export type RecapGlobeGeo = {
  d3: typeof import("d3-geo");
  land: GeoPermissibleObjects;
  borders: GeoPermissibleObjects;
  // Built once: the globe draws it every frame.
  graticule: GeoPermissibleObjects;
};

// The coastline and borders in finer detail, for a globe zoomed in on a city.
export type RecapGlobeDetail = Pick<RecapGlobeGeo, "land" | "borders">;

const shapesOf = (
  topojson: typeof import("topojson-client"),
  world: Topology,
): RecapGlobeDetail => ({
  land: topojson.feature(world, world.objects.land),
  borders: topojson.mesh(
    world,
    world.objects.countries as GeometryCollection,
    (a, b) => a !== b,
  ),
});

let pending: Promise<RecapGlobeGeo> | null = null;
let pendingDetail: Promise<RecapGlobeDetail> | null = null;

// The map libraries and the world's outline are three chunks of their own
// (about 150 KB), fetched the first time this is called and never before: the
// rest of the app must not pay for them. The recap calls it as it opens, so
// they are in by the time the story reaches the globe.
export const loadRecapGlobe = (): Promise<RecapGlobeGeo> => {
  pending ??= Promise.all([
    import("d3-geo"),
    import("topojson-client"),
    import("world-atlas/countries-110m.json"),
  ])
    .then(([d3, topojson, atlas]) => {
      return {
        d3,
        graticule: d3.geoGraticule10(),
        ...shapesOf(topojson, atlas.default as unknown as Topology),
      };
    })
    .catch((err: unknown) => {
      // Let the next caller try again.
      pending = null;
      throw err;
    });
  return pending;
};

// The same world at five times the detail (about 240 KB more), fetched only
// when someone exploring the globe zooms in far enough for the coarse
// outline to show its corners.
export const loadRecapGlobeDetail = (): Promise<RecapGlobeDetail> => {
  pendingDetail ??= Promise.all([
    import("topojson-client"),
    import("world-atlas/countries-50m.json"),
  ])
    .then(([topojson, atlas]) =>
      shapesOf(topojson, atlas.default as unknown as Topology),
    )
    .catch((err: unknown) => {
      pendingDetail = null;
      throw err;
    });
  return pendingDetail;
};
