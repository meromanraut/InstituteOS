import { z } from "zod";
import { fetchWrapper } from "@/lib/api-client";
import {
  useMutation,
  UseMutationResult,
  useQueryClient,
} from "@tanstack/react-query";

export const loginSchema = z.object({
  email: z.string(),
  password: z.string(),
});

export const loginResponseSchema = z.object({
  message: z.string(),
  token: z.string(),
  UserDetails: z.object({
    id: z.string(),
    user_name: z.string(),
    role: z.string(),
    email: z.string(),
  }),
});

export type Login = z.infer<typeof loginSchema>;
export type LoginResponse = z.infer<typeof loginResponseSchema>;

export const login = async (data: Login): Promise<LoginResponse> => {
  const response = await fetchWrapper.post("/auth/login", data);
  return loginResponseSchema.parse(response);
};

export function useLogin(): UseMutationResult<
  LoginResponse,
  Error,
  Login,
  unknown
> {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: login,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["users"] });
    },
  });
}
