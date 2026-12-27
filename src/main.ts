import "@fontsource/baloo-2/latin-600.css";
import "@fontsource/baloo-2/latin-800.css";
import "./style.css";
import { showTitle } from "./screens/title";

const app = document.querySelector<HTMLElement>("#app");
if (!app) throw new Error("Missing #app element");
showTitle(app);
