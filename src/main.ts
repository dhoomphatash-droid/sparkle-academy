import "@fontsource/baloo-2/latin-600.css";
import "@fontsource/baloo-2/latin-800.css";
import "./style.css";
import { App } from "./app";
import { games } from "./games/registry";

const root = document.querySelector<HTMLElement>("#app");
if (!root) throw new Error("Missing #app element");
new App(root, games).title();
