/**
 * Payload and response types for the auth API.
 */
export type AuthResponse = {
    user: { id: string; name: string; email: string };
    accessToken: string;
  };
  
  export type RegisterPayload = {
    name: string;
    email: string;
    password: string;
  };
  
  export type LoginPayload = {
    email: string;
    password: string;
  };