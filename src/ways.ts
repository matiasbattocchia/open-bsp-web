// The seven sockets and what is behind each.
const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const api = "https://nheelwshzbgenpavwhcy.supabase.co";
const code = (s: string) => `<pre><code>${esc(s).replace(/^(\$ )?(curl|claude|openbsp|npx)/gm, "<b>$2</b>").replace(/(&quot;|")([^"]*?)\1/g, '<i>"$2"</i>')}</code></pre>`;
export const WAYS = [
  `<p class="brief">REST. Every table is an endpoint; a new row sends the message.</p>` + code(`curl -X POST '${api}/rest/v1/messages' \\\n  -H 'apikey: <PUBLISHABLE_KEY>' \\\n  -H 'api-key: <API_KEY>' \\\n  -d '{ "service": "whatsapp",\n  "conversation_address": "5491155551234",\n  "content": { "version": "1", "type": "text",\n    "kind": "text",\n    "text": "Hello from OpenBSP!" } }'`),
  `<p>A server for agents, with eight tools: status, connect, inbox, reply, publish, metrics, query and change.</p>` + code(`claude mcp add --transport http openbsp \\\n${api}/functions/v1/mcp`),
  `<p>The inbox in a terminal.</p>` + code(`npx @openbsp/cli login\nopenbsp inbox\nopenbsp reply <conversation> "Yes, we have one left."`),
  `<p>A shared inbox in the browser, beside the WhatsApp Business app. Instagram, TikTok and groups are in it too.</p><p><a href="https://web.openbsp.dev">web.openbsp.dev</a></p>`,
  `<p>The same tools as a Claude Code plugin.</p>` + code(`claude plugin install openbsp \\\n  --marketplace matiasbattocchia/open-bsp-api`),
  `<p>A POST for each new or changed row.</p>` + code(`{\n  "entity": "messages", "action": "insert",\n  "data": {\n    "service": "whatsapp",\n    "sender_address": "5491155551234",\n    "content": {\n      "type": "text", "text": "Hi!" }\n  }\n}`),
  `<p>Nodes for n8n workflows: a message starts one, or is the last step of it.</p><p><a href="https://github.com/matiasbattocchia/n8n-nodes-openbsp">n8n-nodes-openbsp</a></p>`,
];
