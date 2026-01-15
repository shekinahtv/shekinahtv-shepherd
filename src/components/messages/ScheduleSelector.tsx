import { useState } from "react";
import { Calendar, Clock, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { Calendar as CalendarComponent } from "@/components/ui/calendar";
import { cn } from "@/lib/utils";
import { format, addDays, setHours, setMinutes, isBefore, startOfDay } from "date-fns";

interface ScheduleSelectorProps {
  scheduledFor: Date | null;
  onScheduleChange: (date: Date | null) => void;
  disabled?: boolean;
}

const QUICK_TIMES = [
  { label: "6:00 AM", hours: 6, minutes: 0 },
  { label: "9:00 AM", hours: 9, minutes: 0 },
  { label: "12:00 PM", hours: 12, minutes: 0 },
  { label: "6:00 PM", hours: 18, minutes: 0 },
  { label: "9:00 PM", hours: 21, minutes: 0 },
];

export function ScheduleSelector({
  scheduledFor,
  onScheduleChange,
  disabled,
}: ScheduleSelectorProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [selectedDate, setSelectedDate] = useState<Date | undefined>(
    scheduledFor || undefined
  );
  const [selectedTime, setSelectedTime] = useState(
    scheduledFor ? format(scheduledFor, "HH:mm") : "09:00"
  );

  const handleDateSelect = (date: Date | undefined) => {
    setSelectedDate(date);
  };

  const handleTimeChange = (time: string) => {
    setSelectedTime(time);
  };

  const handleQuickTime = (hours: number, minutes: number) => {
    const newTime = `${hours.toString().padStart(2, "0")}:${minutes.toString().padStart(2, "0")}`;
    setSelectedTime(newTime);
  };

  const handleConfirm = () => {
    if (!selectedDate) return;

    const [hours, minutes] = selectedTime.split(":").map(Number);
    const scheduledDate = setMinutes(setHours(selectedDate, hours), minutes);

    // Validate future date
    if (isBefore(scheduledDate, new Date())) {
      return;
    }

    onScheduleChange(scheduledDate);
    setIsOpen(false);
  };

  const handleClear = () => {
    onScheduleChange(null);
    setSelectedDate(undefined);
    setSelectedTime("09:00");
  };

  const handleQuickSchedule = (days: number) => {
    const date = addDays(new Date(), days);
    setSelectedDate(date);
  };

  return (
    <div className="space-y-2">
      <div className="flex items-center gap-2 text-sm font-medium text-foreground">
        <Clock className="h-4 w-4" />
        <span>Schedule Message</span>
      </div>

      {scheduledFor ? (
        <div className="flex items-center justify-between p-3 rounded-lg border border-primary/30 bg-primary/5">
          <div className="flex items-center gap-2">
            <Calendar className="h-4 w-4 text-primary" />
            <span className="text-sm font-medium">
              Scheduled for {format(scheduledFor, "EEEE, MMMM d, yyyy")}
            </span>
            <Badge variant="outline" className="text-xs">
              {format(scheduledFor, "h:mm a")}
            </Badge>
          </div>
          <Button
            variant="ghost"
            size="icon"
            onClick={handleClear}
            disabled={disabled}
            className="h-8 w-8"
          >
            <X className="h-4 w-4" />
          </Button>
        </div>
      ) : (
        <Popover open={isOpen} onOpenChange={setIsOpen}>
          <PopoverTrigger asChild>
            <Button
              variant="outline"
              className="w-full justify-start text-left font-normal"
              disabled={disabled}
            >
              <Calendar className="h-4 w-4 mr-2" />
              <span className="text-muted-foreground">
                Send now or schedule for later...
              </span>
            </Button>
          </PopoverTrigger>
          <PopoverContent className="w-auto p-0" align="start">
            <div className="p-3 border-b border-border">
              <p className="text-sm font-medium mb-2">Quick Schedule</p>
              <div className="flex gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => handleQuickSchedule(0)}
                  className="text-xs"
                >
                  Today
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => handleQuickSchedule(1)}
                  className="text-xs"
                >
                  Tomorrow
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => handleQuickSchedule(7)}
                  className="text-xs"
                >
                  Next Week
                </Button>
              </div>
            </div>

            <CalendarComponent
              mode="single"
              selected={selectedDate}
              onSelect={handleDateSelect}
              disabled={(date) => isBefore(startOfDay(date), startOfDay(new Date()))}
              className="rounded-md border-0"
            />

            <div className="p-3 border-t border-border">
              <p className="text-sm font-medium mb-2">Select Time</p>
              <div className="flex flex-wrap gap-2 mb-3">
                {QUICK_TIMES.map((time) => (
                  <Button
                    key={time.label}
                    variant={
                      selectedTime ===
                      `${time.hours.toString().padStart(2, "0")}:${time.minutes.toString().padStart(2, "0")}`
                        ? "default"
                        : "outline"
                    }
                    size="sm"
                    onClick={() => handleQuickTime(time.hours, time.minutes)}
                    className="text-xs"
                  >
                    {time.label}
                  </Button>
                ))}
              </div>
              <div className="flex items-center gap-2">
                <Input
                  type="time"
                  value={selectedTime}
                  onChange={(e) => handleTimeChange(e.target.value)}
                  className="flex-1"
                />
                <Button
                  onClick={handleConfirm}
                  disabled={!selectedDate}
                  className="gradient-flame text-white"
                >
                  Confirm
                </Button>
              </div>
            </div>
          </PopoverContent>
        </Popover>
      )}

      <p className="text-xs text-muted-foreground">
        Scheduled messages will be sent automatically. STOPPED contacts will be excluded at
        send time.
      </p>
    </div>
  );
}
