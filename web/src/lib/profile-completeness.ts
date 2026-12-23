export type ProfileCompletenessField = {
  key: "bio" | "socials" | "wallet" | "avatar";
  label: string;
  complete: boolean;
  href: string;
};

export type ProfileCompleteness = {
  percentage: number;
  completed: number;
  total: number;
  fields: ProfileCompletenessField[];
};

export type ProfileCompletenessSource = {
  bio?: string | null;
  github_url?: string | null;
  twitter_url?: string | null;
  discord_username?: string | null;
  telegram_url?: string | null;
  website_url?: string | null;
  stellar_address?: string | null;
  avatar_url?: string | null;
};

function isFilled(value?: string | null): boolean {
  return typeof value === "string" && value.trim().length > 0;
}

export function computeProfileCompleteness(
  user: ProfileCompletenessSource,
): ProfileCompleteness {
  const fields: ProfileCompletenessField[] = [
    {
      key: "bio",
      label: "Bio",
      complete: isFilled(user.bio),
      href: "#bio",
    },
    {
      key: "socials",
      label: "Social links",
      complete:
        isFilled(user.github_url) ||
        isFilled(user.twitter_url) ||
        isFilled(user.discord_username) ||
        isFilled(user.telegram_url) ||
        isFilled(user.website_url),
      href: "#social-links",
    },
    {
      key: "wallet",
      label: "Linked wallet",
      complete: isFilled(user.stellar_address),
      href: "#wallet",
    },
    {
      key: "avatar",
      label: "Avatar",
      complete: isFilled(user.avatar_url),
      href: "#avatar",
    },
  ];

  const completed = fields.filter((field) => field.complete).length;
  const percentage = Math.round((completed / fields.length) * 100);

  return { percentage, completed, total: fields.length, fields };
}
