"use client";

import { useState, useRef, useCallback, useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useAuth } from "@/context/AuthContext";
import { apiFetch, isApiFetchError } from "@/lib/api-fetch";
import { useRetryCountdown } from "@/lib/use-retry-countdown";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  PRO_RESEARCH_IMAGE_LIMIT,
  getResearchImageLimit,
} from "@/lib/pro";
import {
  Form,
  FormField,
  FormItem,
  FormLabel,
  FormControl,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectTrigger,
  SelectValue,
  SelectContent,
  SelectItem,
} from "@/components/ui/select";

const CATEGORIES = [
  "DeFi",
  "Payments",
  "NFT",
  "Infrastructure",
  "Gaming",
  "Social",
  "Tools",
  "DAO",
  "Identity",
  "Other",
] as const;

const submitSchema = z.object({
  name: z
    .string()
    .min(2, "Project name must be at least 2 characters")
    .max(100, "Project name must be under 100 characters"),
  description: z
    .string()
    .min(20, "Description must be at least 20 characters")
    .max(5000, "Description must be under 5000 characters"),
  category: z
    .string()
    .min(1, "Please select a category"),
  stellar_account_id: z
    .string()
    .regex(/^G[A-Z2-7]{55}$/, "Must be a valid Stellar account ID starting with G")
    .or(z.literal("")),
  stellar_contract_id: z
    .string()
    .regex(/^C[A-Z2-7]{55}$/, "Must be a valid Soroban contract ID starting with C")
    .or(z.literal("")),
  stellar_network: z.enum(["testnet", "mainnet"]),
  tags: z.string(),
  website_url: z
    .string()
    .url("Please enter a valid URL")
    .or(z.literal("")),
  logo_url: z
    .string()
    .url("Please enter a valid URL")
    .or(z.literal("")),
});

type SubmitValues = z.infer<typeof submitSchema>;

type RepoDraft = { label: string; url: string };

type SubmitDraft = {
  values: SubmitValues;
  repos: RepoDraft[];
  savedAt: number;
};

const DRAFT_STORAGE_KEY = "swh_submit_project_draft";
const DRAFT_SAVE_DELAY_MS = 1500;

const DEFAULT_VALUES: SubmitValues = {
  name: "",
  description: "",
  category: "",
  stellar_account_id: "",
  stellar_contract_id: "",
  stellar_network: "mainnet",
  tags: "",
  website_url: "",
  logo_url: "",
};

function hasDraftContent(draft: {
  values: SubmitValues;
  repos: RepoDraft[];
}): boolean {
  const hasField = (
    Object.keys(DEFAULT_VALUES) as (keyof SubmitValues)[]
  ).some((key) => {
    const value = draft.values[key];
    if (value === undefined) return false;
    return value !== DEFAULT_VALUES[key] && String(value).trim() !== "";
  });
  const hasRepo = draft.repos.some(
    (repo) => repo.label.trim() !== "" || repo.url.trim() !== "",
  );
  return hasField || hasRepo;
}

