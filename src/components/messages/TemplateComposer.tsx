import { useState, useEffect } from "react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Plus, Trash2, FileText, Loader2, AlertCircle } from "lucide-react";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useWhatsAppTemplates, WhatsAppTemplate } from "@/hooks/useWhatsAppTemplates";
import { Badge } from "@/components/ui/badge";

interface TemplateVariable {
  type: "text" | "currency" | "date_time" | "image" | "document" | "video";
  value: string;
}

interface TemplateComposerProps {
  templateName: string;
  onTemplateNameChange: (name: string) => void;
  languageCode: string;
  onLanguageCodeChange: (code: string) => void;
  variables: TemplateVariable[];
  onVariablesChange: (variables: TemplateVariable[]) => void;
  disabled?: boolean;
}

export function TemplateComposer({
  templateName,
  onTemplateNameChange,
  languageCode,
  onLanguageCodeChange,
  variables,
  onVariablesChange,
  disabled = false,
}: TemplateComposerProps) {
  const { templates, templatesByName, uniqueTemplateNames, isLoading } = useWhatsAppTemplates();
  const [selectedTemplate, setSelectedTemplate] = useState<WhatsAppTemplate | null>(null);

  // Find templates for selected name
  const availableLanguages = templateName ? templatesByName[templateName] || [] : [];

  // Update selected template when name or language changes
  useEffect(() => {
    if (templateName && languageCode) {
      const template = templates.find(
        t => t.name === templateName && t.language === languageCode
      );
      setSelectedTemplate(template || null);
    } else {
      setSelectedTemplate(null);
    }
  }, [templateName, languageCode, templates]);

  // When template name changes, auto-select first available language
  const handleTemplateNameChange = (name: string) => {
    onTemplateNameChange(name);
    const templatesForName = templatesByName[name] || [];
    if (templatesForName.length > 0) {
      onLanguageCodeChange(templatesForName[0].language);
    }
  };

  const addVariable = () => {
    onVariablesChange([...variables, { type: "text", value: "" }]);
  };

  const removeVariable = (index: number) => {
    onVariablesChange(variables.filter((_, i) => i !== index));
  };

  const updateVariable = (index: number, field: keyof TemplateVariable, value: string) => {
    const updated = [...variables];
    updated[index] = { ...updated[index], [field]: value };
    onVariablesChange(updated);
  };

  const getCategoryColor = (category: string) => {
    switch (category) {
      case "marketing":
        return "bg-purple-500/10 text-purple-600 border-purple-500/30";
      case "utility":
        return "bg-blue-500/10 text-blue-600 border-blue-500/30";
      case "authentication":
        return "bg-green-500/10 text-green-600 border-green-500/30";
      default:
        return "bg-muted text-muted-foreground";
    }
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-8">
        <Loader2 className="h-6 w-6 animate-spin text-primary" />
        <span className="ml-2 text-sm text-muted-foreground">Loading templates...</span>
      </div>
    );
  }

  if (templates.length === 0) {
    return (
      <div className="text-center py-6 space-y-3">
        <AlertCircle className="h-8 w-8 text-amber-500 mx-auto" />
        <div>
          <p className="text-sm font-medium text-foreground">No Templates Found</p>
          <p className="text-xs text-muted-foreground mt-1">
            Go to Settings → WhatsApp API and click "Sync Templates from Meta" to load your approved templates.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Template Name Dropdown */}
      <div className="space-y-2">
        <Label htmlFor="template-name" className="text-sm font-medium">
          Template Name
        </Label>
        <Select
          value={templateName}
          onValueChange={handleTemplateNameChange}
          disabled={disabled}
        >
          <SelectTrigger>
            <SelectValue placeholder="Select a template" />
          </SelectTrigger>
          <SelectContent>
            {uniqueTemplateNames.map((name) => {
              const firstTemplate = templatesByName[name][0];
              return (
                <SelectItem key={name} value={name}>
                  <div className="flex items-center gap-2">
                    <FileText className="h-4 w-4" />
                    <span className="font-medium">{name}</span>
                    <Badge 
                      variant="outline" 
                      className={`text-xs ${getCategoryColor(firstTemplate.category)}`}
                    >
                      {firstTemplate.category}
                    </Badge>
                  </div>
                </SelectItem>
              );
            })}
          </SelectContent>
        </Select>
        <p className="text-xs text-muted-foreground">
          Showing {uniqueTemplateNames.length} approved templates from Meta
        </p>
      </div>

      {/* Language Code Dropdown */}
      <div className="space-y-2">
        <Label htmlFor="language-code" className="text-sm font-medium">
          Language
        </Label>
        <Select
          value={languageCode}
          onValueChange={onLanguageCodeChange}
          disabled={disabled || availableLanguages.length === 0}
        >
          <SelectTrigger>
            <SelectValue placeholder="Select language" />
          </SelectTrigger>
          <SelectContent>
            {availableLanguages.map((template) => (
              <SelectItem key={template.language} value={template.language}>
                {template.language}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        {availableLanguages.length > 1 && (
          <p className="text-xs text-muted-foreground">
            {availableLanguages.length} language versions available
          </p>
        )}
      </div>

      {/* Template Preview */}
      {selectedTemplate?.body_text && (
        <div className="space-y-2">
          <Label className="text-sm font-medium">Template Preview</Label>
          <div className="p-4 rounded-lg bg-muted/50 border border-border">
            <p className="text-sm text-foreground whitespace-pre-wrap">
              {selectedTemplate.body_text}
            </p>
          </div>
          <p className="text-xs text-muted-foreground">
            This is the template body as registered with Meta. Variables shown as {"{{1}}"}, {"{{2}}"}, etc.
          </p>
        </div>
      )}

      {/* Template Variables */}
      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <Label className="text-sm font-medium">
            Template Variables (Optional)
          </Label>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={addVariable}
            disabled={disabled}
          >
            <Plus className="h-4 w-4 mr-1" />
            Add Variable
          </Button>
        </div>
        
        {variables.length === 0 ? (
          <p className="text-xs text-muted-foreground py-2">
            No variables added. Add variables if your template has placeholders like {"{{1}}"}, {"{{2}}"}, etc.
          </p>
        ) : (
          <div className="space-y-2">
            {variables.map((variable, index) => (
              <div key={index} className="flex items-center gap-2 p-2 rounded-lg bg-muted/50">
                <span className="text-xs font-mono text-muted-foreground w-8">
                  {`{{${index + 1}}}`}
                </span>
                <Select
                  value={variable.type}
                  onValueChange={(value) => updateVariable(index, "type", value)}
                  disabled={disabled}
                >
                  <SelectTrigger className="w-32">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="text">Text</SelectItem>
                    <SelectItem value="currency">Currency</SelectItem>
                    <SelectItem value="date_time">Date/Time</SelectItem>
                    <SelectItem value="image">Image URL</SelectItem>
                    <SelectItem value="document">Document URL</SelectItem>
                    <SelectItem value="video">Video URL</SelectItem>
                  </SelectContent>
                </Select>
                <Input
                  value={variable.value}
                  onChange={(e) => updateVariable(index, "value", e.target.value)}
                  placeholder={variable.type === "text" ? "Variable value" : "URL"}
                  disabled={disabled}
                  className="flex-1"
                />
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  onClick={() => removeVariable(index)}
                  disabled={disabled}
                  className="text-destructive hover:text-destructive"
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Info Box */}
      <div className="p-3 rounded-lg bg-primary/5 border border-primary/20">
        <p className="text-xs text-muted-foreground">
          <strong className="text-foreground">About Template Messages:</strong> WhatsApp requires 
          approved template messages to initiate conversations outside the 24-hour window. 
          Only templates approved in your Meta Business Suite are shown here.
        </p>
      </div>
    </div>
  );
}
