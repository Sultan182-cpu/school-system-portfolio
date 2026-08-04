export type LoginState = {
  status: "idle" | "error";
  message?: string;
  fieldErrors?: {
    email?: string[] | undefined;
    password?: string[] | undefined;
  };
};

export const initialLoginState: LoginState = {
  status: "idle",
};
