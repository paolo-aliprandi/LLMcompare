import { ENV_CONFIG, log } from './env';

export interface StreamOptions {
  onChunk: (chunk: string) => void;
  onComplete?: () => void;
  onError?: (error: Error) => void;
  signal?: AbortSignal;
}

interface OpenAIMessage {
  role: 'user' | 'assistant' | 'system';
  content: string;
}

interface AnthropicMessage {
  role: 'user' | 'assistant';
  content: string;
}

export class LLMClient {
  private static readonly OPENAI_BASE_URL = 'https://api.openai.com/v1';
  private static readonly ANTHROPIC_BASE_URL = 'https://api.anthropic.com/v1';
  private static readonly GEMINI_BASE_URL = 'https://generativelanguage.googleapis.com/v1beta';

  static async callOpenAI(prompt: string, options: StreamOptions): Promise<void> {
    if (!ENV_CONFIG.openai.apiKey) {
      throw new Error('OpenAI API key not configured');
    }

    const messages: OpenAIMessage[] = [
      {
        role: 'system',
        content: 'You are a helpful, thoughtful, and concise assistant. Provide clear and well-structured responses.',
      },
      {
        role: 'user',
        content: prompt,
      },
    ];

    const controller = new AbortController();
    if (options.signal) {
      options.signal.addEventListener('abort', () => controller.abort());
    }

    try {
      log('Calling OpenAI API...');
      const response = await fetch(`${LLMClient.OPENAI_BASE_URL}/chat/completions`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${ENV_CONFIG.openai.apiKey}`,
        },
        body: JSON.stringify({
          model: ENV_CONFIG.openai.model,
          messages,
          stream: true,
          temperature: 0.7,
          max_tokens: 2048,
        }),
        signal: controller.signal,
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(`OpenAI API error: ${error.error?.message || response.statusText}`);
      }

      if (!response.body) {
        throw new Error('No response body from OpenAI');
      }

      await LLMClient.processStream(response.body, options);
    } catch (error) {
      const err = error instanceof Error ? error : new Error(String(error));
      log('OpenAI error:', err);
      options.onError?.(err);
      throw err;
    }
  }

  static async callAnthropic(prompt: string, options: StreamOptions): Promise<void> {
    if (!ENV_CONFIG.anthropic.apiKey) {
      throw new Error('Anthropic API key not configured');
    }

    const messages: AnthropicMessage[] = [
      {
        role: 'user',
        content: prompt,
      },
    ];

    const controller = new AbortController();
    if (options.signal) {
      options.signal.addEventListener('abort', () => controller.abort());
    }

    try {
      log('Calling Anthropic API...');
      const response = await fetch(`${LLMClient.ANTHROPIC_BASE_URL}/messages`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-api-key': ENV_CONFIG.anthropic.apiKey,
          'anthropic-version': '2023-06-01',
        },
        body: JSON.stringify({
          model: ENV_CONFIG.anthropic.model,
          max_tokens: 2048,
          system: 'You are a helpful, thoughtful, and concise assistant. Provide clear and well-structured responses.',
          messages,
          stream: true,
        }),
        signal: controller.signal,
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(`Anthropic API error: ${error.error?.message || response.statusText}`);
      }

      if (!response.body) {
        throw new Error('No response body from Anthropic');
      }

      await LLMClient.processAnthropicStream(response.body, options);
    } catch (error) {
      const err = error instanceof Error ? error : new Error(String(error));
      log('Anthropic error:', err);
      options.onError?.(err);
      throw err;
    }
  }

  static async callGemini(prompt: string, options: StreamOptions): Promise<void> {
  if (!ENV_CONFIG.google.apiKey) {
    throw new Error('Gemini API key not configured');
  }

  const controller = new AbortController();
  if (options.signal) {
    options.signal.addEventListener('abort', () => controller.abort());
  }

  try {
    log('Calling Gemini API...');

    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${ENV_CONFIG.google.model}:streamGenerateContent?alt=sse&key=${ENV_CONFIG.google.apiKey}`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          contents: [
            {
              role: 'user',
              parts: [{ text: prompt }],
            },
          ],
          generationConfig: {
            maxOutputTokens: 2048,
            temperature: 0.7,
          },
        }),
        signal: controller.signal,
      }
    );

    if (!response.ok) {
      const text = await response.text();
      throw new Error(`Gemini API error: ${text || response.statusText}`);
    }

    if (!response.body) {
      throw new Error('No response body from Gemini');
    }

    await LLMClient.processGeminiStream(response.body, options);
  } catch (error) {
    const err = error instanceof Error ? error : new Error(String(error));
    log('Gemini error:', err);
    options.onError?.(err);
    throw err;
  }
}


  private static async processStream(
    body: ReadableStream<Uint8Array>,
    options: StreamOptions
  ): Promise<void> {
    const reader = body.getReader();
    const decoder = new TextDecoder();
    let buffer = '';

    try {
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split('\n');

        // Keep the last incomplete line in buffer
        buffer = lines[lines.length - 1];

        for (let i = 0; i < lines.length - 1; i++) {
          const line = lines[i].trim();
          if (!line || line === ':') continue;

          if (line.startsWith('data: ')) {
            const data = line.slice(6);
            if (data === '[DONE]') {
              options.onComplete?.();
              return;
            }

            try {
              const parsed = JSON.parse(data);
              const chunk = parsed.choices?.[0]?.delta?.content;
              if (chunk) {
                options.onChunk(chunk);
              }
            } catch {
              // Skip malformed JSON
            }
          }
        }
      }

      // Process remaining buffer
      if (buffer.trim() && buffer.trim() !== ':') {
        if (buffer.startsWith('data: ')) {
          const data = buffer.slice(6);
          if (data !== '[DONE]') {
            try {
              const parsed = JSON.parse(data);
              const chunk = parsed.choices?.[0]?.delta?.content;
              if (chunk) {
                options.onChunk(chunk);
              }
            } catch {
              // Skip malformed JSON
            }
          }
        }
      }

      options.onComplete?.();
    } finally {
      reader.releaseLock();
    }
  }

  private static async processAnthropicStream(
    body: ReadableStream<Uint8Array>,
    options: StreamOptions
  ): Promise<void> {
    const reader = body.getReader();
    const decoder = new TextDecoder();
    let buffer = '';

    try {
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split('\n');

        // Keep the last incomplete line in buffer
        buffer = lines[lines.length - 1];

        for (let i = 0; i < lines.length - 1; i++) {
          const line = lines[i].trim();
          if (!line) continue;

          if (line.startsWith('data: ')) {
            const data = line.slice(6);
            try {
              const parsed = JSON.parse(data);
              
              // Handle different event types
              if (parsed.type === 'content_block_delta') {
                const chunk = parsed.delta?.text;
                if (chunk) {
                  options.onChunk(chunk);
                }
              } else if (parsed.type === 'message_stop') {
                options.onComplete?.();
                return;
              }
            } catch {
              // Skip malformed JSON
            }
          }
        }
      }

      options.onComplete?.();
    } finally {
      reader.releaseLock();
    }
  }

  private static async processGeminiStream(
  body: ReadableStream<Uint8Array>,
  options: StreamOptions
): Promise<void> {
  const reader = body.getReader();
  const decoder = new TextDecoder();
  let buffer = '';

  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;

      buffer += decoder.decode(value, { stream: true });
      const lines = buffer.split('\n');

      // Keep last incomplete line
      buffer = lines[lines.length - 1];

      for (let i = 0; i < lines.length - 1; i++) {
        const line = lines[i].trim();

        if (!line || !line.startsWith('data:')) continue;

        const data = line.slice(5).trim();
        if (!data || data === '[DONE]') continue;

        try {
          const parsed = JSON.parse(data);

          const chunk =
            parsed.candidates?.[0]?.content?.parts?.[0]?.text;

          if (chunk) {
            options.onChunk(chunk);
          }

          // Gemini signals completion via finishReason
          const finishReason =
            parsed.candidates?.[0]?.finishReason;

          if (finishReason) {
            options.onComplete?.();
            return;
          }
        } catch {
          // Ignore malformed JSON chunks
        }
      }
    }

    options.onComplete?.();
  } finally {
    reader.releaseLock();
  }
}


  static async callLLM(
    modelId: string,
    prompt: string,
    options: StreamOptions
  ): Promise<void> {
    if (modelId.startsWith('gpt')) {
      return LLMClient.callOpenAI(prompt, options);
    } else if (modelId.startsWith('claude')) {
      return LLMClient.callAnthropic(prompt, options);
    } else if (modelId.startsWith('gemini')) {
      // Placeholder for Gemini API call
      return LLMClient.callGemini(prompt, options);
    }{
      throw new Error(`Unsupported model: ${modelId}`);
    }
  }
}
