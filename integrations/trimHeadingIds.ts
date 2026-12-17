interface Node {
  type: string;
  tagName?: string;
  properties?: Record<string, unknown>;
  children?: Node[];
}

/**
 * Removes the trailing hyphen from heading ids ending in a special character ("¡Hola! 🥳" -> "hola").
 * Astro stopped doing it in v6, this keeps the links to existing headings working.
 * It has to run after `rehypeHeadingIds`.
 */
export const trimHeadingIds = () => {
  const visit = (node: Node) => {
    const id = node.properties?.id;
    if (/^h[1-6]$/.test(node.tagName ?? "") && typeof id === "string") {
      node.properties = { ...node.properties, id: id.replace(/-$/, "") };
    }
    node.children?.forEach(visit);
  };

  return visit;
};
