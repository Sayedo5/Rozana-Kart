import { categories } from '@/lib/mock-data/categories'
import type { Category, CategorySlug } from '@/lib/types'

export async function getCategories(): Promise<Category[]> {
  return categories
}

export async function getCategoryBySlug(slug: string): Promise<Category | null> {
  return categories.find((c) => c.slug === slug) ?? null
}

export async function getCategorySlugs(): Promise<CategorySlug[]> {
  return categories.map((c) => c.slug)
}

export function isCategorySlug(value: string): value is CategorySlug {
  return categories.some((c) => c.slug === value)
}
