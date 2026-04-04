import OpenAI from "openai";
import Anthropic from "@anthropic-ai/sdk";

// AI Provider Types
export type AIProvider = "openai" | "anthropic" | "google" | "groq" | "mistral" | "xai";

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

// Get xAI (Grok) client
export function getXAIClient() {
    return new OpenAI({
        apiKey: process.env.XAI_API_KEY,
        baseURL: "https://api.x.ai/v1",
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

            // Handle o1 models specific requirements
            // Handle o1 models specific requirements
            // Broad check for o1 or likely future reasoning models that might share this restriction
            const isReasoningModel = model.includes("o1") || model.includes("gpt-5");
            let finalMessages = messages;
            let completionParams: any = {
                model,
                messages: finalMessages,
            };

            if (isReasoningModel) {
                // o1/gpt-5* models use max_completion_tokens instead of max_tokens
                completionParams.max_completion_tokens = maxTokens;
                // These models typically don't support temperature/top_p in the same way (or default is fixed)
                // We will OMIT temperature to avoid errors.

                // o1-preview and o1-mini currently have strict system prompt handling or beta limits.
                // Merging system prompt into user prompt is a safe fallback strategy.
                const systemMsg = messages.find(m => m.role === "system");
                if (systemMsg) {
                    finalMessages = messages.filter(m => m.role !== "system");
                    if (finalMessages.length > 0 && finalMessages[0].role === "user") {
                        finalMessages[0].content = `${systemMsg.content}\n\n${finalMessages[0].content}`;
                    } else {
                        finalMessages.unshift({ role: "user", content: systemMsg.content });
                    }
                    completionParams.messages = finalMessages;
                }
            } else {
                completionParams.max_tokens = maxTokens;
                completionParams.temperature = temperature;
            }

            try {
                const response = await client.chat.completions.create(completionParams);
                return response.choices[0]?.message?.content || "";
            } catch (error: any) {
                // Smart Fallback for 403 (Access Denied), 400 (Invalid Params), or 404 (Model Not Found)
                // If gpt-5 or o1 fails, try gpt-4o-mini which is widely available
                if ((error.status === 403 || error.status === 400 || error.status === 404) && model !== "gpt-4o-mini") {
                    console.warn(`Model ${model} failed with ${error.status}. Falling back to gpt-4o-mini.`);
                    const fallbackResponse = await client.chat.completions.create({
                        model: "gpt-4o-mini",
                        messages: messages, // Use original messages for gpt-4o (supports system role)
                        max_tokens: maxTokens,
                        temperature: temperature,
                    });
                    return fallbackResponse.choices[0]?.message?.content || "";
                }
                throw error;
            }
        }

        case "anthropic": {
            const client = getAnthropicClient();
            // Convert messages format for Anthropic
            const systemMessage = messages.find(m => m.role === "system")?.content;
            const userMessages = messages.filter(m => m.role !== "system");

            try {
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
            } catch (error: any) {
                // Fallback to OpenAI if Anthropic fails (billing, access denied, etc.)
                const errorStatus = error?.status || error?.error?.status;
                if ([400, 401, 402, 403, 429].includes(errorStatus)) {
                    console.warn(`Anthropic API failed with status ${errorStatus}. Falling back to OpenAI gpt-4o-mini.`);
                    console.warn(`Error message: ${error?.error?.message || error?.message}`);

                    // Fallback to OpenAI
                    const openaiClient = getOpenAIClient();
                    const fallbackResponse = await openaiClient.chat.completions.create({
                        model: "gpt-4o-mini",
                        messages: messages,
                        max_tokens: maxTokens,
                        temperature: temperature,
                    });
                    return fallbackResponse.choices[0]?.message?.content || "";
                }
                throw error;
            }
        }

        case "xai": {
            const client = getXAIClient();
            const response = await client.chat.completions.create({
                model,
                messages,
                max_tokens: maxTokens,
                temperature,
            });
            return response.choices[0]?.message?.content || "";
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

import { prisma } from "@/lib/prisma";

// ... existing imports ...

// ... existing code ...

// Helper to get AI config from environment or settings
export async function getAIConfig(task: "mock" | "blog" | "question" | "topic" | "verification"): Promise<AIClientConfig> {
    const providerEnvMap: Record<string, string> = {
        mock: "AI_MOCK_GENERATION_PROVIDER",
        blog: "AI_BLOG_GENERATION_PROVIDER",
        question: "AI_QUESTION_GENERATION_PROVIDER",
        topic: "AI_TOPIC_GENERATION_PROVIDER",
        verification: "AI_VERIFICATION_PROVIDER",
    };

    const modelEnvMap: Record<string, string> = {
        mock: "AI_MOCK_GENERATION_MODEL",
        blog: "AI_BLOG_GENERATION_MODEL",
        question: "AI_QUESTION_GENERATION_MODEL",
        topic: "AI_TOPIC_GENERATION_MODEL",
        verification: "AI_VERIFICATION_MODEL",
    };

    // Default models per task (OpenAI for verification - more reliable)
    const defaultProviders: Record<string, string> = {
        mock: "anthropic",
        blog: "anthropic",
        question: "anthropic",
        topic: "anthropic",
        verification: "openai", // OpenAI is more reliable for verification
    };

    const defaultModels: Record<string, string> = {
        mock: "claude-4-sonnet",
        blog: "claude-4-sonnet",
        question: "claude-4-sonnet",
        topic: "claude-4-sonnet",
        verification: "gpt-4o-mini", // Fast and reliable for verification
    };

    // Try to get from database first
    try {
        const [providerSetting, modelSetting] = await Promise.all([
            prisma.setting.findUnique({ where: { key: `ai_${task}_provider` } }),
            prisma.setting.findUnique({ where: { key: `ai_${task}_model` } }),
        ]);

        if (providerSetting?.value && modelSetting?.value) {
            return {
                provider: providerSetting.value as AIProvider,
                model: modelSetting.value,
            };
        }
    } catch (error) {
        console.warn("Failed to fetch AI settings from DB, falling back to ENV:", error);
    }

    // Fallback to environment variables or defaults
    return {
        provider: (process.env[providerEnvMap[task]] || defaultProviders[task] || "openai") as AIProvider,
        model: process.env[modelEnvMap[task]] || defaultModels[task] || "gpt-4o-mini",
    };
}
