// Project data. Add or edit Projects here only; components just render this.
// Never invent a Project to fill space (BRIEF.md §6).

// Union type: TypeScript rejects any other string.
export type ProjectType = "Code/Web" | "AI/Agent" | "Design";

export type Project = {
  name: string;
  // One to three sentences.
  description: string;
  type: ProjectType;
  stack: string[];
  // Optional: leave it out for a Finished Project (no label is shown).
  status?: "In progress";
  // Both optional, but every Project needs at least one (Seam B test).
  links: {
    demo?: string;
    code?: string;
  };
};

// Shown in this order. Name and description from BRIEF.md §6.
export const projects: Project[] = [
  {
    name: "Personal portfolio",
    description:
      "This site. A Next.js portfolio with a contact form a Server Action validates input with Zod, saves messages to PostgreSQL (Supabase) with Drizzle, and emails me through Resend. Built from a written spec and small tickets with Claude Code, and checked by automated tests and GitHub Actions CI.",
    type: "Code/Web",
    stack: ["Next.js", "TypeScript", "Tailwind CSS", "PostgreSQL", "Drizzle", "Zod", "Resend"],
    status: "In progress",
    links: {
      demo: "https://phuwanaimark24.github.io",
      code: "https://github.com/PhuwanaiMark24/PhuwanaiMark24.github.io",
    },
  },
];

// Where the code of a story room lives, by the room's title (the rooms of scene 1
// in content/story.ts). Only addresses the Owner gave; never a guessed one. A
// room without one shows no link.
export const codeUrls: Partial<Record<string, string>> = {
  Portfolio: "https://github.com/PhuwanaiMark24/PhuwanaiMark24.github.io",
  "CEDT Capstone": "https://github.com/PhuwanaiMark24/cedt-capstone-frontend",
  "AI Hackathon": "https://github.com/PhuwanaiMark24/AI-Hackathon-Route-Optimization-2026",
};
