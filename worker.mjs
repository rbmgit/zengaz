import { onRequest } from "./functions/[[path]].js";

export default {
  async fetch(request, env, ctx) {
    return onRequest({
      request,
      env,
      params: {
        path: new URL(request.url).pathname.split("/").filter(Boolean)
      },
      data: {},
      waitUntil: ctx.waitUntil.bind(ctx),
      passThroughOnException: ctx.passThroughOnException.bind(ctx),
      next: (input = request, init) =>
        env.ASSETS.fetch(new Request(input, init))
    });
  }
};
