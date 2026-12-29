import { onRequest } from "./functions/[[path]].js";

export default {
  async fetch(request, env, ctx) {
    return onRequest({
      request,
      env,
      params: {
        path: new URL(request.url).pathname.split("/").filter(Boolean),
      },
      data: {},
      waitUntil: ctx.waitUntil.bind(ctx),
      passThroughOnException: ctx.passThroughOnException.bind(ctx),
      next: (input = request, init) => env.ASSETS.fetch(new Request(input, init)),
    });
  },
  async scheduled(event, env, ctx) {
    if (!env.JOB_TOKEN || !env.COMMERCE_ORIGIN) return;
    const origin = env.COMMERCE_ORIGIN;
    ctx.waitUntil(
      (async () => {
        const response = await fetch(origin + "/api/trade/sweep", {
          method: "POST",
          headers: {
            Authorization: "Bearer " + env.JOB_TOKEN,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ cron: event.cron || "" }),
        });
        if (!response.ok) throw Error("reconciliation sweep " + response.status);
      })(),
    );
  },
};
