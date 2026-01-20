import { useState, useCallback, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Check } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Header } from '@/components/Header';
import { PromptInput } from '@/components/PromptInput';
import { ComparisonGrid } from '@/components/ComparisonGrid';
import { LoginSignup } from '@/components/LoginSignup';
import { UserHeader } from '@/components/UserHeader';
import { HistoryView } from '@/components/HistoryView';
import { DEFAULT_MODELS, LLMModel, Answer, Category, ANSWER_LABELS, ComparisonHistory } from '@/types/llm';
import { LLMClient } from '@/lib/llm-client';
import { ENV_CONFIG, validateConfig, log } from '@/lib/env';
import { useAuth } from '@/lib/auth-context';
import { HistoryService } from '@/lib/history';
import { AuthService } from '@/lib/auth';

function generateAnswers(enabledModels: LLMModel[]): Answer[] {
  return enabledModels.map((model, index) => ({
    id: `answer-${model.id}`,
    modelId: model.id,
    label: ANSWER_LABELS[index],
    content: '',
    isStreaming: true,
    timestamp: new Date(),
  }));
}

export default function Index() {
  const { isAuthenticated, user } = useAuth();
  const [models, setModels] = useState<LLMModel[]>(DEFAULT_MODELS);
  const [answers, setAnswers] = useState<Answer[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [selectedAnswerId, setSelectedAnswerId] = useState<string | null>(null);
  const [votedAnswerId, setVotedAnswerId] = useState<string | null>(null);
  const [isRevealed, setIsRevealed] = useState(false);
  const [currentPrompt, setCurrentPrompt] = useState('');
  const [currentCategory, setCurrentCategory] = useState<Category>('general');
  const [configError, setConfigError] = useState<string | null>(null);
  const [showHistory, setShowHistory] = useState(false);
  const abortControllersRef = useRef<Map<string, AbortController>>(new Map());
  const remainingStreamsRef = useRef<number>(0);

  // Validate config on mount
  useEffect(() => {
    const { valid, errors } = validateConfig();
    if (!valid) {
      setConfigError(
        `Configuration error: ${errors.join('; ')}. Please set up your API keys in a .env.local file.`
      );
    }
  }, []);

  // Keep a ref copy of answers when needed synchronously
  const answersRef = useRef<Answer[]>([]);
  useEffect(() => {
    answersRef.current = answers;
  }, [answers]);

  const handleToggleModel = useCallback((modelId: string) => {
    setModels(prev => prev.map(m => 
      m.id === modelId ? { ...m, enabled: !m.enabled } : m
    ));
  }, []);

  const handleSubmit = useCallback((prompt: string, category: Category) => {
    if (configError) {
      alert('Configuration error: ' + configError);
      return;
    }

    setIsLoading(true);
    setCurrentPrompt(prompt);
    setCurrentCategory(category);
    setSelectedAnswerId(null);
    setVotedAnswerId(null);
    setIsRevealed(false);

    const enabledModels = models.filter(m => m.enabled && m.available);
    
    if (enabledModels.length === 0) {
      setIsLoading(false);
      alert('Please select at least one model');
      return;
    }

    // Shuffle answers for blind mode
    const shuffledModels = [...enabledModels].sort(() => Math.random() - 0.5);
    const newAnswers = generateAnswers(shuffledModels);
    
    setAnswers(newAnswers);

    // Call APIs for each model
    remainingStreamsRef.current = shuffledModels.length;
    shuffledModels.forEach((model, index) => {
      const answer = newAnswers[index];
      const controller = new AbortController();
      abortControllersRef.current.set(answer.id, controller);

      // Stagger API calls slightly for better UX
      setTimeout(() => {
        log(`Calling ${model.name}...`);
        
        LLMClient.callLLM(model.id, prompt, {
          onChunk: (chunk: string) => {
            setAnswers(prev => prev.map(a =>
              a.id === answer.id
                ? { ...a, content: a.content + chunk }
                : a
            ));
          },
          onComplete: () => {
            setAnswers(prev => {
              const updated = prev.map(a =>
                a.id === answer.id
                  ? { ...a, isStreaming: false }
                  : a
              );

              // Decrement remaining streams and save final comparison when all are done
              if (isAuthenticated && user) {
                remainingStreamsRef.current = Math.max(0, remainingStreamsRef.current - 1);
                if (remainingStreamsRef.current === 0) {
                  // Use the updated answers array for the saved comparison
                  HistoryService.saveComparison(user.id, {
                    prompt,
                    category,
                    models: shuffledModels.map(m => m.id),
                    answers: updated,
                    votedAnswerId: null,
                    revealed: false,
                  }).catch(err => log('Error saving history:', err));
                }
              }

              // Cleanup controller for this answer
              abortControllersRef.current.delete(answer.id);

              return updated;
            });
          },
          onError: (error: Error) => {
            log(`Error from ${model.name}:`, error.message);
            setAnswers(prev => prev.map(a =>
              a.id === answer.id
                ? { 
                    ...a, 
                    isStreaming: false,
                    error: error.message,
                    content: `Error: ${error.message}`,
                  }
                : a
            ));
            abortControllersRef.current.delete(answer.id);
          },
          signal: controller.signal,
        });
      }, index * 300);
    });

    setIsLoading(false);
  }, [models, configError, isAuthenticated, user]);

  const handleVote = useCallback((answerId: string) => {
    console.log('� Selected answer:', answerId);
    // Toggle selection - if clicking same answer, unselect it
    setSelectedAnswerId(prev => prev === answerId ? null : answerId);
  }, []);

  const handleConfirmVote = useCallback(() => {
    if (!selectedAnswerId) return;
    
    console.log('🗳️ Confirming vote for answer:', selectedAnswerId);
    setVotedAnswerId(selectedAnswerId);

    // Record vote in backend if authenticated
    if (isAuthenticated && user) {
      console.log('📤 Authenticated, recording vote to backend...');
      const votedAnswer = answers.find(a => a.id === selectedAnswerId);
      if (votedAnswer) {
        const answerIndex = answers.findIndex(a => a.id === selectedAnswerId);
        console.log('✅ Found answer at index:', answerIndex);
        
        // Find the comparison ID from history if it exists
        HistoryService.getComparisons(user.id)
          .then(comparisons => {
            console.log('📋 Got', comparisons.length, 'comparisons from history');
            // Find the most recent comparison matching this prompt
            console.debug('Searching for matching comparison', {
              currentPrompt,
              currentCategory,
              votedModelId: votedAnswer.modelId,
            });

            // Show a brief sample of recent comparisons for debugging
            console.debug('Recent comparisons (sample):', comparisons.slice(0,5).map(c => ({ id: c.id, prompt: c.prompt, category: c.category, models: c.models, createdAt: c.createdAt })));

            // Helper to normalize prompts for lenient matching
            const normalize = (s?: string) => (s || '').trim().replace(/\s+/g, ' ');

            let comparison = comparisons.find(
              c => c.prompt === currentPrompt && 
                   c.category === currentCategory &&
                   c.models.includes(votedAnswer.modelId)
            );

            // Try normalized prompt equality
            if (!comparison) {
              comparison = comparisons.find(
                c => normalize(c.prompt) === normalize(currentPrompt) && c.category === currentCategory && c.models.includes(votedAnswer.modelId)
              );
            }

            // Fallback: match by models + category (most recent)
            if (!comparison) {
              const candidates = comparisons.filter(c => c.models?.includes(votedAnswer.modelId) && c.category === currentCategory);
              if (candidates.length > 0) comparison = candidates[0];
            }

            // Fallback: match by models only
            if (!comparison) {
              const candidates = comparisons.filter(c => c.models?.includes(votedAnswer.modelId));
              if (candidates.length > 0) comparison = candidates[0];
            }

            if (comparison) {
              // Check if comparison ID is a local ID (starts with "comparison_") or backend UUID
              const isLocalId = comparison.id.startsWith('comparison_');
              
              if (isLocalId) {
                console.warn('⚠️ Comparison has local ID, saving to backend first...');
                // Save to backend first, then vote
                (async () => {
                  try {
                    const savedComparison = await HistoryService.saveComparison(user.id, {
                      prompt: comparison.prompt,
                      category: comparison.category,
                      models: comparison.models,
                      answers: comparison.answers,
                      votedAnswerId: null, // Don't send answer ID - votes are tracked separately in votes table
                      revealed: comparison.revealed,
                      notes: comparison.notes,
                    });
                    
                    // Check if successfully saved to backend
                    const isBackendId = savedComparison.id && savedComparison.id.length > 20 && !savedComparison.id.startsWith('comparison_');
                    
                    if (!isBackendId) {
                      console.error('❌ Failed to save comparison to backend. Cannot vote.');
                      log('Error: Comparison not saved to backend. Please try again.');
                      return;
                    }
                    
                    console.log('✅ Comparison saved to backend, now voting...', { comparisonId: savedComparison.id });
                    
                    // Now vote with the backend ID
                    // Use modelId (not display name) for consistency with comparisons table
                    const modelId = votedAnswer.modelId;
                    const session = AuthService.getCurrentSession();
                    const headers: HeadersInit = {
                      'Content-Type': 'application/json',
                    };
                    if (session?.token) {
                      headers['Authorization'] = `Bearer ${session.token}`;
                    }
                    
                    const voteResponse = await fetch('/api/votes', {
                      method: 'POST',
                      headers,
                      body: JSON.stringify({
                        comparisonId: savedComparison.id,
                        answerIndex,
                        modelName: modelId,
                        category: currentCategory,
                      }),
                      credentials: 'include',
                    });
                    
                    console.log('✅ Vote response status:', voteResponse.status);
                    const voteBody = await voteResponse.json().catch(() => ({ error: 'Failed to parse response' }));
                    console.log('📊 Vote response body:', voteBody);
                    
                    if (!voteResponse.ok) {
                      if (voteBody.error === 'You already voted on this comparison') {
                        console.log('ℹ️ You have already voted on this comparison');
                        log('You have already voted on this comparison');
                      } else {
                        console.error('❌ Vote failed:', voteBody);
                        log('Error recording vote:', voteBody);
                      }
                    } else {
                      console.log('✅ Vote recorded successfully!');
                    }
                  } catch (err) {
                    console.error('❌ Error saving comparison or voting:', err);
                    log('Error saving comparison or voting:', err);
                  }
                })();
              } else {
                // Backend UUID, proceed with vote
                console.log('🎯 Found matching comparison with backend ID, sending vote...');
                
                // Use modelId (not display name) for consistency with comparisons table
                const modelId = votedAnswer.modelId;
                
                const session = AuthService.getCurrentSession();
                const headers: HeadersInit = {
                  'Content-Type': 'application/json',
                };
                if (session?.token) {
                  headers['Authorization'] = `Bearer ${session.token}`;
                }

                // Call backend to record vote
                console.debug('Posting vote to /api/votes', { comparisonId: comparison.id, answerIndex, modelName: modelId, category: currentCategory });
                fetch('/api/votes', {
                  method: 'POST',
                  headers,
                  body: JSON.stringify({
                    comparisonId: comparison.id,
                    answerIndex,
                    modelName: modelId,
                    category: currentCategory,
                  }),
                  credentials: 'include',
                })
                .then(async res => {
                  console.log('✅ Vote response status:', res.status);
                  let body;
                  try { body = await res.json(); } catch (e) { body = await res.text(); }
                  console.log('📊 Vote response body:', body);
                  if (!res.ok) {
                    if (body.error === 'You already voted on this comparison') {
                      console.log('ℹ️ You have already voted on this comparison');
                      log('You have already voted on this comparison');
                    } else {
                      console.error('❌ Vote failed:', body);
                      log('Error recording vote:', body);
                    }
                  } else {
                    console.log('✅ Vote recorded successfully!');
                  }
                  return body;
                })
                .catch(err => {
                  console.error('❌ Error recording vote:', err);
                  log('Error recording vote:', err);
                });
              }
            } else {
              console.warn('⚠️ No matching comparison found - comparison may not be saved yet');
              // Try to save the comparison now if it doesn't exist
              if (isAuthenticated && user) {
                console.log('💾 Attempting to save comparison before voting...');
                // Use async IIFE to handle await
                (async () => {
                  try {
                    const savedComparison = await HistoryService.saveComparison(user.id, {
                      prompt: currentPrompt,
                      category: currentCategory,
                      models: answers.map(a => a.modelId),
                      answers: answers,
                      votedAnswerId: selectedAnswerId,
                      revealed: isRevealed,
                    });
                    
                    // Check if the comparison was successfully saved to backend (has UUID format)
                    const isBackendId = savedComparison.id && savedComparison.id.length > 20 && !savedComparison.id.startsWith('comparison_');
                    
                    if (!isBackendId) {
                      console.warn('⚠️ Comparison saved locally but not to backend. Vote may fail.');
                      // Still try to vote, but log the warning
                    }
                    
                    console.log('✅ Comparison saved, retrying vote...', { comparisonId: savedComparison.id });
                    
                    // Retry vote with the saved comparison ID
                    // Use modelId (not display name) for consistency with comparisons table
                    const modelId = votedAnswer.modelId;
                    const session = AuthService.getCurrentSession();
                    const headers: HeadersInit = {
                      'Content-Type': 'application/json',
                    };
                    if (session?.token) {
                      headers['Authorization'] = `Bearer ${session.token}`;
                    }
                    
                    const voteResponse = await fetch('/api/votes', {
                      method: 'POST',
                      headers,
                      body: JSON.stringify({
                        comparisonId: savedComparison.id,
                        answerIndex,
                        modelName: modelId,
                        category: currentCategory,
                      }),
                      credentials: 'include',
                    });
                    
                    console.log('✅ Vote response status (retry):', voteResponse.status);
                    const voteBody = await voteResponse.json().catch(() => ({ error: 'Failed to parse response' }));
                    console.log('📊 Vote response body (retry):', voteBody);
                    
                    if (!voteResponse.ok) {
                      console.error('❌ Vote failed (retry):', voteBody);
                      log('Error recording vote (retry):', voteBody);
                    } else {
                      console.log('✅ Vote recorded successfully!');
                    }
                  } catch (err) {
                    console.error('❌ Error saving comparison or recording vote:', err);
                    log('Error saving comparison or recording vote:', err);
                  }
                })();
              }
            }
          })
          .catch(err => {
            console.error('❌ Error finding comparison:', err);
            log('Error finding comparison:', err);
          });
      } else {
        console.warn('⚠️ Answer not found');
      }
    } else {
      console.log('ℹ️ Not authenticated, vote saved locally only');
    }
  }, [isAuthenticated, user, selectedAnswerId, answers, currentPrompt, currentCategory]);

  const handleReveal = useCallback(() => {
    setIsRevealed(true);
  }, []);

  const handleReset = useCallback(() => {
    // Cancel all pending requests
    abortControllersRef.current.forEach(controller => controller.abort());
    abortControllersRef.current.clear();
    
    setAnswers([]);
    setSelectedAnswerId(null);
    setVotedAnswerId(null);
    setIsRevealed(false);
    setCurrentPrompt('');
  }, []);

  const showComparison = answers.length > 0;

  if (!isAuthenticated) {
    return (
      <div className="min-h-screen bg-background flex flex-col">
        <Header />
        <main className="flex-1 flex items-center justify-center p-4">
          <div className="w-full max-w-md">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="mb-8 text-center space-y-2"
            >
              <h1 className="text-3xl font-bold text-foreground">Welcome to LLM Compare</h1>
              <p className="text-muted-foreground">
                Sign up or sign in to start comparing language models and save your history.
              </p>
            </motion.div>
            <LoginSignup onSuccess={() => window.location.reload()} />
          </div>
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <Header />
      <UserHeader onViewHistory={() => setShowHistory(true)} />
      
      <main className="flex-1 container py-8 md:py-12">
        {configError && (
          <div className="mb-6 p-4 bg-destructive/10 border border-destructive/20 rounded-lg">
            <p className="text-sm text-destructive font-medium">{configError}</p>
          </div>
        )}

        <AnimatePresence mode="wait">
          {!showComparison ? (
            <motion.div
              key="input"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0, y: -20 }}
              className="space-y-8"
            >
              {/* Hero section */}
              <div className="text-center space-y-4 max-w-2xl mx-auto mb-12">
                <motion.h1 
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="text-4xl md:text-5xl font-bold tracking-tight text-foreground"
                >
                  Compare LLMs{' '}
                  <span className="text-primary">Without Bias</span>
                </motion.h1>
                <motion.p 
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.1 }}
                  className="text-lg text-muted-foreground max-w-xl mx-auto"
                >
                  Ask a question, compare answers from multiple AI models side-by-side, 
                  and vote for the best response. All in <b className='text-primary'>blind mode</b>.
                </motion.p>
              </div>

              <PromptInput
                models={models}
                onToggleModel={handleToggleModel}
                onSubmit={handleSubmit}
                isLoading={isLoading}
              />

              {/* Features hint */}
              <motion.div 
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: 0.3 }}
                className="flex items-center justify-center gap-6 text-sm text-muted-foreground mt-12"
              >
                <div className="flex items-center gap-2">
                  <span className="text-lg">🎭</span>
                  <span>Blind evaluation</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-lg">⚡</span>
                  <span>Real-time streaming</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-lg">📊</span>
                  <span>Community insights</span>
                </div>
              </motion.div>
            </motion.div>
          ) : (
            <motion.div
              key="comparison"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              className="space-y-6"
            >
              {/* Current prompt display */}
              <div className="max-w-3xl mx-auto">
                <div className="bg-card border border-border rounded-xl p-4">
                  <div className="text-xs font-medium text-muted-foreground mb-2">Your prompt</div>
                  <p className="text-foreground">{currentPrompt}</p>
                </div>
              </div>

              <ComparisonGrid
                answers={answers}
                models={models}
                isBlind={true}
                selectedAnswerId={selectedAnswerId}
                votedAnswerId={votedAnswerId}
                isRevealed={isRevealed}
                onVote={handleVote}
                onConfirmVote={handleConfirmVote}
                onReveal={handleReveal}
                onReset={handleReset}
              />

              {/* Confirm vote button */}
              {selectedAnswerId && !votedAnswerId && (
                <motion.div
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="flex justify-center pt-4"
                >
                  <Button
                    onClick={handleConfirmVote}
                    size="lg"
                    className="gap-2"
                  >
                    <Check className="h-5 w-5" />
                    Confirm Vote
                  </Button>
                </motion.div>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </main>

      {/* History Modal */}
      <AnimatePresence>
        {showHistory && (
          <HistoryView
            onClose={() => setShowHistory(false)}
          />
        )}
      </AnimatePresence>
    </div>
  );
}
