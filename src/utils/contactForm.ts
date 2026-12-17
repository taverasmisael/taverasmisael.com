import { z, type ZodError } from "zod";
import type { Language, UseTranslation } from "@/utils/i18n";

export const validReasons = ["hello", "question", "help", "work", "other"] as const;

export const contactFormScheme = z.object({
  name: z.string().min(2).max(50),
  email: z.email(),
  reason: z.enum(validReasons),
  message: z.string().min(10).max(500),
  lang: z.enum(["en", "es"]),
  nationality: z.undefined().optional(),
});

export type ContactForm = z.infer<typeof contactFormScheme>;

type ContactFormIssue = z.core.$ZodIssue;

/** Reports the input on each issue, the translated messages need it. */
export const parseContactForm = (data: unknown) => contactFormScheme.safeParse(data, { reportInput: true });

export class ContactFormError extends Error {
  errors: Partial<Record<keyof ContactForm, ContactFormIssue>>;
  zodError: ZodError;

  constructor(errors: ZodError) {
    super("ValidationError");
    this.errors = errors.issues.reduce<Partial<Record<keyof ContactForm, ContactFormIssue>>>(
      (prev, e) => ({ ...prev, [e.path[0] as keyof ContactForm]: e }),
      {},
    );
    this.zodError = errors;
  }

  getMessages<L extends Language>(t: UseTranslation<L>): Record<string, string> {
    const getMessage = (e: ContactFormIssue) => {
      switch (e.code) {
        case "invalid_format":
          return t("validation", "invalid_email");
        case "too_small":
          return t("validation", e.code, { minimum: e.minimum.toString() });
        case "invalid_value":
          return t("validation", "invalid_enum_value", { received: String(e.input) });
        case "too_big":
          return t("validation", e.code, { maximum: e.maximum.toString() });
        default:
          return t("validation", "unknown");
      }
    };

    return Object.fromEntries(Object.entries(this.errors).map(([key, e]) => [key, getMessage(e)]));
  }

  // Zod doesn't serialize the issues, but the client needs them to rebuild this error from the API response
  toJSON() {
    return { errors: this.errors, zodError: { name: this.zodError.name, issues: this.zodError.issues } };
  }

  getFirstErrorKey(): keyof ContactForm | undefined {
    return Object.keys(this.errors)[0] as keyof ContactForm;
  }
}
