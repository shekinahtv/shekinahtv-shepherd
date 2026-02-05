 import { useState } from "react";
 import { Filter, X, Check } from "lucide-react";
 import { Button } from "@/components/ui/button";
 import {
   Popover,
   PopoverContent,
   PopoverTrigger,
 } from "@/components/ui/popover";
 import { Badge } from "@/components/ui/badge";
 import { Checkbox } from "@/components/ui/checkbox";
 import { useGroups, Group } from "@/hooks/useGroups";
 
 interface GroupFilterProps {
   selectedGroupIds: string[];
   onFilterChange: (groupIds: string[]) => void;
 }
 
 export function GroupFilter({ selectedGroupIds, onFilterChange }: GroupFilterProps) {
   const { groups } = useGroups();
   const [open, setOpen] = useState(false);
 
   const handleToggle = (groupId: string) => {
     if (selectedGroupIds.includes(groupId)) {
       onFilterChange(selectedGroupIds.filter((id) => id !== groupId));
     } else {
       onFilterChange([...selectedGroupIds, groupId]);
     }
   };
 
   const clearFilters = () => {
     onFilterChange([]);
   };
 
   return (
     <div className="flex items-center gap-2">
       <Popover open={open} onOpenChange={setOpen}>
         <PopoverTrigger asChild>
           <Button variant="outline" size="sm" className="relative">
             <Filter className="h-4 w-4 mr-2" />
             Filter
             {selectedGroupIds.length > 0 && (
               <Badge
                 variant="secondary"
                 className="ml-2 h-5 w-5 p-0 flex items-center justify-center text-xs"
               >
                 {selectedGroupIds.length}
               </Badge>
             )}
           </Button>
         </PopoverTrigger>
         <PopoverContent className="w-56 p-3" align="start">
           <div className="space-y-2">
             <div className="flex items-center justify-between mb-2">
               <span className="text-sm font-medium">Filter by Groups</span>
               {selectedGroupIds.length > 0 && (
                 <Button
                   variant="ghost"
                   size="sm"
                   className="h-6 px-2 text-xs"
                   onClick={clearFilters}
                 >
                   Clear
                 </Button>
               )}
             </div>
             {groups.length === 0 ? (
               <p className="text-sm text-muted-foreground">No groups available</p>
             ) : (
               groups.map((group) => (
                 <div key={group.id} className="flex items-center gap-3">
                   <Checkbox
                     id={`filter-${group.id}`}
                     checked={selectedGroupIds.includes(group.id)}
                     onCheckedChange={() => handleToggle(group.id)}
                   />
                   <label
                     htmlFor={`filter-${group.id}`}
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
         </PopoverContent>
       </Popover>
 
       {/* Show selected group badges */}
       {selectedGroupIds.length > 0 && (
         <div className="flex flex-wrap gap-1">
           {selectedGroupIds.map((groupId) => {
             const group = groups.find((g) => g.id === groupId);
             if (!group) return null;
             return (
               <Badge
                 key={groupId}
                 variant="secondary"
                 className="flex items-center gap-1"
                 style={{ borderColor: group.color }}
               >
                 <div
                   className="h-2 w-2 rounded-full"
                   style={{ backgroundColor: group.color }}
                 />
                 {group.group_name}
                 <button
                   onClick={() => handleToggle(groupId)}
                   className="ml-1 hover:bg-muted rounded"
                 >
                   <X className="h-3 w-3" />
                 </button>
               </Badge>
             );
           })}
         </div>
       )}
     </div>
   );
 }