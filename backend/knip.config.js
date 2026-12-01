import preset from "../vendor/house-style/knip.json" with { type: "json" };

export default {
  ...preset,
  ignoreBinaries: ["eslint", "knip"],
  workspaces: {
    ".": { entry: ["eslint.config.js"] },
    app: {
      ignoreDependencies: ["pino"],
    },
  },
};
