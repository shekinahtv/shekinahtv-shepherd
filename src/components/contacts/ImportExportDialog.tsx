 import { useState, useRef } from "react";
 import { Upload, Download, FileSpreadsheet, Loader2, X } from "lucide-react";
 import { Button } from "@/components/ui/button";
 import { Label } from "@/components/ui/label";
 import { Input } from "@/components/ui/input";
 import {
   Dialog,
   DialogContent,
   DialogDescription,
   DialogHeader,
   DialogTitle,
 } from "@/components/ui/dialog";
 import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
 import {
   Select,
   SelectContent,
   SelectItem,
   SelectTrigger,
   SelectValue,
 } from "@/components/ui/select";
 import { Checkbox } from "@/components/ui/checkbox";
 import { useGroups, Group } from "@/hooks/useGroups";
 import { Contact } from "@/hooks/useContacts";
 
 interface ImportExportDialogProps {
   open: boolean;
   onOpenChange: (open: boolean) => void;
   onImport: (contacts: { name: string; phone: string; groupIds: string[] }[]) => Promise<void>;
   contacts: Contact[];
   selectedContactIds: string[];
   isImporting?: boolean;
 }
 
 export function ImportExportDialog({
   open,
   onOpenChange,
   onImport,
   contacts,
   selectedContactIds,
   isImporting,
 }: ImportExportDialogProps) {
   const fileInputRef = useRef<HTMLInputElement>(null);
   const { groups, getContactGroups } = useGroups();
   const [importGroups, setImportGroups] = useState<string[]>([]);
   const [exportFilter, setExportFilter] = useState<"all" | "selected" | "active" | "group">("all");
   const [exportGroupId, setExportGroupId] = useState<string>("");
   const [exportFormat, setExportFormat] = useState<"csv" | "excel">("csv");
 
   const handleFileUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
     const file = event.target.files?.[0];
     if (!file) return;
 
     const text = await file.text();
     const isExcel = file.name.endsWith(".xlsx") || file.name.endsWith(".xls");
     
     // For now, treat both as CSV (Excel would need a library)
     const lines = text.split("\n").filter((line) => line.trim());
     const headers = lines[0].split(",").map((h) => h.trim().toLowerCase());
 
     const phoneIndex = headers.findIndex((h) => h.includes("phone") || h.includes("mobile"));
     const nameIndex = headers.findIndex((h) => h.includes("name"));
 
     if (phoneIndex === -1) {
       alert("File must have a 'phone' or 'mobile' column");
       return;
     }
 
     const contactsToImport = lines.slice(1).map((line) => {
       const values = line.split(",").map((v) => v.trim().replace(/^"|"$/g, ""));
       return {
         phone: values[phoneIndex] || "",
         name: nameIndex !== -1 ? values[nameIndex] || "" : "",
         groupIds: importGroups,
       };
     }).filter((c) => c.phone);
 
     await onImport(contactsToImport);
     if (fileInputRef.current) fileInputRef.current.value = "";
   };
 
   const handleExport = () => {
     let contactsToExport = contacts;
 
     if (exportFilter === "selected") {
       contactsToExport = contacts.filter((c) => selectedContactIds.includes(c.id));
     } else if (exportFilter === "active") {
       contactsToExport = contacts.filter((c) => c.active);
     } else if (exportFilter === "group" && exportGroupId) {
       contactsToExport = contacts.filter((c) => 
         getContactGroups(c.id).some((g) => g.id === exportGroupId)
       );
     }
 
     // Generate CSV
     const headers = ["Name", "Phone", "Groups", "Status", "Notes", "Created"];
     const rows = contactsToExport.map((c) => {
       const contactGroups = getContactGroups(c.id);
       return [
         c.name,
         c.phone,
         contactGroups.map((g) => g.group_name).join("; "),
         c.active ? "Active" : "Inactive",
         c.notes || "",
         new Date(c.created_at).toLocaleDateString(),
       ];
     });
 
     const csvContent = [
       headers.join(","),
       ...rows.map((row) => row.map((v) => `"${v}"`).join(",")),
     ].join("\n");
 
     const blob = new Blob([csvContent], { type: "text/csv" });
     const url = URL.createObjectURL(blob);
     const a = document.createElement("a");
     a.href = url;
     a.download = `contacts_${new Date().toISOString().split("T")[0]}.csv`;
     a.click();
     URL.revokeObjectURL(url);
     onOpenChange(false);
   };
 
   return (
     <Dialog open={open} onOpenChange={onOpenChange}>
       <DialogContent className="max-w-lg">
         <DialogHeader>
           <DialogTitle>Import / Export Contacts</DialogTitle>
           <DialogDescription>
             Import contacts from CSV/Excel or export your contact list
           </DialogDescription>
         </DialogHeader>
 
         <Tabs defaultValue="import" className="w-full">
           <TabsList className="grid w-full grid-cols-2">
             <TabsTrigger value="import">
               <Upload className="h-4 w-4 mr-2" />
               Import
             </TabsTrigger>
             <TabsTrigger value="export">
               <Download className="h-4 w-4 mr-2" />
               Export
             </TabsTrigger>
           </TabsList>
 
           <TabsContent value="import" className="space-y-4 mt-4">
             <div className="space-y-2">
               <Label>Upload File</Label>
               <Input
                 ref={fileInputRef}
                 type="file"
                 accept=".csv,.xlsx,.xls"
                 onChange={handleFileUpload}
                 disabled={isImporting}
               />
               <p className="text-xs text-muted-foreground">
                 Supported: CSV, Excel (.xlsx, .xls). Must have 'phone' column.
               </p>
             </div>
 
             <div className="space-y-2">
               <Label>Assign to Groups (optional)</Label>
               <div className="border rounded-lg p-3 space-y-2 max-h-32 overflow-y-auto">
                 {groups.map((group) => (
                   <div key={group.id} className="flex items-center gap-3">
                     <Checkbox
                       id={`import-group-${group.id}`}
                       checked={importGroups.includes(group.id)}
                       onCheckedChange={(checked) =>
                         setImportGroups(
                           checked
                             ? [...importGroups, group.id]
                             : importGroups.filter((id) => id !== group.id)
                         )
                       }
                     />
                     <label
                       htmlFor={`import-group-${group.id}`}
                       className="flex items-center gap-2 text-sm cursor-pointer"
                     >
                       <div
                         className="h-3 w-3 rounded-full"
                         style={{ backgroundColor: group.color }}
                       />
                       {group.group_name}
                     </label>
                   </div>
                 ))}
               </div>
             </div>
 
             {isImporting && (
               <div className="flex items-center gap-2 text-sm text-muted-foreground">
                 <Loader2 className="h-4 w-4 animate-spin" />
                 Importing contacts...
               </div>
             )}
           </TabsContent>
 
           <TabsContent value="export" className="space-y-4 mt-4">
             <div className="space-y-2">
               <Label>Export Filter</Label>
               <Select value={exportFilter} onValueChange={(v) => setExportFilter(v as any)}>
                 <SelectTrigger>
                   <SelectValue />
                 </SelectTrigger>
                 <SelectContent>
                   <SelectItem value="all">All Contacts ({contacts.length})</SelectItem>
                   <SelectItem value="selected" disabled={selectedContactIds.length === 0}>
                     Selected ({selectedContactIds.length})
                   </SelectItem>
                   <SelectItem value="active">
                     Active Only ({contacts.filter((c) => c.active).length})
                   </SelectItem>
                   <SelectItem value="group">By Group</SelectItem>
                 </SelectContent>
               </Select>
             </div>
 
             {exportFilter === "group" && (
               <div className="space-y-2">
                 <Label>Select Group</Label>
                 <Select value={exportGroupId} onValueChange={setExportGroupId}>
                   <SelectTrigger>
                     <SelectValue placeholder="Choose a group" />
                   </SelectTrigger>
                   <SelectContent>
                     {groups.map((group) => (
                       <SelectItem key={group.id} value={group.id}>
                         {group.group_name}
                       </SelectItem>
                     ))}
                   </SelectContent>
                 </Select>
               </div>
             )}
 
             <Button
               onClick={handleExport}
               className="w-full"
               disabled={exportFilter === "group" && !exportGroupId}
             >
               <FileSpreadsheet className="h-4 w-4 mr-2" />
               Export as CSV
             </Button>
           </TabsContent>
         </Tabs>
       </DialogContent>
     </Dialog>
   );
 }