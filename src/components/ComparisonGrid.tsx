import { motion } from 'framer-motion';
import { Eye, RotateCcw } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { AnswerCard } from './AnswerCard';
import { Answer, LLMModel } from '@/types/llm';

interface ComparisonGridProps {
  answers: Answer[];
  models: LLMModel[];
  isBlind: boolean;
  selectedAnswerId: string | null;
  votedAnswerId: string | null;
  isRevealed: boolean;
  onVote: (answerId: string) => void;
  onConfirmVote: () => void;
  onReveal: () => void;
  onReset: () => void;
}

export function ComparisonGrid({
  answers,
  models,
  isBlind,
  selectedAnswerId,
  votedAnswerId,
  isRevealed,
  onVote,
  onConfirmVote,
  onReveal,
  onReset,
}: ComparisonGridProps) {
  const hasConfirmedVote = votedAnswerId !== null;
  const allStreaming = answers.every(a => a.isStreaming);

  const getModel = (modelId: string) => models.find(m => m.id === modelId);

  const gridCols = answers.length <= 2 
    ? 'md:grid-cols-2' 
    : answers.length === 3 
      ? 'md:grid-cols-3' 
      : 'md:grid-cols-2 lg:grid-cols-4';

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className="space-y-6"
    >
      {/* Prompt reminder */}
      <div className="text-center text-sm text-muted-foreground">
        Comparing {answers.length} models • {isBlind && !isRevealed ? 'Blind mode active' : 'Models revealed'}
      </div>

      {/* Answer grid */}
      <div className={`grid gap-4 ${gridCols}`}>
        {answers.map((answer, index) => (
          <AnswerCard
            key={answer.id}
            answer={answer}
            model={getModel(answer.modelId)}
            isBlind={isBlind}
            isSelected={selectedAnswerId === answer.id || votedAnswerId === answer.id}
            isRevealed={isRevealed}
            hasVoted={hasConfirmedVote}
            onVote={() => onVote(answer.id)}
            index={index}
          />
        ))}
      </div>

      {/* Actions */}
      {hasConfirmedVote && (
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex items-center justify-center gap-3"
        >
          {isBlind && !isRevealed && (
            <Button onClick={onReveal} variant="outline" className="gap-2">
              <Eye className="h-4 w-4" />
              Reveal Models
            </Button>
          )}
          <Button onClick={onReset} variant="ghost" className="gap-2">
            <RotateCcw className="h-4 w-4" />
            New Comparison
          </Button>
        </motion.div>
      )}

      {/* Loading state hint */}
      {allStreaming && (
        <div className="text-center text-sm text-muted-foreground animate-pulse">
          Generating responses from all models...
        </div>
      )}
    </motion.div>
  );
}
