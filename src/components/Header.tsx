import { motion } from 'framer-motion';
import { Zap, BarChart3, History, Menu } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/lib/auth-context';
import { useNavigate } from 'react-router-dom';

export function Header() {
  const { isAuthenticated } = useAuth();
  const navigate = useNavigate();

  return (
    <motion.header
      initial={{ opacity: 0, y: -10 }}
      animate={{ opacity: 1, y: 0 }}
      className="sticky top-0 z-50 w-full border-b border-border bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60"
    >
      <div className="container flex h-16 items-center justify-between">
        <button
          onClick={() => navigate('/')}
          className="flex items-center gap-2 hover:opacity-80 transition"
        >
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary">
            <Zap className="h-5 w-5 text-primary-foreground" />
          </div>
          <span className="text-xl font-semibold tracking-tight">BlindEval</span>
        </button>

        {!isAuthenticated && (
          <>
            <nav className="hidden md:flex items-center gap-1">
              <NavButton icon={<BarChart3 className="h-4 w-4" />} label="Insights" />
              <NavButton icon={<History className="h-4 w-4" />} label="History" />
            </nav>

            <div className="flex items-center gap-2">
              <Button 
                variant="ghost" 
                size="sm" 
                className="hidden md:inline-flex text-muted-foreground"
                onClick={() => navigate('/app')}
              >
                Sign in
              </Button>
              <Button 
                size="sm" 
                className="hidden md:inline-flex"
                onClick={() => navigate('/app')}
              >
                Get Started
              </Button>
              <Button variant="ghost" size="icon" className="md:hidden">
                <Menu className="h-5 w-5" />
              </Button>
            </div>
          </>
        )}
      </div>
    </motion.header>
  );
}

function NavButton({ icon, label }: { icon: React.ReactNode; label: string }) {
  return (
    <Button variant="ghost" size="sm" className="gap-2 text-muted-foreground hover:text-foreground">
      {icon}
      {label}
    </Button>
  );
}
