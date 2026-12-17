import { For, Show, createSignal, createMemo, createStore, snapshot, untrack } from "solid-js";
import type { Language } from "@/utils/i18n";
import { parseContactForm, validReasons, ContactFormError, type ContactForm } from "@/utils/contactForm";

interface Props {
  lang: Language;
  action: string;
  localeString: {
    defaultReason: string;
    disclaimer: string;
    email: string;
    error: string;
    message: string;
    messagePlaceholder: string;
    name: string;
    reason: string;
    reasonOptions: Record<(typeof validReasons)[number], string>;
    submit: string;
    submitting: string;
    success: string;
  };
}

const baseFormControlClasses =
  "w-full rounded-md border bg-white p-4 shadow-sm focus:outline-hidden focus:ring-3 dark:bg-gray-900";
const pristineFormControlClasses = "ring-blue-100 border-blue-50 dark:border-slate-800 dark:ring-slate-700";
const errorFormControlClasses = "ring-red-100 border-red-50 dark:border-red-500 dark:ring-red-500";
const textareaClasses = `${baseFormControlClasses} resize-none scroll-m-6`;
const selectClasses = `${baseFormControlClasses} appearance-none`;
const errorFormMessageClasses = "text-xs text-red-500 dark:text-red-200 mt-1";

interface FormState {
  errors: Record<keyof ContactForm, string>;
  submitting: boolean;
  submitError: boolean;
}

const emptyErrors = {
  name: "",
  email: "",
  reason: "",
  message: "",
  lang: "",
  nationality: "",
} satisfies Record<keyof ContactForm, string>;

const emptyForm = {
  name: "",
  email: "",
  // We need to cast here because we know that the empty string is not a valid reason and we want te select to display the placeholder
  reason: "" as unknown as (typeof validReasons)[number],
  message: "",
};

