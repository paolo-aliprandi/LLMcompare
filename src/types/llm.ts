export interface LLMModel {
  id: string;
  name: string;
  provider: string;
  enabled: boolean;
  available: boolean;
}

export interface Answer {
  id: string;
  modelId: string;
  label: string; // A, B, C, D, E (blind mode)
  content: string;
  isStreaming: boolean;
  error?: string;
  timestamp: Date;
}

export interface Session {
  id: string;
  prompt: string;
  category: string;
  answers: Answer[];
  selectedModelIds: string[];
  blindMode: boolean;
  votedAnswerId: string | null;
  revealedAt: Date | null;
  createdAt: Date;
}

export interface Vote {
  sessionId: string;
  answerId: string;
  userId?: string;
  createdAt: Date;
}

// Authentication Types
export interface User {
  id: string;
  email: string;
  username: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface AuthSession {
  user: User;
  token: string;
  expiresAt: Date;
}

export interface AuthCredentials {
  email: string;
  password: string;
}

export interface SignUpData extends AuthCredentials {
  username: string;
}

// Comparison History
export interface ComparisonHistory {
  id: string;
  userId: string;
  prompt: string;
  category: Category;
  models: string[]; // model IDs compared
  answers: Answer[];
  votedAnswerId: string | null;
  revealed: boolean;
  notes?: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface HistoryFilter {
  category?: Category;
  fromDate?: Date;
  toDate?: Date;
  limit?: number;
  offset?: number;
}

export interface HistoryStats {
  totalComparisons: number;
  comparisonsPerCategory: Record<Category, number>;
  favoriteModels: Array<{ modelId: string; count: number }>;
  lastComparisonAt: Date | null;
}

export type Category = 
  | 'general'
  | 'coding'
  | 'reasoning'
  | 'creative'
  | 'analysis'
  | 'math';

export const CATEGORIES: { value: Category; label: string; icon: string }[] = [
  { value: 'general', label: 'General', icon: '💬' },
  { value: 'coding', label: 'Coding', icon: '💻' },
  { value: 'reasoning', label: 'Reasoning', icon: '🧠' },
  { value: 'creative', label: 'Creative', icon: '✨' },
  { value: 'analysis', label: 'Analysis', icon: '📊' },
  { value: 'math', label: 'Math', icon: '🔢' },
];

export const DEFAULT_MODELS: LLMModel[] = [
  { id: 'gpt-5', name: 'GPT-5', provider: 'OpenAI', enabled: true, available: true },
  { id: 'claude-3-5-sonnet-20241022', name: 'Claude 3.5 Sonnet', provider: 'Anthropic', enabled: true, available: true },
  { id: 'gemini-pro-latest', name: 'Gemini Pro', provider: 'Google', enabled: true, available: true },
  { id: 'deepseek', name: 'DeepSeek', provider: 'DeepSeek', enabled: true, available: false },
  { id: 'grok', name: 'Grok', provider: 'xAI', enabled: false, available: false },
]

// Per-provider model options users can pick from when selecting a specific model variant
export const PROVIDER_MODELS: Record<string, { id: string; name: string }[]> = {
  OpenAI: [
    { id: 'gpt-5', name: 'GPT-5' },
    { id: 'gpt-4o', name: 'GPT-4o' },
    { id: 'gpt-4o-mini', name: 'GPT-4o Mini' },
  ],
  Anthropic: [
    { id: 'claude-3-5-sonnet-20241022', name: 'Claude 3.5 Sonnet' },
    { id: 'claude-3-5-opus', name: 'Claude 3.5 Opus' },
  ],
  Google: [
    { id: 'gemini-pro-latest', name: 'Gemini Pro' },
    { id: 'gemini-ultra-2', name: 'Gemini Ultra 2' },
  ],
  xAI: [
    { id: 'grok', name: 'Grok' },
  ],
  DeepSeek: [
    { id: 'deepseek', name: 'DeepSeek' },
  ],
};

export const ANSWER_LABELS = ['A', 'B', 'C', 'D', 'E'];
