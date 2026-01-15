import { useState } from "react";
import { BookOpen, Plus, Trash2, Languages, ChevronDown } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";
import { useTemplates, MessageTemplate } from "@/hooks/useTemplates";
import { cn } from "@/lib/utils";

interface TemplateSelectorProps {
  onSelect: (content: string) => void;
  currentMessage: string;
  disabled?: boolean;
}

const TEMPLATE_CATEGORIES = [
  { value: "devotional", label: "Daily Devotion" },
  { value: "prayer", label: "Prayer & Intercession" },
  { value: "announcement", label: "Ministry Announcement" },
  { value: "encouragement", label: "Words of Encouragement" },
  { value: "scripture", label: "Scripture Sharing" },
  { value: "general", label: "General" },
];

const LANGUAGES = [
  { value: "en", label: "English" },
  { value: "ta", label: "தமிழ் (Tamil)" },
  { value: "both", label: "Bilingual" },
];

export function TemplateSelector({
  onSelect,
  currentMessage,
  disabled,
}: TemplateSelectorProps) {
  const { templates, templatesByCategory, createTemplate, deleteTemplate, isLoading } =
    useTemplates();
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [newTemplate, setNewTemplate] = useState({
    name: "",
    content: "",
    language: "both" as "en" | "ta" | "both",
    category: "devotional",
  });
  const [openCategories, setOpenCategories] = useState<string[]>(["devotional"]);

  const handleSaveAsTemplate = () => {
    if (!currentMessage.trim()) return;
    setNewTemplate((prev) => ({ ...prev, content: currentMessage }));
    setIsCreateOpen(true);
  };

  const handleCreate = async () => {
    if (!newTemplate.name.trim() || !newTemplate.content.trim()) return;
    await createTemplate.mutateAsync(newTemplate);
    setNewTemplate({ name: "", content: "", language: "both", category: "devotional" });
    setIsCreateOpen(false);
  };

  const toggleCategory = (category: string) => {
    setOpenCategories((prev) =>
      prev.includes(category)
        ? prev.filter((c) => c !== category)
        : [...prev, category]
    );
  };

  const getLanguageLabel = (lang: string) => {
    return LANGUAGES.find((l) => l.value === lang)?.label || lang;
  };

  const getCategoryLabel = (cat: string) => {
    return TEMPLATE_CATEGORIES.find((c) => c.value === cat)?.label || cat;
  };

  return (
    <div className="space-y-3">
      {/* Template Browser */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2 text-sm font-medium text-foreground">
          <BookOpen className="h-4 w-4" />
          <span>Message Templates</span>
        </div>
        {currentMessage.trim() && (
          <Button
            variant="ghost"
            size="sm"
            onClick={handleSaveAsTemplate}
            disabled={disabled}
            className="text-xs"
          >
            <Plus className="h-3 w-3 mr-1" />
            Save as Template
          </Button>
        )}
      </div>

      {/* Template List by Category */}
      <div className="border border-border rounded-lg overflow-hidden bg-muted/30">
        {isLoading ? (
          <div className="p-4 text-center text-sm text-muted-foreground">
            Loading templates...
          </div>
        ) : templates.length === 0 ? (
          <div className="p-4 text-center">
            <p className="text-sm text-muted-foreground mb-2">
              No templates yet. Create your first ministry message template.
            </p>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setIsCreateOpen(true)}
              disabled={disabled}
            >
              <Plus className="h-4 w-4 mr-2" />
              Create Template
            </Button>
          </div>
        ) : (
          <div className="max-h-48 overflow-y-auto">
            {Object.entries(templatesByCategory).map(([category, categoryTemplates]) => (
              <Collapsible
                key={category}
                open={openCategories.includes(category)}
                onOpenChange={() => toggleCategory(category)}
              >
                <CollapsibleTrigger className="w-full flex items-center justify-between p-3 bg-muted/50 hover:bg-muted border-b border-border text-sm font-medium">
                  <span>{getCategoryLabel(category)}</span>
                  <div className="flex items-center gap-2">
                    <Badge variant="secondary" className="text-xs">
                      {categoryTemplates.length}
                    </Badge>
                    <ChevronDown
                      className={cn(
                        "h-4 w-4 transition-transform",
                        openCategories.includes(category) && "rotate-180"
                      )}
                    />
                  </div>
                </CollapsibleTrigger>
                <CollapsibleContent>
                  {categoryTemplates.map((template) => (
                    <TemplateItem
                      key={template.id}
                      template={template}
                      onSelect={onSelect}
                      onDelete={() => deleteTemplate.mutate(template.id)}
                      disabled={disabled}
                      getLanguageLabel={getLanguageLabel}
                    />
                  ))}
                </CollapsibleContent>
              </Collapsible>
            ))}
          </div>
        )}
      </div>

      {/* Create Template Dialog */}
      <Dialog open={isCreateOpen} onOpenChange={setIsCreateOpen}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>Create Message Template</DialogTitle>
            <DialogDescription>
              Save a reusable message for your ministry communications. Templates help
              maintain consistent, scripture-inspired messaging.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div>
              <label className="text-sm font-medium mb-2 block">Template Name</label>
              <Input
                placeholder="e.g., Morning Blessing"
                value={newTemplate.name}
                onChange={(e) =>
                  setNewTemplate((prev) => ({ ...prev, name: e.target.value }))
                }
              />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="text-sm font-medium mb-2 block">Category</label>
                <Select
                  value={newTemplate.category}
                  onValueChange={(value) =>
                    setNewTemplate((prev) => ({ ...prev, category: value }))
                  }
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {TEMPLATE_CATEGORIES.map((cat) => (
                      <SelectItem key={cat.value} value={cat.value}>
                        {cat.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <label className="text-sm font-medium mb-2 block">Language</label>
                <Select
                  value={newTemplate.language}
                  onValueChange={(value: "en" | "ta" | "both") =>
                    setNewTemplate((prev) => ({ ...prev, language: value }))
                  }
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {LANGUAGES.map((lang) => (
                      <SelectItem key={lang.value} value={lang.value}>
                        {lang.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div>
              <label className="text-sm font-medium mb-2 block">Message Content</label>
              <Textarea
                placeholder="Enter your message template here..."
                value={newTemplate.content}
                onChange={(e) =>
                  setNewTemplate((prev) => ({ ...prev, content: e.target.value }))
                }
                className="min-h-[120px]"
              />
              <p className="text-xs text-muted-foreground mt-1">
                {newTemplate.content.length} characters
              </p>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsCreateOpen(false)}>
              Cancel
            </Button>
            <Button
              onClick={handleCreate}
              disabled={!newTemplate.name.trim() || !newTemplate.content.trim()}
            >
              Save Template
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function TemplateItem({
  template,
  onSelect,
  onDelete,
  disabled,
  getLanguageLabel,
}: {
  template: MessageTemplate;
  onSelect: (content: string) => void;
  onDelete: () => void;
  disabled?: boolean;
  getLanguageLabel: (lang: string) => string;
}) {
  return (
    <div
      className={cn(
        "group flex items-start gap-3 p-3 border-b border-border last:border-0 hover:bg-muted/50 transition-colors",
        disabled && "opacity-50 pointer-events-none"
      )}
    >
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2 mb-1">
          <span className="font-medium text-sm truncate">{template.name}</span>
          <Badge variant="outline" className="text-xs flex items-center gap-1">
            <Languages className="h-3 w-3" />
            {getLanguageLabel(template.language)}
          </Badge>
        </div>
        <p className="text-xs text-muted-foreground line-clamp-2">{template.content}</p>
      </div>
      <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
        <Button
          variant="ghost"
          size="sm"
          onClick={() => onSelect(template.content)}
          className="h-7 text-xs"
        >
          Use
        </Button>
        <Button
          variant="ghost"
          size="icon"
          onClick={onDelete}
          className="h-7 w-7 text-destructive hover:text-destructive"
        >
          <Trash2 className="h-3 w-3" />
        </Button>
      </div>
    </div>
  );
}
