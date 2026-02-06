 import { useState } from "react";
 import { Tags, Trash2, X, Loader2, Send } from "lucide-react";
 import { Button } from "@/components/ui/button";
 import {
   DropdownMenu,
   DropdownMenuContent,
   DropdownMenuItem,
   DropdownMenuSub,
   DropdownMenuSubContent,
   DropdownMenuSubTrigger,
   DropdownMenuTrigger,
 } from "@/components/ui/dropdown-menu";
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
 import { useGroups } from "@/hooks/useGroups";
 
 interface BulkActionsBarProps {
   selectedCount: number;
   onClear: () => void;
   onAddToGroup: (groupId: string) => Promise<void>;
   onRemoveFromGroup: (groupId: string) => Promise<void>;
   onDelete: () => Promise<void>;
   onSendMessage?: () => void;
   isProcessing?: boolean;
 }
 
 export function BulkActionsBar({
   selectedCount,
   onClear,
   onAddToGroup,
   onRemoveFromGroup,
   onDelete,
   onSendMessage,
   isProcessing,
 }: BulkActionsBarProps) {
   const { groups } = useGroups();
   const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
 
   if (selectedCount === 0) return null;
 
   return (
     <>
       <div className="flex items-center gap-4 p-3 rounded-lg bg-primary/5 border border-primary/20">
         <span className="text-sm font-medium text-primary">
           {selectedCount} selected
         </span>
 
         <div className="flex gap-2">
           <DropdownMenu>
             <DropdownMenuTrigger asChild>
               <Button variant="outline" size="sm" disabled={isProcessing}>
                 {isProcessing ? (
                   <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                 ) : (
                   <Tags className="h-4 w-4 mr-2" />
                 )}
                 Groups
               </Button>
             </DropdownMenuTrigger>
             <DropdownMenuContent>
               <DropdownMenuSub>
                 <DropdownMenuSubTrigger>Add to group</DropdownMenuSubTrigger>
                 <DropdownMenuSubContent>
                   {groups.map((group) => (
                     <DropdownMenuItem
                       key={group.id}
                       onClick={() => onAddToGroup(group.id)}
                     >
                       <div
                         className="h-3 w-3 rounded-full mr-2"
                         style={{ backgroundColor: group.color }}
                       />
                       {group.group_name}
                     </DropdownMenuItem>
                   ))}
                 </DropdownMenuSubContent>
               </DropdownMenuSub>
               <DropdownMenuSub>
                 <DropdownMenuSubTrigger>Remove from group</DropdownMenuSubTrigger>
                 <DropdownMenuSubContent>
                   {groups.map((group) => (
                     <DropdownMenuItem
                       key={group.id}
                       onClick={() => onRemoveFromGroup(group.id)}
                     >
                       <div
                         className="h-3 w-3 rounded-full mr-2"
                         style={{ backgroundColor: group.color }}
                       />
                       {group.group_name}
                     </DropdownMenuItem>
                   ))}
                 </DropdownMenuSubContent>
               </DropdownMenuSub>
             </DropdownMenuContent>
           </DropdownMenu>
 
           {onSendMessage && (
             <Button
               variant="outline"
               size="sm"
               onClick={onSendMessage}
               disabled={isProcessing}
               className="text-primary hover:text-primary"
             >
               <Send className="h-4 w-4 mr-2" />
               Send Message
             </Button>
           )}
 
           <Button
             variant="outline"
             size="sm"
             className="text-destructive hover:text-destructive"
             onClick={() => setDeleteDialogOpen(true)}
             disabled={isProcessing}
           >
             <Trash2 className="h-4 w-4 mr-2" />
             Delete
           </Button>
         </div>
 
         <Button variant="ghost" size="sm" onClick={onClear} className="ml-auto">
           <X className="h-4 w-4 mr-1" />
           Clear
         </Button>
       </div>
 
       <AlertDialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
         <AlertDialogContent>
           <AlertDialogHeader>
             <AlertDialogTitle>Delete {selectedCount} Contacts</AlertDialogTitle>
             <AlertDialogDescription>
               Are you sure you want to delete these contacts? This action cannot be undone.
             </AlertDialogDescription>
           </AlertDialogHeader>
           <AlertDialogFooter>
             <AlertDialogCancel>Cancel</AlertDialogCancel>
             <AlertDialogAction
               onClick={async () => {
                 await onDelete();
                 setDeleteDialogOpen(false);
               }}
               className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
             >
               Delete
             </AlertDialogAction>
           </AlertDialogFooter>
         </AlertDialogContent>
       </AlertDialog>
     </>
   );
 }