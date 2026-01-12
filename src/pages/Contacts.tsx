import { useState } from "react";
import {
  Search,
  Upload,
  Plus,
  Filter,
  MoreVertical,
  Phone,
  Mail,
  Tag,
  CheckCircle,
  XCircle,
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
import { cn } from "@/lib/utils";

interface Contact {
  id: string;
  name: string;
  phone: string;
  email?: string;
  language: string;
  tags: string[];
  optedIn: boolean;
  lastContacted?: string;
}

const mockContacts: Contact[] = [
  {
    id: "1",
    name: "Grace Okonkwo",
    phone: "+234 801 234 5678",
    email: "grace@email.com",
    language: "English",
    tags: ["Sunday Service", "Prayer Group"],
    optedIn: true,
    lastContacted: "2 days ago",
  },
  {
    id: "2",
    name: "Emmanuel Adeyemi",
    phone: "+234 802 345 6789",
    language: "Yoruba",
    tags: ["Youth Ministry"],
    optedIn: true,
    lastContacted: "1 week ago",
  },
  {
    id: "3",
    name: "Mary Nnamdi",
    phone: "+234 803 456 7890",
    email: "mary.n@email.com",
    language: "Igbo",
    tags: ["Women's Fellowship", "Choir"],
    optedIn: true,
    lastContacted: "3 days ago",
  },
  {
    id: "4",
    name: "John Mensah",
    phone: "+233 24 567 8901",
    language: "Twi",
    tags: ["International"],
    optedIn: false,
    lastContacted: "1 month ago",
  },
  {
    id: "5",
    name: "Sarah Kamau",
    phone: "+254 712 345 678",
    email: "sarah.k@email.com",
    language: "Swahili",
    tags: ["New Member", "Youth Ministry"],
    optedIn: true,
    lastContacted: "Yesterday",
  },
];

const tagColors: Record<string, string> = {
  "Sunday Service": "bg-primary/10 text-primary",
  "Prayer Group": "bg-accent/10 text-accent",
  "Youth Ministry": "bg-success/10 text-success",
  "Women's Fellowship": "bg-warning/10 text-warning",
  Choir: "bg-destructive/10 text-destructive",
  International: "bg-secondary text-secondary-foreground",
  "New Member": "bg-accent/20 text-accent",
};

export default function Contacts() {
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedContacts, setSelectedContacts] = useState<string[]>([]);

  const filteredContacts = mockContacts.filter(
    (contact) =>
      contact.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      contact.phone.includes(searchQuery)
  );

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

  return (
    <div className="space-y-6">
      {/* Header Actions */}
      <div className="flex flex-col sm:flex-row gap-4 items-start sm:items-center justify-between">
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search contacts..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-10"
          />
        </div>
        <div className="flex gap-2">
          <Button variant="outline" size="sm">
            <Filter className="h-4 w-4 mr-2" />
            Filter
          </Button>
          <Button variant="outline" size="sm">
            <Upload className="h-4 w-4 mr-2" />
            Import CSV
          </Button>
          <Button size="sm" className="gradient-flame text-white border-0">
            <Plus className="h-4 w-4 mr-2" />
            Add Contact
          </Button>
        </div>
      </div>

      {/* Selection Bar */}
      {selectedContacts.length > 0 && (
        <div className="flex items-center gap-4 p-3 rounded-lg bg-primary/5 border border-primary/20">
          <span className="text-sm font-medium text-primary">
            {selectedContacts.length} selected
          </span>
          <Button variant="outline" size="sm">
            Send Message
          </Button>
          <Button variant="outline" size="sm">
            Add Tag
          </Button>
          <Button variant="ghost" size="sm" onClick={() => setSelectedContacts([])}>
            Clear
          </Button>
        </div>
      )}

      {/* Contacts Table */}
      <div className="rounded-xl border border-border bg-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="bg-muted/50 border-b border-border">
                <th className="text-left py-3 px-4 w-12">
                  <input
                    type="checkbox"
                    checked={
                      selectedContacts.length === filteredContacts.length &&
                      filteredContacts.length > 0
                    }
                    onChange={toggleAll}
                    className="rounded border-border"
                  />
                </th>
                <th className="text-left py-3 px-4 text-sm font-medium text-muted-foreground">
                  Contact
                </th>
                <th className="text-left py-3 px-4 text-sm font-medium text-muted-foreground">
                  Language
                </th>
                <th className="text-left py-3 px-4 text-sm font-medium text-muted-foreground">
                  Tags
                </th>
                <th className="text-left py-3 px-4 text-sm font-medium text-muted-foreground">
                  Status
                </th>
                <th className="text-left py-3 px-4 text-sm font-medium text-muted-foreground">
                  Last Contact
                </th>
                <th className="w-12"></th>
              </tr>
            </thead>
            <tbody>
              {filteredContacts.map((contact) => (
                <tr
                  key={contact.id}
                  className={cn(
                    "border-b border-border/50 transition-colors hover:bg-muted/30",
                    selectedContacts.includes(contact.id) && "bg-primary/5"
                  )}
                >
                  <td className="py-3 px-4">
                    <input
                      type="checkbox"
                      checked={selectedContacts.includes(contact.id)}
                      onChange={() => toggleContact(contact.id)}
                      className="rounded border-border"
                    />
                  </td>
                  <td className="py-3 px-4">
                    <div className="flex items-center gap-3">
                      <div className="h-10 w-10 rounded-full gradient-primary flex items-center justify-center text-primary-foreground font-semibold">
                        {contact.name.charAt(0)}
                      </div>
                      <div>
                        <p className="font-medium text-foreground">{contact.name}</p>
                        <div className="flex items-center gap-2 text-sm text-muted-foreground">
                          <Phone className="h-3 w-3" />
                          {contact.phone}
                        </div>
                      </div>
                    </div>
                  </td>
                  <td className="py-3 px-4">
                    <Badge variant="secondary">{contact.language}</Badge>
                  </td>
                  <td className="py-3 px-4">
                    <div className="flex flex-wrap gap-1">
                      {contact.tags.slice(0, 2).map((tag) => (
                        <span
                          key={tag}
                          className={cn(
                            "inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium",
                            tagColors[tag] || "bg-muted text-muted-foreground"
                          )}
                        >
                          {tag}
                        </span>
                      ))}
                      {contact.tags.length > 2 && (
                        <span className="text-xs text-muted-foreground">
                          +{contact.tags.length - 2}
                        </span>
                      )}
                    </div>
                  </td>
                  <td className="py-3 px-4">
                    {contact.optedIn ? (
                      <span className="inline-flex items-center gap-1 text-sm text-success">
                        <CheckCircle className="h-4 w-4" />
                        Opted In
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 text-sm text-destructive">
                        <XCircle className="h-4 w-4" />
                        Opted Out
                      </span>
                    )}
                  </td>
                  <td className="py-3 px-4 text-sm text-muted-foreground">
                    {contact.lastContacted}
                  </td>
                  <td className="py-3 px-4">
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button variant="ghost" size="icon" className="h-8 w-8">
                          <MoreVertical className="h-4 w-4" />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        <DropdownMenuItem>View Details</DropdownMenuItem>
                        <DropdownMenuItem>Send Message</DropdownMenuItem>
                        <DropdownMenuItem>Edit Tags</DropdownMenuItem>
                        <DropdownMenuItem className="text-destructive">
                          Delete Contact
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        <div className="flex items-center justify-between p-4 border-t border-border">
          <p className="text-sm text-muted-foreground">
            Showing {filteredContacts.length} of {mockContacts.length} contacts
          </p>
          <div className="flex gap-2">
            <Button variant="outline" size="sm" disabled>
              Previous
            </Button>
            <Button variant="outline" size="sm">
              Next
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
