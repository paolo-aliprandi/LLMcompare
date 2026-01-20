import { motion } from 'framer-motion';
import { useAuth } from '@/lib/auth-context';
import { useNavigate, useLocation } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { LogOut, History, Trophy, Home } from 'lucide-react';
import SettingsPopup from './SettingsPopup';

interface UserHeaderProps {
  onViewHistory?: () => void;
}

export function UserHeader({ onViewHistory }: UserHeaderProps) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  if (!user) return null;

  const isLeaderboard = location.pathname === '/leaderboard';

  return (
    <motion.div
      initial={{ opacity: 0, y: -10 }}
      animate={{ opacity: 1, y: 0 }}
      className="flex items-center justify-between gap-4 px-4 py-3 bg-card border-b border-border"
    >
      {/* User info */}
      <div className="flex items-center gap-3">
        <div className="w-10 h-10 rounded-full bg-primary/20 flex items-center justify-center">
          <span className="text-sm font-semibold text-primary">
            {user.username[0].toUpperCase()}
          </span>
        </div>
        <div>
          <p className="text-sm font-medium text-foreground">{user.username}</p>
          <p className="text-xs text-muted-foreground">{user.email}</p>
        </div>
      </div>

      {/* Actions */}
      <div className="flex items-center gap-2">
        <Button
          variant="ghost"
          size="sm"
          onClick={() => navigate(isLeaderboard ? '/app' : '/leaderboard')}
          className="gap-2"
        >
          {isLeaderboard ? (
            <>
              <Home className="h-4 w-4" />
              <span className="hidden sm:inline">Home</span>
            </>
          ) : (
            <>
              <Trophy className="h-4 w-4" />
              <span className="hidden sm:inline">Leaderboard</span>
            </>
          )}
        </Button>

        {onViewHistory && (
          <Button
            variant="ghost"
            size="sm"
            onClick={onViewHistory}
            className="gap-2"
          >
            <History className="h-4 w-4" />
            <span className="hidden sm:inline">History</span>
          </Button>
        )}

        <SettingsPopup />

        <Button
          variant="ghost"
          size="sm"
          onClick={() => logout()}
          className="gap-2 text-destructive hover:text-destructive"
        >
          <LogOut className="h-4 w-4" />
          <span className="hidden sm:inline">Logout</span>
        </Button>
      </div>
    </motion.div>
  );
}
