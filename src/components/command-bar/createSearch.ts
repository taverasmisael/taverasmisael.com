import { createSignal, onCleanup } from "solid-js";

type SearchStatus = "idle" | "loading" | "error" | "success";

/**
 * Small fetch wrapper that keeps the state of the latest request.
 * Every search aborts the previous one, so an old response can't replace a newer one.
 */
export const createSearch = <Response, Item>(mapResponse: (response: Response) => Item[]) => {
  const [status, setStatus] = createSignal<SearchStatus>("idle");
  const [items, setItems] = createSignal<Item[]>([]);
  let controller: AbortController | undefined;

  const abort = () => controller?.abort();

  const search = async (url: string | undefined) => {
    abort();

    if (!url) {
      setItems([]);
      setStatus("idle");
      return;
    }

    const { signal } = (controller = new AbortController());
    setStatus("loading");

    try {
      const response = await fetch(url, { signal });
      if (!response.ok) throw new Error(`Search failed with status ${response.status}`);
      const results = mapResponse((await response.json()) as Response);
      if (signal.aborted) return;
      setItems(() => results);
      setStatus("success");
    } catch {
      if (signal.aborted) return;
      setItems([]);
      setStatus("error");
    }
  };

  onCleanup(abort);

  return { status, items, search, abort };
};
