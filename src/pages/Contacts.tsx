 import { useState, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import {
  Search,
  Upload,
  Plus,
  MoreVertical,
  Phone,
  CheckCircle,
  XCircle,
   Pencil,
   Download,
   MessageSquare,
   Send,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
 import { Checkbox } from "@/components/ui/checkbox";
import { cn } from "@/lib/utils";
import { useContacts, Contact } from "@/hooks/useContacts";
 import { useGroups } from "@/hooks/useGroups";
 import { ContactEditDialog } from "@/components/contacts/ContactEditDialog";
 import { ImportExportDialog } from "@/components/contacts/ImportExportDialog";
 import { BulkActionsBar } from "@/components/contacts/BulkActionsBar";
 import { GroupFilter } from "@/components/contacts/GroupFilter";
 import { QuickChatDialog } from "@/components/contacts/QuickChatDialog";
 import { useToast } from "@/hooks/use-toast";

export default function Contacts() {
   const navigate = useNavigate();
   const { toast } = useToast();
  const [searchQuery, setSearchQuery] = useState("");
   const [groupFilters, setGroupFilters] = useState<string[]>([]);
  const [selectedContacts, setSelectedContacts] = useState<string[]>([]);
   const [editDialogOpen, setEditDialogOpen] = useState(false);
   const [importExportOpen, setImportExportOpen] = useState(false);
   const [editingContact, setEditingContact] = useState<Contact | null>(null);
   const [isBulkProcessing, setIsBulkProcessing] = useState(false);
   const [quickChatOpen, setQuickChatOpen] = useState(false);
   const [quickChatContact, setQuickChatContact] = useState<Contact | null>(null);
 
   const { contacts, isLoading, addContact, updateContact, deleteContact, importContacts } =
     useContacts();
   const {
     groups,
     contactGroups,
     isLoading: groupsLoading,
     getContactGroups,
     addContactToGroups,
     bulkAddToGroup,
     bulkRemoveFromGroup,
   } = useGroups();
 
   // Filtered contacts based on search and group filters
   const filteredContacts = useMemo(() => {
     return contacts.filter((contact) => {
       // Search filter
       const matchesSearch =
         contact.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
         contact.phone.includes(searchQuery);
 
       // Group filter
       let matchesGroup = true;
       if (groupFilters.length > 0) {
         const contactGroupIds = contactGroups
           .filter((cg) => cg.contact_id === contact.id)
           .map((cg) => cg.group_id);
         matchesGroup = groupFilters.some((gid) => contactGroupIds.includes(gid));
       }
 
       return matchesSearch && matchesGroup;
     });
   }, [contacts, searchQuery, groupFilters, contactGroups]);

  const toggleContact = (id: string) => {
    setSelectedContacts((prev) =>
      prev.includes(id) ? prev.filter((c) => c !== id) : [...prev, id]
    );
  };

  const toggleAll = () => {
    if (selectedContacts.length === filteredContacts.length) {
      setSelectedContacts([]);
    } else {
      setSelectedContacts(filteredContacts.map((c) => c.id));
    }
  };

   const handleOpenAdd = () => {
     setEditingContact(null);
     setEditDialogOpen(true);
  };

   const handleOpenEdit = (contact: Contact) => {
     setEditingContact(contact);
     setEditDialogOpen(true);
  };

   const handleSaveContact = async (data: {
     id?: string;
     name: string;
     phone: string;
     notes: string;
     active: boolean;
     groupIds: string[];
   }) => {
     try {
       if (data.id) {
         // Update existing contact
         await updateContact.mutateAsync({
           id: data.id,
           name: data.name,
           notes: data.notes,
           active: data.active,
         });
         await addContactToGroups.mutateAsync({
           contactId: data.id,
           groupIds: data.groupIds,
         });
       } else {
         // Add new contact
         const newContact = await addContact.mutateAsync({
           name: data.name,
           phone: data.phone,
           notes: data.notes,
           active: data.active,
           group_name: "General", // Legacy field, still required by DB
         });
         if (newContact && data.groupIds.length > 0) {
           await addContactToGroups.mutateAsync({
             contactId: newContact.id,
             groupIds: data.groupIds,
           });
         }
       }
       setEditDialogOpen(false);
     } catch (error) {
       console.error("Failed to save contact:", error);
     }
   };
 
   const handleImport = async (
     importedContacts: { name: string; phone: string; groupIds: string[] }[]
   ) => {
     const contactsToInsert = importedContacts.map((c) => ({
       name: c.name,
       phone: c.phone,
       group_name: "General",
       active: true,
       notes: "",
     }));
 
     const result = await importContacts.mutateAsync(contactsToInsert);

     // Assign groups to imported contacts
     if (result && importedContacts[0]?.groupIds.length > 0) {
       for (const imported of result) {
         const original = importedContacts.find((c) => c.phone === imported.phone);
         if (original && original.groupIds.length > 0) {
           await addContactToGroups.mutateAsync({
             contactId: imported.id,
             groupIds: original.groupIds,
           });
         }
       }
    }
 
     setImportExportOpen(false);
   };
 
   const handleBulkAddToGroup = async (groupId: string) => {
     setIsBulkProcessing(true);
     await bulkAddToGroup.mutateAsync({ contactIds: selectedContacts, groupId });
     setIsBulkProcessing(false);
   };

   const handleBulkRemoveFromGroup = async (groupId: string) => {
     setIsBulkProcessing(true);
     await bulkRemoveFromGroup.mutateAsync({ contactIds: selectedContacts, groupId });
     setIsBulkProcessing(false);
   };

   const handleBulkDelete = async () => {
     setIsBulkProcessing(true);
     for (const id of selectedContacts) {
       await deleteContact.mutateAsync(id);
     }
     setSelectedContacts([]);
     setIsBulkProcessing(false);
     toast({ title: `${selectedContacts.length} contacts deleted` });
   };

   const handleQuickChat = (contact: Contact) => {
     setQuickChatContact(contact);
     setQuickChatOpen(true);
   };

   const handleBulkSendMessage = () => {
     // Store selected contact IDs in sessionStorage for the Messages page to pick up
     const selectedActiveContacts = contacts.filter(
       (c) => selectedContacts.includes(c.id) && c.active
     );
     sessionStorage.setItem(
       "bulkSendContacts",
       JSON.stringify(selectedActiveContacts.map((c) => ({ id: c.id, phone: c.phone, name: c.name })))
     );
     navigate("/messages");
     toast({
       title: "Contacts loaded",
       description: `${selectedActiveContacts.length} contacts ready to message`,
     });
   };

   if (isLoading || groupsLoading) {
    return (
      <div className="space-y-6">
        <div className="flex gap-4">
          <Skeleton className="h-10 flex-1 max-w-md" />
          <Skeleton className="h-10 w-24" />
          <Skeleton className="h-10 w-32" />
        </div>
        <Skeleton className="h-96" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header Actions */}
      <div className="flex flex-col sm:flex-row gap-4 items-start sm:items-center justify-between">
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
             placeholder="Search by name or phone..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-10"
          />
        </div>
        <div className="flex gap-2">
           <GroupFilter selectedGroupIds={groupFilters} onFilterChange={setGroupFilters} />
           <Button variant="outline" size="sm" onClick={() => setImportExportOpen(true)}>
            <Upload className="h-4 w-4 mr-2" />
             Import/Export
          </Button>
           <Button
             size="sm"
             className="gradient-flame text-white border-0"
             onClick={handleOpenAdd}
           >
            <Plus className="h-4 w-4 mr-2" />
            Add Contact
          </Button>
        </div>
      </div>

       {/* Bulk Actions Bar */}
       <BulkActionsBar
         selectedCount={selectedContacts.length}
         onClear={() => setSelectedContacts([])}
         onAddToGroup={handleBulkAddToGroup}
         onRemoveFromGroup={handleBulkRemoveFromGroup}
         onDelete={handleBulkDelete}
         onSendMessage={handleBulkSendMessage}
         isProcessing={isBulkProcessing}
       />

      {/* Contacts Table */}
      <div className="rounded-xl border border-border bg-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="bg-muted/50 border-b border-border">
                <th className="text-left py-3 px-4 w-12">
                   <Checkbox
                    checked={selectedContacts.length === filteredContacts.length && filteredContacts.length > 0}
                     onCheckedChange={toggleAll}
                  />
                </th>
                <th className="text-left py-3 px-4 text-sm font-medium text-muted-foreground">Contact</th>
                 <th className="text-left py-3 px-4 text-sm font-medium text-muted-foreground">Groups</th>
                <th className="text-left py-3 px-4 text-sm font-medium text-muted-foreground">Status</th>
                <th className="text-left py-3 px-4 text-sm font-medium text-muted-foreground">Added</th>
                <th className="w-12"></th>
              </tr>
            </thead>
            <tbody>
              {filteredContacts.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-12 text-center text-muted-foreground">
                    No contacts found. Add your first contact to get started.
                  </td>
                </tr>
              ) : (
                filteredContacts.map((contact) => (
                  <tr
                    key={contact.id}
                    className={cn(
                      "border-b border-border/50 transition-colors hover:bg-muted/30",
                      selectedContacts.includes(contact.id) && "bg-primary/5"
                    )}
                  >
                     <td className="py-3 px-4" onClick={(e) => e.stopPropagation()}>
                       <Checkbox
                        checked={selectedContacts.includes(contact.id)}
                         onCheckedChange={() => toggleContact(contact.id)}
                      />
                    </td>
                    <td className="py-3 px-4">
                      <div className="flex items-center gap-3">
                        <div className="h-10 w-10 rounded-full gradient-primary flex items-center justify-center text-primary-foreground font-semibold">
                          {contact.name?.charAt(0) || "?"}
                        </div>
                        <div>
                          <p className="font-medium text-foreground">{contact.name || "Unknown"}</p>
                          <div className="flex items-center gap-2 text-sm text-muted-foreground">
                            <Phone className="h-3 w-3" />
                            {contact.phone}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className="py-3 px-4">
                       <div className="flex flex-wrap gap-1">
                         {getContactGroups(contact.id).map((group) => (
                           <Badge
                             key={group.id}
                             variant="secondary"
                             className="text-xs"
                             style={{ borderColor: group.color }}
                           >
                             <div
                               className="h-2 w-2 rounded-full mr-1"
                               style={{ backgroundColor: group.color }}
                             />
                             {group.group_name}
                           </Badge>
                         ))}
                         {getContactGroups(contact.id).length === 0 && (
                           <span className="text-xs text-muted-foreground">No groups</span>
                         )}
                       </div>
                    </td>
                    <td className="py-3 px-4">
                      {contact.active ? (
                        <span className="inline-flex items-center gap-1 text-sm text-green-600">
                          <CheckCircle className="h-4 w-4" />
                          Active
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-sm text-destructive">
                          <XCircle className="h-4 w-4" />
                          Stopped
                        </span>
                      )}
                    </td>
                    <td className="py-3 px-4 text-sm text-muted-foreground">
                      {new Date(contact.created_at).toLocaleDateString()}
                    </td>
                    <td className="py-3 px-4">
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button variant="ghost" size="icon" className="h-8 w-8">
                            <MoreVertical className="h-4 w-4" />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                           <DropdownMenuItem onClick={() => handleQuickChat(contact)}>
                             <MessageSquare className="h-4 w-4 mr-2" />
                             Quick Chat
                           </DropdownMenuItem>
                           <DropdownMenuItem onClick={() => handleOpenEdit(contact)}>
                             <Pencil className="h-4 w-4 mr-2" />
                             Edit Contact
                           </DropdownMenuItem>
                           <DropdownMenuItem
                            className="text-destructive"
                             onClick={() => deleteContact.mutateAsync(contact.id)}
                           >
                            Delete Contact
                           </DropdownMenuItem>
                         </DropdownMenuContent>
                      </DropdownMenu>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        <div className="flex items-center justify-between p-4 border-t border-border">
          <p className="text-sm text-muted-foreground">
            Showing {filteredContacts.length} of {contacts.length} contacts
          </p>
        </div>
      </div>

       {/* Edit/Add Contact Dialog */}
       <ContactEditDialog
         open={editDialogOpen}
         onOpenChange={setEditDialogOpen}
         contact={editingContact}
         onSave={handleSaveContact}
         isLoading={addContact.isPending || updateContact.isPending}
       />
 
       {/* Import/Export Dialog */}
       <ImportExportDialog
         open={importExportOpen}
         onOpenChange={setImportExportOpen}
         onImport={handleImport}
         contacts={contacts}
         selectedContactIds={selectedContacts}
         isImporting={importContacts.isPending}
       />

       {/* Quick Chat Dialog */}
       <QuickChatDialog
         open={quickChatOpen}
         onOpenChange={setQuickChatOpen}
         contact={quickChatContact}
       />
    </div>
  );
}
