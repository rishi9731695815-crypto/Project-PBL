import { createContext, useContext, useMemo, useState } from "react";
import { client } from "../services/api.js";

const AuthContext = createContext(null);
const USER_KEY = "jansahay-user";
const TOKEN_KEY = "jansahay-token";
const initialToken = localStorage.getItem(TOKEN_KEY);
if (initialToken) client.defaults.headers.common.Authorization = `Bearer ${initialToken}`;

function readUser() {
  if (!initialToken) {
    localStorage.removeItem(USER_KEY);
    return null;
  }
  try { return JSON.parse(localStorage.getItem(USER_KEY)) || null; }
  catch { return null; }
}

function apiMessage(error, fallback) {
  return error.response?.data?.message || fallback;
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(readUser);

  function saveSession(session) {
    localStorage.setItem(TOKEN_KEY, session.token);
    localStorage.setItem(USER_KEY, JSON.stringify(session.user));
    client.defaults.headers.common.Authorization = `Bearer ${session.token}`;
    setUser(session.user);
    return session.user;
  }

  async function requestSignup(data) {
    try { return (await client.post("/auth/signup/request-otp", data)).data; }
    catch (error) { throw new Error(apiMessage(error, "Could not request a verification code.")); }
  }

  async function verifySignup(data) {
    try { return saveSession((await client.post("/auth/signup/verify", data)).data); }
    catch (error) { throw new Error(apiMessage(error, "Could not verify the account.")); }
  }

  async function requestLogin(data) {
    try { return (await client.post("/auth/login/request-otp", data)).data; }
    catch (error) { throw new Error(apiMessage(error, "Could not request a verification code.")); }
  }

  async function resendOtp(challengeId) {
    try { return (await client.post("/auth/otp/resend", { challengeId })).data; }
    catch (error) { throw new Error(apiMessage(error, "Could not resend the verification code.")); }
  }

  async function verifyLogin(data) {
    try { return saveSession((await client.post("/auth/login/verify", data)).data); }
    catch (error) { throw new Error(apiMessage(error, "Could not verify the sign-in code.")); }
  }

  async function signInWithGoogle(credential) {
    try { return saveSession((await client.post("/auth/google", { credential })).data); }
    catch (error) { throw new Error(apiMessage(error, "Could not sign in with Google.")); }
  }

  async function updateProfile(updates) {
    if (!user) throw new Error("Sign in to update your profile.");
    try {
      const next = (await client.patch("/auth/me", updates)).data.user;
      localStorage.setItem(USER_KEY, JSON.stringify(next));
      setUser(next);
      return next;
    } catch (error) { throw new Error(apiMessage(error, "Could not update your profile.")); }
  }

  function logout() {
    localStorage.removeItem(USER_KEY);
    localStorage.removeItem(TOKEN_KEY);
    delete client.defaults.headers.common.Authorization;
    setUser(null);
  }

  const value = useMemo(() => ({ user, requestSignup, verifySignup, requestLogin, verifyLogin, signInWithGoogle, resendOtp, updateProfile, logout }), [user]);
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const value = useContext(AuthContext);
  if (!value) throw new Error("useAuth must be used within AuthProvider");
  return value;
}
