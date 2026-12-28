// The part of node:zlib that the shell library uses. Browsers do not have it, so fflate does the work.
import { gunzipSync as unpack, gzipSync as pack } from "fflate";

export const gunzipSync = (data: Uint8Array): Uint8Array => unpack(data);
export const gzipSync = (data: Uint8Array, { level = 6 }: { level?: number } = {}): Uint8Array => pack(data, { level: Math.max(0, Math.min(9, level)) as 6 });
export const constants = {};
export default { gunzipSync, gzipSync, constants };
