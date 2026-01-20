import { motion } from 'framer-motion';
import { Switch } from '@/components/ui/switch';
import { Badge } from '@/components/ui/badge';
import { LLMModel, PROVIDER_MODELS } from '@/types/llm';
import { Select, SelectTrigger, SelectContent, SelectItem, SelectValue } from '@/components/ui/select';
import { cn } from '@/lib/utils';

interface ModelSelectorProps {
  models: LLMModel[];
  onToggle: (modelId: string) => void;
  onChangeModel?: (modelId: string, newModel: { id: string; name: string }) => void;
  minSelected?: number;
}

export function ModelSelector({ models, onToggle, minSelected = 2 }: ModelSelectorProps) {
  const enabledCount = models.filter(m => m.enabled && m.available).length;
  const canDisable = enabledCount > minSelected;

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <span className="text-sm font-medium text-foreground">Models to Compare</span>
        <Badge variant="secondary" className="text-xs">
          {enabledCount} selected
        </Badge>
      </div>
      
      <div className="flex flex-wrap gap-2">
        {models.map((model, index) => (
          <motion.div
            key={model.id}
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: index * 0.05 }}
          >
            <ModelChip
              model={model}
              onToggle={() => onToggle(model.id)}
              canDisable={canDisable}
            />
          </motion.div>
        ))}
      </div>
    </div>
  );
}

interface ModelChipProps {
  model: LLMModel;
  onToggle: () => void;
  canDisable: boolean;
}

function ModelChip({ model, onToggle, canDisable }: ModelChipProps) {
  const isDisabled = !model.available;
  const canToggle = model.available && (model.enabled ? canDisable : true);

  const providerOptions = PROVIDER_MODELS[model.provider] || [];

  return (
    <button
      onClick={() => canToggle && onToggle()}
      disabled={isDisabled}
      className={cn(
        "flex items-center gap-2 px-3 py-2 rounded-lg border transition-all duration-200",
        "text-sm font-medium",
        model.enabled && model.available
          ? "bg-primary/5 border-primary/30 text-foreground"
          : "bg-muted/50 border-border text-muted-foreground",
        isDisabled && "opacity-50 cursor-not-allowed",
        canToggle && !isDisabled && "hover:border-primary/50 cursor-pointer"
      )}
    >
      <div className={cn(
        "w-2 h-2 rounded-full transition-colors",
        model.enabled && model.available ? "bg-primary" : "bg-muted-foreground/30"
      )} />
      <div className="flex flex-col">
        <span>{model.name}</span>
        <span className="text-xs text-muted-foreground">{model.provider}</span>
      </div>
      {providerOptions.length > 0 && (
        <div onClick={(e) => e.stopPropagation()}>
          <Select
            defaultValue={model.id}
            onValueChange={(val) => {
              // Bubble event: parent component should pass onChangeModel via props if desired
              const ev = new CustomEvent('model:change', { detail: { oldId: model.id, newId: val } });
              window.dispatchEvent(ev);
            }}
          >
            <SelectTrigger className="h-8 w-86 text-sm">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {providerOptions.map(opt => (
                <SelectItem key={opt.id} value={opt.id}>{opt.name}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      )}
      {!model.available && (
        <Badge variant="outline" className="text-[10px] px-1.5 py-0">
          Soon
        </Badge>
      )}
    </button>
  );
}
