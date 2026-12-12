import React from "react";
import { renderToString } from "react-dom/server";
import App from "./App.jsx";
export { PAGES, PAGE_ORDER, BLUEPRINT, jsonLd, pageTitle, pageDesc, pageUrl } from "./App.jsx";
export const render = (k) => renderToString(<App route={k} />);