export default function SubmitPage() {
  const { user, token } = useAuth();
  const router = useRouter();
  const [error, setError] = useState("");
  const [githubImportError, setGithubImportError] = useState("");
  const [githubImportMessage, setGithubImportMessage] = useState("");
  const [githubImporting, setGithubImporting] = useState(false);
  const {
    remainingSeconds,
    start: startRetryCountdown,
    clear: clearRetryCountdown,
  } = useRetryCountdown();
  const [researchFiles, setResearchFiles] = useState<File[]>([]);
  const [researchPreviews, setResearchPreviews] = useState<string[]>([]);
  const [researchError, setResearchError] = useState("");
  const [repos, setRepos] = useState<{ label: string; url: string }[]>([
    { label: "", url: "" },
  ]);
  const [reposError, setReposError] = useState("");
  const fileInputRef = useRef<HTMLInputElement>(null);
  const maxImages = getResearchImageLimit(null);
  const remainingImages = Math.max(0, maxImages - researchFiles.length);
  const atFreeImageCap = researchFiles.length >= maxImages;

  const handleFileSelect = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    const imageFiles = files.filter((f) => f.type.startsWith("image/"));
    if (imageFiles.length !== files.length) {
      setResearchError("Only image files are allowed");
      return;
    }
    if (researchFiles.length + imageFiles.length > maxImages) {
      setResearchError(
        `Maximum ${maxImages} images allowed. Upgrade to Pro for more (up to ${PRO_RESEARCH_IMAGE_LIMIT} images).`,
      );
      return;
    }
    setResearchError("");
    const newFiles = [...researchFiles, ...imageFiles];
    setResearchFiles(newFiles);

    imageFiles.forEach((file) => {
      const reader = new FileReader();
      reader.onload = (ev) => {
        setResearchPreviews((prev) => [...prev, ev.target?.result as string]);
      };
      reader.readAsDataURL(file);
    });

    if (fileInputRef.current) fileInputRef.current.value = "";
  }, [researchFiles, maxImages]);

  const removeImage = useCallback((index: number) => {
    setResearchFiles((prev) => prev.filter((_, i) => i !== index));
    setResearchPreviews((prev) => prev.filter((_, i) => i !== index));
  }, []);

  const [pendingDraft, setPendingDraft] = useState<SubmitDraft | null>(null);

  const form = useForm<SubmitValues>({
    resolver: zodResolver(submitSchema),
    defaultValues: DEFAULT_VALUES,
  });

  const draftTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const reposRef = useRef<RepoDraft[]>(repos);

  const clearDraftTimer = useCallback(() => {
    if (draftTimerRef.current) {
      clearTimeout(draftTimerRef.current);
      draftTimerRef.current = null;
    }
  }, []);

  const saveDraftNow = useCallback(() => {
    const draft: SubmitDraft = {
      values: form.getValues(),
      repos: reposRef.current,
      savedAt: Date.now(),
    };
    try {
      if (hasDraftContent(draft)) {
        window.localStorage.setItem(DRAFT_STORAGE_KEY, JSON.stringify(draft));
      } else {
        window.localStorage.removeItem(DRAFT_STORAGE_KEY);
      }
    } catch {
      // Ignore storage errors (private mode, quota, etc.)
    }
  }, [form]);

  const scheduleDraftSave = useCallback(() => {
    clearDraftTimer();
    draftTimerRef.current = setTimeout(saveDraftNow, DRAFT_SAVE_DELAY_MS);
  }, [clearDraftTimer, saveDraftNow]);

  const clearSavedDraft = useCallback(() => {
    clearDraftTimer();
    try {
      window.localStorage.removeItem(DRAFT_STORAGE_KEY);
    } catch {
      // Ignore storage errors
    }
  }, [clearDraftTimer]);

  const restoreDraft = useCallback(() => {
    if (!pendingDraft) return;
    const values = { ...DEFAULT_VALUES, ...pendingDraft.values };
    const restoredRepos =
      Array.isArray(pendingDraft.repos) && pendingDraft.repos.length > 0
        ? pendingDraft.repos.map((repo) => ({
            label: repo?.label ?? "",
            url: repo?.url ?? "",
          }))
        : [{ label: "", url: "" }];
    form.reset(values);
    setRepos(restoredRepos);
    reposRef.current = restoredRepos;
    setPendingDraft(null);
  }, [form, pendingDraft]);

  const discardDraft = useCallback(() => {
    clearSavedDraft();
    setPendingDraft(null);
  }, [clearSavedDraft]);

  const importFromGithub = async () => {
    const repoUrl = repos[0]?.url.trim();
    if (!repoUrl) {
      setGithubImportError("Enter a GitHub repository URL first");
      setGithubImportMessage("");
      return;
    }

    setGithubImporting(true);
    setGithubImportError("");
    setGithubImportMessage("");

    try {
      const response = await fetch(
        `/api/github/repo?url=${encodeURIComponent(repoUrl)}`,
      );
      const result = (await response.json()) as {
        name?: string;
        description?: string;
        website_url?: string;
        topics?: string[];
        error?: string;
      };
      if (!response.ok) {
        throw new Error(result.error || "Could not import this repository");
      }

      if (result.description?.trim()) {
        form.setValue("description", result.description, {
          shouldDirty: true,
          shouldValidate: true,
        });
      }
      if (result.website_url?.trim()) {
        form.setValue("website_url", result.website_url, {
          shouldDirty: true,
          shouldValidate: true,
        });
      }
      const topics = result.topics?.filter((topic) => topic.trim()) ?? [];
      if (topics.length > 0) {
        form.setValue("tags", topics.join(", "), {
          shouldDirty: true,
          shouldValidate: true,
        });
      }
      const repoName = result.name?.trim();
      if (repoName) {
        setRepos((current) =>
          current.map((repo, index) =>
            index === 0 && !repo.label.trim()
              ? { ...repo, label: repoName }
              : repo,
          ),
        );
      }
      setGithubImportMessage(
        "Repository details imported. Review and edit the fields before submitting.",
      );
    } catch (importError) {
      setGithubImportError(
        importError instanceof Error
          ? importError.message
          : "Could not import this repository",
      );
    } finally {
      setGithubImporting(false);
    }
  };

  // Offer to restore any saved draft when the page loads.
  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(DRAFT_STORAGE_KEY);
      if (!raw) return;
      const parsed = JSON.parse(raw) as Partial<SubmitDraft> | null;
      if (!parsed || typeof parsed !== "object" || !parsed.values) return;
      const draft: SubmitDraft = {
        values: { ...DEFAULT_VALUES, ...parsed.values },
        repos: Array.isArray(parsed.repos) ? parsed.repos : [],
        savedAt: typeof parsed.savedAt === "number" ? parsed.savedAt : 0,
      };
      if (!hasDraftContent(draft)) return;
      setPendingDraft(draft);
    } catch {
      // Ignore malformed or unavailable storage
    }
  }, []);

  // Debounced autosave while the user edits the form.
  useEffect(() => {
    if (pendingDraft) return;
    const subscription = form.watch(() => {
      scheduleDraftSave();
    });
    return () => {
      subscription.unsubscribe();
    };
  }, [form, pendingDraft, scheduleDraftSave]);

  // Debounced autosave when the repos list changes.
  useEffect(() => {
    reposRef.current = repos;
    if (pendingDraft) return;
    scheduleDraftSave();
  }, [repos, pendingDraft, scheduleDraftSave]);

  // Flush any pending save before the page is refreshed or closed.
  useEffect(() => {
    const flush = () => {
      if (draftTimerRef.current) {
        clearDraftTimer();
        saveDraftNow();
      }
    };
    const handleVisibility = () => {
      if (document.visibilityState === "hidden") flush();
    };
    window.addEventListener("beforeunload", flush);
    window.addEventListener("pagehide", flush);
    document.addEventListener("visibilitychange", handleVisibility);
    return () => {
      window.removeEventListener("beforeunload", flush);
      window.removeEventListener("pagehide", flush);
      document.removeEventListener("visibilitychange", handleVisibility);
    };
  }, [clearDraftTimer, saveDraftNow]);

  useEffect(() => clearDraftTimer, [clearDraftTimer]);

  const onSubmit = async (values: SubmitValues) => {
    setError("");
    clearRetryCountdown();
    setResearchError("");
    setReposError("");

    // Validate repos — at least one valid repo required
    const validRepos = repos.filter((r) => r.url.trim() !== "");
    if (validRepos.length === 0) {
      setReposError("At least one GitHub repository is required");
      return;
    }
    const invalidRepo = validRepos.find(
      (r) => !r.label.trim() || !/^https?:\/\/.*github\.com\/.+/.test(r.url.trim()),
    );
    if (invalidRepo) {
      setReposError("Each repo needs a label and a valid GitHub URL");
      return;
    }

    if (researchFiles.length === 0) {
      setResearchError("At least one research image is required");
      return;
    }

    try {
      // 1. Upload research images to storage
      const formData = new FormData();
      researchFiles.forEach((file) => formData.append("files", file));

      const uploadData = await apiFetch<{ urls: string[] }>("/api/upload", {
        method: "POST",
        headers: { Authorization: `Bearer ${token}` },
        body: formData,
      });
      if (!uploadData) throw new Error("Image upload failed");

      // 2. Submit project with image URLs + repos
      const payload = {
        ...values,
        github_repos: validRepos.map((r) => ({ label: r.label.trim(), url: r.url.trim() })),
        research_images: uploadData.urls,
      };
      await apiFetch("/api/projects", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(payload),
      });
      // Submission succeeded — the saved draft is no longer needed.
      clearSavedDraft();
      router.push("/my-projects");
    } catch (err) {
      if (isApiFetchError(err) && err.status === 429) {
        startRetryCountdown(err.retryAfterSeconds ?? 1);
      } else {
        setError(err instanceof Error ? err.message : "Submission failed");
      }
    }
  };

  if (!user) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center px-4">
        <div className="glass rounded-2xl p-12 text-center max-w-md">
          <div className="w-16 h-16 mx-auto mb-4 rounded-2xl bg-stardust/50 flex items-center justify-center">
            <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="var(--ash)" strokeWidth="1.5">
              <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
              <path d="M7 11V7a5 5 0 0 1 10 0v4" />
            </svg>
          </div>
          <h2 className="font-semibold text-xl text-starlight mb-2">Sign in required</h2>
          <p className="text-ash mb-6">You need to be signed in to submit a project</p>
          <Link href="/login" className="btn-nova inline-flex">Sign In</Link>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
      <div className="mb-8 animate-in">
        <h1 className="font-display font-bold text-3xl text-starlight mb-2">Submit a Project</h1>
        <p className="text-ash">Share your Stellar Wave project with the community</p>
      </div>

      <Form {...form}>
        <form
          onSubmit={form.handleSubmit(onSubmit)}
          className="glass rounded-2xl p-8 space-y-6 animate-in animate-in-delay-1"
        >
          {error && (
            <div className="bg-supernova/10 border border-supernova/20 text-supernova rounded-xl px-4 py-3 text-sm">
              {error}
            </div>
          )}
          {remainingSeconds > 0 && (
            <div
              role="status"
              className="rounded-xl border border-solar/20 bg-solar/10 px-4 py-3 text-sm text-solar-bright"
            >
              Too many attempts. Try again in {remainingSeconds}s.
            </div>
          )}
          {pendingDraft && (
            <div
              role="status"
              className="rounded-xl border border-nova/30 bg-nova/10 px-4 py-3 text-sm text-starlight flex flex-col sm:flex-row sm:items-center gap-3"
            >
              <p className="flex-1">
                Restore draft? We found a saved draft from your last visit.
              </p>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={restoreDraft}
                  className="btn-nova !py-1.5 !px-4 text-sm"
                >
                  Restore draft
                </button>
                <button
                  type="button"
                  onClick={discardDraft}
                  className="btn-ghost !py-1.5 !px-4 text-sm"
                >
                  Discard
                </button>
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <FormField
              control={form.control}
              name="name"
              render={({ field }) => (
                <FormItem className="md:col-span-2">
                  <FormLabel>Project Name *</FormLabel>
                  <FormControl>
                    <Input placeholder="My Stellar Project" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="description"
              render={({ field }) => (
                <FormItem className="md:col-span-2">
                  <FormLabel>Description *</FormLabel>
                  <FormControl>
                    <Textarea
                      rows={4}
                      placeholder="What does your project do? What problem does it solve?"
                      {...field}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="category"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Category *</FormLabel>
                  <Select onValueChange={field.onChange} defaultValue={field.value}>
                    <FormControl>
                      <SelectTrigger>
                        <SelectValue placeholder="Select a category" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      {CATEGORIES.map((cat) => (
                        <SelectItem key={cat} value={cat.toLowerCase()}>
                          {cat}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="tags"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Tags</FormLabel>
                  <FormControl>
                    <Input placeholder="defi, lending, stellar (comma-separated)" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="stellar_account_id"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Stellar Account ID</FormLabel>
                  <FormControl>
                    <Input className="font-mono text-sm" placeholder="G..." {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="stellar_contract_id"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Soroban Contract ID</FormLabel>
                  <FormControl>
                    <Input className="font-mono text-sm" placeholder="C..." {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="stellar_network"
              render={({ field }) => (
                <FormItem className="md:col-span-2">
                  <FormLabel>Network</FormLabel>
                  <Select onValueChange={field.onChange} defaultValue={field.value}>
                    <FormControl>
                      <SelectTrigger>
                        <SelectValue placeholder="Select network" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      <SelectItem value="mainnet">Mainnet (Production)</SelectItem>
                      <SelectItem value="testnet">Testnet</SelectItem>
                    </SelectContent>
                  </Select>
                  <p className="text-xs text-ash mt-1">
                    Select the network your smart contract or account is deployed on
                  </p>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="website_url"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Website URL</FormLabel>
                  <FormControl>
                    <Input type="url" placeholder="https://myproject.com" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <div className="md:col-span-2 space-y-3">
              <label className="text-sm font-medium text-moonlight">
                GitHub Repositories *
              </label>
              <p className="text-xs text-ash -mt-1">
                Add one or more repos (e.g. frontend, backend, smart contract)
              </p>

              <p className="text-xs text-ash">
                Use the first repository URL to prefill the description, website, and tags.
                You can edit all imported fields.
              </p>

              {repos.map((repo, idx) => (
                <div key={idx} className="flex items-start gap-2">
                  <div className="w-36 shrink-0">
                    <Input
                      placeholder="Label"
                      value={repo.label}
                      onChange={(e) => {
                        const updated = [...repos];
                        updated[idx] = { ...updated[idx], label: e.target.value };
                        setRepos(updated);
                      }}
                    />
                  </div>
                  <div className="flex-1">
                    <Input
                      type="url"
                      placeholder="https://github.com/org/repo"
                      value={repo.url}
                      onChange={(e) => {
                        const updated = [...repos];
                        updated[idx] = { ...updated[idx], url: e.target.value };
                        setRepos(updated);
                      }}
                    />
                  </div>
                  {repos.length > 1 && (
                    <button
                      type="button"
                      onClick={() => setRepos(repos.filter((_, i) => i !== idx))}
                      className="shrink-0 w-9 h-9 rounded-lg bg-supernova/10 hover:bg-supernova/20 text-supernova flex items-center justify-center transition-colors mt-0.5"
                      title="Remove"
                    >
                      &times;
                    </button>
                  )}
                </div>
              ))}

              <button
                type="button"
                onClick={importFromGithub}
                disabled={githubImporting || !repos[0]?.url.trim()}
                className="btn-ghost !py-2 !px-4 text-sm disabled:opacity-50"
              >
                {githubImporting ? "Importing..." : "Import from GitHub"}
              </button>
              {githubImportError && (
                <p role="alert" className="text-sm text-supernova">
                  {githubImportError}
                </p>
              )}
              {githubImportMessage && (
                <p role="status" className="text-sm text-nova-bright">
                  {githubImportMessage}
                </p>
              )}

              {repos.length < 6 && (
                <button
                  type="button"
                  onClick={() => setRepos([...repos, { label: "", url: "" }])}
                  className="text-sm text-nova-bright hover:text-nova transition-colors flex items-center gap-1"
                >
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <path d="M12 5v14M5 12h14" />
                  </svg>
                  Add another repo
                </button>
              )}

              {reposError && (
                <p className="text-sm text-supernova">{reposError}</p>
              )}
            </div>

            <FormField
              control={form.control}
              name="logo_url"
              render={({ field }) => (
                <FormItem className="md:col-span-2">
                  <FormLabel>Logo URL</FormLabel>
                  <FormControl>
                    <Input type="url" placeholder="https://... (direct image link)" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <div className="md:col-span-2 space-y-2">
              <label className="text-sm font-medium text-moonlight">
                Research Images *
              </label>

              <div
                onClick={() => {
                  if (remainingImages > 0) fileInputRef.current?.click();
                }}
                className={`input-field flex flex-col items-center justify-center gap-2 py-8 border-dashed transition-colors ${
                  remainingImages > 0
                    ? "cursor-pointer hover:border-nova/40"
                    : "opacity-60 cursor-not-allowed"
                }`}
              >
                <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="var(--ash)" strokeWidth="1.5">
                  <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                  <polyline points="17 8 12 3 7 8" />
                  <line x1="12" y1="3" x2="12" y2="15" />
                </svg>
                <span className="text-sm text-ash">
                  {remainingImages > 0
                    ? "Click to upload images"
                    : `Image limit reached (${researchFiles.length}/${maxImages})`}
                </span>
                <span className="text-xs text-ash/60">
                  PNG, JPG, WEBP — max {maxImages} images ({researchFiles.length}/{maxImages})
                </span>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  multiple
                  disabled={remainingImages === 0}
                  onChange={handleFileSelect}
                  className="hidden"
                />
              </div>

              {atFreeImageCap && (
                <div className="rounded-xl border border-nova/30 bg-nova/10 px-4 py-3 text-sm text-starlight">
                  You&apos;ve reached the {maxImages}-image limit for free projects. Upgrade to Pro for more (up to {PRO_RESEARCH_IMAGE_LIMIT} images).
                </div>
              )}

              {researchPreviews.length > 0 && (
                <div className="flex flex-wrap gap-3 mt-3">
                  {researchPreviews.map((src, i) => (
                    <div key={i} className="relative group">
                      <img
                        src={src}
                        alt={`Research ${i + 1}`}
                        className="w-24 h-24 object-cover rounded-xl border border-dust/30"
                      />
                      <button
                        type="button"
                        onClick={() => removeImage(i)}
                        className="absolute -top-2 -right-2 w-6 h-6 rounded-full bg-supernova/80 text-void text-xs font-bold flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity"
                      >
                        &times;
                      </button>
                    </div>
                  ))}
                </div>
              )}

              {researchError && (
                <p className="text-sm text-supernova">{researchError}</p>
              )}

              <p className="text-xs text-ash">
                Upload screenshots of your research (e.g. tokenomics, architecture diagrams, project analysis). Only visible to admins during review.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-4 pt-4 border-t border-dust/20">
            <button
              type="submit"
              disabled={form.formState.isSubmitting || remainingSeconds > 0}
              className="btn-nova !py-3 !px-8 disabled:opacity-50"
            >
              {form.formState.isSubmitting ? "Uploading & Submitting..." : "Submit Project"}
            </button>
            <Link href="/explore" className="btn-ghost !py-3 !px-6">
              Cancel
            </Link>
          </div>

          <p className="text-xs text-ash">
            Your project will be reviewed by an admin before appearing publicly.
          </p>
        </form>
      </Form>
    </div>
  );
}
