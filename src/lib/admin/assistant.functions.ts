import { createServerFn } from "@tanstack/react-start";
import { generateMessage, GatewayError } from "@lovable.dev/ai-gateway";
import { z } from "zod";

const Input = z.object({
  context: z.string().max(8000),
  messages: z.array(z.object({ role: z.enum(["user", "assistant"]), content: z.string().min(1).max(4000) })).min(1).max(20),
});

export const askAssistant = createServerFn({ method: "POST" })
  .inputValidator((d: unknown) => Input.parse(d))
  .handler(async ({ data }) => {
    try {
      const res = await generateMessage({
        model: "anthropic/claude-sonnet-5",
        max_tokens: 1200,
        system:
          "You are Orbit, the AI assistant inside AleefShop's multi-country master admin panel. Answer in the user's language (default Bangla), concisely, using ONLY the scope data provided. Base currency is BDT; 1 currency unit = 100 points. Never invent numbers.\n\nCurrent admin data:\n" + data.context,
        messages: data.messages,
      });
      const text = res.content.map((b) => (b.type === "text" ? b.text : "")).join("").trim();
      return { ok: true as const, text };
    } catch (e) {
      const msg = e instanceof GatewayError ? `${e.code}: ${e.message}` : "AI সাময়িকভাবে পাওয়া যাচ্ছে না";
      console.error("assistant failed", e);
      return { ok: false as const, text: msg };
    }
  });
