import { useState } from 'react';
import { motion } from 'framer-motion';
import { Send, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { CategorySelector } from './CategorySelector';
import { ModelSelector } from './ModelSelector';
import { Category, LLMModel } from '@/types/llm';
import { cn } from '@/lib/utils';

interface PromptInputProps {
  models: LLMModel[];
  onToggleModel: (modelId: string) => void;
  onSubmit: (prompt: string, category: Category) => void;
  isLoading: boolean;
}

export function PromptInput({ models, onToggleModel, onSubmit, isLoading }: PromptInputProps) {
  const [prompt, setPrompt] = useState('');
  const [category, setCategory] = useState<Category>('general');
  const [isFocused, setIsFocused] = useState(false);

  const enabledModels = models.filter(m => m.enabled && m.available);
  const canSubmit = prompt.trim().length > 0 && enabledModels.length >= 2 && !isLoading;

  const handleSubmit = () => {
    if (canSubmit) {
      onSubmit(prompt.trim(), category);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) {
      handleSubmit();
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="w-full max-w-3xl mx-auto space-y-6"
    >
      {/* Category selector */}
      <div className="space-y-2">
        <label className="text-sm font-medium text-foreground">Category</label>
        <CategorySelector selected={category} onSelect={setCategory} />
      </div>

      {/* Model selector */}
      <ModelSelector models={models} onToggle={onToggleModel} />

      {/* Prompt textarea */}
      <div className="space-y-2">
        <label className="text-sm font-medium text-foreground">Your Prompt</label>
        <div
          className={cn(
            "relative rounded-xl border-2 transition-all duration-200",
            isFocused 
              ? "border-primary bg-background shadow-lg" 
              : "border-border bg-card"
          )}
        >
          <Textarea
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            onFocus={() => setIsFocused(true)}
            onBlur={() => setIsFocused(false)}
            onKeyDown={handleKeyDown}
            placeholder="Ask anything to compare how different LLMs respond..."
            className="min-h-[120px] resize-none border-0 bg-transparent focus-visible:ring-0 focus-visible:ring-offset-0 text-base"
          />
          
          <div className="flex items-center justify-between p-3 pt-0">
            <span className="text-xs text-muted-foreground">
              {prompt.length} characters • ⌘+Enter to submit
            </span>
            <Button
              onClick={handleSubmit}
              disabled={!canSubmit}
              size="sm"
              className="gap-2"
            >
              {isLoading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Comparing...
                </>
              ) : (
                <>
                  <Send className="h-4 w-4" />
                  Compare ({enabledModels.length} models)
                </>
              )}
            </Button>
          </div>
        </div>
      </div>
    </motion.div>
  );
}
