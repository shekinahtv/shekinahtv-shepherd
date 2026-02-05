 import { useState, useEffect } from "react";
 import { Loader2 } from "lucide-react";
 import { Button } from "@/components/ui/button";
 import { Input } from "@/components/ui/input";
 import { Label } from "@/components/ui/label";
 import { Textarea } from "@/components/ui/textarea";
 import { Checkbox } from "@/components/ui/checkbox";
 import {
   Dialog,
   DialogContent,
   DialogDescription,
   DialogHeader,
   DialogTitle,
   DialogFooter,
 } from "@/components/ui/dialog";
 import { Switch } from "@/components/ui/switch";
 import { Contact } from "@/hooks/useContacts";
 import { useGroups, Group } from "@/hooks/useGroups";
 
 interface ContactEditDialogProps {
   open: boolean;
   onOpenChange: (open: boolean) => void;
   contact: Contact | null;
   onSave: (data: {
     id?: string;
     name: string;
     phone: string;
     notes: string;
     active: boolean;
     groupIds: string[];
   }) => Promise<void>;
   isLoading?: boolean;
 }
 
 export function ContactEditDialog({
   open,
   onOpenChange,
   contact,
   onSave,
   isLoading,
 }: ContactEditDialogProps) {
   const { groups, getContactGroups } = useGroups();
   const [formData, setFormData] = useState({
     name: "",
     phone: "",
     notes: "",
     active: true,
     groupIds: [] as string[],
   });
 
   useEffect(() => {
     if (contact) {
       const contactGroups = getContactGroups(contact.id);
       setFormData({
         name: contact.name,
         phone: contact.phone,
         notes: contact.notes || "",
         active: contact.active,
         groupIds: contactGroups.map((g) => g.id),
       });
     } else {
       setFormData({
         name: "",
         phone: "",
         notes: "",
         active: true,
         groupIds: [],
       });
     }
   }, [contact, open]);
 
   const handleGroupToggle = (groupId: string) => {
     setFormData((prev) => ({
       ...prev,
       groupIds: prev.groupIds.includes(groupId)
         ? prev.groupIds.filter((id) => id !== groupId)
         : [...prev.groupIds, groupId],
     }));
   };
 
   const handleSubmit = async () => {
     await onSave({
       id: contact?.id,
       ...formData,
     });
   };
 
   return (
     <Dialog open={open} onOpenChange={onOpenChange}>
       <DialogContent className="max-w-lg">
         <DialogHeader>
           <DialogTitle>{contact ? "Edit Contact" : "Add New Contact"}</DialogTitle>
           <DialogDescription>
             {contact ? "Update contact details and group memberships" : "Add a contact with country code (e.g., +91 for India)"}
           </DialogDescription>
         </DialogHeader>
         <div className="space-y-4 py-4 max-h-[60vh] overflow-y-auto">
           <div className="space-y-2">
             <Label htmlFor="name">Name</Label>
             <Input
               id="name"
               placeholder="John Doe"
               value={formData.name}
               onChange={(e) => setFormData({ ...formData, name: e.target.value })}
             />
           </div>
           <div className="space-y-2">
             <Label htmlFor="phone">Phone (with country code)</Label>
             <Input
               id="phone"
               placeholder="+91 98765 43210"
               value={formData.phone}
               onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
               disabled={!!contact}
             />
             {contact && (
               <p className="text-xs text-muted-foreground">Phone number cannot be changed</p>
             )}
           </div>
 
           <div className="space-y-2">
             <Label>Groups</Label>
             <div className="border rounded-lg p-3 space-y-2 max-h-40 overflow-y-auto">
               {groups.length === 0 ? (
                 <p className="text-sm text-muted-foreground">No groups available. Create groups first.</p>
               ) : (
                 groups.map((group) => (
                   <div key={group.id} className="flex items-center gap-3">
                     <Checkbox
                       id={`group-${group.id}`}
                       checked={formData.groupIds.includes(group.id)}
                       onCheckedChange={() => handleGroupToggle(group.id)}
                     />
                     <label
                       htmlFor={`group-${group.id}`}
                       className="flex items-center gap-2 text-sm cursor-pointer flex-1"
                     >
                       <div
                         className="h-3 w-3 rounded-full"
                         style={{ backgroundColor: group.color }}
                       />
                       {group.group_name}
                     </label>
                   </div>
                 ))
               )}
             </div>
           </div>
 
           <div className="space-y-2">
             <Label htmlFor="notes">Notes</Label>
             <Textarea
               id="notes"
               placeholder="Add any notes about this contact..."
               value={formData.notes}
               onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
               rows={3}
             />
           </div>
 
           <div className="flex items-center justify-between">
             <div>
               <Label htmlFor="active">Active Status</Label>
               <p className="text-xs text-muted-foreground">Inactive contacts won't receive messages</p>
             </div>
             <Switch
               id="active"
               checked={formData.active}
               onCheckedChange={(checked) => setFormData({ ...formData, active: checked })}
             />
           </div>
         </div>
         <DialogFooter>
           <Button variant="outline" onClick={() => onOpenChange(false)}>
             Cancel
           </Button>
           <Button
             onClick={handleSubmit}
             disabled={isLoading || !formData.phone.trim()}
             className="gradient-flame text-white"
           >
             {isLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
             {contact ? "Save Changes" : "Add Contact"}
           </Button>
         </DialogFooter>
       </DialogContent>
     </Dialog>
   );
 }