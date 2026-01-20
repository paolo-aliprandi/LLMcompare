import { motion } from 'framer-motion';
import { Check, Eye, EyeOff } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Answer, LLMModel, ANSWER_LABELS } from '@/types/llm';
import { cn } from '@/lib/utils';

interface AnswerCardProps {
  answer: Answer;
  model?: LLMModel;
  isBlind: boolean;
  isSelected: boolean;
  isRevealed: boolean;
  hasVoted: boolean;
  onVote: () => void;
  index: number;
}

export function AnswerCard({
  answer,
  model,
  isBlind,
  isSelected,
  isRevealed,
  hasVoted,
  onVote,
  index,
}: AnswerCardProps) {
  const label = ANSWER_LABELS[index];
  const badgeClass = `model-badge-${label.toLowerCase()}` as const;
  
  const showModel = !isBlind || isRevealed;

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ 
        opacity: 1, 
        y: 0,
        scale: isSelected ? 1.01 : 1,
      }}
      transition={{ delay: index * 0.1 }}
      className={cn(
        "answer-card p-5 flex flex-col h-full cursor-pointer",
        isSelected && "selected ring-2 ring-primary/20"
      )}
      onClick={(e) => {
        // Don't trigger if clicking the button itself
        if ((e.target as HTMLElement).closest('button')) {
          return;
        }
        if (!hasVoted && !answer.isStreaming) {
          onVote();
        }
      }}
    >
      {/* Header */}
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-3">
          <div className={cn("model-badge", badgeClass)}>
            {label}
          </div>
          {showModel && model ? (
            <motion.div
              initial={{ opacity: 0, x: -10 }}
              animate={{ opacity: 1, x: 0 }}
              className="flex flex-col"
            >
              <span className="font-medium text-sm">{model.name}</span>
              <span className="text-xs text-muted-foreground">{model.provider}</span>
            </motion.div>
          ) : (
            <div className="flex items-center gap-1.5 text-muted-foreground">
              <EyeOff className="h-3.5 w-3.5" />
              <span className="text-sm">Hidden until vote</span>
            </div>
          )}
        </div>

        {isSelected && (
          <motion.div
            initial={{ scale: 0, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-primary/10 text-primary border border-primary/20"
          >
            <Check className="h-4 w-4 font-bold" />
            <span className="text-xs font-semibold">Selected</span>
          </motion.div>
        )}
      </div>

      {/* Content */}
      <div className="flex-1 mb-4">
        {answer.error ? (
          <div className="text-sm text-destructive bg-destructive/10 border border-destructive/20 rounded p-3">
            <p className="font-medium mb-1">Error</p>
            <p className="text-xs">{answer.error}</p>
          </div>
        ) : (
          <div className={cn(
            "text-sm leading-relaxed text-foreground/90",
            answer.isStreaming && "streaming-cursor"
          )}>
            {answer.content || (
              <div className="space-y-2">
                <div className="h-4 bg-muted rounded animate-pulse-subtle w-full" />
                <div className="h-4 bg-muted rounded animate-pulse-subtle w-4/5" />
                <div className="h-4 bg-muted rounded animate-pulse-subtle w-3/5" />
              </div>
            )}
          </div>
        )}
      </div>

      {/* Vote button */}
      <div className="mt-auto">
        {!hasVoted ? (
          <Button
            onClick={() => {
              console.log('🔘 Button clicked!', { answerId: answer.id });
              onVote();
            }}
            variant={isSelected ? "default" : "outline"}
            size="sm"
            className="w-full"
            disabled={answer.isStreaming}
          >
            {isSelected ? (
              <>
                <Check className="h-4 w-4 mr-1.5" />
                Selected
              </>
            ) : (
              'Select this answer'
            )}
          </Button>
        ) : (
          <div className={cn(
            "text-center py-2 text-sm rounded-lg",
            isSelected 
              ? "bg-primary/10 text-primary font-medium" 
              : "bg-muted text-muted-foreground"
          )}>
            {isSelected ? '✓ Your choice' : 'Not selected'}
          </div>
        )}
      </div>
    </motion.div>
  );
}
