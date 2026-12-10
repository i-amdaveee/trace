"use client";

import { useState } from "react";
import { STRINGS } from "@/lib/strings";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Stepper } from "@/components/ui/stepper";

export default function RegisterPage() {
  const [step, setStep] = useState(1);
  const [values, setValues] = useState({
    productName: "",
    category: "",
    description: "",
    producerName: "",
    photo: null,
    numUnits: "",
    expiry: "",
  });

  const steps = [
    {
      title: "Product details",
      fields: [
        { name: "productName", type: "text", label: "Product name", placeholder: "e.g. Organic Coffee" },
        { name: "category", type: "select", label: "Category", options: ["Food & Beverage", "Personal Care", "Household"], placeholder: "Select category" },
        { name: "description", type: "textarea", label: "Description", placeholder: "e.g. Single origin, harvested 2024" },
        { name: "producerName", type: "text", label: "Producer name", placeholder: "e.g. Joe's Coffee Farm" },
        { name: "photo", type: "photo", label: "Photo", placeholder: "Add a photo" },
      ],
    },
    {
      title: "Units and expiry",
      fields: [
        { name: "numUnits", type: "number", label: "Number of units", placeholder: "1 to 200", helper: "How many packs are in this batch?" },
        { name: "expiry", type: "date", label: "Expiry date", helper: "Batch expires on this date" },
      ],
    },
    {
      title: "Check and register",
      fields: [],
    },
  ];

  const handleContinue = () => {
    setStep((s) => Math.min(s + 1, 3));
  };

  const handleBack = () => {
    setStep((s) => Math.max(s - 1, 1));
  };

  const currentStep = steps[step - 1];

  return (
    <section className="min-h-screen bg-surface p-4 sm:p-6">
      <div className="max-w-2xl mx-auto">
        {/* Progress bar */}
        <div className="border border-brand-700 rounded-track h-1.5 track-brand-700/20">
          <div
            className="grid-flow flow-row rounded-xl bg-brand-900 h-full w-1/3 transition-all duration-300"
            style={{ width: `${100 / 3}%` }}
          />
        </div>
        <p className="text-[12px] text-ink-600 sm:text-sm sm:mt-1">Step {step} of 3</p>

        <h2 className="font-display text-xl font-semibold mb-4">Register a batch</h2>

        <Stepper
          current={step}
          steps={["Product details", "Units and expiry", "Check and register"]}
        />

        {/* Step content */}
        <div className="mt-6">
          {step === 1 && (
            <div>
              <h3 className="font-display text-base font-medium mb-3">Product details</h3>

              <Field
                label="Product name"
               
                placeholder="e.g. Organic Coffee"
                value={values.productName}
                onChange={(e) =>
                  setValues({ ...values, productName: e.target.value })
                }
              />

              <Field
                label="Category"
               
                placeholder={values.category || "Select category"}
                value={values.category}
                onChange={(e) =>
                  setValues({ ...values, category: e.target.value })
                }
              >
                <option value="">Select category</option>
                <option value="Food & Beverage">Food & Beverage</option>
                <option value="Personal Care">Personal Care</option>
                <option value="Household">Household</option>
              </Field>

              <Field
                label="Description"
               
                placeholder="e.g. Single origin, harvested 2024"
                value={values.description}
                onChange={(e) =>
                  setValues({ ...values, description: e.target.value })
                }
              />

              <Field
                label="Producer name"
               
                placeholder="e.g. Joe's Coffee Farm"
                value={values.producerName}
                onChange={(e) =>
                  setValues({ ...values, producerName: e.target.value })
                }
              />

              <div className="mt-4">
                <label className="text-[14px] font-medium text-ink-900 mb-1">
                  Photo
                </label>
                <div
                  className="dashed border-1.5 border-brand-600 rounded-xl p-4 text-center cursor-pointer hover:bg-brand-50 transition-colors"
                  style={{ minHeight: 160 }}
                >
                  <svg
                    className="h-5 w-5 mx-auto text-brand-500"
                    viewBox="0 0 24 24"
                    fill="currentColor"
                    aria-hidden="true"
                  >
                    <path d="M19 14c0 1-1 2-2 2H7l-4 4L2 22l4-4H5c1 0 2-1 2-2V14z" />
                  </svg>
                  <span className="block ml-2">Add a photo</span>
                </div>
              </div>
            </div>
          )}

          {step === 2 && (
            <div>
              <h3 className="font-display text-base font-medium mb-3">Units and expiry</h3>

              <Field
                label="Number of units"
               
                type="number"
                min={1}
                max={200}
                placeholder="1 to 200"
                helper={values.numUnits ? `${values.numUnits} units selected` : "How many packs are in this batch?"}
                value={values.numUnits}
                onChange={(e) =>
                  setValues({ ...values, numUnits: e.target.value })
                }
              />

              <Field
                label="Expiry date"
               
                type="date"
                value={values.expiry}
                onChange={(e) =>
                  setValues({ ...values, expiry: e.target.value })
                }
                helper={values.expiry ? `Expires: ${values.expiry}` : "Batch expires on this date"}
              />
            </div>
          )}

          {step === 3 && (
            <div>
              <h3 className="font-display text-base font-medium mb-3">Check and register</h3>

              <Card>
                {/* Summary of answers */}
                <p className="font-body text-ink-600 mb-4">
                  <strong>Product name:</strong> {values.productName}
                </p>
                <p className="font-body text-ink-600 mb-2">
                  <strong>Category:</strong> {values.category || "Not selected"}
                </p>
                <p className="font-body text-ink-600 mb-2">
                  <strong>Description:</strong> {values.description || "Not provided"}
                </p>
                <p className="font-body text-ink-600 mb-2">
                  <strong>Producer name:</strong> {values.producerName || "Not provided"}
                </p>
              </Card>

              <div className="mt-4">
                <Button variant="primary" onClick={handleContinue}>
                  Register batch
                </Button>
                <Button variant="ghost" onClick={handleBack}>
                  Back
                </Button>
              </div>
            </div>
          )}

          {/* Success screen after register */}
          {step === 4 && (
            <div className="bg-success-10 border border-success/20 rounded-2xl p-8 text-center">
              <div className="w-20 h-20 mx-auto rounded-full bg-success-100">
                <svg
                  className="w-8 h-8 text-success-600"
                  viewBox="0 0 24 24"
                  fill="currentColor"
                  aria-hidden="true"
                >
                  <path d="M12 2L2 7l10 5 10-5-10-5z" />
                  <path d="M2 17l10 5 10-5H2z" />
                </svg>
              </div>
              <h1 className="font-display text-2xl font-bold mb-2">Batch registered</h1>
              <p className="font-body text-ink-600 mb-6">
                Download your QR sheet now. For safety, the codes are not saved anywhere else.
              </p>
              <div className="grid grid-cols-2 gap-4">
                <Button variant="accent" className="justify-center">
                  <svg
                    className="h-5 w-5 mr-2"
                    viewBox="0 0 24 24"
                    fill="currentColor"
                    aria-hidden="true"
                  >
                    <path d="M21 15v5a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V15M12 3v3l4 4v6l-4 4V7l4-4V3zm0 16v-3a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2v3M6.5 5.25L5 8.75l1.5 3.5h10l1.5-3.5H5z" />
                  </svg>
                  Download QR sheet
                </Button>
                <Button variant="secondary" className="justify-center">
                  View batch
                </Button>
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}