"use client";

import { startTransition, useActionState, type FormEvent } from "react";
import type { ActionState } from "@/lib/actions/form-state";

/**
 * Liga um formulário a uma server action com estado. O envio é manual para o React
 * não limpar os campos quando a validação devolve erros.
 */
export const useActionForm = (action: (state: ActionState, formData: FormData) => Promise<ActionState>) => {
  const [state, dispatch, pending] = useActionState<ActionState, FormData>(action, {});
  const onSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    startTransition(() => dispatch(formData));
  };
  return { state, errors: state.fieldErrors ?? {}, pending, onSubmit };
};
