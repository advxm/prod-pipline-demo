const express = require("express");

function createApp() {
  const app = express();

  app.disable("x-powered-by");
  app.set("trust proxy", 1);

  app.get("/", (_request, response) => {
    response.type("html").send(`<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>Production Pipeline Demo</title>
    <style>
      :root { color-scheme: dark; font-family: system-ui, sans-serif; }
      body { display: grid; min-height: 100vh; margin: 0; place-items: center; background: #101827; color: #f8fafc; }
      main { max-width: 42rem; padding: 3rem; border: 1px solid #334155; border-radius: 1rem; background: #172033; }
      h1 { margin-top: 0; color: #5eead4; }
      code { color: #93c5fd; }
    </style>
  </head>
  <body>
    <main>
      <h1>Your production pipeline works.</h1>
      <p>This page was delivered by Express, packaged with Docker, and deployed from GitHub Actions.</p>
      <p>Health endpoint: <code>/health</code></p>
    </main>
  </body>
</html>`);
  });

  app.get("/health", (_request, response) => {
    response.json({
      status: "ok",
      uptimeSeconds: Math.floor(process.uptime()),
      timestamp: new Date().toISOString()
    });
  });

  app.use((_request, response) => {
    response.status(404).json({ error: "not_found" });
  });

  return app;
}

module.exports = { createApp };
