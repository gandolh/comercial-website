import { houseStyle } from "../vendor/house-style/eslint.config.js";

export default [
  ...houseStyle({
    root: import.meta.dirname,
    server: ["app/src"],
    console: [
      "app/src/seed-dev.ts",
      "app/src/seed-samples.ts",
      "app/src/create-owner.ts",
      "app/src/migrate.ts",
      "app/src/lib/email.ts",
    ],
    env: ["app/src/config.ts"],
    ignores: ["app/vendor/**", "app/data/**", "data/**"],
  }),
];
