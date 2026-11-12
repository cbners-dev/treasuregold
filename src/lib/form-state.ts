export type FormState = {
  status: "idle" | "success" | "error";
  message?: string;
  errors?: Record<string, string[] | undefined>;
  redirectTo?: string;
  reference?: string;
};

export const initialFormState: FormState = { status: "idle" };
