import { houseStyle } from "./vendor/house-style/eslint.config.js";

export default houseStyle({
  root: import.meta.dirname,
  scripts: ["scripts", "docs/images"],
  ignores: ["backend/**", "frontend/**", "data/**"],
});
