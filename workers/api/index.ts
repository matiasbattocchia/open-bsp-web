// api.openbsp.dev: OpenBSP's API and MCP server on our own domain, in front of the Supabase project.
//   /rest/v1, /functions/v1, /storage/v1, /realtime/v1   as they are in Supabase
//   /mcp                                                 the MCP server
// It also has a root, which supabase.co doesn't give us: a directory looks there for a file that says
// who owns the domain (ChatGPT's does).
const HERE = "https://api.openbsp.dev";
const PROJECT = "https://nheelwshzbgenpavwhcy.supabase.co";
const MCP = "/functions/v1/mcp";
const METADATA = "/.well-known/oauth-protected-resource";
const DOCS = "https://github.com/matiasbattocchia/open-bsp-api#quickstart";
const OPEN = ["/rest/v1/", "/functions/v1/", "/storage/v1/", "/realtime/v1/"];

type Env = { OPENAI_CHALLENGE?: string };

const refuse = (message: string) =>
  Response.json({ message }, { status: 404, headers: { "access-control-allow-origin": "*" } });

const forward = (request: Request, path: string) =>
  fetch(new Request(PROJECT + path, request), { redirect: "manual" });

async function mcp(request: Request, search: string) {
  const res = await forward(request, MCP + search);
  if (!res.headers.has("www-authenticate")) return res;
  // The challenge names the metadata: ours, or the client would sign in for the other address.
  const own = new Response(res.body, res);
  own.headers.set("www-authenticate", `Bearer resource_metadata="${HERE}${METADATA}/mcp"`);
  return own;
}

/** Where to sign in, as the server says it, for this address (RFC 9728: `resource` is the one called). */
async function metadata() {
  const res = await fetch(PROJECT + MCP + METADATA);
  if (!res.ok) return new Response("The MCP server did not answer.", { status: 502 });
  return Response.json({ ...(await res.json() as object), resource: `${HERE}/mcp` }, {
    headers: { "access-control-allow-origin": "*", "cache-control": "public, max-age=300" }
  });
}

export default {
  fetch(request: Request, env: Env): Response | Promise<Response> {
    const { pathname: path, search } = new URL(request.url), read = request.method === "GET" || request.method === "HEAD";
    // Refused, not redirected: a key sent this way was already read by anyone in between, and has to be noticed.
    if (request.headers.get("cf-visitor")?.includes('"http"')) return refuse(`Use ${HERE}`);
    if (path === "/mcp") return mcp(request, search);
    // Under its Supabase path it would announce the Supabase address, and sign-in would fail.
    if (path === MCP || path.startsWith(MCP + "/")) return refuse(`The MCP server is at ${HERE}/mcp`);
    if (OPEN.some((p) => path.startsWith(p))) return forward(request, path + search);
    // From here everyone would share the Worker's IP, and Supabase limits sign-ins by IP.
    if (path.startsWith("/auth/v1/")) return refuse(`Sign-in is at ${PROJECT}/auth/v1`);
    if (read && (path === METADATA || path === `${METADATA}/mcp`)) return metadata();
    if (read && path === "/.well-known/openai-apps-challenge" && env.OPENAI_CHALLENGE)
      return new Response(env.OPENAI_CHALLENGE, { headers: { "content-type": "text/plain" } });
    if (read && path === "/") return Response.redirect(DOCS, 302);
    return refuse("Not found");
  }
};
