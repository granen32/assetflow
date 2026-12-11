"use client";
import { useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import type { Account, AccountType } from "@/feature/accounts/types";
import { useSession, useAuthActions } from "@/feature/auth/controller/queries";
import { useAccounts, useSaveAccount } from "@/feature/accounts/controller/queries";
import { sumMoney, validAmount } from "@/core/utils/money";

export function useDashboard() {
  const session = useSession();
  const member = session.data ?? null;
  const memberId = member?.id ?? null;
  const nickname = member?.nickname ?? "";
  const auth = useAuthActions();
  const accountQuery = useAccounts(memberId);
  const saveAccount = useSaveAccount(memberId);
  const accounts = accountQuery.data ?? [];
  const sessionLoading = session.isPending;
  const loading = memberId !== null && accountQuery.isPending;
  const accountLoadFailed = accountQuery.isError && accountQuery.data === undefined;
  const saving = auth.authenticate.isPending || auth.demo.isPending || auth.logout.isPending || saveAccount.isPending;
  const [changingPassword, setChangingPassword] = useState(false);
  const [editingProfile, setEditingProfile] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [modal, setModal] = useState<"login" | "register" | "account" | "rename" | null>(null);
  const [selectedAccount, setSelectedAccount] = useState<Account | null>(null);
  const [email, setEmail] = useState("");
  const [memberName, setMemberName] = useState("");
  const [password, setPassword] = useState("");
  const [accountName, setAccountName] = useState("");
  const [accountType, setAccountType] = useState<AccountType>("CHECKING");
  const [balance, setBalance] = useState("");
  const sessionVersion = useRef(0);
  const sending = useRef(false);
  useEffect(() => {
    const expire = () => {
      sessionVersion.current++;
      setChangingPassword(false); setEditingProfile(false); setSelectedAccount(null);
      setModal("login"); setPassword(""); setNotice("");
      setError("로그인이 만료되었습니다. 다시 로그인해 주세요.");
    };
    window.addEventListener("assetflow:unauthorized", expire);
    return () => window.removeEventListener("assetflow:unauthorized", expire);
  }, []);

  const total = useMemo(() => sumMoney((accountQuery.data ?? []).filter(a => a.currency === "KRW").map(a => a.balance)), [accountQuery.data]);
  const savings = useMemo(() => sumMoney((accountQuery.data ?? []).filter(a => a.type === "SAVINGS" && a.currency === "KRW").map(a => a.balance)), [accountQuery.data]);
  function openAccount() {
    if (memberId !== null && loading) return;
    setError(""); setAccountName(""); setBalance(""); setAccountType("CHECKING");
    setModal(memberId !== null ? "account" : "register");
  }
  async function startDemo() {
    if (sending.current) return;
    sending.current = true; setError(""); setNotice("");
    try { await auth.demo.mutateAsync(); sessionVersion.current++; }
    catch (cause) { setError(cause instanceof Error ? cause.message : "데모를 시작하지 못했습니다."); }
    finally { sending.current = false; }
  }
  async function submitMember(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (sending.current || (modal !== "register" && modal !== "login")) return;
    if (modal === "register" && !memberName.trim()) { setError("닉네임은 공백만 입력할 수 없습니다."); return; }
    if (new TextEncoder().encode(password).length > 72) { setError("비밀번호는 UTF-8 기준 72바이트 이하여야 합니다."); return; }
    sending.current = true; setError("");
    try {
      await auth.authenticate.mutateAsync({ mode: modal, email: email.trim(), nickname: memberName.trim(), password });
      sessionVersion.current++; setModal(null); setEmail(""); setMemberName(""); setPassword(""); setNotice("로그인했습니다.");
    } catch (cause) { setError(cause instanceof Error ? cause.message : "로그인에 실패했습니다."); }
    finally { sending.current = false; }
  }
  async function logout() {
    if (sending.current) return;
    sending.current = true; setError("");
    try {
      await auth.logout.mutateAsync(); sessionVersion.current++;
      setPassword(""); setModal(null); setEditingProfile(false); setChangingPassword(false); setSelectedAccount(null); setNotice("로그아웃했습니다.");
    } catch (cause) { setError(cause instanceof Error ? cause.message : "로그아웃에 실패했습니다."); }
    finally { sending.current = false; }
  }
  async function submitAccount(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (memberId === null || sending.current) return;
    if (!accountName.trim()) { setError("계좌 이름을 입력해 주세요."); return; }
    if (modal !== "rename" && !validAmount(balance, true)) { setError("0 이상, 정수 최대 17자리·소수 최대 2자리의 금액을 입력해 주세요."); return; }
    const version = sessionVersion.current;
    sending.current = true; setError("");
    try {
      await saveAccount.mutateAsync({ id: modal === "rename" ? selectedAccount?.id : undefined, name: accountName.trim(), type: accountType, balance });
      if (version !== sessionVersion.current) return;
      setModal(null); setSelectedAccount(null); setAccountName(""); setBalance(""); setNotice("계좌를 저장했습니다.");
    } catch (cause) { if (version === sessionVersion.current) setError(cause instanceof Error ? cause.message : "계좌 저장에 실패했습니다."); }
    finally { sending.current = false; }
  }
  async function saveNickname(nickname: string) {
    const version = sessionVersion.current;
    const updated = await auth.nickname.mutateAsync(nickname.trim());
    if (version !== sessionVersion.current) throw new Error("로그인 상태가 변경되었습니다.");
    return updated;
  }
  function openLogin() { setError(""); setModal("login"); }
  function openProfile() { setError(""); setEditingProfile(true); }
  function closeModal() { setModal(null); setPassword(""); setError(""); }
  function switchAuthMode() { setModal(modal === "login" ? "register" : "login"); setError(""); setPassword(""); }
  function openRename(account: Account) { setSelectedAccount(account); setAccountName(account.name); setError(""); setModal("rename"); }
  function passwordChanged() { window.dispatchEvent(new Event("assetflow:unauthorized")); setError("비밀번호를 변경했습니다. 새 비밀번호로 다시 로그인해 주세요."); }
  return { openLogin, openProfile, closeModal, switchAuthMode, openRename, passwordChanged,
    member, memberId, nickname, sessionLoading, accounts, loading, accountLoadFailed, saving,
    changingPassword, setChangingPassword, editingProfile, setEditingProfile, error, setError, notice,
    modal, setModal, selectedAccount, setSelectedAccount, email, setEmail, memberName, setMemberName,
    password, setPassword, accountName, setAccountName, accountType, setAccountType, balance, setBalance,
    total, savings, openAccount, startDemo, submitMember, logout, submitAccount, saveNickname,
    sessionError: session.error, retrySession: () => { void session.refetch(); },
    accountError: accountQuery.error, refreshing: accountQuery.isFetching,
    loadAccounts: () => { void accountQuery.refetch(); },
  };
}
