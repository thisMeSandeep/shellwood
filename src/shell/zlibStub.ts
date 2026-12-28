function unavailable(): never {
  throw new Error("Compression is unavailable in the browser");
}
export const gunzipSync = unavailable;
export const gzipSync = unavailable;
export const constants = {};
export default { gunzipSync, gzipSync, constants };
