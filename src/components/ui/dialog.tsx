import * as React from "react"
import { cn } from "@/utils/utils"
import { X } from "lucide-react"

export const Dialog = ({ children, open, onOpenChange }: { children: React.ReactNode, open: boolean, onOpenChange: (open: boolean) => void }) => {
  if (!open) return null
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      <div className="fixed inset-0 bg-black/80 animate-in fade-in duration-200" onClick={() => onOpenChange(false)} />
      <div className="relative z-50 w-full max-w-lg animate-in zoom-in-95 duration-200">
        {React.Children.map(children, (child) => {
          if (React.isValidElement(child)) {
            return React.cloneElement(child as React.ReactElement<any>, { onOpenChange })
          }
          return child
        })}
      </div>
    </div>
  )
}

export const DialogTrigger = ({ children }: any) => {
  return <>{children}</>
}

export const DialogContent = ({ className, children, onOpenChange }: any) => (
  <div className={cn("bg-background p-6 shadow-lg rounded-lg relative", className)}>
    <button
      onClick={() => onOpenChange(false)}
      className="absolute right-4 top-4 rounded-sm opacity-70 ring-offset-background transition-opacity hover:opacity-100 focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2 disabled:pointer-events-none data-[state=open]:bg-accent data-[state=open]:text-muted-foreground"
    >
      <X className="h-4 w-4" />
      <span className="sr-only">Close</span>
    </button>
    {children}
  </div>
)

export const DialogHeader = ({ className, ...props }: any) => (
  <div className={cn("flex flex-col space-y-1.5 text-center sm:text-left", className)} {...props} />
)

export const DialogTitle = ({ className, ...props }: any) => (
  <h2 className={cn("text-lg font-semibold leading-none tracking-tight", className)} {...props} />
)
