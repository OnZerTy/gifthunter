"use client";
import { createAuthClient } from "better-auth/react";

/** Client d'authentification (même domaine que le site : aucune URL à configurer). */
export const authClient = createAuthClient();
export const { useSession, signIn, signUp, signOut } = authClient;
