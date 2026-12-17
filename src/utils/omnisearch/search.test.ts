import assert from "node:assert/strict";
import { test } from "node:test";
import { createIndex, isOneEditAway, searchIndex, type SearchDocument } from "./search.ts";

const doc = (id: string, data: Partial<SearchDocument> = {}): SearchDocument => ({
  id,
  title: "",
  description: "",
  tags: [],
  body: "",
  date: new Date("2020-01-01"),
  ...data,
});

const search = (documents: SearchDocument[], query: string) => searchIndex(createIndex(documents), query);
const ids = (documents: SearchDocument[], query: string) => search(documents, query).map(r => r.id);

void test("ignores case and accents, both composed and decomposed", () => {
  const documents = [doc("a", { body: "La Programación funcional" })];
  assert.deepEqual(ids(documents, "PROGRAMACION"), ["a"]);
  assert.deepEqual(ids(documents, "programación".normalize("NFD")), ["a"]);
});

void test("matches the beginning of words, but not the middle", () => {
  const documents = [doc("a", { body: "programación" })];
  assert.deepEqual(ids(documents, "progra"), ["a"]);
  assert.deepEqual(ids(documents, "grama"), []);
});

void test("single letters only match whole words", () => {
  const documents = [doc("a", { body: "casa" }), doc("b", { body: "lenguaje C++" })];
  assert.deepEqual(ids(documents, "c++"), ["b"]);
});

void test("tolerates one typo, only when nothing else matches", () => {
  const documents = [doc("a", { body: "javascript" }), doc("b", { body: "test" }), doc("c", { body: "text" })];
  assert.deepEqual(ids(documents, "javascrpt"), ["a"]);
  assert.deepEqual(ids(documents, "test"), ["b"]);
  assert.deepEqual(ids(documents, "jvscrpt"), []);
});

void test("detects missing, extra, wrong and swapped letters", () => {
  for (const typo of ["rect", "reeact", "reoct", "raect", "reac", "reactt"]) assert.ok(isOneEditAway(typo, "react"));
  for (const other of ["react", "rct", "retca", "angular"]) assert.ok(!isOneEditAway(other, "react"));
});

void test("needs every word, in any field", () => {
  const documents = [doc("a", { title: "Jest", body: "snapshots" }), doc("b", { title: "Jest" })];
  assert.deepEqual(ids(documents, "jest snapshots"), ["a"]);
});

void test("ranks by field, then by newest, then by id", () => {
  const documents = [
    doc("body", { body: "jest" }),
    doc("description", { description: "jest" }),
    doc("old-b", { title: "jest" }),
    doc("old-a", { title: "jest" }),
    doc("new", { title: "jest", date: new Date("2021-01-01") }),
    doc("tags", { tags: ["Jest"] }),
  ];
  assert.deepEqual(ids(documents, "jest"), ["new", "old-a", "old-b", "tags", "description", "body"]);
});

void test("shows the words around the match", () => {
  const [result] = search(
    [doc("a", { body: "uno dos tres cuatro cinco seis siete ocho nueve diez once doce" })],
    "seis",
  );
  assert.equal(result.snippet, "…dos tres cuatro cinco <mark>seis</mark> siete ocho nueve diez once…");
});

void test("has no snippet when only the tags match", () => {
  assert.equal(search([doc("a", { tags: ["Jest"], body: "nada" })], "jest")[0].snippet, "");
});

void test("escapes the HTML in the snippet", () => {
  const [result] = search([doc("a", { body: `<img src="x" onerror=alert(1)> & más` })], "onerror");
  assert.equal(result.snippet, "&lt;img src=&quot;x&quot; <mark>onerror</mark>=alert(1)&gt; &amp; más");
});

void test("returns nothing when the query has no words", () => {
  assert.deepEqual(ids([doc("a", { body: "algo" })], "&&& +"), []);
});
