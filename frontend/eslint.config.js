import { houseStyle } from "../vendor/house-style/eslint.config.js";

export default [
  ...houseStyle({
    root: import.meta.dirname,
    web: "src",
    tailwind: { css: "src/index.css", order: true, ignore: ["material-symbols-outlined"] },
    defaultExports: ["src/core/lib/i18n.ts"],
  }),
];
