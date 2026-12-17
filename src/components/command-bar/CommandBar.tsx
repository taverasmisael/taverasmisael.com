import * as Dialog from "@kobalte/core/dialog";
import { debounce } from "@solid-primitives/scheduled";
import { Show, createSignal, createEffect, createMemo } from "solid-js";
import { commandBarState, hideCommandBar, showCommandBar } from "@/stores/command-bar.store";
import { getEntryURL } from "@/utils/content/client";
import type { Language } from "@/utils/i18n";
import type { SearchResult } from "@/utils/omnisearch/search";
import SearchResults from "./SearchResults";
import type { CommandBarItem, CommandBarLinkItem } from "./command-bar-item.type";
import { createComboboxStore } from "@/stores/combobox";
import { createSearch } from "./createSearch";

type CommandBarProps = {
  lang: Language;
  localeStrings: {
    close: string;
    search: string;
    searchPlaceholder: string;
    error: string;
    cancel: string;
    loading: string;
    empty: string;
  };
};

export default function CommandBar(props: CommandBarProps) {
  let inputRef: HTMLInputElement | undefined;
  const [command, setCommand] = createSignal<string>();

  const requestURL = createMemo(() => {
    const query = command()?.trim();
    return query ? `/api/omnisearch?${new URLSearchParams({ query, lang: props.lang }).toString()}` : undefined;
  });

  const { status, items, search, abort } = createSearch<SearchResponse, CommandBarItem>(mapSearchResponse);

  createEffect(requestURL, url => void search(url));

  const comboboxStore = createComboboxStore<CommandBarItem>([]);

  createEffect(items, results => comboboxStore.setItems(results));

  const setCommandDebounced = debounce((v?: string) => setCommand(v), 500);

  const onCommandChange = (e: Event) => {
    const target = e.target as HTMLInputElement;
    setCommandDebounced(target.value.length >= 3 ? target.value : undefined);
  };

  const handleOpenChange = (v: boolean) => {
    if (v) {
      showCommandBar();
    } else {
      abort();
      hideCommandBar();
      setCommandDebounced();
    }
  };

  const handleKeyDown = (e: KeyboardEvent) => {
    switch (e.key) {
      case "Down":
      case "ArrowDown":
        e.preventDefault();
        comboboxStore.selectNext();
        break;
      case "Up":
      case "ArrowUp":
        e.preventDefault();
        comboboxStore.selectPrevious();
        break;
      case "Enter":
        e.preventDefault();
        handleSelection(comboboxStore.getSelectedItem());
        break;
    }
  };

  const handleSelection = (item: CommandBarItem | undefined) => {
    if (!item) return;
    if (item.type === "link") {
      const href = new URL(item.href, window.location.origin);

      window.location.href = href.toString();
      if (href.pathname === window.location.pathname) {
        hideCommandBar();
        setCommand(undefined);
      }
    }
  };

  const onOpenAutoFocus = (e: Event) => {
    e.preventDefault();
    inputRef?.focus();
  };

  return (
    <Dialog.Root open={commandBarState.isVisible} onOpenChange={handleOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay data-command-bar-overlay class="fixed inset-0 z-50 bg-gray-950/70 backdrop-blur-xs" />
        <div class="fixed inset-0 z-50">
          <Dialog.Content onKeyDown={handleKeyDown} onOpenAutoFocus={onOpenAutoFocus} class="contents">
            <div class="sr-only">
              <Dialog.Title>{props.localeStrings.search}</Dialog.Title>
              <Dialog.Description>{props.localeStrings.searchPlaceholder}</Dialog.Description>
            </div>
            <div class="p-4 md:translate-y-32">
              <div class="container mx-auto h-fit w-full max-w-4xl rounded-sm border-slate-100 bg-blue-50 p-2 shadow-xl md:p-4 dark:border-gray-900 dark:bg-gray-950">
                <div class="relative flex w-full overflow-hidden rounded-sm bg-white ring-blue-100 focus-within:ring-2 dark:bg-gray-900 dark:ring-gray-800">
                  <div class="flex items-center justify-center pr-0 pl-2 text-slate-600 md:pl-4 dark:text-blue-50">
                    <svg
                      class="w-6"
                      fill="none"
                      viewBox="0 0 24 24"
                      stroke-width="1.5"
                      stroke="currentColor"
                      aria-hidden="true"
                    >
                      <path
                        stroke-linecap="round"
                        stroke-linejoin="round"
                        d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
                      ></path>
                    </svg>
                  </div>
                  <input
                    autofocus
                    ref={r => (inputRef = r)}
                    aria-label={props.localeStrings.search}
                    placeholder={props.localeStrings.searchPlaceholder}
                    aria-activedescendant={comboboxStore.getSelectedItem()?.id}
                    enterkeyhint="go"
                    spellcheck="false"
                    id="command-bar-input"
                    name="command-bar-input"
                    class="flex-1 appearance-none bg-white p-2 text-slate-900 placeholder:text-slate-400 focus:outline-hidden md:p-4 dark:bg-transparent dark:text-blue-50 dark:placeholder:text-gray-300"
                    role="combobox"
                    aria-controls="search-results"
                    aria-autocomplete="list"
                    autocomplete="off"
                    autocapitalize="none"
                    autocorrect="off"
                    type="text"
                    onInput={onCommandChange}
                  />
                  <Dialog.CloseButton class="inline-block bg-blue-100 p-2 px-3 font-light md:hidden dark:bg-gray-800">
                    {props.localeStrings.cancel}
                  </Dialog.CloseButton>
                </div>
                <Show when={command()}>
                  <SearchResults
                    selected={comboboxStore.getSelectedItem}
                    isLoading={status() === "loading"}
                    isError={status() === "error"}
                    errorMessage={props.localeStrings.error}
                    loadingMessage={props.localeStrings.loading}
                    emptyMessage={props.localeStrings.empty}
                    items={items()}
                  />
                </Show>
              </div>
            </div>
            <Dialog.CloseButton
              class="fixed top-6 right-8 hidden rounded-full bg-slate-950/30 p-2 text-slate-50 md:block"
              aria-label={props.localeStrings.close}
            >
              <svg
                class="w-6"
                fill="none"
                viewBox="0 0 24 24"
                stroke-width="1.5"
                stroke="currentColor"
                aria-hidden="true"
              >
                <path stroke-linecap="round" stroke-linejoin="round" d="M6 18L18 6M6 6l12 12"></path>
              </svg>
            </Dialog.CloseButton>
          </Dialog.Content>
        </div>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

interface SearchResponse {
  items: SearchResult[];
}

function mapSearchResponse(results: SearchResponse): CommandBarLinkItem[] {
  return results.items.map(item => {
    const link = getEntryURL("blog", item.id);
    const result: CommandBarLinkItem = {
      type: "link",
      id: item.id.replaceAll("/", "-"),
      title: item.title,
      href: item.snippet ? `${link}#:~:text=${matchToTextFragment(item.snippet)}` : link,
      description: item.snippet,
    };
    return result;
  });
}

const cleanWord = (word: string) =>
  word
    .replace(/<\/?mark>/g, "")
    .replaceAll("&lt;", "<")
    .replaceAll("&gt;", ">")
    .replaceAll("&quot;", '"')
    .replaceAll("&amp;", "&");

// Remove ellipsis, highlight tags and escaped HTML
function matchToTextFragment(value: string) {
  const cleanMatch = value.replace(/…/g, "").trim();
  const words = cleanMatch.split(" ").filter(Boolean);

  const matchIdx = words.findIndex(w => w.includes("<mark>"));
  const toFragment = (word: string) => encodeURIComponent(cleanWord(word)).replaceAll("-", "%2D");
  const prefix = matchIdx > 0 ? `${toFragment(words[matchIdx - 1])}-,` : "";
  const suffix = matchIdx < words.length - 1 ? `,-${toFragment(words[matchIdx + 1])}` : "";

  return `${prefix}${toFragment(words[matchIdx])}${suffix}`;
}
