 import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
 import { supabase } from "@/integrations/supabase/client";
 import { useToast } from "@/hooks/use-toast";
 
 export interface Group {
   id: string;
   group_name: string;
   color: string;
   description: string | null;
   created_at: string;
   updated_at: string;
 }
 
 export interface ContactGroup {
   id: string;
   contact_id: string;
   group_id: string;
   created_at: string;
 }
 
 export function useGroups() {
   const { toast } = useToast();
   const queryClient = useQueryClient();
 
   const groupsQuery = useQuery({
     queryKey: ["groups"],
     queryFn: async () => {
       const { data, error } = await supabase
         .from("groups")
         .select("*")
         .order("group_name", { ascending: true });
       
       if (error) throw error;
       return data as Group[];
     },
   });
 
   const contactGroupsQuery = useQuery({
     queryKey: ["contact_groups"],
     queryFn: async () => {
       const { data, error } = await supabase
         .from("contact_groups")
         .select("*");
       
       if (error) throw error;
       return data as ContactGroup[];
     },
   });
 
   const addGroup = useMutation({
     mutationFn: async (group: { group_name: string; color: string; description?: string }) => {
       const { data, error } = await supabase
         .from("groups")
         .insert([group])
         .select()
         .single();
       
       if (error) throw error;
       return data;
     },
     onSuccess: () => {
       queryClient.invalidateQueries({ queryKey: ["groups"] });
       toast({ title: "Group created successfully" });
     },
     onError: (error: Error) => {
       toast({
         title: "Failed to create group",
         description: error.message,
         variant: "destructive",
       });
     },
   });
 
   const updateGroup = useMutation({
     mutationFn: async ({ id, ...updates }: Partial<Group> & { id: string }) => {
       const { data, error } = await supabase
         .from("groups")
         .update(updates)
         .eq("id", id)
         .select()
         .single();
       
       if (error) throw error;
       return data;
     },
     onSuccess: () => {
       queryClient.invalidateQueries({ queryKey: ["groups"] });
       toast({ title: "Group updated successfully" });
     },
     onError: (error: Error) => {
       toast({
         title: "Failed to update group",
         description: error.message,
         variant: "destructive",
       });
     },
   });
 
   const deleteGroup = useMutation({
     mutationFn: async (id: string) => {
       const { error } = await supabase
         .from("groups")
         .delete()
         .eq("id", id);
       
       if (error) throw error;
     },
     onSuccess: () => {
       queryClient.invalidateQueries({ queryKey: ["groups"] });
       queryClient.invalidateQueries({ queryKey: ["contact_groups"] });
       toast({ title: "Group deleted successfully" });
     },
     onError: (error: Error) => {
       toast({
         title: "Failed to delete group",
         description: error.message,
         variant: "destructive",
       });
     },
   });
 
   const addContactToGroups = useMutation({
     mutationFn: async ({ contactId, groupIds }: { contactId: string; groupIds: string[] }) => {
       // First remove all existing groups for this contact
       await supabase
         .from("contact_groups")
         .delete()
         .eq("contact_id", contactId);
       
       // Then add the new groups
       if (groupIds.length > 0) {
         const { error } = await supabase
           .from("contact_groups")
           .insert(groupIds.map(groupId => ({ contact_id: contactId, group_id: groupId })));
         
         if (error) throw error;
       }
     },
     onSuccess: () => {
       queryClient.invalidateQueries({ queryKey: ["contact_groups"] });
     },
     onError: (error: Error) => {
       toast({
         title: "Failed to update contact groups",
         description: error.message,
         variant: "destructive",
       });
     },
   });
 
   const bulkAddToGroup = useMutation({
     mutationFn: async ({ contactIds, groupId }: { contactIds: string[]; groupId: string }) => {
       const insertData = contactIds.map(contactId => ({ contact_id: contactId, group_id: groupId }));
       const { error } = await supabase
         .from("contact_groups")
         .upsert(insertData, { onConflict: "contact_id,group_id" });
       
       if (error) throw error;
     },
     onSuccess: () => {
       queryClient.invalidateQueries({ queryKey: ["contact_groups"] });
       toast({ title: "Contacts added to group" });
     },
     onError: (error: Error) => {
       toast({
         title: "Failed to add contacts to group",
         description: error.message,
         variant: "destructive",
       });
     },
   });
 
   const bulkRemoveFromGroup = useMutation({
     mutationFn: async ({ contactIds, groupId }: { contactIds: string[]; groupId: string }) => {
       const { error } = await supabase
         .from("contact_groups")
         .delete()
         .eq("group_id", groupId)
         .in("contact_id", contactIds);
       
       if (error) throw error;
     },
     onSuccess: () => {
       queryClient.invalidateQueries({ queryKey: ["contact_groups"] });
       toast({ title: "Contacts removed from group" });
     },
     onError: (error: Error) => {
       toast({
         title: "Failed to remove contacts from group",
         description: error.message,
         variant: "destructive",
       });
     },
   });
 
   // Helper to get groups for a specific contact
   const getContactGroups = (contactId: string): Group[] => {
     const contactGroupIds = contactGroupsQuery.data
       ?.filter(cg => cg.contact_id === contactId)
       .map(cg => cg.group_id) ?? [];
     
     return groupsQuery.data?.filter(g => contactGroupIds.includes(g.id)) ?? [];
   };
 
   // Helper to get contacts in a specific group
   const getGroupContactIds = (groupId: string): string[] => {
     return contactGroupsQuery.data
       ?.filter(cg => cg.group_id === groupId)
       .map(cg => cg.contact_id) ?? [];
   };
 
   return {
     groups: groupsQuery.data ?? [],
     contactGroups: contactGroupsQuery.data ?? [],
     isLoading: groupsQuery.isLoading || contactGroupsQuery.isLoading,
     error: groupsQuery.error || contactGroupsQuery.error,
     addGroup,
     updateGroup,
     deleteGroup,
     addContactToGroups,
     bulkAddToGroup,
     bulkRemoveFromGroup,
     getContactGroups,
     getGroupContactIds,
     refetch: () => {
       groupsQuery.refetch();
       contactGroupsQuery.refetch();
     },
   };
 }