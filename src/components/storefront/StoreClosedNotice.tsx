import { Clock3, Store, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";

type StoreClosedNoticeProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  hoursLabel: string;
};

export function StoreClosedNotice({ open, onOpenChange, hoursLabel }: StoreClosedNoticeProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[calc(100dvh-2rem)] w-[calc(100%-2rem)] max-w-[440px] gap-0 overflow-y-auto rounded-[2rem] border-border bg-card p-0 text-card-foreground shadow-[var(--shadow-pop)]">
        <div className="h-1.5 bg-primary" aria-hidden="true" />
        <div className="px-6 pb-6 pt-8 text-center sm:px-8 sm:pb-8">
          <div className="relative mx-auto grid h-20 w-20 place-items-center rounded-full border-4 border-primary/10 bg-primary/10 text-primary">
            <Store className="h-9 w-9" strokeWidth={1.8} aria-hidden="true" />
            <span className="absolute -bottom-1 -right-1 grid h-7 w-7 place-items-center rounded-full border-4 border-card bg-primary text-primary-foreground">
              <X className="h-3 w-3 stroke-[3]" aria-hidden="true" />
            </span>
          </div>

          <DialogTitle className="mt-6 text-2xl font-extrabold tracking-tight text-card-foreground">
            Poxa, estamos fechados!
          </DialogTitle>
          <DialogDescription className="mx-auto mt-3 max-w-[340px] text-sm leading-relaxed text-muted-foreground">
            Nossa equipe está descansando agora, mas você já pode ir escolhendo o que vai pedir ;)
          </DialogDescription>

          <div className="mt-6 rounded-2xl border border-border border-l-4 border-l-primary bg-muted/45 px-4 py-4">
            <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-muted-foreground">
              Nosso horário hoje
            </p>
            <p className="mt-2 flex items-center justify-center gap-2 text-lg font-bold text-card-foreground">
              <Clock3 className="h-5 w-5 text-primary" aria-hidden="true" />
              {hoursLabel}
            </p>
          </div>

          <Button
            type="button"
            className="mt-6 h-12 w-full rounded-xl text-base font-bold"
            onClick={() => onOpenChange(false)}
          >
            Dar uma olhadinha no cardápio
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
