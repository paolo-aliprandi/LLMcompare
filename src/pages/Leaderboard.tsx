import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, Trophy, TrendingUp } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Badge } from '@/components/ui/badge';
import { Header } from '@/components/Header';
import { UserHeader } from '@/components/UserHeader';
import { DEFAULT_MODELS } from '@/types/llm';

interface ModelStat {
  model_name: string;
  category: string;
  total_votes: number;
  win_count: number;
  appearances?: number;
  win_rate?: number;
  average_rating: number;
}

const CATEGORIES = ['overall', 'general', 'coding', 'reasoning', 'creative', 'analysis', 'math'];

export default function Leaderboard() {
  const navigate = useNavigate();
  const [selectedCategory, setSelectedCategory] = useState<string>('overall');
  const [leaderboard, setLeaderboard] = useState<ModelStat[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchLeaderboard = async () => {
      try {
        setLoading(true);
        setError(null);
        
        let url = '/api/votes/stats/overall';
        if (selectedCategory !== 'overall') {
          url = `/api/votes/stats/category/${selectedCategory}`;
        }

        const response = await fetch(url, {
          credentials: 'include',
        });

        if (!response.ok) {
          throw new Error(`Failed to fetch leaderboard: ${response.status}`);
        }

        const data = await response.json();
        console.debug('Leaderboard API raw response:', data);

        // Accept either an array (old /api/votes/stats response) or
        // an object wrapper like { leaderboard: [...] } (used by /api/leaderboard)
        let list: ModelStat[] = [];
        if (Array.isArray(data)) {
          list = data;
        } else if (data && Array.isArray((data as any).leaderboard)) {
          list = (data as any).leaderboard;
        }

        // Map model IDs to display names and group duplicates
        const modelMap = new Map<string, ModelStat>();
        
        list.forEach((item: ModelStat) => {
          // Find the model by ID or name
          const model = DEFAULT_MODELS.find(m => m.id === item.model_name || m.name === item.model_name);
          const displayName = model?.name || item.model_name;
          
          // Group by display name (in case we have both ID and name versions)
          if (modelMap.has(displayName)) {
            const existing = modelMap.get(displayName)!;
            existing.total_votes += item.total_votes;
            existing.win_count += item.win_count;
          } else {
            modelMap.set(displayName, {
              ...item,
              model_name: displayName,
            });
          }
        });
        
        // Calculate win rates based on total votes across all models
        const totalVotes = Array.from(modelMap.values()).reduce((sum, m) => sum + m.total_votes, 0);
        const finalList = Array.from(modelMap.values()).map(item => ({
          ...item,
          win_rate: totalVotes > 0 ? (item.total_votes / totalVotes) * 100 : (item.win_rate || 0),
        })).sort((a, b) => {
          // Sort by win_rate first, then by total_votes
          if (Math.abs(a.win_rate! - b.win_rate!) > 0.01) {
            return b.win_rate! - a.win_rate!;
          }
          return b.total_votes - a.total_votes;
        });
        
        setLeaderboard(finalList);
      } catch (err) {
        console.error('Error fetching leaderboard:', err);
        setError(err instanceof Error ? err.message : 'Failed to load leaderboard');
        setLeaderboard([]);
      } finally {
        setLoading(false);
      }
    };

    fetchLeaderboard();
  }, [selectedCategory]);

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <Header />
      <UserHeader onViewHistory={() => {}} />

      <main className="flex-1 container py-8 md:py-12 space-y-8">
        {/* Header with back button */}
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex items-center justify-between"
        >
          <div>
            <h1 className="text-4xl font-bold text-foreground flex items-center gap-3">
              <Trophy className="h-10 w-10 text-primary" />
              Model Leaderboard
            </h1>
            <p className="text-muted-foreground mt-2">Community rankings based on user votes</p>
          </div>
          
        </motion.div>

        {/* Category tabs */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.1 }}
        >
          <Tabs value={selectedCategory} onValueChange={setSelectedCategory}>
            <TabsList className="w-full grid grid-cols-4 lg:grid-cols-7">
              {CATEGORIES.map(cat => (
                <TabsTrigger key={cat} value={cat} className="capitalize">
                  {cat === 'overall' ? '🌍 Overall' : cat}
                </TabsTrigger>
              ))}
            </TabsList>
          </Tabs>
        </motion.div>

        {/* Leaderboard content */}
        {loading ? (
          <div className="flex justify-center items-center py-12">
            <div className="text-muted-foreground">Loading leaderboard...</div>
          </div>
        ) : error ? (
          <Card className="border-destructive/50 bg-destructive/10">
            <CardHeader>
              <CardTitle className="text-destructive">Error</CardTitle>
              <CardDescription>{error}</CardDescription>
            </CardHeader>
          </Card>
        ) : leaderboard.length === 0 ? (
          <Card>
            <CardHeader className="text-center">
              <CardTitle>No votes yet</CardTitle>
              <CardDescription>
                Be the first to vote! Go back to comparisons and cast your votes.
              </CardDescription>
            </CardHeader>
          </Card>
        ) : (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="space-y-4"
          >
            {leaderboard.map((model, index) => (
              <motion.div
                key={`${model.model_name}-${model.category}`}
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: index * 0.05 }}
              >
                <Card className="hover:shadow-lg transition-shadow">
                  <CardContent className="p-6">
                    <div className="flex items-center justify-between gap-4">
                      {/* Rank and name */}
                      <div className="flex items-center gap-4 flex-1">
                        <div className="flex items-center justify-center w-10 h-10 rounded-full bg-primary/10 text-primary font-bold">
                          {index + 1}
                        </div>
                        <div>
                          <p className="font-semibold text-foreground">{model.model_name}</p>
                          <p className="text-sm text-muted-foreground">
                            {model.total_votes} votes
                          </p>
                        </div>
                      </div>

                      {/* Stats */}
                      <div className="flex items-center gap-6">
                        <div className="text-right">
                          <div className="flex items-center gap-1 text-sm text-muted-foreground mb-1">
                            <TrendingUp className="h-4 w-4" />
                            Wins
                          </div>
                          <p className="text-2xl font-bold text-primary">
                            {model.win_count}
                          </p>
                        </div>
                        <div className="text-right">
                          <p className="text-sm text-muted-foreground mb-1">Win Rate</p>
                          <p className="text-2xl font-bold">
                            {model.win_rate !== undefined 
                              ? model.win_rate.toFixed(1)
                              : model.appearances && model.appearances > 0
                              ? ((model.win_count / model.appearances) * 100).toFixed(1)
                              : 0
                            }%
                          </p>
                        </div>
                        <Badge variant={index === 0 ? 'default' : 'secondary'}>
                          {index === 0 ? '👑 Leading' : `#${index + 1}`}
                        </Badge>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </motion.div>
            ))}
          </motion.div>
        )}
      </main>
    </div>
  );
}
