import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
const types = {
  html: "text/html",
  css: "text/css",
  js: "text/javascript",
  woff2: "font/woff2",
};
createServer(async (req, res) => {
  const path = req.url === "/" ? "/index.html" : req.url;
  if (!/^\/(index\.html|assets\/[\w.-]+\.(css|js|woff2))$/.test(path)) {
    res.writeHead(404);
    res.end();
    return;
  }
  try {
    const data = await readFile(new URL("./dist" + path, import.meta.url));
    res.writeHead(200, {
      "Content-Type": types[path.split(".").pop()] + "; charset=utf-8",
    });
    res.end(data);
  } catch {
    res.writeHead(404);
    res.end();
  }
}).listen(5173, "127.0.0.1", () => console.log("http://127.0.0.1:5173"));
