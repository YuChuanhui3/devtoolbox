import test from "node:test";
import assert from "node:assert/strict";
import "fake-indexeddb/auto";
import { local } from "../../../src/native-workspaces/whiteboard/storage.js";
import { board } from "../../../src/native-workspaces/whiteboard/model.js";

test("local storage persists independent snapshots and lists board ids", async () => {
  const first = board("First");
  const second = board("Second");
  await Promise.all([local.save(first), local.save(second)]);
  first.title = "Unsaved";
  assert.equal((await local.get(first.id)).title, "First");
  assert.deepEqual(new Set(await local.ids()), new Set([first.id, second.id]));
  await local.remove(first.id);
  assert.equal(await local.get(first.id), undefined);
  assert.equal((await local.get(second.id)).title, "Second");
});

test("consecutive local writes preserve the latest edit", async () => {
  const original = board("Original");
  await Promise.all([
    local.save(original),
    local.save({ ...original, updated: original.updated + 1, title: "Latest" }),
  ]);
  assert.equal((await local.get(original.id)).title, "Latest");
});
