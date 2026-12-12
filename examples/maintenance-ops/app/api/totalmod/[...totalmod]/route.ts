import { createTotalmodHandlers } from "@totalmod/server/next";
import { getMode, isScriptedDemo } from "@/lib/mode";
import { scriptedDemo } from "@/lib/scripted-demo";
import { getRequester, store } from "@/lib/totalmod";

function demoPreviewUrl(): string {
  const url = process.env.DEMO_PREVIEW_URL;
  if (!url) throw new Error("DEMO_SCRIPTED=1 needs DEMO_PREVIEW_URL, the mock-mode server.");
  return url;
}

// The scripted demo fakes Claude, GitHub and the build in-process: see lib/scripted-demo.ts.
const demo = isScriptedDemo() && getMode() === "production" ? scriptedDemo(demoPreviewUrl()) : null;
const handlers = createTotalmodHandlers({ getRequester, store, ...demo?.options });
demo?.connect(handlers.POST);

// Previews run on mock data with no GitHub or Anthropic credentials, so requests are off there.
function productionOnly(handler: (request: Request) => Promise<Response>) {
  return (request: Request) =>
    getMode() === "mock"
      ? Response.json(
          { error: { code: "not_found", message: "Not found.", details: null } },
          { status: 404 },
        )
      : handler(request);
}

export const GET = productionOnly(handlers.GET);
export const POST = productionOnly(handlers.POST);
