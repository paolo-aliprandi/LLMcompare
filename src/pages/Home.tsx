import { useState } from 'react';
import { motion } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import { Header } from '@/components/Header';
import { Button } from '@/components/ui/button';
import { Zap, BarChart3, Lock, Zap as SparkIcon } from 'lucide-react';

export default function Home() {
  const navigate = useNavigate();

  return (
    <div className="min-h-screen bg-background">
      <Header />

      {/* Hero Section */}
      <section className="container py-20 md:py-32">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
          className="max-w-4xl mx-auto text-center space-y-6"
        >
          <h1 className="text-4xl md:text-6xl font-bold tracking-tight text-foreground">
            Compare LLMs <span className="text-primary">Without Bias</span>
          </h1>
          <p className="text-lg md:text-xl text-muted-foreground max-w-2xl mx-auto">
            Ask a question, get responses from multiple AI models side-by-side, and vote for the best answer — all in blind mode. No brand loyalty, just pure quality comparison.
          </p>

          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.2 }}
            className="flex flex-col sm:flex-row gap-4 justify-center pt-4"
          >
            <Button
              size="lg"
              onClick={() => navigate('/app')}
              className="gap-2 text-base h-12 px-8"
            >
              <SparkIcon className="h-5 w-5" />
              Start Comparing
            </Button>
            <Button
              size="lg"
              variant="outline"
              className="gap-2 text-base h-12 px-8"
            >
              Learn More
            </Button>
          </motion.div>
        </motion.div>
      </section>

      {/* Features Section */}
      <section className="py-20 border-t border-border bg-muted/50">
        <div className="container">
          <motion.h2
            initial={{ opacity: 0 }}
            whileInView={{ opacity: 1 }}
            className="text-3xl md:text-4xl font-bold text-center mb-12"
          >
            Why Choose BlindEval?
          </motion.h2>

          <div className="grid md:grid-cols-3 gap-8">
            <FeatureCard
              icon={<Lock className="h-8 w-8 text-primary" />}
              title="Blind Evaluation"
              description="Responses are shown as A, B, C without revealing which model created them. Vote fairly without bias."
            />
            <FeatureCard
              icon={<Zap className="h-8 w-8 text-primary" />}
              title="Real-Time Streaming"
              description="Watch responses appear in real-time as our AI partners process your questions."
            />
            <FeatureCard
              icon={<BarChart3 className="h-8 w-8 text-primary" />}
              title="Track History"
              description="Save all your comparisons, search past questions, and discover your favorite models."
            />
          </div>
        </div>
      </section>

      {/* Supported Models Section */}
      <section className="py-20">
        <div className="container max-w-2xl mx-auto text-center space-y-8">
          <h2 className="text-3xl font-bold text-foreground">Supported Models</h2>
          <div className="grid md:grid-cols-2 gap-6">
            <ModelCard name="GPT-4 Turbo" provider="OpenAI" />
            <ModelCard name="Claude 3.5 Sonnet" provider="Anthropic" />
          </div>
          <p className="text-muted-foreground">
            More models coming soon. Have a favorite? Let us know!
          </p>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-20 border-t border-border bg-muted/50">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          className="container max-w-2xl mx-auto text-center space-y-6"
        >
          <h2 className="text-3xl font-bold text-foreground">Ready to Compare?</h2>
          <p className="text-lg text-muted-foreground">
            Sign up now to start comparing language models and save your history.
          </p>
          <Button
            size="lg"
            onClick={() => navigate('/app')}
            className="gap-2 text-base h-12 px-8"
          >
            <SparkIcon className="h-5 w-5" />
            Get Started Now
          </Button>
        </motion.div>
      </section>

      {/* Footer */}
      <footer className="border-t border-border py-8">
        <div className="container text-center text-sm text-muted-foreground">
          <p>&copy; 2026 BlindEval. Compare AI models fairly.</p>
        </div>
      </footer>
    </div>
  );
}

function FeatureCard({
  icon,
  title,
  description,
}: {
  icon: React.ReactNode;
  title: string;
  description: string;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      whileInView={{ opacity: 1, y: 0 }}
      className="p-6 rounded-lg border border-border bg-card hover:bg-muted/50 transition-colors"
    >
      <div className="mb-4">{icon}</div>
      <h3 className="text-xl font-semibold mb-2 text-foreground">{title}</h3>
      <p className="text-muted-foreground">{description}</p>
    </motion.div>
  );
}

function ModelCard({ name, provider }: { name: string; provider: string }) {
  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.95 }}
      whileInView={{ opacity: 1, scale: 1 }}
      className="p-6 rounded-lg border border-border bg-card"
    >
      <h3 className="text-xl font-semibold text-foreground mb-1">{name}</h3>
      <p className="text-sm text-muted-foreground">{provider}</p>
    </motion.div>
  );
}
