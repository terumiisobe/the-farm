import { configDefaults, defineConfig } from "vitest/config";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],
  test: {
    environment: "jsdom",
    css: true,
    // Agent worktrees live under .claude/worktrees/ with their own node_modules;
    // collecting their tests here loads a second React and fails every hook.
    exclude: [...configDefaults.exclude, ".claude/**"],
  },
});
