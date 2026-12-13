import type { IDBPDatabase } from "idb";

import {
  DBAsset,
  DBCustomFont,
  DBSocialTemplate,
  DBTemplate,
  Store,
} from "@/types/Repository";

import { isQuotaError } from "@/utils/safeStorage";
import { withSvgBlobSize } from "@/utils/svgSize";

import { getDb, type StoreName } from "./indexDB";

interface RepositoryOptions {
  // An index of the store to list its records by. Without one they come in
  // key order.
  orderBy?: string;
}

// The five operations every store has, over one object store. The schema's
// types tie a store's name to its record; `T` is given here, per store, and
// the database is used untyped inside.
const createRepository = <T extends { id: string }>(
  name: StoreName,
  { orderBy }: RepositoryOptions = {},
): Store<T> => {
  const open = async () => (await getDb()) as unknown as IDBPDatabase;

  return {
    async get(id) {
      return (await open()).get(name, id);
    },
    async getAll() {
      const db = await open();
      return orderBy ? db.getAllFromIndex(name, orderBy) : db.getAll(name);
    },
    async put(item) {
      await (await open()).put(name, item);
      return item;
    },
    async delete(id) {
      await (await open()).delete(name, id);
    },
    async clear() {
      await (await open()).clear(name);
    },
  };
};

export const templateRepository = createRepository<DBTemplate>("templates");
// An image as it is stored when the browser will not store its Blob: the
// bytes and the type side by side. `public/idb-image-sw.js` reads both shapes.
type StoredAsset = DBAsset | (Omit<DBAsset, "data"> & StoredBytes);
type StoredBytes = { data: ArrayBuffer; type: string };

const reviveAsset = (stored: StoredAsset): DBAsset =>
  stored.data instanceof ArrayBuffer
    ? {
        id: stored.id,
        src: stored.src,
        fileName: stored.fileName,
        date: stored.date,
        data: new Blob([stored.data], {
          type: (stored as StoredBytes).type,
        }),
      }
    : (stored as DBAsset);

// WebKit can refuse a Blob in IndexedDB ("Error preparing Blob/File data to
// be stored in object store": seen on iOS in Safari, Chrome and in-app
// browsers), while it stores the same bytes as an ArrayBuffer. So a Blob that
// is refused is stored as its bytes, and turned back into a Blob when read:
// nothing outside this file sees the difference.
const createAssetRepository = (): Store<DBAsset> => {
  const stored = createRepository<StoredAsset>("assets", { orderBy: "date" });

  return {
    async get(id) {
      const asset = await stored.get(id);
      return asset && reviveAsset(asset);
    },
    async getAll() {
      return (await stored.getAll()).map(reviveAsset);
    },
    async put(original) {
      // An SVG with no size of its own is stored with its viewBox's, or
      // Firefox draws it stretched on a canvas.
      const data = await withSvgBlobSize(original.data);
      const item = data === original.data ? original : { ...original, data };
      try {
        await stored.put(item);
      } catch (error) {
        // Bytes take the same room: a full disk stays a full disk.
        if (isQuotaError(error)) throw error;
        await stored.put({
          ...item,
          data: await item.data.arrayBuffer(),
          type: item.data.type,
        });
      }
      return item;
    },
    delete: stored.delete,
    clear: stored.clear,
  };
};

export const assetRepository = createAssetRepository();
export const customFontRepository = createRepository<DBCustomFont>(
  "customFonts",
  { orderBy: "date" },
);
export const socialTemplateRepository =
  createRepository<DBSocialTemplate>("socialTemplates");
