import * as React from "react"
import * as SelectPrimitive from "@radix-ui/react-select"
import { Check, ChevronDown, ChevronUp } from "lucide-react"
import { cn } from "@/lib/utils"

const Select = SelectPrimitive.Root

const SelectGroup = SelectPrimitive.Group

const SelectValue = SelectPrimitive.Value

const SelectTrigger = SelectPrimitive.Trigger

const SelectScrollUpButton = SelectPrimitive.ScrollUpButton

const SelectScrollDownButton = SelectPrimitive.ScrollDownButton

const SelectContent = SelectPrimitive.Content

const SelectLabel = SelectPrimitive.Label

const SelectItem = SelectPrimitive.Item

const SelectSeparator = SelectPrimitive.Separator

const SelectPortal = SelectPrimitive.Portal

type SelectProps = React.ComponentPropsWithoutRef<typeof Select>

interface SelectPropsWithClass extends SelectProps {
  className?: string
}

const SelectTriggerComponent = React.forwardRef<
  React.ElementRef<typeof SelectTrigger>,
  SelectPropsWithClass
>(({ className, children, ...props }, ref) => (
  <SelectTrigger
    ref={ref}
    className={cn(
      "flex h-10 w-full items-center justify-between rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50",
      className
    )}
    {...props}
  >
    {children}
    <SelectPrimitive.IconAsChild>
      <ChevronDown className="h-4 w-4 fill-current opacity-50" />
    </SelectPrimitive.IconAsChild>
  </SelectTrigger>
))
SelectTriggerComponent.displayName = SelectPrimitive.Trigger.displayName

const SelectContentComponent = React.forwardRef<
  React.ElementRef<typeof SelectContent>,
  React.ComponentPropsWithoutRef<typeof SelectContent>
>(({ className, children, position = "popper", ...props }, ref) => (
  <SelectPortal>
    <SelectContent
      ref={ref}
      position={position}
      className={cn(
        "relative z-50 max-h-96 min-w-[var(--radix-select-trigger-width)] overflow-hidden rounded-md border border-input bg-popover text-popover-foreground shadow-md state:(data-closed):animate-out state:(data-closed):fade-out-0 state:(data-closed):zoom-out-95 state:(data-open):animate-in state:(data-open):fade-in-8 state:(data-open):zoom-in-90 state:(data-closed):duration-200 state:(data-open):duration-100",
        className
      )}
      {...props}
    >
      <SelectScrollUpButton className="flex cursor-default items-center justify-center px-1 h-3 text-muted-foreground">
        <ChevronUp className="h-4 w-4" />
      </SelectScrollUpButton>
      {children}
      <SelectScrollDownButton className="flex cursor-default items-center justify-center px-1 h-3 text-muted-foreground">
        <ChevronDown className="h-4 w-4" />
      </SelectScrollDownButton>
    </SelectContent>
  </SelectPortal>
))
SelectContentComponent.displayName = SelectPrimitive.Content.displayName

const SelectItemComponent = React.forwardRef<
  React.ElementRef<typeof SelectItem>,
  React.ComponentPropsWithoutRef<typeof SelectItem>
>(({ className, children, ...props }, ref) => (
  <SelectItem
    ref={ref}
    className={cn(
      "relative flex w-full cursor-default select-none items-center rounded-sm px-2 py-1.5 text-sm outline-none focus:bg-accent focus:text-accent-foreground data-[disabled]:pointer-events-none data-[disabled]:opacity-50",
      className
    )}
    {...props}
  >
    <span className="absolute left-2 flex h-3.5 w-3.5 items-center justify-center">
      <SelectPrimitive.ItemIndicator>
        <Check className="h-4 w-4" />
      </SelectPrimitive.ItemIndicator>
    </span>
    {children}
  </SelectItem>
))
SelectItemComponent.displayName = SelectPrimitive.Item.displayName

export {
  Select,
  SelectGroup,
  SelectValue,
  SelectTrigger: SelectTriggerComponent,
  SelectScrollUpButton,
  SelectScrollDownButton,
  SelectContent: SelectContentComponent,
  SelectLabel,
  SelectItem: SelectItemComponent,
  SelectSeparator,
}
