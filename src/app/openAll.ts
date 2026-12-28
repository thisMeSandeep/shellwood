/** While testing with "npm run dev", every place and stage is open. The built game keeps its locks. Add ?locks=1 to see the locks. */
export const openAll = import.meta.env.DEV && !new URLSearchParams(location.search).has("locks", "1");
