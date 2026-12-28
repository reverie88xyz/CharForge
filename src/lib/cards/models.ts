export type ModelPreset = {
  id: string;
  label: string;
  model: string;
  baseUrl: string;
};

export type ModelGroup = {
  label: string;
  models: ModelPreset[];
};

export const MODEL_GROUPS: ModelGroup[] = [
  {
    label: "OpenAI",
    models: [
      { id: "gpt-4o", label: "GPT-4o", model: "gpt-4o", baseUrl: "https://api.openai.com/v1" },
      { id: "gpt-4o-mini", label: "GPT-4o mini", model: "gpt-4o-mini", baseUrl: "https://api.openai.com/v1" },
      { id: "gpt-4.1", label: "GPT-4.1", model: "gpt-4.1", baseUrl: "https://api.openai.com/v1" },
      { id: "gpt-4.1-mini", label: "GPT-4.1 mini", model: "gpt-4.1-mini", baseUrl: "https://api.openai.com/v1" },
      { id: "gpt-4.1-nano", label: "GPT-4.1 nano", model: "gpt-4.1-nano", baseUrl: "https://api.openai.com/v1" },
      { id: "o3", label: "o3", model: "o3", baseUrl: "https://api.openai.com/v1" },
      { id: "o4-mini", label: "o4-mini", model: "o4-mini", baseUrl: "https://api.openai.com/v1" },
    ],
  },
  {
    label: "xAI",
    models: [
      { id: "grok-4.5", label: "Grok 4.5", model: "grok-4.5", baseUrl: "https://api.x.ai/v1" },
      { id: "grok-4", label: "Grok 4", model: "grok-4", baseUrl: "https://api.x.ai/v1" },
      { id: "grok-3", label: "Grok 3", model: "grok-3", baseUrl: "https://api.x.ai/v1" },
      { id: "grok-3-mini", label: "Grok 3 mini", model: "grok-3-mini", baseUrl: "https://api.x.ai/v1" },
    ],
  },
  {
    label: "Google",
    models: [
      { id: "gemini-2.5-pro", label: "Gemini 2.5 Pro", model: "gemini-2.5-pro", baseUrl: "https://generativelanguage.googleapis.com/v1beta/openai" },
      { id: "gemini-2.5-flash", label: "Gemini 2.5 Flash", model: "gemini-2.5-flash", baseUrl: "https://generativelanguage.googleapis.com/v1beta/openai" },
      { id: "gemini-2.0-flash", label: "Gemini 2.0 Flash", model: "gemini-2.0-flash", baseUrl: "https://generativelanguage.googleapis.com/v1beta/openai" },
    ],
  },
  {
    label: "DeepSeek",
    models: [
      { id: "deepseek-chat", label: "DeepSeek Chat", model: "deepseek-chat", baseUrl: "https://api.deepseek.com/v1" },
      { id: "deepseek-reasoner", label: "DeepSeek Reasoner", model: "deepseek-reasoner", baseUrl: "https://api.deepseek.com/v1" },
    ],
  },
  {
    label: "Mistral",
    models: [
      { id: "mistral-large-latest", label: "Mistral Large", model: "mistral-large-latest", baseUrl: "https://api.mistral.ai/v1" },
      { id: "mistral-small-latest", label: "Mistral Small", model: "mistral-small-latest", baseUrl: "https://api.mistral.ai/v1" },
      { id: "codestral-latest", label: "Codestral", model: "codestral-latest", baseUrl: "https://api.mistral.ai/v1" },
    ],
  },
  {
    label: "Meta",
    models: [
      { id: "llama-3.3-70b-versatile", label: "Llama 3.3 70B", model: "llama-3.3-70b-versatile", baseUrl: "https://api.groq.com/openai/v1" },
      { id: "llama-3.1-8b-instant", label: "Llama 3.1 8B", model: "llama-3.1-8b-instant", baseUrl: "https://api.groq.com/openai/v1" },
    ],
  },
  {
    label: "Qwen",
    models: [
      { id: "qwen-max", label: "Qwen Max", model: "qwen-max", baseUrl: "https://dashscope.aliyuncs.com/compatible-mode/v1" },
      { id: "qwen-plus", label: "Qwen Plus", model: "qwen-plus", baseUrl: "https://dashscope.aliyuncs.com/compatible-mode/v1" },
      { id: "qwen-turbo", label: "Qwen Turbo", model: "qwen-turbo", baseUrl: "https://dashscope.aliyuncs.com/compatible-mode/v1" },
    ],
  },
];

const PRESETS = new Map(MODEL_GROUPS.flatMap((group) => group.models.map((model) => [model.id, model] as const)));

export function presetById(id: string): ModelPreset | undefined {
  return PRESETS.get(id);
}
