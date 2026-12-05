import { describe, it, expect, vi, beforeEach } from "vitest";
import type { ReactElement } from "react";
import { db } from "@/lib/db";
import { isAISearchEnabled, semanticSearch } from "@/lib/ai/embeddings";
import { PromptFilters } from "@/components/prompts/prompt-filters";
import PromptsPage from "@/app/prompts/(list)/page";

vi.mock("@/../prompts.config", () => ({
  default: { branding: { name: "prompts.chat" }, features: {}, homepage: {} },
}));

vi.mock("next-intl/server", () => ({
  getTranslations: () => Promise.resolve((key: string) => key),
}));

vi.mock("next/cache", () => ({
  unstable_cache: <T>(fn: T) => fn,
}));

vi.mock("@/lib/db", () => ({
  db: {
    category: { findMany: vi.fn() },
    tag: { findMany: vi.fn() },
    prompt: { findMany: vi.fn(), count: vi.fn(), groupBy: vi.fn() },
  },
}));

vi.mock("@/lib/ai/embeddings", () => ({ isAISearchEnabled: vi.fn(), semanticSearch: vi.fn() }));
vi.mock("@/lib/ai/generation", () => ({ isAIGenerationEnabled: vi.fn() }));
vi.mock("@/components/prompts/infinite-prompt-list", () => ({ InfinitePromptList: () => null }));
vi.mock("@/components/prompts/prompt-filters", () => ({ PromptFilters: () => null }));
vi.mock("@/components/prompts/filter-context", () => ({ FilterProvider: () => null }));
vi.mock("@/components/categories/pinned-categories", () => ({ PinnedCategories: () => null }));
vi.mock("@/components/prompts/hf-data-studio-dropdown", () => ({ HFDataStudioDropdown: () => null }));
vi.mock("@/components/mcp/mcp-server-popup", () => ({ McpServerPopup: () => null }));

type FilterProps = Parameters<typeof PromptFilters>[0];

function findElement(node: unknown, type: unknown): ReactElement<FilterProps> | undefined {
  if (!node || typeof node !== "object") return undefined;
  if (Array.isArray(node)) {
    for (const child of node) {
      const found = findElement(child, type);
      if (found) return found;
    }
    return undefined;
  }
  const element = node as ReactElement<{ children?: unknown }>;
  if (element.type === type) return element as unknown as ReactElement<FilterProps>;
  return findElement(element.props?.children, type);
}

async function filterCategoriesFor(searchParams: Record<string, string>) {
  const page = await PromptsPage({ searchParams: Promise.resolve(searchParams) });
  return findElement(page, PromptFilters)?.props.categories;
}

describe("/prompts category counts", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(db.category.findMany).mockResolvedValue([
      { id: "cat1", name: "Coding", slug: "coding", parentId: null },
      { id: "cat2", name: "Writing", slug: "writing", parentId: null },
    ] as never);
    vi.mocked(db.tag.findMany).mockResolvedValue([] as never);
    vi.mocked(db.prompt.findMany).mockResolvedValue([] as never);
    vi.mocked(db.prompt.count).mockResolvedValue(0 as never);
    vi.mocked(db.prompt.groupBy).mockResolvedValue([{ categoryId: "cat1", _count: { _all: 3 } }] as never);
    vi.mocked(isAISearchEnabled).mockResolvedValue(false);
  });

  it("should show each category's prompt count, zero for categories without prompts", async () => {
    const categories = await filterCategoriesFor({});
    expect(categories?.map((c) => [c.slug, c.count])).toEqual([
      ["coding", 3],
      ["writing", 0],
    ]);
  });

  it("should count with the other filters but without the selected category", async () => {
    await filterCategoriesFor({ category: "coding", type: "IMAGE", q: "cat" });

    const listWhere = vi.mocked(db.prompt.findMany).mock.calls[0][0]?.where;
    const countWhere = vi.mocked(db.prompt.groupBy).mock.calls[0][0].where;
    expect(listWhere).toMatchObject({ categoryId: "cat1", type: "IMAGE" });
    expect(countWhere).toMatchObject({ categoryId: { not: null }, type: "IMAGE", OR: listWhere?.OR });
  });

  it("should leave the counts out for AI search results", async () => {
    vi.mocked(isAISearchEnabled).mockResolvedValue(true);
    vi.mocked(semanticSearch).mockResolvedValue([{ id: "p1" }] as never);

    const categories = await filterCategoriesFor({ q: "cat", ai: "1" });
    expect(categories?.every((c) => c.count === undefined)).toBe(true);
    expect(db.prompt.groupBy).not.toHaveBeenCalled();
  });
});
