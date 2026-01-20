import { motion } from 'framer-motion';
import { Category, CATEGORIES } from '@/types/llm';
import { cn } from '@/lib/utils';

interface CategorySelectorProps {
  selected: Category;
  onSelect: (category: Category) => void;
}

export function CategorySelector({ selected, onSelect }: CategorySelectorProps) {
  return (
    <div className="flex flex-wrap gap-2">
      {CATEGORIES.map((category) => (
        <motion.button
          key={category.value}
          onClick={() => onSelect(category.value)}
          whileHover={{ scale: 1.02 }}
          whileTap={{ scale: 0.98 }}
          className={cn(
            "flex items-center gap-1.5 px-3 py-1.5 rounded-full text-sm font-medium transition-all duration-200",
            selected === category.value
              ? "bg-primary text-primary-foreground"
              : "bg-muted text-muted-foreground hover:bg-muted/80 hover:text-foreground"
          )}
        >
          <span>{category.icon}</span>
          <span>{category.label}</span>
        </motion.button>
      ))}
    </div>
  );
}
