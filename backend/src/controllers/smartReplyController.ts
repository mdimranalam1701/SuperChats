import { Request, Response, NextFunction } from "express";
import { z } from "zod";
import { Message } from "../models/Message.js";
import { Conversation } from "../models/Conversation.js";
import { ForbiddenError, NotFoundError } from "../utils/errors.js";
import { sendSuccess } from "../utils/response.js";

/* ── Validation Schemas ─────────────────────────────── */

export const smartRepliesSchema = z.object({
    conversationId: z.string().length(24),
    limit: z.coerce.number().int().min(1).max(5).default(3),
});

/* ── Pre-built reply templates by context ──────────── */

const CONTEXT_REPLIES: Record<string, string[]> = {
    greeting: ["Hey! 👋", "Hi there!", "Hello!"],
    question: ["Let me check and get back to you", "Good question!", "I'll look into it"],
    agreement: ["Sounds good! 👍", "Sure thing!", "Absolutely!"],
    farewell: ["Talk later! 👋", "See you!", "Bye!"],
    thanks: ["You're welcome!", "No problem!", "Anytime! 😊"],
    media: ["Nice! 📸", "Looks great!", "Cool!"],
    default: ["Got it!", "On it!", "Thanks for letting me know"],
};

/**
 * Generate smart reply suggestions based on the last few messages.
 *
 * Production: replace with an LLM API call (OpenAI, Claude, etc.)
 * to generate truly contextual suggestions.
 *
 * This is a rule-based fallback that works offline.
 */
export async function getSmartReplies(
    req: Request,
    res: Response,
    next: NextFunction
): Promise<void> {
    try {
        const { conversationId, limit } = req.query as unknown as {
            conversationId: string;
            limit: number;
        };

        // Verify membership
        const conversation = await Conversation.findById(conversationId);
        if (!conversation) throw new NotFoundError("Conversation");

        const isMember = conversation.participants.some(
            (p) => p.toString() === req.userId
        );
        if (!isMember) throw new ForbiddenError("Not a participant");

        // Get last 5 messages for context
        const recentMessages = await Message.find({ conversationId })
            .sort({ createdAt: -1 })
            .limit(5)
            .select("body senderId messageType");

        if (recentMessages.length === 0) {
            sendSuccess(res, { suggestions: CONTEXT_REPLIES.greeting.slice(0, limit) });
            return;
        }

        // Analyze the last incoming message (not from current user)
        const lastIncoming = recentMessages.find(
            (m) => m.senderId.toString() !== req.userId
        );

        if (!lastIncoming) {
            sendSuccess(res, { suggestions: CONTEXT_REPLIES.default.slice(0, limit) });
            return;
        }

        const body = lastIncoming.body.toLowerCase();
        let category = "default";

        if (/\b(hi|hey|hello|yo|sup)\b/.test(body)) {
            category = "greeting";
        } else if (/\?$|\bwhat|how|when|where|why|who|can you|could you\b/.test(body)) {
            category = "question";
        } else if (/\b(yes|yeah|sure|ok|okay|sounds good|let's do it)\b/.test(body)) {
            category = "agreement";
        } else if (/\b(bye|goodbye|see you|later|talk later|gtg)\b/.test(body)) {
            category = "farewell";
        } else if (/\b(thanks|thank you|thx|ty|appreciate)\b/.test(body)) {
            category = "thanks";
        } else if (lastIncoming.messageType !== "text") {
            category = "media";
        }

        // ── Production LLM integration ──────────────
        // const response = await fetch("https://api.openai.com/v1/chat/completions", {
        //     method: "POST",
        //     headers: {
        //         "Authorization": `Bearer ${process.env.OPENAI_API_KEY}`,
        //         "Content-Type": "application/json",
        //     },
        //     body: JSON.stringify({
        //         model: "gpt-4o-mini",
        //         messages: [
        //             {
        //                 role: "system",
        //                 content: `Generate ${limit} short smart reply suggestions for a chat message. Return only a JSON array of strings.`,
        //             },
        //             { role: "user", content: lastIncoming.body },
        //         ],
        //         max_tokens: 100,
        //     }),
        // });
        // const { choices } = await response.json();
        // const suggestions = JSON.parse(choices[0].message.content);

        const suggestions = CONTEXT_REPLIES[category].slice(0, limit);

        sendSuccess(res, {
            suggestions,
            category,
            basedOn: lastIncoming.body.slice(0, 100),
        });
    } catch (err) {
        next(err);
    }
}
