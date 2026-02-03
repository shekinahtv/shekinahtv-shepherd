import { useState } from "react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Plus, Trash2, FileText } from "lucide-react";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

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

const COMMON_TEMPLATES = [
  { name: "hello_world", description: "Simple greeting template" },
  { name: "welcome_message", description: "Welcome new contacts" },
  { name: "daily_devotion", description: "Daily scripture message" },
  { name: "event_reminder", description: "Upcoming event notification" },
  { name: "prayer_request", description: "Prayer request follow-up" },
];

const LANGUAGE_CODES = [
  { code: "en_US", label: "English (US)" },
  { code: "en_GB", label: "English (UK)" },
  { code: "ta", label: "Tamil" },
  { code: "hi", label: "Hindi" },
  { code: "es", label: "Spanish" },
  { code: "pt_BR", label: "Portuguese (Brazil)" },
  { code: "ar", label: "Arabic" },
  { code: "fr", label: "French" },
];

export function TemplateComposer({
  templateName,
  onTemplateNameChange,
  languageCode,
  onLanguageCodeChange,
  variables,
  onVariablesChange,
  disabled = false,
}: TemplateComposerProps) {
  const [showCustomTemplate, setShowCustomTemplate] = useState(false);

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

  return (
    <div className="space-y-4">
      {/* Template Name */}
      <div className="space-y-2">
        <Label htmlFor="template-name" className="text-sm font-medium">
          Template Name
        </Label>
        <div className="space-y-2">
          <Select
            value={showCustomTemplate ? "custom" : templateName}
            onValueChange={(value) => {
              if (value === "custom") {
                setShowCustomTemplate(true);
                onTemplateNameChange("");
              } else {
                setShowCustomTemplate(false);
                onTemplateNameChange(value);
              }
            }}
            disabled={disabled}
          >
            <SelectTrigger>
              <SelectValue placeholder="Select a template" />
            </SelectTrigger>
            <SelectContent>
              {COMMON_TEMPLATES.map((template) => (
                <SelectItem key={template.name} value={template.name}>
                  <div className="flex items-center gap-2">
                    <FileText className="h-4 w-4" />
                    <div>
                      <span className="font-medium">{template.name}</span>
                      <span className="text-xs text-muted-foreground ml-2">
                        — {template.description}
                      </span>
                    </div>
                  </div>
                </SelectItem>
              ))}
              <SelectItem value="custom">
                <span className="text-primary">Enter custom template name...</span>
              </SelectItem>
            </SelectContent>
          </Select>
          
          {showCustomTemplate && (
            <Input
              id="template-name"
              value={templateName}
              onChange={(e) => onTemplateNameChange(e.target.value)}
              placeholder="your_template_name"
              disabled={disabled}
              className="font-mono"
            />
          )}
        </div>
        <p className="text-xs text-muted-foreground">
          Use the exact name from your Meta Business approved templates
        </p>
      </div>

      {/* Language Code */}
      <div className="space-y-2">
        <Label htmlFor="language-code" className="text-sm font-medium">
          Language Code
        </Label>
        <Select
          value={languageCode}
          onValueChange={onLanguageCodeChange}
          disabled={disabled}
        >
          <SelectTrigger>
            <SelectValue placeholder="Select language" />
          </SelectTrigger>
          <SelectContent>
            {LANGUAGE_CODES.map((lang) => (
              <SelectItem key={lang.code} value={lang.code}>
                {lang.label} ({lang.code})
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <p className="text-xs text-muted-foreground">
          Must match the language of your approved template
        </p>
      </div>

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
          Templates must be pre-approved in your Meta Business Suite.
        </p>
      </div>
    </div>
  );
}
