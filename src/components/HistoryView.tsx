import { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ComparisonHistory, Category, CATEGORIES } from '@/types/llm';
import { HistoryService } from '@/lib/history';
import { useAuth } from '@/lib/auth-context';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Trash2, Eye, X } from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';

interface HistoryViewProps {
  onClose: () => void;
  onSelectComparison?: (comparison: ComparisonHistory) => void;
}

export function HistoryView({ onClose, onSelectComparison }: HistoryViewProps) {
  const { user } = useAuth();
  const [comparisons, setComparisons] = useState<ComparisonHistory[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [selectedCategory, setSelectedCategory] = useState<Category | 'all'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!user) return;

    const loadHistory = async () => {
      try {
        setIsLoading(true);
        let results: ComparisonHistory[];

        if (searchQuery) {
          results = await HistoryService.searchComparisons(user.id, searchQuery);
        } else {
          const filters = selectedCategory !== 'all' ? { category: selectedCategory as Category } : undefined;
          results = await HistoryService.getComparisons(user.id, filters);
        }

        setComparisons(results);
        setError(null);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to load history');
      } finally {
        setIsLoading(false);
      }
    };

    loadHistory();
  }, [user, selectedCategory, searchQuery]);

  const handleDelete = async (comparisonId: string) => {
    if (!user || !window.confirm('Delete this comparison?')) return;

    try {
      await HistoryService.deleteComparison(comparisonId, user.id);
      setComparisons(prev => prev.filter(c => c.id !== comparisonId));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to delete comparison');
    }
  };

  const getCategoryLabel = (category: Category) => {
    return CATEGORIES.find(c => c.value === category)?.label || category;
  };

  const getCategoryIcon = (category: Category) => {
    return CATEGORIES.find(c => c.value === category)?.icon || '💬';
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4"
      onClick={onClose}
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        exit={{ opacity: 0, scale: 0.95 }}
        className="bg-background border border-border rounded-xl max-w-2xl w-full max-h-[80vh] overflow-hidden flex flex-col"
        onClick={e => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-border bg-card">
          <div>
            <h2 className="text-2xl font-bold text-foreground">Comparison History</h2>
            <p className="text-sm text-muted-foreground mt-1">
              {comparisons.length} comparison{comparisons.length !== 1 ? 's' : ''}
            </p>
          </div>
          <button
            onClick={onClose}
            className="text-muted-foreground hover:text-foreground transition"
          >
            <X className="h-6 w-6" />
          </button>
        </div>

        {/* Filters */}
        <div className="p-4 border-b border-border space-y-4">
          <Input
            placeholder="Search comparisons..."
            value={searchQuery}
            onChange={e => setSearchQuery(e.target.value)}
            className="w-full"
          />

          <div className="flex gap-2 overflow-x-auto pb-2">
            <button
              onClick={() => setSelectedCategory('all')}
              className={`px-4 py-2 rounded-lg text-sm font-medium whitespace-nowrap transition ${
                selectedCategory === 'all'
                  ? 'bg-primary text-primary-foreground'
                  : 'bg-muted text-muted-foreground hover:bg-muted/80'
              }`}
            >
              All
            </button>
            {CATEGORIES.map(cat => (
              <button
                key={cat.value}
                onClick={() => setSelectedCategory(cat.value)}
                className={`px-4 py-2 rounded-lg text-sm font-medium whitespace-nowrap transition flex items-center gap-2 ${
                  selectedCategory === cat.value
                    ? 'bg-primary text-primary-foreground'
                    : 'bg-muted text-muted-foreground hover:bg-muted/80'
                }`}
              >
                <span>{cat.icon}</span>
                {cat.label}
              </button>
            ))}
          </div>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-4 space-y-3">
          {error && (
            <div className="p-4 bg-destructive/10 border border-destructive/20 rounded-lg text-destructive text-sm">
              {error}
            </div>
          )}

          <AnimatePresence>
            {isLoading ? (
              <div className="flex items-center justify-center h-32">
                <p className="text-muted-foreground">Loading...</p>
              </div>
            ) : comparisons.length === 0 ? (
              <div className="flex items-center justify-center h-32">
                <p className="text-muted-foreground">
                  {searchQuery ? 'No comparisons found' : 'No comparison history yet'}
                </p>
              </div>
            ) : (
              comparisons.map((comparison, index) => (
                <motion.div
                  key={comparison.id}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  transition={{ delay: index * 0.05 }}
                  className="p-4 border border-border rounded-lg hover:bg-muted/50 transition group"
                >
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-2">
                        <span className="text-lg">{getCategoryIcon(comparison.category)}</span>
                        <Badge variant="secondary">
                          {getCategoryLabel(comparison.category)}
                        </Badge>
                        {comparison.votedAnswerId && (
                          <Badge variant="outline" className="text-xs">
                            ✓ Voted
                          </Badge>
                        )}
                        {comparison.revealed && (
                          <Badge variant="outline" className="text-xs">
                            📊 Revealed
                          </Badge>
                        )}
                      </div>
                      <p className="text-foreground font-medium mb-1 line-clamp-2">
                        {comparison.prompt}
                      </p>
                      {comparison.notes && (
                        <p className="text-sm text-muted-foreground mb-2 line-clamp-1">
                          Note: {comparison.notes}
                        </p>
                      )}
                      <div className="flex items-center gap-4 text-xs text-muted-foreground">
                        <span>{comparison.models.length} models compared</span>
                        <span>{formatDistanceToNow(new Date(comparison.createdAt), { addSuffix: true })}</span>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 opacity-0 group-hover:opacity-100 transition">
                      {onSelectComparison && (
                        <button
                          onClick={() => {
                            onSelectComparison(comparison);
                            onClose();
                          }}
                          className="p-2 hover:bg-muted rounded-lg transition"
                          title="View comparison"
                        >
                          <Eye className="h-4 w-4 text-muted-foreground" />
                        </button>
                      )}
                      <button
                        onClick={() => handleDelete(comparison.id)}
                        className="p-2 hover:bg-destructive/10 rounded-lg transition"
                        title="Delete comparison"
                      >
                        <Trash2 className="h-4 w-4 text-destructive" />
                      </button>
                    </div>
                  </div>
                </motion.div>
              ))
            )}
          </AnimatePresence>
        </div>

        {/* Footer */}
        <div className="p-4 border-t border-border bg-card">
          <Button
            variant="outline"
            className="w-full"
            onClick={onClose}
          >
            Close
          </Button>
        </div>
      </motion.div>
    </motion.div>
  );
}
