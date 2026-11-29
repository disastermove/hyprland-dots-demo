// Tests for demo/shell.js. Run: node --test tests/
import test from "node:test";
import assert from "node:assert";
import { run, complete, resolve, HOME } from "../demo/shell.js";

const env = () => ({ cwd: HOME, history: [] });

test("cd and ls move through the made-up folders", () => {
  const e = env();
  assert.match(run("ls", e).out, /dotfiles\//);
  run("cd dotfiles/config", e);
  assert.strictEqual(e.cwd, `${HOME}/dotfiles/config`);
  assert.match(run("ls", e).out, /hypr\//);
  run("cd ..", e);
  assert.strictEqual(run("pwd", e).out, `${HOME}/dotfiles`);
  assert.match(run("cd nowhere", e).out, /does not exist/);
  assert.match(run("ls -l", e).out, /^-rw-r--r-- user user/m);
});

test("cat shows files and says when it cannot", () => {
  const e = env();
  assert.match(run("cat README.txt", e).out, /Welcome/);
  assert.match(run("cat Documents", e).out, /Is a directory/);
  assert.match(run("cat nope.txt", e).out, /No such file/);
});

test("commands that open things say what to open", () => {
  const e = env();
  assert.deepStrictEqual(run("settings -p sound", e).open, { app: "settings", panel: "sound" });
  assert.deepStrictEqual(run("btop", e).open, { popup: "sysmon" });
  assert.deepStrictEqual(run("hyprctl dispatch workspace 3", e).open, { workspace: 3 });
  assert.deepStrictEqual(run("code README.txt", e).open, { app: "editor", file: `${HOME}/README.txt` });
  assert.strictEqual(run("clear", e).clear, true);
  assert.strictEqual(run("exit", e).exit, true);
});

test("git answers only inside the dotfiles repo", () => {
  const e = env();
  assert.match(run("git status", e).out, /not a git repository/);
  run("cd ~/dotfiles", e);
  assert.match(run("git status", e).out, /working tree clean/);
  assert.match(run("git log", e).out, /launcher ranks/);
});

test("unknown commands get fish's answer, and history remembers", () => {
  const e = env();
  assert.match(run("frobnicate", e).out, /Unknown command: frobnicate/);
  run("pwd", e);
  assert.match(run("history", e).out, /frobnicate[\s\S]*pwd/);
});

test("tab completes commands, files and folders", () => {
  const e = env();
  assert.strictEqual(complete("fastf", e), "fastfetch ");
  assert.strictEqual(complete("cd dot", e), "cd dotfiles/");
  assert.strictEqual(complete("cat dotfiles/RE", e), "cat dotfiles/README.md ");
  assert.strictEqual(complete("cd D", e), "cd D", "Documents and Downloads: no single match");
});

test("paths resolve with ~, . and ..", () => {
  assert.strictEqual(resolve(`${HOME}/a/b`, "../c"), `${HOME}/a/c`);
  assert.strictEqual(resolve("/x", "~/dotfiles"), `${HOME}/dotfiles`);
});
