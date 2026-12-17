/** Makes the sitemap readable in the browser, search engines ignore it. */
export const addSitemapStylesheet = (xml: string) =>
  xml.replace("?>", '?><?xml-stylesheet type="text/css" href="/sitemap.css"?>');
