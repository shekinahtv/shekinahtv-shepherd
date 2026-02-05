 import { useState } from "react";
 import { Plus, Pencil, Trash2, Loader2, Users } from "lucide-react";
 import { Button } from "@/components/ui/button";
 import { Input } from "@/components/ui/input";
 import { Label } from "@/components/ui/label";
 import {
   Dialog,
   DialogContent,
   DialogDescription,
   DialogHeader,
   DialogTitle,
   DialogFooter,
 } from "@/components/ui/dialog";
 import {
   AlertDialog,
   AlertDialogAction,
   AlertDialogCancel,
   AlertDialogContent,
   AlertDialogDescription,
   AlertDialogFooter,
   AlertDialogHeader,
   AlertDialogTitle,
 } from "@/components/ui/alert-dialog";
 import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
 import { Skeleton } from "@/components/ui/skeleton";
 import { useGroups, Group } from "@/hooks/useGroups";
 
 const PRESET_COLORS = [
   "#ef4444", "#f97316", "#f59e0b", "#84cc16", "#22c55e",
   "#10b981", "#14b8a6", "#06b6d4", "#0ea5e9", "#3b82f6",
   "#6366f1", "#8b5cf6", "#a855f7", "#d946ef", "#ec4899",
   "#f43f5e", "#6b7280", "#374151",
 ];
 
 export default function Groups() {
   const { groups, isLoading, addGroup, updateGroup, deleteGroup, getGroupContactIds } = useGroups();
   const [dialogOpen, setDialogOpen] = useState(false);
   const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
   const [editingGroup, setEditingGroup] = useState<Group | null>(null);
   const [groupToDelete, setGroupToDelete] = useState<Group | null>(null);
   const [formData, setFormData] = useState({ group_name: "", color: "#3b82f6", description: "" });
 
   const handleOpenAdd = () => {
     setEditingGroup(null);
     setFormData({ group_name: "", color: "#3b82f6", description: "" });
     setDialogOpen(true);
   };
 
   const handleOpenEdit = (group: Group) => {
     setEditingGroup(group);
     setFormData({
       group_name: group.group_name,
       color: group.color,
       description: group.description || "",
     });
     setDialogOpen(true);
   };
 
   const handleSave = async () => {
     if (!formData.group_name.trim()) return;
 
     if (editingGroup) {
       await updateGroup.mutateAsync({
         id: editingGroup.id,
         group_name: formData.group_name,
         color: formData.color,
         description: formData.description,
       });
     } else {
       await addGroup.mutateAsync({
         group_name: formData.group_name,
         color: formData.color,
         description: formData.description,
       });
     }
     setDialogOpen(false);
   };
 
   const handleDelete = async () => {
     if (groupToDelete) {
       await deleteGroup.mutateAsync(groupToDelete.id);
       setDeleteDialogOpen(false);
       setGroupToDelete(null);
     }
   };
 
   if (isLoading) {
     return (
       <div className="space-y-6">
         <div className="flex justify-between items-center">
           <Skeleton className="h-8 w-48" />
           <Skeleton className="h-10 w-32" />
         </div>
         <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
           {[...Array(6)].map((_, i) => (
             <Skeleton key={i} className="h-32" />
           ))}
         </div>
       </div>
     );
   }
 
   return (
     <div className="space-y-6">
       {/* Header */}
       <div className="flex items-center justify-between">
         <div>
           <h1 className="text-2xl font-bold text-foreground">Groups</h1>
           <p className="text-muted-foreground">Manage contact groups and categories</p>
         </div>
         <Button onClick={handleOpenAdd} className="gradient-flame text-white border-0">
           <Plus className="h-4 w-4 mr-2" />
           Add Group
         </Button>
       </div>
 
       {/* Groups Grid */}
       <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
         {groups.map((group) => {
           const contactCount = getGroupContactIds(group.id).length;
           return (
             <Card key={group.id} className="relative overflow-hidden">
               <div
                 className="absolute top-0 left-0 right-0 h-1"
                 style={{ backgroundColor: group.color }}
               />
               <CardHeader className="flex flex-row items-center justify-between pb-2">
                 <CardTitle className="text-lg flex items-center gap-2">
                   <div
                     className="h-3 w-3 rounded-full"
                     style={{ backgroundColor: group.color }}
                   />
                   {group.group_name}
                 </CardTitle>
                 <div className="flex gap-1">
                   <Button
                     variant="ghost"
                     size="icon"
                     className="h-8 w-8"
                     onClick={() => handleOpenEdit(group)}
                   >
                     <Pencil className="h-4 w-4" />
                   </Button>
                   <Button
                     variant="ghost"
                     size="icon"
                     className="h-8 w-8 text-destructive hover:text-destructive"
                     onClick={() => {
                       setGroupToDelete(group);
                       setDeleteDialogOpen(true);
                     }}
                   >
                     <Trash2 className="h-4 w-4" />
                   </Button>
                 </div>
               </CardHeader>
               <CardContent>
                 <div className="flex items-center gap-2 text-muted-foreground">
                   <Users className="h-4 w-4" />
                   <span className="text-sm">{contactCount} contacts</span>
                 </div>
                 {group.description && (
                   <p className="text-sm text-muted-foreground mt-2 line-clamp-2">
                     {group.description}
                   </p>
                 )}
               </CardContent>
             </Card>
           );
         })}
 
         {groups.length === 0 && (
           <div className="col-span-full text-center py-12 text-muted-foreground">
             No groups yet. Create your first group to organize contacts.
           </div>
         )}
       </div>
 
       {/* Add/Edit Dialog */}
       <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
         <DialogContent>
           <DialogHeader>
             <DialogTitle>{editingGroup ? "Edit Group" : "Add New Group"}</DialogTitle>
             <DialogDescription>
               {editingGroup ? "Update group details" : "Create a new group to organize contacts"}
             </DialogDescription>
           </DialogHeader>
           <div className="space-y-4 py-4">
             <div className="space-y-2">
               <Label htmlFor="group_name">Group Name</Label>
               <Input
                 id="group_name"
                 placeholder="e.g., Youth Ministry"
                 value={formData.group_name}
                 onChange={(e) => setFormData({ ...formData, group_name: e.target.value })}
               />
             </div>
             <div className="space-y-2">
               <Label>Color</Label>
               <div className="flex flex-wrap gap-2">
                 {PRESET_COLORS.map((color) => (
                   <button
                     key={color}
                     type="button"
                     className={`h-8 w-8 rounded-full border-2 transition-transform hover:scale-110 ${
                       formData.color === color ? "border-foreground scale-110" : "border-transparent"
                     }`}
                     style={{ backgroundColor: color }}
                     onClick={() => setFormData({ ...formData, color })}
                   />
                 ))}
               </div>
             </div>
             <div className="space-y-2">
               <Label htmlFor="description">Description (optional)</Label>
               <Input
                 id="description"
                 placeholder="Brief description of this group"
                 value={formData.description}
                 onChange={(e) => setFormData({ ...formData, description: e.target.value })}
               />
             </div>
           </div>
           <DialogFooter>
             <Button variant="outline" onClick={() => setDialogOpen(false)}>
               Cancel
             </Button>
             <Button
               onClick={handleSave}
               disabled={addGroup.isPending || updateGroup.isPending || !formData.group_name.trim()}
               className="gradient-flame text-white"
             >
               {(addGroup.isPending || updateGroup.isPending) && (
                 <Loader2 className="mr-2 h-4 w-4 animate-spin" />
               )}
               {editingGroup ? "Save Changes" : "Create Group"}
             </Button>
           </DialogFooter>
         </DialogContent>
       </Dialog>
 
       {/* Delete Confirmation */}
       <AlertDialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
         <AlertDialogContent>
           <AlertDialogHeader>
             <AlertDialogTitle>Delete Group</AlertDialogTitle>
             <AlertDialogDescription>
               Are you sure you want to delete "{groupToDelete?.group_name}"? This will remove the
               group from all contacts but won't delete the contacts themselves.
             </AlertDialogDescription>
           </AlertDialogHeader>
           <AlertDialogFooter>
             <AlertDialogCancel>Cancel</AlertDialogCancel>
             <AlertDialogAction
               onClick={handleDelete}
               className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
             >
               {deleteGroup.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
               Delete
             </AlertDialogAction>
           </AlertDialogFooter>
         </AlertDialogContent>
       </AlertDialog>
     </div>
   );
 }