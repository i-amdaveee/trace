import { Check, Loader2 } from "lucide-react";

type StepStatus = "done" | "current" | "waiting";

export function Stepper({ current, steps }: { current: number; steps: string[] }) {
  const stepCount = steps.length;

  return (
    <div className="flex flex-col items-center space-y-2 pt-2">
      {steps.map((label, index) => {
        const stepNumber = index + 1;
        const isCurrentStep = stepNumber === current;
        const isDoneStep = stepNumber < current;
        const status = isDoneStep ? "done" : isCurrentStep ? "current" : "waiting";

        const circleClass = {
          done: "bg-success-600",
          current: "border-brand-900",
          waiting: "border-neutral-400",
        }[status];

        return (
          <div
            key={label}
            className={`flex items-center justify-center w-full`}
          >
            <div
              className={`w-6 h-6 rounded-full ${circleClass} flex items-center justify-center`}
            >
              {isDoneStep ? (
                <Check className="w-4 h-4 fill-success-100" />
              ) : isCurrentStep && current > 0 && current <= stepCount ? (
                <Loader2 className="w-3 h-3 text-brand-900 animate-spin" />
              ) : null}
            </div>
            <span className="text-[12px] font-medium capitalize mt-1">
              {label}
            </span>
          </div>
        );
      })}
    </div>
  );
}