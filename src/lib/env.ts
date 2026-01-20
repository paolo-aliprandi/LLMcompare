// Environment variable validation and access
interface EnvConfig {
  openai: {
    apiKey: string | null;
    model: string;
  };
  anthropic: {
    apiKey: string | null;
    model: string;
  };
  google: {
    apiKey: string | null;
    model: string;
  };
  apiTimeout: number;
  enableLogging: boolean;
}

function getEnvVar(key: string, fallback?: string): string | null {
  const value = import.meta.env[key];
  return value || fallback || null;
}

export const ENV_CONFIG: EnvConfig = {
  openai: {
    apiKey: getEnvVar('VITE_OPENAI_API_KEY'),
    model: getEnvVar('VITE_OPENAI_MODEL') || 'gpt-3.5-turbo',
  },
  anthropic: {
    apiKey: getEnvVar('VITE_ANTHROPIC_API_KEY'),
    model: getEnvVar('VITE_ANTHROPIC_MODEL') || 'claude-3-5-sonnet-20241022',
  },
  google: {
    apiKey: getEnvVar('VITE_GOOGLE_API_KEY'),
    model: getEnvVar('VITE_GOOGLE_MODEL') || 'gemini-2.0-flash-lite',
  },
  apiTimeout: parseInt(getEnvVar('VITE_API_TIMEOUT') || '60000', 10),
  enableLogging: getEnvVar('VITE_ENABLE_LOGGING') === 'true',
};

export function validateConfig(): { valid: boolean; errors: string[] } {
  const errors: string[] = [];

  if (!ENV_CONFIG.openai.apiKey && !ENV_CONFIG.anthropic.apiKey && !ENV_CONFIG.google.apiKey) {
    errors.push('At least one API key must be configured (OpenAI, Anthropic, or Google)');
  }

  if (ENV_CONFIG.openai.apiKey && !ENV_CONFIG.openai.apiKey.startsWith('sk-')) {
    errors.push('OpenAI API key appears invalid (should start with sk-)');
  }

  if (ENV_CONFIG.anthropic.apiKey && !ENV_CONFIG.anthropic.apiKey.startsWith('sk-ant-')) {
    errors.push('Anthropic API key appears invalid (should start with sk-ant-)');
  }

  return {
    valid: errors.length === 0,
    errors,
  };
}

export function log(...args: unknown[]): void {
  if (ENV_CONFIG.enableLogging) {
    console.log('[LLMCompare]', ...args);
  }
}
