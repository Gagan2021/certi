import OpenAI from "openai";
import Anthropic from "@anthropic-ai/sdk";

// AI Provider Types
export type AIProvider = "openai" | "anthropic" | "google" | "groq" | "mistral";

export interface AIClientConfig {
    provider: AIProvider;
    model: string;
}

// Get OpenAI client
export function getOpenAIClient() {
    return new OpenAI({
        apiKey: process.env.OPENAI_API_KEY,
    });
}

// Get Anthropic client
export function getAnthropicClient() {
    return new Anthropic({
        apiKey: process.env.ANTHROPIC_API_KEY,
    });
}

// Get Groq client (uses OpenAI-compatible API)
export function getGroqClient() {
    return new OpenAI({
        apiKey: process.env.GROQ_API_KEY,
        baseURL: "https://api.groq.com/openai/v1",
    });
}

// Get Mistral client (uses OpenAI-compatible API)
export function getMistralClient() {
    return new OpenAI({
        apiKey: process.env.MISTRAL_API_KEY,
        baseURL: "https://api.mistral.ai/v1",
    });
}

// Get Google AI client (uses OpenAI-compatible API via OpenRouter or direct)
export function getGoogleAIClient() {
    // Google AI can be accessed via OpenRouter or directly
    // Using OpenRouter for compatibility
    return new OpenAI({
        apiKey: process.env.OPENROUTER_API_KEY || process.env.GOOGLE_AI_API_KEY,
        baseURL: "https://openrouter.ai/api/v1",
    });
}

// Universal AI completion function
export async function generateAICompletion(
    config: AIClientConfig,
    messages: Array<{ role: "user" | "assistant" | "system"; content: string }>,
    options?: {
        maxTokens?: number;
        temperature?: number;
    }
): Promise<string> {
    const { provider, model } = config;
    const maxTokens = options?.maxTokens || 4000;
    const temperature = options?.temperature || 0.7;

    switch (provider) {
        case "openai": {
            const client = getOpenAIClient();
            const response = await client.chat.completions.create({
                model,
                messages,
                max_tokens: maxTokens,
                temperature,
            });
            return response.choices[0]?.message?.content || "";
        }

        case "anthropic": {
            const client = getAnthropicClient();
            // Convert messages format for Anthropic
            const systemMessage = messages.find(m => m.role === "system")?.content;
            const userMessages = messages.filter(m => m.role !== "system");

            const response = await client.messages.create({
                model,
                max_tokens: maxTokens,
                system: systemMessage,
                messages: userMessages.map(m => ({
                    role: m.role as "user" | "assistant",
                    content: m.content,
                })),
            });

            const textBlock = response.content.find(c => c.type === "text");
            return textBlock?.type === "text" ? textBlock.text : "";
        }

        case "groq": {
            const client = getGroqClient();
            const response = await client.chat.completions.create({
                model,
                messages,
                max_tokens: maxTokens,
                temperature,
            });
            return response.choices[0]?.message?.content || "";
        }

        case "mistral": {
            const client = getMistralClient();
            const response = await client.chat.completions.create({
                model,
                messages,
                max_tokens: maxTokens,
                temperature,
            });
            return response.choices[0]?.message?.content || "";
        }

        case "google": {
            const client = getGoogleAIClient();
            const response = await client.chat.completions.create({
                model: `google/${model}`, // OpenRouter format
                messages,
                max_tokens: maxTokens,
                temperature,
            });
            return response.choices[0]?.message?.content || "";
        }

        default:
            throw new Error(`Unsupported AI provider: ${provider}`);
    }
}

// Helper to get AI config from environment or settings
export function getAIConfig(task: "mock" | "blog" | "question" | "topic"): AIClientConfig {
    const providerEnvMap = {
        mock: "AI_MOCK_GENERATION_PROVIDER",
        blog: "AI_BLOG_GENERATION_PROVIDER",
        question: "AI_QUESTION_GENERATION_PROVIDER",
        topic: "AI_TOPIC_GENERATION_PROVIDER",
    };

    const modelEnvMap = {
        mock: "AI_MOCK_GENERATION_MODEL",
        blog: "AI_BLOG_GENERATION_MODEL",
        question: "AI_QUESTION_GENERATION_MODEL",
        topic: "AI_TOPIC_GENERATION_MODEL",
    };

    return {
        provider: (process.env[providerEnvMap[task]] || "openai") as AIProvider,
        model: process.env[modelEnvMap[task]] || "gpt-4o-mini",
    };
}