export default function ContactForm(props: Props) {
  const [showSuccess, setShowSuccess] = createSignal(false);
  const [formState, setFormState] = createStore<FormState>({
    errors: { ...emptyErrors },
    submitting: false,
    submitError: false,
  });
  // The inputs are uncontrolled on purpose: Solid writes every `value` again when any other binding next to it changes,
  // which erases what the user (or the browser autofill) typed but has not committed yet.
  const [formData, setFormData] = createStore<ContactForm>({ ...emptyForm, lang: untrack(() => props.lang) });
  const showFormMessage = createMemo(() => showSuccess() || formState.submitError);
  const formMessageKey = createMemo(() => (showSuccess() ? "contact.success" : "contact.error"));

  const updateFormData = (data: Partial<ContactForm>) =>
    setFormData(s => {
      Object.assign(s, data);
    });

  const updateFormState = (state: Partial<FormState>) =>
    setFormState(s => {
      Object.assign(s, state);
    });

  const onChange = (event: Event) => {
    const input = event.currentTarget as HTMLInputElement;
    const { name, value } = input;
    updateFormData({ [name]: value });
    setFormState(s => {
      s.errors[name as keyof ContactForm] = "";
    });
    setShowSuccess(false);
  };

  const resetForm = (form: HTMLFormElement) => {
    form.reset();
    updateFormData({ ...emptyForm, lang: props.lang });
  };

  const handleSubmit = (event: SubmitEvent) => {
    event.preventDefault();
    const form = event.target as HTMLFormElement;
    if ((form.elements.namedItem("nationality") as HTMLInputElement).value !== "") {
      resetForm(form);
      return;
    }
    return void onSubmitForm(form);
  };

  const onSubmitForm = async (form: HTMLFormElement) => {
    updateFormState({ submitting: true, errors: { ...emptyErrors }, submitError: false });
    setShowSuccess(false);
    try {
      const parsedData = parseContactForm(snapshot(formData));

      if (!parsedData.success) throw new ContactFormError(parsedData.error);

      await submitContactForm(parsedData.data, props.action);
      resetForm(form);
      setShowSuccess(true);
    } catch (e) {
      if (e instanceof ContactFormError) {
        const useTranslation = await import("@/utils/i18n").then(({ useTranslation }) => useTranslation);
        const t = await useTranslation(props.lang);
        updateFormState({ errors: { ...emptyErrors, ...e.getMessages(t) } });
        if (e.errors.nationality) {
          resetForm(form);
        } else {
          (form.elements.namedItem(e.getFirstErrorKey() as string) as HTMLInputElement).focus();
        }
      } else {
        updateFormState({ submitError: true });
      }
    } finally {
      updateFormState({ submitting: false });
    }
  };

  return (
    <form id="contact-form" onSubmit={handleSubmit} class="relative container mx-auto space-y-8">
      <div class="flex w-full flex-col gap-8 md:flex-row">
        <div class="flex-1">
          <div class="mb-4 flex items-center gap-3">
            <label for="name" class="block font-semibold">
              {props.localeString.name}
            </label>
            <span id="name-error" class={errorFormMessageClasses}>
              {formState.errors.name && formState.errors.name}
            </span>
          </div>
          <input
            required
            aria-describedby="name-error"
            id="name"
            name="name"
            type="text"
            class={[
              baseFormControlClasses,
              {
                [pristineFormControlClasses]: !formState.errors.name,
                [errorFormControlClasses]: !!formState.errors.name,
              },
            ]}
            onChange={onChange}
            placeholder="Theodore Evelyn Mosby"
          />
        </div>
        <div class="flex-1">
          <div class="mb-4 flex items-center gap-3">
            <label for="email" class="block font-semibold">
              {props.localeString.email}
            </label>
            <span id="email-error" class={errorFormMessageClasses}>
              {formState.errors.email && formState.errors.email}
            </span>
          </div>
          <input
            required
            aria-describedby="email-error"
            id="email"
            name="email"
            type="email"
            onChange={onChange}
            class={[
              baseFormControlClasses,
              {
                [pristineFormControlClasses]: !formState.errors.email,
                [errorFormControlClasses]: !!formState.errors.email,
              },
            ]}
            placeholder="tmosby@gnb.com"
          />
        </div>
      </div>
      <div class="block">
        <div class="mb-4 flex items-center gap-3">
          <label for="reason" class="block font-semibold">
            {props.localeString.reason}
          </label>
          <span id="reason-error" class={errorFormMessageClasses}>
            {formState.errors.reason && formState.errors.reason}
          </span>
        </div>
        <select
          required
          aria-describedby="reason-error"
          id="reason"
          name="reason"
          onChange={onChange}
          class={[
            selectClasses,
            {
              [pristineFormControlClasses]: !formState.errors.reason,
              [errorFormControlClasses]: !!formState.errors.reason,
            },
          ]}
          style={{
            "background-image": `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='16' height='16' fill='none' viewBox='0 0 16 16'%3E%3Cpath stroke='%239ea4b0' stroke-linecap='round' stroke-linejoin='round' stroke-width='2' d='M4 6l4 4 4-4'/%3E%3C/svg%3E")`,
            "background-repeat": "no-repeat",
            "background-position": "right 1rem center",
          }}
        >
          <option value="" disabled selected>
            {props.localeString.defaultReason}
          </option>
          <For each={validReasons}>
            {reason => <option value={reason}>{props.localeString.reasonOptions[reason]}</option>}
          </For>
        </select>
      </div>
      <div class="mb-2 block">
        <div class="mb-4 flex items-center gap-3">
          <label for="message" class="block font-semibold">
            {props.localeString.message}
          </label>
          <span id="message-error" class={errorFormMessageClasses}>
            {formState.errors.message && formState.errors.message}
          </span>
        </div>
        <textarea
          required
          aria-describedby="message-error"
          id="message"
          name="message"
          onChange={onChange}
          class={[
            textareaClasses,
            {
              [pristineFormControlClasses]: !formState.errors.message,
              [errorFormControlClasses]: !!formState.errors.message,
            },
          ]}
          rows="8"
          placeholder={props.localeString.messagePlaceholder}
        ></textarea>
      </div>
      <p class="mt-2! pl-2 text-xs">{props.localeString.disclaimer}</p>
      <div class="mb-0 flex items-center gap-4">
        <button
          disabled={formState.submitting}
          type="submit"
          class="block rounded-md bg-blue-200 px-6 py-3 font-semibold shadow-sm transition-colors focus:bg-blue-200/80 focus:ring-3 focus:ring-blue-200 focus:outline-hidden enabled:hover:bg-blue-200/80 enabled:active:bg-blue-300/50 disabled:cursor-not-allowed disabled:opacity-80 dark:bg-slate-800 dark:text-white dark:focus:bg-slate-700 dark:focus:ring-slate-600 dark:enabled:hover:bg-slate-800/80 dark:enabled:active:bg-slate-700"
        >
          {formState.submitting ? props.localeString.submitting : props.localeString.submit}
        </button>
        <div
          aria-live="polite"
          class={[
            "text-sm",
            {
              "text-blue-950 dark:text-blue-100": showSuccess(),
              "text-red-500 dark:text-red-200": formState.submitError,
            },
          ]}
        >
          <Show when={showFormMessage()}>
            <p>{formMessageKey().includes("success") ? props.localeString.success : props.localeString.error}</p>
          </Show>
        </div>
      </div>
      <input
        type="text"
        name="nationality"
        onChange={onChange}
        aria-label="SUPER IMPORTANT"
        class="hidden"
        autocomplete="false"
        tabindex={-1}
      />
    </form>
  );
}

async function submitContactForm(data: ContactForm, action: string) {
  const response = await fetch(action, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });
  const result = await response.json();

  if (response.ok) return result;

  // This means the formData was invalid (400) or the honeypot was filled (406)
  if (response.status === 400 || response.status === 406) {
    throw new ContactFormError((result as ContactFormError).zodError);
  }

  // I just throw a generic error here, the backend should handle theses cases
  // And we don't want the client to know what went wrong
  throw new Error("Something went wrong");
}
